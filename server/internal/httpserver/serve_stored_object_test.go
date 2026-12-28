package httpserver

import (
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestServeStoredObjectRange(t *testing.T) {
	cases := []struct {
		name     string
		body     io.Reader
		wantCode int
		wantBody string
	}{
		{"seekable honours range", strings.NewReader("0123456789"), http.StatusPartialContent, "234"},
		{"non-seekable sends whole body", io.MultiReader(strings.NewReader("0123456789")), http.StatusOK, "0123456789"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			r := httptest.NewRequest(http.MethodGet, "/", nil)
			r.Header.Set("Range", "bytes=2-4")
			w := httptest.NewRecorder()
			w.Header().Set("Content-Type", "video/mp4")
			serveStoredObject(w, r, tc.body)
			if w.Code != tc.wantCode || w.Body.String() != tc.wantBody {
				t.Fatalf("got %d %q, want %d %q", w.Code, w.Body.String(), tc.wantCode, tc.wantBody)
			}
			if ct := w.Header().Get("Content-Type"); ct != "video/mp4" {
				t.Fatalf("content type changed to %q", ct)
			}
		})
	}
}
