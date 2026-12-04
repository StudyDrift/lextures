package httpserver

import (
	"math"
	"strings"
	"testing"
)

func TestValidateEnteredPoints(t *testing.T) {
	ten := 10
	zero := 0
	cases := []struct {
		name    string
		points  float64
		worth   *int
		wantErr string
	}{
		{"within max", 7.5, &ten, ""},
		{"equals max", 10, &ten, ""},
		{"above max", 10.5, &ten, "Score cannot exceed 10 points."},
		{"negative", -1, &ten, "Score cannot be negative."},
		{"nan", math.NaN(), nil, "Invalid points value."},
		{"inf", math.Inf(1), nil, "Invalid points value."},
		{"no max reasonable", 250, nil, ""},
		{"no max huge", 99999999, nil, "Score cannot exceed 10000 points."},
		{"zero max treated as uncapped", 50, &zero, ""},
		{"zero max huge", 99999999, &zero, "Score cannot exceed 10000 points."},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := validateEnteredPoints(tc.points, tc.worth)
			if tc.wantErr == "" {
				if got != "" {
					t.Fatalf("expected ok, got %q", got)
				}
				return
			}
			if !strings.HasPrefix(got, tc.wantErr) {
				t.Fatalf("got %q, want prefix %q", got, tc.wantErr)
			}
		})
	}
}
