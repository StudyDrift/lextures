package logging

import (
	"bytes"
	"context"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/lextures/lextures/server/internal/apierr"
)

// A client disconnect surfaces as context.Canceled in downstream calls and the
// handler writes 500; the access log must record 499 at INFO, not an ERROR 500.
func TestAccessLog_ClientClosedRequestIsNotServerError(t *testing.T) {
	var buf bytes.Buffer
	prev := slog.Default()
	slog.SetDefault(slog.New(slog.NewJSONHandler(&buf, &slog.HandlerOptions{Level: slog.LevelInfo})))
	t.Cleanup(func() { slog.SetDefault(prev) })

	handler := AccessLog(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		apierr.WriteInternal(w, r, "Failed to load.", r.Context().Err())
	}))

	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	req := httptest.NewRequest(http.MethodGet, "/api/v1/me/permissions", nil).WithContext(ctx)
	handler.ServeHTTP(httptest.NewRecorder(), req)

	out := buf.String()
	if strings.Contains(out, `"level":"ERROR"`) {
		t.Fatalf("client disconnect logged at ERROR: %s", out)
	}
	if !strings.Contains(out, `"status":499`) || !strings.Contains(out, `"client_closed":true`) {
		t.Fatalf("expected status 499 client_closed, got: %s", out)
	}
}

func TestEffectiveStatusKeepsWrittenSuccess(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	req := httptest.NewRequest(http.MethodGet, "/", nil).WithContext(ctx)
	if got := apierr.EffectiveStatus(req, http.StatusOK); got != http.StatusOK {
		t.Fatalf("got %d, want 200", got)
	}
	if got := apierr.EffectiveStatus(httptest.NewRequest(http.MethodGet, "/", nil), http.StatusInternalServerError); got != http.StatusInternalServerError {
		t.Fatalf("live request 500: got %d, want 500", got)
	}
}
