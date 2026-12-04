package httpserver

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/lextures/lextures/server/internal/apierr"
	"github.com/lextures/lextures/server/internal/models/assignmentrubric"
	"github.com/lextures/lextures/server/internal/models/gradecomment"
	"github.com/lextures/lextures/server/internal/repos/coursegrades"
	"github.com/lextures/lextures/server/internal/repos/coursemoduleassignments"
	"github.com/lextures/lextures/server/internal/repos/moduleassignmentsubmissions"
	"github.com/lextures/lextures/server/internal/repos/rbac"
	webhooksvc "github.com/lextures/lextures/server/internal/service/webhooks"
)

const maxInstructorCommentLen = 8000

// maxPointsWhenUncapped bounds a manually entered score on an assignment that has
// no points-possible value. The course has no extra-credit concept, so a score above
// this is treated as a typo rather than a real grade.
const maxPointsWhenUncapped = 10000.0

// validateEnteredPoints checks a score typed by the grader (not a rubric total).
// It returns a user-facing message, or "" when the score is acceptable.
// With points possible set, the score may not exceed it (matching the grader UI);
// otherwise it may not exceed maxPointsWhenUncapped.
func validateEnteredPoints(points float64, pointsWorth *int) string {
	if math.IsNaN(points) || math.IsInf(points, 0) {
		return "Invalid points value."
	}
	if points < 0 {
		return "Score cannot be negative."
	}
	if pointsWorth != nil && *pointsWorth > 0 {
		if points > float64(*pointsWorth) {
			return fmt.Sprintf("Score cannot exceed %d points.", *pointsWorth)
		}
		return ""
	}
	if points > maxPointsWhenUncapped {
		return "Score cannot exceed " + strconv.FormatFloat(maxPointsWhenUncapped, 'f', -1, 64) +
			" points. Set points possible on the assignment to grade on a different scale."
	}
	return ""
}

type submissionGradeWriteBody struct {
	PointsEarned      *float64           `json:"pointsEarned"`
	RubricScores      map[string]float64 `json:"rubricScores"`
	InstructorComment *string            `json:"instructorComment"`
	ClearGrade        bool               `json:"clearGrade"`
	GradedByAI        *bool              `json:"gradedByAi"`
}

func submissionGradeCellToJSON(
	submissionID *uuid.UUID,
	studentUserID uuid.UUID,
	assignRow *coursemoduleassignments.CourseItemAssignmentRow,
	cell *coursegrades.CellRow,
) map[string]any {
	out := map[string]any{
		"studentUserId": studentUserID.String(),
		"maxPoints":     assignRow.PointsWorth,
		"posted":        false,
		"excused":       false,
	}
	if submissionID != nil {
		out["submissionId"] = submissionID.String()
	}
	if cell != nil {
		if cell.PointsEarned != nil {
			out["pointsEarned"] = *cell.PointsEarned
		}
		comments := gradecomment.ResolveList(cell.InstructorCommentsJSON, cell.InstructorComment)
		if len(comments) > 0 {
			out["comments"] = gradecomment.CommentsToJSON(comments)
		}
		if cell.InstructorComment != nil {
			out["instructorComment"] = *cell.InstructorComment
		}
		if cell.PostedAt != nil {
			out["posted"] = true
		}
		out["excused"] = cell.Excused
		out["gradedByAi"] = cell.GradedByAI
		if scores, perr := coursegrades.ParseRubricScoresMap(cell.RubricScoresJSON); perr == nil && len(scores) > 0 {
			out["rubricScores"] = scores
		}
	}
	return out
}

