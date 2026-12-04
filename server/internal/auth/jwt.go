// Package auth contains authentication primitives shared by HTTP handlers.
package auth

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/lextures/lextures/server/internal/auth/sessionversion"
	"github.com/lextures/lextures/server/internal/auth/tokeninvalidation"
)

const (
	// AccessTokenTTL is the lifetime of login (Bearer) JWTs (plan 4.8).
	AccessTokenTTL = 15 * time.Minute
	// CLIAccessTokenTTL is the lifetime of access JWTs issued via CLI browser auth.
	CLIAccessTokenTTL = 7 * 24 * time.Hour
	defaultTokenTTL   = AccessTokenTTL
	mfaPendingTTL     = 60 * time.Second
	ltiEmbedTicketTTL = 15 * time.Minute
	impersonationTTL  = 60 * time.Minute
	// Rust jsonwebtoken's default validation allows 60 seconds of clock skew.
	jwtExpiryLeeway = time.Minute
)

var (
	ErrInvalidToken = errors.New("invalid token")
	ErrExpiredToken = errors.New("expired token")
	// ErrAuthUnavailable means the credential could not be checked because a
	// backing store (Postgres) failed. Callers must answer 503, not 401, so a
	// transient outage does not sign every client out.
	ErrAuthUnavailable = errors.New("authentication store unavailable")
)

// storeErr maps a lookup error from a session/token store to an auth error:
// a missing row means the credential is not valid; anything else is an
// infrastructure failure wrapped in ErrAuthUnavailable.
func storeErr(err error) error {
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrInvalidToken
	}
	return fmt.Errorf("%w: %w", ErrAuthUnavailable, err)
}

// AuthUser is the identity encoded in login JWTs.
type AuthUser struct {
	UserID string
	Email  string
	// OrgID and OrgSlug scope the bearer to a tenant (plan 5.1); empty when absent from token (legacy JWTs).
	OrgID   string
	OrgSlug string
	// RefreshTokenSessionID is the refresh_tokens row id that issued this access token (optional; plan 4.9).
	RefreshTokenSessionID *uuid.UUID
}

// MFAPendingUser is the identity encoded in a short-lived MFA pending JWT.
type MFAPendingUser struct {
	UserID  string
	Email   string
	JTI     string
	Purpose string // "challenge" (after password) or "setup" (MFA required before access)
}

// LTIEmbedTicket is the short-lived identity encoded for LTI iframe embeds.
type LTIEmbedTicket struct {
	UserID   string
	CourseID string
	ItemID   string
}

// ImpersonationUser is the identity encoded in an admin impersonation JWT (plan 18.3).
type ImpersonationUser struct {
	AdminID      string
	TargetUserID string
	TargetEmail  string
	OrgID        string
	OrgSlug      string
	JTI          string
	ExpiresAt    time.Time
}

// Blocklist is the cross-instance JWT revocation store (plan 17.2 FR-4). A
// revoked access token's `jti` claim is recorded with a TTL equal to the token's
// remaining lifetime so the entry self-expires. Backed by Redis in production
// (session:jti:{jti}); any node enforces revocation by checking IsRevoked.
type Blocklist interface {
	// IsRevoked reports whether the given jti has been revoked.
	IsRevoked(ctx context.Context, jti string) (bool, error)
	// Revoke records jti as revoked for ttl. ttl <= 0 is a no-op.
	Revoke(ctx context.Context, jti string, ttl time.Duration) error
}

// JWTSigner signs and verifies legacy-compatible HS256 JWTs.
type JWTSigner struct {
	secret    []byte
	ttl       time.Duration
	now       func() time.Time
	pool      *pgxpool.Pool // optional; when set, login JWTs embed and validate jwt_session_version
	blocklist Blocklist     // optional; when set, login JWTs are checked against the Redis revocation blocklist
}

// NewJWTSigner returns a signer with the configured access-token TTL (15 minutes; plan 4.8).
func NewJWTSigner(secret string) *JWTSigner {
	return &JWTSigner{
		secret: []byte(secret),
		ttl:    defaultTokenTTL,
		now:    time.Now,
	}
}

// NewJWTSignerWithPool is like NewJWTSigner but ties login tokens to users.jwt_session_version when verifying.
func NewJWTSignerWithPool(secret string, pool *pgxpool.Pool) *JWTSigner {
	j := NewJWTSigner(secret)
	j.pool = pool
	return j
}

