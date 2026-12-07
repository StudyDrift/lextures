package httpserver

import (
	"context"
	"encoding/json"
	"net/http"

	"github.com/lextures/lextures/server/internal/apierr"
	"github.com/lextures/lextures/server/internal/auth/hibp"
	pp "github.com/lextures/lextures/server/internal/auth/passwordpolicy"
	"github.com/lextures/lextures/server/internal/repos/passwordpolicy"
)

// passwordCheckPath is the pre-submit password check used by signup / reset forms (M7).
// It is rate-limited per IP with the same rules as signup, in its own bucket so a
// check does not eat into the caller's signup attempts.
const passwordCheckPath = "/api/v1/auth/password-check"

// maxPasswordCheckBody caps the JSON body; passwords are far shorter than this.
const maxPasswordCheckBody = 4 << 10

type passwordCheckBody struct {
	Password string `json:"password"`
}

type passwordCheckResponse struct {
	// OK is true when the password satisfies local policy and is not in the breach list.
	OK bool `json:"ok"`
	// Breached is true when Have I Been Pwned reports the password.
	Breached bool `json:"breached"`
	// BreachCheckAvailable is false when the breach service could not be reached (fail open).
	BreachCheckAvailable bool     `json:"breachCheckAvailable"`
	Violations           []string `json:"violations"`
	Detail               string   `json:"detail,omitempty"`
}

// evaluatePasswordCheck applies the same rules as signup (local policy, then HIBP via
// k-anonymity) without creating anything. The password is never logged or stored.
func evaluatePasswordCheck(ctx context.Context, pol pp.Policy, password string, checker hibp.Checker) passwordCheckResponse {
	if v := pol.LocalViolations(password); len(v) > 0 {
		return passwordCheckResponse{
			OK:                   false,
			BreachCheckAvailable: true,
			Violations:           v,
			Detail:               pp.HumanDetail(pol, v),
		}
	}
	if !pol.CheckHIBP {
		return passwordCheckResponse{OK: true, BreachCheckAvailable: true, Violations: []string{}}
	}
	if checker == nil {
		return passwordCheckResponse{OK: true, BreachCheckAvailable: false, Violations: []string{}}
	}
	res := checker.Check(ctx, password)
	if res.BreachFound {
		return passwordCheckResponse{
			OK:                   false,
			Breached:             true,
			BreachCheckAvailable: true,
			Violations:           []string{"password.hibp_breach"},
			Detail:               pp.BreachMessage,
		}
	}
	return passwordCheckResponse{OK: true, BreachCheckAvailable: res.HIBPAvailable, Violations: []string{}}
}

// handlePasswordCheck serves POST /api/v1/auth/password-check (anonymous, rate-limited).
func (d Deps) handlePasswordCheck() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		r.Body = http.MaxBytesReader(w, r.Body, maxPasswordCheckBody)
		var b passwordCheckBody
		if err := json.NewDecoder(r.Body).Decode(&b); err != nil || b.Password == "" {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "A password is required.")
			return
		}
		if d.Pool == nil {
			apierr.WriteJSON(w, http.StatusServiceUnavailable, apierr.CodeInvalidInput, "Database is not configured.")
			return
		}
		row, err := passwordpolicy.LoadEffective(r.Context(), d.Pool, nil)
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Could not load password policy.")
			return
		}
		out := evaluatePasswordCheck(r.Context(), pp.FromDBRow(row), b.Password, d.passwordChecker())
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		_ = json.NewEncoder(w).Encode(out)
	}
}
