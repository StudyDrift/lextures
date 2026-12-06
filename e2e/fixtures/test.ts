/**
 * Extended Playwright fixtures providing pre-authenticated pages and seeded data.
 */
import { test as base, type Page } from '@playwright/test'
import { apiSignup, apiCreateCourse, apiCreateModule, apiEnroll, apiPatchCourseFeatures } from './api.js'

export interface UserCredentials {
  email: string
  password: string
  displayName?: string
}

export interface SeededCourse {
  courseCode: string
  title: string
  description?: string
  instructorToken: string
  instructorEmail: string
  studentToken: string
  studentEmail: string
  moduleId: string
  moduleTitle: string
}

export interface TestFixtures {
  authedToken: string
  authedPage: Page
  seededCourse: SeededCourse
  coursePage: Page
  /**
   * A course seeded once per worker and reused across tests. Only for tests that
   * never change it (no writes through the UI or API); use `seededCourse` otherwise.
   */
  sharedCourse: SeededCourse
  sharedCoursePage: Page
}

export interface WorkerFixtures {
  workerSharedCourse: { course: SeededCourse; seededAt: number }
}

let _seq = 0
export function uniqueEmail(label = 'user'): string {
  const worker = process.env.TEST_PARALLEL_INDEX ?? '0'
  return `e2e-${label}-w${worker}-${Date.now()}-${++_seq}-${Math.random().toString(36).slice(2, 10)}@test.invalid`
}

let _injectSeq = 0

/**
 * Inject a JWT and suppress all one-time onboarding modals so they never block tests.
 *
 * Seeds localStorage from an init script so the app boots authenticated on the first
 * load (one navigation instead of two). Each call gets a sequence number recorded in
 * sessionStorage, so a script applies once per tab: later reloads do not undo a
 * sign-out or a token a test set by hand, and the most recent call wins when a test
 * switches users on the same page.
 */
export async function injectToken(page: Page, token: string) {
  const seq = ++_injectSeq
  await page.addInitScript(
    ({ t, s }) => {
      if (window.top !== window) return
      const marker = 'e2e-inject-token-seq'
      if (Number(sessionStorage.getItem(marker) ?? '0') >= s) return
      sessionStorage.setItem(marker, String(s))
      localStorage.setItem('studydrift_access_token', t)
      localStorage.setItem('lextures-search-shortcut-tip-dismissed', '1')
      localStorage.setItem(
        'lextures.onboarding.v1',
        JSON.stringify({ student: true, teacher: true, admin: true }),
      )
    },
    { t: token, s: seq },
  )
  await page.goto('/')
}

/** The main sidebar nav — confirms the user is authenticated and the app shell is loaded. */
export function mainNav(page: Page) {
  return page.getByRole('navigation', { name: 'Main' })
}

/** Reseed the worker's shared course before its 15-minute access tokens get close to expiry. */
const SHARED_COURSE_MAX_AGE_MS = 10 * 60 * 1000

/** Instructor + enrolled student + one module, with the common course features turned on. */
export async function seedCourse(): Promise<SeededCourse> {
  const instructorEmail = uniqueEmail('inst')
  const { access_token: instructorToken } = await apiSignup({
    email: instructorEmail,
    password: 'E2eTestPass1!',
    displayName: 'E2E Instructor',
  })

  const studentEmail = uniqueEmail('student')
  const { access_token: studentToken } = await apiSignup({
    email: studentEmail,
    password: 'E2eTestPass1!',
    displayName: 'E2E Student',
    accountType: 'parent',
  })

  const course = await apiCreateCourse(instructorToken, { title: 'E2E Test Course' })
  // Re-enroll the instructor via the enrollment endpoint so RefreshManagedGrantsForCourseUser
  // runs and inserts the user_course_grants row for item:create.  CreateCourse only inserts
  // the course_enrollments row without triggering the grant refresh.
  await apiEnroll(instructorToken, course.courseCode, instructorEmail, 'teacher')
  await apiEnroll(instructorToken, course.courseCode, studentEmail, 'student', studentToken)
  const mod = await apiCreateModule(instructorToken, course.courseCode, 'Unit 1')

  // Enable common course features so UI menus (feed, discussions, collab docs, sections, etc.)
  // and add-item options are consistently present for e2e tests that rely on them.
  await apiPatchCourseFeatures(instructorToken, course.courseCode, {
    feedEnabled: true,
    calendarEnabled: true,
    questionBankEnabled: true,
    discussionsEnabled: true,
    notebookEnabled: true,
    collabDocsEnabled: true,
    groupSpacesEnabled: true,
    sectionsEnabled: true,
    contentToolsEnabled: true,
  }).catch(() => {})

  return {
    courseCode: course.courseCode,
    title: course.title,
    instructorToken,
    instructorEmail,
    studentToken,
    studentEmail,
    moduleId: mod.id,
    moduleTitle: mod.title ?? 'Unit 1',
  }
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  authedToken: async ({ }, use) => {
    const { access_token } = await apiSignup({
      email: uniqueEmail('auth'),
      password: 'E2eTestPass1!',
    })
    await use(access_token)
  },

  authedPage: async ({ page, authedToken }, use) => {
    await injectToken(page, authedToken)
    await use(page)
  },

  seededCourse: [
    async ({ }, use) => {
      await use(await seedCourse())
    },
    { scope: 'test' },
  ],

  sharedCourse: async ({ workerSharedCourse }, use) => {
    // Access tokens live 15 minutes; reseed rather than hand a test a token near expiry.
    if (Date.now() - workerSharedCourse.seededAt > SHARED_COURSE_MAX_AGE_MS) {
      workerSharedCourse.seededAt = Date.now()
      workerSharedCourse.course = await seedCourse()
    }
    await use(workerSharedCourse.course)
  },

  workerSharedCourse: [
    async ({ }, use) => {
      await use({ course: await seedCourse(), seededAt: Date.now() })
    },
    { scope: 'worker' },
  ],

  coursePage: async ({ page, seededCourse }, use) => {
    await injectToken(page, seededCourse.instructorToken)
    await use(page)
  },

  sharedCoursePage: async ({ page, sharedCourse }, use) => {
    await injectToken(page, sharedCourse.instructorToken)
    await use(page)
  },
})

export { expect } from '@playwright/test'
