import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PASSWORD_POLICY,
  isBreachedPasswordError,
  isPasswordPolicyError,
  parsePasswordPolicy,
  validateEmail,
  validateNewPassword,
  validatePasswordConfirm,
  validatePasswordPresent,
} from '../auth-validation'

describe('auth-validation', () => {
  it('validates email presence and shape', () => {
    expect(validateEmail('')).toBe('auth.validation.emailRequired')
    expect(validateEmail('   ')).toBe('auth.validation.emailRequired')
    expect(validateEmail('not-an-email')).toBe('auth.validation.emailInvalid')
    expect(validateEmail('a@b.c')).toBeNull()
    expect(validateEmail(' parent@example.com ')).toBeNull()
  })

  it('checks new passwords against the policy', () => {
    const strict = { ...DEFAULT_PASSWORD_POLICY, minLength: 10, requireUpper: true, requireDigit: true, requireSpecial: true }
    expect(validateNewPassword('', strict)).toBe('auth.validation.passwordRequired')
    expect(validateNewPassword('short', strict)).toBe('auth.validation.passwordTooShort')
    expect(validateNewPassword('longenough1!', strict)).toBe('auth.validation.passwordNeedsUpper')
    expect(validateNewPassword('Longenough!', strict)).toBe('auth.validation.passwordNeedsDigit')
    expect(validateNewPassword('Longenough1', strict)).toBe('auth.validation.passwordNeedsSymbol')
    expect(validateNewPassword('Longenough1!', strict)).toBeNull()
    expect(validateNewPassword('password12', DEFAULT_PASSWORD_POLICY)).toBeNull()
  })

  it('requires presence only for sign-in and matching confirmation', () => {
    expect(validatePasswordPresent('')).toBe('auth.validation.passwordRequired')
    expect(validatePasswordPresent('x')).toBeNull()
    expect(validatePasswordConfirm('abc', '')).toBe('auth.validation.passwordRequired')
    expect(validatePasswordConfirm('abc', 'abd')).toBe('auth.validation.passwordMismatch')
    expect(validatePasswordConfirm('abc', 'abc')).toBeNull()
  })

  it('recognises the server breach rejection', () => {
    const breach = { type: 'password_policy_violation', violations: ['password.hibp_breach'], detail: 'x' }
    const tooShort = { type: 'password_policy_violation', violations: ['password.min_length'], detail: 'x' }
    expect(isBreachedPasswordError(breach)).toBe(true)
    expect(isBreachedPasswordError(tooShort)).toBe(false)
    expect(isBreachedPasswordError({ breached: true })).toBe(true)
    expect(isBreachedPasswordError(null)).toBe(false)
    expect(isPasswordPolicyError(tooShort)).toBe(true)
    expect(isPasswordPolicyError({ error: 'nope' })).toBe(false)
  })

  it('parses the public policy with defaults', () => {
    expect(parsePasswordPolicy({})).toEqual(DEFAULT_PASSWORD_POLICY)
    expect(parsePasswordPolicy({ minLength: 12, checkHibp: false, requireUpper: true })).toMatchObject({
      minLength: 12,
      checkHibp: false,
      requireUpper: true,
    })
  })
})
