/** Which home dashboard a parent who also teaches prefers (#772). */
export type DashboardViewPreference = 'parent' | 'teacher'

const KEY = 'lextures.dashboardView'

export function getDashboardViewPreference(): DashboardViewPreference | null {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'parent' || v === 'teacher' ? v : null
  } catch {
    return null
  }
}

export function setDashboardViewPreference(v: DashboardViewPreference): void {
  try {
    localStorage.setItem(KEY, v)
  } catch {
    // Ignore storage errors (private mode).
  }
}

/** Parents land on Parent home unless they explicitly chose the teacher view. */
export function shouldShowParentHome(hasChildren: boolean, pref: DashboardViewPreference | null): boolean {
  return hasChildren && pref !== 'teacher'
}

/** Formats seconds as "1h 05m" / "12m" / "0m". */
export function formatTimeSpent(totalSeconds: number): string {
  const mins = Math.max(0, Math.floor(totalSeconds / 60))
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h === 0) return `${m}m`
  return `${h}h ${String(m).padStart(2, '0')}m`
}

/** Child's progress page for one course enrollment. */
export function parentProgressHref(courseCode: string, enrollmentId: string): string {
  return `/courses/${encodeURIComponent(courseCode)}/students/${encodeURIComponent(enrollmentId)}/progress`
}

const CHILDREN_KEY = 'lextures.hasParentChildren'

/** Last known answer to "does this account have children?" so returning parents skip a flash. */
export function getCachedHasParentChildren(): boolean {
  try {
    return localStorage.getItem(CHILDREN_KEY) === '1'
  } catch {
    return false
  }
}

export function setCachedHasParentChildren(v: boolean): void {
  try {
    if (v) localStorage.setItem(CHILDREN_KEY, '1')
    else localStorage.removeItem(CHILDREN_KEY)
  } catch {
    // Ignore storage errors.
  }
}

/**
 * Whether `/api/v1/parent/children` can answer for this viewer. The endpoint returns 403 for
 * accounts with no children, so the dashboard only probes it when something already points to
 * a parent: the Parent role, an earlier positive answer, or managed learners (homeschool #772).
 */
export function mayHaveParentChildren(signals: {
  hasParentPermission: boolean
  cachedHasChildren: boolean
  hasManagedDependents: boolean
}): boolean {
  return signals.hasParentPermission || signals.cachedHasChildren || signals.hasManagedDependents
}
