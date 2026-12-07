/**
 * Lightweight API helpers for seeding and inspecting state during e2e tests.
 * All requests go directly to the API (bypassing the browser) for speed.
 */

import {
  ALL_COURSE_FEATURE_KEYS,
  NON_POINTER_BOOL_KEYS,
  type CourseFeatureKey,
  extractCourseFeatureFlags,
  readCourseFeatureFlag,
} from '../lib/course-feature-matrix.js'
import { PLATFORM_BOOLEAN_SNAPSHOT_KEYS } from '../lib/platform-feature-matrix.js'

const apiBase = process.env.E2E_API_URL ?? 'http://localhost:8080'

export type CourseFeaturePatch = Partial<Record<CourseFeatureKey, boolean>>

/**
 * Body fields for POST /api/v1/me/dependents when the learner is under 13: the explicit age
 * answer plus parental consent to the current notice. Keep the version in step with
 * `ManagedLearnerNoticeVersion` (server/internal/service/coppa/managed_consent.go).
 */
export const UNDER_13_CONSENT = {
  under13: true,
  parentalConsent: true,
  consentNoticeVersion: 'managed-learner-2026-12-06',
} as const

export interface UserCredentials {
  email: string
  password: string
  displayName?: string
  /** `parent` signup maps to the Student app role (plain signups default to Teacher). */
  accountType?: 'parent'
}

export interface AuthTokens {
  access_token: string
}

export async function apiSignup(creds: UserCredentials): Promise<AuthTokens> {
  const res = await fetch(`${apiBase}/api/v1/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: creds.email,
      password: creds.password,
      display_name: creds.displayName,
      ...(creds.accountType ? { account_type: creds.accountType } : {}),
    }),
  })
  if (res.status === 409) {
    // Avoid logging in as an unrelated account that reused this email in parallel CI.
    if (creds.email.endsWith('@test.invalid')) {
      return apiSignup({
        ...creds,
        email: `e2e-retry-${Date.now()}-${Math.random().toString(36).slice(2, 12)}@test.invalid`,
      })
    }
    return apiLogin(creds)
  }
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Signup failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<AuthTokens>
}

export async function apiLogin(creds: UserCredentials): Promise<AuthTokens> {
  const res = await fetch(`${apiBase}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: creds.email, password: creds.password }),
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Login failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<AuthTokens>
}

export async function apiGetCourse(
  token: string,
  courseCode: string,
): Promise<Record<string, unknown>> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get course failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<Record<string, unknown>>
}

export async function apiCreateCourse(
  token: string,
  payload: { title: string; description?: string; gradeLevels?: string[] },
): Promise<{ courseCode: string; id: string; title: string }> {
  const res = await fetch(`${apiBase}/api/v1/courses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Create course failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{ courseCode: string; id: string; title: string }>
}

export async function apiCreateContentPage(
  token: string,
  courseCode: string,
  moduleId: string,
  title: string,
): Promise<{ id: string; title: string }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/content-pages`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Create content page failed (${res.status}): ${body}`)
  }
  const created = (await res.json()) as { id: string; title: string }
  await apiPublishStructureItem(token, courseCode, created.id)
  return created
}

export async function apiPatchContentPage(
  token: string,
  courseCode: string,
  itemId: string,
  body: { markdown: string },
): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/content-pages/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    },
  )
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Patch content page failed (${res.status}): ${text}`)
  }
}


/** Publish a top-level module (e2e fixtures expect student-visible structure). */
export async function apiPublishModule(
  token: string,
  courseCode: string,
  moduleId: string,
  title: string,
): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title, published: true, visibleFrom: null }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Publish module failed (${res.status}): ${body}`)
  }
}

/** Publish a module child (quiz, assignment, page, …). */
export async function apiPublishStructureItem(
  token: string,
  courseCode: string,
  itemId: string,
): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/structure/items/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ published: true }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Publish structure item failed (${res.status}): ${body}`)
  }
}

export async function apiCreateModule(
  token: string,
  courseCode: string,
  title: string,
): Promise<{ id: string; title: string }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Create module failed (${res.status}): ${body}`)
  }
  const created = (await res.json()) as { id: string; title: string }
  await apiPublishModule(token, courseCode, created.id, created.title || title)
  return created
}

async function apiApproveEnrollmentInvitation(
  memberToken: string,
  courseCode: string,
  enrollmentId: string,
): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/enrollments/${encodeURIComponent(enrollmentId)}/invitation/approve`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${memberToken}` },
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Approve enrollment invitation failed (${res.status}): ${body}`)
  }
}

async function apiFindPendingEnrollmentId(
  memberToken: string,
  courseCode: string,
): Promise<string | null> {
  const res = await fetch(`${apiBase}/api/v1/courses`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`List courses failed (${res.status}): ${body}`)
  }
  const data = (await res.json()) as {
    courses?: Array<{ courseCode: string; viewerPendingEnrollmentId?: string | null }>
  }
  const course = data.courses?.find((c) => c.courseCode === courseCode)
  return course?.viewerPendingEnrollmentId ?? null
}

