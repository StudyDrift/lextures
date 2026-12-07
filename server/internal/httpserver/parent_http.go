package httpserver

import (
	"context"
	"encoding/csv"
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/lextures/lextures/server/internal/apierr"
	"github.com/lextures/lextures/server/internal/repos/course"
	"github.com/lextures/lextures/server/internal/repos/coursestructure"
	"github.com/lextures/lextures/server/internal/repos/organization"
	"github.com/lextures/lextures/server/internal/repos/parentlinks"
	"github.com/lextures/lextures/server/internal/repos/user"
	"github.com/lextures/lextures/server/internal/repos/attendance"
	"github.com/lextures/lextures/server/internal/service/parentassign"
)

func (d Deps) forbidParentViewerCourseWork(w http.ResponseWriter, r *http.Request, viewer uuid.UUID) bool {
	row, err := user.FindByID(r.Context(), d.Pool, viewer)
	if err != nil {
		apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load user.")
		return true
	}
	if row != nil && row.AccountType == user.AccountTypeParent {
		apierr.WriteJSON(w, http.StatusForbidden, apierr.CodeForbidden, "Parent accounts cannot submit course work.")
		return true
	}
	return false
}

func (d Deps) requireParentViewer(w http.ResponseWriter, r *http.Request) (parentID, orgID uuid.UUID, ok bool) {
	uid, ok := d.meUserID(w, r)
	if !ok {
		return uuid.UUID{}, uuid.UUID{}, false
	}
	row, err := user.FindByID(r.Context(), d.Pool, uid)
	if err != nil {
		apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load user.")
		return uuid.UUID{}, uuid.UUID{}, false
	}
	if row == nil || row.AccountType == user.AccountTypeManaged || row.AccountType == user.AccountTypeSystem {
		apierr.WriteJSON(w, http.StatusForbidden, apierr.CodeForbidden, "Parent account required.")
		return uuid.UUID{}, uuid.UUID{}, false
	}
	oid, err := organization.OrgIDForUser(r.Context(), d.Pool, uid)
	if err != nil {
		apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load organization.")
		return uuid.UUID{}, uuid.UUID{}, false
	}
	if row.AccountType != user.AccountTypeParent {
		// Homeschool parents (#772) keep a standard account and reach the parent views through
		// managed learners or linked students rather than the parent account type.
		has, err := parentlinks.HasChildren(r.Context(), d.Pool, uid, oid)
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to verify parent link.")
			return uuid.UUID{}, uuid.UUID{}, false
		}
		if !has {
			apierr.WriteJSON(w, http.StatusForbidden, apierr.CodeForbidden, "Parent account required.")
			return uuid.UUID{}, uuid.UUID{}, false
		}
	}
	return uid, oid, true
}

// requireParentListViewer gates the parent listing endpoints (children, home) that only ever
// return the caller's own linked learners. Any human account that could become a parent — a
// school-parent account or a standard family account that has not added a learner yet — gets an
// empty list instead of a 403, so a new family can land on the parent home before adding a child
// (DESIGN_TODO C2). Managed (child) and system accounts are still refused. Endpoints that read a
// specific learner keep requireParentViewer + requireParentLink.
func (d Deps) requireParentListViewer(w http.ResponseWriter, r *http.Request) (parentID, orgID uuid.UUID, ok bool) {
	uid, ok := d.meUserID(w, r)
	if !ok {
		return uuid.UUID{}, uuid.UUID{}, false
	}
	row, err := user.FindByID(r.Context(), d.Pool, uid)
	if err != nil {
		apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load user.")
		return uuid.UUID{}, uuid.UUID{}, false
	}
	if !parentListAccountAllowed(row) {
		apierr.WriteJSON(w, http.StatusForbidden, apierr.CodeForbidden, "Parent account required.")
		return uuid.UUID{}, uuid.UUID{}, false
	}
	oid, err := organization.OrgIDForUser(r.Context(), d.Pool, uid)
	if err != nil {
		apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load organization.")
		return uuid.UUID{}, uuid.UUID{}, false
	}
	return uid, oid, true
}

