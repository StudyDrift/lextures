import { apiBaseUrl, apiUrl, authorizedFetch, wsUrl } from './api'
import { getAccessToken } from './auth'
import { readApiErrorMessage } from './errors'
import { isApiErrorPayloadTitle } from './structure-title'
import {
  accommodationSummaryPayloadSchema,
  accommodationUsersSearchResponseSchema,
  adaptiveQuizNextResponseSchema,
  bankQuestionDetailSchema,
  bankQuestionRowSchema,
  contentPageMarkupSchema,
  courseExportBundleSchema,
  courseFileUploadResponseSchema,
  courseGradingSettingsResultSchema,
  courseOutcomeLinkSchema,
  courseOutcomeSchema,
  courseOutcomeSubOutcomeSchema,
  courseOutcomesListResponseSchema,
  extractCourseOutcomesFromSyllabusResponseSchema,
  buildContentPageWithAiResponseSchema,
  suggestQuizOutcomeLinksResponseSchema,
  adaptivePathPreviewResponseSchema,
  courseSchema,
  adaptiveContentSettingsSchema,
  contentToolsSettingsSchema,
  contentToolsContextSourceSchema,
  contentToolsContextSourcesSchema,
  contentToolsCatalogSchema,
  contentToolInstanceSchema,
  contentToolInstancesListSchema,
  contentToolManifestSchema,
  toolInstanceUsageSchema,
  contentToolStateSchema,
  contentToolInstanceAnalyticsSchema,
  contentToolPageAnalyticsSchema,
  contentToolStudentProgressSchema,
  contentToolGradeLinkSchema,
  contentToolValidationErrorBodySchema,
  contentToolSchemaInvalidBodySchema,
  contentToolRevisionConflictBodySchema,
  contentToolStateTooLargeBodySchema,
  contentToolActionResponseSchema,
  contentToolRosterStatesResponseSchema,
  contentToolStateDetailResponseSchema,
  contentToolResetResponseSchema,
  contentToolResetJobStatusSchema,
  contentToolStateResetsListSchema,
  contentToolRestoreResetResponseSchema,
  adaptiveContentUnitSchema,
  adaptiveContentUnitsListSchema,
  adaptiveContentVariantSchema,
  adaptiveContentVariantsListSchema,
  adaptiveContentPreviewSchema,
  adaptiveContentKeyTermsSchema,
  adaptiveContentBudgetSchema,
  adaptiveContentReviewQueueSchema,
  adaptiveContentBulkResultSchema,
  adaptiveContentOptoutSchema,
  adaptiveContentViewedOriginalSchema,
  adaptiveContentContestSchema,
  adaptiveContentContestsListSchema,
  adaptiveContentOversightSchema,
  adaptiveContentFairnessSchema,
  adaptiveContentCourseReportSchema,
  adaptiveContentAdminReportSchema,
  adaptationProfileSchema,
  cohortProfilesSchema,
  courseScopedRolesResponseSchema,
  courseStructureItemSchema,
  courseStructureItemsResponseSchema,
  courseStandardsCoverageResponseSchema,
  courseSyllabusPayloadSchema,
  courseGradebookGridResponseSchema,
  gradebookImportValidateResponseSchema,
  courseGradingSchemeEnvelopeSchema,
  courseMyGradesRawSchema,
  gradeHistoryResponseSchema,
  enrollmentGroupsTreeResponseSchema,
  enrollmentNextResponseSchema,
  generateQuizQuestionsResponseSchema,
  generatedSyllabusSectionMarkdownSchema,
  idResponseSchema,
  learnerRecommendationsResponseSchema,
  misconceptionReportResponseSchema,
  misconceptionRowSchema,
  importMisconceptionSeedLibraryResponseSchema,
  parseApiResponse,
  pathConceptsResponseSchema,
  quizAdvanceResponseSchema,
  quizAttemptStartResponseSchema,
  quizHintRevealResponseSchema,
  quizWorkedExampleResponseSchema,
  quizAttemptGradingPayloadSchema,
  quizAttemptGradingSavePayloadSchema,
  quizAttemptsListPayloadSchema,
  quizCodeRunResponseSchema,
  quizCurrentQuestionPayloadSchema,
  quizFocusLossEventsResponseSchema,
  quizResultsPayloadSchema,
  quizSubmitResponseSchema,
  readerMarkupsListResponseSchema,
  reviewQueueResponseSchema,
  reviewStatsResponseSchema,
  restoreVersionResponseSchema,
  structurePathRuleSchema,
  structurePathRulesResponseSchema,
  accommodationAuditLogResponseSchema,
  accommodationCsvImportSummarySchema,
  studentAccommodationRecordSchema,
  studentAccommodationRecordsListSchema,
  syllabusAcceptanceStatusSchema,
  versionsListResponseSchema,
} from './courses-api-schemas'

import type { CourseStandardsCoveragePayload, StandardCoverageItem } from './courses-api-schemas'

import type { MarkdownThemeCustom } from './markdown-theme'

export type { StandardCoverageItem }

export type LateSubmissionPolicy = 'allow' | 'penalty' | 'block'

export type TermSummary = {
  id: string
  name: string
  termType: string
  startDate: string
  endDate: string
  status: string
}

/** Mirrors server `models::course::CoursePublic` (API JSON for a course). */
export type CoursePublic = {
  id: string
  courseCode: string
  title: string
  description: string
  heroImageUrl: string | null
  /** CSS `object-position` for cropped banners (e.g. `50% 30%`). */
  heroImageObjectPosition: string | null
  startsAt: string | null
  endsAt: string | null
  visibleFrom: string | null
  hiddenAt: string | null
  /** `fixed` (calendar) or `relative` (per-student enrollment). */
  scheduleMode?: string
  /** ISO 8601 duration from enrollment (e.g. P90D) when relative. */
  relativeEndAfter?: string | null
  relativeHiddenAfter?: string | null
  relativeScheduleAnchorAt?: string | null
  published: boolean
  /** When true, the course is omitted from `/api/v1/courses` and search. */
  archived: boolean
  markdownThemePreset: string
  markdownThemeCustom: MarkdownThemeCustom | null
  /** Display grading scale id (matches server `GRADING_SCALES`). */
  gradingScale: string
  /** Course notebook page in the LMS (default true when omitted by older servers). */
  notebookEnabled?: boolean
  /** Course discussion feed (default true when omitted). */
  feedEnabled?: boolean
  /** Course due-date calendar page (default true when omitted). */
  calendarEnabled?: boolean
  /** Normalized question bank + server-side pool sampling (default false when omitted). */
  questionBankEnabled?: boolean
  /** When true, instructors can configure quiz lockdown / kiosk delivery (plan 2.10). */
  lockdownModeEnabled?: boolean
  /** K-12 standards coverage UI and APIs (plan 1.3). */
  standardsAlignmentEnabled?: boolean
  /** Plan 3.7 — standards-based grading (mastery / proficiency). */
  sbgEnabled?: boolean
  /** Adaptive path rules (plan 1.4); requires platform env on server. */
  adaptivePathsEnabled?: boolean
  /** Spaced repetition review queue (plan 1.5); requires `SRS_PRACTICE_ENABLED` on server. */
  srsEnabled?: boolean
  /** Placement diagnostic (plan 1.7); requires `DIAGNOSTIC_ASSESSMENTS_ENABLED` on server. */
  diagnosticAssessmentsEnabled?: boolean
  /** Progressive hints + worked examples (plan 1.9). */
  hintScaffoldingEnabled?: boolean
  /** Misconception tagging + remediation in quiz results (plan 1.10). */
  misconceptionDetectionEnabled?: boolean
  /** Plan 5.4 — multiple teaching sections with scoped rosters and gradebook. */
  sectionsEnabled?: boolean
  /** Plan 6.1 — threaded discussion forums (default off when omitted). */
  discussionsEnabled?: boolean
  /** Plan 6.5 — real-time collaborative documents (default off when omitted). */
  collabDocsEnabled?: boolean
  /** Plan 6.4 — virtual classroom / live sessions menu (default off when omitted). */
  liveSessionsEnabled?: boolean
  /** Plan 6.6 — private group spaces (feed + files + assignments per enrollment group). */
  groupSpacesEnabled?: boolean
  /** Plan 6.7 — office hours appointment scheduling (default off when omitted). */
  officeHoursEnabled?: boolean
  /** Plan 6.9 — conversational AI tutor side-panel (default off when omitted). */
  aiTutorEnabled?: boolean
  /** Instructor Modules AI assistant chat pane (default off when omitted). */
  modulesAiAssistantEnabled?: boolean
  /** Plan 6.10 — Translate button on feed/discussion/inbox messages (default off when omitted). */
  multilingualMessagingEnabled?: boolean
  /** Course Files space — Drive-like file manager (default true when omitted). */
  filesEnabled?: boolean
  /** Course attendance sessions — roll call and self report (default off). */
  attendanceEnabled?: boolean
  /** Whiteboard canvas tool for teachers (default off). */
  whiteboardEnabled?: boolean
  /** District-formatted report cards with comment banks and PDF release (default off). */
  reportCardsEnabled?: boolean
  /** VC.1 — visual collaboration boards (default off). */
  visualBoardsEnabled?: boolean
  interactiveQuizzesEnabled?: boolean
  /** SS.1 — cableless entire-screen sharing (default off). */
  screenShareEnabled?: boolean
  /** AC.1 — Adaptive Content Engine per-course flag (default off). */
  adaptiveContentEnabled?: boolean
  /** CT.1 — Content Tools per-course flag (default off). */
  contentToolsEnabled?: boolean
  /** When true, saved grades are pushed back to the linked Canvas course (default off). */
  canvasGradeSyncEnabled?: boolean
  /** Plan 12.4 — block publishing video content without ready captions. */
  requireCaptions?: boolean
  /** `traditional` or `competency_based` (server default when omitted: traditional). */
  courseType?: string
  /** Plan 15.2 — `instructor_led` (default) or `self_paced`. */
  courseMode?: string
  /** Plan 15.2 — any authenticated learner may self-enroll without instructor approval. */
  openEnrollment?: boolean
  /** Plan 15.2 — learner must complete module N before accessing module N+1. */
  moduleGatingEnabled?: boolean
  createdAt: string
  updatedAt: string
  /** Present on single-course GET: raw enrollment roles for the viewer (`teacher`, `student`, …). */
  viewerEnrollmentRoles?: string[]
  /** Student enrollment row id for adaptive “next” navigation when the viewer is enrolled as a student. */
  viewerStudentEnrollmentId?: string
  /** When sections are enabled, section code for the viewer's student enrollment (GET /courses/:code). */
  viewerSectionCode?: string
  viewerSectionName?: string
  /** Server `ANNOTATION_ENABLED` — inline submission annotation / SpeedGrader surfaces. */
  annotationsEnabled?: boolean
  /** Server `FEEDBACK_MEDIA_ENABLED` — instructor A/V feedback on submissions (plan 3.2). */
  feedbackMediaEnabled?: boolean
  /** Server `RESUBMISSION_WORKFLOW_ENABLED` — revision requests and versioned resubmissions (plan 3.13). */
  resubmissionWorkflowEnabled?: boolean
  /** Academic term id when assigned (plan 5.3). */
  termId?: string | null
  /** Plan 5.6 — district blueprint master course. */
  isBlueprint?: boolean
  blueprintParentId?: string | null
  blueprintParentCourseCode?: string | null
  blueprintLastSyncAt?: string | null
  /** Organization id (course tenant); used for org-scoped admin APIs (plan 5.5). */
  orgId?: string
  /** Embedded term metadata when `termId` is set. */
  term?: TermSummary | null
  /** HE enrollment lifecycle state for the viewer's student enrollment (plan 14.3). */
  viewerEnrollmentState?: string | null
  viewerEnrollmentStateChangedAt?: string | null
  /** True when the viewer must approve a pending course invitation. */
  viewerEnrollmentInvitationPending?: boolean
  viewerPendingEnrollmentId?: string | null
  /** What the course root shows: `data` overview, `calendar`, or `content_page`. */
  courseHomeLanding?: string
  /** When `courseHomeLanding` is `content_page`, the module item id. */
  courseHomeContentItemId?: string | null
  /** Instructor-authoritative IANA timezone for deadline intent (plan 11.4). */
  courseTimezone?: string | null
  /**
   * K-12 grade levels (plan 13.6). Values: K, 1-12, K-2, 3-5, 6-8, 9-12, K-12.
   * Empty/omitted for non-K12. Prefer this over legacy `gradeLevel`.
   */
  gradeLevels?: string[] | null
  /** First selected grade for backward compatibility with single-value clients. */
  gradeLevel?: string | null
  /** Per-user catalog nickname from GET /api/v1/courses. */
  catalogNickname?: string | null
  /** Pinned for quick access from the sidebar. */
  catalogPinned?: boolean
  catalogHidden?: boolean
  /** Manual kanban column override for the signed-in user. */
  kanbanColumnId?: 'todo' | 'in-progress' | 'done' | 'hidden' | null
  kanbanSortOrder?: number | null
  /** True when the viewer has an active marketplace course_purchase entitlement (plan MKT5). */
  acquiredViaMarketplace?: boolean
  /** free | stripe | comp when acquiredViaMarketplace. */
  acquisitionSource?: 'free' | 'stripe' | 'comp' | string | null
}

export type OrgTerm = {
  id: string
  orgId: string
  name: string
  termType: string
  startDate: string
  endDate: string
  status: string
  createdAt: string
  updatedAt: string
}

export type OrgType = 'higher-ed' | 'k-12'

export async function fetchOrgType(orgId: string): Promise<OrgType> {
  const res = await authorizedFetch(`/api/v1/orgs/${encodeURIComponent(orgId)}/settings/org-type`)
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const data = raw as { orgType?: string }
  if (data.orgType === 'k-12' || data.orgType === 'higher-ed') return data.orgType
  return 'higher-ed'
}

export async function fetchOrgTerms(orgId: string): Promise<OrgTerm[]> {
  const res = await authorizedFetch(`/api/v1/orgs/${encodeURIComponent(orgId)}/terms`)
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const data = raw as { terms?: OrgTerm[] }
  return data.terms ?? []
}

/** Collapse duplicate term names for pickers/filters (keeps first = newest start_date from API). */
export function dedupeOrgTermsForPicker(terms: OrgTerm[]): OrgTerm[] {
  const seen = new Set<string>()
  const out: OrgTerm[] = []
  for (const t of terms) {
    const key = t.name.trim().toLowerCase()
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push(t)
  }
  return out
}

/** Find-or-create an org term by name (idempotent). Used by Canvas import. */
export async function ensureOrgTerm(
  orgId: string,
  body: { name: string; termType?: string; startDate: string; endDate: string; status?: string },
): Promise<OrgTerm> {
  const res = await authorizedFetch(`/api/v1/orgs/${encodeURIComponent(orgId)}/terms/ensure`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: body.name,
      termType: body.termType ?? 'semester',
      startDate: body.startDate,
      endDate: body.endDate,
      ...(body.status ? { status: body.status } : {}),
    }),
  })
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as OrgTerm
}

/** Plan 5.5 — cross-listed sections for merged roster / gradebook (same course). */
export type CrossListMember = {
  sectionId: string
  isPrimary: boolean
  sectionCode: string
  sectionName?: string | null
}

export type CrossListGroup = {
  id: string
  courseId: string
  name?: string | null
  createdAt: string
  primarySectionId?: string | null
  members: CrossListMember[]
}

export async function fetchOrgCrossListGroups(orgId: string): Promise<CrossListGroup[]> {
  const res = await authorizedFetch(`/api/v1/orgs/${encodeURIComponent(orgId)}/cross-list-groups`)
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const data = raw as { groups?: CrossListGroup[] }
  return data.groups ?? []
}

export async function postOrgCrossListGroup(
  orgId: string,
  body: { courseCode: string; primarySectionId: string; name?: string | null },
): Promise<CrossListGroup> {
  const res = await authorizedFetch(`/api/v1/orgs/${encodeURIComponent(orgId)}/cross-list-groups`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as CrossListGroup
}

export async function postOrgCrossListMember(
  orgId: string,
  groupId: string,
  sectionId: string,
): Promise<CrossListGroup> {
  const res = await authorizedFetch(
    `/api/v1/orgs/${encodeURIComponent(orgId)}/cross-list-groups/${encodeURIComponent(groupId)}/members`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sectionId }),
    },
  )
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as CrossListGroup
}

export async function deleteOrgCrossListMember(
  orgId: string,
  groupId: string,
  sectionId: string,
): Promise<CrossListGroup | null> {
  const res = await authorizedFetch(
    `/api/v1/orgs/${encodeURIComponent(orgId)}/cross-list-groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(sectionId)}`,
    { method: 'DELETE' },
  )
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  if (raw && typeof raw === 'object' && 'removed' in raw && (raw as { removed?: boolean }).removed === true) {
    return null
  }
  return raw as CrossListGroup
}

export type StructurePathRule = {
  id: string
  structureItemId: string
  ruleType: string
  conceptIds: string[]
  threshold: number
  targetItemId?: string | null
  priority: number
  createdAt: string
}

export type PathConceptOption = { id: string; name: string; slug: string }

export type EnrollmentNextPayload = {
  item: CourseStructureItem
  skipReason?: string
  skipReasonKey?: string
  fallback?: boolean
}

/** LMS route for a learner-facing structure item. */
export function learnerCourseItemHref(courseCode: string, item: { kind: string; id: string }): string {
  const cc = encodeURIComponent(courseCode)
  const id = encodeURIComponent(item.id)
  switch (item.kind) {
    case 'content_page':
      return `/courses/${cc}/modules/content/${id}`
    case 'assignment':
      return `/courses/${cc}/modules/assignment/${id}`
    case 'quiz':
      return `/courses/${cc}/modules/quiz/${id}`
    case 'external_link':
      return `/courses/${cc}/modules/external-link/${id}`
    case 'lti_link':
      return `/courses/${cc}/modules/lti/${id}`
    case 'h5p':
      return `/courses/${cc}/modules/h5p/${id}`
    case 'scorm':
      return `/courses/${cc}/modules/scorm/${id}`
    case 'vibe_activity':
      return `/courses/${cc}/modules/vibe-activity/${id}`
    case 'textbook_resource':
      return `/courses/${cc}/modules/textbook-resource/${id}`
    default:
      return `/courses/${cc}/modules`
  }
}

/** Full-page student quiz attempt route (begin + take). */
export function courseModuleQuizAttemptHref(courseCode: string, itemId: string): string {
  const cc = encodeURIComponent(courseCode)
  const id = encodeURIComponent(itemId)
  return `/courses/${cc}/modules/quiz/${id}/attempt`
}

/** Server `course::GRADING_SCALES` — keep in sync for labels and validation. */
export const GRADING_SCALE_OPTIONS: { id: string; label: string; description: string }[] = [
  {
    id: 'letter_standard',
    label: 'Letter grades (A–F)',
    description: 'Standard A through F without plus/minus.',
  },
  {
    id: 'letter_plus_minus',
    label: 'Letter grades with ±',
    description: 'Includes A+, B−, and similar variants.',
  },
  { id: 'percent', label: 'Percent (0–100)', description: 'Numeric percentage only.' },
  { id: 'pass_fail', label: 'Pass / Fail', description: 'Pass or fail outcomes only.' },
]

/** Plan 3.6 — course scheme `type` / assignment `gradingType` (matches server). */
export const GRADING_SCHEME_DISPLAY_TYPES: { id: string; label: string }[] = [
  { id: 'points', label: 'Points (raw)' },
  { id: 'percentage', label: 'Percentage' },
  { id: 'letter', label: 'Letter grades' },
  { id: 'gpa', label: 'GPA scale' },
  { id: 'pass_fail', label: 'Pass / Fail' },
  { id: 'complete_incomplete', label: 'Complete / Incomplete' },
]

export const DEFAULT_LETTER_GRADE_SCALE_JSON: unknown = [
  { label: 'A', min_pct: 90, gpa: 4 },
  { label: 'B', min_pct: 80, gpa: 3 },
  { label: 'C', min_pct: 70, gpa: 2 },
  { label: 'D', min_pct: 60, gpa: 1 },
  { label: 'F', min_pct: 0, gpa: 0 },
]

export type AssignmentGroup = {
  id: string
  sortOrder: number
  name: string
  weightPercent: number
  /** Plan 3.9 */
  dropLowest?: number
  dropHighest?: number
  replaceLowestWithFinal?: boolean
}

export type CourseGradingSettings = {
  gradingScale: string
  assignmentGroups: AssignmentGroup[]
  sbgEnabled?: boolean
  sbgProficiencyScaleJson?: unknown | null
  sbgAggregationRule?: string
}

/** Normalizes GET/PUT `/grading` JSON (camelCase or snake_case) without throwing on odd shapes. */
export function parseCourseGradingSettings(raw: unknown): CourseGradingSettings {
  const built = buildCourseGradingSettings(raw)
  return courseGradingSettingsResultSchema.parse(built)
}

function buildCourseGradingSettings(raw: unknown): CourseGradingSettings {
  if (!raw || typeof raw !== 'object') {
    return { gradingScale: 'letter_plus_minus', assignmentGroups: [] }
  }
  const o = raw as Record<string, unknown>
  const gradingScale =
    typeof o.gradingScale === 'string'
      ? o.gradingScale
      : typeof o.grading_scale === 'string'
        ? o.grading_scale
        : 'letter_plus_minus'
  const rawGroups = o.assignmentGroups ?? o.assignment_groups
  const assignmentGroups: AssignmentGroup[] = []
  if (Array.isArray(rawGroups)) {
    for (const item of rawGroups) {
      if (!item || typeof item !== 'object') continue
      const g = item as Record<string, unknown>
      const idVal = g.id
      const id =
        typeof idVal === 'string'
          ? idVal.trim()
          : idVal != null && typeof idVal !== 'object'
            ? String(idVal).trim()
            : ''
      const name = typeof g.name === 'string' ? g.name.trim() : ''
      const sortOrder =
        typeof g.sortOrder === 'number' && Number.isFinite(g.sortOrder)
          ? g.sortOrder
          : typeof g.sort_order === 'number' && Number.isFinite(g.sort_order)
            ? g.sort_order
            : 0
      const weightRaw = g.weightPercent ?? g.weight_percent
      let weightPercent = 0
      if (typeof weightRaw === 'number' && Number.isFinite(weightRaw)) {
        weightPercent = weightRaw
      } else if (typeof weightRaw === 'string') {
        const n = Number.parseFloat(weightRaw)
        weightPercent = Number.isFinite(n) ? n : 0
      }
      if (!id || !name) continue
      const dlRaw = g.dropLowest ?? g.drop_lowest
      const dhRaw = g.dropHighest ?? g.drop_highest
      const rpf = g.replaceLowestWithFinal ?? g.replace_lowest_with_final
      const dropLowest = typeof dlRaw === 'number' && Number.isFinite(dlRaw) ? Math.max(0, dlRaw) : 0
      const dropHighest = typeof dhRaw === 'number' && Number.isFinite(dhRaw) ? Math.max(0, dhRaw) : 0
      const replaceLowestWithFinal = rpf === true
      assignmentGroups.push({
        id,
        name,
        sortOrder,
        weightPercent,
        dropLowest,
        dropHighest,
        replaceLowestWithFinal,
      })
    }
  }
  const sbgEnabled =
    typeof o.sbgEnabled === 'boolean'
      ? o.sbgEnabled
      : typeof o.sbg_enabled === 'boolean'
        ? o.sbg_enabled
        : undefined
  const sbgProficiencyScaleJson = o.sbgProficiencyScaleJson ?? o.sbg_proficiency_scale_json
  const sbgAggregationRule =
    typeof o.sbgAggregationRule === 'string'
      ? o.sbgAggregationRule
      : typeof o.sbg_aggregation_rule === 'string'
        ? o.sbg_aggregation_rule
        : undefined
  return { gradingScale, assignmentGroups, sbgEnabled, sbgProficiencyScaleJson, sbgAggregationRule }
}

export async function fetchCourse(courseCode: string): Promise<CoursePublic> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}`)
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchCourse', courseSchema, raw)
}

/** Persist display order for the signed-in user's course catalog (`PUT /api/v1/courses/catalog-order`). */
export async function putCourseCatalogOrder(courseIds: string[]): Promise<void> {
  const res = await authorizedFetch('/api/v1/courses/catalog-order', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ courseIds }),
  })
  if (res.ok) return
  const raw = await parseJson(res)
  throw new Error(readApiErrorMessage(raw))
}

export async function patchCourseArchived(
  courseCode: string,
  archived: boolean,
): Promise<CoursePublic> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/archived`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ archived }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('patchCourseArchived', courseSchema, raw)
}

/** Permanently removes module content, syllabus, files, and related data; course shell remains. */
export async function postFactoryResetCourse(courseCode: string): Promise<CoursePublic> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/factory-reset`,
    { method: 'POST' },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('postFactoryResetCourse', courseSchema, raw)
}

export async function patchCourseMarkdownTheme(
  courseCode: string,
  body: { preset: string; custom?: MarkdownThemeCustom | null },
): Promise<CoursePublic> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/markdown-theme`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        preset: body.preset,
        custom: body.custom ?? null,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('patchCourseMarkdownTheme', courseSchema, raw)
}

export type BankQuestionRow = {
  id: string
  courseId: string
  questionType: string
  stem: string
  status: string
  points: number
  shared: boolean
  source: string
  createdAt: string
  updatedAt: string
  versionNumber: number
  isPublished: boolean
  srsEligible?: boolean
}

export type BankQuestionDetail = BankQuestionRow & {
  options?: unknown
  correctAnswer?: unknown
  explanation?: string | null
  metadata?: unknown
  irtA?: number | null
  irtB?: number | null
  irtStatus?: string
  createdBy?: string | null
  /** When false, keep authored option order even if the quiz has shuffle-answers enabled. */
  shuffleChoicesOverride?: boolean | null
  optionMisconceptionTags?: { optionId: string; misconceptionId: string }[]
}

export type CreateBankQuestionBody = {
  questionType: string
  stem: string
  options?: unknown
  correctAnswer?: unknown
  explanation?: string
  points?: number
  status?: 'draft' | 'active' | 'retired'
  shared?: boolean
  metadata?: unknown
  shuffleChoicesOverride?: boolean
  srsEligible?: boolean
}

export type UpdateBankQuestionBody = {
  questionType?: string
  stem?: string
  options?: unknown | null
  correctAnswer?: unknown | null
  explanation?: string | null
  points?: number
  status?: 'draft' | 'active' | 'retired'
  shared?: boolean
  metadata?: unknown
  changeNote?: string
  /** Omit to leave unchanged; `null` clears override (inherit quiz setting). */
  shuffleChoicesOverride?: boolean | null
  srsEligible?: boolean
}

export type ProfileRationale = {
  text: string
  facetKey: string
  insightKey: string
}

export type ReviewQueueItem = {
  stateId: string
  questionId: string
  courseId: string
  courseCode: string
  courseTitle: string
  nextReviewAt: string
  stem: string
  questionType: string
  options?: unknown
  correctAnswer?: unknown
  explanation?: string | null
  profileRationale?: ProfileRationale
}

export type ReviewQueuePayload = {
  items: ReviewQueueItem[]
  totalDue: number
}

export type ReviewStatsPayload = {
  streak: number
  dueToday: number
  dueWeek: number
  retentionEstimate: number
}

export type RecommendationItem = {
  itemId: string
  itemType: string
  title: string
  surface: string
  reason: string
  score: number
  profileRationale?: ProfileRationale
}

export type LearnerRecommendationsResponse = {
  recommendations: RecommendationItem[]
  degraded?: boolean
}

export type BankQuestionVersionSummary = {
  versionNumber: number
  changeNote?: string | null
  changeSummary?: unknown
  createdBy?: string | null
  createdAt: string
}

export async function fetchCourseQuestions(
  courseCode: string,
  opts?: { q?: string; type?: string; conceptId?: string; status?: string },
): Promise<BankQuestionRow[]> {
  const params = new URLSearchParams()
  if (opts?.q) params.set('q', opts.q)
  if (opts?.type) params.set('type', opts.type)
  if (opts?.conceptId) params.set('conceptId', opts.conceptId)
  if (opts?.status) params.set('status', opts.status)
  const qs = params.toString()
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/questions${qs ? `?${qs}` : ''}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  if (!Array.isArray(raw)) return []
  return raw.map((row, i) => parseApiResponse(`fetchCourseQuestions[${i}]`, bankQuestionRowSchema, row))
}

export async function fetchCourseQuestion(
  courseCode: string,
  questionId: string,
): Promise<BankQuestionDetail> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/questions/${encodeURIComponent(questionId)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchCourseQuestion', bankQuestionDetailSchema, raw)
}

export async function createCourseQuestion(
  courseCode: string,
  body: CreateBankQuestionBody,
): Promise<BankQuestionDetail> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/questions`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('createCourseQuestion', bankQuestionDetailSchema, raw)
}

export async function updateCourseQuestion(
  courseCode: string,
  questionId: string,
  body: UpdateBankQuestionBody,
): Promise<BankQuestionDetail> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/questions/${encodeURIComponent(questionId)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('updateCourseQuestion', bankQuestionDetailSchema, raw)
}

export async function fetchCourseQuestionVersions(
  courseCode: string,
  questionId: string,
): Promise<BankQuestionVersionSummary[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/questions/${encodeURIComponent(questionId)}/versions`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = parseApiResponse('fetchCourseQuestionVersions', versionsListResponseSchema, raw)
  return body.versions ?? []
}

export async function restoreCourseQuestionVersion(
  courseCode: string,
  questionId: string,
  versionNumber: number,
  changeNote?: string,
): Promise<number> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/questions/${encodeURIComponent(questionId)}/versions/${encodeURIComponent(String(versionNumber))}/restore`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changeNote ? { changeNote } : {}),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = parseApiResponse('restoreCourseQuestionVersion', restoreVersionResponseSchema, raw)
  return typeof body.newVersionNumber === 'number' ? body.newVersionNumber : versionNumber
}

export async function patchCourseFeatures(
  courseCode: string,
  body: {
    notebookEnabled: boolean
    feedEnabled: boolean
    calendarEnabled: boolean
    questionBankEnabled: boolean
    lockdownModeEnabled?: boolean
    standardsAlignmentEnabled: boolean
    adaptivePathsEnabled?: boolean
    srsEnabled?: boolean
    diagnosticAssessmentsEnabled?: boolean
    hintScaffoldingEnabled?: boolean
    misconceptionDetectionEnabled?: boolean
    sectionsEnabled?: boolean
    discussionsEnabled?: boolean
    collabDocsEnabled?: boolean
    liveSessionsEnabled?: boolean
    officeHoursEnabled?: boolean
    aiTutorEnabled?: boolean
    modulesAiAssistantEnabled?: boolean
    multilingualMessagingEnabled?: boolean
    filesEnabled?: boolean
    attendanceEnabled?: boolean
    whiteboardEnabled?: boolean
    reportCardsEnabled?: boolean
    visualBoardsEnabled?: boolean
    interactiveQuizzesEnabled?: boolean
    screenShareEnabled?: boolean
    adaptiveContentEnabled?: boolean
    contentToolsEnabled?: boolean
  },
): Promise<CoursePublic> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/features`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        notebookEnabled: body.notebookEnabled,
        feedEnabled: body.feedEnabled,
        calendarEnabled: body.calendarEnabled,
        questionBankEnabled: body.questionBankEnabled,
        lockdownModeEnabled: body.lockdownModeEnabled ?? false,
        standardsAlignmentEnabled: body.standardsAlignmentEnabled,
        adaptivePathsEnabled: body.adaptivePathsEnabled,
        srsEnabled: body.srsEnabled,
        diagnosticAssessmentsEnabled: body.diagnosticAssessmentsEnabled,
        hintScaffoldingEnabled: body.hintScaffoldingEnabled,
        misconceptionDetectionEnabled: body.misconceptionDetectionEnabled,
        discussionsEnabled: body.discussionsEnabled ?? false,
        ...(body.collabDocsEnabled !== undefined ? { collabDocsEnabled: body.collabDocsEnabled } : {}),
        ...(body.liveSessionsEnabled !== undefined ? { liveSessionsEnabled: body.liveSessionsEnabled } : {}),
        ...(body.officeHoursEnabled !== undefined ? { officeHoursEnabled: body.officeHoursEnabled } : {}),
        ...(body.aiTutorEnabled !== undefined ? { aiTutorEnabled: body.aiTutorEnabled } : {}),
        ...(body.modulesAiAssistantEnabled !== undefined
          ? { modulesAiAssistantEnabled: body.modulesAiAssistantEnabled }
          : {}),
        ...(body.multilingualMessagingEnabled !== undefined ? { multilingualMessagingEnabled: body.multilingualMessagingEnabled } : {}),
        ...(body.filesEnabled !== undefined ? { filesEnabled: body.filesEnabled } : {}),
        ...(body.attendanceEnabled !== undefined ? { attendanceEnabled: body.attendanceEnabled } : {}),
        ...(body.whiteboardEnabled !== undefined ? { whiteboardEnabled: body.whiteboardEnabled } : {}),
        ...(body.reportCardsEnabled !== undefined ? { reportCardsEnabled: body.reportCardsEnabled } : {}),
        ...(body.visualBoardsEnabled !== undefined ? { visualBoardsEnabled: body.visualBoardsEnabled } : {}),
        ...(body.interactiveQuizzesEnabled !== undefined
          ? { interactiveQuizzesEnabled: body.interactiveQuizzesEnabled }
          : {}),
        ...(body.screenShareEnabled !== undefined ? { screenShareEnabled: body.screenShareEnabled } : {}),
        ...(body.adaptiveContentEnabled !== undefined
          ? { adaptiveContentEnabled: body.adaptiveContentEnabled }
          : {}),
        ...(body.contentToolsEnabled !== undefined
          ? { contentToolsEnabled: body.contentToolsEnabled }
          : {}),
        ...(body.sectionsEnabled !== undefined ? { sectionsEnabled: body.sectionsEnabled } : {}),
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('patchCourseFeatures', courseSchema, raw)
}

/** AC.1 — Adaptive Content Engine course settings. */
export type AdaptiveContentSettings = {
  allowedAxes: Array<'emphasis' | 'scaffolding' | 'reading_level' | 'misconception' | 'modality' | string>
  defaultStrategy: 'gentle' | 'balanced' | 'aggressive' | string
  holdoutPercent: number
  monthlyTokenBudget: number
  requireInstructorApproval: boolean
  studentOptoutAllowed: boolean
  updatedAt?: string
  generationPaused?: boolean
  maxPrewarmVariants?: number
}

export type AdaptiveContentUnit = {
  id: string
  courseId: string
  targetKind: 'module' | 'outcome' | string
  targetModuleItemId?: string | null
  targetOutcomeId?: string | null
  baseContentItemId: string
  preAssessmentItemId?: string | null
  postAssessmentItemId?: string | null
  allowedAxes: string[]
  status: 'draft' | 'active' | 'paused' | 'archived' | string
  createdBy: string
  createdAt: string
  updatedAt: string
  triggerMode?: 'pre_quiz' | 'diagnostic_first_visit' | 'mastery_snapshot' | string
  masteryFreshnessDays?: number
  conceptIds?: string[]
  contentVersion?: number
  minFidelity?: number
  variantTotal?: number
  variantApproved?: number
  variantPendingReview?: number
  variantRejected?: number
  variantAutoServed?: number
}

/** AC.3 / AC.5 content variant. */
export type AdaptiveContentVariant = {
  id?: string
  unitId?: string
  profileSignature: string
  axesApplied?: string[]
  sections?: { heading: string; markdown: string }[]
  variantMarkdown?: string
  model?: string
  fidelityScore?: number | null
  safetyFlags?: string[]
  a11yFlags?: string[]
  status: string
  promptVersion?: string
  contentVersion?: number
  promptTokens?: number
  completionTokens?: number
  createdAt?: string
  fallback?: boolean
  fallbackReason?: string
  cacheHit?: boolean
  humanEdited?: boolean
  reviewedBy?: string | null
  reviewedAt?: string | null
  reviewNote?: string | null
  variantVersion?: number
  approvedBy?: string | null
}

