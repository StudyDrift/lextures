package httpserver

import (
	"bytes"
	"errors"
	"io"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/lextures/lextures/server/internal/apierr"
	"github.com/lextures/lextures/server/internal/repos/course"
	"github.com/lextures/lextures/server/internal/repos/coursefiles"
	"github.com/lextures/lextures/server/internal/service/filestorage"
	"github.com/lextures/lextures/server/internal/service/imageproxy"
)

// handleGetCourseFileContent is GET /api/v1/courses/{course_code}/course-files/{file_id}/content
func (d Deps) handleGetCourseFileContent() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if d.Pool == nil {
			_, _, _ = d.requireCourseAccess(w, r)
			return
		}
		courseCode := strings.TrimSpace(chi.URLParam(r, "course_code"))
		if courseCode == "" {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Missing course code.")
			return
		}
		fileID, err := uuid.Parse(chi.URLParam(r, "file_id"))
		if err != nil {
			apierr.WriteJSON(w, http.StatusBadRequest, apierr.CodeInvalidInput, "Invalid file id.")
			return
		}
		row, err := coursefiles.GetForCourse(r.Context(), d.Pool, courseCode, fileID)
		if err != nil {
			apierr.WriteJSON(w, http.StatusInternalServerError, apierr.CodeInternal, "Failed to load file.")
			return
		}
		if row == nil {
			if d.redirectStaleStorefrontHero(w, r, courseCode, fileID) {
				return
			}
		}

		// Public storefront/catalog hero images are readable without enrollment.
		// Everything else requires course access first so unauthenticated callers
		// get 401 (not 404) even when the file id does not exist.
		publicHero := row != nil && d.isPublicStorefrontHero(r, courseCode, row)
		if !publicHero {
			if _, _, ok := d.requireCourseAccess(w, r); !ok {
				return
			}
			if row == nil {
				apierr.WriteJSON(w, http.StatusNotFound, apierr.CodeNotFound, "Not found.")
				return
			}
		}
		if !d.gateObjectDownload(w, r, row.StorageKey) {
			return
		}

		resizeOpts := parseCourseFileImageResizeOpts(r)
		cfg := d.effectiveConfig()

		var (
			b  []byte
			ct string
		)
		if resizeOpts.MaxWidth > 0 || resizeOpts.MaxHeight > 0 {
			// Resized heroes and catalog thumbnails are served from the derivative
			// cache. A hit does not read the master object.
			format := imageproxy.FormatFromAccept(r.Header.Get("Accept"))
			resized, resizedCT, resizeErr := d.courseFileDerivative(r.Context(), courseCode, row, resizeOpts, format)
			if resizeErr != nil {
				var srcErr *imageproxy.SourceError
				if errors.As(resizeErr, &srcErr) {
					apierr.WriteJSON(w, http.StatusNotFound, apierr.CodeNotFound, "Not found.")
					return
				}
				apierr.WriteJSON(w, http.StatusUnprocessableEntity, apierr.CodeInternal, "Could not resize image.")
				return
			}
			b = resized
			ct = resizedCT
			w.Header().Set("Vary", "Accept")
		} else {
			// S3-backed: generate presigned URL and redirect for navigations/downloads.
			// Skip redirect when the client is a CORS fetch/XHR that needs the response body
			// same-origin (browser fetch cannot read cross-origin S3 redirects — no CORS on the bucket).
			if d.Storage != nil && !wantsSameOriginFileBody(r) {
				ttl := time.Duration(cfg.StoragePresignTTL) * time.Second
				if ttl <= 0 {
					ttl = time.Hour
				}
				presignURL, presignErr := d.Storage.GetPresignedURL(r.Context(), row.StorageKey, ttl)
				if presignErr != nil && !errors.Is(presignErr, filestorage.ErrNoPresignedURL) {
					log.Printf("course-file-content: presign key=%q err=%v", row.StorageKey, presignErr)
					apierr.WriteJSON(w, http.StatusBadGateway, apierr.CodeInternal, "File temporarily unavailable — try again in a moment.")
					return
				}
				if presignURL != "" {
					http.Redirect(w, r, presignURL, http.StatusFound)
					return
				}
				// local driver falls through to GetObject / disk below
			}

			b, err = d.readCourseFileRowBytes(r.Context(), courseCode, row)
			if err != nil {
				apierr.WriteJSON(w, http.StatusNotFound, apierr.CodeNotFound, "Not found.")
				return
			}
			ct = strings.TrimSpace(row.MimeType)
			if ct == "" {
				ct = "application/octet-stream"
			}
		}
		w.Header().Set("Content-Type", ct)
		if publicHero {
			w.Header().Set("Cache-Control", "public, max-age=86400")
		} else {
			w.Header().Set("Cache-Control", "private, max-age=86400")
		}
		// ServeContent answers Range requests, which video playback and seeking need
		// when files are on local disk rather than behind a presigned S3 URL.
		http.ServeContent(w, r, "", time.Time{}, bytes.NewReader(b))
	}
}

