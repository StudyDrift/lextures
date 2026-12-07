package httpserver

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/lextures/lextures/server/internal/apierr"
	"github.com/lextures/lextures/server/internal/auth"
	"github.com/lextures/lextures/server/internal/config"
	managedlearners "github.com/lextures/lextures/server/internal/service/managedlearners"
)

func TestManagedLearners_DisabledReturns404(t *testing.T) {
	d := Deps{Config: config.Config{FFHomeschoolManagedLearners: false}}
	req := httptest.NewRequest(http.MethodGet, "/api/v1/me/dependents", nil)
	rec := httptest.NewRecorder()
	d.handleListDependents()(rec, req)
	if rec.Code != http.StatusNotFound {
		t.Fatalf("status %d", rec.Code)
	}

	coursesReq := httptest.NewRequest(http.MethodGet, "/api/v1/me/dependents/courses", nil)
	coursesRec := httptest.NewRecorder()
	d.handleListDependentCourses()(coursesRec, coursesReq)
	if coursesRec.Code != http.StatusNotFound {
		t.Fatalf("courses status %d", coursesRec.Code)
	}
}

func TestManagedLearnerGuardMiddleware(t *testing.T) {
	signer := auth.NewJWTSigner("01234567890123456789012345678901")
	d := Deps{JWTSigner: signer, Config: config.Config{FFHomeschoolManagedLearners: true}}
	mw := d.managedLearnerGuardMiddleware()
	next := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	})
	handler := mw(next)

	actor := "11111111-1111-4111-8111-111111111111"
	child := "22222222-2222-4222-8222-222222222222"
	token, _, err := signer.SignManagedLearner(actor, child, child+"@managed.lextures.invalid", "", "")
	if err != nil {
		t.Fatalf("sign: %v", err)
	}

	postDeps := httptest.NewRequest(http.MethodPost, "/api/v1/me/dependents", nil)
	postDeps.Header.Set("Authorization", "Bearer "+token)
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, postDeps)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("POST dependents status %d", rec.Code)
	}

	adminReq := httptest.NewRequest(http.MethodGet, "/api/v1/admin-console/users", nil)
	adminReq.Header.Set("Authorization", "Bearer "+token)
	rec2 := httptest.NewRecorder()
	handler.ServeHTTP(rec2, adminReq)
	if rec2.Code != http.StatusForbidden {
		t.Fatalf("admin status %d", rec2.Code)
	}

	courseReq := httptest.NewRequest(http.MethodPost, "/api/v1/courses/abc/quiz-submissions", nil)
	courseReq.Header.Set("Authorization", "Bearer "+token)
	rec3 := httptest.NewRecorder()
	handler.ServeHTTP(rec3, courseReq)
	if rec3.Code != http.StatusOK {
		t.Fatalf("course write should be allowed, got %d", rec3.Code)
	}

	parentRec := httptest.NewRequest(http.MethodPost, "/api/v1/parent/students/"+child+"/records/hours", nil)
	parentRec.Header.Set("Authorization", "Bearer "+token)
	recParent := httptest.NewRecorder()
	handler.ServeHTTP(recParent, parentRec)
	if recParent.Code != http.StatusForbidden {
		t.Fatalf("parent records status %d", recParent.Code)
	}

	// Kid Settings (#775): account deletion is blocked; reading account settings is allowed.
	delAcct := httptest.NewRequest(http.MethodDelete, "/api/v1/settings/account", nil)
	delAcct.Header.Set("Authorization", "Bearer "+token)
	recDel := httptest.NewRecorder()
	handler.ServeHTTP(recDel, delAcct)
	if recDel.Code != http.StatusForbidden {
		t.Fatalf("DELETE settings/account status %d", recDel.Code)
	}
	getAcct := httptest.NewRequest(http.MethodGet, "/api/v1/settings/account", nil)
	getAcct.Header.Set("Authorization", "Bearer "+token)
	recGet := httptest.NewRecorder()
	handler.ServeHTTP(recGet, getAcct)
	if recGet.Code != http.StatusOK {
		t.Fatalf("GET settings/account should pass the guard, got %d", recGet.Code)
	}

	checkoutReq := httptest.NewRequest(http.MethodPost, "/api/v1/marketplace/courses/paid/checkout", nil)
	checkoutReq.Header.Set("Authorization", "Bearer "+token)
	recCheckout := httptest.NewRecorder()
	handler.ServeHTTP(recCheckout, checkoutReq)
	if recCheckout.Code != http.StatusForbidden {
		t.Fatalf("marketplace checkout status %d", recCheckout.Code)
	}

	billingReq := httptest.NewRequest(http.MethodPost, "/api/v1/billing/checkout", nil)
	billingReq.Header.Set("Authorization", "Bearer "+token)
	recBilling := httptest.NewRecorder()
	handler.ServeHTTP(recBilling, billingReq)
	if recBilling.Code != http.StatusForbidden {
		t.Fatalf("billing checkout status %d", recBilling.Code)
	}

	assignReq := httptest.NewRequest(http.MethodPost, "/api/v1/me/purchases/C-STUDY1/assign", nil)
	assignReq.Header.Set("Authorization", "Bearer "+token)
	recAssign := httptest.NewRecorder()
	handler.ServeHTTP(recAssign, assignReq)
	if recAssign.Code != http.StatusForbidden {
		t.Fatalf("assign purchase status %d", recAssign.Code)
	}

	exitReq := httptest.NewRequest(http.MethodDelete, "/api/v1/me/dependents/sessions/current", nil)
	exitReq.Header.Set("Authorization", "Bearer "+token)
	rec4 := httptest.NewRecorder()
	handler.ServeHTTP(rec4, exitReq)
	if rec4.Code != http.StatusOK {
		t.Fatalf("exit status %d", rec4.Code)
	}

	// C4: child accounts cannot create courses or use the starter library.
	for _, tc := range []struct{ method, path string }{
		{http.MethodPost, "/api/v1/courses"},
		{http.MethodPost, "/api/v1/courses/import/from-course"},
		{http.MethodGet, "/api/v1/starter-library"},
		{http.MethodPost, "/api/v1/starter-library/math-3-5/use"},
		{http.MethodPost, "/api/v1/feedback"},
	} {
		req := httptest.NewRequest(tc.method, tc.path, nil)
		req.Header.Set("Authorization", "Bearer "+token)
		rec := httptest.NewRecorder()
		handler.ServeHTTP(rec, req)
		if rec.Code != http.StatusForbidden {
			t.Fatalf("%s %s status %d, want 403", tc.method, tc.path, rec.Code)
		}
	}

	// C5: returning to the parent (password-checked in the handler) passes the guard.
	exitToParent := httptest.NewRequest(http.MethodPost, learnAsExitPath, nil)
	exitToParent.Header.Set("Authorization", "Bearer "+token)
	rec5 := httptest.NewRecorder()
	handler.ServeHTTP(rec5, exitToParent)
	if rec5.Code != http.StatusOK {
		t.Fatalf("exit-to-parent status %d", rec5.Code)
	}
}