export type AdaptiveContentPreview = {
  variant: AdaptiveContentVariant
  fidelityScore: number
  a11yFlags: string[]
  safetyFlags: string[]
  promptTokens?: number
  completionTokens?: number
  baseMarkdown?: string
}

export type AdaptiveContentKeyTerm = {
  id: string
  unitId: string
  term: string
  mustAppear: boolean
  createdAt?: string
}

export type AdaptiveContentBudget = {
  monthlyTokenBudget: number
  tokensUsedPeriod: number
  budgetRemaining?: number | null
  periodStart: string
  generationPaused: boolean
  unlimited: boolean
}

export type AdaptiveContentReviewQueue = {
  variants: AdaptiveContentVariant[]
  total: number
  limit: number
  offset: number
}

export type AdaptationProfile = {
  unitId: string
  emphasisMode: 'introduce' | 'reinforce' | 'compress' | 'remediate' | string
  targetBloom?: string | null
  profileSignature: string
  isNeutral: boolean
  conceptGaps: { conceptId: string; gap: number }[]
  misconceptions: string[]
  readingLevelPref?: string | null
  modalityPref?: string | null
  axisSet?: string[]
  sourceAttemptId?: string | null
  createdAt?: string
}

export type CohortProfiles = {
  byEmphasis: { emphasisMode: string; count: number }[]
  bySignature: { profileSignature: string; emphasisMode: string; count: number }[]
}

/** AC.7 — unit effectiveness vs holdout. */
export type AdaptiveContentEffectiveness = {
  unitId: string
  nTreatment: number
  nHoldout: number
  meanLiftTreatment?: number | null
  meanLiftHoldout?: number | null
  treatmentMinusHoldout?: number | null
  diffStdError?: number | null
  meanMasteryDeltaTreatment?: number | null
  meanMasteryDeltaHoldout?: number | null
  verdict: 'helping' | 'no_effect' | 'insufficient_data' | 'regressing' | string
  byMode: { emphasisMode: string; n: number; meanLift?: number | null }[]
  byVariant: { variantId?: string | null; n: number; meanLift?: number | null }[]
  refreshedAt?: string | null
  smallCellMinN?: number
  minNPerArm?: number
}

export async function fetchAdaptiveContentSettings(
  courseCode: string,
): Promise<AdaptiveContentSettings> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/settings`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchAdaptiveContentSettings', adaptiveContentSettingsSchema, raw)
}

/** CT.1 / CT.6 / CT.7 — Content Tools course settings. */
export type ContentToolsSettings = {
  allowedToolIds: string[]
  studentResetAllowed: boolean
  maxInstancesPerItem: number
  monthlyAiTokenBudget: number
  dailyAiCallsPerUser: number
  linkIngestionMode: 'off' | 'allowlist' | 'public'
  linkHostAllowlist: string[]
  gradeLinksAllowed?: boolean
  updatedAt?: string
}

/** CT.7 — Instance analytics. */
export type ContentToolInstanceAnalytics = {
  instanceId: string
  toolId: string
  title?: string | null
  learners: number
  engaged: number
  completed: number
  suppressed: boolean
  score?: {
    mean: number
    median: number
    distribution: Array<{ bucket: string; count: number }>
  } | null
  medianDurationMs?: number | null
  facets: Array<{
    key: string
    label: string
    values: Array<{ value: string; count: number; correct?: boolean | null }>
  }>
  needsAttention: Array<{ enrollmentId: string; displayName: string; reason: string }>
  countsForGrade: boolean
  askQuestionsThemes?: Array<{
    theme: string
    count: number
    representativeExamples: string[]
  }>
  totalQuestions?: number | null
  calibrationMatrix?: Array<{
    confidenceBucket: string
    correct: boolean
    count: number
    highlight: boolean
  }>
}

export type ContentToolStudentProgress = {
  itemId: string
  completed: number
  total: number
  tools: Array<{
    instanceId: string
    toolId: string
    title?: string | null
    engaged: boolean
    completed: boolean
    scorePct?: number | null
    countsForGrade: boolean
  }>
}

export type ContentToolGradeLink = {
  instanceId: string
  assignmentItemId?: string | null
  outcomeId?: string | null
  pointsPossible?: number | null
  countsForGrade: boolean
  latePolicy: string
  enabledAt?: string | null
}

export type ContentToolsContextSource = {
  id: string
  sourceId?: string | null
  url: string
  title?: string
  host?: string
  origin: string
  status: string
  error?: string
  fetchedAt?: string | null
  byteSize?: number | null
  excluded: boolean
  extractedText?: string
  extractionQuality?: string
}

export type ContentToolsCatalogTool = {
  id: string
  version: string
  name: string
  category: string
  capabilities: string[]
  i18nNamespace: string
  ui: { renderer: string; icon: string; group: string }
}

export async function fetchContentToolsSettings(
  courseCode: string,
): Promise<ContentToolsSettings> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/settings`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchContentToolsSettings', contentToolsSettingsSchema, raw)
}

export async function putContentToolsSettings(
  courseCode: string,
  settings: ContentToolsSettings,
): Promise<ContentToolsSettings> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/settings`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        allowedToolIds: settings.allowedToolIds,
        studentResetAllowed: settings.studentResetAllowed,
        maxInstancesPerItem: settings.maxInstancesPerItem,
        monthlyAiTokenBudget: settings.monthlyAiTokenBudget ?? 0,
        dailyAiCallsPerUser: settings.dailyAiCallsPerUser ?? 50,
        linkIngestionMode: settings.linkIngestionMode ?? 'public',
        linkHostAllowlist: settings.linkHostAllowlist ?? [],
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('putContentToolsSettings', contentToolsSettingsSchema, raw)
}

export async function fetchContentToolsContextSources(
  courseCode: string,
  itemId: string,
  instanceId?: string,
): Promise<{ items: ContentToolsContextSource[]; totalTokens: number }> {
  const qs = new URLSearchParams({ itemId })
  if (instanceId) qs.set('instanceId', instanceId)
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/context/sources?${qs}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchContentToolsContextSources', contentToolsContextSourcesSchema, raw)
}

export async function reingestContentToolsContextSource(
  courseCode: string,
  sourceId: string,
): Promise<ContentToolsContextSource> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/context/sources/${encodeURIComponent(sourceId)}/reingest`,
    { method: 'POST' },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('reingestContentToolsContextSource', contentToolsContextSourceSchema, raw)
}

export async function patchContentToolsContextSource(
  courseCode: string,
  sourceId: string,
  excluded: boolean,
): Promise<ContentToolsContextSource> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/context/sources/${encodeURIComponent(sourceId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ excluded }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('patchContentToolsContextSource', contentToolsContextSourceSchema, raw)
}

export async function fetchContentToolsCatalog(
  courseCode: string,
): Promise<ContentToolsCatalogTool[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/catalog`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = parseApiResponse('fetchContentToolsCatalog', contentToolsCatalogSchema, raw)
  return body.tools
}

/** CT.2 — placed Content Tool instance. */
export type ContentToolHostKind =
  | 'content_page'
  | 'assignment'
  | 'quiz'
  | 'syllabus'
  | 'portfolio_artifact'

export type ContentToolScore = {
  raw: number
  max: number
}

/** CT.3 learner state envelope (`stateJson` kept for CT.1/CT.2 callers). */
export type ContentToolState = {
  instanceId?: string
  revision: number
  status: string
  state: Record<string, unknown>
  score?: ContentToolScore | null
  updatedAt?: string | null
  resetCount?: number
  lastResetAt?: string | null
  stateJson: Record<string, unknown>
  scope?: string
  stateSchemaVersion?: number
  quarantined?: boolean
}

export type ContentToolInstance = {
  id: string
  toolId: string
  toolVersion: string
  hostKind: string
  structureItemId?: string | null
  sectionKey?: string | null
  title?: string | null
  config: Record<string, unknown>
  status: string
  updatedAt: string
  /** Present when listed with `withState=1`. */
  state?: ContentToolState | null
  sandboxMode?: 'inprocess' | 'iframe'
  contract?: number
  breakerOpen?: boolean
  deprecated?: boolean
  sunsetAt?: string
  tombstone?: boolean
  capabilities?: string[]
}

export type ContentToolManifest = {
  id: string
  version: string
  name: string
  category: string
  capabilities: string[]
  configSchema: Record<string, unknown>
  stateSchema: Record<string, unknown>
  scoring?: { mode: string; maxScore?: number | null }
  ai?: { featureId: string; required: boolean } | null
  network?: { allowedHosts: string[] } | null
  storage?: { maxStateBytes: number }
  roles?: { interact: string[] }
  a11y?: { keyboardOperable: boolean; srPattern: string; wcagNotes?: string }
  i18nNamespace?: string
  ui?: {
    renderer: string
    icon: string
    group: string
    customEditor?: string
    aiAssist?: boolean
    allowedHostKinds?: string[]
  }
}

export type ToolInstanceUsage = {
  instanceId: string
  learnersWithState: number
  learnersCompleted: number
  lastInteractionAt: string | null
  referencedInBody: boolean
}

export type ContentToolFieldError = { path: string; message: string }

export class ContentToolsConfigValidationError extends Error {
  readonly fieldErrors: ContentToolFieldError[]

  constructor(message: string, fieldErrors: ContentToolFieldError[]) {
    super(message)
    this.name = 'ContentToolsConfigValidationError'
    this.fieldErrors = fieldErrors
  }
}

export class ContentToolRevisionConflictError extends Error {
  readonly current: ContentToolState

  constructor(current: ContentToolState) {
    super('revision_conflict')
    this.name = 'ContentToolRevisionConflictError'
    this.current = current
  }
}

export class ContentToolStateTooLargeError extends Error {
  readonly maxBytes: number

  constructor(maxBytes: number) {
    super('state_too_large')
    this.name = 'ContentToolStateTooLargeError'
    this.maxBytes = maxBytes
  }
}

export type ContentToolActionResponse = {
  result: Record<string, unknown>
  state: ContentToolState
}

export type CreateContentToolInstanceBody = {
  toolId: string
  hostKind: ContentToolHostKind | string
  structureItemId?: string | null
  sectionKey?: string | null
  title?: string | null
  config: Record<string, unknown>
}

export type PatchContentToolInstanceBody = {
  title?: string | null
  sectionKey?: string | null
  config?: Record<string, unknown>
  status?: 'active' | 'archived' | string
}

/**
 * Starter config for POST .../content-tools/instances.
 * Must satisfy each tool's manifest `configSchema` required fields so insert
 * does not 422 before the instructor can open the editor.
 */
export function defaultContentToolConfig(toolId: string): Record<string, unknown> {
  switch (toolId) {
    case 'noop_probe':
      return { prompt: 'New prompt', maxAttempts: 3 }

    case 'sandbox_probe':
      return { prompt: 'New prompt' }

    case 'ask_questions':
      return {
        intro: 'Ask a question about this section.',
        placeholder: 'Type your question…',
      }

    case 'inline_discussion':
      return {
        prompt: 'What stands out to you in this section?',
        postBeforeYouSee: true,
        allowReplies: true,
        requiredPosts: 1,
        requiredReplies: 0,
        anonymity: 'named',
        sort: 'oldest',
        pageSize: 20,
      }

    case 'inline_questions':
      return {
        label: 'Quick check',
        attempts: 2,
        revealCorrectAfter: 'last_attempt',
        sequential: true,
        shuffleOptions: false,
        scorePolicy: 'best',
        questions: [
          {
            id: 'q1',
            type: 'single',
            prompt: 'Replace this sample question with your own.',
            options: [
              { id: 'a', text: 'Option A', correct: true },
              { id: 'b', text: 'Option B', correct: false },
            ],
            points: 1,
          },
        ],
      }

    case 'flashcards':
      return {
        title: 'New deck',
        cards: [
          { id: 'c1', front: 'Front of card 1', back: 'Back of card 1' },
          { id: 'c2', front: 'Front of card 2', back: 'Back of card 2' },
          { id: 'c3', front: 'Front of card 3', back: 'Back of card 3' },
        ],
        reversePractice: false,
        sessionCap: 20,
        shuffle: true,
        requireFirstPass: true,
      }

    case 'class_pulse':
      return {
        question: 'Which option best matches the idea?',
        options: [
          { id: 'a', text: 'Option A' },
          { id: 'b', text: 'Option B' },
        ],
        allowSecondVote: false,
        revealCorrect: 'never',
        showPercentages: true,
      }

    case 'predict_reveal':
      return {
        question: 'What do you predict will happen?',
        mode: 'choice',
        confidenceScale: 'three',
        confidenceRequired: true,
        showPeerResults: true,
        outcomes: [
          { id: 'o1', text: 'Outcome A', correct: true },
          { id: 'o2', text: 'Outcome B', correct: false },
        ],
        reveal: {
          markdown: 'Edit this reveal text with the explanation students see after predicting.',
        },
      }

    case 'explain_it_back':
      return {
        prompt: 'In your own words, explain the main idea from this section.',
        minWords: 10,
        maxWords: 200,
        keyPoints: [
          { id: 'kp1', label: 'Idea 1', description: 'First concept the response should cover' },
          { id: 'kp2', label: 'Idea 2', description: 'Second concept the response should cover' },
        ],
        revealKeyPointsAfterSubmit: true,
        aiFeedback: true,
        feedbackStyle: 'encouraging',
        attempts: 3,
      }

    case 'highlight_annotate':
      return {
        prompt: 'Highlight the key ideas in the passage.',
        passageSource: 'inline',
        passageMarkdown:
          'Replace this sample passage with the text students should annotate.',
        unitGranularity: 'sentence',
        tags: [
          { id: 'key', label: 'Key idea', color: '#0f766e' },
          { id: 'question', label: 'Question', color: '#b45309' },
        ],
        minAnnotations: 1,
        maxAnnotations: 10,
        requireNote: false,
      }

    case 'sort_sequence':
      return {
        mode: 'categorize',
        prompt: 'Sort these items into the correct categories.',
        items: [
          { id: 'item_a', text: 'Item A' },
          { id: 'item_b', text: 'Item B' },
        ],
        buckets: [
          { id: 'bucket_a', label: 'Category A' },
          { id: 'bucket_b', label: 'Category B' },
        ],
        correctBucketByItem: { item_a: 'bucket_a', item_b: 'bucket_b' },
        attempts: 3,
        showPerItemCorrectness: true,
        lockCorrect: true,
        scoreMode: 'per_item',
        shuffleItems: true,
      }

    case 'diagram_hotspot':
      return {
        mode: 'label',
        prompt: 'Place each label on the correct region of the diagram.',
        image: {
          // Schema requires non-empty url/alt; instructor replaces with a real image.
          url: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="800" height="600"%3E%3Crect fill="%23e2e8f0" width="800" height="600"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dominant-baseline="middle" fill="%2364748b" font-family="sans-serif" font-size="28"%3EUpload a diagram%3C/text%3E%3C/svg%3E',
          alt: 'Placeholder diagram — replace with your image',
          naturalWidth: 800,
          naturalHeight: 600,
        },
        regions: [
          {
            id: 'region_a',
            label: 'Region A',
            description: 'Describe this region for learners who cannot see the image.',
            shape: { kind: 'rect', x: 0.1, y: 0.1, w: 0.3, h: 0.25 },
          },
          {
            id: 'region_b',
            label: 'Region B',
            description: 'Describe this second region with enough detail to identify it.',
            shape: { kind: 'circle', cx: 0.7, cy: 0.5, r: 0.15 },
          },
        ],
        labels: [
          { id: 'label_a', text: 'Label A' },
          { id: 'label_b', text: 'Label B' },
        ],
        correctRegionByLabel: { label_a: 'region_a', label_b: 'region_b' },
        attempts: 3,
        lockCorrect: true,
        showPerItemCorrectness: true,
        showRegionOutlines: 'on_focus',
      }

    case 'code_sandbox':
      return {
        language: 'python',
        prompt: 'Write a short program that solves the task below.',
        starterCode: '# Write your solution here\nprint("hello")\n',
        sampleInput: '',
        tests: [],
        runLimitPerHour: 30,
        checkLimitPerHour: 20,
        editorMode: 'plain',
        scoringMode: 'auto',
      }

    case 'worked_example':
      return {
        title: 'Worked example',
        problem: 'Replace with the problem statement students will work through.',
        variables: [],
        blankPolicy: 'author',
        attemptsPerStep: 3,
        practiceOnly: true,
        showAllSteps: false,
        steps: [
          {
            id: 's1',
            label: 'Step 1',
            text: 'Describe the first step.',
            blank: {
              type: 'text',
              acceptedAnswers: ['answer'],
            },
          },
        ],
      }

    case 'parameter_explorer':
      return {
        prompt: 'Explore how changing parameters affects the model.',
        parameters: [
          { id: 'a', kind: 'number', label: 'a', min: -3, max: 3, step: 0.1, default: 1 },
          { id: 'b', kind: 'number', label: 'b', min: -5, max: 5, step: 0.1, default: 0 },
          { id: 'c', kind: 'number', label: 'c', min: -5, max: 5, step: 0.1, default: 0 },
        ],
        model: {
          kind: 'preset',
          preset: 'quadratic',
          bind: { a: 'a', b: 'b', c: 'c' },
        },
        outputs: [
          { kind: 'plot', label: 'Curve', xLabel: 'x', yLabel: 'y' },
          { kind: 'readout', label: 'Values' },
        ],
        noticingPrompts: [],
        requireAllCheckpoints: false,
      }

    case 'media_checkpoints':
      return {
        media: {
          source: 'course_file',
          fileId: 'replace-with-course-file-id',
          kind: 'video',
          durationSec: 60,
        },
        transcriptSource: 'inline',
        transcriptMarkdown: 'Replace with a transcript or caption text for accessibility.',
        preventSkipPastUnanswered: false,
        practiceOnly: true,
        checkpoints: [
          {
            id: 'c1',
            atSec: 15,
            required: true,
            attempts: 2,
            showFeedback: true,
            question: {
              type: 'single',
              prompt: 'What is the main idea so far?',
              options: [
                { id: 'a', text: 'Option A', correct: true },
                { id: 'b', text: 'Option B', correct: false },
              ],
            },
          },
        ],
      }

    default:
      return {}
  }
}

function throwContentToolsConfigError(raw: unknown): never {
  const ct3 = contentToolSchemaInvalidBodySchema.safeParse(raw)
  if (ct3.success) {
    throw new ContentToolsConfigValidationError('schema_invalid', ct3.data.errors)
  }
  const parsed = contentToolValidationErrorBodySchema.safeParse(raw)
  if (parsed.success && parsed.data.error.errors?.length) {
    throw new ContentToolsConfigValidationError(
      parsed.data.error.message ?? 'Config validation failed.',
      parsed.data.error.errors,
    )
  }
  throw new Error(readApiErrorMessage(raw))
}

function throwContentToolsStateWriteError(res: Response, raw: unknown): never {
  if (res.status === 409) {
    const parsed = contentToolRevisionConflictBodySchema.safeParse(raw)
    if (parsed.success) {
      throw new ContentToolRevisionConflictError(parsed.data.current)
    }
  }
  if (res.status === 413) {
    const parsed = contentToolStateTooLargeBodySchema.safeParse(raw)
    if (parsed.success) {
      throw new ContentToolStateTooLargeError(parsed.data.maxBytes)
    }
  }
  if (res.status === 422) throwContentToolsConfigError(raw)
  throw new Error(readApiErrorMessage(raw))
}

export async function fetchContentToolsInstances(
  courseCode: string,
  opts?: { itemId?: string; hostKind?: string; withState?: boolean },
): Promise<ContentToolInstance[]> {
  const params = new URLSearchParams()
  if (opts?.itemId) params.set('itemId', opts.itemId)
  if (opts?.hostKind) params.set('hostKind', opts.hostKind)
  if (opts?.withState) params.set('withState', '1')
  const qs = params.toString()
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances${qs ? `?${qs}` : ''}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = parseApiResponse('fetchContentToolsInstances', contentToolInstancesListSchema, raw)
  return body.instances
}

export async function createContentToolInstance(
  courseCode: string,
  body: CreateContentToolInstanceBody,
): Promise<ContentToolInstance> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        toolId: body.toolId,
        hostKind: body.hostKind,
        ...(body.structureItemId !== undefined ? { structureItemId: body.structureItemId } : {}),
        ...(body.sectionKey !== undefined ? { sectionKey: body.sectionKey } : {}),
        ...(body.title !== undefined ? { title: body.title } : {}),
        config: body.config,
      }),
    },
  )
  const raw = await parseJson(res)
  if (res.status === 422) throwContentToolsConfigError(raw)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('createContentToolInstance', contentToolInstanceSchema, raw)
}

export async function patchContentToolInstance(
  courseCode: string,
  instanceId: string,
  body: PatchContentToolInstanceBody,
): Promise<ContentToolInstance> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.sectionKey !== undefined ? { sectionKey: body.sectionKey } : {}),
        ...(body.config !== undefined ? { config: body.config } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
      }),
    },
  )
  const raw = await parseJson(res)
  if (res.status === 422) throwContentToolsConfigError(raw)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('patchContentToolInstance', contentToolInstanceSchema, raw)
}

export async function deleteContentToolInstance(
  courseCode: string,
  instanceId: string,
  opts?: { permanent?: boolean },
): Promise<void> {
  const qs = opts?.permanent ? '?permanent=true' : ''
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}${qs}`,
    { method: 'DELETE' },
  )
  if (res.status === 204) return
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
}

export async function duplicateContentToolInstance(
  courseCode: string,
  instanceId: string,
): Promise<ContentToolInstance> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}/duplicate`,
    { method: 'POST' },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('duplicateContentToolInstance', contentToolInstanceSchema, raw)
}

export async function fetchContentToolInstanceUsage(
  courseCode: string,
  instanceId: string,
): Promise<ToolInstanceUsage> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}/usage`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchContentToolInstanceUsage', toolInstanceUsageSchema, raw)
}

/** Draft question shape returned by Inline Questions Build with AI (not persisted until config save). */
export type DraftInlineQuestion = {
  id: string
  type: string
  prompt: string
  options?: Array<{ id: string; text: string; correct?: boolean; feedback?: string }>
  acceptedAnswers?: string[]
  correctValue?: number
  tolerance?: { kind: 'absolute' | 'relative'; value: number }
  unit?: string
  explanation?: string
  points?: number
}

/** POST `.../content-tools/instances/{instanceId}/build-with-ai` — draft Inline Questions from host page content. */
export async function buildInlineQuestionsWithAI(
  courseCode: string,
  instanceId: string,
  body?: { pageMarkdown?: string; questionCount?: number },
): Promise<{ label?: string; questions: DraftInlineQuestion[] }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}/build-with-ai`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(body?.pageMarkdown !== undefined ? { pageMarkdown: body.pageMarkdown } : {}),
        ...(body?.questionCount !== undefined ? { questionCount: body.questionCount } : {}),
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { label?: unknown; questions?: unknown }
  const questions = Array.isArray(o.questions) ? (o.questions as DraftInlineQuestion[]) : []
  const label = typeof o.label === 'string' && o.label.trim() ? o.label.trim() : undefined
  return { label, questions }
}

export async function fetchContentToolManifest(
  courseCode: string,
  toolId: string,
): Promise<ContentToolManifest> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/manifests/${encodeURIComponent(toolId)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchContentToolManifest', contentToolManifestSchema, raw)
}

export async function getContentToolState(
  courseCode: string,
  instanceId: string,
  opts?: { scope?: 'enrollment' | 'preview' },
): Promise<ContentToolState> {
  const params = new URLSearchParams()
  if (opts?.scope) params.set('scope', opts.scope)
  const qs = params.toString()
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}/state${qs ? `?${qs}` : ''}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('getContentToolState', contentToolStateSchema, raw)
}

export async function putContentToolState(
  courseCode: string,
  instanceId: string,
  body: {
    revision: number
    state?: Record<string, unknown>
    stateJson?: Record<string, unknown>
    scope?: 'enrollment' | 'preview'
  },
): Promise<ContentToolState> {
  const state = body.state ?? body.stateJson ?? {}
  const params = new URLSearchParams()
  if (body.scope) params.set('scope', body.scope)
  const qs = params.toString()
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}/state${qs ? `?${qs}` : ''}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        revision: body.revision,
        state,
        stateJson: state,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throwContentToolsStateWriteError(res, raw)
  return parseApiResponse('putContentToolState', contentToolStateSchema, raw)
}

export async function submitContentToolState(
  courseCode: string,
  instanceId: string,
  body: {
    revision: number
    state?: Record<string, unknown>
    stateJson?: Record<string, unknown>
  },
): Promise<ContentToolState> {
  const state = body.state ?? body.stateJson ?? {}
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}/submit`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        revision: body.revision,
        state,
        stateJson: state,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throwContentToolsStateWriteError(res, raw)
  return parseApiResponse('submitContentToolState', contentToolStateSchema, raw)
}

export async function runContentToolAction(
  courseCode: string,
  instanceId: string,
  action: string,
  body: { input: Record<string, unknown>; idempotencyKey?: string },
): Promise<ContentToolActionResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}/actions/${encodeURIComponent(action)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input: body.input,
        ...(body.idempotencyKey ? { idempotencyKey: body.idempotencyKey } : {}),
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throwContentToolsStateWriteError(res, raw)
  return parseApiResponse('runContentToolAction', contentToolActionResponseSchema, raw)
}

/** CT.4 — instructor roster / reset. */
export type ContentToolResetScope =
  | 'instance_enrollment'
  | 'instance_all'
  | 'item_enrollment'
  | 'item_all'
  | 'course_enrollment'

export type ContentToolRosterStateRow = {
  enrollmentId: string
  displayName: string
  status: string
  score?: ContentToolScore | null
  interactionCount: number
  lastInteractedAt?: string | null
  resetCount: number
}

export type ContentToolRosterStatesResponse = {
  items: ContentToolRosterStateRow[]
  page: number
  pageSize: number
  totalCount: number
}

export type ContentToolStateDetail = {
  enrollmentId: string
  displayName: string
  summary: string
  state: ContentToolState
}

export type ContentToolResetRequest = {
  scope: ContentToolResetScope
  instanceId?: string
  itemId?: string
  enrollmentId?: string
  sectionIds?: string[]
  reason?: string
  notify?: boolean
  dryRun?: boolean
  idempotencyKey?: string
  /** CT.22: keep (default) or remove learner discussion posts on reset. */
  postHandling?: 'keep' | 'remove'
  /** CT.23: keep (default) or clear SRS scheduling for flashcard decks. */
  schedulingHandling?: 'keep' | 'clear'
}

export type ContentToolResetResponse = {
  dryRun: boolean
  affectedCount: number
  sample: Array<{
    enrollmentId: string
    displayName: string
    status: string
    score?: number | null
  }>
  batchId?: string | null
  jobId?: string | null
  gradeEffects: Array<{ enrollmentId: string; action: string; reason?: string }>
  scopeNarrowed?: boolean
  appliedSections?: string[]
}

export type ContentToolStateResetSnapshot = {
  id: string
  instanceId: string
  enrollmentId: string
  toolId: string
  scope: string
  reason?: string | null
  batchId?: string | null
  resetBy?: string | null
  resetAt: string
  restoredAt?: string | null
  purgeAfter: string
  priorStatus: string
  priorRevision: number
}

export type ContentToolResetJobStatus = {
  id: string
  status: 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled'
  scope: string
  totalRows: number
  processedRows: number
  batchId?: string | null
  error?: string | null
  result?: unknown
  createdAt: string
  finishedAt?: string | null
}

export async function fetchContentToolInstanceStates(
  courseCode: string,
  instanceId: string,
  opts?: { page?: number; pageSize?: number; status?: string; sectionId?: string },
): Promise<ContentToolRosterStatesResponse> {
  const params = new URLSearchParams()
  if (opts?.page) params.set('page', String(opts.page))
  if (opts?.pageSize) params.set('pageSize', String(opts.pageSize))
  if (opts?.status) params.set('status', opts.status)
  if (opts?.sectionId) params.set('sectionId', opts.sectionId)
  const qs = params.toString()
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}/states${qs ? `?${qs}` : ''}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse(
    'fetchContentToolInstanceStates',
    contentToolRosterStatesResponseSchema,
    raw,
  )
}

export async function fetchContentToolStateDetail(
  courseCode: string,
  instanceId: string,
  enrollmentId: string,
): Promise<ContentToolStateDetail> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}/states/${encodeURIComponent(enrollmentId)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse(
    'fetchContentToolStateDetail',
    contentToolStateDetailResponseSchema,
    raw,
  )
}

export async function postContentToolStateReset(
  courseCode: string,
  body: ContentToolResetRequest,
): Promise<ContentToolResetResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/state-resets`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('postContentToolStateReset', contentToolResetResponseSchema, raw)
}

export async function fetchContentToolStateResets(
  courseCode: string,
  opts?: { instanceId?: string; enrollmentId?: string },
): Promise<ContentToolStateResetSnapshot[]> {
  const params = new URLSearchParams()
  if (opts?.instanceId) params.set('instanceId', opts.instanceId)
  if (opts?.enrollmentId) params.set('enrollmentId', opts.enrollmentId)
  const qs = params.toString()
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/state-resets${qs ? `?${qs}` : ''}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = parseApiResponse(
    'fetchContentToolStateResets',
    contentToolStateResetsListSchema,
    raw,
  )
  return body.items
}

export async function restoreContentToolStateReset(
  courseCode: string,
  resetId: string,
): Promise<{ reset: ContentToolStateResetSnapshot; state: ContentToolState }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/state-resets/${encodeURIComponent(resetId)}/restore`,
    { method: 'POST' },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse(
    'restoreContentToolStateReset',
    contentToolRestoreResetResponseSchema,
    raw,
  )
}

export async function fetchContentToolResetJob(
  courseCode: string,
  jobId: string,
): Promise<ContentToolResetJobStatus> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/reset-jobs/${encodeURIComponent(jobId)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchContentToolResetJob', contentToolResetJobStatusSchema, raw)
}

export async function postContentToolSelfReset(
  courseCode: string,
  instanceId: string,
): Promise<ContentToolResetResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}/self-reset`,
    { method: 'POST' },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('postContentToolSelfReset', contentToolResetResponseSchema, raw)
}

/** CT.7 — Instance analytics for instructors. */
export async function fetchContentToolInstanceAnalytics(
  courseCode: string,
  instanceId: string,
): Promise<ContentToolInstanceAnalytics> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}/analytics`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse(
    'fetchContentToolInstanceAnalytics',
    contentToolInstanceAnalyticsSchema,
    raw,
  )
}

export async function fetchContentToolPageAnalytics(
  courseCode: string,
  itemId: string,
): Promise<{
  itemId: string
  instances: ContentToolInstanceAnalytics[]
  totals: { instances: number; learners: number; engaged: number; completed: number }
}> {
  const qs = new URLSearchParams({ itemId })
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/analytics?${qs}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchContentToolPageAnalytics', contentToolPageAnalyticsSchema, raw)
}

export async function fetchContentToolMyProgress(
  courseCode: string,
  itemId: string,
): Promise<ContentToolStudentProgress> {
  const qs = new URLSearchParams({ itemId })
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/my-progress?${qs}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchContentToolMyProgress', contentToolStudentProgressSchema, raw)
}

export async function fetchContentToolGradeLink(
  courseCode: string,
  instanceId: string,
): Promise<ContentToolGradeLink> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}/grade-link`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchContentToolGradeLink', contentToolGradeLinkSchema, raw)
}

export async function putContentToolGradeLink(
  courseCode: string,
  instanceId: string,
  body: {
    assignmentItemId?: string | null
    outcomeId?: string | null
    pointsPossible?: number | null
    countsForGrade: boolean
    latePolicy?: string
  },
): Promise<ContentToolGradeLink> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}/grade-link`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('putContentToolGradeLink', contentToolGradeLinkSchema, raw)
}

export async function deleteContentToolGradeLink(
  courseCode: string,
  instanceId: string,
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-tools/instances/${encodeURIComponent(instanceId)}/grade-link`,
    { method: 'DELETE' },
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
}

export async function putAdaptiveContentSettings(
  courseCode: string,
  body: AdaptiveContentSettings,
): Promise<AdaptiveContentSettings> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/settings`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        allowedAxes: body.allowedAxes,
        defaultStrategy: body.defaultStrategy,
        holdoutPercent: body.holdoutPercent,
        monthlyTokenBudget: body.monthlyTokenBudget,
        requireInstructorApproval: body.requireInstructorApproval,
        studentOptoutAllowed: body.studentOptoutAllowed,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('putAdaptiveContentSettings', adaptiveContentSettingsSchema, raw)
}

export async function fetchAdaptiveContentUnits(
  courseCode: string,
): Promise<AdaptiveContentUnit[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = parseApiResponse('fetchAdaptiveContentUnits', adaptiveContentUnitsListSchema, raw)
  return body.units
}

/** AC.2 — own adaptation profile for a unit (student). */
export async function fetchAdaptationProfile(
  courseCode: string,
  unitId: string,
): Promise<AdaptationProfile> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units/${encodeURIComponent(unitId)}/profile`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchAdaptationProfile', adaptationProfileSchema, raw)
}

/** AC.2 — cohort profile distribution (instructor). */
export async function fetchCohortAdaptationProfiles(
  courseCode: string,
  unitId: string,
): Promise<CohortProfiles> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units/${encodeURIComponent(unitId)}/profiles`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchCohortAdaptationProfiles', cohortProfilesSchema, raw)
}

/** AC.2 — generate and bind an adaptive pre-check quiz for a unit (instructor). */
export async function generateAdaptiveContentPreCheck(
  courseCode: string,
  unitId: string,
  body?: { title?: string; questionCount?: number },
): Promise<{ preAssessmentItemId: string; unit: AdaptiveContentUnit }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units/${encodeURIComponent(unitId)}/pre-check/generate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { preAssessmentItemId?: string; unit?: AdaptiveContentUnit }
  if (!o.preAssessmentItemId || !o.unit) {
    throw new Error('Invalid pre-check generate response.')
  }
  return { preAssessmentItemId: o.preAssessmentItemId, unit: o.unit }
}

/** AC.7 — fetch effectiveness for one unit. */
export async function fetchAdaptiveContentUnitEffectiveness(
  courseCode: string,
  unitId: string,
): Promise<AdaptiveContentEffectiveness> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units/${encodeURIComponent(unitId)}/effectiveness`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as AdaptiveContentEffectiveness
}

/** AC.7 — fetch effectiveness for all units in a course. */
export async function fetchAdaptiveContentEffectiveness(
  courseCode: string,
): Promise<AdaptiveContentEffectiveness[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/effectiveness`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { units?: AdaptiveContentEffectiveness[] }
  return o.units ?? []
}

/** AC.7 — on-demand refresh of effectiveness aggregates. */
export async function refreshAdaptiveContentEffectiveness(
  courseCode: string,
): Promise<{ refreshedUnits: number }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/effectiveness/refresh`,
    { method: 'POST' },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { refreshedUnits: number }
}

/** AC.2 — patch adaptive content unit fields (pre-assessment, trigger, concepts). */
export async function patchAdaptiveContentUnit(
  courseCode: string,
  unitId: string,
  body: {
    targetKind?: string
    targetModuleItemId?: string | null
    targetOutcomeId?: string | null
    baseContentItemId?: string
    preAssessmentItemId?: string | null
    clearPreAssessment?: boolean
    postAssessmentItemId?: string | null
    clearPostAssessment?: boolean
    allowedAxes?: string[]
    triggerMode?: string
    masteryFreshnessDays?: number
    conceptIds?: string[]
    clearConceptIds?: boolean
    status?: string
    minFidelity?: number
  },
): Promise<AdaptiveContentUnit> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units/${encodeURIComponent(unitId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('patchAdaptiveContentUnit', adaptiveContentUnitSchema, raw)
}

/** AC.1 / AC.5 — create adaptive content unit. */
export async function createAdaptiveContentUnit(
  courseCode: string,
  body: {
    targetKind: string
    targetModuleItemId?: string | null
    targetOutcomeId?: string | null
    baseContentItemId: string
    preAssessmentItemId?: string | null
    postAssessmentItemId?: string | null
    allowedAxes?: string[]
    status?: string
    triggerMode?: string
    masteryFreshnessDays?: number
    conceptIds?: string[]
  },
): Promise<AdaptiveContentUnit> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('createAdaptiveContentUnit', adaptiveContentUnitSchema, raw)
}

/** AC.5 — delete unit. */
export async function deleteAdaptiveContentUnit(courseCode: string, unitId: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units/${encodeURIComponent(unitId)}`,
    { method: 'DELETE' },
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
}

