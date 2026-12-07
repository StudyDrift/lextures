package httpserver

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"sync"
	"time"

	"github.com/google/uuid"

	"github.com/lextures/lextures/server/internal/apierr"
	"github.com/lextures/lextures/server/internal/auth"
	"github.com/lextures/lextures/server/internal/service/authservice"
	managedlearners "github.com/lextures/lextures/server/internal/service/managedlearners"
)

// learnAsExitPath restores the parent account from a Learn-as session (C5). Unlike
// DELETE …/sessions/current (which only revokes the learner token), it returns a new
// parent session, so it requires the parent's password.
const learnAsExitPath = "/api/v1/me/dependents/sessions/current/exit"

const (
	learnAsExitMaxAttempts = 5
	learnAsExitWindow      = 5 * time.Minute
)

type learnAsExitAttempts struct {
	count int
	reset time.Time
}

var (
	learnAsExitMu    sync.Mutex
	learnAsExitTries = map[uuid.UUID]*learnAsExitAttempts{}
)

// allowLearnAsExitAttempt rate-limits password guesses per parent account.
func allowLearnAsExitAttempt(actor uuid.UUID, now time.Time) bool {
	learnAsExitMu.Lock()
	defer learnAsExitMu.Unlock()
	e, ok := learnAsExitTries[actor]
	if !ok || now.After(e.reset) {
		learnAsExitTries[actor] = &learnAsExitAttempts{count: 1, reset: now.Add(learnAsExitWindow)}
		return true
	}
	if e.count >= learnAsExitMaxAttempts {
		return false
	}
	e.count++
	return true
}

func clearLearnAsExitAttempts(actor uuid.UUID) {
	learnAsExitMu.Lock()
	defer learnAsExitMu.Unlock()
	delete(learnAsExitTries, actor)
}

type learnAsSession struct {
	jti    string
	actor  uuid.UUID
	target uuid.UUID
}

// learnAsSessionFromRequest reads the managed-learner bearer token. Writes the error response on failure.
func (d Deps) learnAsSessionFromRequest(w http.ResponseWriter, r *http.Request) (learnAsSession, bool) {
	if d.JWTSigner == nil {
		apierr.WriteJSON(w, http.StatusUnauthorized, apierr.CodeUnauthorized, "Sign in required.")
		return learnAsSession{}, false
	}
	token, ok := auth.BearerToken(r.Header)
	if !ok || auth.JWTType(token) != "managed_learner" {
		apierr.WriteJSON(w, http.StatusForbidden, apierr.CodeForbidden, "Not in a Learn-as session.")
		return learnAsSession{}, false
	}
	ml, err := d.JWTSigner.VerifyManagedLearner(token)
	if err != nil {
		if errors.Is(err, auth.ErrExpiredToken) {
			apierr.WriteJSON(w, http.StatusUnauthorized, apierr.CodeUnauthorized, "Learn-as session expired.")
			return learnAsSession{}, false
		}
		apierr.WriteJSON(w, http.StatusUnauthorized, apierr.CodeUnauthorized, "Invalid Learn-as session.")
		return learnAsSession{}, false
	}
	actorID, err := uuid.Parse(ml.ActorID)
	if err != nil {
		apierr.WriteJSON(w, http.StatusUnauthorized, apierr.CodeUnauthorized, "Invalid Learn-as session.")
		return learnAsSession{}, false
	}
	targetID, err := uuid.Parse(ml.TargetUserID)
	if err != nil {
		apierr.WriteJSON(w, http.StatusUnauthorized, apierr.CodeUnauthorized, "Invalid Learn-as session.")
		return learnAsSession{}, false
	}
	return learnAsSession{jti: ml.JTI, actor: actorID, target: targetID}, true
}

// handleExitDependentSessionToParent verifies the parent's password, ends the Learn-as
// session and returns a fresh parent session (same body shape as POST /auth/login).
func (d Deps) handleExitDependentSessionToParent() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !d.managedLearnersEnabled(w) {
			return
		}
		sess, ok := d.learnAsSessionFromRequest(w, r)
		if !ok {
			return
		}
		raw, err := io.ReadAll(io.LimitReader(r.Body, 1<<14))
		if err != nil {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid body.")
			return
		}
		var body struct {
			Password string `json:"password"`
		}
		if err := json.Unmarshal(raw, &body); err != nil {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid JSON body.")
			return
		}
		if !allowLearnAsExitAttempt(sess.actor, time.Now()) {
			apierr.WriteJSON(w, http.StatusTooManyRequests, apierr.CodeRateLimited,
				"Too many tries. Wait a few minutes, or sign out and sign in again.")
			return
		}
		res, err := authservice.Reauthenticate(r.Context(), d.Pool, d.JWTSigner, d.effectiveConfig(),
			sess.actor, body.Password, authservice.ClientMetaFromRequest(r))
		if err != nil {
			if errors.Is(err, authservice.ErrInvalidCredentials) {
				// 403, not 401: the Learn-as token is still valid; only the password was wrong.
				apierr.WriteJSON(w, http.StatusForbidden, apierr.CodeInvalidCredentials, "That password didn't match.")
				return
			}
			writeAuthErr(w, err)
			return
		}
		clearLearnAsExitAttempts(sess.actor)
		if err := managedlearners.EndSession(r.Context(), d.Pool, managedlearners.EndSessionParams{
			JTI:          sess.jti,
			ActorID:      sess.actor,
			TargetUserID: sess.target,
		}); err != nil {
			apierr.WriteJSON(w, http.StatusServiceUnavailable, apierr.CodeInternal, "Failed to end Learn-as session.")
			return
		}
		writeJSON(w, http.StatusOK, res)
	}
}
