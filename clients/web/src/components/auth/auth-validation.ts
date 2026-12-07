/**
 * Client-side validation for logged-out auth forms (M7). Returns i18n keys in the `auth`
 * namespace (English copy lives in `public/locales/en/auth.json`) so forms can show inline,
 * field-level errors instead of browser validation bubbles. The server remains the authority.
 */

export type PasswordPolicy = {
  minLength: number
  requireUpper: boolean
  requireLower: boolean
  requireDigit: boolean
  requireSpecial: boolean
  checkHibp: boolean
}

export const DEFAULT_PASSWORD_POLICY: PasswordPolicy = {
  minLength: 8,
  requireUpper: false,
  requireLower: false,
  requireDigit: false,
  requireSpecial: false,
  checkHibp: true,
}

/** Parses `GET /api/v1/auth/password-policy`; missing fields fall back to defaults. */
export function parsePasswordPolicy(raw: unknown): PasswordPolicy {
  const p = (raw ?? {}) as Partial<Record<keyof PasswordPolicy, unknown>>
  return {
    minLength: typeof p.minLength === 'number' ? p.minLength : DEFAULT_PASSWORD_POLICY.minLength,
    requireUpper: !!p.requireUpper,
    requireLower: !!p.requireLower,
    requireDigit: !!p.requireDigit,
    requireSpecial: !!p.requireSpecial,
    checkHibp: p.checkHibp !== false,
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type AuthValidationKey =
  | 'auth.validation.emailRequired'
  | 'auth.validation.emailInvalid'
  | 'auth.validation.passwordRequired'
  | 'auth.validation.passwordTooShort'
  | 'auth.validation.passwordNeedsUpper'
  | 'auth.validation.passwordNeedsLower'
  | 'auth.validation.passwordNeedsDigit'
  | 'auth.validation.passwordNeedsSymbol'
  | 'auth.validation.passwordMismatch'

export function validateEmail(email: string): AuthValidationKey | null {
  const v = email.trim()
  if (!v) return 'auth.validation.emailRequired'
  if (!EMAIL_RE.test(v)) return 'auth.validation.emailInvalid'
  return null
}

/** Required-only check (sign-in: never apply new-password rules to an existing password). */
export function validatePasswordPresent(password: string): AuthValidationKey | null {
  return password ? null : 'auth.validation.passwordRequired'
}

/** Mirrors server `passwordpolicy.LocalViolations` for new passwords; first failure wins. */
export function validateNewPassword(password: string, policy: PasswordPolicy): AuthValidationKey | null {
  if (!password) return 'auth.validation.passwordRequired'
  // Server counts UTF-8 bytes (Go len()).
  if (new TextEncoder().encode(password).length < policy.minLength) {
    return 'auth.validation.passwordTooShort'
  }
  if (policy.requireUpper && !/\p{Lu}/u.test(password)) return 'auth.validation.passwordNeedsUpper'
  if (policy.requireLower && !/\p{Ll}/u.test(password)) return 'auth.validation.passwordNeedsLower'
  if (policy.requireDigit && !/\p{Nd}/u.test(password)) return 'auth.validation.passwordNeedsDigit'
  if (policy.requireSpecial && !/[^\p{L}\p{Nd}]/u.test(password)) return 'auth.validation.passwordNeedsSymbol'
  return null
}

export function validatePasswordConfirm(password: string, confirm: string): AuthValidationKey | null {
  if (!confirm) return 'auth.validation.passwordRequired'
  return password === confirm ? null : 'auth.validation.passwordMismatch'
}

/** True when an API error body is the server's HIBP breach rejection. */
export function isBreachedPasswordError(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object') return false
  const o = raw as { type?: unknown; violations?: unknown; breached?: unknown }
  if (o.breached === true) return true
  return (
    o.type === 'password_policy_violation' &&
    Array.isArray(o.violations) &&
    o.violations.includes('password.hibp_breach')
  )
}

/** True when an API error body is any server password-policy rejection. */
export function isPasswordPolicyError(raw: unknown): boolean {
  return !!raw && typeof raw === 'object' && (raw as { type?: unknown }).type === 'password_policy_violation'
}