/** AC.4 — course budget status. */
export async function fetchAdaptiveContentBudget(courseCode: string): Promise<AdaptiveContentBudget> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/budget`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchAdaptiveContentBudget', adaptiveContentBudgetSchema, raw)
}

/** AC.4 — pre-warm unit variants. */
export async function prewarmAdaptiveContentUnit(
  courseCode: string,
  unitId: string,
): Promise<{ enqueued: number; queueDepth: number; unitId: string }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units/${encodeURIComponent(unitId)}/prewarm`,
    { method: 'POST' },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { enqueued: number; queueDepth: number; unitId: string }
}

/** AC.3 — list variants for a unit. */
export async function fetchAdaptiveContentVariants(
  courseCode: string,
  unitId: string,
  status?: string,
): Promise<AdaptiveContentVariant[]> {
  const q = status ? `?status=${encodeURIComponent(status)}` : ''
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units/${encodeURIComponent(unitId)}/variants${q}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = parseApiResponse('fetchAdaptiveContentVariants', adaptiveContentVariantsListSchema, raw)
  return body.variants
}

/** AC.3 — preview/generate a variant. */
export async function previewAdaptiveContentVariant(
  courseCode: string,
  unitId: string,
  body: {
    profileSignature?: string
    syntheticProfile?: {
      emphasisMode?: string
      targetBloom?: string
      readingLevelPref?: string
      modalityPref?: string
      conceptGaps?: { conceptId: string; gap: number }[]
      misconceptions?: string[]
      axisSet?: string[]
    }
    persist?: boolean
  },
): Promise<AdaptiveContentPreview> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units/${encodeURIComponent(unitId)}/variants/preview`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('previewAdaptiveContentVariant', adaptiveContentPreviewSchema, raw)
}

/** AC.3 — key terms. */
export async function fetchAdaptiveContentKeyTerms(
  courseCode: string,
  unitId: string,
): Promise<AdaptiveContentKeyTerm[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units/${encodeURIComponent(unitId)}/key-terms`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = parseApiResponse('fetchAdaptiveContentKeyTerms', adaptiveContentKeyTermsSchema, raw)
  return body.keyTerms
}

export async function putAdaptiveContentKeyTerms(
  courseCode: string,
  unitId: string,
  terms: { term: string; mustAppear?: boolean }[],
): Promise<AdaptiveContentKeyTerm[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units/${encodeURIComponent(unitId)}/key-terms`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ terms }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = parseApiResponse('putAdaptiveContentKeyTerms', adaptiveContentKeyTermsSchema, raw)
  return body.keyTerms
}

/** AC.5 — course-wide pending review queue. */
export async function fetchAdaptiveContentReviewQueue(
  courseCode: string,
  opts?: { limit?: number; offset?: number },
): Promise<AdaptiveContentReviewQueue> {
  const params = new URLSearchParams()
  if (opts?.limit != null) params.set('limit', String(opts.limit))
  if (opts?.offset != null) params.set('offset', String(opts.offset))
  const q = params.toString() ? `?${params}` : ''
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/review-queue${q}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchAdaptiveContentReviewQueue', adaptiveContentReviewQueueSchema, raw)
}

/** AC.5 — approve variant. */
export async function approveAdaptiveContentVariant(
  courseCode: string,
  variantId: string,
  body?: { expectedVariantVersion?: number; note?: string; overrideGate?: boolean },
): Promise<AdaptiveContentVariant> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/variants/${encodeURIComponent(variantId)}/approve`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('approveAdaptiveContentVariant', adaptiveContentVariantSchema, raw)
}

/** AC.5 — reject variant. */
export async function rejectAdaptiveContentVariant(
  courseCode: string,
  variantId: string,
  body?: { expectedVariantVersion?: number; note?: string },
): Promise<AdaptiveContentVariant> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/variants/${encodeURIComponent(variantId)}/reject`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('rejectAdaptiveContentVariant', adaptiveContentVariantSchema, raw)
}

/** AC.5 — edit-and-approve variant. */
export async function editApproveAdaptiveContentVariant(
  courseCode: string,
  variantId: string,
  body: {
    variantMarkdown: string
    expectedVariantVersion?: number
    note?: string
    overrideGate?: boolean
  },
): Promise<AdaptiveContentVariant> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/variants/${encodeURIComponent(variantId)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('editApproveAdaptiveContentVariant', adaptiveContentVariantSchema, raw)
}

/** AC.5 — revoke approved/auto_served variant. */
export async function revokeAdaptiveContentVariant(
  courseCode: string,
  variantId: string,
  body?: { expectedVariantVersion?: number; note?: string },
): Promise<AdaptiveContentVariant> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/variants/${encodeURIComponent(variantId)}/revoke`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('revokeAdaptiveContentVariant', adaptiveContentVariantSchema, raw)
}

/** AC.5 — bulk approve/reject for a unit. */
export async function bulkReviewAdaptiveContentVariants(
  courseCode: string,
  unitId: string,
  body: {
    action: 'approve' | 'reject'
    variantIds: string[]
    note?: string
    overrideGate?: boolean
  },
): Promise<{
  succeeded: number
  failed: number
  results: { variantId: string; ok: boolean; error?: string; status?: string }[]
}> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units/${encodeURIComponent(unitId)}/variants/bulk`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('bulkReviewAdaptiveContentVariants', adaptiveContentBulkResultSchema, raw)
}

/** AC.6 — get student adaptive content opt-out preference. */
export async function fetchAdaptiveContentOptout(courseCode: string): Promise<AdaptiveContentOptout> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/optout`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchAdaptiveContentOptout', adaptiveContentOptoutSchema, raw)
}

/** AC.6 — set student adaptive content opt-out preference. */
export async function putAdaptiveContentOptout(
  courseCode: string,
  optedOut: boolean,
): Promise<AdaptiveContentOptout> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/optout`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ optedOut }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('putAdaptiveContentOptout', adaptiveContentOptoutSchema, raw)
}

/** AC.6 — record a "View original" toggle click (telemetry). */
export async function postAdaptiveContentViewedOriginal(
  courseCode: string,
  unitId: string,
): Promise<{ viewOriginalClicks: number }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units/${encodeURIComponent(unitId)}/viewed-original`,
    { method: 'POST' },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('postAdaptiveContentViewedOriginal', adaptiveContentViewedOriginalSchema, raw)
}

/** AC.8 — student reports that an adaptation seems wrong. */
export async function postAdaptiveContentContest(
  courseCode: string,
  unitId: string,
  body?: { servingId?: string; reason?: string },
): Promise<AdaptiveContentContest> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/units/${encodeURIComponent(unitId)}/contest`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('postAdaptiveContentContest', adaptiveContentContestSchema, raw)
}

/** AC.8 — instructor contests inbox. */
export async function fetchAdaptiveContentContests(
  courseCode: string,
  status?: string,
): Promise<AdaptiveContentContest[]> {
  const q = status ? `?status=${encodeURIComponent(status)}` : ''
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/contests${q}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = parseApiResponse('fetchAdaptiveContentContests', adaptiveContentContestsListSchema, raw)
  return body.contests
}

/** AC.8 — resolve a contest. */
export async function resolveAdaptiveContentContest(
  courseCode: string,
  contestId: string,
  status: 'reviewed' | 'resolved' | 'dismissed',
): Promise<AdaptiveContentContest> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/contests/${encodeURIComponent(contestId)}/resolve`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('resolveAdaptiveContentContest', adaptiveContentContestSchema, raw)
}

/** AC.8 — admin oversight console payload. */
export async function fetchAdaptiveContentOversight(): Promise<AdaptiveContentOversight> {
  const res = await authorizedFetch('/api/v1/admin/adaptive-content/oversight')
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchAdaptiveContentOversight', adaptiveContentOversightSchema, raw)
}

/** AC.9 — instructor Adaptive Content course report. */
export async function fetchAdaptiveContentCourseReport(
  courseCode: string,
): Promise<AdaptiveContentCourseReport> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/report`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const parsed = parseApiResponse(
    'fetchAdaptiveContentCourseReport',
    adaptiveContentCourseReportSchema,
    raw,
  )
  return {
    ...parsed,
    units: (parsed.units as AdaptiveContentEffectiveness[]) ?? [],
  }
}

/** AC.9 — download instructor report CSV (same suppression as on-screen). */
export async function exportAdaptiveContentCourseReportCsv(courseCode: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-content/report/export`,
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `adaptive-content-report-${courseCode}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

/** AC.9 — admin org Adaptive Content report. */
export async function fetchAdaptiveContentAdminReport(): Promise<AdaptiveContentAdminReport> {
  const res = await authorizedFetch('/api/v1/admin/adaptive-content/report')
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchAdaptiveContentAdminReport', adaptiveContentAdminReportSchema, raw)
}

/** AC.9 — download admin org report CSV. */
export async function exportAdaptiveContentAdminReportCsv(): Promise<void> {
  const res = await authorizedFetch('/api/v1/admin/adaptive-content/report/export')
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'adaptive-content-org-report.csv'
  a.click()
  URL.revokeObjectURL(url)
}

/** AC.8 — fairness audit cells for a course. */
export async function fetchAdaptiveContentFairness(
  course: string,
): Promise<AdaptiveContentFairness> {
  const res = await authorizedFetch(
    `/api/v1/admin/adaptive-content/fairness?course=${encodeURIComponent(course)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchAdaptiveContentFairness', adaptiveContentFairnessSchema, raw)
}

/** AC.8 — engage/disengage durable kill-switch. */
export async function postAdaptiveContentKillSwitch(engage: boolean): Promise<{ killSwitch: boolean }> {
  const res = await authorizedFetch('/api/v1/admin/adaptive-content/kill-switch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ engage }),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { killSwitch: boolean }
}

/** AC.8 — quarantine a unit or course. */
export async function postAdaptiveContentQuarantine(body: {
  unitId?: string
  courseId?: string
  reason?: string
  clear?: boolean
}): Promise<{ ok: boolean }> {
  const res = await authorizedFetch('/api/v1/admin/adaptive-content/quarantine', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { ok: boolean }
}

export async function patchCourseBlueprint(courseCode: string, isBlueprint: boolean): Promise<CoursePublic> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/blueprint`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isBlueprint }),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('patchCourseBlueprint', courseSchema, raw)
}

export type BlueprintChildRow = {
  courseCode: string
  title: string
  lastSyncAt?: string | null
}

export async function fetchBlueprintChildren(courseCode: string): Promise<BlueprintChildRow[]> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/blueprint/children`)
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { children?: BlueprintChildRow[] }
  return Array.isArray(o.children) ? o.children : []
}

export async function postBlueprintChildLink(courseCode: string, childCourseCode: string): Promise<void> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/blueprint/children`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ childCourseCode }),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
}

export async function deleteBlueprintChildLink(courseCode: string, childCourseCode: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/blueprint/children/${encodeURIComponent(childCourseCode)}`,
    { method: 'DELETE' },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
}

export type BlueprintPushResult = {
  childrenTotal: number
  childrenSuccess: number
  childrenError: number
  detail: Array<{ courseCode?: string; ok?: boolean; error?: string }>
}

export async function postBlueprintPush(courseCode: string): Promise<BlueprintPushResult> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/blueprint/push`, {
    method: 'POST',
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as BlueprintPushResult
}

export type BlueprintSyncLogRow = {
  id: string
  triggeredBy: string
  triggeredAt: string
  childrenTotal: number
  childrenSuccess: number
  childrenError: number
  logDetail: unknown
}

export async function fetchBlueprintSyncLogs(courseCode: string): Promise<BlueprintSyncLogRow[]> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/blueprint/sync-logs`)
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { logs?: BlueprintSyncLogRow[] }
  return Array.isArray(o.logs) ? o.logs : []
}

export type EnrollmentDiagnosticGate = {
  status: 'off' | 'not_configured' | 'pending' | 'in_progress' | 'completed' | 'bypassed'
  diagnosticId?: string
  attempt?: {
    id: string
    startedAt: string
    completedAt?: string | null
    bypassed: boolean
    placementSummary?: unknown
  }
}

export async function fetchEnrollmentDiagnostic(enrollmentId: string): Promise<EnrollmentDiagnosticGate> {
  const res = await authorizedFetch(
    `/api/v1/enrollments/${encodeURIComponent(enrollmentId)}/diagnostic`,
  )
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as EnrollmentDiagnosticGate
}

export async function postDiagnosticStart(
  enrollmentId: string,
): Promise<{ attemptId: string; firstQuestion: AdaptiveQuizGeneratedQuestion }> {
  const res = await authorizedFetch(
    `/api/v1/enrollments/${encodeURIComponent(enrollmentId)}/diagnostic/start`,
    { method: 'POST' },
  )
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { attemptId: string; firstQuestion: AdaptiveQuizGeneratedQuestion }
}

export async function postDiagnosticRespond(
  attemptId: string,
  body: { questionId: string; choiceIndex: number; responseMs?: number },
): Promise<{
  completed: boolean
  nextQuestion?: AdaptiveQuizGeneratedQuestion | null
  summary?: {
    concepts: {
      conceptId: string
      name: string
      theta: number
      mastery: number
      proficiencyKey: string
      proficiencyLabel: string
    }[]
    placementItemId: string
    placementTitle: string
  }
}> {
  const res = await authorizedFetch(
    `/api/v1/diagnostic-attempts/${encodeURIComponent(attemptId)}/respond`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionId: body.questionId,
        choiceIndex: body.choiceIndex,
        responseMs: body.responseMs,
      }),
    },
  )
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as {
    completed: boolean
    nextQuestion?: AdaptiveQuizGeneratedQuestion | null
    summary?: {
      concepts: {
        conceptId: string
        name: string
        theta: number
        mastery: number
        proficiencyKey: string
        proficiencyLabel: string
      }[]
      placementItemId: string
      placementTitle: string
    }
  }
}

export async function postDiagnosticBypass(enrollmentId: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/enrollments/${encodeURIComponent(enrollmentId)}/diagnostic/bypass`,
    { method: 'POST' },
  )
  if (!res.ok) {
    const raw: unknown = await res.json().catch(() => ({}))
    throw new Error(readApiErrorMessage(raw))
  }
}

export async function fetchLearnerReviewQueue(
  userId: string,
  opts?: { limit?: number; offset?: number },
): Promise<ReviewQueuePayload> {
  const params = new URLSearchParams()
  if (opts?.limit != null) params.set('limit', String(opts.limit))
  if (opts?.offset != null) params.set('offset', String(opts.offset))
  const qs = params.toString()
  const res = await authorizedFetch(
    `/api/v1/learners/${encodeURIComponent(userId)}/review-queue${qs ? `?${qs}` : ''}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchLearnerReviewQueue', reviewQueueResponseSchema, raw)
}

export async function fetchLearnerReviewStats(userId: string): Promise<ReviewStatsPayload> {
  const res = await authorizedFetch(
    `/api/v1/learners/${encodeURIComponent(userId)}/review-stats`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchLearnerReviewStats', reviewStatsResponseSchema, raw)
}

export async function postLearnerSrsReview(
  userId: string,
  body: { questionId: string; grade: 'again' | 'hard' | 'good' | 'easy'; responseMs?: number },
): Promise<{ nextReviewAt: string; intervalDays: number }> {
  const res = await authorizedFetch(`/api/v1/learners/${encodeURIComponent(userId)}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { nextReviewAt: string; intervalDays: number }
}

export async function fetchLearnerRecommendations(
  userId: string,
  courseId: string,
  surface: 'continue' | 'strengthen' | 'challenge' | 'review',
  opts?: { limit?: number },
): Promise<LearnerRecommendationsResponse> {
  const params = new URLSearchParams()
  params.set('courseId', courseId)
  params.set('surface', surface)
  if (opts?.limit != null) params.set('limit', String(opts.limit))
  const res = await authorizedFetch(
    `/api/v1/learners/${encodeURIComponent(userId)}/recommendations?${params.toString()}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchLearnerRecommendations', learnerRecommendationsResponseSchema, raw)
}

export async function postRecommendationEvent(body: {
  courseId: string
  itemId?: string | null
  surface: string
  eventType: 'impression' | 'click' | 'dismiss'
  rank?: number | null
}): Promise<void> {
  const res = await authorizedFetch('/api/v1/recommendations/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
}

export async function fetchStructurePathRules(
  courseCode: string,
  structureItemId: string,
): Promise<StructurePathRule[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/items/${encodeURIComponent(structureItemId)}/path-rules`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchStructurePathRules', structurePathRulesResponseSchema, raw)
}

export async function createStructurePathRule(
  courseCode: string,
  structureItemId: string,
  body: {
    ruleType: string
    conceptIds: string[]
    threshold: number
    targetItemId?: string | null
    priority?: number
  },
): Promise<StructurePathRule> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/items/${encodeURIComponent(structureItemId)}/path-rules`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ruleType: body.ruleType,
        conceptIds: body.conceptIds,
        threshold: body.threshold,
        targetItemId: body.targetItemId ?? null,
        priority: body.priority ?? 0,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('createStructurePathRule', structurePathRuleSchema, raw)
}

export async function deleteStructurePathRule(
  courseCode: string,
  structureItemId: string,
  ruleId: string,
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/items/${encodeURIComponent(structureItemId)}/path-rules/${encodeURIComponent(ruleId)}`,
    { method: 'DELETE' },
  )
  if (res.ok || res.status === 204) return
  const raw = await parseJson(res)
  throw new Error(readApiErrorMessage(raw))
}

export async function fetchCourseConceptsForPath(courseCode: string): Promise<PathConceptOption[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/concepts-for-path`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchCourseConceptsForPath', pathConceptsResponseSchema, raw)
}

export async function fetchAdaptivePathPreview(
  courseCode: string,
  mastery: Record<string, number>,
): Promise<{ path: string[]; fallback: boolean }> {
  const qs = new URLSearchParams({
    mastery: JSON.stringify(mastery),
  })
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/adaptive-path?${qs.toString()}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const parsed = parseApiResponse('fetchAdaptivePathPreview', adaptivePathPreviewResponseSchema, raw)
  return { path: parsed.path, fallback: parsed.fallback ?? false }
}

export async function fetchEnrollmentNext(
  enrollmentId: string,
  params?: { fromItemId?: string },
): Promise<EnrollmentNextPayload> {
  const qs = new URLSearchParams()
  if (params?.fromItemId) qs.set('fromItemId', params.fromItemId)
  const q = qs.toString()
  const res = await authorizedFetch(
    `/api/v1/enrollments/${encodeURIComponent(enrollmentId)}/next${q ? `?${q}` : ''}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchEnrollmentNext', enrollmentNextResponseSchema, raw)
}

export async function fetchCourseStandardsCoverage(
  courseCode: string,
  params: { framework: string; grade?: string },
): Promise<CourseStandardsCoveragePayload> {
  const qs = new URLSearchParams({ framework: params.framework })
  if (params.grade) qs.set('grade', params.grade)
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/standards-coverage?${qs.toString()}`,
  )
  const raw = await parseJson(res)
  // M6 — the coverage endpoint is absent when the feature is unavailable; avoid a raw 404.
  if (res.status === 404) {
    throw new Error('The standards coverage report isn\'t available on this server.')
  }
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchCourseStandardsCoverage', courseStandardsCoverageResponseSchema, raw)
}

async function parseJson(res: Response): Promise<unknown> {
  return res.json().catch(() => ({}))
}

export type CourseFileUploadResponse = {
  id: string
  /** Path-only URL (`/api/v1/courses/.../course-files/.../content`). */
  contentPath: string
  mimeType: string
  byteSize: number
}

/** Multipart upload of an image into the course file store (`POST .../course-files`). */
export async function uploadCourseFile(courseCode: string, file: File): Promise<CourseFileUploadResponse> {
  const body = new FormData()
  body.append('file', file)
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/course-files`,
    { method: 'POST', body },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('uploadCourseFile', courseFileUploadResponseSchema, raw)
}

export async function createCourse(body: {
  title: string
  description: string
  courseType?: 'traditional' | 'competency_based'
  termId?: string | null
  /** Preferred multi-select payload. */
  gradeLevels?: string[] | null
  /** Legacy single-value; ignored by API when gradeLevels is non-empty. */
  gradeLevel?: string | null
}): Promise<CoursePublic> {
  const res = await authorizedFetch('/api/v1/courses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: body.title,
      description: body.description,
      ...(body.courseType !== undefined ? { courseType: body.courseType } : {}),
      ...(body.termId !== undefined ? { termId: body.termId } : {}),
      ...(body.gradeLevels !== undefined
        ? { gradeLevels: body.gradeLevels ?? [] }
        : body.gradeLevel !== undefined
          ? { gradeLevel: body.gradeLevel }
          : {}),
    }),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('createCourse', courseSchema, raw)
}

/** Mirrors server `coursecopy.Include`; all default true when omitted. */
export type CourseCopyInclude = {
  modules: boolean
  assignments: boolean
  quizzes: boolean
  enrollments: boolean
  grades: boolean
  settings: boolean
  files: boolean
}

export const COURSE_COPY_INCLUDE_ALL: CourseCopyInclude = {
  modules: true,
  assignments: true,
  quizzes: true,
  enrollments: true,
  grades: true,
  settings: true,
  files: true,
}

/** POST /api/v1/courses/import/from-course — create a new course by copying from an existing one. */
export async function postCourseImportFromCourse(body: {
  sourceCourseCode: string
  title: string
  description?: string
  include?: CourseCopyInclude
}): Promise<CoursePublic> {
  const res = await authorizedFetch('/api/v1/courses/import/from-course', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sourceCourseCode: body.sourceCourseCode.trim(),
      title: body.title.trim(),
      ...(body.description !== undefined ? { description: body.description } : {}),
      include: body.include ?? COURSE_COPY_INCLUDE_ALL,
    }),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('postCourseImportFromCourse', courseSchema, raw)
}

/** `PUT /api/v1/courses/:courseCode` — general course fields (matches course settings save). */
export async function putCourse(
  courseCode: string,
  body: {
    title: string
    description: string
    published: boolean
    startsAt: string | null
    endsAt: string | null
    visibleFrom: string | null
    hiddenAt: string | null
    scheduleMode: 'fixed' | 'relative'
    relativeEndAfter: string | null
    relativeHiddenAfter: string | null
    termId?: string | null
    /** Preferred multi-select payload (including empty array to clear). */
    gradeLevels?: string[] | null
    /** Legacy single-value; ignored when gradeLevels is sent. */
    gradeLevel?: string | null
  },
): Promise<CoursePublic> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: body.title,
      description: body.description,
      published: body.published,
      startsAt: body.startsAt,
      endsAt: body.endsAt,
      visibleFrom: body.visibleFrom,
      hiddenAt: body.hiddenAt,
      scheduleMode: body.scheduleMode,
      relativeEndAfter: body.relativeEndAfter,
      relativeHiddenAfter: body.relativeHiddenAfter,
      ...(body.termId !== undefined ? { termId: body.termId } : {}),
      ...(body.gradeLevels !== undefined
        ? { gradeLevels: body.gradeLevels ?? [] }
        : body.gradeLevel !== undefined
          ? { gradeLevel: body.gradeLevel }
          : {}),
    }),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('putCourse', courseSchema, raw)
}

/**
 * `course:<courseId>:item:create` — `courseId` is the course code (e.g. `C-ABC123`), matching
 * `course_grants::course_item_create_permission` on the server.
 */
export function courseItemCreatePermission(courseId: string): string {
  return `course:${courseId}:item:create`
}

/** AC.5 — TA review-only: approve/reject variants without unit/settings config. */
export function courseAdaptiveContentReviewPermission(courseCode: string): string {
  return `course:${courseCode}:adaptive_content:review`
}

/**
 * `course:<courseCode>:items:create` — quiz question bank and related editor actions (More menu,
 * Edit questions), merged via `user_course_grants` like `courseItemCreatePermission`.
 */
export function courseItemsCreatePermission(courseCode: string): string {
  return `course:${courseCode}:items:create`
}

/** `course:<courseCode>:gradebook:view` — course gradebook access for that course. */
export function courseGradebookViewPermission(courseCode: string): string {
  return `course:${courseCode}:gradebook:view`
}

/** `course:<courseCode>:enrollments:read` — view course roster (names and roles). */
export function courseEnrollmentsReadPermission(courseCode: string): string {
  return `course:${courseCode}:enrollments:read`
}

/** `course:<courseCode>:enrollments:update` — change roster rows for that course (e.g. remove a role). */
export function courseEnrollmentsUpdatePermission(courseCode: string): string {
  return `course:${courseCode}:enrollments:update`
}

export async function sendEnrollmentMessage(
  courseCode: string,
  enrollmentId: string,
  body: { subject: string; body: string },
): Promise<string> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/enrollments/${encodeURIComponent(enrollmentId)}/message`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const data = raw as { id?: string }
  return data.id ?? ''
}

export type EnrollmentGroupMembership = {
  groupSetId: string
  groupId: string
}

export type EnrollmentGroupTree = {
  id: string
  name: string
  sortOrder: number
  enrollmentIds: string[]
}

export type EnrollmentGroupSetTree = {
  id: string
  name: string
  sortOrder: number
  groups: EnrollmentGroupTree[]
}

export type EnrollmentGroupsTreeResponse = {
  groupSets: EnrollmentGroupSetTree[]
}

export async function postEnrollmentGroupsEnable(courseCode: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/enrollment-groups/enable`,
    { method: 'POST' },
  )
  if (!res.ok) {
    const raw: unknown = await res.json().catch(() => ({}))
    throw new Error(readApiErrorMessage(raw))
  }
}

export async function fetchEnrollmentGroupsTree(
  courseCode: string,
): Promise<EnrollmentGroupsTreeResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/enrollment-groups`,
  )
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchEnrollmentGroupsTree', enrollmentGroupsTreeResponseSchema, raw)
}

export async function postEnrollmentGroupSet(courseCode: string, name: string): Promise<string> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/enrollment-groups/sets`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    },
  )
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const parsed = parseApiResponse('postEnrollmentGroupSet', idResponseSchema, raw)
  return parsed.id
}

export async function postEnrollmentGroupInSet(
  courseCode: string,
  setId: string,
  name: string,
): Promise<string> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/enrollment-groups/sets/${encodeURIComponent(setId)}/groups`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    },
  )
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const parsed = parseApiResponse('postEnrollmentGroupInSet', idResponseSchema, raw)
  return parsed.id
}

export async function patchEnrollmentGroupSetName(
  courseCode: string,
  setId: string,
  name: string,
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/enrollment-groups/sets/${encodeURIComponent(setId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    },
  )
  if (!res.ok) {
    const raw: unknown = await res.json().catch(() => ({}))
    throw new Error(readApiErrorMessage(raw))
  }
}

export async function patchEnrollmentGroupName(
  courseCode: string,
  groupId: string,
  name: string,
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/enrollment-groups/groups/${encodeURIComponent(groupId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    },
  )
  if (!res.ok) {
    const raw: unknown = await res.json().catch(() => ({}))
    throw new Error(readApiErrorMessage(raw))
  }
}

export async function deleteEnrollmentGroupSet(courseCode: string, setId: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/enrollment-groups/sets/${encodeURIComponent(setId)}`,
    { method: 'DELETE' },
  )
  if (!res.ok) {
    const raw: unknown = await res.json().catch(() => ({}))
    throw new Error(readApiErrorMessage(raw))
  }
}

export async function deleteEnrollmentGroup(courseCode: string, groupId: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/enrollment-groups/groups/${encodeURIComponent(groupId)}`,
    { method: 'DELETE' },
  )
  if (!res.ok) {
    const raw: unknown = await res.json().catch(() => ({}))
    throw new Error(readApiErrorMessage(raw))
  }
}

export async function putEnrollmentGroupMembership(
  courseCode: string,
  body: { enrollmentId: string; groupSetId: string; groupId: string | null },
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/enrollment-groups/memberships`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  if (!res.ok) {
    const raw: unknown = await res.json().catch(() => ({}))
    throw new Error(readApiErrorMessage(raw))
  }
}

/**
 * Same idea as the server course GET `student_only` flag: the viewer is enrolled as `student`
 * and has no teacher/instructor/ta enrollment in this course. Dual teacher+student rows are
 * **not** learner-only. Role strings are compared case-insensitively. Empty/missing roles are
 * treated as learner-only so roster UI stays hidden until we know otherwise.
 */
/** True when the role is a learner seat (real student or Test Student preview seat). */
export function isStudentEquivalentEnrollmentRole(role: string): boolean {
  const x = role.trim().toLowerCase()
  return x === 'student' || x === 'test_student'
}

const COURSE_STAFF_ENROLLMENT_ROLES = new Set([
  'owner',
  'teacher',
  'instructor',
  'ta',
  'designer',
  'observer',
  'auditor',
  'librarian',
])

function hasCourseStaffEnrollmentRole(roles: readonly string[]): boolean {
  return roles.some((r) => COURSE_STAFF_ENROLLMENT_ROLES.has(r.trim().toLowerCase()))
}

function hasStudentEquivalentEnrollmentRole(roles: readonly string[]): boolean {
  return roles.some((r) => isStudentEquivalentEnrollmentRole(r))
}

export function viewerIsLearnerOnlyCourseEnrollment(
  viewerEnrollmentRoles: readonly string[] | null | undefined,
): boolean {
  if (!viewerEnrollmentRoles?.length) return true
  const roles = viewerEnrollmentRoles.map((r) => r.trim().toLowerCase())
  const hasStudent = hasStudentEquivalentEnrollmentRole(roles)
  const hasStaff = hasCourseStaffEnrollmentRole(roles)
  return hasStudent && !hasStaff
}

/**
 * Matches extended course staff for this course (plan 5.9): primary instructor roles plus
 * `ta`, `designer`, `observer`, `auditor`, and `librarian`. Use for roster/Enrollments UI — do not
 * rely on permission strings alone (wildcards can match students).
 */
export function viewerIsCourseStaffEnrollment(
  viewerEnrollmentRoles: readonly string[] | null | undefined,
): boolean {
  if (!viewerEnrollmentRoles?.length) return false
  return hasCourseStaffEnrollmentRole(viewerEnrollmentRoles)
}

/** Hide course roster / Enrollments navigation for learners and when staff preview as a student. */
export function viewerShouldHideCourseEnrollmentsNav(
  viewerEnrollmentRoles: readonly string[] | null | undefined,
  courseViewPreview: 'teacher' | 'student',
): boolean {
  if (courseViewPreview === 'student') return true
  return viewerIsLearnerOnlyCourseEnrollment(viewerEnrollmentRoles)
}

/**
 * Staff course-home controls: Course settings, the Teaching card, Gradebook, and People.
 * Hidden for learner-only enrollments and while View as Student is on, including when the
 * signed-in user still has a staff enrollment (Test Student preview).
 */
export function viewerShouldShowStaffCourseHome(
  viewerEnrollmentRoles: readonly string[] | null | undefined,
  courseViewPreview: 'teacher' | 'student',
): boolean {
  if (courseViewPreview === 'student') return false
  return viewerIsCourseStaffEnrollment(viewerEnrollmentRoles)
}

/**
 * Show “My grades” whenever “View as: Student” is active (staff preview), or when the viewer
 * has a student-equivalent enrollment (including Test Student dual seat).
 * While enrollment roles are still loading (`null`), returns false so the nav does not flash on.
 */
export function viewerShouldShowMyGradesNav(
  viewerEnrollmentRoles: readonly string[] | null | undefined,
  courseViewPreview: 'teacher' | 'student',
): boolean {
  if (courseViewPreview === 'student') return true
  if (viewerEnrollmentRoles == null) return false
  if (!viewerEnrollmentRoles.length) return false
  return hasStudentEquivalentEnrollmentRole(viewerEnrollmentRoles)
}

export type EnsureTestStudentEnrollmentResult = {
  created: boolean
  enrollmentId: string
  role: string
}

/**
 * Ensures the signed-in staff member has a Test Student enrollment for preview-as-learner.
 * Idempotent. POST /api/v1/courses/{code}/enrollments/test-student
 */
export async function ensureCourseTestStudentEnrollment(
  courseCode: string,
): Promise<EnsureTestStudentEnrollmentResult> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/enrollments/test-student`,
    { method: 'POST' },
  )
  if (!res.ok) {
    const raw: unknown = await res.json().catch(() => ({}))
    throw new Error(readApiErrorMessage(raw) || `Failed to create Test Student enrollment (${res.status})`)
  }
  return (await res.json()) as EnsureTestStudentEnrollmentResult
}

export type CourseStructureItem = {
  id: string
  sortOrder: number
  kind:
    | 'module'
    | 'heading'
    | 'content_page'
    | 'assignment'
    | 'quiz'
    | 'external_link'
    | 'survey'
    | 'lti_link'
    | 'h5p'
    | 'scorm'
    | 'vibe_activity'
    | 'library_resource'
    | 'textbook_resource'
    | 'attendance'
  title: string
  /** Set when this row is nested under a module. */
  parentId: string | null
  /** Module: when false, students do not see this module or its children. Child row: when false, students do not see that item (staff still do). */
  published: boolean
  /** Module rows: optional UTC instant — students only see the module on or after this time. */
  visibleFrom: string | null
  /** Child items: when true, omitted from `fetchCourseStructure`; staff uses `fetchCourseArchivedStructure`. */
  archived?: boolean
  /** Content pages: optional due time for calendar / assignments. */
  dueAt: string | null
  /** Which assignment group this gradable item counts toward (course grading settings). */
  assignmentGroupId: string | null
  /** Plan 5.6 — item copied from a district blueprint; edits blocked for instructors. */
  blueprintLocked?: boolean
  blueprintOriginId?: string | null
  /** Quiz items only: true when the quiz is in adaptive mode. */
  isAdaptive?: boolean
  /** Non-adaptive quizzes only: sum of per-question points from the course structure API. */
  pointsPossible?: number
  /** Quizzes and assignments: instructor-set gradebook points when set. */
  pointsWorth?: number | null
  /** External link module items: destination URL when set. */
  externalUrl?: string | null
  /** Plan 11.6 — stored Flesch-Kincaid grade level (instructor view). */
  readingLevelFkgl?: number | null
  readingLevelAboveThreshold?: boolean
  createdAt: string
  updatedAt: string
}

export async function fetchCourseStructure(courseCode: string): Promise<CourseStructureItem[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = parseApiResponse('fetchCourseStructure', courseStructureItemsResponseSchema, raw)
  return body.items
}

/** GET `/gradebook/grid` — enrolled students and gradable module items (assignments and quizzes). */
export type CourseGradebookGridIncompleteRecord = {
  extensionDeadline: string
  status: string
  outstandingItemIds?: string[]
}

export type CourseGradebookGridStudent = {
  userId: string
  displayName: string
  enrollmentId?: string
  state?: string
  incompleteRecord?: CourseGradebookGridIncompleteRecord | null
}

/** Assignment rubric: criteria with point-band levels (matches server `RubricDefinition`). */
export type RubricLevel = {
  label: string
  points: number
  /** Optional notes for this rating band on this criterion (stored in `rubric_json`). */
  description?: string | null
}

export type RubricCriterion = {
  id: string
  title: string
  description?: string | null
  levels: RubricLevel[]
}

export type RubricDefinition = {
  /** Optional heading above the criteria grid (e.g. section title). */
  title?: string | null
  criteria: RubricCriterion[]
}

export type CourseGradebookGridColumn = {
  id: string
  kind: string
  title: string
  maxPoints: number | null
  assignmentGroupId?: string | null
  rubric?: RubricDefinition | null
  assignmentGradingType?: string | null
  effectiveDisplayType?: string
  /** Plan 3.8 */
  postingPolicy?: string | null
  releaseAt?: string | null
  dueAt?: string | null
  neverDrop?: boolean
  replaceWithFinal?: boolean
}

export type GradingSchemeSummary = {
  type: string
  scaleJson: unknown
}