export type ApiEnrollOptions = {
  /** Approve a pending student invitation as this enrolled user. */
  memberToken?: string
  sectionId?: string
}

export async function apiEnroll(
  token: string,
  courseCode: string,
  emails: string,
  courseRole = 'student',
  options?: string | ApiEnrollOptions,
): Promise<void> {
  const opts: ApiEnrollOptions =
    typeof options === 'string' ? { memberToken: options } : (options ?? {})
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/enrollments`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        emails,
        courseRole,
        ...(opts.sectionId ? { sectionId: opts.sectionId } : {}),
      }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Enroll failed (${res.status}): ${body}`)
  }
  if (opts.memberToken) {
    const enrollmentId = await apiFindPendingEnrollmentId(opts.memberToken, courseCode)
    if (enrollmentId) {
      await apiApproveEnrollmentInvitation(opts.memberToken, courseCode, enrollmentId)
    }
  }
}

export type EnrollmentRow = {
  id: string
  userId: string
  displayName?: string | null
  role: string
}

export async function apiListEnrollments(
  token: string,
  courseCode: string,
): Promise<EnrollmentRow[]> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/enrollments`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`List enrollments failed (${res.status}): ${body}`)
  }
  const data = (await res.json()) as { enrollments?: EnrollmentRow[] }
  return data.enrollments ?? []
}

export async function apiGetFeedChannels(
  token: string,
  courseCode: string,
): Promise<Array<{ id: string; name: string }>> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/feed/channels`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get feed channels failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<Array<{ id: string; name: string }>>
}

export async function apiCreateVibeActivity(
  token: string,
  courseCode: string,
  moduleId: string,
  payload: { title: string; html?: string },
): Promise<{ id: string; title: string }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/vibe-activities`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Create vibe activity failed (${res.status}): ${body}`)
  }
  const created = (await res.json()) as { id: string; title: string }
  await apiPublishStructureItem(token, courseCode, created.id)
  return created
}

export async function apiCreateFeedChannel(
  token: string,
  courseCode: string,
  name: string,
): Promise<{ id: string; name: string }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/feed/channels`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Create feed channel failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{ id: string; name: string }>
}

export async function apiPostFeedMessage(
  token: string,
  courseCode: string,
  channelId: string,
  body: string,
): Promise<{ id: string }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/feed/channels/${encodeURIComponent(channelId)}/messages`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ body, mentionUserIds: [], mentionsEveryone: false }),
    },
  )
  if (!res.ok) {
    const body2 = await res.text()
    throw new Error(`Post feed message failed (${res.status}): ${body2}`)
  }
  return res.json() as Promise<{ id: string }>
}

export async function apiCreateForum(
  token: string,
  courseCode: string,
  name: string,
): Promise<{ id: string; name: string }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/forums`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name, description: '' }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Create forum failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{ id: string; name: string }>
}

export async function apiCreateDiscussionThread(
  token: string,
  courseCode: string,
  forumId: string,
  title: string,
): Promise<{ id: string; title: string }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/forums/${encodeURIComponent(forumId)}/threads`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title,
        // body is json.RawMessage on the server — send a raw TipTap doc object, not a string.
        body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Thread body.' }] }] },
        requirePostFirst: false,
      }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Create discussion thread failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{ id: string; title: string }>
}

export async function apiEnableCourseFeatures(
  token: string,
  courseCode: string,
  features: {
    discussionsEnabled?: boolean
    feedEnabled?: boolean
    notebookEnabled?: boolean
    calendarEnabled?: boolean
    questionBankEnabled?: boolean
  } = {},
): Promise<void> {
  // Preserve existing non-pointer bools; only apply the requested overrides.
  await apiPatchCourseFeatures(token, courseCode, {
    ...(features.feedEnabled !== undefined ? { feedEnabled: features.feedEnabled } : {}),
    ...(features.calendarEnabled !== undefined ? { calendarEnabled: features.calendarEnabled } : {}),
    ...(features.questionBankEnabled !== undefined
      ? { questionBankEnabled: features.questionBankEnabled }
      : {}),
    ...(features.discussionsEnabled !== undefined
      ? { discussionsEnabled: features.discussionsEnabled }
      : {}),
    ...(features.notebookEnabled !== undefined ? { notebookEnabled: features.notebookEnabled } : {}),
  })
}

export async function apiGetSettingsAccount(
  token: string,
): Promise<{ displayName: string | null; email: string }> {
  const res = await fetch(`${apiBase}/api/v1/settings/account`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error(`Get settings failed (${res.status})`)
  return res.json() as Promise<{ displayName: string | null; email: string }>
}

export async function apiCreateAssignment(
  token: string,
  courseCode: string,
  moduleId: string,
  title: string,
): Promise<{ id: string; title: string }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/assignments`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Create assignment failed (${res.status}): ${body}`)
  }
  const created = (await res.json()) as { id: string; title: string }
  await apiPublishStructureItem(token, courseCode, created.id)
  return created
}