// parentListAccountAllowed reports whether an account may call the parent listing endpoints.
func parentListAccountAllowed(row *user.Row) bool {
	if row == nil {
		return false
	}
	return row.AccountType != user.AccountTypeManaged && row.AccountType != user.AccountTypeSystem
}

func (d Deps) parseStudentIDParam(w http.ResponseWriter, r *http.Request) (uuid.UUID, bool) {
	s := strings.TrimSpace(chi.URLParam(r, "sid"))
	if s == "" {
		s = strings.TrimSpace(chi.URLParam(r, "studentId"))
	}
	id, err := uuid.Parse(s)
	if err != nil {
		apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid student id.")
		return uuid.UUID{}, false
	}
	return id, true
}

func (d Deps) requireParentLink(w http.ResponseWriter, r *http.Request, parentID, orgID, studentID uuid.UUID) (*parentlinks.Link, bool) {
	ln, err := parentlinks.ActiveLinkBetween(r.Context(), d.Pool, orgID, parentID, studentID)
	if err != nil {
		apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to verify parent link.")
		return nil, false
	}
	if ln == nil {
		apierr.WriteJSON(w, http.StatusForbidden, apierr.CodeForbidden, "No active link to this student.")
		return nil, false
	}
	return ln, true
}

func (d Deps) markUserAsParentAccount(ctx context.Context, parentID uuid.UUID) error {
	_, err := d.Pool.Exec(ctx, `UPDATE "user".users SET account_type = 'parent' WHERE id = $1`, parentID)
	return err
}

// handleParentChildren is GET /api/v1/parent/children
func (d Deps) handleParentChildren() http.HandlerFunc {
	type childOut struct {
		LinkID        string  `json:"linkId"`
		StudentUserID string  `json:"studentUserId"`
		DisplayName   *string `json:"displayName"`
		Email         string  `json:"email"`
		Relationship  string  `json:"relationship"`
		Status        string  `json:"status"`
		LinkedAt      string  `json:"linkedAt"`
	}
	return func(w http.ResponseWriter, r *http.Request) {
		parentID, orgID, ok := d.requireParentListViewer(w, r)
		if !ok {
			return
		}
		rows, err := parentlinks.ListChildrenForParent(r.Context(), d.Pool, parentID, orgID)
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to list linked students.")
			return
		}
		out := make([]childOut, 0, len(rows))
		for _, ln := range rows {
			out = append(out, childOut{
				LinkID:        ln.ID.String(),
				StudentUserID: ln.StudentUserID.String(),
				DisplayName:   ln.StudentDisplay,
				Email:         ln.StudentEmail,
				Relationship:  ln.Relationship,
				Status:        ln.Status,
				LinkedAt:      ln.LinkedAt.UTC().Format(time.RFC3339Nano),
			})
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(map[string]any{"children": out})
	}
}

// handleParentStudentCourses is GET /api/v1/parent/students/{sid}/courses
func (d Deps) handleParentStudentCourses() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		parentID, orgID, ok := d.requireParentViewer(w, r)
		if !ok {
			return
		}
		studentID, ok := d.parseStudentIDParam(w, r)
		if !ok {
			return
		}
		if _, ok := d.requireParentLink(w, r, parentID, orgID, studentID); !ok {
			return
		}
		courses, err := course.ListForEnrolledUser(r.Context(), d.Pool, studentID, nil)
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to list courses.")
			return
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(map[string]any{"courses": courses})
	}
}

// handleParentStudentGrades is GET /api/v1/parent/students/{sid}/grades
func (d Deps) handleParentStudentGrades() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		parentID, orgID, ok := d.requireParentViewer(w, r)
		if !ok {
			return
		}
		studentID, ok := d.parseStudentIDParam(w, r)
		if !ok {
			return
		}
		if _, ok := d.requireParentLink(w, r, parentID, orgID, studentID); !ok {
			return
		}
		courses, err := course.ListForEnrolledUser(r.Context(), d.Pool, studentID, nil)
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to list courses.")
			return
		}
		out := make([]parentCourseGradesOut, 0, len(courses))
		for _, c := range courses {
			row, err := d.buildParentCourseGrades(r.Context(), studentID, c)
			if err != nil {
				apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load grades.")
				return
			}
			if row == nil {
				continue
			}
			out = append(out, *row)
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(map[string]any{"courses": out})
	}
}

