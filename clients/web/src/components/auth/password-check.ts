import { useEffect, useState } from 'react'
import { apiUrl } from '../../lib/api'
import { DEFAULT_PASSWORD_POLICY, parsePasswordPolicy, type PasswordPolicy } from './auth-validation'

export type PasswordCheckResult = {
  ok: boolean
  breached: boolean
  breachCheckAvailable: boolean
  violations: string[]
  detail?: string
}

/**
 * Pre-submit check against the server's password rules and breach list
 * (`POST /api/v1/auth/password-check`). The server queries Have I Been Pwned with
 * k-anonymity, so only a 5-character hash prefix ever leaves Lextures.
 * Returns null when the check could not run (rate-limited, offline) — callers then
 * rely on the signup / reset request, which enforces the same rules.
 */
export async function checkPassword(password: string, signal?: AbortSignal): Promise<PasswordCheckResult | null> {
  try {
    const res = await fetch(apiUrl('/api/v1/auth/password-check'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
      signal,
    })
    if (!res.ok) return null
    const raw = (await res.json().catch(() => null)) as Partial<PasswordCheckResult> | null
    if (!raw || typeof raw.ok !== 'boolean') return null
    return {
      ok: raw.ok,
      breached: raw.breached === true,
      breachCheckAvailable: raw.breachCheckAvailable !== false,
      violations: Array.isArray(raw.violations) ? raw.violations : [],
      detail: typeof raw.detail === 'string' ? raw.detail : undefined,
    }
  } catch {
    return null
  }
}

/** Loads the public password policy; `null` until loaded (callers use defaults meanwhile). */
export function usePasswordPolicy(): PasswordPolicy | null {
  const [policy, setPolicy] = useState<PasswordPolicy | null>(null)
  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const res = await fetch(apiUrl('/api/v1/auth/password-policy'))
        const raw: unknown = await res.json().catch(() => ({}))
        if (!res.ok || cancelled) return
        setPolicy(parsePasswordPolicy(raw))
      } catch {
        /* ignore — server enforces policy */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])
  return policy
}

export { DEFAULT_PASSWORD_POLICY }