export type CourseGradebookGridResponse = {
  students: CourseGradebookGridStudent[]
  columns: CourseGradebookGridColumn[]
  /** Saved scores keyed by student user id, then module item id. */
  grades?: Record<string, Record<string, string>>
  /** Display strings per cell (letter, pass/fail, …). */
  displayGrades?: Record<string, Record<string, string>>
  /** Rubric criterion scores: student → item → criterion id → points. */
  rubricScores?: Record<string, Record<string, Record<string, string>>>
  /** Plan 3.8 — unposted manual assignment cells. */
  gradeHeld?: Record<string, Record<string, boolean>>
  droppedGrades?: Record<string, Record<string, boolean>>
  gradingScheme?: GradingSchemeSummary | null
  /** Plan 3.11 — server flag for CSV tools. */
  gradebookCsvEnabled?: boolean
  /** Plan 5.5 — present when cross-list combined view is active. */
  crossListGroupId?: string
  crossListMerged?: boolean
  /** Plan 3.12 */
  excusedGrades?: Record<string, Record<string, boolean>>
  /** Plan 3.17 — active grade curves by column item id. */
  activeCurves?: Record<string, { curveId: string; method: string; appliedAt: string }>
}

export async function fetchCourseGradebookGrid(
  courseCode: string,
  opts?: { sectionId?: string | null; crossList?: boolean },
): Promise<CourseGradebookGridResponse> {
  const qs = new URLSearchParams()
  if (opts?.sectionId) qs.set('section_id', opts.sectionId)
  if (opts?.crossList) qs.set('cross_list', 'true')
  const q = qs.toString()
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/gradebook/grid${q ? `?${q}` : ''}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchCourseGradebookGrid', courseGradebookGridResponseSchema, raw)
}

/** Plan 3.11 — download gradebook as CSV (UTF-8, BOM, metadata row for round-trips). */
export async function downloadCourseGradebookCsv(courseCode: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/gradebook.csv`,
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${courseCode}-gradebook.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export type GradebookImportValidateResponse = {
  token: string | null
  confirmable: boolean
  stats: { unchanged: number; updated: number; added: number; errors: number; warnings: number }
  rows: {
    rowIndex: number
    studentId?: string | null
    studentName?: string | null
    error?: string | null
    cells: {
      itemId: string
      previousScore?: string | null
      newScore: string
      state: string
      outOfRange: boolean
    }[]
  }[]
  requireBlindManualHoldAck: boolean
}

export async function postGradebookImportValidate(
  courseCode: string,
  csvText: string,
): Promise<GradebookImportValidateResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/gradebook/import/validate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'text/csv; charset=utf-8' },
      body: csvText,
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('postGradebookImportValidate', gradebookImportValidateResponseSchema, raw)
}

export async function postGradebookImportConfirm(
  courseCode: string,
  body: { token: string; acknowledgeBlindManualHold?: boolean },
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/gradebook/import/confirm`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
}

export async function deleteGradebookImportSession(courseCode: string, token: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/gradebook/import/${encodeURIComponent(token)}`,
    { method: 'DELETE' },
  )
  if (res.status === 204) return
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
}

/** GET `/my-grades` — current user’s grades (enrolled as student only). */
export type CourseMyGradesResponse = {
  columns: CourseGradebookGridColumn[]
  grades: Record<string, string>
  displayGrades: Record<string, string>
  assignmentGroups: AssignmentGroup[]
  gradingScheme?: GradingSchemeSummary | null
  /** Plan 3.8 — has grade but not released. */
  heldGradeItemIds?: string[]
  /** Plan 3.9 */
  droppedGrades?: Record<string, boolean>
  /** Plan 3.12 */
  gradeStatuses?: Record<string, 'excused' | 'graded' | string>
}

export async function fetchCourseMyGrades(courseCode: string): Promise<CourseMyGradesResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/my-grades`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = parseApiResponse('fetchCourseMyGrades', courseMyGradesRawSchema, raw)
  const parsed = parseCourseGradingSettings({ assignmentGroups: body.assignmentGroups })
  return {
    columns: body.columns ?? [],
    grades: body.grades ?? {},
    displayGrades: body.displayGrades ?? {},
    assignmentGroups: parsed.assignmentGroups,
    gradingScheme: body.gradingScheme ?? null,
    heldGradeItemIds: body.heldGradeItemIds ?? [],
    droppedGrades: body.droppedGrades ?? {},
    gradeStatuses: body.gradeStatuses,
  }
}

/** Grade change audit entry (3.10). */
export type GradeHistoryEvent = {
  id: string
  action: string
  previousScore?: number | null
  newScore?: number | null
  previousStatus?: string | null
  newStatus?: string | null
  reason?: string | null
  changedAt: string
  changedBy?: string | null
}

export type GradeHistoryResponse = { events: GradeHistoryEvent[] }

/** GET grade history for one cell (instructor) or self as student. */
export async function fetchGradeCellHistory(
  courseCode: string,
  itemId: string,
  studentId: string,
): Promise<GradeHistoryResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/grades/${encodeURIComponent(studentId)}/history`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('gradeCellHistory', gradeHistoryResponseSchema, raw)
}

/** Self-service: current student’s history for one gradebook item. */
export async function fetchMyGradeItemHistory(
  courseCode: string,
  itemId: string,
): Promise<GradeHistoryResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/my-grades/${encodeURIComponent(itemId)}/history`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('myGradeItemHistory', gradeHistoryResponseSchema, raw)
}

/** All audit events in the course for one student (instructor, gradebook view). */
export async function fetchStudentGradeHistoryInCourse(
  courseCode: string,
  studentId: string,
): Promise<GradeHistoryResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/students/${encodeURIComponent(studentId)}/grade-history`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('studentGradeHistory', gradeHistoryResponseSchema, raw)
}

/** PUT `/gradebook/grades` — bulk upsert/clear cells (`course:<code>:item:create`). */
export async function putCourseGradebookGrades(
  courseCode: string,
  body: {
    grades: Record<string, Record<string, string>>
    rubricScores?: Record<string, Record<string, Record<string, number>>>
    changeReason?: string
  },
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/gradebook/grades`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grades: body.grades,
        ...(body.rubricScores && Object.keys(body.rubricScores).length > 0
          ? { rubricScores: body.rubricScores }
          : {}),
        ...(body.changeReason != null && String(body.changeReason).trim() !== ''
          ? { changeReason: String(body.changeReason).trim() }
          : {}),
      }),
    },
  )
  if (res.ok) return
  const raw = await parseJson(res)
  throw new Error(readApiErrorMessage(raw))
}

/** PATCH one cell’s excused flag (3.12). */
export async function patchCourseGradebookCellExcused(
  courseCode: string,
  itemId: string,
  body: { studentId: string; excused: boolean; reason?: string },
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/gradebook/cells/${encodeURIComponent(itemId)}/excused`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: body.studentId,
        excused: body.excused,
        ...(body.reason != null && String(body.reason).trim() !== ''
          ? { reason: String(body.reason).trim() }
          : {}),
      }),
    },
  )
  if (res.ok) return
  const raw = await parseJson(res)
  throw new Error(readApiErrorMessage(raw))
}

/** Plan 3.8 — post all held grades for an assignment. */
export async function postCourseAssignmentGrades(courseCode: string, itemId: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/post-grades`,
    { method: 'POST' },
  )
  if (res.ok) return
  const raw = await parseJson(res)
  throw new Error(readApiErrorMessage(raw))
}

export async function postCourseAssignmentGradesForStudents(
  courseCode: string,
  itemId: string,
  studentUserIds: string[],
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/post-grades/select`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentUserIds }),
    },
  )
  if (res.ok) return
  const raw = await parseJson(res)
  throw new Error(readApiErrorMessage(raw))
}

export async function retractCourseAssignmentGrades(
  courseCode: string,
  itemId: string,
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/post-grades`,
    { method: 'DELETE' },
  )
  if (res.ok) return
  const raw = await parseJson(res)
  throw new Error(readApiErrorMessage(raw))
}

export type GradeCurveMethod =
  | 'flat_bonus'
  | 'linear_scale'
  | 'sqrt_curve'
  | 'set_minimum'
  | 'custom_mapping'

export type GradeCurveParams = {
  bonus?: number
  targetMean?: number
  targetMax?: number
  minimum?: number
  mapping?: Record<string, number>
}

export type GradeCurvePreviewResult = {
  studentId: string
  rawScore: number
  adjustedScore: number
  delta: number
  changed: boolean
}

export type GradeCurvePreviewResponse = {
  preview: {
    eligibleCount: number
    meanBefore?: number | null
    meanAfter?: number | null
    medianBefore?: number | null
    medianAfter?: number | null
    histogramBefore: { label: string; min: number; max: number; count: number }[]
    histogramAfter: { label: string; min: number; max: number; count: number }[]
    results: GradeCurvePreviewResult[]
  }
  activeCurveId?: string | null
  maxPoints: number
}

function gradeCurveItemPath(courseCode: string, itemId: string, kind: 'assignment' | 'quiz'): string {
  const segment = kind === 'quiz' ? 'quizzes' : 'assignments'
  return `/api/v1/courses/${encodeURIComponent(courseCode)}/${segment}/${encodeURIComponent(itemId)}`
}

export async function postAssignmentCurvePreview(
  courseCode: string,
  itemId: string,
  body: { method: GradeCurveMethod; params: GradeCurveParams; allowAboveMax: boolean },
  kind: 'assignment' | 'quiz' = 'assignment',
): Promise<GradeCurvePreviewResponse> {
  const res = await authorizedFetch(`${gradeCurveItemPath(courseCode, itemId, kind)}/curve/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      method: body.method,
      params: body.params,
      allowAboveMax: body.allowAboveMax,
    }),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as GradeCurvePreviewResponse
}

export async function postAssignmentCurve(
  courseCode: string,
  itemId: string,
  body: { method: GradeCurveMethod; params: GradeCurveParams; allowAboveMax: boolean },
  kind: 'assignment' | 'quiz' = 'assignment',
): Promise<{ curveId: string }> {
  const res = await authorizedFetch(`${gradeCurveItemPath(courseCode, itemId, kind)}/curve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      method: body.method,
      params: body.params,
      allowAboveMax: body.allowAboveMax,
    }),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { curveId: string }
}

export async function deleteGradeCurve(curveId: string): Promise<void> {
  const res = await authorizedFetch(`/api/v1/curves/${encodeURIComponent(curveId)}`, {
    method: 'DELETE',
  })
  if (res.ok) return
  const raw = await parseJson(res)
  throw new Error(readApiErrorMessage(raw))
}

/** Staff only: archived module items and their parent modules (for Settings → Archived). */
export async function fetchCourseArchivedStructure(
  courseCode: string,
): Promise<CourseStructureItem[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/archived`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = parseApiResponse('fetchCourseArchivedStructure', courseStructureItemsResponseSchema, raw)
  return body.items
}

export async function reorderCourseStructure(
  courseCode: string,
  body: { moduleOrder: string[]; childOrderByModule: Record<string, string[]> },
): Promise<CourseStructureItem[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/reorder`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const data = parseApiResponse('reorderCourseStructure', courseStructureItemsResponseSchema, raw)
  return data.items
}

export async function patchCourseStructureItem(
  courseCode: string,
  itemId: string,
  body: { title?: string; published?: boolean; archived?: boolean },
): Promise<CourseStructureItem> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/items/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

/** Reschedule due date only; server requires `course:<code>:items:create`. */
export async function patchCourseStructureItemDueAt(
  courseCode: string,
  itemId: string,
  body: { dueAt: string },
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/items/${encodeURIComponent(itemId)}/due-at`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dueAt: body.dueAt }),
    },
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
}

export type BulkDueAtUpdate = { itemId: string; dueAt: string }

export type BulkDueAtResult = { updated: number; failed: number }

/** Bulk apply due dates; server requires `course:<code>:item:create`. */
export async function bulkPatchCourseStructureItemDueAt(
  courseCode: string,
  body: { updates: BulkDueAtUpdate[] },
): Promise<BulkDueAtResult> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/dates/bulk`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = (raw ?? {}) as Record<string, unknown>
  return {
    updated: typeof o.updated === 'number' ? o.updated : 0,
    failed: typeof o.failed === 'number' ? o.failed : 0,
  }
}

export type AdjustDatesAiProposal = {
  itemId: string
  dueAt: string
}

export type AdjustDatesAiResponse = {
  reply: string
  proposals: AdjustDatesAiProposal[]
}

/** AI-proposed bulk due date adjustments (preview only; apply via bulk endpoint). */
export async function postAdjustDatesWithAi(
  courseCode: string,
  body: { instruction?: string } = {},
): Promise<AdjustDatesAiResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/dates/ai-adjust`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ instruction: body.instruction ?? '' }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = (raw ?? {}) as Record<string, unknown>
  const list = Array.isArray(o.proposals) ? o.proposals : []
  const proposals: AdjustDatesAiProposal[] = []
  for (const row of list) {
    if (!row || typeof row !== 'object') continue
    const r = row as Record<string, unknown>
    const itemId = typeof r.itemId === 'string' ? r.itemId : ''
    const dueAt = typeof r.dueAt === 'string' ? r.dueAt : ''
    if (!itemId || !dueAt) continue
    proposals.push({ itemId, dueAt })
  }
  return {
    reply: typeof o.reply === 'string' ? o.reply : '',
    proposals,
  }
}

export async function unarchiveCourseStructureItem(
  courseCode: string,
  itemId: string,
): Promise<CourseStructureItem> {
  return patchCourseStructureItem(courseCode, itemId, { archived: false })
}

export async function archiveCourseStructureItem(courseCode: string, itemId: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/items/${encodeURIComponent(itemId)}`,
    { method: 'DELETE' },
  )
  if (res.ok) return
  const raw = await parseJson(res)
  throw new Error(readApiErrorMessage(raw))
}

export async function patchCourseModule(
  courseCode: string,
  moduleId: string,
  body: { title: string; published: boolean; visibleFrom: string | null },
): Promise<CourseStructureItem> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: body.title,
        published: body.published,
        visibleFrom: body.visibleFrom,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

/** A module child item that has student grades; surfaced before deleting so the UI can warn. */
export type ModuleGradedChild = {
  id: string
  title: string
  kind: string
}

export type CourseModuleDeletePreview = {
  gradedItems: ModuleGradedChild[]
}

/** Tells callers whether the server fully deleted the module or had to archive it to preserve grades. */
export type CourseModuleDeleteResult =
  | { action: 'deleted' }
  | { action: 'archived'; archivedItems: ModuleGradedChild[] }

function readGradedItems(raw: unknown): ModuleGradedChild[] {
  if (!raw || typeof raw !== 'object') return []
  const arr = (raw as { gradedItems?: unknown }).gradedItems
  if (!Array.isArray(arr)) return []
  const out: ModuleGradedChild[] = []
  for (const entry of arr) {
    if (!entry || typeof entry !== 'object') continue
    const obj = entry as Record<string, unknown>
    if (typeof obj.id !== 'string' || typeof obj.title !== 'string' || typeof obj.kind !== 'string') continue
    out.push({ id: obj.id, title: obj.title, kind: obj.kind })
  }
  return out
}

function readArchivedItems(raw: unknown): ModuleGradedChild[] {
  if (!raw || typeof raw !== 'object') return []
  const arr = (raw as { archivedItems?: unknown }).archivedItems
  if (!Array.isArray(arr)) return []
  const out: ModuleGradedChild[] = []
  for (const entry of arr) {
    if (!entry || typeof entry !== 'object') continue
    const obj = entry as Record<string, unknown>
    if (typeof obj.id !== 'string' || typeof obj.title !== 'string' || typeof obj.kind !== 'string') continue
    out.push({ id: obj.id, title: obj.title, kind: obj.kind })
  }
  return out
}

export async function fetchCourseModuleDeletePreview(
  courseCode: string,
  moduleId: string,
): Promise<CourseModuleDeletePreview> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/delete-preview`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return { gradedItems: readGradedItems(raw) }
}

export async function deleteCourseModule(
  courseCode: string,
  moduleId: string,
): Promise<CourseModuleDeleteResult> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}`,
    { method: 'DELETE' },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const action = (raw as { action?: unknown }).action
  if (action === 'archived') {
    return { action: 'archived', archivedItems: readArchivedItems(raw) }
  }
  return { action: 'deleted' }
}

export async function createCourseModule(
  courseCode: string,
  body: { title: string },
): Promise<CourseStructureItem> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

export async function createModuleHeading(
  courseCode: string,
  moduleId: string,
  body: { title: string },
): Promise<CourseStructureItem> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/headings`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

export type ModuleContentPagePayload = {
  itemId: string
  title: string
  markdown: string
  dueAt: string | null
  /** Present for assignments; always null for content pages. */
  pointsWorth: number | null
  /** Present for assignments; null when unset. */
  assignmentGroupId: string | null
  updatedAt: string
  /** Assignment: visibility start (ISO). */
  availableFrom: string | null
  /** Assignment: visibility end (ISO). */
  availableUntil: string | null
  requiresAssignmentAccessCode: boolean
  /** Instructors only when set. */
  assignmentAccessCode: string | null
  submissionAllowText: boolean
  submissionAllowFileUpload: boolean
  submissionAllowUrl: boolean
  lateSubmissionPolicy: LateSubmissionPolicy
  latePenaltyPercent: number | null
  /** Assignment rubric when configured. */
  rubric: RubricDefinition | null
  /** Plan 3.3 — hide student identifiers from graders until revealed. */
  blindGrading: boolean
  identitiesRevealedAt: string | null
  /** Course creator only; true when reveal API is available. */
  viewerCanRevealIdentities: boolean
  /** Plan 3.4 — staff-only detail; learners always see false. */
  moderatedGrading: boolean
  moderationThresholdPct: number | null
  moderatorUserId: string | null
  provisionalGraderUserIds: string[] | null
  /** Plan 3.5 — disabled | plagiarism | ai | both */
  originalityDetection: OriginalityDetectionMode
  /** Plan 3.5 — learner visibility for scores */
  originalityStudentVisibility: OriginalityStudentVisibility
  /** Plan 3.6 — assignment display override (omit = inherit course scheme). */
  gradingType?: string | null
  /** Plan 3.8 */
  postingPolicy?: 'automatic' | 'manual' | null
  releaseAt?: string | null
  /** Plan 3.9 */
  neverDrop?: boolean
  replaceWithFinal?: boolean
  /** Plan 11.6 */
  readingLevelFkgl?: number | null
  readingLevelFre?: number | null
  simplifiedForReadingLevel?: boolean
  originalMarkdown?: string | null
  readingLevelTargetFkgl?: number | null
  profileRationale?: ProfileRationale
  preferredAlternateItemId?: string | null
  modalityAlternates?: Array<{ itemId: string; title: string; modality: string }>
  /** AC.6 — present when the page is an active adaptive content unit base (students). */
  adaptive?: AdaptiveServingMeta | null
}

/** AC.6 — adaptive serving decision on content-page GET. */
export type AdaptiveServingMeta = {
  unitId: string
  isAdapted: boolean
  servedVariantId?: string | null
  axesApplied?: string[]
  canViewOriginal: boolean
  optedOut: boolean
  isHoldout: boolean
  wasFallback?: boolean
  adaptationReason?: string
  preAssessmentItemId?: string | null
  requiresPreAssessment?: boolean
  optoutAllowed?: boolean
}

export type AdaptiveContentOptout = {
  optedOut: boolean
  optoutAllowed: boolean
}

export type AdaptiveContentContest = {
  id: string
  courseId: string
  unitId: string
  servingId?: string | null
  studentUserId: string
  reason?: string | null
  status: string
  resolvedBy?: string | null
  createdAt: string
  resolvedAt?: string | null
}

export type AdaptiveContentOversight = {
  generationPaused: boolean
  killSwitch: boolean
  orgEnabled?: boolean | null
  queueDepth: number
  inflight: number
  openContests: number
  disparityFlags: number
  quarantinedUnits: number
  regressingUnits: number
  gateBlocks7d: number
  costUsd30d: number
  dpiaDocPath?: string
  aiActChecklistPath?: string
}

export type AdaptiveContentUnitToReview = {
  unitId: string
  reason: string
  verdict: string
  meanFidelity?: number | null
  meanLift?: number | null
  workspaceUrl: string
}

export type AdaptiveContentCourseReport = {
  courseId: string
  courseCode: string
  empty: boolean
  coverage: {
    eligibleContentItems: number
    adaptedUnits: number
    coveragePct: number
    studentsProfiled: number
    studentsServedVariant: number
    studentsHoldout: number
  }
  meanLiftVsControl?: number | null
  nUnits: number
  nActiveUnits: number
  nHelping: number
  nRegressing: number
  nInsufficient: number
  nNoEffect: number
  cost: {
    monthlyTokenBudget: number
    tokensUsedPeriod: number
    budgetRemaining?: number | null
    unlimited: boolean
    periodStart: string
  }
  unitsToReview: AdaptiveContentUnitToReview[]
  units: AdaptiveContentEffectiveness[]
  byMode: Array<{ emphasisMode: string; n: number; meanLift?: number | null }>
  dataAsOf?: string | null
  smallCellMinN: number
  minNPerArm: number
}

export type AdaptiveContentAdminReport = {
  coursesUsingAce: number
  studentsImpacted: number
  costUsd30d: number
  budgetHeadroomTokens: number
  aggregateLift?: number | null
  disparityFlags: number
  openContests: number
  regressingUnits: number
  killSwitch: boolean
  generationPaused: boolean
  queueDepth: number
  courses: Array<{
    courseId: string
    courseCode: string
    title: string
    nUnits: number
    nActiveUnits: number
    meanLiftVsControl?: number | null
    nRegressing: number
    nHelping: number
    tokensUsedPeriod: number
    monthlyTokenBudget: number
    coveragePct: number
    studentsServedVariant: number
    disparityFlags: number
    openContests: number
    reportUrl: string
  }>
  dataAsOf?: string | null
  smallCellMinN: number
}

export type AdaptiveContentFairness = {
  cells: Array<{
    id: string
    courseId: string
    dimension: string
    groupLabel: string
    n: number
    meanFidelity?: number | null
    coveragePct?: number | null
    meanLift?: number | null
    disparityFlag: boolean
    computedAt: string
  }>
  smallCellMinN: number
  fairnessMinN: number
}

export type OriginalityDetectionMode = 'disabled' | 'plagiarism' | 'ai' | 'both'
export type OriginalityStudentVisibility = 'show' | 'hide' | 'show_after_grading'

export function parseRubricDefinition(raw: unknown): RubricDefinition | null {
  if (raw == null || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const titleRaw = o.title
  const title =
    typeof titleRaw === 'string' && titleRaw.trim() ? titleRaw.trim() : null
  const critRaw = o.criteria
  if (!Array.isArray(critRaw)) return null
  const criteria: RubricCriterion[] = []
  for (const c of critRaw) {
    if (!c || typeof c !== 'object') continue
    const cr = c as Record<string, unknown>
    const id = typeof cr.id === 'string' ? cr.id : null
    const title = typeof cr.title === 'string' ? cr.title.trim() : ''
    const levelsRaw = cr.levels
    if (!id || !title || !Array.isArray(levelsRaw)) continue
    const levels: RubricLevel[] = []
    for (const lv of levelsRaw) {
      if (!lv || typeof lv !== 'object') continue
      const l = lv as Record<string, unknown>
      const label = typeof l.label === 'string' ? l.label.trim() : ''
      const points = typeof l.points === 'number' && Number.isFinite(l.points) ? l.points : NaN
      if (!label || !Number.isFinite(points)) continue
      const levelDescRaw = l.description
      const levelDesc =
        typeof levelDescRaw === 'string' && levelDescRaw.trim() ? levelDescRaw.trim() : null
      levels.push({ label, points, description: levelDesc })
    }
    if (levels.length === 0) continue
    const description =
      typeof cr.description === 'string' && cr.description.trim() ? cr.description.trim() : null
    criteria.push({ id, title, description, levels })
  }
  return criteria.length > 0 ? { ...(title ? { title } : {}), criteria } : null
}

function normalizeModuleContentPagePayload(raw: unknown): ModuleContentPagePayload {
  const r = raw as Record<string, unknown>
  return {
    itemId: String(r.itemId ?? ''),
    title: String(r.title ?? ''),
    markdown: String(r.markdown ?? ''),
    dueAt: (r.dueAt as string | null | undefined) ?? null,
    pointsWorth: typeof r.pointsWorth === 'number' ? r.pointsWorth : null,
    assignmentGroupId: typeof r.assignmentGroupId === 'string' ? r.assignmentGroupId : null,
    updatedAt: String(r.updatedAt ?? ''),
    availableFrom: typeof r.availableFrom === 'string' ? r.availableFrom : null,
    availableUntil: typeof r.availableUntil === 'string' ? r.availableUntil : null,
    requiresAssignmentAccessCode: Boolean(r.requiresAssignmentAccessCode),
    assignmentAccessCode:
      typeof r.assignmentAccessCode === 'string' ? r.assignmentAccessCode : null,
    submissionAllowText: r.submissionAllowText !== false,
    submissionAllowFileUpload: Boolean(r.submissionAllowFileUpload),
    submissionAllowUrl: Boolean(r.submissionAllowUrl),
    lateSubmissionPolicy: (r.lateSubmissionPolicy as LateSubmissionPolicy) ?? 'allow',
    latePenaltyPercent: typeof r.latePenaltyPercent === 'number' ? r.latePenaltyPercent : null,
    rubric: parseRubricDefinition(r.rubric),
    blindGrading: Boolean(r.blindGrading),
    identitiesRevealedAt:
      typeof r.identitiesRevealedAt === 'string' ? r.identitiesRevealedAt : null,
    viewerCanRevealIdentities: Boolean(r.viewerCanRevealIdentities),
    moderatedGrading: Boolean(r.moderatedGrading),
    moderationThresholdPct:
      typeof r.moderationThresholdPct === 'number' ? r.moderationThresholdPct : null,
    moderatorUserId: typeof r.moderatorUserId === 'string' ? r.moderatorUserId : null,
    provisionalGraderUserIds: Array.isArray(r.provisionalGraderUserIds)
      ? (r.provisionalGraderUserIds as unknown[]).filter((x): x is string => typeof x === 'string')
      : null,
    originalityDetection: normalizeOriginalityDetection(r.originalityDetection),
    originalityStudentVisibility: normalizeOriginalityStudentVisibility(r.originalityStudentVisibility),
    gradingType:
      typeof r.gradingType === 'string' && r.gradingType.trim()
        ? r.gradingType.trim()
        : null,
    postingPolicy:
      r.postingPolicy === 'manual' ? 'manual' : r.postingPolicy === 'automatic' ? 'automatic' : 'automatic',
    releaseAt: typeof r.releaseAt === 'string' ? r.releaseAt : null,
    neverDrop: r.neverDrop === true || r.never_drop === true,
    replaceWithFinal: r.replaceWithFinal === true || r.replace_with_final === true,
    readingLevelFkgl: typeof r.readingLevelFkgl === 'number' ? r.readingLevelFkgl : null,
    readingLevelFre: typeof r.readingLevelFre === 'number' ? r.readingLevelFre : null,
    simplifiedForReadingLevel: Boolean(r.simplifiedForReadingLevel),
    originalMarkdown: typeof r.originalMarkdown === 'string' ? r.originalMarkdown : null,
    readingLevelTargetFkgl:
      typeof r.readingLevelTargetFkgl === 'number' ? r.readingLevelTargetFkgl : null,
    profileRationale: parseProfileRationale(r.profileRationale),
    preferredAlternateItemId:
      typeof r.preferredAlternateItemId === 'string' ? r.preferredAlternateItemId : null,
    modalityAlternates: parseModalityAlternates(r.modalityAlternates),
    adaptive: parseAdaptiveServingMeta(r.adaptive),
  }
}

function parseAdaptiveServingMeta(raw: unknown): AdaptiveServingMeta | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const unitId = typeof o.unitId === 'string' ? o.unitId : ''
  if (!unitId) return null
  return {
    unitId,
    isAdapted: o.isAdapted === true,
    servedVariantId: typeof o.servedVariantId === 'string' ? o.servedVariantId : null,
    axesApplied: Array.isArray(o.axesApplied)
      ? (o.axesApplied as unknown[]).filter((x): x is string => typeof x === 'string')
      : [],
    canViewOriginal: o.canViewOriginal === true,
    optedOut: o.optedOut === true,
    isHoldout: o.isHoldout === true,
    wasFallback: o.wasFallback === true,
    adaptationReason: typeof o.adaptationReason === 'string' ? o.adaptationReason : undefined,
    preAssessmentItemId:
      typeof o.preAssessmentItemId === 'string' ? o.preAssessmentItemId : null,
    requiresPreAssessment: o.requiresPreAssessment === true,
    optoutAllowed: o.optoutAllowed === true,
  }
}

function parseProfileRationale(raw: unknown): ProfileRationale | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const o = raw as Record<string, unknown>
  const text = typeof o.text === 'string' ? o.text : ''
  const facetKey = typeof o.facetKey === 'string' ? o.facetKey : ''
  const insightKey = typeof o.insightKey === 'string' ? o.insightKey : ''
  if (!text || !facetKey) return undefined
  return { text, facetKey, insightKey }
}

function parseModalityAlternates(
  raw: unknown,
): ModuleContentPagePayload['modalityAlternates'] {
  if (!Array.isArray(raw)) return undefined
  const out: NonNullable<ModuleContentPagePayload['modalityAlternates']> = []
  for (const row of raw) {
    if (!row || typeof row !== 'object') continue
    const o = row as Record<string, unknown>
    const itemId = typeof o.itemId === 'string' ? o.itemId : ''
    const title = typeof o.title === 'string' ? o.title : ''
    const modality = typeof o.modality === 'string' ? o.modality : ''
    if (itemId) out.push({ itemId, title, modality })
  }
  return out.length > 0 ? out : undefined
}

function normalizeOriginalityDetection(raw: unknown): OriginalityDetectionMode {
  const s = typeof raw === 'string' ? raw.trim() : ''
  if (s === 'plagiarism' || s === 'ai' || s === 'both') return s
  return 'disabled'
}

function normalizeOriginalityStudentVisibility(raw: unknown): OriginalityStudentVisibility {
  const s = typeof raw === 'string' ? raw.trim() : ''
  if (s === 'show' || s === 'show_after_grading') return s
  return 'hide'
}

export async function createModuleAssignment(
  courseCode: string,
  moduleId: string,
  body: { title: string },
): Promise<CourseStructureItem> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/assignments`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

export async function createModuleContentPage(
  courseCode: string,
  moduleId: string,
  body: { title: string },
): Promise<CourseStructureItem> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/content-pages`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

export async function createModuleQuiz(
  courseCode: string,
  moduleId: string,
  body: { title: string },
): Promise<CourseStructureItem> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/quizzes`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

export async function createModuleExternalLink(
  courseCode: string,
  moduleId: string,
  body: { title: string; url: string },
): Promise<CourseStructureItem> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/external-links`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

export type ModuleH5PPayload = {
  packageId: string
  itemId?: string
  title: string
  contentType: string
  extractStatus: string
  assetsBaseUrl: string
  downloadUrl?: string
}

export async function fetchModuleH5PByItem(
  courseCode: string,
  itemId: string,
): Promise<ModuleH5PPayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/h5p-items/${encodeURIComponent(itemId)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const row = raw as Record<string, unknown>
  return {
    packageId: String(row.packageId ?? ''),
    itemId: row.itemId != null ? String(row.itemId) : undefined,
    title: String(row.title ?? ''),
    contentType: String(row.contentType ?? ''),
    extractStatus: String(row.extractStatus ?? ''),
    assetsBaseUrl: String(row.assetsBaseUrl ?? ''),
    downloadUrl: row.downloadUrl != null ? String(row.downloadUrl) : undefined,
  }
}

export async function createModuleH5P(
  courseCode: string,
  moduleId: string,
  title: string,
  file: File,
): Promise<CourseStructureItem> {
  const form = new FormData()
  form.append('title', title)
  form.append('file', file)
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/h5p`,
    { method: 'POST', body: form },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

export type ModuleScormPayload = {
  packageId: string
  itemId?: string
  title: string
  packageType: string
  extractStatus: string
  assetsBaseUrl: string
  downloadUrl?: string
  scos: Array<{ id: string; identifier: string; title: string; launchHref: string }>
}

export async function fetchModuleScormByItem(
  courseCode: string,
  itemId: string,
): Promise<ModuleScormPayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/scorm-items/${encodeURIComponent(itemId)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const row = raw as Record<string, unknown>
  const scosRaw = Array.isArray(row.scos) ? row.scos : []
  return {
    packageId: String(row.packageId ?? ''),
    itemId: row.itemId != null ? String(row.itemId) : undefined,
    title: String(row.title ?? ''),
    packageType: String(row.packageType ?? ''),
    extractStatus: String(row.extractStatus ?? ''),
    assetsBaseUrl: String(row.assetsBaseUrl ?? ''),
    downloadUrl: row.downloadUrl != null ? String(row.downloadUrl) : undefined,
    scos: scosRaw.map((s) => {
      const sco = s as Record<string, unknown>
      return {
        id: String(sco.id ?? ''),
        identifier: String(sco.identifier ?? ''),
        title: String(sco.title ?? ''),
        launchHref: String(sco.launchHref ?? ''),
      }
    }),
  }
}

export async function createModuleScorm(
  courseCode: string,
  moduleId: string,
  title: string,
  file: File,
): Promise<CourseStructureItem> {
  const form = new FormData()
  form.append('title', title)
  form.append('file', file)
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/scorm`,
    { method: 'POST', body: form },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

export type ModuleVibeActivityPayload = {
  id: string
  title: string
  html: string
  published?: boolean
  archived?: boolean
}

export async function createModuleVibeActivity(
  courseCode: string,
  moduleId: string,
  payload: { title: string; html?: string },
): Promise<CourseStructureItem> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/vibe-activities`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

export async function fetchModuleVibeActivityByItem(
  courseCode: string,
  itemId: string,
): Promise<ModuleVibeActivityPayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/vibe-activities/${encodeURIComponent(itemId)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as ModuleVibeActivityPayload
}

export async function patchModuleVibeActivity(
  courseCode: string,
  itemId: string,
  payload: Partial<{ title: string; published: boolean; html: string }>,
): Promise<CourseStructureItem> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/vibe-activities/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

export type VibeGenerateMessage = { role: 'user' | 'assistant'; content: string }

export async function generateVibeActivityHTML(
  courseCode: string,
  prompt: string,
  history: VibeGenerateMessage[] = [],
): Promise<string> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/vibe-activities/generate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, history }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const r = raw as Record<string, unknown>
  return String(r.html ?? '')
}

export type LtiExternalToolSummary = { id: string; name: string }