// handleParentStudentAttendanceSummary is GET /api/v1/parent/students/{sid}/attendance-summary
func (d Deps) handleParentStudentAttendanceSummary() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		parentID, orgID, ok := d.requireParentViewer(w, r)
		if !ok {
			return
		}
		studentID, ok := d.parseStudentIDParam(w, r)
		if !ok {
			return
		}
		if _, ok := d.requireParentLink(w, r, parentID, orgID, studentID); !ok {
			return
		}
		records, err := attendance.ListForStudent(r.Context(), d.Pool, studentID, 200)
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load attendance.")
			return
		}
		summary := parentAttendanceSummary(records, 14)
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(summary)
	}
}

// handleParentStudentAssignments is GET /api/v1/parent/students/{sid}/assignments
func (d Deps) handleParentStudentAssignments() http.HandlerFunc {
	type itemOut struct {
		CourseCode  string  `json:"courseCode"`
		CourseTitle string  `json:"courseTitle"`
		ItemID      string  `json:"itemId"`
		Kind        string  `json:"kind"`
		Title       string  `json:"title"`
		DueAt       *string `json:"dueAt,omitempty"`
	}
	return func(w http.ResponseWriter, r *http.Request) {
		parentID, orgID, ok := d.requireParentViewer(w, r)
		if !ok {
			return
		}
		studentID, ok := d.parseStudentIDParam(w, r)
		if !ok {
			return
		}
		if _, ok := d.requireParentLink(w, r, parentID, orgID, studentID); !ok {
			return
		}
		courses, err := course.ListForEnrolledUser(r.Context(), d.Pool, studentID, nil)
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to list courses.")
			return
		}
		var items []itemOut
		for _, c := range courses {
			cid, err := course.GetIDByCourseCode(r.Context(), d.Pool, c.CourseCode)
			if err != nil || cid == nil {
				continue
			}
			structItems, err := coursestructure.ListForCourseWithEnrichment(r.Context(), d.Pool, *cid, false)
			if err != nil {
				apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load course structure.")
				return
			}
			title := c.Title
			if title == "" {
				title = c.CourseCode
			}
			for _, it := range structItems {
				if it.Kind != "assignment" && it.Kind != "quiz" {
					continue
				}
				if it.Archived || !it.Published {
					continue
				}
				var due *string
				if it.DueAt != nil {
					s := it.DueAt.UTC().Format(time.RFC3339Nano)
					due = &s
				}
				items = append(items, itemOut{
					CourseCode:  c.CourseCode,
					CourseTitle: title,
					ItemID:      it.ID,
					Kind:        it.Kind,
					Title:       it.Title,
					DueAt:       due,
				})
			}
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(map[string]any{"assignments": items})
	}
}

func (d Deps) assertSameOrgUsers(ctx context.Context, w http.ResponseWriter, orgID, userA, userB uuid.UUID) bool {
	oa, err := organization.OrgIDForUser(ctx, d.Pool, userA)
	if err != nil || oa != orgID {
		apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Users must belong to this organization.")
		return false
	}
	ob, err := organization.OrgIDForUser(ctx, d.Pool, userB)
	if err != nil || ob != orgID {
		apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Users must belong to this organization.")
		return false
	}
	return true
}

