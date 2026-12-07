package homeschoolrecords

import (
	"math"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/lextures/lextures/server/internal/repos/homeschoolrecords"
)

// HoursPerCredit is the Carnegie-unit rule used to suggest credits from logged hours:
// about 120 instructional hours make one high-school credit.
const HoursPerCredit = 120.0

// SuggestCredits proposes a credit value from logged hours, rounded down to the nearest
// quarter credit. It returns nil below a quarter credit (30 hours), so a short course is
// never suggested a full credit. The parent still confirms the value.
func SuggestCredits(hours float64) *float64 {
	if hours <= 0 || math.IsNaN(hours) {
		return nil
	}
	q := math.Floor(hours/HoursPerCredit*4) / 4
	if q < 0.25 {
		return nil
	}
	if q > homeschoolrecords.MaxTranscriptCredits {
		q = homeschoolrecords.MaxTranscriptCredits
	}
	return &q
}

// HoursByCourse totals activity and parent-logged hours per course.
func HoursByCourse(auto []homeschoolrecords.AutoHoursRow, manual []homeschoolrecords.HoursEntry) map[uuid.UUID]float64 {
	out := make(map[uuid.UUID]float64)
	for _, a := range auto {
		if a.CourseID != nil {
			out[*a.CourseID] += a.Hours
		}
	}
	for _, m := range manual {
		if m.CourseID != nil {
			out[*m.CourseID] += m.Hours
		}
	}
	for k, v := range out {
		out[k] = roundHours(v)
	}
	return out
}

// GradeScaleRow is one line of the grading scale printed on the transcript.
type GradeScaleRow struct {
	Letter string
	Range  string
	Points string
}

// TranscriptGradingScale is the standard US 4.0 scale printed on every transcript.
var TranscriptGradingScale = []GradeScaleRow{
	{Letter: "A", Range: "90-100%", Points: "4.0"},
	{Letter: "B", Range: "80-89%", Points: "3.0"},
	{Letter: "C", Range: "70-79%", Points: "2.0"},
	{Letter: "D", Range: "60-69%", Points: "1.0"},
	{Letter: "F", Range: "Below 60%", Points: "0.0"},
}

// FamilyLocation resolves an IANA time zone name, falling back to UTC.
func FamilyLocation(tz *string) *time.Location {
	if tz == nil || strings.TrimSpace(*tz) == "" {
		return time.UTC
	}
	loc, err := time.LoadLocation(strings.TrimSpace(*tz))
	if err != nil {
		return time.UTC
	}
	return loc
}
