package misconceptions

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type MisconceptionRow struct {
	ID              uuid.UUID
	CourseID        uuid.UUID
	ConceptID       *uuid.UUID
	Name            string
	Description     *string
	RemediationBody *string
	RemediationURL  *string
	Locale          string
	IsSeed          bool
	CreatedAt       time.Time
	UpdatedAt       time.Time
}

type QuestionOptionMisconceptionTagRow struct {
	OptionID        uuid.UUID
	MisconceptionID uuid.UUID
}

// MisconceptionSummaryRow is one recurring misconception for a learner in a course.
type MisconceptionSummaryRow struct {
	MisconceptionID uuid.UUID
	Name            string
	TriggerCount    int64
}

// ListRecurringForUserCourse returns misconceptions the learner triggered at least minTriggers times.
func ListRecurringForUserCourse(ctx context.Context, pool *pgxpool.Pool, userID, courseID uuid.UUID, minTriggers int64) ([]MisconceptionSummaryRow, error) {
	rows, err := pool.Query(ctx, `
SELECT m.id AS misconception_id, m.name, COUNT(*)::bigint AS trigger_count
FROM course.misconception_events e
INNER JOIN course.misconceptions m ON m.id = e.misconception_id
WHERE e.user_id = $1 AND e.course_id = $2
GROUP BY m.id, m.name
HAVING COUNT(*) >= $3
ORDER BY trigger_count DESC
`, userID, courseID, minTriggers)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []MisconceptionSummaryRow
	for rows.Next() {
		var r MisconceptionSummaryRow
		if err := rows.Scan(&r.MisconceptionID, &r.Name, &r.TriggerCount); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

func CountAllEventsForUserCourse(ctx context.Context, pool *pgxpool.Pool, userID, courseID uuid.UUID) (int64, error) {
	var n int64
	err := pool.QueryRow(ctx, `
SELECT COUNT(*)::bigint FROM course.misconception_events WHERE user_id = $1 AND course_id = $2
`, userID, courseID).Scan(&n)
	return n, err
}

const misconceptionColumns = `id, course_id, concept_id, name, description, remediation_body, remediation_url,
       locale, is_seed, created_at, updated_at`

func scanMisconception(row interface{ Scan(dest ...any) error }) (MisconceptionRow, error) {
	var m MisconceptionRow
	err := row.Scan(&m.ID, &m.CourseID, &m.ConceptID, &m.Name, &m.Description, &m.RemediationBody,
		&m.RemediationURL, &m.Locale, &m.IsSeed, &m.CreatedAt, &m.UpdatedAt)
	return m, err
}

// ListForCourse returns the course misconception library, optionally filtered by concept
// and a case-insensitive substring of name/description. limit is clamped to 1..500.
func ListForCourse(ctx context.Context, pool *pgxpool.Pool, courseID uuid.UUID, conceptID *uuid.UUID, q string, limit int) ([]MisconceptionRow, error) {
	if limit < 1 {
		limit = 1
	}
	if limit > 500 {
		limit = 500
	}
	var needle *string
	if t := strings.TrimSpace(q); t != "" {
		p := "%" + strings.ToLower(t) + "%"
		needle = &p
	}
	rows, err := pool.Query(ctx, `
SELECT `+misconceptionColumns+`
FROM course.misconceptions
WHERE course_id = $1
  AND ($2::uuid IS NULL OR concept_id = $2)
  AND ($3::text IS NULL OR lower(name) LIKE $3 OR lower(COALESCE(description, '')) LIKE $3)
ORDER BY name ASC
LIMIT $4
`, courseID, conceptID, needle, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []MisconceptionRow{}
	for rows.Next() {
		m, err := scanMisconception(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, m)
	}
	return out, rows.Err()
}

// GetByID loads one misconception scoped to the course. Returns nil when absent.
func GetByID(ctx context.Context, pool *pgxpool.Pool, courseID, id uuid.UUID) (*MisconceptionRow, error) {
	m, err := scanMisconception(pool.QueryRow(ctx, `
SELECT `+misconceptionColumns+`
FROM course.misconceptions
WHERE id = $1 AND course_id = $2
`, id, courseID))
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &m, nil
}

// InsertMisconceptionParams is the column set for a new library entry.
type InsertMisconceptionParams struct {
	CourseID        uuid.UUID
	ConceptID       *uuid.UUID
	Name            string
	Description     *string
	RemediationBody *string
	RemediationURL  *string
	Locale          string
	IsSeed          bool
}

// Insert creates a misconception and returns its id.
func Insert(ctx context.Context, pool *pgxpool.Pool, p InsertMisconceptionParams) (uuid.UUID, error) {
	var id uuid.UUID
	err := pool.QueryRow(ctx, `
INSERT INTO course.misconceptions
    (course_id, concept_id, name, description, remediation_body, remediation_url, locale, is_seed)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
RETURNING id
`, p.CourseID, p.ConceptID, p.Name, p.Description, p.RemediationBody, p.RemediationURL, p.Locale, p.IsSeed).Scan(&id)
	return id, err
}

// SeedEntry is one built-in library misconception (already trimmed by the caller).
type SeedEntry struct {
	Name            string
	Description     *string
	RemediationBody *string
	RemediationURL  *string
}

// ImportSeeds inserts seed entries into the course library in one transaction.
// When replaceExisting is true, existing seed rows are deleted first; otherwise
// entries whose name already exists (case-insensitive) are skipped.
func ImportSeeds(ctx context.Context, pool *pgxpool.Pool, courseID uuid.UUID, entries []SeedEntry, replaceExisting bool) (imported, skipped int, err error) {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return 0, 0, err
	}
	defer func() { _ = tx.Rollback(ctx) }() // no-op after Commit

	if replaceExisting {
		if _, err := tx.Exec(ctx, `DELETE FROM course.misconceptions WHERE course_id = $1 AND is_seed = TRUE`, courseID); err != nil {
			return 0, 0, err
		}
	}
	for _, e := range entries {
		if strings.TrimSpace(e.Name) == "" {
			skipped++
			continue
		}
		var exists bool
		if err := tx.QueryRow(ctx, `
SELECT EXISTS (
    SELECT 1 FROM course.misconceptions
    WHERE course_id = $1 AND lower(trim(name)) = lower(trim($2::text))
)
`, courseID, e.Name).Scan(&exists); err != nil {
			return 0, 0, err
		}
		if exists {
			skipped++
			continue
		}
		if _, err := tx.Exec(ctx, `
INSERT INTO course.misconceptions
    (course_id, name, description, remediation_body, remediation_url, locale, is_seed)
VALUES ($1, $2, $3, $4, $5, 'en', TRUE)
`, courseID, e.Name, e.Description, e.RemediationBody, e.RemediationURL); err != nil {
			return 0, 0, err
		}
		imported++
	}
	if err := tx.Commit(ctx); err != nil {
		return 0, 0, err
	}
	return imported, skipped, nil
}