// serveStoredObject writes a storage object, honouring Range requests when the
// driver returns a seekable reader (local disk). Set Content-Type before calling.
func serveStoredObject(w http.ResponseWriter, r *http.Request, rc io.Reader) {
	if seeker, ok := rc.(io.ReadSeeker); ok {
		http.ServeContent(w, r, "", time.Time{}, seeker)
		return
	}
	_, _ = io.Copy(w, rc)
}

// redirectStaleStorefrontHero sends clients to the current hero file when a storefront
// course still references an old hero UUID (e.g. after reprovisioning).
func (d Deps) redirectStaleStorefrontHero(w http.ResponseWriter, r *http.Request, courseCode string, requested uuid.UUID) bool {
	if d.Pool == nil {
		return false
	}
	readable, err := course.IsStorefrontHeroReadable(r.Context(), d.Pool, courseCode)
	if err != nil || !readable {
		return false
	}
	current, ok, err := course.GetStorefrontHeroFileID(r.Context(), d.Pool, courseCode)
	if err != nil || !ok || current == requested {
		return false
	}
	target := "/api/v1/courses/" + courseCode + "/course-files/" + current.String() + "/content"
	if q := r.URL.RawQuery; q != "" {
		target += "?" + q
	}
	http.Redirect(w, r, target, http.StatusFound)
	return true
}

func (d Deps) isPublicStorefrontHero(r *http.Request, courseCode string, row *coursefiles.Row) bool {
	if row == nil || d.Pool == nil {
		return false
	}
	readable, err := course.IsStorefrontHeroReadable(r.Context(), d.Pool, courseCode)
	if err != nil || !readable {
		return false
	}
	isHero, err := course.IsCourseHeroFile(r.Context(), d.Pool, courseCode, row.ID)
	return err == nil && isHero
}

const courseFileImageResizeMaxDim = 2048

func parseCourseFileImageResizeOpts(r *http.Request) imageproxy.ResizeOpts {
	q := r.URL.Query()
	maxW := clampCourseFileImageResizeDim(q.Get("w"))
	maxH := clampCourseFileImageResizeDim(q.Get("h"))
	quality := 85
	if raw := strings.TrimSpace(q.Get("q")); raw != "" {
		if n, err := strconv.Atoi(raw); err == nil && n > 0 && n <= 100 {
			quality = n
		}
	}
	return imageproxy.ResizeOpts{
		MaxWidth:  maxW,
		MaxHeight: maxH,
		Quality:   quality,
	}
}

func clampCourseFileImageResizeDim(raw string) int {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return 0
	}
	n, err := strconv.Atoi(raw)
	if err != nil || n <= 0 {
		return 0
	}
	if n > courseFileImageResizeMaxDim {
		return courseFileImageResizeMaxDim
	}
	return n
}

// wantsSameOriginFileBody reports whether the client needs the file bytes on this
// origin rather than a redirect to object storage.
//
// Browser fetch() that follows a 302 to a presigned S3 URL fails with a CORS error
// when the SPA tries to read the response body (bucket has no Access-Control-Allow-Origin
// for the app origin). Clients that need a same-origin body (hero images, image
// lightbox, markdown embeds) send Prefer: return=representation or ?inline=1.
//
// Navigations, <img src>, and media elements that use a presigned URL as src still
// get the redirect (efficient for large files) and do not need this header.
func wantsSameOriginFileBody(r *http.Request) bool {
	if r == nil {
		return false
	}
	prefer := strings.ToLower(r.Header.Get("Prefer"))
	if strings.Contains(prefer, "return=representation") {
		return true
	}
	if strings.EqualFold(strings.TrimSpace(r.URL.Query().Get("inline")), "1") {
		return true
	}
	return false
}