func (d Deps) writeSubmissionGrade(
	w http.ResponseWriter,
	r *http.Request,
	cid uuid.UUID,
	itemID uuid.UUID,
	studentUserID uuid.UUID,
	submissionID *uuid.UUID,
	assignRow *coursemoduleassignments.CourseItemAssignmentRow,
	viewer uuid.UUID,
	b submissionGradeWriteBody,
) bool {
	if b.ClearGrade {
		if err := coursegrades.DeleteCell(r.Context(), d.Pool, cid, studentUserID, itemID); err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to clear grade.")
			return false
		}
		w.WriteHeader(http.StatusNoContent)
		return true
	}
	existingCell, err := coursegrades.GetCell(r.Context(), d.Pool, cid, studentUserID, itemID)
	if err != nil {
		apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load grade.")
		return false
	}
	existingComments := gradecomment.ResolveList(nil, nil)
	if existingCell != nil {
		existingComments = gradecomment.ResolveList(existingCell.InstructorCommentsJSON, existingCell.InstructorComment)
	}
	var comment *string
	var commentsJSON []byte
	if b.InstructorComment != nil {
		t := strings.TrimSpace(*b.InstructorComment)
		if len(t) > maxInstructorCommentLen {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Comment is too long.")
			return false
		}
		if t != "" {
			authorName, authorAvatar := d.gradeCommentAuthorProfile(r.Context(), viewer)
			userID := viewer.String()
			nextComments, raw, flat, aerr := gradecomment.Append(existingComments, gradecomment.Comment{
				UserID:      &userID,
				DisplayName: authorName,
				AvatarURL:   authorAvatar,
				Body:        t,
				Source:      "lextures",
			})
			if aerr != nil {
				apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid comment.")
				return false
			}
			existingComments = nextComments
			commentsJSON = raw
			comment = flat
		}
	} else if existingCell != nil {
		commentsJSON = existingCell.InstructorCommentsJSON
		comment = existingCell.InstructorComment
	}
	rubricDef, _ := parseAssignmentRubricJSON(assignRow.RubricJSON)
	var rubricJSON []byte
	points := 0.0
	hasPoints := false
	if rubricDef != nil && len(b.RubricScores) > 0 {
		scores := make(map[uuid.UUID]float64, len(b.RubricScores))
		for k, v := range b.RubricScores {
			id, perr := uuid.Parse(strings.TrimSpace(k))
			if perr != nil {
				apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid rubric criterion id.")
				return false
			}
			scores[id] = v
		}
		total, verr := assignmentrubric.ValidateRubricScoresForGrade(rubricDef, scores)
		if verr != nil {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, verr.Error())
			return false
		}
		points = total
		hasPoints = true
		rubricJSON, _ = json.Marshal(b.RubricScores)
	} else if b.PointsEarned != nil {
		points = *b.PointsEarned
		if msg := validateEnteredPoints(points, assignRow.PointsWorth); msg != "" {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, msg)
			return false
		}
		hasPoints = true
	} else if existingCell != nil && b.InstructorComment != nil && strings.TrimSpace(*b.InstructorComment) != "" {
		if len(existingCell.RubricScoresJSON) > 0 {
			rubricJSON = existingCell.RubricScoresJSON
			hasPoints = true
			if rubricDef != nil {
				if scores, perr := coursegrades.ParseRubricScoresMap(rubricJSON); perr == nil && len(scores) > 0 {
					uuidScores := parseUUIDScoreMap(scores)
					if total, verr := assignmentrubric.ValidateRubricScoresForGrade(rubricDef, uuidScores); verr == nil {
						points = total
					}
				}
			}
		}
		if !hasPoints && existingCell.PointsEarned != nil {
			points = *existingCell.PointsEarned
			hasPoints = true
		}
	}
	if !hasPoints {
		apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Provide pointsEarned or rubricScores.")
		return false
	}
	if points < 0 || points > 1e9 {
		apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid points value.")
		return false
	}
	posting := strings.TrimSpace(assignRow.PostingPolicy)
	if posting == "" {
		posting = "automatic"
	}
	gradedByAI := false
	if b.GradedByAI != nil {
		gradedByAI = *b.GradedByAI
	}
	if err := coursegrades.UpsertCellWithFlags(
		r.Context(), d.Pool, cid, studentUserID, itemID,
		points, rubricJSON, comment, commentsJSON, posting, gradedByAI,
	); err != nil {
		apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to save grade.")
		return false
	}
	if posting == "automatic" {
		webhooksvc.EmitSingleGradePosted(r.Context(), d.Pool, d.effectiveConfig(), cid, itemID, studentUserID, points)
		// Grades and feedback-only updates both surface in the learner's bell (managed learners have no email).
		d.notifyGradePosted(r.Context(), cid, itemID, studentUserID)
	}
	// Manual posting keeps an earlier posted_at (see UpsertCellWithFlags), so a
	// previously released grade stays posted after an edit.
	posted := posting == "automatic" || (existingCell != nil && existingCell.PostedAt != nil)
	out := map[string]any{
		"studentUserId": studentUserID.String(),
		"pointsEarned":  points,
		"posted":        posted,
		"gradedByAi":    gradedByAI,
	}
	if len(existingComments) > 0 {
		out["comments"] = gradecomment.CommentsToJSON(existingComments)
	}
	if comment != nil {
		out["instructorComment"] = *comment
	}
	if scores, perr := coursegrades.ParseRubricScoresMap(rubricJSON); perr == nil && len(scores) > 0 {
		out["rubricScores"] = scores
	}
	if submissionID != nil {
		out["submissionId"] = submissionID.String()
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	_ = json.NewEncoder(w).Encode(out)
	return true
}