export async function fetchCourseLtiExternalTools(courseCode: string): Promise<LtiExternalToolSummary[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/lti-external-tools`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  if (!Array.isArray(raw)) return []
  return raw.map((row) => {
    const r = row as Record<string, unknown>
    return { id: String(r.id ?? ''), name: String(r.name ?? '') }
  })
}

export async function createModuleLtiLink(
  courseCode: string,
  moduleId: string,
  body: {
    title: string
    externalToolId: string
    resourceLinkId?: string
    lineItemUrl?: string
  },
): Promise<CourseStructureItem> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/lti-links`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: body.title,
        externalToolId: body.externalToolId,
        resourceLinkId: body.resourceLinkId ?? '',
        lineItemUrl: body.lineItemUrl,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

export type ModuleLtiLinkPayload = {
  itemId: string
  title: string
  externalToolId: string
  externalToolName: string
  resourceLinkId: string
  lineItemUrl: string | null
}

function normalizeModuleLtiLinkPayload(raw: unknown): ModuleLtiLinkPayload {
  const r = raw as Record<string, unknown>
  return {
    itemId: String(r.itemId ?? ''),
    title: String(r.title ?? ''),
    externalToolId: String(r.externalToolId ?? ''),
    externalToolName: String(r.externalToolName ?? ''),
    resourceLinkId: String(r.resourceLinkId ?? ''),
    lineItemUrl: r.lineItemUrl == null ? null : String(r.lineItemUrl),
  }
}

export async function fetchModuleLtiLink(
  courseCode: string,
  itemId: string,
): Promise<ModuleLtiLinkPayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/lti-links/${encodeURIComponent(itemId)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return normalizeModuleLtiLinkPayload(raw)
}

export async function postModuleLtiEmbedTicket(
  courseCode: string,
  itemId: string,
): Promise<{ ticket: string }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/lti-links/${encodeURIComponent(itemId)}/embed-ticket`,
    { method: 'POST' },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const r = raw as Record<string, unknown>
  return { ticket: String(r.ticket ?? '') }
}

export type ModuleExternalLinkPayload = {
  itemId: string
  title: string
  url: string
  provider: string
  externalId: string
  iconUrl: string
  licenseSpdx: string
  attributionText: string
  oerProvider: string
  updatedAt: string
}

function normalizeModuleExternalLinkPayload(raw: unknown): ModuleExternalLinkPayload {
  const r = raw as Record<string, unknown>
  return {
    itemId: String(r.itemId ?? ''),
    title: String(r.title ?? ''),
    url: String(r.url ?? ''),
    provider: String(r.provider ?? 'url'),
    externalId: String(r.externalId ?? ''),
    iconUrl: String(r.iconUrl ?? ''),
    licenseSpdx: String(r.licenseSpdx ?? ''),
    attributionText: String(r.attributionText ?? ''),
    oerProvider: String(r.oerProvider ?? ''),
    updatedAt: String(r.updatedAt ?? ''),
  }
}

export async function fetchModuleExternalLink(
  courseCode: string,
  itemId: string,
): Promise<ModuleExternalLinkPayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/external-links/${encodeURIComponent(itemId)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return normalizeModuleExternalLinkPayload(raw)
}

export async function patchModuleExternalLink(
  courseCode: string,
  itemId: string,
  body: { url: string; provider?: string; externalId?: string; iconUrl?: string },
): Promise<ModuleExternalLinkPayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/external-links/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return normalizeModuleExternalLinkPayload(raw)
}

export type QuizQuestion = {
  id: string
  prompt: string
  questionType:
    | 'multiple_choice'
    | 'fill_in_blank'
    | 'essay'
    | 'true_false'
    | 'short_answer'
    | 'matching'
    | 'ordering'
    | 'hotspot'
    | 'numeric'
    | 'formula'
    | 'code'
    | 'file_upload'
    | 'audio_response'
    | 'video_response'
  choices: string[]
  /** Stable UUID strings per choice (authored order), when the bank normalized options JSON. */
  choiceIds?: string[]
  /** Delivery-only map from displayed choice position to the authored index. */
  choiceSourceIndices?: number[]
  typeConfig?: Record<string, unknown>
  correctChoiceIndex: number | null
  multipleAnswer: boolean
  answerWithImage: boolean
  /** When true, any selected choice earns the question's full points. */
  allowAnyAnswer: boolean
  required: boolean
  points: number
  estimatedMinutes: number
}

export type GradeAttemptPolicy = 'highest' | 'latest' | 'first' | 'average'
export type ShowScoreTiming = 'immediate' | 'after_due' | 'manual'
export type ReviewVisibility = 'none' | 'score_only' | 'responses' | 'correct_answers' | 'full'
export type ReviewWhen = 'after_submit' | 'after_due' | 'always' | 'never'
export type AdaptiveDifficulty = 'introductory' | 'standard' | 'challenging'
export type AdaptiveStopRule = 'fixed_count' | 'mastery_estimate'
export type AdaptiveDeliveryMode = 'ai' | 'cat'

export type LockdownMode = 'standard' | 'one_at_a_time' | 'kiosk'

export type ModuleQuizPayload = {
  itemId: string
  title: string
  markdown: string
  dueAt: string | null
  availableFrom: string | null
  availableUntil: string | null
  unlimitedAttempts: boolean
  maxAttempts: number
  gradeAttemptPolicy: GradeAttemptPolicy
  passingScorePercent: number | null
  /** Total points this quiz counts for; null if unset. */
  pointsWorth: number | null
  lateSubmissionPolicy: LateSubmissionPolicy
  latePenaltyPercent: number | null
  timeLimitMinutes: number | null
  timerPauseWhenTabHidden: boolean
  perQuestionTimeLimitSeconds: number | null
  showScoreTiming: ShowScoreTiming
  reviewVisibility: ReviewVisibility
  reviewWhen: ReviewWhen
  oneQuestionAtATime: boolean
  /** Effective for learners; stored value for editors when course lockdown feature is on. */
  lockdownMode: LockdownMode
  /** Instructor-only; omitted for learners. */
  focusLossThreshold?: number | null
  shuffleQuestions: boolean
  shuffleChoices: boolean
  allowBackNavigation: boolean
  requiresQuizAccessCode: boolean
  /** Only for editors; learners never receive this field. */
  quizAccessCode?: string | null
  adaptiveDifficulty: AdaptiveDifficulty
  adaptiveTopicBalance: boolean
  adaptiveStopRule: AdaptiveStopRule
  randomQuestionPoolCount: number | null
  questions: QuizQuestion[]
  /** When true, question order/pool is fixed server-side for the current attempt. */
  usesServerQuestionSampling?: boolean
  updatedAt: string
  isAdaptive: boolean
  /** Omitted for learners when the quiz is adaptive. */
  adaptiveSystemPrompt: string | null
  adaptiveSourceItemIds: string[] | null
  adaptiveQuestionCount: number
  adaptiveDeliveryMode: AdaptiveDeliveryMode
  /** Course grading category; null when unset. */
  assignmentGroupId: string | null
  /** Course feature: progressive hints + worked examples (plan 1.9). */
  hintScaffoldingEnabled?: boolean
  misconceptionDetectionEnabled?: boolean
  /** Plan 3.9 */
  neverDrop?: boolean
  replaceWithFinal?: boolean
}

/** Editable advanced quiz options (editor draft); `quizAccessCode` is plain text for the form. */
export type QuizAdvancedSettings = Pick<
  ModuleQuizPayload,
  | 'maxAttempts'
  | 'gradeAttemptPolicy'
  | 'passingScorePercent'
  | 'lateSubmissionPolicy'
  | 'latePenaltyPercent'
  | 'timeLimitMinutes'
  | 'timerPauseWhenTabHidden'
  | 'perQuestionTimeLimitSeconds'
  | 'showScoreTiming'
  | 'reviewVisibility'
  | 'reviewWhen'
  | 'shuffleQuestions'
  | 'shuffleChoices'
  | 'allowBackNavigation'
  | 'adaptiveDifficulty'
  | 'adaptiveTopicBalance'
  | 'adaptiveStopRule'
  | 'randomQuestionPoolCount'
  | 'requiresQuizAccessCode'
> & { quizAccessCode: string }

export function defaultQuizAdvancedSettings(): QuizAdvancedSettings {
  return {
    maxAttempts: 1,
    gradeAttemptPolicy: 'latest',
    passingScorePercent: null,
    lateSubmissionPolicy: 'allow',
    latePenaltyPercent: null,
    timeLimitMinutes: null,
    timerPauseWhenTabHidden: false,
    perQuestionTimeLimitSeconds: null,
    showScoreTiming: 'immediate',
    reviewVisibility: 'full',
    reviewWhen: 'always',
    shuffleQuestions: false,
    shuffleChoices: false,
    allowBackNavigation: true,
    adaptiveDifficulty: 'standard',
    adaptiveTopicBalance: true,
    adaptiveStopRule: 'fixed_count',
    randomQuestionPoolCount: null,
    quizAccessCode: '',
    requiresQuizAccessCode: false,
  }
}

export function quizAdvancedSettingsFromPayload(data: ModuleQuizPayload): QuizAdvancedSettings {
  return {
    maxAttempts: data.maxAttempts,
    gradeAttemptPolicy: data.gradeAttemptPolicy,
    passingScorePercent: data.passingScorePercent,
    lateSubmissionPolicy: data.lateSubmissionPolicy,
    latePenaltyPercent: data.latePenaltyPercent,
    timeLimitMinutes: data.timeLimitMinutes,
    timerPauseWhenTabHidden: data.timerPauseWhenTabHidden,
    perQuestionTimeLimitSeconds: data.perQuestionTimeLimitSeconds,
    showScoreTiming: data.showScoreTiming,
    reviewVisibility: data.reviewVisibility,
    reviewWhen: data.reviewWhen,
    shuffleQuestions: data.shuffleQuestions,
    shuffleChoices: data.shuffleChoices,
    allowBackNavigation: data.allowBackNavigation,
    adaptiveDifficulty: data.adaptiveDifficulty,
    adaptiveTopicBalance: data.adaptiveTopicBalance,
    adaptiveStopRule: data.adaptiveStopRule,
    randomQuestionPoolCount: data.randomQuestionPoolCount,
    quizAccessCode: data.quizAccessCode?.trim() ?? '',
    requiresQuizAccessCode: data.requiresQuizAccessCode,
  }
}

/** Backward-compatible defaults when older API responses omit new fields. */
export function normalizeQuizQuestion(raw: unknown): QuizQuestion {
  const q = raw as Partial<QuizQuestion> & Record<string, unknown>
  return {
    id: String(q.id ?? ''),
    prompt: String(q.prompt ?? ''),
    questionType: (q.questionType as QuizQuestion['questionType']) ?? 'multiple_choice',
    choices: Array.isArray(q.choices) ? q.choices.map((c) => String(c)) : [],
    choiceIds: Array.isArray(q.choiceIds) ? q.choiceIds.map(String) : undefined,
    typeConfig:
      q.typeConfig && typeof q.typeConfig === 'object' && !Array.isArray(q.typeConfig)
        ? (q.typeConfig as Record<string, unknown>)
        : undefined,
    correctChoiceIndex: typeof q.correctChoiceIndex === 'number' ? q.correctChoiceIndex : null,
    multipleAnswer: Boolean(q.multipleAnswer),
    answerWithImage: Boolean(q.answerWithImage),
    allowAnyAnswer: Boolean(q.allowAnyAnswer),
    required: q.required !== false,
    points: typeof q.points === 'number' ? q.points : 0,
    estimatedMinutes: typeof q.estimatedMinutes === 'number' ? q.estimatedMinutes : 0,
  }
}

/** Backward-compatible defaults when older API responses omit new fields. */
export function normalizeModuleQuizPayload(raw: unknown): ModuleQuizPayload {
  const r = raw as Partial<ModuleQuizPayload> & Record<string, unknown>
  return {
    itemId: String(r.itemId ?? ''),
    title: String(r.title ?? ''),
    markdown: String(r.markdown ?? ''),
    dueAt: (r.dueAt as string | null | undefined) ?? null,
    availableFrom: (r.availableFrom as string | null | undefined) ?? null,
    availableUntil: (r.availableUntil as string | null | undefined) ?? null,
    unlimitedAttempts: Boolean(r.unlimitedAttempts),
    maxAttempts: typeof r.maxAttempts === 'number' ? r.maxAttempts : 1,
    gradeAttemptPolicy: (r.gradeAttemptPolicy as GradeAttemptPolicy) ?? 'latest',
    passingScorePercent: typeof r.passingScorePercent === 'number' ? r.passingScorePercent : null,
    pointsWorth: typeof r.pointsWorth === 'number' ? r.pointsWorth : null,
    lateSubmissionPolicy: (r.lateSubmissionPolicy as LateSubmissionPolicy) ?? 'allow',
    latePenaltyPercent: typeof r.latePenaltyPercent === 'number' ? r.latePenaltyPercent : null,
    timeLimitMinutes: typeof r.timeLimitMinutes === 'number' ? r.timeLimitMinutes : null,
    timerPauseWhenTabHidden: Boolean(r.timerPauseWhenTabHidden),
    perQuestionTimeLimitSeconds:
      typeof r.perQuestionTimeLimitSeconds === 'number' ? r.perQuestionTimeLimitSeconds : null,
    showScoreTiming: (r.showScoreTiming as ShowScoreTiming) ?? 'immediate',
    reviewVisibility: (r.reviewVisibility as ReviewVisibility) ?? 'full',
    reviewWhen: (r.reviewWhen as ReviewWhen) ?? 'always',
    oneQuestionAtATime: Boolean(r.oneQuestionAtATime),
    lockdownMode: (r.lockdownMode as LockdownMode) ?? 'standard',
    focusLossThreshold:
      typeof r.focusLossThreshold === 'number'
        ? r.focusLossThreshold
        : r.focusLossThreshold === null
          ? null
          : undefined,
    shuffleQuestions: Boolean(r.shuffleQuestions),
    shuffleChoices: Boolean(r.shuffleChoices),
    allowBackNavigation: r.allowBackNavigation !== false,
    requiresQuizAccessCode: Boolean(r.requiresQuizAccessCode),
    quizAccessCode: r.quizAccessCode != null ? String(r.quizAccessCode) : null,
    adaptiveDifficulty: (r.adaptiveDifficulty as AdaptiveDifficulty) ?? 'standard',
    adaptiveTopicBalance: r.adaptiveTopicBalance !== false,
    adaptiveStopRule: (r.adaptiveStopRule as AdaptiveStopRule) ?? 'fixed_count',
    randomQuestionPoolCount:
      typeof r.randomQuestionPoolCount === 'number' ? r.randomQuestionPoolCount : null,
    questions: Array.isArray(r.questions) ? r.questions.map(normalizeQuizQuestion) : [],
    usesServerQuestionSampling: Boolean(r.usesServerQuestionSampling),
    updatedAt: String(r.updatedAt ?? ''),
    isAdaptive: Boolean(r.isAdaptive),
    adaptiveSystemPrompt: (r.adaptiveSystemPrompt as string | null | undefined) ?? null,
    adaptiveSourceItemIds: Array.isArray(r.adaptiveSourceItemIds)
      ? (r.adaptiveSourceItemIds as string[])
      : null,
    adaptiveQuestionCount: typeof r.adaptiveQuestionCount === 'number' ? r.adaptiveQuestionCount : 5,
    adaptiveDeliveryMode: r.adaptiveDeliveryMode === 'cat' ? 'cat' : 'ai',
    assignmentGroupId: typeof r.assignmentGroupId === 'string' ? r.assignmentGroupId : null,
    hintScaffoldingEnabled: Boolean(r.hintScaffoldingEnabled),
    misconceptionDetectionEnabled: Boolean(r.misconceptionDetectionEnabled),
    neverDrop: r.neverDrop === true,
    replaceWithFinal: r.replaceWithFinal === true,
  }
}

export async function fetchModuleQuiz(
  courseCode: string,
  itemId: string,
  opts?: { attemptId?: string },
): Promise<ModuleQuizPayload> {
  const params = new URLSearchParams()
  if (opts?.attemptId) params.set('attemptId', opts.attemptId)
  const qs = params.toString()
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}${qs ? `?${qs}` : ''}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return normalizeModuleQuizPayload(raw)
}

export async function patchModuleQuiz(
  courseCode: string,
  itemId: string,
  body: {
    title?: string
    markdown?: string
    dueAt?: string | null
    availableFrom?: string | null
    availableUntil?: string | null
    unlimitedAttempts?: boolean
    maxAttempts?: number
    gradeAttemptPolicy?: GradeAttemptPolicy
    passingScorePercent?: number | null
    pointsWorth?: number | null
    lateSubmissionPolicy?: LateSubmissionPolicy
    latePenaltyPercent?: number | null
    timeLimitMinutes?: number | null
    timerPauseWhenTabHidden?: boolean
    perQuestionTimeLimitSeconds?: number | null
    showScoreTiming?: ShowScoreTiming
    reviewVisibility?: ReviewVisibility
    reviewWhen?: ReviewWhen
    oneQuestionAtATime?: boolean
    lockdownMode?: LockdownMode
    focusLossThreshold?: number | null
    shuffleQuestions?: boolean
    shuffleChoices?: boolean
    allowBackNavigation?: boolean
    quizAccessCode?: string | null
    adaptiveDifficulty?: AdaptiveDifficulty
    adaptiveTopicBalance?: boolean
    adaptiveStopRule?: AdaptiveStopRule
    randomQuestionPoolCount?: number | null
    questions?: QuizQuestion[]
    isAdaptive?: boolean
    adaptiveSystemPrompt?: string
    adaptiveSourceItemIds?: string[]
    adaptiveQuestionCount?: number
    adaptiveDeliveryMode?: AdaptiveDeliveryMode
    neverDrop?: boolean
    replaceWithFinal?: boolean
  },
): Promise<ModuleQuizPayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return normalizeModuleQuizPayload(raw)
}

export async function generateModuleQuizQuestions(
  courseCode: string,
  itemId: string,
  body: { prompt: string; questionCount: number },
): Promise<{ questions: QuizQuestion[] }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/generate-questions`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: body.prompt,
        questionCount: body.questionCount,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('generateModuleQuizQuestions', generateQuizQuestionsResponseSchema, raw)
}

export async function importModuleQuizQuestionsFromMarkdown(
  courseCode: string,
  itemId: string,
  body: { markdown: string },
): Promise<{ questions: QuizQuestion[] }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/import-questions-markdown`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markdown: body.markdown }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('importModuleQuizQuestionsFromMarkdown', generateQuizQuestionsResponseSchema, raw)
}

export type AdaptiveQuizHistoryTurn = {
  questionId?: string
  prompt: string
  questionType: string
  choices: string[]
  choiceWeights: number[]
  selectedChoiceIndex: number | null
  /** Carried from the generated question when submitting an attempt. */
  points?: number
}

export type AdaptiveQuizGeneratedQuestion = {
  questionId?: string
  prompt: string
  questionType: string
  choices: string[]
  choiceWeights: number[]
  multipleAnswer: boolean
  answerWithImage: boolean
  required: boolean
  points: number
  estimatedMinutes: number
}

export type AdaptiveQuizNextResponse =
  | { finished: true; message?: string | null; questions?: AdaptiveQuizGeneratedQuestion[] }
  | { finished: false; questions: AdaptiveQuizGeneratedQuestion[] }

export async function postAdaptiveQuizNext(
  courseCode: string,
  itemId: string,
  body: { history: AdaptiveQuizHistoryTurn[]; attemptId?: string },
): Promise<AdaptiveQuizNextResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/adaptive-next`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        history: body.history,
        ...(body.attemptId ? { attemptId: body.attemptId } : {}),
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('postAdaptiveQuizNext', adaptiveQuizNextResponseSchema, raw)
}

/** Pick a choice index for automated adaptive runs (highest model weight, tie-break first). */
export function autoPickAdaptiveChoiceIndex(q: AdaptiveQuizGeneratedQuestion): number | null {
  if (q.questionType !== 'multiple_choice' && q.questionType !== 'true_false') {
    return null
  }
  if (q.choices.length === 0) return null
  let best = 0
  for (let i = 1; i < q.choices.length; i++) {
    const w = q.choiceWeights[i] ?? 0
    const wb = q.choiceWeights[best] ?? 0
    if (w > wb) best = i
  }
  return best
}

/**
 * Walks an adaptive quiz to completion by submitting one answer per step, matching the
 * client prefetch behavior used in the student preview panel.
 */
export async function runAdaptiveQuizToCompletion(
  courseCode: string,
  itemId: string,
  maxQuestions: number,
  attemptId?: string,
): Promise<{ answeredCount: number; finished: boolean; message: string | null }> {
  const history: AdaptiveQuizHistoryTurn[] = []
  let pending: AdaptiveQuizGeneratedQuestion[] = []
  const cap = Math.min(30, Math.max(1, Math.floor(maxQuestions) || 1))

  while (history.length < cap) {
    const remainingSlots = cap - history.length
    const need = Math.min(2, remainingSlots)
    if (pending.length < need) {
      const res = await postAdaptiveQuizNext(courseCode, itemId, { history, attemptId })
      if (res.finished) {
        return {
          answeredCount: history.length,
          finished: true,
          message: res.message ?? null,
        }
      }
      const batch = res.questions
      if (!batch.length) {
        throw new Error('The server returned no questions.')
      }
      pending = [...pending, ...batch]
    }
    const q = pending[0]
    if (!q) break
    const selectedIdx = autoPickAdaptiveChoiceIndex(q)
    if ((q.questionType === 'multiple_choice' || q.questionType === 'true_false') && selectedIdx == null) {
      throw new Error('A question had no answer choices to submit.')
    }
    history.push({
      ...(q.questionId ? { questionId: q.questionId } : {}),
      prompt: q.prompt,
      questionType: q.questionType,
      choices: q.choices,
      choiceWeights: q.choiceWeights,
      selectedChoiceIndex: selectedIdx,
      points: q.points,
    })
    pending = pending.slice(1)
  }

  return { answeredCount: history.length, finished: true, message: null }
}

export type QuizAttemptStartResponse = {
  attemptId: string
  attemptNumber: number
  startedAt: string
  lockdownMode: LockdownMode
  hintsDisabled: boolean
  backNavigationAllowed: boolean
  currentQuestionIndex: number
  deadlineAt?: string | null
  reducedDistractionMode?: boolean
  /** Same as quiz grade policy (which score counts). */
  retakePolicy: string
  /** Omitted when unlimited attempts. */
  maxAttempts?: number | null
  /** Omitted when unlimited; tries left after this one. */
  remainingAttempts?: number | null
  hintScaffoldingEnabled?: boolean
  misconceptionDetectionEnabled?: boolean
}

export async function postQuizStart(
  courseCode: string,
  itemId: string,
  body?: { quizAccessCode?: string | null },
): Promise<QuizAttemptStartResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/start`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quizAccessCode: body?.quizAccessCode ?? undefined,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as Record<string, unknown>
  const retakePolicy =
    typeof o.retakePolicy === 'string'
      ? o.retakePolicy
      : typeof o.gradeAttemptPolicy === 'string'
        ? o.gradeAttemptPolicy
        : 'latest'
  return quizAttemptStartResponseSchema.parse({
    attemptId: String(o.attemptId ?? ''),
    attemptNumber: typeof o.attemptNumber === 'number' ? o.attemptNumber : 1,
    startedAt: String(o.startedAt ?? ''),
    lockdownMode: (o.lockdownMode as LockdownMode) ?? 'standard',
    hintsDisabled: Boolean(o.hintsDisabled),
    backNavigationAllowed: o.backNavigationAllowed !== false,
    currentQuestionIndex: typeof o.currentQuestionIndex === 'number' ? o.currentQuestionIndex : 0,
    deadlineAt: typeof o.deadlineAt === 'string' ? o.deadlineAt : null,
    reducedDistractionMode: Boolean(o.reducedDistractionMode),
    retakePolicy,
    maxAttempts: typeof o.maxAttempts === 'number' ? o.maxAttempts : (o.maxAttempts === null ? null : undefined),
    remainingAttempts:
      typeof o.remainingAttempts === 'number'
        ? o.remainingAttempts
        : o.remainingAttempts === null
          ? null
          : undefined,
    hintScaffoldingEnabled: Boolean(o.hintScaffoldingEnabled),
    misconceptionDetectionEnabled: Boolean(o.misconceptionDetectionEnabled),
  })
}

export type QuizAttemptSummaryApi = {
  id: string
  studentUserId?: string
  attemptNumber: number
  submittedAt: string
  scorePercent?: number | null
  pointsEarned: number
  pointsPossible: number
  studentName?: string
  needsManualGrading?: boolean
}

export type QuizGradingQuestion = {
  questionIndex: number
  questionId?: string | null
  questionType: string
  promptSnapshot?: string | null
  choices?: string[]
  responseJson: unknown
  isCorrect?: boolean | null
  pointsAwarded?: number | null
  maxPoints: number
  needsGrading: boolean
}

export type QuizAttemptGradingPayload = {
  attemptId: string
  studentUserId: string
  studentName: string
  attemptNumber: number
  submittedAt?: string | null
  needsManualGrading: boolean
  score?: {
    pointsEarned: number
    pointsPossible: number
    scorePercent: number
  } | null
  questions: QuizGradingQuestion[]
}

export type QuizAttemptsListPayload = {
  attempts: QuizAttemptSummaryApi[]
  policyScorePercent?: number | null
  retakePolicy: string
  /** Present when the list is the viewer's own attempts (or a single student filter). */
  unlimitedAttempts?: boolean
  maxAttempts?: number | null
  attemptsUsed?: number
  attemptsRemaining?: number | null
}

export async function fetchQuizAttemptsList(
  courseCode: string,
  itemId: string,
  opts?: { userId?: string },
): Promise<QuizAttemptsListPayload> {
  const qs =
    opts?.userId != null && opts.userId !== ''
      ? `?userId=${encodeURIComponent(opts.userId)}`
      : ''
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/attempts${qs}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchQuizAttemptsList', quizAttemptsListPayloadSchema, raw)
}

export async function fetchQuizAttemptGrading(
  courseCode: string,
  itemId: string,
  attemptId: string,
): Promise<QuizAttemptGradingPayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/attempts/${encodeURIComponent(attemptId)}/grading`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchQuizAttemptGrading', quizAttemptGradingPayloadSchema, raw)
}

export async function putQuizAttemptGrading(
  courseCode: string,
  itemId: string,
  attemptId: string,
  body: { questions: Array<{ questionIndex: number; pointsAwarded: number }> },
): Promise<{
  pointsEarned: number
  pointsPossible: number
  scorePercent: number
  needsManualGrading: boolean
}> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/attempts/${encodeURIComponent(attemptId)}/grading`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('putQuizAttemptGrading', quizAttemptGradingSavePayloadSchema, raw)
}

export async function putEnrollmentQuizOverride(
  courseCode: string,
  enrollmentId: string,
  body: { quizId: string; extraAttempts: number; timeMultiplier?: number | null },
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/enrollments/${encodeURIComponent(enrollmentId)}/quiz-overrides`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        quizId: body.quizId,
        extraAttempts: body.extraAttempts,
        timeMultiplier: body.timeMultiplier ?? undefined,
      }),
    },
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
}

export async function deleteEnrollmentQuizOverride(
  courseCode: string,
  enrollmentId: string,
  quizItemId: string,
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/enrollments/${encodeURIComponent(enrollmentId)}/quiz-overrides/${encodeURIComponent(quizItemId)}`,
    { method: 'DELETE' },
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
}

export type QuizCurrentQuestionPayload = {
  question: QuizQuestion | null
  questionIndex: number
  totalQuestions: number
  completed: boolean
}

export async function fetchQuizCurrentQuestion(
  courseCode: string,
  itemId: string,
  attemptId: string,
): Promise<QuizCurrentQuestionPayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/attempts/${encodeURIComponent(attemptId)}/current-question`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchQuizCurrentQuestion', quizCurrentQuestionPayloadSchema, raw)
}

export async function postQuizAdvance(
  courseCode: string,
  itemId: string,
  attemptId: string,
  body: QuizQuestionResponseItem,
): Promise<{ locked: boolean; currentQuestionIndex: number; completed: boolean }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/attempts/${encodeURIComponent(attemptId)}/advance`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('postQuizAdvance', quizAdvanceResponseSchema, raw)
}

export type QuizHintRevealPayload = {
  level?: number | null
  body?: string | null
  mediaUrl?: string | null
  noMoreHints?: boolean
}

export async function postQuizQuestionHint(
  courseCode: string,
  itemId: string,
  attemptId: string,
  questionId: string,
): Promise<QuizHintRevealPayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/hint`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('postQuizQuestionHint', quizHintRevealResponseSchema, raw)
}

export type QuizWorkedExamplePayload = {
  title?: string | null
  body?: string | null
  steps: { number: number; explanation: string; expression?: string | null }[]
}

export async function fetchQuizWorkedExample(
  courseCode: string,
  itemId: string,
  attemptId: string,
  questionId: string,
): Promise<QuizWorkedExamplePayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/worked-example`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchQuizWorkedExample', quizWorkedExampleResponseSchema, raw)
}

export type QuizCodeRunResult = {
  status: 'pass' | 'fail' | 'tle' | 'mle' | 're' | 'ce'
  passed: boolean
  actualOutput: string
  expectedOutput: string
  stderr?: string | null
  executionMs?: number | null
  memoryKb?: number | null
}

export type QuizCodeRunResponse = {
  questionId: string
  results: QuizCodeRunResult[]
  pointsEarned: number
  pointsPossible: number
}

export async function postQuizQuestionRun(
  courseCode: string,
  itemId: string,
  attemptId: string,
  questionId: string,
  body: { code: string; languageId?: number },
): Promise<QuizCodeRunResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/run`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: body.code,
        languageId: body.languageId,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('postQuizQuestionRun', quizCodeRunResponseSchema, raw)
}

export async function postQuizFocusLoss(
  courseCode: string,
  itemId: string,
  attemptId: string,
  body: { eventType: string; durationMs?: number | null },
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/attempts/${encodeURIComponent(attemptId)}/focus-loss`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventType: body.eventType, durationMs: body.durationMs }),
    },
  )
  if (res.ok || res.status === 204) return
  const raw = await parseJson(res)
  throw new Error(readApiErrorMessage(raw))
}

export type QuizFocusLossEventRow = {
  id: string
  eventType: string
  durationMs?: number | null
  createdAt: string
}

export async function fetchQuizFocusLossEvents(
  courseCode: string,
  itemId: string,
  attemptId: string,
): Promise<{ events: QuizFocusLossEventRow[]; total: number }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/attempts/${encodeURIComponent(attemptId)}/focus-loss-events`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchQuizFocusLossEvents', quizFocusLossEventsResponseSchema, raw)
}

export type QuizQuestionResponseItem = {
  questionId: string
  selectedChoiceIndex?: number
  selectedChoiceIndices?: number[]
  textAnswer?: string | null
  matchingPairs?: { leftId: string; rightId: string }[]
  orderingSequence?: string[]
  hotspotClick?: { x: number; y: number }
  numericValue?: number
  formulaLatex?: string
  codeSubmission?: { language: string; code: string }
  fileKey?: string
  audioKey?: string
  videoKey?: string
}

export type QuizSubmitResponse = {
  attemptId: string
  pointsEarned: number
  pointsPossible: number
  scorePercent: number
}

export async function postQuizSubmit(
  courseCode: string,
  itemId: string,
  body: {
    attemptId: string
    responses?: QuizQuestionResponseItem[]
    adaptiveHistory?: AdaptiveQuizHistoryTurn[]
  },
): Promise<QuizSubmitResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/submit`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('postQuizSubmit', quizSubmitResponseSchema, raw)
}

export type QuizMisconceptionResult = {
  id: string
  name: string
  remediationBody?: string | null
  remediationUrl?: string | null
  recurrenceCount: number
}

export type QuizResultsQuestionResult = {
  questionIndex: number
  questionId?: string | null
  questionType: string
  promptSnapshot?: string | null
  responseJson: unknown
  isCorrect?: boolean | null
  pointsAwarded?: number | null
  maxPoints: number
  correctChoiceIndex?: number | null
  misconception?: QuizMisconceptionResult | null
}

export type QuizResultsPayload = {
  attemptId: string
  attemptNumber: number
  startedAt: string
  /** Set when kiosk focus-loss count exceeded the instructor threshold at submit. */
  academicIntegrityFlag?: boolean
  /** True when extended time from an accommodation was applied (instructor-visible). */
  extendedTimeActive?: boolean
  submittedAt?: string | null
  status: string
  isAdaptive: boolean
  score?: {
    pointsEarned: number
    pointsPossible: number
    scorePercent: number
  } | null
  questions?: QuizResultsQuestionResult[] | null
}

export async function fetchQuizResults(
  courseCode: string,
  itemId: string,
  query?: { attemptId?: string; studentUserId?: string },
): Promise<QuizResultsPayload> {
  const q = new URLSearchParams()
  if (query?.attemptId) q.set('attemptId', query.attemptId)
  if (query?.studentUserId) q.set('studentUserId', query.studentUserId)
  const qs = q.toString()
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/results${qs ? `?${qs}` : ''}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchQuizResults', quizResultsPayloadSchema, raw)
}

export type MisconceptionReportRow = {
  misconceptionId: string
  misconceptionName: string
  questionId: string
  questionStem: string
  triggerCount: number
  affectedStudents: number
  firstSeenAt?: string | null
  lastSeenAt?: string | null
}

export async function fetchMisconceptionReport(
  courseCode: string,
): Promise<{ misconceptions: MisconceptionReportRow[] }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/misconception-report`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchMisconceptionReport', misconceptionReportResponseSchema, raw)
}

export type CourseMisconceptionRow = {
  id: string
  courseId: string
  conceptId?: string | null
  name: string
  description?: string | null
  remediationBody?: string | null
  remediationUrl?: string | null
  locale: string
  isSeed: boolean
}

export async function fetchCourseMisconceptions(
  courseCode: string,
  opts?: { conceptId?: string; q?: string; limit?: number },
): Promise<CourseMisconceptionRow[]> {
  const params = new URLSearchParams()
  if (opts?.conceptId) params.set('conceptId', opts.conceptId)
  if (opts?.q) params.set('q', opts.q)
  if (opts?.limit != null) params.set('limit', String(opts.limit))
  const qs = params.toString()
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/misconceptions${qs ? `?${qs}` : ''}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  if (!Array.isArray(raw)) throw new Error('Invalid misconceptions response.')
  return raw.map((row, i) =>
    parseApiResponse(`fetchCourseMisconceptions[${i}]`, misconceptionRowSchema, row),
  )
}

export type CreateCourseMisconceptionBody = {
  name: string
  conceptId?: string | null
  description?: string | null
  remediationBody?: string | null
  remediationUrl?: string | null
  locale?: string
}

export async function createCourseMisconception(
  courseCode: string,
  body: CreateCourseMisconceptionBody,
): Promise<CourseMisconceptionRow> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/misconceptions`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: body.name,
        conceptId: body.conceptId ?? undefined,
        description: body.description ?? undefined,
        remediationBody: body.remediationBody ?? undefined,
        remediationUrl: body.remediationUrl ?? undefined,
        locale: body.locale ?? undefined,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('createCourseMisconception', misconceptionRowSchema, raw)
}

export async function postImportMisconceptionSeedLibrary(
  courseCode: string,
  body?: { replaceExistingSeeds?: boolean },
): Promise<{ imported: number; skipped: number }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/misconceptions/import-seed-library`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        replaceExistingSeeds: body?.replaceExistingSeeds ?? false,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse(
    'postImportMisconceptionSeedLibrary',
    importMisconceptionSeedLibraryResponseSchema,
    raw,
  )
}

export async function putQuestionOptionMisconception(
  courseCode: string,
  questionId: string,
  optionId: string,
  body: { misconceptionId: string | null },
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/questions/${encodeURIComponent(questionId)}/options/${encodeURIComponent(optionId)}/misconception`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        misconceptionId: body.misconceptionId,
      }),
    },
  )
  if (res.status === 204) return
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
}

export type AccommodationSummaryPayload = {
  hasAccommodation: boolean
  flags: string[]
}

export async function fetchEnrollmentAccommodationSummary(
  enrollmentId: string,
): Promise<AccommodationSummaryPayload> {
  const res = await authorizedFetch(
    `/api/v1/enrollments/${encodeURIComponent(enrollmentId)}/accommodation-summary`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchEnrollmentAccommodationSummary', accommodationSummaryPayloadSchema, raw)
}

export type AccommodationUserSearchHit = {
  id: string
  email: string
  displayName?: string | null
  firstName?: string | null
  lastName?: string | null
  sid?: string | null
}

export async function searchAccommodationUsers(q: string): Promise<AccommodationUserSearchHit[]> {
  const params = new URLSearchParams({ q: q.trim() })
  const res = await authorizedFetch(`/api/v1/accommodations/users?${params}`)
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = parseApiResponse('searchAccommodationUsers', accommodationUsersSearchResponseSchema, raw)
  return o.users ?? []
}

export type StudentAccommodationRecord = {
  id: string
  userId: string
  courseId?: string | null
  courseCode?: string | null
  timeMultiplier: number
  extraAttempts: number
  hintsAlwaysEnabled: boolean
  reducedDistractionMode: boolean
  speechToTextEnabled?: boolean
  ttsEnabled?: boolean
  dyslexiaDisplayEnabled?: boolean
  highContrastEnabled?: boolean
  reducedMotionEnabled?: boolean
  separateSetting?: boolean
  alternativeFormat?: string | null
  effectiveFrom?: string | null
  effectiveUntil?: string | null
  createdBy: string
  updatedBy?: string | null
  createdAt: string
  updatedAt: string
}

export type CreateStudentAccommodationBody = {
  courseCode?: string | null
  timeMultiplier?: number
  extraAttempts?: number
  hintsAlwaysEnabled?: boolean
  reducedDistractionMode?: boolean
  speechToTextEnabled?: boolean
  ttsEnabled?: boolean
  dyslexiaDisplayEnabled?: boolean
  highContrastEnabled?: boolean
  reducedMotionEnabled?: boolean
  separateSetting?: boolean
  alternativeFormat?: string | null
  effectiveFrom?: string | null
  effectiveUntil?: string | null
}

export async function fetchStudentAccommodationsForUser(
  userId: string,
): Promise<StudentAccommodationRecord[]> {
  const res = await authorizedFetch(`/api/v1/users/${encodeURIComponent(userId)}/accommodations`)
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchStudentAccommodationsForUser', studentAccommodationRecordsListSchema, raw)
}

export async function createStudentAccommodation(
  userId: string,
  body: CreateStudentAccommodationBody,
): Promise<StudentAccommodationRecord> {
  const res = await authorizedFetch(`/api/v1/users/${encodeURIComponent(userId)}/accommodations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('createStudentAccommodation', studentAccommodationRecordSchema, raw)
}

