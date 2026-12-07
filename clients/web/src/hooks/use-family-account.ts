import { useEffect, useState } from 'react'
import { usePlatformFeatures } from '../context/platform-features-context'
import { getAccountType } from '../lib/auth'
import { getCachedHasParentChildren, setCachedHasParentChildren } from '../lib/dashboard-view-preference'
import { isImpersonating } from '../lib/impersonation'
import { isManagedLearnerSession } from '../lib/managed-learner-session'
import { listDependents, type ManagedDependent } from '../lib/managed-learners-api'

/**
 * One source for "is this a family account?" and "who are this account's managed learners?" (M1).
 *
 * - `useIsFamilyAccount` — synchronous check (parent account type, or known to have children).
 * - `useManagedLearners` — the learner list, fetched once per page session and shared by every caller.
 * - `useTeachesOwnLearners` — family wording/defaults on teaching screens.
 * - `refreshManagedLearners` / `invalidateFamilyAccount` — call after adding or removing a learner.
 *
 * A child (managed-learner) session never requests `/me/dependents`.
 */

const FAMILY_ACCOUNT_EVENT = 'lextures-family-account-changed'

let cached: Promise<ManagedDependent[]> | null = null

function notifyFamilyAccountChanged(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(FAMILY_ACCOUNT_EVENT))
}

function rememberHasChildren(learners: ManagedDependent[]): void {
  if (learners.length > 0 && !getCachedHasParentChildren()) {
    setCachedHasParentChildren(true)
    notifyFamilyAccountChanged()
  }
}

/** Fetches the learner list now (rejects on failure) and shares the result with every hook caller. */
export function refreshManagedLearners(): Promise<ManagedDependent[]> {
  if (isManagedLearnerSession()) {
    cached = Promise.resolve([])
    return cached
  }
  const request = listDependents().then((learners) => {
    rememberHasChildren(learners)
    return learners
  })
  cached = request.catch(() => {
    cached = null
    return []
  })
  void cached.then(() => notifyFamilyAccountChanged())
  return request
}

/** The shared learner list; fetched on first use. Never rejects (falls back to an empty list). */
export function loadManagedLearners(): Promise<ManagedDependent[]> {
  if (cached) return cached
  return refreshManagedLearners().catch(() => [])
}

/** Drop the shared learner list and ask every family hook to re-read (e.g. after adding a child). */
export function invalidateFamilyAccount(): void {
  cached = null
  notifyFamilyAccountChanged()
}

/** Parent-type account, or an account already known to have children (dashboard probe, #772). */
export function isFamilyAccount(): boolean {
  if (isImpersonating()) return false
  return getAccountType() === 'parent' || getCachedHasParentChildren()
}

function useFamilyAccountVersion(): number {
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1)
    window.addEventListener('studydrift-auth-token', bump)
    window.addEventListener(FAMILY_ACCOUNT_EVENT, bump)
    window.addEventListener('storage', bump)
    return () => {
      window.removeEventListener('studydrift-auth-token', bump)
      window.removeEventListener(FAMILY_ACCOUNT_EVENT, bump)
      window.removeEventListener('storage', bump)
    }
  }, [])
  return version
}

/**
 * True for a parent / family account (M1): the sidebar shows Family, Learners, Courses,
 * Records and Messages instead of the learner tools. False during Learn-as / view-as.
 */
export function useIsFamilyAccount(): boolean {
  void useFamilyAccountVersion()
  return isFamilyAccount()
}

export type ManagedLearnersState = {
  learners: ManagedDependent[]
  loading: boolean
}

/** The viewer's managed learners (children added under Learners). Empty in a child session. */
export function useManagedLearners(): ManagedLearnersState {
  const { ffHomeschoolManagedLearners, loading: featuresLoading } = usePlatformFeatures()
  const version = useFamilyAccountVersion()
  const [learners, setLearners] = useState<ManagedDependent[] | null>(null)

  useEffect(() => {
    if (featuresLoading) return
    if (!ffHomeschoolManagedLearners || isManagedLearnerSession()) {
      setLearners([])
      return
    }
    let cancelled = false
    void loadManagedLearners().then((list) => {
      if (!cancelled) setLearners(list)
    })
    return () => {
      cancelled = true
    }
  }, [featuresLoading, ffHomeschoolManagedLearners, version])

  return { learners: learners ?? [], loading: featuresLoading || learners == null }
}

/**
 * Family wording and defaults for teaching screens (enrollments, course creation): a family account
 * or any account that manages at least one learner.
 */
export function useTeachesOwnLearners(): boolean {
  const familyAccount = useIsFamilyAccount()
  const { learners } = useManagedLearners()
  return familyAccount || learners.length > 0
}
