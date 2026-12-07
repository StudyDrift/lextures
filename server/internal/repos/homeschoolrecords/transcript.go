package homeschoolrecords

import (
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/lextures/lextures/server/internal/service/coursefinalgrade"
)

// Credit sources for TranscriptCourse.CreditsSource.
const (
	CreditsSourceParent  = "parent"
	CreditsSourceCatalog = "catalog"
	CreditsSourceUnset   = ""
)

// InProgressGrade marks a course with no final or running grade yet.
const InProgressGrade = "IP"

// MaxTranscriptCredits bounds a parent-entered credit value.
const MaxTranscriptCredits = 10.0

// TranscriptCourse is one enrollment line for a year-end transcript.
type TranscriptCourse struct {
	CourseID   uuid.UUID
	CourseCode string
	Title      string
	// Credits is nil until the parent sets a value (or a catalog section carries one).
	Credits       *float64
	CreditsSource string
	FinalGrade    string
	Percent       *float64
	TermLabel     string
}

// ListTranscriptCourses returns active student enrollments overlapping the school-year window.
// Credits come from the parent's per-course value, then a catalog section, and are otherwise unset.
func ListTranscriptCourses(ctx context.Context, pool *pgxpool.Pool, parentID, studentID uuid.UUID, from, to time.Time) ([]TranscriptCourse, error) {
	rows, err := pool.Query(ctx, `
SELECT
    c.id,
    c.course_code,
    c.title,
    htc.credits::float8 AS parent_credits,
    (SELECT cs.credits FROM catalog.catalog_sections cs
     WHERE cs.lms_course_id = c.id
     ORDER BY cs.updated_at DESC NULLS LAST LIMIT 1)::float8 AS catalog_credits,
    (
        SELECT fgs.final_grade FROM course.final_grade_submissions fgs
        WHERE fgs.enrollment_id = ce.id
        ORDER BY fgs.submitted_at DESC LIMIT 1
    ) AS final_grade,
    COALESCE(tr.name, '') AS term_label,
    c.created_at
FROM course.course_enrollments ce
JOIN course.courses c ON c.id = ce.course_id
LEFT JOIN tenant.terms tr ON tr.id = c.term_id
LEFT JOIN course.enrollment_roles er ON er.role_key = ce.role
LEFT JOIN "user".homeschool_transcript_credits htc
       ON htc.parent_user_id = $4 AND htc.student_user_id = ce.user_id AND htc.course_id = c.id
WHERE ce.user_id = $1
  AND ce.active = TRUE
  AND (er.is_student_equivalent IS TRUE OR ce.role = 'student')
  AND COALESCE(c.archived, false) = false
  AND (
        (tr.start_date IS NOT NULL AND tr.start_date <= $3::date AND (tr.end_date IS NULL OR tr.end_date >= $2::date))
     OR (tr.start_date IS NULL AND c.created_at < ($3::date + INTERVAL '1 day') AND c.created_at >= $2::date)
  )
ORDER BY tr.start_date NULLS LAST, c.course_code
`, studentID, from, to, parentID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]TranscriptCourse, 0)
	now := time.Now().UTC()
	for rows.Next() {
		var r TranscriptCourse
		var final *string
		var createdAt time.Time
		var parentCredits, catalogCredits *float64
		if err := rows.Scan(&r.CourseID, &r.CourseCode, &r.Title, &parentCredits, &catalogCredits, &final, &r.TermLabel, &createdAt); err != nil {
			return nil, err
		}
		switch {
		case parentCredits != nil:
			r.Credits, r.CreditsSource = parentCredits, CreditsSourceParent
		case catalogCredits != nil:
			r.Credits, r.CreditsSource = catalogCredits, CreditsSourceCatalog
		}
		if final != nil {
			r.FinalGrade = *final
		}
		if pct, err := coursefinalgrade.PercentForStudent(ctx, pool, r.CourseID, studentID, now); err == nil && pct != nil {
			r.Percent = pct
			if r.FinalGrade == "" {
				r.FinalGrade = fmt.Sprintf("%.0f%%", *pct)
			}
		}
		if r.FinalGrade == "" {
			r.FinalGrade = InProgressGrade
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

// SetTranscriptCredits stores the parent's credit value for one course; nil clears it.
func SetTranscriptCredits(ctx context.Context, pool *pgxpool.Pool, parentID, studentID, courseID uuid.UUID, credits *float64) error {
	if credits == nil {
		_, err := pool.Exec(ctx, `
DELETE FROM "user".homeschool_transcript_credits
WHERE parent_user_id = $1 AND student_user_id = $2 AND course_id = $3
`, parentID, studentID, courseID)
		return err
	}
	if *credits < 0 || *credits > MaxTranscriptCredits {
		return fmt.Errorf("homeschoolrecords: credits out of range: %v", *credits)
	}
	_, err := pool.Exec(ctx, `
INSERT INTO "user".homeschool_transcript_credits (parent_user_id, student_user_id, course_id, credits, updated_at)
VALUES ($1, $2, $3, $4, now())
ON CONFLICT (parent_user_id, student_user_id, course_id) DO UPDATE SET
    credits = EXCLUDED.credits,
    updated_at = now()
`, parentID, studentID, courseID, *credits)
	return err
}

// StudentEnrolledInCourse reports whether the learner has an active enrollment in the course.
func StudentEnrolledInCourse(ctx context.Context, pool *pgxpool.Pool, studentID, courseID uuid.UUID) (bool, error) {
	var ok bool
	err := pool.QueryRow(ctx, `
SELECT EXISTS (
    SELECT 1 FROM course.course_enrollments
    WHERE user_id = $1 AND course_id = $2 AND active = TRUE
)`, studentID, courseID).Scan(&ok)
	return ok, err
}
