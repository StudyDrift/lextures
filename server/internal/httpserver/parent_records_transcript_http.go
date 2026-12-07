package httpserver

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/lextures/lextures/server/internal/apierr"
	"github.com/lextures/lextures/server/internal/repos/homeschoolrecords"
	"github.com/lextures/lextures/server/internal/repos/user"
	hsvc "github.com/lextures/lextures/server/internal/service/homeschoolrecords"
)

// CodeSchoolNameRequired tells the client to ask for the homeschool name before exporting.
const CodeSchoolNameRequired = "SCHOOL_NAME_REQUIRED"

func (d Deps) loadStudentGradeLevel(r *http.Request, studentID uuid.UUID) string {
	gl, err := user.GetGradeLevel(r.Context(), d.Pool, studentID)
	if err != nil || gl == nil {
		return ""
	}
	return strings.TrimSpace(*gl)
}

// handleParentStudentTranscript is GET /api/v1/parent/students/{sid}/records/transcript:
// the transcript preview with per-course credits, suggested credits, and logged hours (C8).
func (d Deps) handleParentStudentTranscript() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		parentID, _, studentID, ok := d.parentRecordsAuth(w, r)
		if !ok {
			return
		}
		settings, win, log, ok := d.buildStudentTranscriptHours(w, r, parentID, studentID)
		if !ok {
			return
		}
		courses, err := homeschoolrecords.ListTranscriptCourses(r.Context(), d.Pool, parentID, studentID, win.From, win.To)
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load transcript courses.")
			return
		}
		out := make([]map[string]any, 0, len(courses))
		for _, c := range courses {
			hours := log[c.CourseID]
			row := map[string]any{
				"courseId":         c.CourseID.String(),
				"title":            c.Title,
				"credits":          c.Credits,
				"creditsSource":    c.CreditsSource,
				"suggestedCredits": hsvc.SuggestCredits(hours),
				"loggedHours":      hours,
				"finalGrade":       c.FinalGrade,
				"termLabel":        c.TermLabel,
			}
			out = append(out, row)
		}
		writeJSON(w, http.StatusOK, map[string]any{
			"schoolYear":     win.Label,
			"schoolName":     settings.SchoolName,
			"studentName":    d.loadStudentDisplayName(r, studentID),
			"gradeLevel":     d.loadStudentGradeLevel(r, studentID),
			"hoursPerCredit": hsvc.HoursPerCredit,
			"courses":        out,
		})
	}
}

func (d Deps) buildStudentTranscriptHours(w http.ResponseWriter, r *http.Request, parentID, studentID uuid.UUID) (homeschoolrecords.Settings, hsvc.SchoolYearWindow, map[uuid.UUID]float64, bool) {
	settings, win, ok := d.resolveSchoolYearWindow(w, r, parentID)
	if !ok {
		return settings, win, nil, false
	}
	auto, err := homeschoolrecords.ListAutoHours(r.Context(), d.Pool, studentID, win.From, win.To)
	if err != nil {
		apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load activity hours.")
		return settings, win, nil, false
	}
	manual, err := homeschoolrecords.ListManualHours(r.Context(), d.Pool, studentID, win.From, win.To)
	if err != nil {
		apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load hours entries.")
		return settings, win, nil, false
	}
	return settings, win, hsvc.HoursByCourse(auto, manual), true
}

// handleParentStudentTranscriptCredits is PUT .../records/transcript/credits/{courseId}
// with {"credits": number|null}; null clears the parent's value.
func (d Deps) handleParentStudentTranscriptCredits() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		parentID, _, studentID, ok := d.parentRecordsAuth(w, r)
		if !ok {
			return
		}
		courseID, err := uuid.Parse(strings.TrimSpace(chi.URLParam(r, "courseId")))
		if err != nil {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid course id.")
			return
		}
		var body struct {
			Credits *float64 `json:"credits"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid JSON body.")
			return
		}
		if body.Credits != nil && (*body.Credits < 0 || *body.Credits > homeschoolrecords.MaxTranscriptCredits) {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput,
				fmt.Sprintf("credits must be between 0 and %.0f.", homeschoolrecords.MaxTranscriptCredits))
			return
		}
		enrolled, err := homeschoolrecords.StudentEnrolledInCourse(r.Context(), d.Pool, studentID, courseID)
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to verify course.")
			return
		}
		if !enrolled {
			apierr.WriteJSON(w, http.StatusNotFound, apierr.CodeNotFound, "Course not found for this learner.")
			return
		}
		if err := homeschoolrecords.SetTranscriptCredits(r.Context(), d.Pool, parentID, studentID, courseID, body.Credits); err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to save credits.")
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"courseId": courseID.String(), "credits": body.Credits})
	}
}

func (d Deps) handleParentStudentTranscriptPDF() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		parentID, _, studentID, ok := d.parentRecordsAuth(w, r)
		if !ok {
			return
		}
		settings, win, ok := d.resolveSchoolYearWindow(w, r, parentID)
		if !ok {
			return
		}
		if strings.TrimSpace(settings.SchoolName) == "" {
			apierr.WriteJSON(w, http.StatusConflict, CodeSchoolNameRequired,
				"Add your homeschool name before exporting a transcript.")
			return
		}
		courses, err := homeschoolrecords.ListTranscriptCourses(r.Context(), d.Pool, parentID, studentID, win.From, win.To)
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load transcript courses.")
			return
		}
		loc := d.familyLocation(r, parentID)
		b, err := hsvc.BuildTranscriptPDF(hsvc.TranscriptPDFInput{
			SchoolName: settings.SchoolName, StudentName: d.loadStudentDisplayName(r, studentID),
			GradeLevel: d.loadStudentGradeLevel(r, studentID),
			SchoolYear: win.Label, GeneratedAt: time.Now(), Location: loc, Courses: courses,
		})
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to build transcript PDF.")
			return
		}
		w.Header().Set("Content-Type", "application/pdf")
		w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="transcript-%s.pdf"`, win.Label))
		w.Header().Set("Content-Length", strconv.Itoa(len(b)))
		w.Header().Set("Cache-Control", "no-store")
		_, _ = w.Write(b)
	}
}
