import { apiUrl, authorizedFetch } from './api'
import { clearImpersonationToken, getImpersonationToken, setAccessToken, setImpersonationToken } from './auth'
import { discardImpersonationBackup } from './impersonation'
import { isManagedLearnerSession } from './managed-learner-session'
import { applyAuthTokenResponse, clearRefreshToken, clearSessionTokens, getRefreshToken } from './session-tokens'

export type ManagedDependent = {
  id: string
  displayName: string
  gradeLevel?: string | null
  relationship: string
  linkId: string
  status: string
  coppaMinor: boolean
  createdAt: string
  /** Family-device sign-in (#771). */
  signInMethod?: 'none' | 'pin' | 'picture'
  signInLockedUntil?: string | null
}

export type DependentCourseEnrollment = {
  dependentId: string
  displayName: string
  courseCode: string
  courseTitle: string
  enrollmentId: string
}

export async function listDependentCourses(): Promise<DependentCourseEnrollment[]> {
  const res = await authorizedFetch('/api/v1/me/dependents/courses')
  if (!res.ok) {
    const raw = await res.json().catch(() => ({}))
    throw new Error((raw as { error?: { message?: string } })?.error?.message || 'Failed to load learner courses')
  }
  const data = (await res.json()) as { enrollments?: DependentCourseEnrollment[] }
  return data.enrollments ?? []
}

/** The signed-in adult's managed learners. A child (managed-learner) session has none and never asks. */
export async function listDependents(): Promise<ManagedDependent[]> {
  if (isManagedLearnerSession()) return []
  const res = await authorizedFetch('/api/v1/me/dependents')
  if (!res.ok) {
    const raw = await res.json().catch(() => ({}))
    throw new Error((raw as { error?: { message?: string } })?.error?.message || 'Failed to load learners')
  }
  const data = (await res.json()) as { dependents?: ManagedDependent[] }
  return data.dependents ?? []
}

type CreateDependentInput = {
  displayName: string
  gradeLevel?: string
  /** The parent's explicit answer; the server treats a missing answer as under 13. */
  under13: boolean
  /** Required (true) when `under13` is true: the parent agreed to the consent notice. */
  parentalConsent?: boolean
  /** Required when `under13` is true: version of the notice the parent was shown. */
  consentNoticeVersion?: string
}

export async function createDependent(input: CreateDependentInput): Promise<ManagedDependent> {
  const res = await authorizedFetch('/api/v1/me/dependents', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!res.ok) {
    const raw = await res.json().catch(() => ({}))
    throw new Error((raw as { error?: { message?: string } })?.error?.message || 'Failed to add learner')
  }
  return (await res.json()) as ManagedDependent
}

export async function patchDependent(
  id: string,
  input: { displayName?: string; gradeLevel?: string | null },
): Promise<ManagedDependent> {
  const res = await authorizedFetch(`/api/v1/me/dependents/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!res.ok) {
    const raw = await res.json().catch(() => ({}))
    throw new Error((raw as { error?: { message?: string } })?.error?.message || 'Failed to update learner')
  }
  return (await res.json()) as ManagedDependent
}

export async function deleteDependent(id: string): Promise<void> {
  const res = await authorizedFetch(`/api/v1/me/dependents/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
  if (!res.ok && res.status !== 204) {
    const raw = await res.json().catch(() => ({}))
    throw new Error((raw as { error?: { message?: string } })?.error?.message || 'Failed to remove learner')
  }
}

/**
 * Starts Learn-as. The parent's own tokens are dropped from this browser (C5): the learner
 * token becomes the only credential, so getting back to the parent account needs the
 * parent's password ({@link exitLearnAsToParent}), not just a click.
 */
export async function startLearnAs(dependentId: string): Promise<void> {
  const res = await authorizedFetch(`/api/v1/me/dependents/${encodeURIComponent(dependentId)}/sessions`, {
    method: 'POST',
  })
  if (!res.ok) {
    const raw = await res.json().catch(() => ({}))
    throw new Error((raw as { error?: { message?: string } })?.error?.message || 'Failed to start Learn as')
  }
  const data = (await res.json()) as { accessToken: string }
  const parentRefresh = getRefreshToken()
  discardImpersonationBackup()
  setImpersonationToken(data.accessToken)
  // Replace (not clear) the parent access token so screens that read it still see a signed-in learner.
  setAccessToken(data.accessToken)
  clearRefreshToken()
  if (parentRefresh) {
    // Revoke the parent's refresh token on the server too, so a copy of it cannot restore the parent.
    try {
      await fetch(apiUrl('/api/v1/auth/logout'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: parentRefresh }),
      })
    } catch {
      /* best effort: the token is already gone from this browser */
    }
  }
}

export class LearnAsExitError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'LearnAsExitError'
    this.status = status
  }
}

/**
 * Leaves Learn-as with the parent's password. Returns `restored` when the parent session is
 * back, or `sign-in` when the parent must sign in again (session expired, or the account
 * uses MFA). Throws {@link LearnAsExitError} for a wrong password or too many tries.
 */
export async function exitLearnAsToParent(password: string): Promise<'restored' | 'sign-in'> {
  const token = getImpersonationToken()
  if (!token) {
    clearSessionTokens()
    return 'sign-in'
  }
  const res = await fetch(apiUrl('/api/v1/me/dependents/sessions/current/exit'), {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  })
  if (res.status === 401) {
    // The learner session has ended; the parent signs in again (still needs the password).
    clearImpersonationToken()
    clearSessionTokens()
    return 'sign-in'
  }
  if (!res.ok) {
    const raw = await res.json().catch(() => ({}))
    const msg = (raw as { error?: { message?: string } })?.error?.message
    throw new LearnAsExitError(
      res.status === 403 ? "That password didn't match." : msg || 'Could not leave Learn-as. Try again.',
      res.status,
    )
  }
  const data = (await res.json()) as Parameters<typeof applyAuthTokenResponse>[0]
  clearImpersonationToken()
  if (!data.access_token) {
    // MFA accounts finish on the sign-in page.
    clearSessionTokens()
    return 'sign-in'
  }
  applyAuthTokenResponse(data)
  return 'restored'
}

/** Ends the Learn-as session on the server and signs this browser out completely. */
export async function endLearnAsAndSignOut(): Promise<void> {
  const token = getImpersonationToken()
  try {
    if (token) {
      await fetch(apiUrl('/api/v1/me/dependents/sessions/current'), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
    }
  } catch {
    /* still clear locally */
  } finally {
    clearImpersonationToken()
    clearSessionTokens()
  }
}