export async function apiPatchAssignment(
  token: string,
  courseCode: string,
  assignmentId: string,
  patch: {
    pointsWorth?: number
    postingPolicy?: 'automatic' | 'manual'
  },
): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(assignmentId)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(patch),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Patch assignment failed (${res.status}): ${body}`)
  }
}

export async function apiPutGradingScheme(
  token: string,
  courseCode: string,
  body: { type: string; scaleJson?: unknown; name?: string },
): Promise<{ scheme: { type: string; scaleJson: unknown } | null }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/grading-scheme`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    },
  )
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Put grading scheme failed (${res.status}): ${text}`)
  }
  return res.json() as Promise<{ scheme: { type: string; scaleJson: unknown } | null }>
}

export async function apiGetGradingScheme(
  token: string,
  courseCode: string,
): Promise<{ scheme: { type: string; scaleJson: unknown } | null }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/grading-scheme`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get grading scheme failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{ scheme: { type: string; scaleJson: unknown } | null }>
}

export async function apiGetCourseGrading(
  token: string,
  courseCode: string,
): Promise<{
  gradingScale: string
  sbgEnabled?: boolean
  assignmentGroups?: Array<{
    id: string
    name: string
    sortOrder: number
    weightPercent: number
  }>
}> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/grading`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get course grading failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{
    gradingScale: string
    sbgEnabled?: boolean
    assignmentGroups?: Array<{
      id: string
      name: string
      sortOrder: number
      weightPercent: number
    }>
  }>
}

export async function apiPutCourseGrading(
  token: string,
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
    sbgProficiencyScaleJson?: unknown
    sbgAggregationRule?: string
  },
): Promise<void> {
  const res = await fetch(`${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/grading`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const txt = await res.text()
    throw new Error(`Put course grading failed (${res.status}): ${txt}`)
  }
}

/** Default letter bands mirrored from web grading settings. */
export const E2E_DEFAULT_LETTER_SCALE = [
  { label: 'A', min_pct: 90, gpa: 4 },
  { label: 'B', min_pct: 80, gpa: 3 },
  { label: 'C', min_pct: 70, gpa: 2 },
  { label: 'D', min_pct: 60, gpa: 1 },
  { label: 'F', min_pct: 0, gpa: 0 },
]

export async function apiPutGradebookGrades(
  token: string,
  courseCode: string,
  grades: Record<string, Record<string, string>>,
): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/gradebook/grades`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ grades }),
    },
  )
  if (res.ok) return
  const body = await res.text()
  throw new Error(`Put gradebook grades failed (${res.status}): ${body}`)
}

/** GET `/outcomes` — matches server `CourseOutcomesListResponse`. */
export interface ApiCourseOutcomeLink {
  id: string
  structureItemId: string
  targetKind: string
  itemTitle: string
  measurementLevel: string
  intensityLevel: string
}

export interface ApiCourseOutcome {
  id: string
  title: string
  description: string
  links: ApiCourseOutcomeLink[]
}

/**
 * Non-destructive PATCH for course features.
 *
 * The server treats six fields as plain `bool` (omit → false). This helper GETs the
 * course first, preserves those fields unless explicitly overridden, and only sends
 * pointer/`*bool` keys that the caller provided so omitted nullable flags stay intact.
 */
export async function apiPatchCourseFeatures(
  token: string,
  courseCode: string,
  features: CourseFeaturePatch,
): Promise<Record<string, unknown>> {
  const current = await apiGetCourse(token, courseCode)
  const body: Record<string, boolean> = {}

  for (const key of NON_POINTER_BOOL_KEYS) {
    const uiDefaultOn =
      key === 'notebookEnabled' || key === 'feedEnabled' || key === 'calendarEnabled'
    body[key] =
      features[key] !== undefined
        ? Boolean(features[key])
        : readCourseFeatureFlag(current, key, uiDefaultOn)
  }

  for (const key of ALL_COURSE_FEATURE_KEYS) {
    if ((NON_POINTER_BOOL_KEYS as readonly string[]).includes(key)) continue
    if (features[key] !== undefined) {
      body[key] = Boolean(features[key])
    }
  }

  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/features`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    },
  )
  if (!res.ok) {
    const text = await res.text()
    throw new Error(
      `Patch course features failed (${res.status}) course=${courseCode} keys=${Object.keys(features).join(',')}: ${text}`,
    )
  }
  return res.json() as Promise<Record<string, unknown>>
}

/** Snapshot current feature flags for later restore. */
export async function apiSnapshotCourseFeatures(
  token: string,
  courseCode: string,
): Promise<Partial<Record<CourseFeatureKey, boolean>>> {
  const course = await apiGetCourse(token, courseCode)
  return extractCourseFeatureFlags(course)
}

/** Restore a prior feature-flag snapshot (idempotent; best-effort on failure). */
export async function apiRestoreCourseFeatures(
  token: string,
  courseCode: string,
  snapshot: Partial<Record<CourseFeatureKey, boolean>>,
): Promise<void> {
  await apiPatchCourseFeatures(token, courseCode, snapshot)
}

/** Poll until a course feature flag matches the expected value. */
export async function apiWaitForCourseFeature(
  token: string,
  courseCode: string,
  key: CourseFeatureKey,
  expected: boolean,
  opts: { uiDefaultOn?: boolean; timeoutMs?: number } = {},
): Promise<void> {
  const timeoutMs = opts.timeoutMs ?? 10_000
  const started = Date.now()
  let last: boolean | undefined
  while (Date.now() - started < timeoutMs) {
    const course = await apiGetCourse(token, courseCode)
    last = readCourseFeatureFlag(course, key, opts.uiDefaultOn ?? false)
    if (last === expected) return
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error(
    `Timed out waiting for ${key}=${expected} on course=${courseCode} (last=${String(last)})`,
  )
}

/** Raw PATCH without merge — for authz / contract tests only. */
export async function apiPatchCourseFeaturesRaw(
  token: string | null,
  courseCode: string,
  body: Record<string, unknown>,
): Promise<{ status: number; json: Record<string, unknown> | null; text: string }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/features`,
    {
      method: 'PATCH',
      headers,
      body: JSON.stringify(body),
    },
  )
  const text = await res.text()
  let json: Record<string, unknown> | null = null
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : null
  } catch {
    json = null
  }
  return { status: res.status, json, text }
}

