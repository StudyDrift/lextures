package starterlibrary

import (
	"context"
	"fmt"
	"strings"

	"github.com/lextures/lextures/server/internal/models/coursemodulequiz"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/lextures/lextures/server/internal/repos/course"
	starterrepo "github.com/lextures/lextures/server/internal/repos/starterlibrary"
)

// CopyResult is the editable course created from a starter outline.
type CopyResult struct {
	CourseID   uuid.UUID
	CourseCode string
	Title      string
}

// CopyForUser creates a published, editable course owned by userID.
func CopyForUser(ctx context.Context, pool *pgxpool.Pool, userID uuid.UUID, outline Course) (*CopyResult, error) {
	if pool == nil {
		return nil, fmt.Errorf("database unavailable")
	}
	if userID == uuid.Nil {
		return nil, fmt.Errorf("user is required")
	}
	title := strings.TrimSpace(outline.Title)
	if title == "" {
		return nil, fmt.Errorf("title is required")
	}
	if len(outline.Modules) == 0 {
		return nil, fmt.Errorf("course has no modules")
	}

	// The description is learner-visible: keep it to the summary and standards.
	// Notes for the parent go on an unpublished page (see ParentNotesMarkdown).
	description := strings.TrimSpace(outline.Summary)
	if len(outline.Standards) > 0 {
		description = strings.TrimSpace(description + "\n\nStandards: " + strings.Join(outline.Standards, ", ") + ".")
	}

	var grades []string
	if ValidBand(outline.GradeBand) {
		grades = []string{outline.GradeBand}
	}

	created, err := course.CreateCourse(ctx, pool, userID, title, description, "traditional", nil, nil, grades)
	if err != nil {
		return nil, err
	}
	courseID, err := uuid.Parse(created.ID)
	if err != nil {
		_ = course.DeleteByCode(ctx, pool, created.CourseCode)
		return nil, fmt.Errorf("created course id: %w", err)
	}

	modules := RepoModules(outline)
	if err := starterrepo.InsertPublishedOutline(ctx, pool, courseID, modules); err != nil {
		_ = course.DeleteByCode(ctx, pool, created.CourseCode)
		return nil, err
	}
	if err := course.SetPublished(ctx, pool, created.CourseCode, true); err != nil {
		_ = course.DeleteByCode(ctx, pool, created.CourseCode)
		return nil, err
	}
	return &CopyResult{CourseID: courseID, CourseCode: created.CourseCode, Title: created.Title}, nil
}

// ParentNotesPageTitle is the unpublished, parent-only page added to the first module.
const ParentNotesPageTitle = "Notes for the parent"

// ParentNotesMarkdown is the parent-only guidance that used to sit in the learner's first page.
func ParentNotesMarkdown(c Course) string {
	var b strings.Builder
	b.WriteString("**Only you see this page.** It stays unpublished, so your learner does not see it. Do not publish it.\n\n")
	b.WriteString("This is a starter copy from the starter library. Change the wording, add a page, or skip a part you already taught. Edit any example so it matches your learner.\n\n")
	if goal := strings.TrimSpace(c.Goal); goal != "" {
		b.WriteString("**Goal:** " + goal + "\n\n")
	}
	if c.EstimatedMinutes > 0 {
		fmt.Fprintf(&b, "**Time:** about %d minutes in total. Split it across sittings if that suits your learner.\n\n", c.EstimatedMinutes)
	}
	if len(c.Standards) > 0 {
		b.WriteString("**Standards:** " + strings.Join(c.Standards, ", ") + "\n\n")
	}
	if c.HasQuiz() {
		b.WriteString("**Quick check:** the quiz at the end is scored automatically, so it appears in grades and progress. Your learner can retake it, and the best score counts.")
	}
	return strings.TrimSpace(b.String())
}

// RepoModules converts an outline into repo rows: learner pages and quizzes published,
// plus an unpublished parent notes page at the top of the first module.
func RepoModules(outline Course) []starterrepo.Module {
	modules := make([]starterrepo.Module, 0, len(outline.Modules))
	for i, mod := range outline.Modules {
		pages := make([]starterrepo.Page, 0, len(mod.Pages)+1)
		if i == 0 {
			pages = append(pages, starterrepo.Page{
				Title:     ParentNotesPageTitle,
				Markdown:  ParentNotesMarkdown(outline),
				StaffOnly: true,
			})
		}
		for _, page := range mod.Pages {
			pages = append(pages, starterrepo.Page{Title: page.Title, Markdown: page.Markdown})
		}
		rm := starterrepo.Module{Title: mod.Title, Pages: pages}
		if mod.Quiz != nil && len(mod.Quiz.Questions) > 0 {
			rm.Quiz = &starterrepo.Quiz{
				Title:     mod.Quiz.Title,
				Markdown:  mod.Quiz.Intro,
				Questions: quizQuestions(mod.Quiz.Questions),
			}
		}
		modules = append(modules, rm)
	}
	return modules
}

func quizQuestions(in []QuizQuestion) []coursemodulequiz.QuizQuestion {
	out := make([]coursemodulequiz.QuizQuestion, 0, len(in))
	for _, q := range in {
		if q.Correct < 0 || q.Correct >= len(q.Choices) {
			continue
		}
		correct := uint(q.Correct)
		qt := "multiple_choice"
		if len(q.Choices) == 2 && q.Choices[0] == "True" && q.Choices[1] == "False" {
			qt = "true_false"
		}
		out = append(out, coursemodulequiz.QuizQuestion{
			ID:                 uuid.NewString(),
			Prompt:             q.Prompt,
			QuestionType:       qt,
			Choices:            append([]string(nil), q.Choices...),
			TypeConfig:         []byte("{}"),
			CorrectChoiceIndex: &correct,
			Required:           true,
			Points:             1,
			EstimatedMinutes:   1,
		})
	}
	return out
}
