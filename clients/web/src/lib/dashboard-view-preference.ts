/** Helpers for the parent's view of the family on home (#772, DESIGN_TODO M2). */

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
