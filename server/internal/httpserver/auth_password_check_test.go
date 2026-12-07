package httpserver

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/lextures/lextures/server/internal/auth/hibp"
	pp "github.com/lextures/lextures/server/internal/auth/passwordpolicy"
	"github.com/lextures/lextures/server/internal/config"
)

func TestEvaluatePasswordCheck(t *testing.T) {
	ctx := context.Background()
	pol := pp.Policy{MinLength: 8, CheckHIBP: true}
	clean := hibp.StubChecker{Result: hibp.Result{BreachFound: false, HIBPAvailable: true}}
	breached := hibp.StubChecker{Result: hibp.Result{BreachFound: true, HIBPAvailable: true}}
	down := hibp.StubChecker{Result: hibp.Result{BreachFound: false, HIBPAvailable: false}}

	if got := evaluatePasswordCheck(ctx, pol, "short", clean); got.OK || got.Breached || len(got.Violations) == 0 || got.Detail == "" {
		t.Fatalf("short password: %+v", got)
	}
	if got := evaluatePasswordCheck(ctx, pol, "long-enough-password", clean); !got.OK || got.Breached || !got.BreachCheckAvailable {
		t.Fatalf("clean password: %+v", got)
	}
	got := evaluatePasswordCheck(ctx, pol, "password123", breached)
	if got.OK || !got.Breached || got.Detail != pp.BreachMessage || len(got.Violations) != 1 || got.Violations[0] != "password.hibp_breach" {
		t.Fatalf("breached password: %+v", got)
	}
	if got := evaluatePasswordCheck(ctx, pol, "long-enough-password", down); !got.OK || got.BreachCheckAvailable {
		t.Fatalf("hibp down should fail open: %+v", got)
	}
	noHIBP := pp.Policy{MinLength: 8, CheckHIBP: false}
	if got := evaluatePasswordCheck(ctx, noHIBP, "password123", breached); !got.OK || got.Breached {
		t.Fatalf("hibp disabled: %+v", got)
	}
}

func TestPasswordCheck_BadBody(t *testing.T) {
	h := NewHandler(Deps{Config: config.Config{}})
	for _, body := range []string{"notjson", `{"password":""}`} {
		rr := httptest.NewRecorder()
		r := httptest.NewRequest(http.MethodPost, passwordCheckPath, strings.NewReader(body))
		h.ServeHTTP(rr, r)
		if rr.Code != http.StatusBadRequest {
			t.Fatalf("body %q: code %d", body, rr.Code)
		}
	}
}

func TestAuthRateLimitBucket(t *testing.T) {
	if authRateLimitBucket("/api/v1/auth/signup") != "auth" {
		t.Fatal("signup should use auth bucket")
	}
	if authRateLimitBucket(passwordCheckPath) != "auth_pwcheck" {
		t.Fatal("password check should use its own bucket")
	}
	if authRateLimitBucket("/api/v1/courses") != "" {
		t.Fatal("non-auth path should not be auth-limited")
	}
}