// handleOrgParentLinksCollection is GET/POST /api/v1/orgs/{orgId}/parent-links
func (d Deps) handleOrgParentLinksCollection() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		orgID, err := uuid.Parse(strings.TrimSpace(chi.URLParam(r, "orgId")))
		if err != nil {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid organization id.")
			return
		}
		switch r.Method {
		case http.MethodGet:
			if _, ok := d.parentLinksManageAccess(w, r, orgID); !ok {
				return
			}
			list, err := parentlinks.ListByOrg(r.Context(), d.Pool, orgID, 200)
			if err != nil {
				apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to list parent links.")
				return
			}
			w.Header().Set("Content-Type", "application/json; charset=utf-8")
			_ = json.NewEncoder(w).Encode(map[string]any{"links": list})
		case http.MethodPost:
			actor, ok := d.parentLinksManageAccess(w, r, orgID)
			if !ok {
				return
			}
			var body struct {
				ParentUserID       string  `json:"parentUserId"`
				StudentUserID      string  `json:"studentUserId"`
				Relationship       *string `json:"relationship"`
				ParentUserIDSnake  string  `json:"parent_user_id"`
				StudentUserIDSnake string  `json:"student_user_id"`
			}
			if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
				apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid JSON body.")
				return
			}
			pStr := strings.TrimSpace(body.ParentUserID)
			if pStr == "" {
				pStr = strings.TrimSpace(body.ParentUserIDSnake)
			}
			sStr := strings.TrimSpace(body.StudentUserID)
			if sStr == "" {
				sStr = strings.TrimSpace(body.StudentUserIDSnake)
			}
			parentID, err := uuid.Parse(pStr)
			if err != nil {
				apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid parent user id.")
				return
			}
			studentID, err := uuid.Parse(sStr)
			if err != nil {
				apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid student user id.")
				return
			}
			if parentID == studentID {
				apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Parent and student must differ.")
				return
			}
			if !d.assertSameOrgUsers(r.Context(), w, orgID, parentID, studentID) {
				return
			}
			rel := "parent"
			if body.Relationship != nil && strings.TrimSpace(*body.Relationship) != "" {
				rel = strings.TrimSpace(*body.Relationship)
			}
			switch rel {
			case "parent", "guardian", "other":
			default:
				apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid relationship.")
				return
			}
			ln, err := parentlinks.UpsertActive(r.Context(), d.Pool, orgID, parentID, studentID, rel, &actor)
			if err != nil {
				apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to create link.")
				return
			}
			_ = d.markUserAsParentAccount(r.Context(), parentID)
			w.Header().Set("Content-Type", "application/json; charset=utf-8")
			_ = json.NewEncoder(w).Encode(map[string]any{"link": ln})
		default:
			w.Header().Set("Allow", http.MethodGet+","+http.MethodPost)
			http.Error(w, http.StatusText(http.StatusMethodNotAllowed), http.StatusMethodNotAllowed)
		}
	}
}

