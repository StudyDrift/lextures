package auth

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

func TestStoreErrClassification(t *testing.T) {
	if err := storeErr(pgx.ErrNoRows); !errors.Is(err, ErrInvalidToken) {
		t.Fatalf("no rows: got %v, want ErrInvalidToken", err)
	}
	boom := errors.New("connection refused")
	err := storeErr(boom)
	if !errors.Is(err, ErrAuthUnavailable) || !errors.Is(err, boom) {
		t.Fatalf("db failure: got %v, want ErrAuthUnavailable wrapping cause", err)
	}
	if errors.Is(err, ErrInvalidToken) {
		t.Fatalf("db failure must not be reported as an invalid token")
	}
}

// A database outage while checking the session version must surface as
// ErrAuthUnavailable (503), not ErrInvalidToken (401 → client signs out).
func TestVerifyReportsStoreOutageAsUnavailable(t *testing.T) {
	const secret = "01234567890123456789012345678901"
	tok, err := NewJWTSigner(secret).Sign(context.Background(), uuid.NewString(), "a@b.com", "", "", nil)
	if err != nil {
		t.Fatal(err)
	}
	// Nothing listens on port 1; pgxpool connects lazily so New succeeds.
	pool, err := pgxpool.New(context.Background(), "postgres://u:p@127.0.0.1:1/db?sslmode=disable&connect_timeout=2")
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	_, err = NewJWTSignerWithPool(secret, pool).Verify(ctx, tok)
	if !errors.Is(err, ErrAuthUnavailable) {
		t.Fatalf("got %v, want ErrAuthUnavailable", err)
	}
}