func (d Deps) gradeCommentAuthorProfile(ctx context.Context, userID uuid.UUID) (string, *string) {
	if d.Pool == nil {
		return "Staff", nil
	}
	var displayName, email, avatarURL *string
	err := d.Pool.QueryRow(ctx, `
SELECT display_name, email, avatar_url
FROM "user".users
WHERE id = $1
`, userID).Scan(&displayName, &email, &avatarURL)
	if err != nil {
		return "Staff", nil
	}
	name := ""
	if displayName != nil {
		name = strings.TrimSpace(*displayName)
	}
	if name == "" && email != nil {
		name = strings.TrimSpace(*email)
	}
	if name == "" {
		name = "Staff"
	}
	if avatarURL != nil {
		if u := strings.TrimSpace(*avatarURL); u != "" {
			return name, &u
		}
	}
	return name, nil
}

func (d Deps) handleGetSubmissionGrade() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		courseCode, viewer, ok := d.requireCourseAccess(w, r)
		if !ok {
			return
		}
		itemID, submissionID, cid, assignRow, subRow, ok := d.loadSubmissionGradeContext(w, r, courseCode)
		if !ok {
			return
		}
		cell, err := coursegrades.GetCell(r.Context(), d.Pool, *cid, subRow.SubmittedBy, itemID)
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load grade.")
			return
		}
		has, err := rbac.UserHasPermission(r.Context(), d.Pool, viewer, "course:"+courseCode+":item:create")
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to verify permissions.")
			return
		}
		if !has && !d.viewerMayReadPostedSubmissionGrade(viewer, subRow, cell) {
			apierr.WriteJSON(w, http.StatusForbidden, apierr.CodeForbidden, "You do not have permission to view grades.")
			return
		}
		out := submissionGradeCellToJSON(&submissionID, subRow.SubmittedBy, assignRow, cell)
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(out)
	}
}

func (d Deps) handleGetAssignmentStudentGrade() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		courseCode, viewer, ok := d.requireCourseAccess(w, r)
		if !ok {
			return
		}
		has, err := rbac.UserHasPermission(r.Context(), d.Pool, viewer, "course:"+courseCode+":item:create")
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to verify permissions.")
			return
		}
		if !has {
			apierr.WriteJSON(w, http.StatusForbidden, apierr.CodeForbidden, "You do not have permission to view grades.")
			return
		}
		itemID, studentUserID, cid, assignRow, ok := d.loadAssignmentStudentGradeContext(w, r, courseCode)
		if !ok {
			return
		}
		cell, err := coursegrades.GetCell(r.Context(), d.Pool, *cid, studentUserID, itemID)
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load grade.")
			return
		}
		out := submissionGradeCellToJSON(nil, studentUserID, assignRow, cell)
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(out)
	}
}

func (d Deps) handlePutSubmissionGrade() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		courseCode, viewer, ok := d.requireCourseAccess(w, r)
		if !ok {
			return
		}
		has, err := rbac.UserHasPermission(r.Context(), d.Pool, viewer, "course:"+courseCode+":item:create")
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to verify permissions.")
			return
		}
		if !has {
			apierr.WriteJSON(w, http.StatusForbidden, apierr.CodeForbidden, "You do not have permission to edit grades.")
			return
		}
		itemID, submissionID, cid, assignRow, subRow, ok := d.loadSubmissionGradeContext(w, r, courseCode)
		if !ok {
			return
		}
		payload, err := io.ReadAll(io.LimitReader(r.Body, 1<<20))
		if err != nil {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Could not read body.")
			return
		}
		var b submissionGradeWriteBody
		if err := json.Unmarshal(payload, &b); err != nil {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid JSON body.")
			return
		}
		_ = d.writeSubmissionGrade(w, r, *cid, itemID, subRow.SubmittedBy, &submissionID, assignRow, viewer, b)
	}
}