// WithBlocklist attaches a cross-instance revocation blocklist (plan 17.2 FR-4)
// and returns the same signer for chaining. When set, Verify rejects tokens
// whose jti has been revoked, and RevokeToken records revocations.
func (s *JWTSigner) WithBlocklist(b Blocklist) *JWTSigner {
	s.blocklist = b
	return s
}

// RevokeToken adds the access token's jti to the blocklist with a TTL equal to
// the token's remaining lifetime (plan 17.2 FR-4). The token need not still be
// valid against the DB; only its signature, jti, and exp are required. It is a
// no-op when no blocklist is configured or the token carries no jti.
func (s *JWTSigner) RevokeToken(ctx context.Context, token string) error {
	if s.blocklist == nil {
		return nil
	}
	var claims loginClaims
	if err := s.verify(token, &claims); err != nil {
		return err
	}
	if strings.TrimSpace(claims.JTI) == "" {
		return nil
	}
	ttl := time.Unix(claims.Expires, 0).Sub(s.now())
	if ttl <= 0 {
		return nil // already expired; nothing to revoke
	}
	return s.blocklist.Revoke(ctx, claims.JTI, ttl)
}

// Sign creates a login JWT containing sub, email, org_id, org_slug, exp, optional session version (revocation), and optional refresh-token session id (rti).
func (s *JWTSigner) Sign(ctx context.Context, userID, email string, orgID, orgSlug string, refreshTokenSessionID *uuid.UUID) (string, error) {
	return s.SignWithTTL(ctx, userID, email, orgID, orgSlug, refreshTokenSessionID, s.ttl)
}

// SignWithTTL is like Sign but uses ttl instead of the signer's default TTL.
func (s *JWTSigner) SignWithTTL(ctx context.Context, userID, email string, orgID, orgSlug string, refreshTokenSessionID *uuid.UUID, ttl time.Duration) (string, error) {
	if !isUUID(userID) || strings.TrimSpace(email) == "" {
		return "", ErrInvalidToken
	}
	if orgID != "" && !isUUID(orgID) {
		return "", ErrInvalidToken
	}
	if refreshTokenSessionID != nil && *refreshTokenSessionID == uuid.Nil {
		return "", ErrInvalidToken
	}
	if ttl == 0 {
		return "", ErrInvalidToken
	}
	var sv int64
	if s.pool != nil {
		uid, err := uuid.Parse(userID)
		if err != nil {
			return "", ErrInvalidToken
		}
		sv, err = sessionversion.Read(ctx, s.pool, uid)
		if err != nil {
			return "", ErrInvalidToken
		}
	}
	jti := uuid.NewString()
	var rti *string
	if refreshTokenSessionID != nil {
		s := refreshTokenSessionID.String()
		rti = &s
	}
	return s.sign(loginClaims{
		Typ:            "login",
		Subject:        userID,
		Email:          email,
		OrgID:          orgID,
		OrgSlug:        orgSlug,
		SessionVersion: sv,
		Issued:         unixSeconds(s.now()),
		JTI:            jti,
		RTI:            rti,
		Expires:        unixSeconds(s.now().Add(ttl)),
	})
}

