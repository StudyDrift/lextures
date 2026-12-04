package apierr

import (
	"context"
	"errors"
	"net/http"
)

// StatusClientClosedRequest is the non-standard 499 status (nginx convention)
// used in logs and metrics when the client disconnected before a response.
const StatusClientClosedRequest = 499

// EffectiveStatus returns the status to log and count for a finished request.
// When the client went away (request context canceled) and the handler wrote no
// status or a 5xx — typically because a downstream call failed with
// context.Canceled — the request is reported as 499 instead of a server error.
// A response written successfully before the disconnect keeps its own status.
func EffectiveStatus(r *http.Request, status int) int {
	if r == nil || (status != 0 && status < http.StatusInternalServerError) {
		return status
	}
	if errors.Is(r.Context().Err(), context.Canceled) {
		return StatusClientClosedRequest
	}
	return status
}
