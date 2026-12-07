package homeschoolrecords

import (
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/lextures/lextures/server/internal/repos/homeschoolrecords"
)

func TestSuggestCredits(t *testing.T) {
	cases := []struct {
		hours float64
		want  *float64
	}{
		{0, nil},
		{50.0 / 60, nil}, // a 50-minute starter is never a credit
		{29, nil},
		{30, ptr(0.25)},
		{65, ptr(0.5)},
		{120, ptr(1)},
		{185, ptr(1.5)},
		{5000, ptr(homeschoolrecords.MaxTranscriptCredits)},
	}
	for _, c := range cases {
		got := SuggestCredits(c.hours)
		if (got == nil) != (c.want == nil) || (got != nil && *got != *c.want) {
			t.Errorf("SuggestCredits(%v) = %v, want %v", c.hours, deref(got), deref(c.want))
		}
	}
}

func TestHoursByCourse(t *testing.T) {
	a, b := uuid.New(), uuid.New()
	got := HoursByCourse(
		[]homeschoolrecords.AutoHoursRow{{CourseID: &a, Hours: 1.5}, {Hours: 9}},
		[]homeschoolrecords.HoursEntry{{CourseID: &a, Hours: 2}, {CourseID: &b, Hours: 0.25}},
	)
	if got[a] != 3.5 || got[b] != 0.25 || len(got) != 2 {
		t.Fatalf("unexpected totals: %v", got)
	}
}

func TestFamilyLocation(t *testing.T) {
	ny := "America/Denver"
	loc := FamilyLocation(&ny)
	// 2026-12-07 03:00 UTC is still Dec 6 in Denver.
	when := time.Date(2026, 12, 7, 3, 0, 0, 0, time.UTC)
	if got := when.In(loc).Format("2006-01-02"); got != "2026-12-06" {
		t.Fatalf("family date = %s", got)
	}
	bad := "Not/AZone"
	if FamilyLocation(&bad) != time.UTC || FamilyLocation(nil) != time.UTC {
		t.Fatal("expected UTC fallback")
	}
}

func ptr(v float64) *float64 { return &v }

func deref(p *float64) any {
	if p == nil {
		return nil
	}
	return *p
}