// Verify validates a login JWT and returns its authenticated user.
func (s *JWTSigner) Verify(ctx context.Context, token string) (AuthUser, error) {
	var claims loginClaims
	if err := s.verify(token, &claims); err != nil {
		return AuthUser{}, err
	}
	if !isUUID(claims.Subject) || strings.TrimSpace(claims.Email) == "" {
		return AuthUser{}, ErrInvalidToken
	}
	if claims.OrgID != "" && !isUUID(claims.OrgID) {
		return AuthUser{}, ErrInvalidToken
	}
	if claims.Typ != "" && claims.Typ != "login" {
		return AuthUser{}, ErrInvalidToken
	}
	if isExpired(claims.Expires, s.now()) {
		return AuthUser{}, ErrExpiredToken
	}
	if s.blocklist != nil && strings.TrimSpace(claims.JTI) != "" {
		// Fail-open on transient Redis errors: the DB-backed session checks below
		// remain the hard revocation guarantee, so an unavailable blocklist must
		// not take down authentication for every node (plan 17.2 §6 Reliability).
		if revoked, err := s.blocklist.IsRevoked(ctx, claims.JTI); err == nil && revoked {
			return AuthUser{}, ErrInvalidToken
		}
	}
	if s.pool != nil {
		uid, err := uuid.Parse(claims.Subject)
		if err != nil {
			return AuthUser{}, ErrInvalidToken
		}
		cur, err := sessionversion.Read(ctx, s.pool, uid)
		if err != nil {
			return AuthUser{}, storeErr(err)
		}
		if claims.SessionVersion != cur {
			return AuthUser{}, ErrInvalidToken
		}
		invAt, err := tokeninvalidation.Read(ctx, s.pool, uid)
		if err != nil {
			return AuthUser{}, storeErr(err)
		}
		if invAt != nil && claims.Issued > 0 {
			issued := time.Unix(claims.Issued, 0).UTC()
			if issued.Before(invAt.UTC()) {
				return AuthUser{}, ErrInvalidToken
			}
		}
	}
	var rti *uuid.UUID
	if claims.RTI != nil && strings.TrimSpace(*claims.RTI) != "" {
		id, err := uuid.Parse(strings.TrimSpace(*claims.RTI))
		if err != nil {
			return AuthUser{}, ErrInvalidToken
		}
		rti = &id
	}
	return AuthUser{
		UserID:                claims.Subject,
		Email:                 claims.Email,
		OrgID:                 strings.TrimSpace(claims.OrgID),
		OrgSlug:               strings.TrimSpace(claims.OrgSlug),
		RefreshTokenSessionID: rti,
	}, nil
}

// SignMFAPending issues a 60-second token used after password verification and before MFA completion.
// purpose is "challenge" (second factor after password) or "setup" (password ok but MFA enrolment required).
func (s *JWTSigner) SignMFAPending(ctx context.Context, userID, email, jti, purpose string) (string, error) {
	if !isUUID(userID) || strings.TrimSpace(email) == "" || !isUUID(jti) {
		return "", ErrInvalidToken
	}
	if purpose == "" {
		purpose = "challenge"
	}
	if purpose != "challenge" && purpose != "setup" {
		return "", ErrInvalidToken
	}
	var sv int64
	if s.pool != nil {
		uid, err := uuid.Parse(userID)
		if err != nil {
			return "", ErrInvalidToken
		}
		sv, err = sessionversion.Read(ctx, s.pool, uid)
		if err != nil {
			return "", ErrInvalidToken
		}
	}
	return s.sign(mfaPendingClaims{
		Typ:            "mfa_pending",
		MFAPending:     true,
		Subject:        userID,
		Email:          email,
		JTI:            jti,
		Purpose:        purpose,
		SessionVersion: sv,
		Expires:        unixSeconds(s.now().Add(mfaPendingTTL)),
	})
}

// VerifyMFAPending validates an MFA pending JWT.
func (s *JWTSigner) VerifyMFAPending(ctx context.Context, token string) (MFAPendingUser, error) {
	var claims mfaPendingClaims
	if err := s.verify(token, &claims); err != nil {
		return MFAPendingUser{}, err
	}
	if !claims.MFAPending || !isUUID(claims.Subject) || strings.TrimSpace(claims.Email) == "" || !isUUID(claims.JTI) {
		return MFAPendingUser{}, ErrInvalidToken
	}
	purpose := claims.Purpose
	if purpose == "" {
		purpose = "challenge"
	}
	if purpose != "challenge" && purpose != "setup" {
		return MFAPendingUser{}, ErrInvalidToken
	}
	if isExpired(claims.Expires, s.now()) {
		return MFAPendingUser{}, ErrExpiredToken
	}
	if s.pool != nil {
		uid, err := uuid.Parse(claims.Subject)
		if err != nil {
			return MFAPendingUser{}, ErrInvalidToken
		}
		cur, err := sessionversion.Read(ctx, s.pool, uid)
		if err != nil {
			return MFAPendingUser{}, ErrInvalidToken
		}
		if claims.SessionVersion != cur {
			return MFAPendingUser{}, ErrInvalidToken
		}
	}
	return MFAPendingUser{UserID: claims.Subject, Email: claims.Email, JTI: claims.JTI, Purpose: purpose}, nil
}