export type UpdateStudentAccommodationBody = {
  timeMultiplier: number
  extraAttempts: number
  hintsAlwaysEnabled: boolean
  reducedDistractionMode: boolean
  speechToTextEnabled?: boolean
  ttsEnabled?: boolean
  dyslexiaDisplayEnabled?: boolean
  highContrastEnabled?: boolean
  reducedMotionEnabled?: boolean
  separateSetting?: boolean
  alternativeFormat?: string | null
  effectiveFrom?: string | null
  effectiveUntil?: string | null
}

export type AccommodationAuditEntry = {
  id: string
  studentId: string
  accommodationType: string
  valueApplied: unknown
  context: string
  contextId?: string | null
  appliedAt: string
}

export type AccommodationCsvImportSummary = {
  created: number
  updated: number
  errors: string[]
}

export async function fetchAccommodationAuditLog(opts?: {
  studentId?: string
  limit?: number
}): Promise<AccommodationAuditEntry[]> {
  const params = new URLSearchParams()
  if (opts?.studentId?.trim()) params.set('studentId', opts.studentId.trim())
  if (opts?.limit != null && opts.limit > 0) params.set('limit', String(opts.limit))
  const qs = params.toString()
  const res = await authorizedFetch(
    `/api/v1/admin/accommodations/audit${qs ? `?${qs}` : ''}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = parseApiResponse('fetchAccommodationAuditLog', accommodationAuditLogResponseSchema, raw)
  return o.entries ?? []
}

export async function importAccommodationsCSV(file: File): Promise<AccommodationCsvImportSummary> {
  const form = new FormData()
  form.append('file', file)
  const res = await authorizedFetch('/api/v1/admin/accommodations/import', {
    method: 'POST',
    body: form,
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('importAccommodationsCSV', accommodationCsvImportSummarySchema, raw)
}

export async function updateStudentAccommodation(
  userId: string,
  accommodationId: string,
  body: UpdateStudentAccommodationBody,
): Promise<StudentAccommodationRecord> {
  const res = await authorizedFetch(
    `/api/v1/users/${encodeURIComponent(userId)}/accommodations/${encodeURIComponent(accommodationId)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('updateStudentAccommodation', studentAccommodationRecordSchema, raw)
}

export async function deleteStudentAccommodation(userId: string, accommodationId: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/users/${encodeURIComponent(userId)}/accommodations/${encodeURIComponent(accommodationId)}`,
    { method: 'DELETE' },
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
}

export async function fetchModuleContentPage(
  courseCode: string,
  itemId: string,
): Promise<ModuleContentPagePayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-pages/${encodeURIComponent(itemId)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return normalizeModuleContentPagePayload(raw)
}

export async function patchModuleContentPage(
  courseCode: string,
  itemId: string,
  body: { markdown: string; dueAt?: string | null },
): Promise<ModuleContentPagePayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-pages/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return normalizeModuleContentPagePayload(raw)
}

export type ContentPageMarkup = {
  id: string
  kind: 'highlight' | 'note'
  quoteText: string
  notebookPageId: string | null
  commentText: string | null
  createdAt: string
}

/** Where highlight/note markups are stored for a Markdown reader surface. */
export type ReaderMarkupTarget =
  | { variant: 'content_page'; itemId: string }
  | { variant: 'assignment'; itemId: string }
  | { variant: 'quiz'; itemId: string }
  | { variant: 'syllabus' }

function readerMarkupsListPath(courseCode: string, target: ReaderMarkupTarget): string {
  const cc = encodeURIComponent(courseCode)
  switch (target.variant) {
    case 'content_page':
      return `/api/v1/courses/${cc}/content-pages/${encodeURIComponent(target.itemId)}/markups`
    case 'assignment':
      return `/api/v1/courses/${cc}/assignments/${encodeURIComponent(target.itemId)}/markups`
    case 'quiz':
      return `/api/v1/courses/${cc}/quizzes/${encodeURIComponent(target.itemId)}/markups`
    case 'syllabus':
      return `/api/v1/courses/${cc}/syllabus/markups`
  }
}

export async function fetchReaderMarkups(
  courseCode: string,
  target: ReaderMarkupTarget,
): Promise<ContentPageMarkup[]> {
  const res = await authorizedFetch(readerMarkupsListPath(courseCode, target))
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = parseApiResponse('fetchReaderMarkups', readerMarkupsListResponseSchema, raw)
  return body.markups ?? []
}

export async function postReaderMarkup(
  courseCode: string,
  target: ReaderMarkupTarget,
  body: {
    kind: 'highlight' | 'note'
    quoteText: string
    notebookPageId?: string | null
    commentText?: string | null
  },
): Promise<ContentPageMarkup> {
  const res = await authorizedFetch(readerMarkupsListPath(courseCode, target), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('postReaderMarkup', contentPageMarkupSchema, raw)
}

export async function deleteReaderMarkup(
  courseCode: string,
  target: ReaderMarkupTarget,
  markupId: string,
): Promise<void> {
  const base = readerMarkupsListPath(courseCode, target)
  const url = `${base}/${encodeURIComponent(markupId)}`
  const res = await authorizedFetch(url, { method: 'DELETE' })
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
}

export async function fetchContentPageMarkups(
  courseCode: string,
  itemId: string,
): Promise<ContentPageMarkup[]> {
  return fetchReaderMarkups(courseCode, { variant: 'content_page', itemId })
}

export async function postContentPageMarkup(
  courseCode: string,
  itemId: string,
  body: {
    kind: 'highlight' | 'note'
    quoteText: string
    notebookPageId?: string | null
    commentText?: string | null
  },
): Promise<ContentPageMarkup> {
  return postReaderMarkup(courseCode, { variant: 'content_page', itemId }, body)
}

export async function deleteContentPageMarkup(
  courseCode: string,
  itemId: string,
  markupId: string,
): Promise<void> {
  return deleteReaderMarkup(courseCode, { variant: 'content_page', itemId }, markupId)
}

export async function fetchModuleAssignment(
  courseCode: string,
  itemId: string,
): Promise<ModuleContentPagePayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return normalizeModuleContentPagePayload(raw)
}

export async function patchModuleAssignment(
  courseCode: string,
  itemId: string,
  body: {
    markdown: string
    dueAt?: string | null
    pointsWorth?: number | null
    availableFrom?: string | null
    availableUntil?: string | null
    assignmentAccessCode?: string | null
    submissionAllowText?: boolean
    submissionAllowFileUpload?: boolean
    submissionAllowUrl?: boolean
    lateSubmissionPolicy?: LateSubmissionPolicy
    latePenaltyPercent?: number | null
    /** Set or clear assignment rubric (`null` removes). */
    rubric?: RubricDefinition | null
    blindGrading?: boolean
    moderatedGrading?: boolean
    moderationThresholdPct?: number
    moderatorUserId?: string | null
    provisionalGraderUserIds?: string[]
    originalityDetection?: OriginalityDetectionMode
    originalityStudentVisibility?: OriginalityStudentVisibility
    /** Plan 3.6 — set or clear (`null`) assignment display override. */
    gradingType?: string | null
    postingPolicy?: 'automatic' | 'manual'
    releaseAt?: string | null
    neverDrop?: boolean
    replaceWithFinal?: boolean
  },
): Promise<ModuleContentPagePayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return normalizeModuleContentPagePayload(raw)
}

/** Plan 3.5 — per-provider originality / AI signals for a submission. */
export type OriginalityReportApi = {
  provider: string
  status: string
  similarityPct: number | null
  aiProbability: number | null
  reportUrl: string | null
  reportToken?: string | null
  errorMessage?: string | null
}

/** Plan 3.14 — server-built fallback from stored report JSON + row metadata. */
export type OriginalityReportSummary = {
  provider: string
  similarityPct: number | null
  aiProbability: number | null
  detectedAt?: string | null
  fullReportUnavailable: boolean
  fullReportUnavailableMessage?: string | null
}

function parseOriginalityReports(raw: unknown): OriginalityReportApi[] {
  if (!raw || typeof raw !== 'object') return []
  const reps = (raw as { reports?: unknown }).reports
  if (!Array.isArray(reps)) return []
  const out: OriginalityReportApi[] = []
  for (const row of reps) {
    if (!row || typeof row !== 'object') continue
    const r = row as Record<string, unknown>
    out.push({
      provider: typeof r.provider === 'string' ? r.provider : '',
      status: typeof r.status === 'string' ? r.status : '',
      similarityPct: typeof r.similarityPct === 'number' && Number.isFinite(r.similarityPct) ? r.similarityPct : null,
      aiProbability:
        typeof r.aiProbability === 'number' && Number.isFinite(r.aiProbability) ? r.aiProbability : null,
      reportUrl: typeof r.reportUrl === 'string' ? r.reportUrl : null,
      reportToken: typeof r.reportToken === 'string' ? r.reportToken : null,
      errorMessage: typeof r.errorMessage === 'string' ? r.errorMessage : null,
    })
  }
  return out
}

export async function fetchSubmissionOriginality(
  courseCode: string,
  itemId: string,
  submissionId: string,
): Promise<OriginalityReportApi[] | null> {
  const url = `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/originality`
  const res = await authorizedFetch(url)
  if (res.status === 404) return null
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseOriginalityReports(raw)
}

function parseOriginalityReportSummary(
  o: unknown,
): OriginalityReportSummary | null {
  if (!o || typeof o !== 'object') return null
  const s = o as Record<string, unknown>
  return {
    provider: typeof s.provider === 'string' ? s.provider : '',
    similarityPct: typeof s.similarityPct === 'number' && Number.isFinite(s.similarityPct) ? s.similarityPct : null,
    aiProbability:
      typeof s.aiProbability === 'number' && Number.isFinite(s.aiProbability) ? s.aiProbability : null,
    detectedAt: typeof s.detectedAt === 'string' ? s.detectedAt : null,
    fullReportUnavailable: s.fullReportUnavailable === true,
    fullReportUnavailableMessage:
      typeof s.fullReportUnavailableMessage === 'string' ? s.fullReportUnavailableMessage : null,
  }
}

/** Grader: embed path and/or stored summary (when provider link / token expired). */
export async function fetchSubmissionOriginalityEmbed(
  courseCode: string,
  itemId: string,
  submissionId: string,
): Promise<{ embedUrl: string | null; summary: OriginalityReportSummary | null }> {
  const url = `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/originality/embed-url`
  const res = await authorizedFetch(url)
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const embedUrl = (raw as { embedUrl?: unknown }).embedUrl
  const s = (raw as { summary?: unknown }).summary
  const u = typeof embedUrl === 'string' && embedUrl.trim() ? embedUrl.trim() : null
  return { embedUrl: u, summary: parseOriginalityReportSummary(s) }
}

/** Learner / grader: server summary (visibility rules apply; plan 3.14). */
export async function fetchSubmissionOriginalitySummary(
  courseCode: string,
  itemId: string,
  submissionId: string,
): Promise<OriginalityReportSummary | null> {
  const url = `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/originality/summary`
  const res = await authorizedFetch(url)
  const raw = await parseJson(res)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseOriginalityReportSummary((raw as { summary?: unknown }).summary)
}

/** Plan 14.8 — instructor retry for failed originality scans. */
export async function retrySubmissionOriginality(
  courseCode: string,
  itemId: string,
  submissionId: string,
): Promise<number> {
  const url = `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/originality/retry`
  const res = await authorizedFetch(url, { method: 'POST' })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const n = (raw as { retried?: unknown }).retried
  return typeof n === 'number' && Number.isFinite(n) ? n : 0
}

/** Plan 14.8 — course-level plagiarism workflow settings. */
export type CoursePlagiarismSettings = {
  plagiarismChecksEnabled: boolean
  plagiarismProvider: string | null
  plagiarismAlertThresholdPct: number
}

export async function fetchCoursePlagiarismSettings(
  courseCode: string,
): Promise<CoursePlagiarismSettings | null> {
  const url = `/api/v1/courses/${encodeURIComponent(courseCode)}/plagiarism-settings`
  const res = await authorizedFetch(url)
  const raw = await parseJson(res)
  if (res.status === 404 || res.status === 501) return null
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as Record<string, unknown>
  return {
    plagiarismChecksEnabled: o.plagiarismChecksEnabled === true,
    plagiarismProvider: typeof o.plagiarismProvider === 'string' ? o.plagiarismProvider : null,
    plagiarismAlertThresholdPct:
      typeof o.plagiarismAlertThresholdPct === 'number' && Number.isFinite(o.plagiarismAlertThresholdPct)
        ? o.plagiarismAlertThresholdPct
        : 40,
  }
}

export async function patchCoursePlagiarismSettings(
  courseCode: string,
  body: Partial<CoursePlagiarismSettings>,
): Promise<CoursePlagiarismSettings> {
  const url = `/api/v1/courses/${encodeURIComponent(courseCode)}/plagiarism-settings`
  const res = await authorizedFetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as Record<string, unknown>
  return {
    plagiarismChecksEnabled: o.plagiarismChecksEnabled === true,
    plagiarismProvider: typeof o.plagiarismProvider === 'string' ? o.plagiarismProvider : null,
    plagiarismAlertThresholdPct:
      typeof o.plagiarismAlertThresholdPct === 'number' && Number.isFinite(o.plagiarismAlertThresholdPct)
        ? o.plagiarismAlertThresholdPct
        : 40,
  }
}

/** Plan 3.4 — roster for moderator / grader pickers (course staff only). */
export type CourseEnrollmentRosterRow = {
  id: string
  userId: string
  displayName: string | null
  avatarUrl?: string | null
  role: string
  sectionId?: string | null
  sectionCode?: string | null
  sectionName?: string | null
}

export async function fetchCourseEnrollmentsList(
  courseCode: string,
): Promise<CourseEnrollmentRosterRow[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/enrollments`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const er = (raw as { enrollments?: unknown }).enrollments
  if (!Array.isArray(er)) return []
  const out: CourseEnrollmentRosterRow[] = []
  for (const row of er) {
    if (!row || typeof row !== 'object') continue
    const o = row as Record<string, unknown>
    const id = typeof o.id === 'string' ? o.id : null
    const userId = typeof o.userId === 'string' ? o.userId : null
    const role = typeof o.role === 'string' ? o.role : ''
    if (!id || !userId) continue
    const displayName = typeof o.displayName === 'string' ? o.displayName : null
    const avatarUrl =
      typeof o.avatarUrl === 'string'
        ? o.avatarUrl
        : typeof o.avatar_url === 'string'
          ? o.avatar_url
          : null
    const sectionId =
      typeof o.sectionId === 'string' ? o.sectionId : typeof o.section_id === 'string' ? o.section_id : null
    const sectionCode =
      typeof o.sectionCode === 'string'
        ? o.sectionCode
        : typeof o.section_code === 'string'
          ? o.section_code
          : null
    const sectionName =
      typeof o.sectionName === 'string'
        ? o.sectionName
        : typeof o.section_name === 'string'
          ? o.section_name
          : null
    out.push({ id, userId, displayName, avatarUrl, role, sectionId, sectionCode, sectionName })
  }
  return out
}

export type CourseSection = {
  id: string
  courseId: string
  sectionCode: string
  name?: string | null
  termId?: string | null
  instructorUserId?: string | null
  capacity?: number | null
  meetingInfo?: unknown
  status: string
  createdAt: string
  updatedAt: string
}

export async function fetchCourseSections(courseCode: string): Promise<CourseSection[]> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/sections`)
  const raw = await parseJson(res)
  if (res.status === 404) return []
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const list = (raw as { sections?: unknown }).sections
  if (!Array.isArray(list)) return []
  const out: CourseSection[] = []
  for (const row of list) {
    if (!row || typeof row !== 'object') continue
    const o = row as Record<string, unknown>
    const id = typeof o.id === 'string' ? o.id : null
    const courseId = typeof o.courseId === 'string' ? o.courseId : typeof o.course_id === 'string' ? o.course_id : ''
    const sectionCode =
      typeof o.sectionCode === 'string' ? o.sectionCode : typeof o.section_code === 'string' ? o.section_code : null
    const status = typeof o.status === 'string' ? o.status : 'active'
    const createdAt = typeof o.createdAt === 'string' ? o.createdAt : typeof o.created_at === 'string' ? o.created_at : ''
    const updatedAt = typeof o.updatedAt === 'string' ? o.updatedAt : typeof o.updated_at === 'string' ? o.updated_at : ''
    if (!id || !sectionCode || !createdAt || !updatedAt) continue
    out.push({
      id,
      courseId,
      sectionCode,
      name: typeof o.name === 'string' ? o.name : null,
      termId: typeof o.termId === 'string' ? o.termId : typeof o.term_id === 'string' ? o.term_id : null,
      instructorUserId:
        typeof o.instructorUserId === 'string'
          ? o.instructorUserId
          : typeof o.instructor_user_id === 'string'
            ? o.instructor_user_id
            : null,
      capacity: typeof o.capacity === 'number' && Number.isFinite(o.capacity) ? o.capacity : null,
      meetingInfo: o.meetingInfo ?? o.meeting_info,
      status,
      createdAt,
      updatedAt,
    })
  }
  return out
}

export async function postCourseSection(
  courseCode: string,
  body: { sectionCode: string; name?: string | null },
): Promise<CourseSection> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/sections`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sectionCode: body.sectionCode,
      ...(body.name != null && body.name !== '' ? { name: body.name } : {}),
    }),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as Record<string, unknown>
  const id = typeof o.id === 'string' ? o.id : ''
  const cc =
    typeof o.sectionCode === 'string' ? o.sectionCode : typeof o.section_code === 'string' ? o.section_code : ''
  const createdAt =
    typeof o.createdAt === 'string' ? o.createdAt : typeof o.created_at === 'string' ? o.created_at : ''
  const updatedAt =
    typeof o.updatedAt === 'string' ? o.updatedAt : typeof o.updated_at === 'string' ? o.updated_at : ''
  if (!id || !cc || !createdAt || !updatedAt) throw new Error('Invalid API response (postCourseSection)')
  return {
    id,
    courseId: typeof o.courseId === 'string' ? o.courseId : typeof o.course_id === 'string' ? o.course_id : '',
    sectionCode: cc,
    name: typeof o.name === 'string' ? o.name : null,
    termId: typeof o.termId === 'string' ? o.termId : typeof o.term_id === 'string' ? o.term_id : null,
    instructorUserId:
      typeof o.instructorUserId === 'string'
        ? o.instructorUserId
        : typeof o.instructor_user_id === 'string'
          ? o.instructor_user_id
          : null,
    capacity: typeof o.capacity === 'number' && Number.isFinite(o.capacity) ? o.capacity : null,
    meetingInfo: o.meetingInfo ?? o.meeting_info,
    status: typeof o.status === 'string' ? o.status : 'active',
    createdAt,
    updatedAt,
  }
}

export async function patchEnrollmentSection(enrollmentId: string, sectionId: string): Promise<void> {
  const res = await authorizedFetch(`/api/v1/enrollments/${encodeURIComponent(enrollmentId)}/section`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sectionId }),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
}

export async function patchCourseSection(
  courseCode: string,
  sectionId: string,
  body: { status?: 'active' | 'cancelled' | 'archived' },
): Promise<CourseSection> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/sections/${encodeURIComponent(sectionId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as Record<string, unknown>
  const id = typeof o.id === 'string' ? o.id : sectionId
  const cc =
    typeof o.sectionCode === 'string' ? o.sectionCode : typeof o.section_code === 'string' ? o.section_code : ''
  return {
    id,
    courseId: typeof o.courseId === 'string' ? o.courseId : '',
    sectionCode: cc,
    name: typeof o.name === 'string' ? o.name : null,
    status: typeof o.status === 'string' ? o.status : 'active',
    createdAt: typeof o.createdAt === 'string' ? o.createdAt : '',
    updatedAt: typeof o.updatedAt === 'string' ? o.updatedAt : '',
  }
}

export async function deleteCourseSection(courseCode: string, sectionId: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/sections/${encodeURIComponent(sectionId)}`,
    { method: 'DELETE' },
  )
  if (res.ok || res.status === 204) return
  const raw = await parseJson(res)
  throw new Error(readApiErrorMessage(raw))
}

export async function putSectionAssignmentOverride(
  sectionId: string,
  itemId: string,
  body: { dueAt?: string | null; availableFrom?: string | null; availableUntil?: string | null },
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/sections/${encodeURIComponent(sectionId)}/overrides/${encodeURIComponent(itemId)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
}

export type AssignToTargetType = 'everyone' | 'section' | 'group' | 'student'

export type AssignToTarget = {
  id: string
  targetType: AssignToTargetType
  targetId: string | null
  dueAt: string | null
  availableFrom: string | null
  availableUntil: string | null
  createdAt: string
}

export type AssignToTargetWrite = {
  targetType: AssignToTargetType
  targetId?: string | null
  dueAt?: string | null
  availableFrom?: string | null
  availableUntil?: string | null
}

function readAssignToTarget(row: unknown): AssignToTarget | null {
  if (!row || typeof row !== 'object') return null
  const o = row as Record<string, unknown>
  const id = typeof o.id === 'string' ? o.id : null
  const targetType = typeof o.targetType === 'string' ? (o.targetType as AssignToTargetType) : null
  if (!id || !targetType) return null
  return {
    id,
    targetType,
    targetId: typeof o.targetId === 'string' ? o.targetId : null,
    dueAt: typeof o.dueAt === 'string' ? o.dueAt : null,
    availableFrom: typeof o.availableFrom === 'string' ? o.availableFrom : null,
    availableUntil: typeof o.availableUntil === 'string' ? o.availableUntil : null,
    createdAt: typeof o.createdAt === 'string' ? o.createdAt : '',
  }
}

function readAssignToResponse(raw: unknown): { targets: AssignToTarget[]; orphaned: boolean } {
  const o = (raw ?? {}) as Record<string, unknown>
  const list = Array.isArray(o.targets) ? o.targets : []
  const targets = list.map(readAssignToTarget).filter((t): t is AssignToTarget => t !== null)
  return { targets, orphaned: o.orphaned === true }
}

export async function fetchAssignToTargets(
  courseCode: string,
  itemId: string,
): Promise<{ targets: AssignToTarget[]; orphaned: boolean }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/items/${encodeURIComponent(itemId)}/overrides`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return readAssignToResponse(raw)
}

export async function putAssignToTargets(
  courseCode: string,
  itemId: string,
  targets: AssignToTargetWrite[],
): Promise<{ targets: AssignToTarget[]; orphaned: boolean }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/items/${encodeURIComponent(itemId)}/overrides`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targets }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return readAssignToResponse(raw)
}

export async function bulkExtendAssignToDueDate(
  courseCode: string,
  itemId: string,
  enrollmentIds: string[],
  dueAt: string,
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/items/${encodeURIComponent(itemId)}/overrides/bulk-extend`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enrollmentIds, dueAt }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
}

export type ModerationProvisionalGrade = {
  submissionId: string
  graderId: string
  graderName?: string
  score: number
  submittedAt: string | null
}

export async function fetchProvisionalGrades(
  courseCode: string,
  itemId: string,
): Promise<ModerationProvisionalGrade[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/provisional-grades`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const list = (raw as { provisionalGrades?: unknown }).provisionalGrades
  if (!Array.isArray(list)) return []
  const out: ModerationProvisionalGrade[] = []
  for (const row of list) {
    if (!row || typeof row !== 'object') continue
    const o = row as Record<string, unknown>
    const submissionId = typeof o.submissionId === 'string' ? o.submissionId : null
    const graderId = typeof o.graderId === 'string' ? o.graderId : null
    const score = typeof o.score === 'number' && Number.isFinite(o.score) ? o.score : NaN
    if (!submissionId || !graderId || !Number.isFinite(score)) continue
    const submittedAt = typeof o.submittedAt === 'string' ? o.submittedAt : null
    out.push({ submissionId, graderId, score, submittedAt })
  }
  return out
}

export async function postProvisionalGrade(
  courseCode: string,
  itemId: string,
  submissionId: string,
  body: { score: number },
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/provisional-grades`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ score: body.score }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
}

export type ModerationReconciliationRow = {
  submissionId: string
  studentUserId: string
  studentName?: string
  submissionLabel?: string
  provisional: ModerationProvisionalGrade[]
  flagged: boolean
  pointsWorth: number | null
  finalScore: number | null
  reconciliationSource: string | null
}

export async function fetchModerationReconciliation(
  courseCode: string,
  itemId: string,
): Promise<{ rows: ModerationReconciliationRow[]; unreconciledFlaggedCount: number }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/reconciliation`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const rowsRaw = (raw as { rows?: unknown }).rows
  const rows: ModerationReconciliationRow[] = []
  if (Array.isArray(rowsRaw)) {
    for (const row of rowsRaw) {
      if (!row || typeof row !== 'object') continue
      const o = row as Record<string, unknown>
      const submissionId = typeof o.submissionId === 'string' ? o.submissionId : null
      const studentUserId = typeof o.studentUserId === 'string' ? o.studentUserId : null
      if (!submissionId || !studentUserId) continue
      const provisional: ModerationProvisionalGrade[] = []
      const pv = o.provisional
      if (Array.isArray(pv)) {
        for (const p of pv) {
          if (!p || typeof p !== 'object') continue
          const pr = p as Record<string, unknown>
          const sid = typeof pr.submissionId === 'string' ? pr.submissionId : null
          const gid = typeof pr.graderId === 'string' ? pr.graderId : null
          const sc = typeof pr.score === 'number' && Number.isFinite(pr.score) ? pr.score : NaN
          if (!sid || !gid || !Number.isFinite(sc)) continue
          const graderName = typeof pr.graderName === 'string' ? pr.graderName : undefined
          provisional.push({
            submissionId: sid,
            graderId: gid,
            graderName,
            score: sc,
            submittedAt: typeof pr.submittedAt === 'string' ? pr.submittedAt : null,
          })
        }
      }
      const studentName = typeof o.studentName === 'string' ? o.studentName : undefined
      const submissionLabel = typeof o.submissionLabel === 'string' ? o.submissionLabel : undefined
      rows.push({
        submissionId,
        studentUserId,
        studentName,
        submissionLabel,
        provisional,
        flagged: Boolean(o.flagged),
        pointsWorth: typeof o.pointsWorth === 'number' ? o.pointsWorth : null,
        finalScore: typeof o.finalScore === 'number' && Number.isFinite(o.finalScore) ? o.finalScore : null,
        reconciliationSource:
          typeof o.reconciliationSource === 'string' ? o.reconciliationSource : null,
      })
    }
  }
  const rawObj = raw as Record<string, unknown>
  const ufc = rawObj.unreconciledFlaggedCount
  const unreconciledFlaggedCount =
    typeof ufc === 'number' && Number.isFinite(ufc) ? ufc : 0
  return { rows, unreconciledFlaggedCount }
}

export async function postModerationReconcile(
  courseCode: string,
  itemId: string,
  submissionId: string,
  body: {
    action: 'accept_grader' | 'average' | 'override' | 'single'
    graderId?: string
    overrideScore?: number
  },
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/reconcile`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
}

/** POST `/assignments/:itemId/generate-rubric` — AI draft rubric (not persisted until assignment save). */
export async function generateAssignmentRubric(
  courseCode: string,
  itemId: string,
  body: { prompt: string; assignmentMarkdown: string },
): Promise<{ rubric: RubricDefinition }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/generate-rubric`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: body.prompt, assignmentMarkdown: body.assignmentMarkdown }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { rubric?: unknown }
  const rubric = parseRubricDefinition(o.rubric)
  if (!rubric) throw new Error('The AI did not return a usable rubric.')
  return { rubric }
}

/** Matches server `AppRole` for course-scoped roles dropdown (course creator only). */
export type CourseScopedAppRole = {
  id: string
  name: string
  description: string
  scope: string
  createdAt: string
}

export type SyllabusSection = {
  id: string
  heading: string
  markdown: string
}

export type CourseSyllabusPayload = {
  sections: SyllabusSection[]
  updatedAt: string
  requireSyllabusAcceptance: boolean
  /** Present when the viewer must acknowledge before using the course (students). */
  syllabusAcceptancePending?: boolean
}

export type SyllabusAcceptanceStatus = {
  requireSyllabusAcceptance: boolean
  hasAcceptedSyllabus: boolean
}

export async function fetchCourseSyllabus(courseCode: string): Promise<CourseSyllabusPayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/syllabus`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchCourseSyllabus', courseSyllabusPayloadSchema, raw)
}

export async function fetchSyllabusAcceptanceStatus(
  courseCode: string,
): Promise<SyllabusAcceptanceStatus> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/syllabus/acceptance-status`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchSyllabusAcceptanceStatus', syllabusAcceptanceStatusSchema, raw)
}

export async function postSyllabusAccept(courseCode: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/syllabus/accept`,
    { method: 'POST' },
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
}

export async function patchCourseSyllabus(
  courseCode: string,
  body: { sections: SyllabusSection[]; requireSyllabusAcceptance: boolean },
): Promise<CourseSyllabusPayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/syllabus`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('patchCourseSyllabus', courseSyllabusPayloadSchema, raw)
}

export async function generateSyllabusSectionMarkdown(
  courseCode: string,
  body: {
    instructions: string
    sectionHeading?: string
    existingMarkdown?: string
  },
): Promise<{ markdown: string }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/syllabus/generate-section`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        instructions: body.instructions,
        sectionHeading: body.sectionHeading ?? '',
        existingMarkdown: body.existingMarkdown ?? '',
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('generateSyllabusSectionMarkdown', generatedSyllabusSectionMarkdownSchema, raw)
}

export type DraftContentPageTool = {
  toolId: string
  config: Record<string, unknown>
}

export type DraftContentPageSection = {
  heading: string
  markdown: string
  tools?: DraftContentPageTool[]
}

/** POST `/content-pages/{itemId}/build-with-ai` — AI draft sections (not persisted). */
export async function buildContentPageWithAi(
  courseCode: string,
  itemId: string,
  body: {
    prompt: string
    existingMarkdown?: string
    includeTools?: boolean
    allowedToolIds?: string[]
  },
): Promise<{ sections: DraftContentPageSection[] }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/content-pages/${encodeURIComponent(itemId)}/build-with-ai`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: body.prompt,
        existingMarkdown: body.existingMarkdown ?? '',
        ...(body.includeTools !== undefined ? { includeTools: body.includeTools } : {}),
        ...(body.allowedToolIds !== undefined ? { allowedToolIds: body.allowedToolIds } : {}),
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const parsed = parseApiResponse('buildContentPageWithAi', buildContentPageWithAiResponseSchema, raw)
  return {
    sections: parsed.sections.map((s) => ({
      heading: s.heading,
      markdown: s.markdown,
      tools: s.tools?.map((t) => ({
        toolId: t.toolId,
        config: (t.config ?? {}) as Record<string, unknown>,
      })),
    })),
  }
}

/** POST `/quizzes/{itemId}/build-intro-with-ai` — AI draft quiz intro sections (not persisted). */
export async function buildQuizIntroWithAi(
  courseCode: string,
  itemId: string,
  body: { prompt: string; existingMarkdown?: string },
): Promise<{ sections: DraftContentPageSection[] }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/build-intro-with-ai`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: body.prompt,
        existingMarkdown: body.existingMarkdown ?? '',
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('buildQuizIntroWithAi', buildContentPageWithAiResponseSchema, raw)
}

/** Plan 19.2 — AI lesson generator input. */
export type LessonGeneratorInput = {
  learningObjective: string
  gradeLevel: string
  subject: string
  durationMinutes?: number
  standardsCode?: string
  differentiationLevels?: string[]
}

export type LessonProvenance = {
  generated_by: string
  model_id: string
  generation_ts: string
}

export type LessonComponentSlot = {
  key: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  error?: string | null
  content?: Record<string, unknown> | null
  provenance?: LessonProvenance | null
}

export type LessonPackage = {
  jobId: string
  status: string
  components: LessonComponentSlot[]
  standardsDisclaimer?: string | null
}

function parseLessonPackage(raw: unknown): LessonPackage {
  const o = raw as Record<string, unknown>
  const components = Array.isArray(o.components) ? o.components : []
  return {
    jobId: String(o.jobId ?? o.job_id ?? ''),
    status: String(o.status ?? 'pending'),
    components: components.map((c) => {
      const row = c as Record<string, unknown>
      const prov = row.provenance as Record<string, unknown> | null | undefined
      return {
        key: String(row.key ?? ''),
        status: (row.status as LessonComponentSlot['status']) ?? 'pending',
        error: row.error != null ? String(row.error) : null,
        content: (row.content as Record<string, unknown>) ?? null,
        provenance: prov
          ? {
              generated_by: String(prov.generated_by ?? prov.generatedBy ?? ''),
              model_id: String(prov.model_id ?? prov.modelId ?? ''),
              generation_ts: String(prov.generation_ts ?? prov.generationTs ?? ''),
            }
          : null,
      }
    }),
    standardsDisclaimer:
      o.standardsDisclaimer != null
        ? String(o.standardsDisclaimer)
        : o.standards_disclaimer != null
          ? String(o.standards_disclaimer)
          : null,
  }
}

/** POST lesson-generator — queues async generation job. */
export async function startLessonGeneration(
  courseCode: string,
  body: LessonGeneratorInput,
): Promise<{ jobId: string }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/lesson-generator`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        learning_objective: body.learningObjective,
        grade_level: body.gradeLevel,
        subject: body.subject,
        duration_minutes: body.durationMinutes,
        standards_code: body.standardsCode,
        differentiation_levels: body.differentiationLevels,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { job_id?: string; jobId?: string }
  const jobId = o.job_id ?? o.jobId
  if (!jobId) throw new Error('Missing job id.')
  return { jobId: String(jobId) }
}

/** GET lesson-generator job status and components. */
export async function fetchLessonGeneratorJob(
  courseCode: string,
  jobId: string,
): Promise<LessonPackage> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/lesson-generator/${encodeURIComponent(jobId)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseLessonPackage(raw)
}

/** POST regenerate-component — re-run one component. */
export async function regenerateLessonComponent(
  courseCode: string,
  jobId: string,
  component: string,
): Promise<LessonPackage> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/lesson-generator/${encodeURIComponent(jobId)}/regenerate-component`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ component }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseLessonPackage(raw)
}

/** POST save-to-course — creates draft module with accepted assets. */
export async function saveLessonPackageToCourse(
  courseCode: string,
  jobId: string,
  body: {
    acceptedComponents: string[]
    moduleTitle?: string
    componentEdits?: Record<string, unknown>
  },
): Promise<{ moduleId: string }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/lesson-generator/${encodeURIComponent(jobId)}/save-to-course`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accepted_components: body.acceptedComponents,
        module_title: body.moduleTitle,
        component_edits: body.componentEdits,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { module_id?: string; moduleId?: string }
  const moduleId = o.module_id ?? o.moduleId
  if (!moduleId) throw new Error('Missing module id.')
  return { moduleId: String(moduleId) }
}

export async function fetchCourseGradingSettings(courseCode: string): Promise<CourseGradingSettings> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/grading`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseCourseGradingSettings(raw)
}

