import { authorizedFetch } from './api'

/**
 * Org id from a `GET /api/v1/me` body. The API returns it as `org.id`; the
 * flat `orgId` is accepted for older responses.
 */
export function orgIdFromMe(me: unknown): string | null {
  if (!me || typeof me !== 'object') return null
  const m = me as { org?: { id?: unknown } | null; orgId?: unknown }
  const nested = m.org?.id
  if (typeof nested === 'string' && nested) return nested
  if (typeof m.orgId === 'string' && m.orgId) return m.orgId
  return null
}

/** Current user's org id, or null when the profile has none. Throws when `/me` fails. */
export async function fetchMyOrgId(): Promise<string | null> {
  const res = await authorizedFetch('/api/v1/me')
  if (!res.ok) throw new Error('Could not load profile.')
  return orgIdFromMe(await res.json())
}
