import { useEffect, useState } from 'react'
import { authorizedFetch } from '../lib/api'

/**
 * M6 — whether the signed-in user may manage institutional service tokens
 * (`/api/v1/admin/tokens`): Global Admins and org admins only.
 *
 * Mirrors the server's `requireOrgTokenAdmin`: `isGlobalAdmin` short-circuits;
 * otherwise `GET /api/v1/me/admin-console-capabilities` reports `canManage` for org admins.
 * When `fetchEnabled` is false (feature off) no request runs and the result is false.
 */
export function useCanManageOrgServiceTokens(fetchEnabled: boolean, isGlobalAdmin: boolean): boolean {
  const [canManage, setCanManage] = useState(false)

  useEffect(() => {
    if (!fetchEnabled || isGlobalAdmin) {
      setCanManage(false)
      return
    }
    let cancelled = false
    void authorizedFetch('/api/v1/me/admin-console-capabilities')
      .then(async (res) => {
        if (!res.ok) return false
        const data = (await res.json().catch(() => ({}))) as { canManage?: boolean }
        return data.canManage === true
      })
      .catch(() => false)
      .then((ok) => {
        if (!cancelled) setCanManage(ok)
      })
    return () => {
      cancelled = true
    }
  }, [fetchEnabled, isGlobalAdmin])

  return fetchEnabled && (isGlobalAdmin || canManage)
}