export async function putCourseGradingSettings(
  courseCode: string,
  body: {
    gradingScale: string
    assignmentGroups: {
      id?: string
      name: string
      sortOrder: number
      weightPercent: number
      dropLowest?: number
      dropHighest?: number
      replaceLowestWithFinal?: boolean
    }[]
    sbgEnabled?: boolean
    sbgProficiencyScaleJson?: unknown | null
    sbgAggregationRule?: string
  },
): Promise<CourseGradingSettings> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/grading`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      gradingScale: body.gradingScale,
      assignmentGroups: body.assignmentGroups,
      ...(body.sbgEnabled !== undefined ? { sbgEnabled: body.sbgEnabled } : {}),
      ...(body.sbgProficiencyScaleJson !== undefined
        ? { sbgProficiencyScaleJson: body.sbgProficiencyScaleJson }
        : {}),
      ...(body.sbgAggregationRule !== undefined
        ? { sbgAggregationRule: body.sbgAggregationRule }
        : {}),
    }),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseCourseGradingSettings(raw)
}

/** Plan 3.7 — SBG matrix for instructors. */
export type SbgStandardsGradebookResponse = {
  standards: { id: string; externalId: string | null; description: string; position: number }[]
  students: { userId: string; displayLabel: string }[]
  proficiencies: { studentUserId: string; standardId: string; levelLabel: string }[]
}

export async function fetchSbgStandardsGradebook(
  courseCode: string,
): Promise<SbgStandardsGradebookResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/standards-gradebook`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as SbgStandardsGradebookResponse
}

export async function importSbgStandardsCsv(courseCode: string, csv: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/standards/import`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'text/csv' },
      body: csv,
    },
  )
  if (res.status === 204) return
  const raw = await parseJson(res)
  throw new Error(readApiErrorMessage(raw))
}

export type SbgStandard = {
  id: string
  externalId: string | null
  description: string
  subject: string | null
  gradeLevel: string | null
  position: number
}

export async function fetchSbgStandardsList(courseCode: string): Promise<SbgStandard[]> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/standards`)
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { standards?: SbgStandard[] }
  return o.standards ?? []
}

export async function putSbgItemAlignments(
  courseCode: string,
  itemId: string,
  alignments: { standardId: string; alignableType: string; alignableId: string; weight?: number }[],
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/module-items/${encodeURIComponent(itemId)}/sbg-alignments`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ alignments }),
    },
  )
  if (res.status === 204) return
  const raw = await parseJson(res)
  throw new Error(readApiErrorMessage(raw))
}

export type CourseGradingSchemeRecord = {
  id: string
  name: string
  type: string
  scaleJson: unknown
}

export async function fetchCourseGradingScheme(
  courseCode: string,
): Promise<{ scheme: CourseGradingSchemeRecord | null }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/grading-scheme`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = parseApiResponse('fetchCourseGradingScheme', courseGradingSchemeEnvelopeSchema, raw)
  return { scheme: body.scheme ?? null }
}

export async function putCourseGradingScheme(
  courseCode: string,
  body: { name?: string; type: string; scaleJson?: unknown },
): Promise<{ scheme: CourseGradingSchemeRecord | null }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/grading-scheme`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(body.name != null ? { name: body.name } : {}),
        type: body.type,
        ...(body.scaleJson !== undefined ? { scaleJson: body.scaleJson } : {}),
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const out = parseApiResponse('putCourseGradingScheme', courseGradingSchemeEnvelopeSchema, raw)
  return { scheme: out.scheme ?? null }
}

/** GET `/outcomes` — learning outcomes, evidence links, and class-level progress. */
export type CourseOutcomeLinkProgress = {
  avgScorePercent: number | null
  gradedLearners: number
  enrolledLearners: number
}

/** Must match server `course_outcome_links` check constraint. */
export const OUTCOME_MEASUREMENT_LEVEL_IDS = [
  'diagnostic',
  'formative',
  'summative',
  'performance',
] as const
export type OutcomeMeasurementLevelId = (typeof OUTCOME_MEASUREMENT_LEVEL_IDS)[number]

export const OUTCOME_INTENSITY_LEVEL_IDS = ['low', 'medium', 'high'] as const
export type OutcomeIntensityLevelId = (typeof OUTCOME_INTENSITY_LEVEL_IDS)[number]

export type CourseOutcomeLink = {
  id: string
  subOutcomeId?: string | null
  structureItemId: string
  targetKind: 'assignment' | 'quiz' | 'quiz_question'
  quizQuestionId: string
  measurementLevel: OutcomeMeasurementLevelId | string
  intensityLevel: OutcomeIntensityLevelId | string
  itemTitle: string
  itemKind: string
  progress: CourseOutcomeLinkProgress
}

export type CourseOutcome = {
  id: string
  title: string
  description: string
  sortOrder: number
  rollupAvgScorePercent: number | null
  links: CourseOutcomeLink[]
}

export type CourseOutcomesListResponse = {
  enrolledLearners: number
  outcomes: CourseOutcome[]
}

export async function fetchCourseOutcomes(courseCode: string): Promise<CourseOutcomesListResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/outcomes`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchCourseOutcomes', courseOutcomesListResponseSchema, raw)
}

export type DraftCourseOutcome = {
  title: string
  description: string
}

/** POST `/outcomes/extract-from-syllabus` — AI draft outcomes from the course syllabus (not persisted). */
export async function extractCourseOutcomesFromSyllabus(
  courseCode: string,
): Promise<{ outcomes: DraftCourseOutcome[] }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/outcomes/extract-from-syllabus`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse(
    'extractCourseOutcomesFromSyllabus',
    extractCourseOutcomesFromSyllabusResponseSchema,
    raw,
  )
}

export type QuizOutcomeLinkSuggestion = {
  targetKind: 'quiz' | 'quiz_question'
  quizQuestionId: string
  outcomeId: string
  measurementLevel: string
  intensityLevel: string
  rationale: string
}

/** POST `/quizzes/{itemId}/suggest-outcome-links` — AI draft mappings (not persisted). */
export async function suggestQuizOutcomeLinks(
  courseCode: string,
  itemId: string,
  body?: { questions?: { id: string; prompt: string }[] },
): Promise<{ suggestions: QuizOutcomeLinkSuggestion[] }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/suggest-outcome-links`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse(
    'suggestQuizOutcomeLinks',
    suggestQuizOutcomeLinksResponseSchema,
    raw,
  )
}

export type CourseOutcomeSubOutcome = {
  id: string
  outcomeId: string
  title: string
  description: string
  sortOrder: number
}

export async function createCourseOutcomeSubOutcome(
  courseCode: string,
  outcomeId: string,
  body: { title: string; description?: string },
): Promise<CourseOutcomeSubOutcome> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/outcomes/${encodeURIComponent(outcomeId)}/sub-outcomes`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: body.title, description: body.description ?? '' }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('createCourseOutcomeSubOutcome', courseOutcomeSubOutcomeSchema, raw)
}

export async function createCourseOutcome(
  courseCode: string,
  body: { title: string; description?: string },
): Promise<CourseOutcome> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/outcomes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: body.title, description: body.description ?? '' }),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('createCourseOutcome', courseOutcomeSchema, raw)
}

export async function patchCourseOutcome(
  courseCode: string,
  outcomeId: string,
  body: { title?: string; description?: string; moduleStructureItemId?: string | null },
): Promise<CourseOutcome> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/outcomes/${encodeURIComponent(outcomeId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('patchCourseOutcome', courseOutcomeSchema, raw)
}

export async function deleteCourseOutcome(courseCode: string, outcomeId: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/outcomes/${encodeURIComponent(outcomeId)}`,
    { method: 'DELETE' },
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
}

export async function addCourseOutcomeLink(
  courseCode: string,
  outcomeId: string,
  body: {
    structureItemId: string
    targetKind: string
    quizQuestionId?: string
    measurementLevel?: string
    intensityLevel?: string
    subOutcomeId?: string
  },
): Promise<CourseOutcomeLink> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/outcomes/${encodeURIComponent(outcomeId)}/links`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('addCourseOutcomeLink', courseOutcomeLinkSchema, raw)
}

export async function deleteCourseOutcomeLink(
  courseCode: string,
  outcomeId: string,
  linkId: string,
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/outcomes/${encodeURIComponent(outcomeId)}/links/${encodeURIComponent(linkId)}`,
    { method: 'DELETE' },
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
}

export async function patchCourseStructureItemAssignmentGroup(
  courseCode: string,
  itemId: string,
  assignmentGroupId: string | null,
): Promise<CourseStructureItem> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/items/${encodeURIComponent(itemId)}/assignment-group`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignmentGroupId }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

export async function fetchCourseScopedRoles(courseCode: string): Promise<CourseScopedAppRole[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/course-scoped-roles`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const data = parseApiResponse('fetchCourseScopedRoles', courseScopedRolesResponseSchema, raw)
  return data.roles ?? []
}

/** Server: `user.user_audit` via POST `/course-context` (benign path for LMS state). */
export type CourseContextKind =
  | 'course_visit'
  | 'content_open'
  | 'content_leave'
  | 'equation_inserted'
  | 'equation_editor_open'

export async function postCourseContext(
  courseCode: string,
  body: { kind: CourseContextKind; structureItemId?: string },
  options?: { keepalive?: boolean },
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/course-context`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: body.kind,
        ...(body.structureItemId != null ? { structureItemId: body.structureItemId } : {}),
      }),
      keepalive: options?.keepalive ?? false,
    },
  )
  if (!res.ok) {
    const raw = await res.json().catch(() => ({}))
    throw new Error(readApiErrorMessage(raw))
  }
}

export type CourseBundleImportMode = 'erase' | 'mergeAdd' | 'overwrite'

/** Full course export from `GET /api/v1/courses/:courseCode/export`. */
export type CourseExportBundle = Record<string, unknown>

export async function fetchCourseExport(courseCode: string): Promise<CourseExportBundle> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/export`)
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('fetchCourseExport', courseExportBundleSchema, raw)
}

export async function postCourseImport(
  courseCode: string,
  body: { mode: CourseBundleImportMode; export: CourseExportBundle },
): Promise<void> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const raw = await res.json().catch(() => ({}))
    throw new Error(readApiErrorMessage(raw))
  }
}

export type CanvasCourseListItem = {
  id: number
  name: string
  courseCode?: string
  workflowState?: string
  termName?: string
  termStartDate?: string
  termEndDate?: string
}

/** POST /api/v1/integrations/canvas/courses — list teacher courses from Canvas (token not stored). */
export async function fetchCanvasCourses(body: {
  canvasBaseUrl: string
  accessToken: string
}): Promise<CanvasCourseListItem[]> {
  const res = await authorizedFetch('/api/v1/integrations/canvas/courses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      canvasBaseUrl: body.canvasBaseUrl.trim(),
      accessToken: body.accessToken.trim(),
    }),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const data = raw as { courses?: CanvasCourseListItem[] }
  return data.courses ?? []
}

/** Mirrors server `CanvasImportInclude`; all default true when omitted. */
export type CanvasImportInclude = {
  modules: boolean
  assignments: boolean
  quizzes: boolean
  enrollments: boolean
  grades: boolean
  settings: boolean
  files: boolean
  announcements: boolean
}

export const CANVAS_IMPORT_INCLUDE_ALL: CanvasImportInclude = {
  modules: true,
  assignments: true,
  quizzes: true,
  enrollments: true,
  grades: true,
  settings: true,
  files: true,
  announcements: true,
}

export type PostCourseImportCanvasBody = {
  mode: CourseBundleImportMode
  canvasBaseUrl: string
  canvasCourseId: string
  accessToken: string
  /** When omitted, every category is imported (server default). */
  include?: CanvasImportInclude
  /** Enable pushing grades back to Canvas when grading (off by default). */
  canvasGradeSyncEnabled?: boolean
}

export const CANVAS_IMPORT_CANCELLED_MESSAGE = 'Import cancelled.'

function courseCanvasImportWebSocketUrl(jobId: string): string | null {
  if (!getAccessToken()) return null
  const base = apiBaseUrl()
  const u = new URL(base)
  u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${u.origin}/api/v1/ws/canvas-import/${encodeURIComponent(jobId)}`
}

export type CanvasImportQueuedResponse = {
  jobId: string
  message: string
}

/**
 * Queues a Canvas import on the server (RabbitMQ) and streams progress over a job WebSocket.
 * The Canvas token is sent once and is not stored.
 */
export async function postCourseImportCanvas(
  courseCode: string,
  body: PostCourseImportCanvasBody,
  onProgress?: (message: string) => void,
  options?: { signal?: AbortSignal; onCoursesUpdated?: () => void },
): Promise<void> {
  const authToken = getAccessToken()
  if (!authToken) {
    throw new Error('Sign in to import from Canvas.')
  }

  const signal = options?.signal
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/import/canvas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: body.mode,
      canvasBaseUrl: body.canvasBaseUrl,
      canvasCourseId: body.canvasCourseId,
      accessToken: body.accessToken,
      include: body.include ?? CANVAS_IMPORT_INCLUDE_ALL,
      ...(body.canvasGradeSyncEnabled ? { canvasGradeSyncEnabled: true } : {}),
    }),
    signal,
  })
  const raw = await parseJson(res)
  if (!res.ok) {
    throw new Error(readApiErrorMessage(raw))
  }
  const queued = raw as CanvasImportQueuedResponse
  if (!queued.jobId?.trim()) {
    throw new Error('Server did not return an import job id.')
  }
  onProgress?.(queued.message || 'Canvas import queued.')

  const url = courseCanvasImportWebSocketUrl(queued.jobId)
  if (!url) {
    throw new Error('Sign in to import from Canvas.')
  }

  await new Promise<void>((resolve, reject) => {
    const ws = new WebSocket(url)
    let settled = false
    let aborted = false

    const fail = (msg: string) => {
      if (settled) return
      settled = true
      reject(new Error(msg))
    }

    const onAbort = () => {
      aborted = true
      if (settled) return
      settled = true
      ws.close()
      reject(new Error(CANVAS_IMPORT_CANCELLED_MESSAGE))
    }

    signal?.addEventListener('abort', onAbort, { once: true })

    ws.onopen = () => {
      if (signal?.aborted) {
        onAbort()
        return
      }
      ws.send(JSON.stringify({ authToken }))
    }

    ws.onmessage = (ev) => {
      let rawMsg: unknown
      try {
        rawMsg = JSON.parse(String(ev.data))
      } catch {
        fail('Unexpected message from server.')
        ws.close()
        return
      }
      const o = rawMsg as { type?: string; message?: string }
      if (o.type === 'progress' && typeof o.message === 'string') {
        onProgress?.(o.message)
        return
      }
      if (o.type === 'complete' || o.type === 'courses_updated') {
        options?.onCoursesUpdated?.()
        if (!settled) {
          settled = true
          ws.close()
          resolve()
        }
        return
      }
      if (o.type === 'error') {
        fail(typeof o.message === 'string' ? o.message : 'Canvas import failed.')
        ws.close()
      }
    }

    ws.onerror = () => {
      fail('Connection error during Canvas import.')
    }

    ws.onclose = () => {
      if (!settled && !aborted) {
        fail('Connection closed before import finished.')
      }
    }
  })
}

export type SubmissionAttachmentApi = {
  fileId: string
  filename: string
  mimeType: string
  contentPath: string
}

/** Row from `/assignments/:itemId/submissions` (plan 3.1). */
export type ModuleAssignmentSubmissionApi = {
  /** Omitted for enrolled students who have not submitted yet. */
  id?: string
  /** Omitted when blind grading hides student identity (plan 3.3). */
  submittedBy?: string
  /** Human-readable submitter name when identities are visible. */
  submittedByDisplayName?: string
  /** Set when blind grading is active (plan 3.3). */
  blindLabel?: string
  attachmentFileId: string | null
  attachments?: SubmissionAttachmentApi[]
  submittedAt?: string
  updatedAt?: string
  attachmentContentPath?: string | null
  attachmentMimeType?: string | null
  attachmentFilename?: string | null
  /** Typed online text-entry body (GA-M2). */
  bodyText?: string | null
  /** Plan 3.13 */
  resubmissionRequested?: boolean
  revisionDueAt?: string | null
  revisionFeedback?: string | null
  versionNumber?: number
  isGraded?: boolean
}

/** One version from `/submissions/:id/versions` (plan 3.13). */
export type SubmissionVersionApi = {
  versionNumber: number
  submittedAt: string
  attachmentFileId: string | null
  attachmentContentPath?: string | null
  attachmentMimeType?: string | null
  attachmentFilename?: string | null
}

export type SubmissionAnnotationApi = {
  id: string
  submissionId: string
  annotatorId: string
  clientId: string
  page: number
  toolType: string
  colour: string
  coordsJson: unknown
  body?: string | null
  createdAt: string
  updatedAt: string
}

export async function fetchModuleAssignmentMySubmission(
  courseCode: string,
  itemId: string,
): Promise<ModuleAssignmentSubmissionApi | null> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/mine`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { submission?: ModuleAssignmentSubmissionApi | null }
  if (o.submission == null || o.submission === undefined) return null
  return o.submission
}

/** POST `/assignments/:itemId/reveal-identities` — course creator only (plan 3.3). */
export async function revealModuleAssignmentIdentities(
  courseCode: string,
  itemId: string,
  opts?: { force?: boolean },
): Promise<{ ok: boolean; identitiesRevealedAt: string; alreadyRevealed?: boolean }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/reveal-identities`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ force: opts?.force ?? false }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as {
    ok?: boolean
    identitiesRevealedAt?: string
    alreadyRevealed?: boolean
  }
  if (!o.ok || typeof o.identitiesRevealedAt !== 'string') {
    throw new Error('Unexpected response when revealing identities.')
  }
  return {
    ok: true,
    identitiesRevealedAt: o.identitiesRevealedAt,
    alreadyRevealed: o.alreadyRevealed === true,
  }
}

export type GradingBacklogItemApi = {
  itemId?: string
  itemType?: 'assignment' | 'quiz'
  assignmentId: string
  assignmentTitle: string
  ungradedCount: number
}

export async function fetchCourseGradingBacklog(courseCode: string): Promise<GradingBacklogItemApi[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/grading-backlog`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { items?: GradingBacklogItemApi[] }
  return Array.isArray(o.items) ? o.items : []
}

export async function fetchModuleAssignmentSubmissions(
  courseCode: string,
  itemId: string,
  opts?: { graded?: 'all' | 'graded' | 'ungraded' },
): Promise<ModuleAssignmentSubmissionApi[]> {
  const q =
    opts?.graded && opts.graded !== 'all' ? `?graded=${encodeURIComponent(opts.graded)}` : ''
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions${q}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { submissions?: ModuleAssignmentSubmissionApi[] }
  return Array.isArray(o.submissions) ? o.submissions : []
}

/** Grade for one submission (`GET/PUT .../submissions/:id/grade`). */
export type GradeCommentApi = {
  id?: string
  userId?: string | null
  displayName?: string | null
  avatarUrl?: string | null
  body: string
  createdAt?: string | null
  source?: string | null
}

export type SubmissionGradeApi = {
  submissionId?: string
  studentUserId?: string
  pointsEarned?: number
  maxPoints?: number | null
  rubricScores?: Record<string, number>
  instructorComment?: string | null
  comments?: GradeCommentApi[]
  posted?: boolean
  excused?: boolean
  gradedByAi?: boolean
  /** True when the grade was pushed to Canvas successfully. */
  syncedToCanvas?: boolean
}

function parseGradeComments(raw: unknown): GradeCommentApi[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const out: GradeCommentApi[] = []
  for (const row of raw) {
    if (!row || typeof row !== 'object') continue
    const o = row as Record<string, unknown>
    const body = typeof o.body === 'string' ? o.body.trim() : ''
    if (!body) continue
    out.push({
      id: typeof o.id === 'string' ? o.id : undefined,
      userId:
        typeof o.userId === 'string'
          ? o.userId
          : typeof o.user_id === 'string'
            ? o.user_id
            : null,
      displayName:
        typeof o.displayName === 'string'
          ? o.displayName
          : typeof o.display_name === 'string'
            ? o.display_name
            : null,
      avatarUrl:
        typeof o.avatarUrl === 'string'
          ? o.avatarUrl
          : typeof o.avatar_url === 'string'
            ? o.avatar_url
            : null,
      body,
      createdAt:
        typeof o.createdAt === 'string'
          ? o.createdAt
          : typeof o.created_at === 'string'
            ? o.created_at
            : null,
      source: typeof o.source === 'string' ? o.source : null,
    })
  }
  return out.length ? out : undefined
}

function normalizeSubmissionGradeApi(raw: SubmissionGradeApi): SubmissionGradeApi {
  const comments = parseGradeComments((raw as { comments?: unknown }).comments)
  return comments ? { ...raw, comments } : raw
}

export type GraderWorkflowGraphApi = {
  version: number
  nodes: Array<{
    id: string
    type: 'output' | 'grader' | 'ai' | 'activity' | 'studentSubmission' | 'assignmentContext' | 'submission'
    position: { x: number; y: number }
    data: Record<string, unknown>
  }>
  edges: Array<{
    id: string
    source: string
    sourceHandle?: string
    target: string
    targetHandle?: string
  }>
}

export type GraderAgentConfigApi = {
  id?: string
  prompt: string
  includeAssignmentContent: boolean
  includeRubric: boolean
  status: 'draft' | 'accepted' | 'archived'
  autoGradeNew?: boolean
  postPolicy?: 'draft' | 'auto_post'
  confidenceFloor?: number | null
  modelId?: string
  updatedAt?: string
  workflowGraph?: GraderWorkflowGraphApi
}

export type GraderAgentDryRunFlagResult = {
  reason: string
  queue: string
  priority: string
}

export type GraderAgentDryRunHeldResult = {
  wouldHold: boolean
  mode: string
  reason: string
  queue: string
  confidenceFloor?: number
}

export type GraderAgentDryRunResult = {
  suggestedPoints: number
  rubricScores?: Record<string, number>
  comment: string
  confidence: number
  promptTokens?: number
  completionTokens?: number
  costUsd?: number
  flagged?: GraderAgentDryRunFlagResult
  held?: GraderAgentDryRunHeldResult
}

export type GraderAgentRunCostEstimate = {
  submissionCount: number
  hasSample: boolean
  targetSummary: string
  estimatedPromptTokens?: number
  estimatedCompletionTokens?: number
  estimatedCostMinUsd?: number
  estimatedCostMaxUsd?: number
  tokensOnly?: boolean
}

export type GraderAgentRunStatus = {
  status: string
  totalCount: number
  completedCount: number
  failedCount: number
  costUsd?: number
  promptTokens?: number
  completionTokens?: number
  budgetUsd?: number
  cancelledAt?: string
  cancelledBy?: string
  results: Array<{
    id?: string
    submissionId: string
    status: string
    suggestedPoints?: number
    comment?: string
    confidence?: number
    error?: string
    flagReason?: string
    flagPriority?: string
    heldReason?: string
    heldAt?: string
    heldQueue?: string
  }>
}

export type GraderAgentReviewQueueItem = {
  id: string
  submissionId: string
  submissionLabel?: string
  status: string
  suggestedPoints?: number
  comment?: string
  confidence?: number
  flagReason?: string
  flagPriority?: string
  heldReason?: string
  heldAt?: string
  heldQueue?: string
  runId?: string
  runCreatedAt?: string
  createdAt?: string
}

export type GraderAgentReviewQueueResponse = {
  held: GraderAgentReviewQueueItem[]
  flagged: GraderAgentReviewQueueItem[]
  totalCount: number
}

export type GraderAgentRunHistoryEntry = {
  id: string
  scope: 'current' | 'ungraded' | 'all' | 'auto'
  status: string
  totalCount: number
  completedCount: number
  failedCount: number
  model?: string
  costUsd?: number
  promptTokens?: number
  completionTokens?: number
  budgetUsd?: number
  initiatedBy?: string
  createdAt: string
  finishedAt?: string
  cancelledAt?: string
  cancelledBy?: string
}

export type GradingAgentItemKind = 'assignment' | 'quiz'

export type CourseGradingAgentSummary = {
  id: string
  itemId: string
  itemKind?: GradingAgentItemKind
  assignmentTitle: string
  assignmentArchived: boolean
  status: 'draft' | 'accepted' | 'archived'
  autoGradeNew: boolean
  hasWorkflowGraph: boolean
  updatedAt: string
  reviewCount?: number
}

function graderAgentItemCollection(itemKind: GradingAgentItemKind = 'assignment'): string {
  return itemKind === 'quiz' ? 'quizzes' : 'assignments'
}

export function graderAgentItemPath(
  courseCode: string,
  itemId: string,
  itemKind: GradingAgentItemKind = 'assignment',
  suffix = '',
): string {
  const collection = graderAgentItemCollection(itemKind)
  const base = `/api/v1/courses/${encodeURIComponent(courseCode)}/${collection}/${encodeURIComponent(itemId)}/grader-agent`
  return suffix ? `${base}/${suffix.replace(/^\//, '')}` : base
}

function quizAttemptsToGraderAgentSubmissions(
  attempts: QuizAttemptSummaryApi[],
): ModuleAssignmentSubmissionApi[] {
  const byStudent = new Map<string, QuizAttemptSummaryApi>()
  for (const attempt of attempts) {
    const studentUserId = attempt.studentUserId?.trim() || attempt.id
    const existing = byStudent.get(studentUserId)
    if (!existing || attempt.attemptNumber >= existing.attemptNumber) {
      byStudent.set(studentUserId, attempt)
    }
  }
  return [...byStudent.values()].map((attempt) => ({
    id: attempt.id,
    submittedBy: attempt.studentUserId,
    submittedByDisplayName: attempt.studentName,
    submittedAt: attempt.submittedAt,
    attachmentFileId: null,
    isGraded: !attempt.needsManualGrading,
  }))
}

/** Submissions for the grader-agent editor (assignments or quiz attempts). */
export async function fetchGraderAgentSubmissions(
  courseCode: string,
  itemId: string,
  itemKind: GradingAgentItemKind = 'assignment',
  opts?: { graded?: 'all' | 'graded' | 'ungraded' },
): Promise<ModuleAssignmentSubmissionApi[]> {
  if (itemKind === 'quiz') {
    const { attempts } = await fetchQuizAttemptsList(courseCode, itemId)
    const submissions = quizAttemptsToGraderAgentSubmissions(attempts)
    if (!opts?.graded || opts.graded === 'all') return submissions
    if (opts.graded === 'graded') return submissions.filter((s) => s.isGraded)
    return submissions.filter((s) => s.id && !s.isGraded)
  }
  return fetchModuleAssignmentSubmissions(courseCode, itemId, opts)
}

export async function fetchCourseGradingAgents(
  courseCode: string,
): Promise<{ agents: CourseGradingAgentSummary[] }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/grader-agents`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const agents = Array.isArray((raw as { agents?: unknown }).agents)
    ? ((raw as { agents: CourseGradingAgentSummary[] }).agents ?? [])
    : []
  return { agents }
}

export async function fetchGraderAgentConfig(
  courseCode: string,
  itemId: string,
  itemKind: GradingAgentItemKind = 'assignment',
): Promise<{ config: GraderAgentConfigApi | null }> {
  const res = await authorizedFetch(graderAgentItemPath(courseCode, itemId, itemKind))
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { config: GraderAgentConfigApi | null }
}

export async function putGraderAgentConfig(
  courseCode: string,
  itemId: string,
  body: {
    prompt: string
    includeAssignmentContent: boolean
    includeRubric: boolean
    status: 'draft' | 'accepted' | 'archived'
    autoGradeNew?: boolean
    postPolicy?: 'draft' | 'auto_post'
    confidenceFloor?: number | null
    modelId?: string
    workflowGraph?: GraderWorkflowGraphApi
  },
  itemKind: GradingAgentItemKind = 'assignment',
): Promise<{ config: GraderAgentConfigApi }> {
  const res = await authorizedFetch(graderAgentItemPath(courseCode, itemId, itemKind), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { config: GraderAgentConfigApi }
}

export async function deleteGraderAgentConfig(
  courseCode: string,
  itemId: string,
  itemKind: GradingAgentItemKind = 'assignment',
): Promise<void> {
  const res = await authorizedFetch(graderAgentItemPath(courseCode, itemId, itemKind), {
    method: 'DELETE',
  })
  if (!res.ok) {
    const raw: unknown = await res.json().catch(() => ({}))
    throw new Error(readApiErrorMessage(raw))
  }
}

export type GraderAgentAIBuildQuizSlot = {
  index: number
  label: string
  questionType: string
  maxPoints: number
}

const graderAgentAIBuildGatewayMessage =
  'The build timed out at the gateway before the AI finished. Try again.'

/**
 * Reads the AI-build body. The server streams NDJSON progress frames so the
 * edge proxy does not 504, then a final result or error line. A single JSON
 * object (older servers) is accepted too.
 */
export function parseGraderAgentAIBuildResponse(text: string): {
  workflowGraph: GraderWorkflowGraphApi
  summary: string
} {
  const trimmed = text.trim()
  if (trimmed.startsWith('<')) {
    throw new Error(graderAgentAIBuildGatewayMessage)
  }
  const lines = trimmed
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length === 0) throw new Error('Request failed')
  let parsed: unknown
  try {
    parsed = JSON.parse(lines[lines.length - 1] ?? '')
  } catch {
    throw new Error('The build was interrupted before the AI finished. Try again.')
  }
  if (!parsed || typeof parsed !== 'object') throw new Error('Request failed')
  const obj = parsed as {
    type?: string
    message?: string
    workflowGraph?: GraderWorkflowGraphApi
    summary?: string
  }
  if (obj.type === 'error') {
    throw new Error(obj.message?.trim() || 'Could not generate the workflow. Try rephrasing.')
  }
  if (!obj.workflowGraph) {
    throw new Error('The build was interrupted before the AI finished. Try again.')
  }
  return { workflowGraph: obj.workflowGraph, summary: obj.summary ?? '' }
}

/** Generates or modifies a grader-agent workflow graph from a plain-English instruction. */
export async function postGraderAgentAIBuild(
  courseCode: string,
  itemId: string,
  body: {
    instruction: string
    currentGraph?: GraderWorkflowGraphApi
    quizSlots?: GraderAgentAIBuildQuizSlot[]
    maxPoints?: number
  },
  itemKind: GradingAgentItemKind = 'assignment',
): Promise<{ workflowGraph: GraderWorkflowGraphApi; summary: string }> {
  const res = await authorizedFetch(graderAgentItemPath(courseCode, itemId, itemKind, 'ai-build'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const text = await res.text()
  if (!res.ok) {
    if (text.trimStart().startsWith('<') || res.status === 504 || res.status === 524) {
      throw new Error(graderAgentAIBuildGatewayMessage)
    }
    let raw: unknown = {}
    try {
      raw = JSON.parse(text)
    } catch {
      raw = {}
    }
    throw new Error(readApiErrorMessage(raw))
  }
  return parseGraderAgentAIBuildResponse(text)
}

export type GraderAgentTemplateApi = {
  id: string
  name: string
  prompt: string
  includeAssignmentContent: boolean
  includeRubric: boolean
  workflowGraph?: GraderWorkflowGraphApi
  createdAt: string
  updatedAt: string
}

export type CourseGradingAgentTemplateSummary = {
  id: string
  name: string
  isBuiltin?: boolean
  updatedAt: string
}

export async function fetchCourseGradingAgentTemplates(
  courseCode: string,
): Promise<{ templates: CourseGradingAgentTemplateSummary[] }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/grader-agent-templates`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const templates = Array.isArray((raw as { templates?: unknown }).templates)
    ? ((raw as { templates: CourseGradingAgentTemplateSummary[] }).templates ?? [])
    : []
  return { templates }
}

export async function fetchGraderAgentTemplate(
  courseCode: string,
  templateId: string,
): Promise<{ template: GraderAgentTemplateApi }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/grader-agent-templates/${encodeURIComponent(templateId)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { template: GraderAgentTemplateApi }
}

export async function putGraderAgentTemplate(
  courseCode: string,
  templateId: string,
  body: {
    name: string
    prompt: string
    includeAssignmentContent: boolean
    includeRubric: boolean
    workflowGraph: GraderWorkflowGraphApi
  },
): Promise<{ template: GraderAgentTemplateApi }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/grader-agent-templates/${encodeURIComponent(templateId)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { template: GraderAgentTemplateApi }
}

export async function postGraderAgentTemplate(
  courseCode: string,
  body: {
    name: string
    prompt: string
    includeAssignmentContent: boolean
    includeRubric: boolean
    workflowGraph: GraderWorkflowGraphApi
  },
): Promise<{ template: GraderAgentTemplateApi }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/grader-agent-templates`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { template: GraderAgentTemplateApi }
}

export async function deleteGraderAgentTemplate(
  courseCode: string,
  templateId: string,
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/grader-agent-templates/${encodeURIComponent(templateId)}`,
    { method: 'DELETE' },
  )
  if (!res.ok) {
    const raw: unknown = await res.json().catch(() => ({}))
    throw new Error(readApiErrorMessage(raw))
  }
}

export type GraderAgentDryRunEvent = {
  type: 'log' | 'node_start' | 'node_complete' | 'result' | 'error' | 'complete'
  nodeId?: string
  nodeType?: string
  nodeLabel?: string
  status?: 'success' | 'error' | 'skipped'
  message?: string
  level?: 'info' | 'warn' | 'error'
  compiledPrompt?: string
  compiledSystemPrompt?: string
  compiledInput?: string
  compiledOutput?: string
  result?: GraderAgentDryRunResult
}