export async function apiArchiveCourseStructureItem(
  token: string,
  courseCode: string,
  itemId: string,
): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/structure/items/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ archived: true }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Archive structure item failed (${res.status}): ${body}`)
  }
}

export async function apiGetCourseSections(
  token: string,
  courseCode: string,
): Promise<Array<{ id: string; sectionCode: string; status: string; name?: string }>> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/sections`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get course sections failed (${res.status}): ${body}`)
  }
  const raw = (await res.json()) as { sections: Array<{ id: string; sectionCode: string; status: string; name?: string }> }
  return raw.sections
}

export async function apiGetCourseOutcomes(
  token: string,
  courseCode: string,
): Promise<{ enrolledLearners: number; outcomes: ApiCourseOutcome[] }> {
  const res = await fetch(`${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/outcomes`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get outcomes failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{ enrolledLearners: number; outcomes: ApiCourseOutcome[] }>
}

export async function apiCreateOutcome(
  token: string,
  courseCode: string,
  title: string,
  description = '',
): Promise<{ id: string; title: string }> {
  const res = await fetch(`${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/outcomes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ title, description }),
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Create outcome failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{ id: string; title: string }>
}

export async function apiCreateOutcomeLink(
  token: string,
  courseCode: string,
  outcomeId: string,
  payload: { structureItemId: string; targetKind: 'assignment' | 'quiz' },
): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/outcomes/${encodeURIComponent(outcomeId)}/links`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        structureItemId: payload.structureItemId,
        targetKind: payload.targetKind,
      }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Create outcome link failed (${res.status}): ${body}`)
  }
}

export interface ApiEnrollmentRow {
  id: string
  userId: string
  role: string
}

export async function apiGetCourseEnrollments(
  token: string,
  courseCode: string,
): Promise<ApiEnrollmentRow[]> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/enrollments`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get enrollments failed (${res.status}): ${body}`)
  }
  const raw = (await res.json()) as { enrollments: ApiEnrollmentRow[] }
  return raw.enrollments
}

export async function apiTransferEnrollmentToSection(
  token: string,
  enrollmentId: string,
  sectionId: string,
): Promise<void> {
  const res = await fetch(`${apiBase}/api/v1/enrollments/${encodeURIComponent(enrollmentId)}/section`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ sectionId }),
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Transfer enrollment to section failed (${res.status}): ${body}`)
  }
}

export interface ApiOutcomesReportOutcome {
  outcomeId: string
  title: string
  nStudents: number
  nAssessed: number
  pctMet: number
  pctNotMet: number
  noAlignments: boolean
  improvementNote: string
}

export async function apiGetOutcomesReport(
  token: string,
  courseCode: string,
): Promise<{ outcomes: ApiOutcomesReportOutcome[]; masteryThreshold: number }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/analytics/outcomes`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get outcomes report failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{ outcomes: ApiOutcomesReportOutcome[]; masteryThreshold: number }>
}

export async function apiRefreshOutcomesReport(token: string, courseCode: string): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/analytics/outcomes/refresh`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Refresh outcomes report failed (${res.status}): ${body}`)
  }
}

export async function apiPostOutcomeImprovementNote(
  token: string,
  courseCode: string,
  outcomeId: string,
  noteText: string,
): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/outcomes/${encodeURIComponent(outcomeId)}/notes`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ noteText }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Save outcome note failed (${res.status}): ${body}`)
  }
}

// ---------------------------------------------------------------------------
// Collaborative documents
// ---------------------------------------------------------------------------

export interface CollabDocApi {
  id: string
  title: string
  docType: 'rich_text' | 'whiteboard'
  updatedAt: string
}