// SignLTIEmbedTicket creates a short-lived token for LTI iframe access without a Bearer header.
func (s *JWTSigner) SignLTIEmbedTicket(userID, courseID, itemID string) (string, error) {
	if !isUUID(userID) || !isUUID(courseID) || !isUUID(itemID) {
		return "", ErrInvalidToken
	}
	return s.sign(ltiEmbedTicketClaims{
		LTIEmbed: true,
		Subject:  userID,
		CourseID: courseID,
		ItemID:   itemID,
		Expires:  unixSeconds(s.now().Add(ltiEmbedTicketTTL)),
	})
}

// SignImpersonation issues a short-lived impersonation JWT for viewing as another user (plan 18.3).
func (s *JWTSigner) SignImpersonation(adminID, targetUserID, targetEmail, orgID, orgSlug string) (string, ImpersonationUser, error) {
	if !isUUID(adminID) || !isUUID(targetUserID) || strings.TrimSpace(targetEmail) == "" {
		return "", ImpersonationUser{}, ErrInvalidToken
	}
	if orgID != "" && !isUUID(orgID) {
		return "", ImpersonationUser{}, ErrInvalidToken
	}
	jti := uuid.NewString()
	exp := s.now().Add(impersonationTTL)
	claims := impersonationClaims{
		Typ:           "impersonation",
		Impersonation: true,
		AdminID:       adminID,
		Subject:       targetUserID,
		Email:         targetEmail,
		OrgID:         orgID,
		OrgSlug:       orgSlug,
		JTI:           jti,
		Expires:       unixSeconds(exp),
	}
	tok, err := s.sign(claims)
	if err != nil {
		return "", ImpersonationUser{}, err
	}
	return tok, ImpersonationUser{
		AdminID:      adminID,
		TargetUserID: targetUserID,
		TargetEmail:  targetEmail,
		OrgID:        strings.TrimSpace(orgID),
		OrgSlug:      strings.TrimSpace(orgSlug),
		JTI:          jti,
		ExpiresAt:    exp.UTC(),
	}, nil
}

// VerifyImpersonation validates an impersonation JWT.
func (s *JWTSigner) VerifyImpersonation(token string) (ImpersonationUser, error) {
	var claims impersonationClaims
	if err := s.verify(token, &claims); err != nil {
		return ImpersonationUser{}, err
	}
	if claims.Typ != "impersonation" || !claims.Impersonation {
		return ImpersonationUser{}, ErrInvalidToken
	}
	if !isUUID(claims.AdminID) || !isUUID(claims.Subject) || strings.TrimSpace(claims.Email) == "" || !isUUID(claims.JTI) {
		return ImpersonationUser{}, ErrInvalidToken
	}
	if claims.OrgID != "" && !isUUID(claims.OrgID) {
		return ImpersonationUser{}, ErrInvalidToken
	}
	if isExpired(claims.Expires, s.now()) {
		return ImpersonationUser{}, ErrExpiredToken
	}
	return ImpersonationUser{
		AdminID:      claims.AdminID,
		TargetUserID: claims.Subject,
		TargetEmail:  claims.Email,
		OrgID:        strings.TrimSpace(claims.OrgID),
		OrgSlug:      strings.TrimSpace(claims.OrgSlug),
		JTI:          claims.JTI,
		ExpiresAt:    time.Unix(claims.Expires, 0).UTC(),
	}, nil
}

// JWTType returns the typ claim from a JWT payload without verifying the signature.
func JWTType(token string) string {
	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		return ""
	}
	payload, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return ""
	}
	var peek struct {
		Typ string `json:"typ"`
	}
	if err := json.Unmarshal(payload, &peek); err != nil {
		return ""
	}
	return peek.Typ
}

// VerifyLTIEmbedTicket validates a short-lived LTI iframe token.
func (s *JWTSigner) VerifyLTIEmbedTicket(token string) (LTIEmbedTicket, error) {
	var claims ltiEmbedTicketClaims
	if err := s.verify(token, &claims); err != nil {
		return LTIEmbedTicket{}, err
	}
	if !claims.LTIEmbed || !isUUID(claims.Subject) || !isUUID(claims.CourseID) || !isUUID(claims.ItemID) {
		return LTIEmbedTicket{}, ErrInvalidToken
	}
	if isExpired(claims.Expires, s.now()) {
		return LTIEmbedTicket{}, ErrExpiredToken
	}
	return LTIEmbedTicket{UserID: claims.Subject, CourseID: claims.CourseID, ItemID: claims.ItemID}, nil
}