func TestAllowLearnAsExitAttempt_LimitsGuesses(t *testing.T) {
	actor := uuid.New()
	now := time.Now()
	for i := 0; i < learnAsExitMaxAttempts; i++ {
		if !allowLearnAsExitAttempt(actor, now) {
			t.Fatalf("attempt %d should be allowed", i+1)
		}
	}
	if allowLearnAsExitAttempt(actor, now) {
		t.Fatal("attempt past the limit should be refused")
	}
	if !allowLearnAsExitAttempt(actor, now.Add(learnAsExitWindow+time.Second)) {
		t.Fatal("window reset should allow a new attempt")
	}
	clearLearnAsExitAttempts(actor)
}

func TestWriteManagedLearnersErr_ConsentRules(t *testing.T) {
	for _, err := range []error{
		managedlearners.ErrAgeAnswerMissing,
		managedlearners.ErrConsentRequired,
		managedlearners.ErrConsentNoticeOutdated,
	} {
		rec := httptest.NewRecorder()
		writeManagedLearnersErr(rec, err)
		if rec.Code != http.StatusBadRequest {
			t.Fatalf("%v: status %d", err, rec.Code)
		}
		if body := rec.Body.String(); !strings.Contains(body, apierr.CodeInvalidInput) {
			t.Fatalf("%v: body %s", err, body)
		}
	}
}