export async function apiListCollabDocs(
  token: string,
  courseCode: string,
): Promise<CollabDocApi[]> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/collab-docs`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`List collab docs failed (${res.status}): ${body}`)
  }
  const raw = (await res.json()) as { docs: CollabDocApi[] }
  return raw.docs
}

export async function apiCreateCollabDoc(
  token: string,
  courseCode: string,
  title: string,
  docType: 'rich_text' | 'whiteboard' = 'rich_text',
): Promise<CollabDocApi> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/collab-docs`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title, docType }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Create collab doc failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<CollabDocApi>
}

export async function apiDeleteCollabDoc(
  token: string,
  courseCode: string,
  docId: string,
): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/collab-docs/${encodeURIComponent(docId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Delete collab doc failed (${res.status}): ${body}`)
  }
}

export async function apiEnableCollabDocs(
  token: string,
  courseCode: string,
): Promise<void> {
  await apiPatchCourseFeatures(token, courseCode, { collabDocsEnabled: true })
}

// ---------------------------------------------------------------------------
// Group Spaces helpers (plan 6.6)
// ---------------------------------------------------------------------------

export async function apiEnableGroupSpaces(
  token: string,
  courseCode: string,
): Promise<void> {
  await apiPatchCourseFeatures(token, courseCode, { groupSpacesEnabled: true })
}

export interface GroupApi {
  id: string
  groupSetId: string
  name: string
  sortOrder: number
  createdAt: string
  memberCount: number
}

export async function apiGetMyGroups(
  token: string,
  courseCode: string,
): Promise<GroupApi[]> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/my-groups`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get my groups failed (${res.status}): ${body}`)
  }
  const raw = (await res.json()) as { groups: GroupApi[] }
  return raw.groups ?? []
}

export async function apiGetAllGroups(
  token: string,
  courseCode: string,
): Promise<GroupApi[]> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/groups`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get all groups failed (${res.status}): ${body}`)
  }
  const raw = (await res.json()) as { groups: GroupApi[] }
  return raw.groups ?? []
}

export async function apiGetGroupChannels(
  token: string,
  courseCode: string,
  groupId: string,
): Promise<Array<{ id: string; name: string }>> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/groups/${encodeURIComponent(groupId)}/feed/channels`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get group channels failed (${res.status}): ${body}`)
  }
  const raw = (await res.json()) as { channels: Array<{ id: string; name: string }> }
  return raw.channels ?? []
}

export async function apiCreateGroupChannel(
  token: string,
  courseCode: string,
  groupId: string,
  name: string,
): Promise<{ id: string; name: string }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/groups/${encodeURIComponent(groupId)}/feed/channels`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Create group channel failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{ id: string; name: string }>
}

export async function apiPostGroupMessage(
  token: string,
  courseCode: string,
  groupId: string,
  channelId: string,
  body: string,
): Promise<{ id: string }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/groups/${encodeURIComponent(groupId)}/feed/channels/${encodeURIComponent(channelId)}/messages`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ body, mentionUserIds: [], mentionsEveryone: false }),
    },
  )
  if (!res.ok) {
    const body2 = await res.text()
    throw new Error(`Post group message failed (${res.status}): ${body2}`)
  }
  return res.json() as Promise<{ id: string }>
}

// ---------------------------------------------------------------------------
// Help widget helpers (plan 6.8)
// ---------------------------------------------------------------------------

export interface HelpArticle {
  title: string
  url: string
  slug: string
}

export async function apiGetContextualArticles(
  token: string,
  route: string,
): Promise<HelpArticle[]> {
  const res = await fetch(
    `${apiBase}/api/v1/help/contextual-articles?route=${encodeURIComponent(route)}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get contextual articles failed (${res.status}): ${body}`)
  }
  const data = (await res.json()) as { articles: HelpArticle[] }
  return data.articles ?? []
}

export interface SupportWidgetConfig {
  orgId: string
  enabled: boolean
  provider: string
  websiteId: string | null
  dpaConfirmedAt: string | null
}

export async function apiGetSupportWidgetConfig(
  token: string,
  orgId: string,
): Promise<SupportWidgetConfig> {
  const res = await fetch(
    `${apiBase}/api/v1/orgs/${encodeURIComponent(orgId)}/settings/support-widget`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get support widget config failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<SupportWidgetConfig>
}

export async function apiPutSupportWidgetConfig(
  token: string,
  orgId: string,
  config: { enabled?: boolean; provider?: string; websiteId?: string; dpaConfirm?: boolean },
): Promise<SupportWidgetConfig> {
  const res = await fetch(
    `${apiBase}/api/v1/orgs/${encodeURIComponent(orgId)}/settings/support-widget`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(config),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Put support widget config failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<SupportWidgetConfig>
}

// ── Instructor insights ──────────────────────────────────────────────────────

export type ApiSignalItem = {
  itemId: string
  title: string
  kind: string
  completionRate: number
  avgScore: number | null
  engagement: number
  difficulty: number | null
  compositeScore: number
  narrative: string
}

export type ApiInsights = {
  courseId: string
  weekOf: string
  generatedAt: string
  workingWell: ApiSignalItem[]
  needsAttention: ApiSignalItem[]
  scatter: { itemId: string; title: string; difficulty: number; engagement: number; flag: string }[]
}

export async function apiGetInsights(token: string, courseCode: string): Promise<ApiInsights> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/analytics/insights`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get insights failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<ApiInsights>
}

