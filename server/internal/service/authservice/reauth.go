package authservice

import (
	"context"
	"strings"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"

	pauth "github.com/lextures/lextures/server/internal/auth"
	"github.com/lextures/lextures/server/internal/config"
	"github.com/lextures/lextures/server/internal/repos/user"
)

// Reauthenticate checks a known user's password and issues a fresh session for them.
// Used when a parent leaves Learn-as mode (C5): the browser no longer holds the
// parent's tokens, so returning to the parent account needs the parent's password.
// MFA-enabled accounts get the usual pending-MFA response instead of tokens.
func Reauthenticate(ctx context.Context, pool *pgxpool.Pool, jwt *pauth.JWTSigner, cfg config.Config, userID uuid.UUID, password string, meta *ClientMeta) (AuthResponse, error) {
	if strings.TrimSpace(password) == "" {
		return AuthResponse{}, FieldError{Message: "Enter your password."}
	}
	row, err := user.FindByID(ctx, pool, userID)
	if err != nil {
		return AuthResponse{}, err
	}
	if row == nil || row.LoginBlocked || row.DeactivatedAt != nil || row.PasswordHash == "" {
		return AuthResponse{}, ErrInvalidCredentials
	}
	ok, err := pauth.VerifyPassword(password, row.PasswordHash)
	if err != nil || !ok {
		return AuthResponse{}, ErrInvalidCredentials
	}
	return issueAuthAfterCredentialSuccess(ctx, pool, jwt, cfg, row, MergeClientMeta(meta, "password"))
}