function graderAgentDryRunWebSocketUrl(courseCode: string, itemId: string): string | null {
  if (!getAccessToken()) return null
  return wsUrl(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/grader-agent/dry-run/ws`,
  )
}

/** Streams a step-by-step workflow dry run over WebSocket. */
export async function streamGraderAgentDryRun(
  courseCode: string,
  itemId: string,
  body: {
    submissionId: string
    workflowGraph: GraderWorkflowGraphApi
  },
  onEvent: (event: GraderAgentDryRunEvent) => void,
): Promise<GraderAgentDryRunResult> {
  const authToken = getAccessToken()
  if (!authToken) {
    throw new Error('Sign in to dry run the grading agent.')
  }
  const url = graderAgentDryRunWebSocketUrl(courseCode, itemId)
  if (!url) {
    throw new Error('Sign in to dry run the grading agent.')
  }

  return new Promise<GraderAgentDryRunResult>((resolve, reject) => {
    const ws = new WebSocket(url)
    let settled = false
    let result: GraderAgentDryRunResult | null = null

    const fail = (msg: string) => {
      if (settled) return
      settled = true
      ws.close()
      reject(new Error(msg))
    }

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          authToken,
          submissionId: body.submissionId,
          workflowGraph: body.workflowGraph,
        }),
      )
    }

    ws.onmessage = (ev) => {
      let parsed: GraderAgentDryRunEvent
      try {
        parsed = JSON.parse(String(ev.data)) as GraderAgentDryRunEvent
      } catch {
        fail('Unexpected message from server.')
        return
      }
      onEvent(parsed)
      if (parsed.type === 'result' && parsed.result) {
        result = parsed.result
      }
      if (parsed.type === 'error') {
        fail(parsed.message ?? 'Dry run failed.')
        return
      }
      if (parsed.type === 'complete') {
        if (settled) return
        settled = true
        ws.close()
        if (result) {
          resolve(result)
        } else {
          reject(new Error('Dry run finished without a result.'))
        }
      }
    }

    ws.onerror = () => fail('Connection error during dry run.')
    ws.onclose = () => {
      if (!settled) {
        fail('Dry run connection closed unexpectedly.')
      }
    }
  })
}

export type GraderAgentRunMode = 'suggest' | 'apply'

export type GraderAgentRunFilter = {
  sectionId?: string
  groupId?: string
  submissionIds?: string[]
}

export type GraderAgentBulkReviewAction = 'approve' | 'approve_all' | 'reject'

export type GraderAgentBulkReviewOutcome = {
  resultId: string
  status: string
  error?: string
}

export async function fetchGraderAgentRunEstimate(
  courseCode: string,
  itemId: string,
  params: {
    scope: 'current' | 'ungraded' | 'all'
    submissionId?: string
    overwrite?: boolean
    filter?: GraderAgentRunFilter
  },
): Promise<GraderAgentRunCostEstimate> {
  const qs = new URLSearchParams()
  qs.set('scope', params.scope)
  if (params.submissionId) qs.set('submissionId', params.submissionId)
  if (params.overwrite) qs.set('overwrite', 'true')
  if (params.filter?.sectionId) qs.set('sectionId', params.filter.sectionId)
  if (params.filter?.groupId) qs.set('groupId', params.filter.groupId)
  if (params.filter?.submissionIds?.length) qs.set('submissionIds', params.filter.submissionIds.join(','))
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/grader-agent/run-estimate?${qs.toString()}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as GraderAgentRunCostEstimate
}

export async function fetchGraderAgentRunTarget(
  courseCode: string,
  itemId: string,
  params: {
    scope: 'current' | 'ungraded' | 'all'
    submissionId?: string
    overwrite?: boolean
    filter?: GraderAgentRunFilter
  },
): Promise<{ count: number; targetSummary: string }> {
  const qs = new URLSearchParams()
  qs.set('scope', params.scope)
  if (params.submissionId) qs.set('submissionId', params.submissionId)
  if (params.overwrite) qs.set('overwrite', 'true')
  if (params.filter?.sectionId) qs.set('sectionId', params.filter.sectionId)
  if (params.filter?.groupId) qs.set('groupId', params.filter.groupId)
  if (params.filter?.submissionIds?.length) qs.set('submissionIds', params.filter.submissionIds.join(','))
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/grader-agent/run-target?${qs.toString()}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { count?: number; targetSummary?: string }
  return {
    count: typeof o.count === 'number' ? o.count : 0,
    targetSummary: typeof o.targetSummary === 'string' ? o.targetSummary : '',
  }
}

export async function postGraderAgentRun(
  courseCode: string,
  itemId: string,
  body: {
    scope: 'current' | 'ungraded' | 'all'
    mode?: GraderAgentRunMode
    submissionId?: string
    overwrite?: boolean
    authoredVia?: 'canvas' | 'form'
    filter?: GraderAgentRunFilter
    budgetUsd?: number
  },
): Promise<{ runId: string; totalCount: number; mode?: GraderAgentRunMode; targetSummary?: string }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/grader-agent/runs`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { runId: string; totalCount: number; mode?: GraderAgentRunMode; targetSummary?: string }
}

export async function postGraderAgentReviewBulk(
  courseCode: string,
  itemId: string,
  body: {
    action: GraderAgentBulkReviewAction
    resultIds?: string[]
    minConfidence?: number
    items?: Array<{
      resultId: string
      pointsEarned?: number
      comment?: string | null
    }>
  },
): Promise<{ outcomes: GraderAgentBulkReviewOutcome[] }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/grader-agent/review/bulk`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const outcomes = Array.isArray((raw as { outcomes?: unknown }).outcomes)
    ? ((raw as { outcomes: GraderAgentBulkReviewOutcome[] }).outcomes ?? [])
    : []
  return { outcomes }
}

export async function patchGraderAgentResult(
  courseCode: string,
  itemId: string,
  resultId: string,
  body: { status: 'applied' | 'overridden' | 'skipped'; reason?: string },
): Promise<{ id: string; submissionId: string; status: string }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/grader-agent/results/${encodeURIComponent(resultId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { id: string; submissionId: string; status: string }
}

export async function fetchGraderAgentRun(
  courseCode: string,
  itemId: string,
  runId: string,
): Promise<GraderAgentRunStatus> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/grader-agent/runs/${encodeURIComponent(runId)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as GraderAgentRunStatus
}

export async function postGraderAgentCancelRun(
  courseCode: string,
  itemId: string,
  runId: string,
): Promise<{ status: string }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/grader-agent/runs/${encodeURIComponent(runId)}/cancel`,
    { method: 'POST' },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { status: string }
}

export async function fetchGraderAgentRuns(
  courseCode: string,
  itemId: string,
): Promise<{ runs: GraderAgentRunHistoryEntry[] }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/grader-agent/runs`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const runs = Array.isArray((raw as { runs?: unknown }).runs)
    ? ((raw as { runs: GraderAgentRunHistoryEntry[] }).runs ?? [])
    : []
  return { runs }
}

export async function fetchGraderAgentReviewQueue(
  courseCode: string,
  itemId: string,
): Promise<GraderAgentReviewQueueResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/grader-agent/review-queue`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = raw as GraderAgentReviewQueueResponse
  return {
    held: Array.isArray(body.held) ? body.held : [],
    flagged: Array.isArray(body.flagged) ? body.flagged : [],
    totalCount: typeof body.totalCount === 'number' ? body.totalCount : 0,
  }
}

export async function postGraderAgentRegradeRequest(
  courseCode: string,
  itemId: string,
): Promise<{ ok: boolean }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/regrade-request`,
    { method: 'POST' },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { ok: boolean }
}

export async function fetchSubmissionGrade(
  courseCode: string,
  itemId: string,
  submissionId: string,
): Promise<SubmissionGradeApi> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/grade`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return normalizeSubmissionGradeApi(raw as SubmissionGradeApi)
}

export async function putSubmissionGrade(
  courseCode: string,
  itemId: string,
  submissionId: string,
  body: {
    pointsEarned?: number
    rubricScores?: Record<string, number>
    instructorComment?: string | null
    clearGrade?: boolean
    gradedByAi?: boolean
  },
): Promise<SubmissionGradeApi> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/grade`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return normalizeSubmissionGradeApi(raw as SubmissionGradeApi)
}

export async function fetchAssignmentStudentGrade(
  courseCode: string,
  itemId: string,
  studentUserId: string,
): Promise<SubmissionGradeApi> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/students/${encodeURIComponent(studentUserId)}/grade`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return normalizeSubmissionGradeApi(raw as SubmissionGradeApi)
}

export async function putAssignmentStudentGrade(
  courseCode: string,
  itemId: string,
  studentUserId: string,
  body: {
    pointsEarned?: number
    rubricScores?: Record<string, number>
    instructorComment?: string | null
    clearGrade?: boolean
  },
): Promise<SubmissionGradeApi> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/students/${encodeURIComponent(studentUserId)}/grade`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return normalizeSubmissionGradeApi(raw as SubmissionGradeApi)
}

export type CourseCanvasLinkApi = {
  linked: boolean
  canvasBaseUrl?: string
  canvasCourseId?: string
  gradeSyncEnabled?: boolean
}

export async function fetchCourseCanvasLink(courseCode: string): Promise<CourseCanvasLinkApi> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/canvas-link`)
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as CourseCanvasLinkApi
}

export async function patchCourseCanvasGradeSync(
  courseCode: string,
  gradeSyncEnabled: boolean,
): Promise<CourseCanvasLinkApi> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/canvas-link`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ gradeSyncEnabled }),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as CourseCanvasLinkApi
}

export type CanvasSubmissionSyncQueuedResponse = {
  jobId: string
  message: string
}

function canvasSubmissionSyncWebSocketUrl(jobId: string): string | null {
  if (!getAccessToken()) return null
  const base = apiBaseUrl()
  const u = new URL(base)
  u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${u.origin}/api/v1/ws/canvas-submission-sync/${encodeURIComponent(jobId)}`
}

/** Queues a Canvas grade push for one submission (RabbitMQ) and waits for completion over a job WebSocket. */
export async function syncSubmissionToCanvas(
  courseCode: string,
  itemId: string,
  submissionId: string,
  body: {
    canvasBaseUrl?: string
    accessToken: string
    pointsEarned?: number
    rubricScores?: Record<string, number>
    instructorComment?: string | null
  },
  options?: { signal?: AbortSignal },
): Promise<SubmissionGradeApi> {
  const authToken = getAccessToken()
  if (!authToken) {
    throw new Error('Sign in to sync grades to Canvas.')
  }

  const signal = options?.signal
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/sync-canvas`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))

  const queued = raw as CanvasSubmissionSyncQueuedResponse
  if (!queued.jobId?.trim()) {
    throw new Error('Server did not return a sync job id.')
  }

  const url = canvasSubmissionSyncWebSocketUrl(queued.jobId)
  if (!url) {
    throw new Error('Sign in to sync grades to Canvas.')
  }

  return new Promise<SubmissionGradeApi>((resolve, reject) => {
    const ws = new WebSocket(url)
    let settled = false
    let aborted = false

    const fail = (msg: string) => {
      if (settled) return
      settled = true
      reject(new Error(msg))
    }

    const onAbort = () => {
      aborted = true
      if (settled) return
      settled = true
      ws.close()
      reject(new Error('Canvas sync cancelled.'))
    }

    signal?.addEventListener('abort', onAbort, { once: true })

    ws.onopen = () => {
      if (signal?.aborted) {
        onAbort()
        return
      }
      ws.send(JSON.stringify({ authToken }))
    }

    ws.onmessage = (ev) => {
      let rawMsg: unknown
      try {
        rawMsg = JSON.parse(String(ev.data))
      } catch {
        fail('Unexpected message from server.')
        ws.close()
        return
      }
      const o = rawMsg as { type?: string; message?: string; grade?: SubmissionGradeApi }
      if (o.type === 'complete') {
        if (!settled) {
          settled = true
          ws.close()
          if (o.grade && typeof o.grade === 'object') {
            resolve(o.grade)
          } else {
            resolve({ submissionId, syncedToCanvas: true })
          }
        }
        return
      }
      if (o.type === 'error') {
        fail(typeof o.message === 'string' ? o.message : 'Could not sync to Canvas.')
        ws.close()
      }
    }

    ws.onerror = () => {
      fail('Connection error during Canvas sync.')
    }

    ws.onclose = () => {
      if (!settled && !aborted) {
        fail('Connection closed before Canvas sync finished.')
      }
    }
  })
}

/** Queues a Canvas grade push and invokes callbacks when the background job finishes. */
export function queueSubmissionSyncToCanvas(
  courseCode: string,
  itemId: string,
  submissionId: string,
  body: {
    canvasBaseUrl?: string
    accessToken: string
    pointsEarned?: number
    rubricScores?: Record<string, number>
    instructorComment?: string | null
  },
  handlers: {
    onComplete?: (grade: SubmissionGradeApi) => void
    onError?: (message: string) => void
  },
): { abort: () => void } {
  const controller = new AbortController()
  void syncSubmissionToCanvas(courseCode, itemId, submissionId, body, {
    signal: controller.signal,
  })
    .then((grade) => handlers.onComplete?.(grade))
    .catch((e) => {
      if (controller.signal.aborted) return
      handlers.onError?.(e instanceof Error ? e.message : 'Could not sync to Canvas.')
    })
  return { abort: () => controller.abort() }
}

export async function uploadModuleAssignmentSubmissionFile(
  courseCode: string,
  itemId: string,
  file: File,
): Promise<{ submission: ModuleAssignmentSubmissionApi }> {
  const fd = new FormData()
  fd.set('file', file)
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/upload`,
    { method: 'POST', body: fd },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { submission: ModuleAssignmentSubmissionApi }
}

/** Submit typed text for an assignment that allows online text entry (GA-M2). */
export async function submitModuleAssignmentText(
  courseCode: string,
  itemId: string,
  text: string,
): Promise<{ submission: ModuleAssignmentSubmissionApi }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/text`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { submission: ModuleAssignmentSubmissionApi }
}

/** Plan 3.13 — staff requests a revision; student receives in-app message. */
export async function postRequestAssignmentRevision(
  courseCode: string,
  itemId: string,
  submissionId: string,
  body: { revisionDueAt?: string | null; revisionFeedback?: string | null },
): Promise<{ ok: boolean; submission: ModuleAssignmentSubmissionApi }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/request-revision`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        revisionDueAt: body.revisionDueAt ?? null,
        revisionFeedback: body.revisionFeedback ?? null,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { ok: boolean; submission: ModuleAssignmentSubmissionApi }
}

/** Plan 3.13 — all file versions (archive + current). */
export async function fetchSubmissionVersions(
  courseCode: string,
  itemId: string,
  submissionId: string,
): Promise<SubmissionVersionApi[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/versions`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { versions?: SubmissionVersionApi[] }
  return Array.isArray(o.versions) ? o.versions : []
}

export async function fetchSubmissionAnnotations(
  courseCode: string,
  itemId: string,
  submissionId: string,
): Promise<SubmissionAnnotationApi[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/annotations`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { annotations?: SubmissionAnnotationApi[] }
  return Array.isArray(o.annotations) ? o.annotations : []
}

export type PostSubmissionAnnotationInput = {
  clientId: string
  page: number
  // 'anchor' is a text-range highlight for reflowable previews (DOCX/PPTX/XLSX/Markdown/code);
  // the others are geometric overlays for PDF/image.
  toolType: 'highlight' | 'draw' | 'text' | 'pin' | 'anchor'
  colour: string
  coordsJson: unknown
  body?: string
}

export async function postSubmissionAnnotation(
  courseCode: string,
  itemId: string,
  submissionId: string,
  body: PostSubmissionAnnotationInput,
): Promise<SubmissionAnnotationApi> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/annotations`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientId: body.clientId,
        page: body.page,
        toolType: body.toolType,
        colour: body.colour,
        coordsJson: body.coordsJson,
        body: body.body,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { annotation?: SubmissionAnnotationApi }
  if (!o.annotation) throw new Error('Invalid annotation response.')
  return o.annotation
}

export async function deleteSubmissionAnnotation(
  courseCode: string,
  itemId: string,
  submissionId: string,
  annotationId: string,
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/annotations/${encodeURIComponent(annotationId)}`,
    { method: 'DELETE' },
  )
  if (res.ok) return
  const raw = await parseJson(res)
  throw new Error(readApiErrorMessage(raw))
}

/** Plan 3.2 — instructor/student feedback media on a submission. */
export type SubmissionFeedbackMediaApi = {
  id: string
  mediaType: 'audio' | 'video'
  mimeType: string
  durationSecs?: number | null
  captionStatus: string
  contentPath: string
  createdAt: string
}

export async function fetchSubmissionFeedbackMedia(
  courseCode: string,
  itemId: string,
  submissionId: string,
): Promise<SubmissionFeedbackMediaApi[]> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/feedback-media`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const o = raw as { items?: unknown }
  if (!Array.isArray(o.items)) return []
  return o.items as SubmissionFeedbackMediaApi[]
}

export async function uploadSubmissionFeedbackMediaMultipart(
  courseCode: string,
  itemId: string,
  submissionId: string,
  blob: Blob,
  fileName: string,
  durationSecs?: number,
): Promise<{ media: SubmissionFeedbackMediaApi }> {
  const fd = new FormData()
  fd.set('file', blob, fileName)
  if (durationSecs != null) fd.set('durationSecs', String(durationSecs))
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/feedback-media/upload`,
    { method: 'POST', body: fd },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { media: SubmissionFeedbackMediaApi }
}

export async function initiateSubmissionFeedbackUpload(
  courseCode: string,
  itemId: string,
  submissionId: string,
  body: { mimeType: string; mediaType: 'audio' | 'video'; byteSize: number },
): Promise<{ mediaId: string; chunkSize: number; uploadPath: string }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/feedback-media/initiate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mimeType: body.mimeType,
        mediaType: body.mediaType,
        byteSize: body.byteSize,
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { mediaId: string; chunkSize: number; uploadPath: string }
}

export async function putSubmissionFeedbackChunk(
  uploadPath: string,
  chunk: ArrayBuffer,
  offset: number,
  accessToken: string,
): Promise<void> {
  const r = await fetch(apiUrl(uploadPath), {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'X-Upload-Offset': String(offset),
      'Content-Type': 'application/octet-stream',
    },
    body: chunk,
  })
  if (r.status === 204) return
  const raw = await r.json().catch(() => ({}))
  throw new Error(
    raw && typeof raw === 'object' && 'message' in raw
      ? String((raw as { message?: string }).message)
      : `Upload failed (${r.status})`,
  )
}

export async function completeSubmissionFeedbackUpload(
  courseCode: string,
  itemId: string,
  submissionId: string,
  mediaId: string,
  durationSecs?: number,
): Promise<{ media: SubmissionFeedbackMediaApi }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/feedback-media/${encodeURIComponent(mediaId)}/complete`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ durationSecs }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { media: SubmissionFeedbackMediaApi }
}

export async function getSubmissionFeedbackPlaybackInfo(
  courseCode: string,
  itemId: string,
  submissionId: string,
  mediaId: string,
): Promise<{ contentPath: string; captionPath?: string; expiresAt: string }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/feedback-media/${encodeURIComponent(mediaId)}/url`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as { contentPath: string; captionPath?: string; expiresAt: string }
}

export async function deleteSubmissionFeedbackMedia(
  courseCode: string,
  itemId: string,
  submissionId: string,
  mediaId: string,
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/feedback-media/${encodeURIComponent(mediaId)}`,
    { method: 'DELETE' },
  )
  if (res.status === 204) return
  const raw = await parseJson(res)
  throw new Error(readApiErrorMessage(raw))
}

export function submissionAttachmentsFromRow(
  row: Pick<
    ModuleAssignmentSubmissionApi,
    'attachments' | 'attachmentFileId' | 'attachmentContentPath' | 'attachmentFilename' | 'attachmentMimeType'
  > | null | undefined,
): SubmissionAttachmentApi[] {
  if (!row) return []
  if (row.attachments && row.attachments.length > 0) return row.attachments
  if (row.attachmentFileId && row.attachmentContentPath) {
    return [
      {
        fileId: row.attachmentFileId,
        filename: row.attachmentFilename ?? 'submission',
        mimeType: row.attachmentMimeType ?? 'application/octet-stream',
        contentPath: row.attachmentContentPath,
      },
    ]
  }
  return []
}

export async function downloadSubmissionAttachmentsArchive(
  courseCode: string,
  itemId: string,
  submissionId: string,
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/attachments/archive`,
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
  const blob = await res.blob()
  const disposition = res.headers.get('Content-Disposition') ?? ''
  const match = /filename="([^"]+)"/i.exec(disposition)
  const filename = match?.[1] ?? (blob.type.includes('zip') ? 'submission-files.zip' : 'submission')
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  a.click()
  URL.revokeObjectURL(url)
}

export async function downloadSubmissionAnnotatedPdf(
  courseCode: string,
  itemId: string,
  submissionId: string,
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/${encodeURIComponent(submissionId)}/annotated-pdf`,
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'annotated-submission.pdf'
  a.rel = 'noopener'
  a.click()
  URL.revokeObjectURL(url)
}

// At-risk alerts (plan 9.2)
export type AtRiskAlert = {
  id: string
  enrollmentId: string
  userId: string
  displayName: string
  score: number
  status: string
  topFactor: string
  topFactorLabel: string
  snoozeUntil?: string
  notes?: string
  triggeredDate: string
  missingPct?: number
  quizAvg?: number
  daysInactive?: number
}

export async function fetchCourseAtRisk(
  courseCode: string,
  includeResolved = false,
): Promise<{ alerts: AtRiskAlert[]; resolved: AtRiskAlert[] }> {
  const q = includeResolved ? '?includeResolved=true' : ''
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/at-risk${q}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = raw as { alerts?: unknown[]; resolved?: unknown[] }
  const mapRow = (row: unknown): AtRiskAlert => {
    const r = row as Record<string, unknown>
    return {
      id: String(r.id ?? ''),
      enrollmentId: String(r.enrollmentId ?? ''),
      userId: String(r.userId ?? ''),
      displayName: String(r.displayName ?? ''),
      score: Number(r.score ?? 0),
      status: String(r.status ?? ''),
      topFactor: String(r.topFactor ?? ''),
      topFactorLabel: String(r.topFactorLabel ?? ''),
      snoozeUntil: r.snoozeUntil != null ? String(r.snoozeUntil) : undefined,
      notes: r.notes != null ? String(r.notes) : undefined,
      triggeredDate: String(r.triggeredDate ?? ''),
      missingPct: r.missingPct != null ? Number(r.missingPct) : undefined,
      quizAvg: r.quizAvg != null ? Number(r.quizAvg) : undefined,
      daysInactive: r.daysInactive != null ? Number(r.daysInactive) : undefined,
    }
  }
  return {
    alerts: (body.alerts ?? []).map(mapRow),
    resolved: (body.resolved ?? []).map(mapRow),
  }
}

export type AtRiskCourseConfig = {
  threshold: number
  weightMissing: number
  weightQuiz: number
  weightInactive: number
  weightTrend: number
  quizAvgThreshold: number
  inactiveDaysThreshold: number
  missingPctThreshold: number
  courseOverride: boolean
}

function mapAtRiskConfig(raw: unknown): AtRiskCourseConfig {
  const r = raw as Record<string, unknown>
  return {
    threshold: Number(r.threshold ?? 60),
    weightMissing: Number(r.weightMissing ?? 0.35),
    weightQuiz: Number(r.weightQuiz ?? 0.25),
    weightInactive: Number(r.weightInactive ?? 0.25),
    weightTrend: Number(r.weightTrend ?? 0.15),
    quizAvgThreshold: Number(r.quizAvgThreshold ?? 60),
    inactiveDaysThreshold: Number(r.inactiveDaysThreshold ?? 7),
    missingPctThreshold: Number(r.missingPctThreshold ?? 100),
    courseOverride: r.courseOverride === true,
  }
}

export async function fetchCourseAtRiskConfig(courseCode: string): Promise<AtRiskCourseConfig> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/at-risk/config`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return mapAtRiskConfig(raw)
}

export async function saveCourseAtRiskConfig(
  courseCode: string,
  config: Omit<AtRiskCourseConfig, 'courseOverride'>,
): Promise<AtRiskCourseConfig> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/at-risk/config`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return mapAtRiskConfig(raw)
}

export async function runCourseAtRiskScoring(
  courseCode: string,
): Promise<{ enrollmentsScored: number }> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/at-risk/run`,
    { method: 'POST' },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const body = raw as { enrollmentsScored?: number }
  return { enrollmentsScored: Number(body.enrollmentsScored ?? 0) }
}

export async function patchCourseAtRiskAlert(
  courseCode: string,
  alertId: string,
  body: { status?: string; snoozeDays?: number; notes?: string },
): Promise<AtRiskAlert> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/at-risk/${encodeURIComponent(alertId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const r = raw as Record<string, unknown>
  return {
    id: String(r.id ?? alertId),
    enrollmentId: String(r.enrollmentId ?? ''),
    userId: String(r.userId ?? ''),
    displayName: String(r.displayName ?? ''),
    score: Number(r.score ?? 0),
    status: String(r.status ?? ''),
    topFactor: String(r.topFactor ?? ''),
    topFactorLabel: String(r.topFactorLabel ?? ''),
    snoozeUntil: r.snoozeUntil != null ? String(r.snoozeUntil) : undefined,
    notes: r.notes != null ? String(r.notes) : undefined,
    triggeredDate: String(r.triggeredDate ?? ''),
  }
}

// --- Whiteboard API ---

export type WhiteboardRow = {
  id: string
  courseId: string
  title: string
  canvasData: unknown[]
  createdBy?: string
  createdAt: string
  updatedAt: string
}

export async function listWhiteboards(courseCode: string): Promise<WhiteboardRow[]> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/whiteboards`)
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const payload = raw as { whiteboards: WhiteboardRow[] }
  return payload.whiteboards ?? []
}

export async function createWhiteboard(
  courseCode: string,
  title: string,
  canvasData: unknown[],
): Promise<WhiteboardRow> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/whiteboards`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, canvasData }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as WhiteboardRow
}

export async function updateWhiteboard(
  courseCode: string,
  boardId: string,
  title: string,
  canvasData: unknown[],
): Promise<WhiteboardRow> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/whiteboards/${encodeURIComponent(boardId)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, canvasData }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as WhiteboardRow
}

export async function deleteWhiteboard(courseCode: string, boardId: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/whiteboards/${encodeURIComponent(boardId)}`,
    { method: 'DELETE' },
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
}

// ── Final Grade Submission (plan 14.5) ──────────────────────────────────────

export type FinalGradeStudentRow = {
  userId: string
  enrollmentId: string
  displayName: string
  externalSisId: string
  state: string
  computedGrade: string
  finalGrade: string
  alreadySubmitted: boolean
}

export type FinalGradesPreviewResponse = {
  grades: FinalGradeStudentRow[]
  exportUrl: string
}

export type FinalGradeOverride = {
  enrollmentId: string
  finalGrade: string
  overrideReason?: string
}

export type FinalGradeSubmitRequest = {
  method: 'csv' | 'ags'
  overrides: FinalGradeOverride[]
}

export type FinalGradeSubmitResponse = {
  downloadUrl: string
  count: number
}

export type CourseGradeSubmissionStatus = {
  courseId: string
  courseCode: string
  courseTitle: string
  submittedAt: string | null
  submittedBy: string | null
  count: number
}

export async function fetchFinalGradesPreview(courseCode: string): Promise<FinalGradesPreviewResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/final-grades/preview`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as FinalGradesPreviewResponse
}

export async function submitFinalGrades(
  courseCode: string,
  body: FinalGradeSubmitRequest,
): Promise<FinalGradeSubmitResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/final-grades/submit`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as FinalGradeSubmitResponse
}

export async function fetchAdminGradeSubmissionStatus(
  termId: string,
): Promise<CourseGradeSubmissionStatus[]> {
  const res = await authorizedFetch(
    `/api/v1/admin/final-grades/status?term_id=${encodeURIComponent(termId)}`,
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const payload = raw as { courses: CourseGradeSubmissionStatus[] }
  return payload.courses ?? []
}

// Academic Calendar (plan 14.6)

export type CalendarEventType =
  | 'term_start'
  | 'term_end'
  | 'add_drop_deadline'
  | 'withdrawal_deadline'
  | 'finals_start'
  | 'finals_end'
  | 'no_class_day'
  | 'holiday'
  | 'custom'

export type AcademicCalendarEvent = {
  id: string
  orgId: string
  termId?: string
  eventType: CalendarEventType
  eventName: string
  startDate: string
  endDate?: string
  allDay: boolean
  notes?: string
  sisId?: string
  createdBy?: string
  createdAt: string
}

export async function fetchCalendarEvents(
  orgId: string,
  termId?: string,
): Promise<AcademicCalendarEvent[]> {
  let url = `/api/v1/orgs/${encodeURIComponent(orgId)}/calendar/events`
  if (termId) url += `?term_id=${encodeURIComponent(termId)}`
  const res = await authorizedFetch(url)
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const payload = raw as { events: AcademicCalendarEvent[] }
  return payload.events ?? []
}

export async function createCalendarEvent(
  orgId: string,
  body: {
    termId?: string
    eventType: CalendarEventType
    eventName: string
    startDate: string
    endDate?: string
    allDay?: boolean
    notes?: string
    sisId?: string
  },
): Promise<AcademicCalendarEvent> {
  const res = await authorizedFetch(`/api/v1/admin/orgs/${encodeURIComponent(orgId)}/calendar/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return (raw as { event: AcademicCalendarEvent }).event
}

export async function patchCalendarEvent(
  orgId: string,
  eventId: string,
  body: {
    eventType?: CalendarEventType
    eventName?: string
    startDate?: string
    endDate?: string | null
    allDay?: boolean
    notes?: string | null
  },
): Promise<AcademicCalendarEvent> {
  const res = await authorizedFetch(
    `/api/v1/admin/orgs/${encodeURIComponent(orgId)}/calendar/events/${encodeURIComponent(eventId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return (raw as { event: AcademicCalendarEvent }).event
}

export async function deleteCalendarEvent(orgId: string, eventId: string): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/admin/orgs/${encodeURIComponent(orgId)}/calendar/events/${encodeURIComponent(eventId)}`,
    { method: 'DELETE' },
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
}

// ── Proctoring Integration (plan 14.9) ────────────────────────────────────────

export type ProctoringVendor = 'honorlock' | 'respondus' | 'proctu' | 'examity'

export type ProctoringConfig = {
  id: string
  quizItemId: string
  externalToolId: string
  vendor: ProctoringVendor
  required: boolean
  settings: Record<string, unknown>
  createdAt: string
}

export type ProctoringSession = {
  id: string
  attemptId: string
  vendor: ProctoringVendor
  vendorSessionId: string | null
  status: 'pending' | 'active' | 'complete' | 'flagged'
  flagCount: number
  reviewUrl: string | null
  startedAt: string | null
  completedAt: string | null
}

export async function fetchQuizProctoringConfig(
  courseCode: string,
  itemId: string,
): Promise<ProctoringConfig | null> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/proctoring-config`,
  )
  if (res.status === 204) return null
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
  return (await parseJson(res)) as ProctoringConfig
}

export async function saveQuizProctoringConfig(
  courseCode: string,
  itemId: string,
  body: {
    externalToolId: string
    vendor: ProctoringVendor
    required: boolean
    settings?: Record<string, unknown>
  },
): Promise<ProctoringConfig> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/proctoring-config`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as ProctoringConfig
}

export async function deleteQuizProctoringConfig(
  courseCode: string,
  itemId: string,
): Promise<void> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/proctoring-config`,
    { method: 'DELETE' },
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
}

export async function fetchQuizProctoringSession(
  courseCode: string,
  itemId: string,
  attemptId: string,
): Promise<ProctoringSession | null> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/attempts/${encodeURIComponent(attemptId)}/proctoring-session`,
  )
  if (res.status === 404) return null
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
  return (await parseJson(res)) as ProctoringSession
}

// ─── HE Library / E-Reserves (plan 14.10) ────────────────────────────────────

export type LibraryResourceMeta = {
  title?: string
  author?: string
  issn?: string
  isbn?: string
  source?: string
  almaMmsId?: string
  legantoListId?: string
}

export async function createModuleLibraryResource(
  courseCode: string,
  moduleId: string,
  body: {
    title: string
    resourceType?: 'catalog_item' | 'leganto_list'
    externalToolId?: string
    metadata?: LibraryResourceMeta
    sourceUrl?: string
  },
): Promise<CourseStructureItem> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/library-resources`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: body.title,
        resourceType: body.resourceType ?? 'catalog_item',
        externalToolId: body.externalToolId,
        metadata: body.metadata ?? {},
        sourceUrl: body.sourceUrl ?? '',
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

export type LibraryResourcePayload = {
  itemId: string
  resourceType: string
  metadata: LibraryResourceMeta
  ezproxyUrl: string | null
  updatedAt: string
}

export async function fetchModuleLibraryResource(
  courseCode: string,
  itemId: string,
): Promise<LibraryResourcePayload | null> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/library-resources/${encodeURIComponent(itemId)}`,
  )
  if (res.status === 404) return null
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
  return (await parseJson(res)) as LibraryResourcePayload
}

export async function patchModuleLibraryResource(
  courseCode: string,
  itemId: string,
  body: { metadata?: LibraryResourceMeta; ezproxyUrl?: string | null },
): Promise<LibraryResourcePayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/library-resources/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as LibraryResourcePayload
}

export async function recordLibraryResourceAccess(
  courseCode: string,
  itemId: string,
): Promise<void> {
  await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/library-resources/${encodeURIComponent(itemId)}/access`,
    { method: 'POST' },
  )
}

// ─── Bookstore / Textbook linking (plan 14.11) ──────────────────────────────────

export type BookstoreProvider = 'vitalsource' | 'redshelf'

export type TextbookResourceMeta = {
  isbn?: string
  title?: string
  edition?: string
  publisher?: string
  chapter?: string
  pageRange?: string
}

export async function createModuleTextbookResource(
  courseCode: string,
  moduleId: string,
  body: {
    title: string
    provider?: BookstoreProvider
    externalToolId?: string
    metadata?: TextbookResourceMeta
  },
): Promise<CourseStructureItem> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/textbook-resources`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: body.title,
        provider: body.provider ?? 'vitalsource',
        externalToolId: body.externalToolId,
        metadata: body.metadata ?? {},
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return parseApiResponse('CourseStructureItem', courseStructureItemSchema, raw)
}

export type TextbookResourcePayload = {
  itemId: string
  provider: BookstoreProvider
  metadata: TextbookResourceMeta
  updatedAt: string
}

export async function fetchModuleTextbookResource(
  courseCode: string,
  itemId: string,
): Promise<TextbookResourcePayload | null> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/textbook-resources/${encodeURIComponent(itemId)}`,
  )
  if (res.status === 404) return null
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
  return (await parseJson(res)) as TextbookResourcePayload
}

export async function patchModuleTextbookResource(
  courseCode: string,
  itemId: string,
  body: { metadata?: TextbookResourceMeta },
): Promise<TextbookResourcePayload> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/textbook-resources/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as TextbookResourcePayload
}

export async function recordTextbookResourceAccess(
  courseCode: string,
  itemId: string,
): Promise<void> {
  await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/textbook-resources/${encodeURIComponent(itemId)}/access`,
    { method: 'POST' },
  )
}

export type InclusiveAccessStatus = {
  enabled: boolean
  isbn?: string
  title?: string
  optOutUrl?: string
  provider?: BookstoreProvider
  updatedAt?: string
}

export async function fetchInclusiveAccess(courseCode: string): Promise<InclusiveAccessStatus> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/inclusive-access`,
  )
  if (!res.ok) {
    const raw = await parseJson(res)
    throw new Error(readApiErrorMessage(raw))
  }
  return (await parseJson(res)) as InclusiveAccessStatus
}

export async function configureInclusiveAccess(
  courseCode: string,
  body: {
    isbn: string
    title: string
    optOutUrl: string
    provider?: BookstoreProvider
    enabled?: boolean
  },
): Promise<InclusiveAccessStatus> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/inclusive-access`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as InclusiveAccessStatus
}

/** Modules AI assistant — structured outline change proposals. */
export type ModulesAiChildCreateOp =
  | 'create_content_page'
  | 'create_assignment'
  | 'create_quiz'
  | 'create_heading'

export type ModulesAiProposal =
  | { op: 'create_module'; title: string }
  | { op: 'rename'; itemId: string; title: string }
  | { op: 'set_published'; itemId: string; published: boolean }
  | {
      op: ModulesAiChildCreateOp
      title: string
      moduleId?: string
      moduleTitle?: string
    }

export type ModulesAiChatResponse = {
  reply: string
  proposals: ModulesAiProposal[]
}

function normalizeModulesAiProposal(raw: unknown): ModulesAiProposal | null {
  if (!raw || typeof raw !== 'object') return null
  const p = raw as Record<string, unknown>
  const op = typeof p.op === 'string' ? p.op : ''
  const title = typeof p.title === 'string' ? p.title.trim() : ''
  if (title && isApiErrorPayloadTitle(title)) return null
  const itemId = typeof p.itemId === 'string' ? p.itemId.trim() : ''
  const moduleId = typeof p.moduleId === 'string' ? p.moduleId.trim() : ''
  const moduleTitle = typeof p.moduleTitle === 'string' ? p.moduleTitle.trim() : ''
  switch (op) {
    case 'create_module':
      return title ? { op, title } : null
    case 'rename':
      return title && itemId ? { op, itemId, title } : null
    case 'set_published':
      return itemId && typeof p.published === 'boolean'
        ? { op, itemId, published: p.published }
        : null
    case 'create_content_page':
    case 'create_assignment':
    case 'create_quiz':
    case 'create_heading':
      if (!title || (!moduleId && !moduleTitle)) return null
      return {
        op,
        title,
        ...(moduleId ? { moduleId } : {}),
        ...(moduleTitle ? { moduleTitle } : {}),
      }
    default:
      return null
  }
}

export async function postModulesAiChat(
  courseCode: string,
  body: {
    message: string
    history?: Array<{ role: 'user' | 'assistant'; content: string }>
  },
): Promise<ModulesAiChatResponse> {
  const res = await authorizedFetch(
    `/api/v1/courses/${encodeURIComponent(courseCode)}/modules-ai/chat`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: body.message,
        history: body.history ?? [],
      }),
    },
  )
  const raw = await parseJson(res)
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const data = raw as { reply?: unknown; proposals?: unknown }
  const proposals = Array.isArray(data.proposals)
    ? data.proposals
        .map((p) => normalizeModulesAiProposal(p))
        .filter((p): p is ModulesAiProposal => p !== null)
    : []
  return {
    reply: typeof data.reply === 'string' ? data.reply : '',
    proposals,
  }
}

