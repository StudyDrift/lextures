package httpserver

import (
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/lextures/lextures/server/internal/httpserver/kernel"
	"github.com/lextures/lextures/server/internal/repos/misconceptions"
	"github.com/lextures/lextures/server/internal/service/misconception"
)

const misconceptionDenyMessage = "You do not have permission to manage misconceptions in this course."

type misconceptionAPI struct {
	ID              string  `json:"id"`
	CourseID        string  `json:"courseId"`
	ConceptID       *string `json:"conceptId,omitempty"`
	Name            string  `json:"name"`
	Description     *string `json:"description,omitempty"`
	RemediationBody *string `json:"remediationBody,omitempty"`
	RemediationURL  *string `json:"remediationUrl,omitempty"`
	Locale          string  `json:"locale"`
	IsSeed          bool    `json:"isSeed"`
}

func misconceptionRowToAPI(r misconceptions.MisconceptionRow) misconceptionAPI {
	out := misconceptionAPI{
		ID:              r.ID.String(),
		CourseID:        r.CourseID.String(),
		Name:            r.Name,
		Description:     r.Description,
		RemediationBody: r.RemediationBody,
		RemediationURL:  r.RemediationURL,
		Locale:          r.Locale,
		IsSeed:          r.IsSeed,
	}
	if r.ConceptID != nil {
		s := r.ConceptID.String()
		out.ConceptID = &s
	}
	return out
}

// registerMisconceptionRoutes wires the course misconception library (plan 1.10).
// The report endpoint lives with the question bank handlers.
func (d Deps) registerMisconceptionRoutes(r chi.Router) {
	r.Get("/api/v1/courses/{course_code}/misconceptions", d.handleMisconceptionsList())
	r.Post("/api/v1/courses/{course_code}/misconceptions", d.handleMisconceptionsCreate())
	r.Post("/api/v1/courses/{course_code}/misconceptions/import-seed-library", d.handleMisconceptionsImportSeedLibrary())
}

// handleMisconceptionsList is GET /api/v1/courses/{course_code}/misconceptions.
func (d Deps) handleMisconceptionsList() http.HandlerFunc {
	return kernel.GET(d.kernelAccess(),
		kernel.RequireCoursePermission("item:create", misconceptionDenyMessage),
		func(ctx *kernel.Ctx) ([]misconceptionAPI, error) {
			q := ctx.R.URL.Query()
			var conceptID *uuid.UUID
			if raw := strings.TrimSpace(q.Get("conceptId")); raw != "" {
				id, err := uuid.Parse(raw)
				if err != nil {
					return nil, kernel.InvalidInput("Invalid conceptId.")
				}
				conceptID = &id
			}
			limit := 200
			if raw := strings.TrimSpace(q.Get("limit")); raw != "" {
				n, err := strconv.Atoi(raw)
				if err != nil {
					return nil, kernel.InvalidInput("Invalid limit.")
				}
				limit = n
			}
			rows, err := misconceptions.ListForCourse(ctx, d.Pool, ctx.CourseID, conceptID, q.Get("q"), limit)
			if err != nil {
				return nil, kernel.Internal("Could not load misconceptions.", err)
			}
			out := make([]misconceptionAPI, 0, len(rows))
			for _, row := range rows {
				out = append(out, misconceptionRowToAPI(row))
			}
			return out, nil
		},
	)
}

type misconceptionCreateIn struct {
	Name            string     `json:"name"`
	ConceptID       *uuid.UUID `json:"conceptId"`
	Description     *string    `json:"description"`
	RemediationBody *string    `json:"remediationBody"`
	RemediationURL  *string    `json:"remediationUrl"`
	Locale          *string    `json:"locale"`
}

// handleMisconceptionsCreate is POST /api/v1/courses/{course_code}/misconceptions.
func (d Deps) handleMisconceptionsCreate() http.HandlerFunc {
	return kernel.POST(d.kernelAccess(),
		kernel.RequireCoursePermission("item:create", misconceptionDenyMessage),
		func(ctx *kernel.Ctx, body misconceptionCreateIn) (misconceptionAPI, error) {
			name := strings.TrimSpace(body.Name)
			if name == "" {
				return misconceptionAPI{}, kernel.InvalidInput("name is required.")
			}
			locale := "en"
			if body.Locale != nil {
				locale = strings.TrimSpace(*body.Locale)
				if locale == "" {
					return misconceptionAPI{}, kernel.InvalidInput("locale cannot be empty.")
				}
			}
			id, err := misconceptions.Insert(ctx, d.Pool, misconceptions.InsertMisconceptionParams{
				CourseID:        ctx.CourseID,
				ConceptID:       body.ConceptID,
				Name:            name,
				Description:     body.Description,
				RemediationBody: body.RemediationBody,
				RemediationURL:  body.RemediationURL,
				Locale:          locale,
			})
			if err != nil {
				return misconceptionAPI{}, kernel.Internal("Could not create misconception.", err)
			}
			row, err := misconceptions.GetByID(ctx, d.Pool, ctx.CourseID, id)
			if err != nil {
				return misconceptionAPI{}, kernel.Internal("Could not load misconception.", err)
			}
			if row == nil {
				return misconceptionAPI{}, kernel.NotFound("Misconception not found.")
			}
			return misconceptionRowToAPI(*row), nil
		},
	)
}

type misconceptionImportSeedIn struct {
	ReplaceExistingSeeds bool `json:"replaceExistingSeeds"`
}

type misconceptionImportSeedOut struct {
	Imported int `json:"imported"`
	Skipped  int `json:"skipped"`
}

// handleMisconceptionsImportSeedLibrary is
// POST /api/v1/courses/{course_code}/misconceptions/import-seed-library.
// It copies the built-in K–12 library into the course; with replaceExistingSeeds
// it first deletes the course's existing seed rows (instructor-authored rows are kept).
func (d Deps) handleMisconceptionsImportSeedLibrary() http.HandlerFunc {
	return kernel.POST(d.kernelAccess(),
		kernel.RequireCoursePermission("item:create", misconceptionDenyMessage),
		func(ctx *kernel.Ctx, body misconceptionImportSeedIn) (misconceptionImportSeedOut, error) {
			entries, err := misconception.SeedLibrary()
			if err != nil {
				return misconceptionImportSeedOut{}, kernel.Internal("Built-in misconception library is unavailable.", err)
			}
			imported, skipped, err := misconceptions.ImportSeeds(ctx, d.Pool, ctx.CourseID, entries, body.ReplaceExistingSeeds)
			if err != nil {
				return misconceptionImportSeedOut{}, kernel.Internal("Could not import the misconception library.", err)
			}
			return misconceptionImportSeedOut{Imported: imported, Skipped: skipped}, nil
		},
	)
}