// handleOrgParentLinksBulk is POST /api/v1/orgs/{orgId}/parent-links/bulk
func (d Deps) handleOrgParentLinksBulk() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		orgID, err := uuid.Parse(strings.TrimSpace(chi.URLParam(r, "orgId")))
		if err != nil {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid organization id.")
			return
		}
		actor, ok := d.parentLinksManageAccess(w, r, orgID)
		if !ok {
			return
		}
		ct := strings.ToLower(strings.TrimSpace(r.Header.Get("Content-Type")))
		var created int
		switch {
		case strings.HasPrefix(ct, "text/csv"):
			cr := csv.NewReader(r.Body)
			cr.TrimLeadingSpace = true
			for {
				rec, err := cr.Read()
				if err == io.EOF {
					break
				}
				if err != nil {
					apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid CSV.")
					return
				}
				if len(rec) < 2 {
					continue
				}
				a, b := strings.TrimSpace(rec[0]), strings.TrimSpace(rec[1])
				if strings.EqualFold(a, "parent_email") && strings.EqualFold(b, "student_email") {
					continue
				}
				if a == "" || b == "" {
					continue
				}
				su, err := user.FindByEmail(r.Context(), d.Pool, user.NormalizeEmail(b))
				if err != nil || su == nil {
					continue
				}
				studentID, e2 := uuid.Parse(su.ID)
				if e2 != nil {
					continue
				}
				pu, err := user.FindByEmail(r.Context(), d.Pool, user.NormalizeEmail(a))
				if err != nil {
					continue
				}
				if pu != nil {
					parentID, e1 := uuid.Parse(pu.ID)
					if e1 != nil || parentID == studentID {
						continue
					}
					if !d.assertSameOrgUsers(r.Context(), w, orgID, parentID, studentID) {
						return
					}
					if _, err := parentlinks.UpsertActive(r.Context(), d.Pool, orgID, parentID, studentID, "parent", &actor); err != nil {
						apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to import row.")
						return
					}
					_ = d.markUserAsParentAccount(r.Context(), parentID)
					created++
					continue
				}
				// Invite when the parent account is missing (PP.1).
				name := a
				if at := strings.Index(a, "@"); at > 0 {
					name = a[:at]
				}
				ip := adminConsoleClientIP(r)
				ua := r.UserAgent()
				results, aerr := d.parentAssignService().AssignGuardians(r.Context(), orgID, studentID, actor, []parentassign.GuardianInput{{
					Name:  name,
					Email: a,
				}}, &ip, &ua)
				if aerr != nil {
					continue
				}
				for _, res := range results {
					if res.Status == parentassign.StatusLinked || res.Status == parentassign.StatusInvited {
						created++
					}
				}
			}
		default:
			var body struct {
				Rows []struct {
					ParentUserID  string `json:"parentUserId"`
					StudentUserID string `json:"studentUserId"`
					Relationship  string `json:"relationship"`
				} `json:"rows"`
			}
			if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
				apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid JSON body (expected rows[]).")
				return
			}
			for _, row := range body.Rows {
				parentID, err := uuid.Parse(strings.TrimSpace(row.ParentUserID))
				if err != nil {
					continue
				}
				studentID, err := uuid.Parse(strings.TrimSpace(row.StudentUserID))
				if err != nil {
					continue
				}
				if parentID == studentID {
					continue
				}
				if !d.assertSameOrgUsers(r.Context(), w, orgID, parentID, studentID) {
					return
				}
				rel := strings.TrimSpace(row.Relationship)
				if rel == "" {
					rel = "parent"
				}
				if _, err := parentlinks.UpsertActive(r.Context(), d.Pool, orgID, parentID, studentID, rel, &actor); err != nil {
					apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to import row.")
					return
				}
				_ = d.markUserAsParentAccount(r.Context(), parentID)
				created++
			}
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(map[string]any{"created": created})
	}
}

// handleOrgParentLinkDelete is DELETE /api/v1/orgs/{orgId}/parent-links/{lid}
func (d Deps) handleOrgParentLinkDelete() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		orgID, err := uuid.Parse(strings.TrimSpace(chi.URLParam(r, "orgId")))
		if err != nil {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid organization id.")
			return
		}
		if _, ok := d.parentLinksManageAccess(w, r, orgID); !ok {
			return
		}
		lid, err := uuid.Parse(strings.TrimSpace(chi.URLParam(r, "lid")))
		if err != nil {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid link id.")
			return
		}
		ok, err := parentlinks.Revoke(r.Context(), d.Pool, orgID, lid)
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to revoke link.")
			return
		}
		if !ok {
			apierr.WriteJSON(w, http.StatusNotFound, apierr.CodeNotFound, "Link not found.")
			return
		}
		w.WriteHeader(http.StatusNoContent)
	}
}

