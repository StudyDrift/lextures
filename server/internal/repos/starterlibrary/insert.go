// Package starterlibrary writes a published starter outline into an existing course.
package starterlibrary

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/lextures/lextures/server/internal/models/coursemodulequiz"
	"github.com/lextures/lextures/server/internal/repos/coursestructure"
)

// Page is one content page to insert under a module.
type Page struct {
	Title    string
	Markdown string
	// StaffOnly pages are inserted unpublished so only course staff (the parent) see them.
	StaffOnly bool
}

// Quiz is an auto-graded quiz inserted after a module's pages.
type Quiz struct {
	Title     string
	Markdown  string
	Questions []coursemodulequiz.QuizQuestion
}

// Module is a module, its pages, and an optional quiz.
type Module struct {
	Title string
	Pages []Page
	Quiz  *Quiz
}

// InsertPublishedOutline inserts modules, content pages, and quizzes in one transaction.
// Everything is published except pages marked StaffOnly.
func InsertPublishedOutline(ctx context.Context, pool *pgxpool.Pool, courseID uuid.UUID, modules []Module) error {
	if pool == nil {
		return errors.New("db pool is nil")
	}
	if courseID == uuid.Nil {
		return errors.New("course id is required")
	}
	if len(modules) == 0 {
		return errors.New("at least one module is required")
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	for mi, mod := range modules {
		title := strings.TrimSpace(mod.Title)
		if title == "" {
			return fmt.Errorf("module %d: title is required", mi+1)
		}
		if err := coursestructure.ValidateItemTitle(title); err != nil {
			return err
		}
		if len(mod.Pages) == 0 {
			return fmt.Errorf("module %q: at least one page is required", title)
		}

		var moduleID uuid.UUID
		if err := tx.QueryRow(ctx, `
INSERT INTO course.course_structure_items (
	course_id, sort_order, kind, title, parent_id, published, visible_from, archived
) VALUES ($1, $2, 'module', $3, NULL, true, NULL, false)
RETURNING id
`, courseID, mi, title).Scan(&moduleID); err != nil {
			return fmt.Errorf("insert module %q: %w", title, err)
		}

		for pi, page := range mod.Pages {
			pageTitle := strings.TrimSpace(page.Title)
			if pageTitle == "" {
				return fmt.Errorf("module %q page %d: title is required", title, pi+1)
			}
			if err := coursestructure.ValidateItemTitle(pageTitle); err != nil {
				return err
			}
			var pageID uuid.UUID
			if err := tx.QueryRow(ctx, `
INSERT INTO course.course_structure_items (
	course_id, sort_order, kind, title, parent_id, published, visible_from, archived
) VALUES ($1, $2, 'content_page', $3, $4, $5, NULL, false)
RETURNING id
`, courseID, pi, pageTitle, moduleID, !page.StaffOnly).Scan(&pageID); err != nil {
				return fmt.Errorf("insert page %q: %w", pageTitle, err)
			}
			if _, err := tx.Exec(ctx, `
INSERT INTO course.module_content_pages (structure_item_id, markdown)
VALUES ($1, $2)
`, pageID, page.Markdown); err != nil {
				return fmt.Errorf("insert page body %q: %w", pageTitle, err)
			}
		}
		if mod.Quiz != nil && len(mod.Quiz.Questions) > 0 {
			if err := insertQuiz(ctx, tx, courseID, moduleID, len(mod.Pages), *mod.Quiz); err != nil {
				return err
			}
		}
	}

	return tx.Commit(ctx)
}

// insertQuiz adds a published, auto-graded quiz worth one point per question.
// Retakes are unlimited and the highest attempt counts.
func insertQuiz(ctx context.Context, tx pgx.Tx, courseID, moduleID uuid.UUID, sortOrder int, quiz Quiz) error {
	title := strings.TrimSpace(quiz.Title)
	if title == "" {
		title = "Quick check"
	}
	if err := coursestructure.ValidateItemTitle(title); err != nil {
		return err
	}
	qJSON, err := json.Marshal(quiz.Questions)
	if err != nil {
		return fmt.Errorf("encode quiz %q: %w", title, err)
	}
	var points int32
	for _, q := range quiz.Questions {
		points += q.Points
	}
	var quizID uuid.UUID
	if err := tx.QueryRow(ctx, `
INSERT INTO course.course_structure_items (
	course_id, sort_order, kind, title, parent_id, published, visible_from, archived
) VALUES ($1, $2, 'quiz', $3, $4, true, NULL, false)
RETURNING id
`, courseID, sortOrder, title, moduleID).Scan(&quizID); err != nil {
		return fmt.Errorf("insert quiz %q: %w", title, err)
	}
	if _, err := tx.Exec(ctx, `
INSERT INTO course.module_quizzes (
	structure_item_id, markdown, questions_json, points_worth,
	max_attempts, unlimited_attempts, grade_attempt_policy,
	show_score_timing, review_visibility, review_when, late_submission_policy, updated_at
) VALUES ($1, $2, $3::jsonb, $4, 1, true, 'highest', 'immediate', 'full', 'after_submit', 'allow', NOW())
`, quizID, quiz.Markdown, qJSON, points); err != nil {
		return fmt.Errorf("insert quiz body %q: %w", title, err)
	}
	return nil
}
