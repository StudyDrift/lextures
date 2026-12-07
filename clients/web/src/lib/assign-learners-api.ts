import { authorizedFetch } from './api'
import type { AddEnrollmentsResult } from './add-enrollments-message'
import type { CoursePublic } from './courses-api'
import { readApiErrorMessage } from './errors'

/**
 * Enrolls several managed learners in one course as students. The enrollments endpoint takes the whole
 * list in one request, so no invitation emails are sent and existing enrollments are reported, not
 * duplicated.
 */
export async function assignLearnersToCourse(
  courseCode: string,
  learnerUserIds: readonly string[],
): Promise<AddEnrollmentsResult> {
  const res = await authorizedFetch(`/api/v1/courses/${encodeURIComponent(courseCode)}/enrollments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ learnerUserIds, courseRole: 'student' }),
  })
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  return raw as AddEnrollmentsResult
}

export type AssignCoursesOutcome = {
  assigned: string[]
  alreadyEnrolled: string[]
  failed: { courseCode: string; message: string }[]
}

/** Enrolls one learner in several courses; each course is its own request so one failure does not block the rest. */
export async function assignLearnerToCourses(
  learnerUserId: string,
  courseCodes: readonly string[],
): Promise<AssignCoursesOutcome> {
  const outcome: AssignCoursesOutcome = { assigned: [], alreadyEnrolled: [], failed: [] }
  const results = await Promise.allSettled(courseCodes.map((code) => assignLearnersToCourse(code, [learnerUserId])))
  results.forEach((r, i) => {
    const code = courseCodes[i]
    if (r.status === 'rejected') {
      outcome.failed.push({ courseCode: code, message: r.reason instanceof Error ? r.reason.message : 'Request failed' })
    } else if (r.value.alreadyEnrolled?.length) {
      outcome.alreadyEnrolled.push(code)
    } else {
      outcome.assigned.push(code)
    }
  })
  return outcome
}

export type TeachableCourse = { courseCode: string; title: string }

/** Courses the viewer teaches (and can therefore enroll learners in), excluding archived ones. */
export async function listTeachableCourses(): Promise<TeachableCourse[]> {
  const res = await authorizedFetch('/api/v1/courses')
  const raw: unknown = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(readApiErrorMessage(raw))
  const courses = (raw as { courses?: CoursePublic[] }).courses ?? []
  return courses
    .filter((c) => !c.archived && (c.viewerEnrollmentRoles ?? []).some((r) => r.toLowerCase() === 'teacher'))
    .map((c) => ({ courseCode: c.courseCode, title: c.title }))
}