// handleParentWeeklySummary is GET /api/v1/parent/weekly-summary
func (d Deps) handleParentWeeklySummary() http.HandlerFunc {
	type itemOut struct {
		ChildName   string  `json:"childName"`
		CourseCode  string  `json:"courseCode"`
		CourseTitle string  `json:"courseTitle"`
		ItemID      string  `json:"itemId"`
		Kind        string  `json:"kind"`
		Title       string  `json:"title"`
		DueAt       *string `json:"dueAt,omitempty"`
	}
	return func(w http.ResponseWriter, r *http.Request) {
		parentID, orgID, ok := d.requireParentViewer(w, r)
		if !ok {
			return
		}
		children, err := parentlinks.ListChildrenForParent(r.Context(), d.Pool, parentID, orgID)
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to list linked students.")
			return
		}
		now := time.Now().UTC()
		weekStart := now.Truncate(24 * time.Hour).AddDate(0, 0, -int(now.Weekday()))
		weekEnd := weekStart.AddDate(0, 0, 7)
		var items []itemOut
		for _, ln := range children {
			childName := ln.StudentEmail
			if ln.StudentDisplay != nil && *ln.StudentDisplay != "" {
				childName = *ln.StudentDisplay
			}
			courses, err := course.ListForEnrolledUser(r.Context(), d.Pool, ln.StudentUserID, nil)
			if err != nil {
				continue
			}
			for _, c := range courses {
				cid, err := course.GetIDByCourseCode(r.Context(), d.Pool, c.CourseCode)
				if err != nil || cid == nil {
					continue
				}
				structItems, err := coursestructure.ListForCourseWithEnrichment(r.Context(), d.Pool, *cid, false)
				if err != nil {
					continue
				}
				title := c.Title
				if title == "" {
					title = c.CourseCode
				}
				for _, it := range structItems {
					if it.Kind != "assignment" && it.Kind != "quiz" {
						continue
					}
					if it.Archived || !it.Published {
						continue
					}
					if it.DueAt == nil {
						continue
					}
					due := it.DueAt.UTC()
					if due.Before(weekStart) || !due.Before(weekEnd) {
						continue
					}
					s := due.Format(time.RFC3339Nano)
					items = append(items, itemOut{
						ChildName:   childName,
						CourseCode:  c.CourseCode,
						CourseTitle: title,
						ItemID:      it.ID,
						Kind:        it.Kind,
						Title:       it.Title,
						DueAt:       &s,
					})
				}
			}
		}
		// Sort by due date ascending.
		for i := 1; i < len(items); i++ {
			for j := i; j > 0 && *items[j].DueAt < *items[j-1].DueAt; j-- {
				items[j], items[j-1] = items[j-1], items[j]
			}
		}
		if items == nil {
			items = []itemOut{}
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_ = json.NewEncoder(w).Encode(map[string]any{"items": items, "weekStart": weekStart.Format(time.RFC3339), "weekEnd": weekEnd.Format(time.RFC3339)})
	}
}