export async function apiRefreshInsights(token: string, courseCode: string): Promise<ApiInsights> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/analytics/insights/refresh`,
    { method: 'POST', headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Refresh insights failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<ApiInsights>
}

export async function apiDismissInsightSignal(
  token: string,
  courseCode: string,
  signalKey: string,
  reason: string,
): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/analytics/insights/dismiss`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ signalKey, reason }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Dismiss insight signal failed (${res.status}): ${body}`)
  }
}

export async function apiGetCrossSection(
  token: string,
  courseCode: string,
): Promise<{ sectionId: string; sectionName: string; nStudents: number; avgQuizScore: number | null; completionRate: number }[]> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/analytics/cross-section`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get cross-section failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{ sectionId: string; sectionName: string; nStudents: number; avgQuizScore: number | null; completionRate: number }[]>
}

export async function apiPatchPlatformSettings(
  token: string,
  body: Record<string, unknown> & { updateMask: string[] },
): Promise<void> {
  const res = await fetch(`${apiBase}/api/v1/settings/platform`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Patch platform settings failed (${res.status}): ${text}`)
  }
}

/** Alias used by E2E.2 platform feature contract helpers. */
export const apiPutPlatformSettings = apiPatchPlatformSettings

export async function apiPutPlatformSettingsRaw(
  token: string | null,
  body: Record<string, unknown> & { updateMask?: string[] },
): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  return fetch(`${apiBase}/api/v1/settings/platform`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(body),
  })
}

export async function apiGetPlatformSettings(
  token: string,
): Promise<Record<string, unknown>> {
  const res = await fetch(`${apiBase}/api/v1/settings/platform`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Get platform settings failed (${res.status}): ${text}`)
  }
  return res.json() as Promise<Record<string, unknown>>
}

export async function apiGetPlatformSettingsRaw(token: string | null): Promise<Response> {
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  return fetch(`${apiBase}/api/v1/settings/platform`, { headers })
}

export async function apiGetPlatformFeatures(
  token: string,
): Promise<Record<string, unknown>> {
  const res = await fetch(`${apiBase}/api/v1/platform/features`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Get platform features failed (${res.status}): ${text}`)
  }
  return res.json() as Promise<Record<string, unknown>>
}

/**
 * Snapshot only boolean platform feature keys. Never includes SMTP/SAML/SES secrets.
 */
export async function apiSnapshotPlatformBooleanSettings(
  token: string,
): Promise<Record<string, boolean>> {
  const settings = await apiGetPlatformSettings(token)
  const out: Record<string, boolean> = {}
  for (const key of PLATFORM_BOOLEAN_SNAPSHOT_KEYS) {
    if (typeof settings[key] === 'boolean') {
      out[key] = settings[key] as boolean
    }
  }
  return out
}

/**
 * Restore boolean platform features via updateMask (secret-safe; omits masked secrets).
 */
export async function apiRestorePlatformBooleanSettings(
  token: string,
  snapshot: Record<string, boolean>,
): Promise<void> {
  const keys = Object.keys(snapshot)
  if (keys.length === 0) return
  // Chunk to keep payloads modest and avoid oversized masks.
  const chunkSize = 40
  for (let i = 0; i < keys.length; i += chunkSize) {
    const chunk = keys.slice(i, i + chunkSize)
    const body: Record<string, unknown> & { updateMask: string[] } = {
      updateMask: chunk,
    }
    for (const key of chunk) {
      body[key] = snapshot[key]
    }
    await apiPutPlatformSettings(token, body)
  }
}

export async function apiWaitForPlatformSetting(
  token: string,
  key: string,
  expected: boolean,
  opts?: { timeoutMs?: number },
): Promise<void> {
  const timeoutMs = opts?.timeoutMs ?? 10_000
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    const settings = await apiGetPlatformSettings(token)
    if (settings[key] === expected) return
    await new Promise((r) => setTimeout(r, 150))
  }
  const final = await apiGetPlatformSettings(token)
  throw new Error(
    `Timed out waiting for platform setting ${key}=${expected} (got ${String(final[key])})`,
  )
}

export async function apiWaitForPlatformFeature(
  token: string,
  key: string,
  expected: boolean,
  opts?: { timeoutMs?: number },
): Promise<void> {
  const timeoutMs = opts?.timeoutMs ?? 10_000
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    const features = await apiGetPlatformFeatures(token)
    if (features[key] === expected) return
    await new Promise((r) => setTimeout(r, 150))
  }
  const final = await apiGetPlatformFeatures(token)
  throw new Error(
    `Timed out waiting for platform feature ${key}=${expected} (got ${String(final[key])})`,
  )
}

export type StudentAccommodationApi = {
  id: string
  userId: string
  timeMultiplier: number
}

export async function apiCreateStudentAccommodation(
  token: string,
  userId: string,
  body: {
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
  },
): Promise<StudentAccommodationApi> {
  const res = await fetch(`${apiBase}/api/v1/users/${encodeURIComponent(userId)}/accommodations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Create accommodation failed (${res.status}): ${text}`)
  }
  return res.json() as Promise<StudentAccommodationApi>
}

export async function apiCreateTimedQuiz(
  token: string,
  courseCode: string,
  moduleId: string,
  timeLimitMinutes: number,
): Promise<{ id: string }> {
  const createRes = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/structure/modules/${encodeURIComponent(moduleId)}/quizzes`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ title: 'E2E Accommodations Quiz' }),
    },
  )
  if (!createRes.ok) {
    const body = await createRes.text()
    throw new Error(`Create quiz failed (${createRes.status}): ${body}`)
  }
  const created = (await createRes.json()) as { id: string }
  await apiPublishStructureItem(token, courseCode, created.id)
  const patchRes = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(created.id)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        timeLimitMinutes,
        questions: [
          {
            id: crypto.randomUUID(),
            prompt: 'Pick one.',
            questionType: 'multiple_choice',
            choices: ['A', 'B'],
            correctChoiceIndex: 0,
            multipleAnswer: false,
            answerWithImage: false,
            required: true,
            points: 1,
            estimatedMinutes: 1,
          },
        ],
      }),
    },
  )
  if (!patchRes.ok) {
    const body = await patchRes.text()
    throw new Error(`Patch quiz failed (${patchRes.status}): ${body}`)
  }
  return created
}

