import type { DependentCourseEnrollment, ManagedDependent } from './managed-learners-api'

/**
 * Family setup (DESIGN_TODO C1): add a child → give them a course → set up their sign-in.
 *
 * Completion is derived from data the parent already owns (learners, their enrollments and their
 * sign-in method), so it follows the parent across devices without a separate server flag. Only
 * the "skip" choice is remembered locally, per user.
 */
export type FamilySetupStep = 'addChild' | 'addCourse' | 'signIn' | 'done'

export type FamilySetupState = {
  step: FamilySetupStep
  /** Learner the current step acts on (the first one still missing that piece). */
  learner: ManagedDependent | null
  completed: Record<Exclude<FamilySetupStep, 'done'>, boolean>
}

function isActive(d: ManagedDependent): boolean {
  return !d.status || d.status === 'active'
}

function hasSignIn(d: ManagedDependent): boolean {
  return d.signInMethod === 'pin' || d.signInMethod === 'picture'
}

export function familySetupState(
  dependents: readonly ManagedDependent[],
  enrollments: readonly DependentCourseEnrollment[],
): FamilySetupState {
  const learners = dependents.filter(isActive)
  const enrolledIds = new Set(enrollments.map((e) => e.dependentId))
  const addChild = learners.length > 0
  const addCourse = learners.some((d) => enrolledIds.has(d.id))
  const signIn = learners.some(hasSignIn)
  const completed = { addChild, addCourse, signIn }
  if (!addChild) return { step: 'addChild', learner: null, completed }
  if (!addCourse) return { step: 'addCourse', learner: learners[0], completed }
  if (!signIn) {
    const target = learners.find((d) => enrolledIds.has(d.id)) ?? learners[0]
    return { step: 'signIn', learner: target, completed }
  }
  return { step: 'done', learner: null, completed }
}

/**
 * Who gets the family setup in place of the first-run dashboard: full (standard) accounts that can
 * create courses while managed learners are on. School-parent (view-only) and child accounts never do.
 */
export function familySetupEligible(signals: {
  homeschoolEnabled: boolean
  accountType: string | null
  canCreateCourses: boolean
}): boolean {
  if (!signals.homeschoolEnabled || !signals.canCreateCourses) return false
  const at = signals.accountType ?? 'standard'
  return at === 'standard' || at === ''
}

const DISMISS_PREFIX = 'lextures.familySetupSkipped.'

export function isFamilySetupSkipped(userId: string | null): boolean {
  if (!userId) return false
  try {
    return localStorage.getItem(DISMISS_PREFIX + userId) === '1'
  } catch {
    return false
  }
}

export function setFamilySetupSkipped(userId: string | null, skipped: boolean): void {
  if (!userId) return
  try {
    if (skipped) localStorage.setItem(DISMISS_PREFIX + userId, '1')
    else localStorage.removeItem(DISMISS_PREFIX + userId)
  } catch {
    // Ignore storage errors (private mode).
  }
}