// handleParentNotificationPrefs is GET/PATCH /api/v1/parent/notification-prefs
func (d Deps) handleParentNotificationPrefs() http.HandlerFunc {
	type prefsOut struct {
		GradePosted       bool `json:"gradePosted"`
		MissingAssignment bool `json:"missingAssignment"`
		LowGradeThreshold *int `json:"lowGradeThreshold"`
		AttendanceEvent   bool `json:"attendanceEvent"`
	}
	loadPrefs := func(ctx context.Context, parentID uuid.UUID) (*prefsOut, error) {
		row := d.Pool.QueryRow(ctx, `
SELECT grade_posted, missing_assignment, low_grade_threshold, attendance_event
FROM "user".parent_notification_prefs
WHERE parent_id = $1
`, parentID)
		var p prefsOut
		if err := row.Scan(&p.GradePosted, &p.MissingAssignment, &p.LowGradeThreshold, &p.AttendanceEvent); err != nil {
			t := 70
			return &prefsOut{GradePosted: true, MissingAssignment: true, LowGradeThreshold: &t, AttendanceEvent: false}, nil
		}
		return &p, nil
	}
	return func(w http.ResponseWriter, r *http.Request) {
		parentID, _, ok := d.requireParentViewer(w, r)
		if !ok {
			return
		}
		switch r.Method {
		case http.MethodGet:
			p, err := loadPrefs(r.Context(), parentID)
			if err != nil {
				apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load notification prefs.")
				return
			}
			w.Header().Set("Content-Type", "application/json; charset=utf-8")
			_ = json.NewEncoder(w).Encode(p)
		case http.MethodPatch:
			var body struct {
				GradePosted       *bool `json:"gradePosted"`
				MissingAssignment *bool `json:"missingAssignment"`
				LowGradeThreshold *int  `json:"lowGradeThreshold"`
				ClearThreshold    bool  `json:"clearThreshold"`
				AttendanceEvent   *bool `json:"attendanceEvent"`
			}
			if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
				apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid JSON body.")
				return
			}
			if body.LowGradeThreshold != nil && (*body.LowGradeThreshold < 0 || *body.LowGradeThreshold > 100) {
				apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "lowGradeThreshold must be 0–100.")
				return
			}
			_, err := d.Pool.Exec(r.Context(), `
INSERT INTO "user".parent_notification_prefs (parent_id)
VALUES ($1)
ON CONFLICT (parent_id) DO NOTHING
`, parentID)
			if err != nil {
				apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to init prefs.")
				return
			}
			if body.GradePosted != nil {
				if _, err := d.Pool.Exec(r.Context(), `UPDATE "user".parent_notification_prefs SET grade_posted=$1, updated_at=now() WHERE parent_id=$2`, *body.GradePosted, parentID); err != nil {
					apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to update prefs.")
					return
				}
			}
			if body.MissingAssignment != nil {
				if _, err := d.Pool.Exec(r.Context(), `UPDATE "user".parent_notification_prefs SET missing_assignment=$1, updated_at=now() WHERE parent_id=$2`, *body.MissingAssignment, parentID); err != nil {
					apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to update prefs.")
					return
				}
			}
			if body.ClearThreshold {
				if _, err := d.Pool.Exec(r.Context(), `UPDATE "user".parent_notification_prefs SET low_grade_threshold=NULL, updated_at=now() WHERE parent_id=$1`, parentID); err != nil {
					apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to update prefs.")
					return
				}
			} else if body.LowGradeThreshold != nil {
				if _, err := d.Pool.Exec(r.Context(), `UPDATE "user".parent_notification_prefs SET low_grade_threshold=$1, updated_at=now() WHERE parent_id=$2`, *body.LowGradeThreshold, parentID); err != nil {
					apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to update prefs.")
					return
				}
			}
			if body.AttendanceEvent != nil {
				if _, err := d.Pool.Exec(r.Context(), `UPDATE "user".parent_notification_prefs SET attendance_event=$1, updated_at=now() WHERE parent_id=$2`, *body.AttendanceEvent, parentID); err != nil {
					apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to update prefs.")
					return
				}
			}
			p, err := loadPrefs(r.Context(), parentID)
			if err != nil {
				apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load prefs.")
				return
			}
			w.Header().Set("Content-Type", "application/json; charset=utf-8")
			_ = json.NewEncoder(w).Encode(p)
		default:
			w.Header().Set("Allow", http.MethodGet+","+http.MethodPatch)
			http.Error(w, http.StatusText(http.StatusMethodNotAllowed), http.StatusMethodNotAllowed)
		}
	}
}

func (d Deps) registerParentRoutes(r chi.Router) {
	d.registerParentLearnerProfileRoutes(r)
	d.registerParentRecordsRoutes(r)
	d.registerParentMessagingRoutes(r)
	r.Get("/api/v1/parent/children", d.handleParentChildren())
	r.Get("/api/v1/parent/students/{sid}/courses", d.handleParentStudentCourses())
	r.Get("/api/v1/parent/students/{sid}/grades", d.handleParentStudentGrades())
	r.Get("/api/v1/parent/students/{sid}/attendance-summary", d.handleParentStudentAttendanceSummary())
	r.Get("/api/v1/parent/students/{sid}/assignments", d.handleParentStudentAssignments())
	r.Get("/api/v1/parent/weekly-summary", d.handleParentWeeklySummary())
	r.Get("/api/v1/parent/home", d.handleParentHome())
	r.Method(http.MethodGet, "/api/v1/parent/notification-prefs", d.handleParentNotificationPrefs())
	r.Method(http.MethodPatch, "/api/v1/parent/notification-prefs", d.handleParentNotificationPrefs())
}
