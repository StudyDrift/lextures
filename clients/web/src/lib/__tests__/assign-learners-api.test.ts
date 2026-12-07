import { beforeEach, describe, expect, it, vi } from 'vitest'

const authorizedFetch = vi.fn()
vi.mock('../api', () => ({ authorizedFetch: (...args: unknown[]) => authorizedFetch(...args) }))

import { assignLearnerToCourses, assignLearnersToCourse, listTeachableCourses } from '../assign-learners-api'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

describe('assign-learners-api', () => {
  beforeEach(() => authorizedFetch.mockReset())

  it('enrolls several learners in one request as students', async () => {
    authorizedFetch.mockResolvedValueOnce(json({ added: ['u1', 'u2'] }))
    const res = await assignLearnersToCourse('MATH-1', ['u1', 'u2'])
    expect(res.added).toEqual(['u1', 'u2'])
    const [url, init] = authorizedFetch.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/v1/courses/MATH-1/enrollments')
    expect(JSON.parse(init.body as string)).toEqual({ learnerUserIds: ['u1', 'u2'], courseRole: 'student' })
  })

  it('assigns one learner to several courses and reports each outcome', async () => {
    authorizedFetch
      .mockResolvedValueOnce(json({ added: ['u1'] }))
      .mockResolvedValueOnce(json({ alreadyEnrolled: ['u1'] }))
      .mockResolvedValueOnce(json({ error: { message: 'Nope' } }, 403))
    const out = await assignLearnerToCourses('u1', ['A', 'B', 'C'])
    expect(out.assigned).toEqual(['A'])
    expect(out.alreadyEnrolled).toEqual(['B'])
    expect(out.failed.map((f) => f.courseCode)).toEqual(['C'])
  })

  it('lists only courses the viewer teaches and skips archived ones', async () => {
    authorizedFetch.mockResolvedValueOnce(
      json({
        courses: [
          { courseCode: 'A', title: 'Art', archived: false, viewerEnrollmentRoles: ['teacher'] },
          { courseCode: 'B', title: 'Bio', archived: true, viewerEnrollmentRoles: ['teacher'] },
          { courseCode: 'C', title: 'Chem', archived: false, viewerEnrollmentRoles: ['student'] },
        ],
      }),
    )
    expect(await listTeachableCourses()).toEqual([{ courseCode: 'A', title: 'Art' }])
  })
})