export type QuizStartApiResponse = {
  attemptId: string
  startedAt: string
  deadlineAt?: string | null
  extendedTimeActive?: boolean
}

export async function apiStartQuiz(
  token: string,
  courseCode: string,
  itemId: string,
): Promise<QuizStartApiResponse> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/quizzes/${encodeURIComponent(itemId)}/start`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({}),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Quiz start failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<QuizStartApiResponse>
}

export function effectiveTimeLimitSecondsFromStart(start: QuizStartApiResponse): number | null {
  if (!start.deadlineAt) return null
  const ms = new Date(start.deadlineAt).getTime() - new Date(start.startedAt).getTime()
  return Math.round(ms / 1000)
}

export type AccommodationAuditEntryApi = {
  id: string
  studentId: string
  accommodationType: string
  valueApplied: unknown
  context: string
  contextId?: string | null
  appliedAt: string
}

export async function apiFetchAccommodationAuditLog(
  token: string,
  opts?: { studentId?: string; limit?: number },
): Promise<AccommodationAuditEntryApi[]> {
  const params = new URLSearchParams()
  if (opts?.studentId) params.set('studentId', opts.studentId)
  if (opts?.limit != null) params.set('limit', String(opts.limit))
  const qs = params.toString()
  const res = await fetch(`${apiBase}/api/v1/admin/accommodations/audit${qs ? `?${qs}` : ''}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Accommodation audit failed (${res.status}): ${body}`)
  }
  const data = (await res.json()) as { entries?: AccommodationAuditEntryApi[] }
  return data.entries ?? []
}

export async function apiFetchEnrollmentAccommodationSummary(
  token: string,
  enrollmentId: string,
): Promise<{ hasAccommodation: boolean; flags: string[] }> {
  const res = await fetch(
    `${apiBase}/api/v1/enrollments/${encodeURIComponent(enrollmentId)}/accommodation-summary`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Enrollment accommodation summary failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{ hasAccommodation: boolean; flags: string[] }>
}

export async function apiUploadAssignmentSubmission(
  token: string,
  courseCode: string,
  itemId: string,
  text: string,
  filename = 'essay.txt',
): Promise<{ submission: { id: string } }> {
  const fd = new FormData()
  fd.set('file', new Blob([text], { type: 'text/plain' }), filename)
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/submissions/upload`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Upload submission failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{ submission: { id: string } }>
}

export async function apiPutSubmissionGrade(
  token: string,
  courseCode: string,
  assignmentId: string,
  submissionId: string,
  body: {
    pointsEarned: number
    instructorComment?: string
    gradedByAi?: boolean
  },
): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(assignmentId)}/submissions/${encodeURIComponent(submissionId)}/grade`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    },
  )
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Put submission grade failed (${res.status}): ${text}`)
  }
}

export async function apiPatchAssignmentSubmissionTypes(
  token: string,
  courseCode: string,
  assignmentId: string,
): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(assignmentId)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        submissionAllowText: true,
        submissionAllowFileUpload: true,
        postingPolicy: 'manual',
      }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Patch assignment submission types failed (${res.status}): ${body}`)
  }
}

export type AssignToTargetType = 'everyone' | 'section' | 'group' | 'student'

export type AssignToTargetWrite = {
  targetType: AssignToTargetType
  targetId?: string | null
  dueAt?: string | null
  availableFrom?: string | null
  availableUntil?: string | null
}

export async function apiCreateCourseSection(
  token: string,
  courseCode: string,
  sectionCode: string,
  name?: string,
): Promise<{ id: string; sectionCode: string }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/sections`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ sectionCode, ...(name ? { name } : {}) }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Create section failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{ id: string; sectionCode: string }>
}