func (s *JWTSigner) sign(claims any) (string, error) {
	header, err := json.Marshal(jwtHeader{Algorithm: "HS256", Type: "JWT"})
	if err != nil {
		return "", err
	}
	payload, err := json.Marshal(claims)
	if err != nil {
		return "", err
	}
	unsigned := base64.RawURLEncoding.EncodeToString(header) + "." + base64.RawURLEncoding.EncodeToString(payload)
	return unsigned + "." + s.signature(unsigned), nil
}

func (s *JWTSigner) verify(token string, claims any) error {
	parts := strings.Split(token, ".")
	if len(parts) != 3 || parts[0] == "" || parts[1] == "" || parts[2] == "" {
		return ErrInvalidToken
	}
	unsigned := parts[0] + "." + parts[1]
	if !hmac.Equal([]byte(parts[2]), []byte(s.signature(unsigned))) {
		return ErrInvalidToken
	}
	headerBytes, err := base64.RawURLEncoding.DecodeString(parts[0])
	if err != nil {
		return ErrInvalidToken
	}
	var header jwtHeader
	if err := json.Unmarshal(headerBytes, &header); err != nil {
		return ErrInvalidToken
	}
	if header.Algorithm != "HS256" {
		return ErrInvalidToken
	}
	payload, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return ErrInvalidToken
	}
	if err := json.Unmarshal(payload, claims); err != nil {
		return ErrInvalidToken
	}
	return nil
}

func (s *JWTSigner) signature(unsigned string) string {
	mac := hmac.New(sha256.New, s.secret)
	_, _ = mac.Write([]byte(unsigned))
	return base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
}

type jwtHeader struct {
	Algorithm string `json:"alg"`
	Type      string `json:"typ,omitempty"`
}

type loginClaims struct {
	Typ            string  `json:"typ,omitempty"`
	Subject        string  `json:"sub"`
	Email          string  `json:"email"`
	OrgID          string  `json:"org_id,omitempty"`
	OrgSlug        string  `json:"org_slug,omitempty"`
	SessionVersion int64   `json:"sv,omitempty"`
	Issued         int64   `json:"iat,omitempty"`
	JTI            string  `json:"jti,omitempty"`
	RTI            *string `json:"rti,omitempty"`
	Expires        int64   `json:"exp"`
}

type mfaPendingClaims struct {
	Typ            string `json:"typ,omitempty"`
	MFAPending     bool   `json:"mfaPending"`
	Subject        string `json:"sub"`
	Email          string `json:"email"`
	JTI            string `json:"jti"`
	Purpose        string `json:"purpose,omitempty"`
	SessionVersion int64  `json:"sv,omitempty"`
	Expires        int64  `json:"exp"`
}

type ltiEmbedTicketClaims struct {
	LTIEmbed bool   `json:"ltiEmbed"`
	Subject  string `json:"sub"`
	CourseID string `json:"course_id"`
	ItemID   string `json:"item_id"`
	Expires  int64  `json:"exp"`
}

type impersonationClaims struct {
	Typ           string `json:"typ"`
	Impersonation bool   `json:"impersonation"`
	AdminID       string `json:"admin_id"`
	Subject       string `json:"sub"`
	Email         string `json:"email"`
	OrgID         string `json:"org_id,omitempty"`
	OrgSlug       string `json:"org_slug,omitempty"`
	JTI           string `json:"jti"`
	Expires       int64  `json:"exp"`
}

func unixSeconds(t time.Time) int64 {
	return t.UTC().Unix()
}

func isExpired(exp int64, now time.Time) bool {
	return exp <= unixSeconds(now.Add(-jwtExpiryLeeway))
}

func isUUID(v string) bool {
	if len(v) != 36 {
		return false
	}
	for i, r := range v {
		switch i {
		case 8, 13, 18, 23:
			if r != '-' {
				return false
			}
		default:
			if !strings.ContainsRune("0123456789abcdefABCDEF", r) {
				return false
			}
		}
	}
	return true
}