func (d Deps) handlePutAssignmentStudentGrade() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		courseCode, viewer, ok := d.requireCourseAccess(w, r)
		if !ok {
			return
		}
		has, err := rbac.UserHasPermission(r.Context(), d.Pool, viewer, "course:"+courseCode+":item:create")
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to verify permissions.")
			return
		}
		if !has {
			apierr.WriteJSON(w, http.StatusForbidden, apierr.CodeForbidden, "You do not have permission to edit grades.")
			return
		}
		itemID, studentUserID, cid, assignRow, ok := d.loadAssignmentStudentGradeContext(w, r, courseCode)
		if !ok {
			return
		}
		payload, err := io.ReadAll(io.LimitReader(r.Body, 1<<20))
		if err != nil {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Could not read body.")
			return
		}
		var b submissionGradeWriteBody
		if err := json.Unmarshal(payload, &b); err != nil {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid JSON body.")
			return
		}
		_ = d.writeSubmissionGrade(w, r, *cid, itemID, studentUserID, nil, assignRow, viewer, b)
	}
}

func (d Deps) loadSubmissionGradeContext(
	w http.ResponseWriter,
	r *http.Request,
	courseCode string,
) (
	itemID uuid.UUID,
	submissionID uuid.UUID,
	cid *uuid.UUID,
	assignRow *coursemoduleassignments.CourseItemAssignmentRow,
	subRow *moduleassignmentsubmissions.SubmissionRow,
	ok bool,
) {
	itemID, err := uuid.Parse(strings.TrimSpace(chi.URLParam(r, "item_id")))
	if err != nil {
		apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid item id.")
		return
	}
	submissionID, err = uuid.Parse(strings.TrimSpace(chi.URLParam(r, "submission_id")))
	if err != nil {
		apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid submission id.")
		return
	}
	cid, assignRow, ok = d.loadAssignmentForSubmissions(w, r, courseCode, itemID)
	if !ok || cid == nil || assignRow == nil {
		return
	}
	subRow, err = moduleassignmentsubmissions.GetByIDForCourse(r.Context(), d.Pool, *cid, submissionID)
	if err != nil {
		apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load submission.")
		return
	}
	if subRow == nil || subRow.ModuleItemID != itemID {
		apierr.WriteJSON(w, http.StatusNotFound, apierr.CodeNotFound, "Not found.")
		return
	}
	ok = true
	return
}

func (d Deps) loadAssignmentStudentGradeContext(
	w http.ResponseWriter,
	r *http.Request,
	courseCode string,
) (
	itemID uuid.UUID,
	studentUserID uuid.UUID,
	cid *uuid.UUID,
	assignRow *coursemoduleassignments.CourseItemAssignmentRow,
	ok bool,
) {
	itemID, err := uuid.Parse(strings.TrimSpace(chi.URLParam(r, "item_id")))
	if err != nil {
		apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid item id.")
		return
	}
	studentUserID, err = uuid.Parse(strings.TrimSpace(chi.URLParam(r, "student_user_id")))
	if err != nil {
		apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid student id.")
		return
	}
	cid, assignRow, ok = d.loadAssignmentForSubmissions(w, r, courseCode, itemID)
	if !ok || cid == nil || assignRow == nil {
		return
	}
	ok = true
	return
}

func (d Deps) viewerMayReadPostedSubmissionGrade(
	viewer uuid.UUID,
	subRow *moduleassignmentsubmissions.SubmissionRow,
	cell *coursegrades.CellRow,
) bool {
	if subRow == nil || subRow.SubmittedBy != viewer {
		return false
	}
	return cell != nil && cell.PostedAt != nil
}

func parseAssignmentRubricJSON(raw []byte) (*assignmentrubric.RubricDefinition, error) {
	if len(raw) == 0 {
		return nil, nil
	}
	var r assignmentrubric.RubricDefinition
	if err := json.Unmarshal(raw, &r); err != nil {
		return nil, err
	}
	if len(r.Criteria) == 0 {
		return nil, nil
	}
	return &r, nil
}