export async function apiGetAssignToTargets(
  token: string,
  courseCode: string,
  itemId: string,
): Promise<{ targets: unknown[]; orphaned: boolean }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/items/${encodeURIComponent(itemId)}/overrides`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get assign-to targets failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{ targets: unknown[]; orphaned: boolean }>
}

export async function apiPutAssignToTargets(
  token: string,
  courseCode: string,
  itemId: string,
  targets: AssignToTargetWrite[],
): Promise<{ targets: unknown[]; orphaned: boolean }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/items/${encodeURIComponent(itemId)}/overrides`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ targets }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Put assign-to targets failed (${res.status}): ${body}`)
  }
  return res.json() as Promise<{ targets: unknown[]; orphaned: boolean }>
}

export async function apiBulkExtendAssignToDueDate(
  token: string,
  courseCode: string,
  itemId: string,
  enrollmentIds: string[],
  dueAt: string,
): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/items/${encodeURIComponent(itemId)}/overrides/bulk-extend`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ enrollmentIds, dueAt }),
    },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Bulk extend due date failed (${res.status}): ${body}`)
  }
}

export type ApiStructureItem = {
  id: string
  kind: string
  title: string
  dueAt?: string | null
}

export async function apiGetCourseStructure(
  token: string,
  courseCode: string,
): Promise<ApiStructureItem[]> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/structure`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Get course structure failed (${res.status}): ${body}`)
  }
  const raw = (await res.json()) as { items?: ApiStructureItem[] }
  return raw.items ?? []
}

// ---------------------------------------------------------------------------
// Peer Review helpers (plan 3.15)
// ---------------------------------------------------------------------------

const E2E_PLATFORM_ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? 'admin@e2e.test'
const E2E_PLATFORM_ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? 'E2eTestPass1!'

export async function apiGetPlatformAdminToken(): Promise<string> {
  const loginRes = await fetch(`${apiBase}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: E2E_PLATFORM_ADMIN_EMAIL,
      password: E2E_PLATFORM_ADMIN_PASSWORD,
    }),
  })
  if (loginRes.ok) {
    const { access_token } = (await loginRes.json()) as { access_token: string }
    return access_token
  }
  const { access_token } = await apiSignup({
    email: E2E_PLATFORM_ADMIN_EMAIL,
    password: E2E_PLATFORM_ADMIN_PASSWORD,
    displayName: 'E2E Admin',
  })
  return access_token
}

/** Set peer review via Settings → Global platform (requires platform admin). */
export async function apiSetPeerReview(enabled: boolean): Promise<void> {
  const token = await apiGetPlatformAdminToken()
  await apiPatchPlatformSettings(token, {
    ffPeerReview: enabled,
    updateMask: ['ffPeerReview'],
  })
}

/** Enable peer review via Settings → Global platform (requires platform admin). */
export async function apiEnablePeerReview(): Promise<void> {
  await apiSetPeerReview(true)
}

export async function apiPutPeerReviewConfig(
  token: string,
  courseCode: string,
  itemId: string,
  body: Record<string, unknown>,
): Promise<void> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/peer-review`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    },
  )
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Put peer review config failed (${res.status}): ${text}`)
  }
}

export async function apiPostPeerReviewAllocate(
  token: string,
  courseCode: string,
  itemId: string,
): Promise<{ allocationsCreated: number }> {
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/assignments/${encodeURIComponent(itemId)}/peer-review/allocate`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    },
  )
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Peer review allocate failed (${res.status}): ${text}`)
  }
  return res.json() as Promise<{ allocationsCreated: number }>
}

export async function apiGetPeerReviewAssigned(token: string): Promise<unknown[]> {
  const res = await fetch(`${apiBase}/api/v1/peer-review/assigned`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Get peer review assigned failed (${res.status}): ${text}`)
  }
  const raw = (await res.json()) as { allocations?: unknown[] }
  return raw.allocations ?? []
}

/** Upload a file into the course files manager (`POST .../files/items`). */
export async function apiUploadCourseManagedFile(
  token: string,
  courseCode: string,
  file: { name: string; mimeType: string; bytes: Uint8Array },
): Promise<{ id: string; displayName: string; mimeType: string }> {
  const params = new URLSearchParams({ filename: file.name })
  const res = await fetch(
    `${apiBase}/api/v1/courses/${encodeURIComponent(courseCode)}/files/items?${params.toString()}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': file.mimeType || 'application/octet-stream',
      },
      body: Buffer.from(file.bytes),
    },
  )
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Upload managed course file failed (${res.status}): ${text}`)
  }
  return res.json() as Promise<{ id: string; displayName: string; mimeType: string }>
}
