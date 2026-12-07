import { type FormEvent, useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BrandLogo } from '../components/brand-logo'
import { OidcSignInButtons } from '../components/oidc-sign-in-buttons'
import { getAccessToken } from '../lib/auth'
import { applyAuthTokenResponse } from '../lib/session-tokens'
import { authHandoffHref, pickPostAuthPath, returnPathFromAuthLocation } from '../lib/post-auth-redirect'
import { apiUrl } from '../lib/api'
import { readApiErrorMessage } from '../lib/errors'
import { passwordStrengthEnglish, passwordStrengthKey, type PasswordStrengthKey } from '../lib/password-strength'
import { applyUiTheme, parseUiTheme } from '../lib/ui-theme'
import { markPostLoginShortcutTip } from '../lib/post-login-shortcut-tip'
import { syncUserLocale } from '../lib/sync-user-locale'
import {
  authCardClass,
  authFieldClass,
  authMutedLinkClass,
  authPrimaryButtonClass,
} from '../components/auth/auth-field-classes'
import { PublicAuthShell } from '../components/auth/public-auth-shell'
import { AuthLegalNotice } from '../components/auth/auth-legal-notice'
import { Radio, RadioGroup } from '../components/ui/radio'
import { TimezoneSelector } from '../components/timezone/timezone-selector'
import { detectBrowserTimezone } from '../lib/format'

/**
 * `standard` is the default full account (teaching at home or learning independently). `school_parent` is the
 * read-only K-12 parent-portal account and is the only choice that sends `account_type: 'parent'`.
 */
type AccountKind = 'standard' | 'school_parent'

export default function Signup() {
  const { t } = useTranslation('auth')
  const navigate = useNavigate()
  const location = useLocation()
  const from = returnPathFromAuthLocation(location)
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [accountKind, setAccountKind] = useState<AccountKind>('standard')
  const [timezone, setTimezone] = useState(() => detectBrowserTimezone())
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const [policy, setPolicy] = useState<{
    minLength: number
    requireUpper: boolean
    requireLower: boolean
    requireDigit: boolean
    requireSpecial: boolean
    checkHibp: boolean
  } | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const res = await fetch(apiUrl('/api/v1/auth/password-policy'))
        const raw: unknown = await res.json().catch(() => ({}))
        if (!res.ok || cancelled) return
        const p = raw as {
          minLength?: number
          requireUpper?: boolean
          requireLower?: boolean
          requireDigit?: boolean
          requireSpecial?: boolean
          checkHibp?: boolean
        }
        setPolicy({
          minLength: typeof p.minLength === 'number' ? p.minLength : 8,
          requireUpper: !!p.requireUpper,
          requireLower: !!p.requireLower,
          requireDigit: !!p.requireDigit,
          requireSpecial: !!p.requireSpecial,
          checkHibp: p.checkHibp !== false,
        })
      } catch {
        /* ignore — server enforces policy */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const minLen = policy?.minLength ?? 8
  const strengthKey: PasswordStrengthKey = passwordStrengthKey(password)
  const strengthLabel = passwordStrengthEnglish(strengthKey)

  if (getAccessToken()) {
    return <Navigate to={pickPostAuthPath(from)} replace />
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setStatus('loading')
    setMessage(null)
    try {
      const res = await fetch(apiUrl('/api/v1/auth/signup'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          display_name: displayName || undefined,
          account_type: accountKind === 'school_parent' ? 'parent' : undefined,
          timezone: timezone.trim() || undefined,
        }),
      })
      let raw: unknown
      try {
        raw = await res.json()
      } catch {
        raw = {}
      }
      if (!res.ok) {
        setStatus('error')
        setMessage(readApiErrorMessage(raw))
        return
      }
      const data = raw as {
        access_token: string
        user?: { uiTheme?: string | null; locale?: string | null; accountType?: string }
      }
      applyAuthTokenResponse(data)
      applyUiTheme(parseUiTheme(data.user?.uiTheme))
      await syncUserLocale(data.user?.locale)
      markPostLoginShortcutTip()
      navigate(pickPostAuthPath(from), { replace: true })
    } catch {
      setStatus('error')
      setMessage(t('auth.login.serverUnreachable'))
    }
  }

  return (
    <PublicAuthShell>
      <header className="mb-8 text-center">
        <div className="mb-5 flex justify-center px-2">
          <BrandLogo className="mx-auto h-14 w-auto max-w-[min(100%,240px)] object-contain" />
        </div>
        <h1 className="lex-auth-display text-[1.7rem] leading-snug text-stone-900">
          {t('auth.signup.title')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-fg-muted">
          {t('auth.signup.subtitle')}
        </p>
      </header>

      <div className={authCardClass}>
        <OidcSignInButtons nextPath={from} />
        <form className="mt-4 space-y-5" onSubmit={onSubmit}>
            <div>
              <label
                htmlFor="displayName"
                className="mb-1.5 block text-sm font-medium text-stone-800 dark:text-fg-default"
              >
                {t('auth.signup.displayName')}{' '}
                <span className="font-normal text-stone-500">
                  {t('auth.signup.displayNameOptional')}
                </span>
              </label>
              <input
                id="displayName"
                name="displayName"
                type="text"
                autoComplete="nickname"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className={authFieldClass}
                placeholder={t('auth.signup.displayNamePlaceholder')}
              />
            </div>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-stone-800 dark:text-fg-default">
                {t('auth.signup.email')}
              </label>
              <input
                id="email"
                name="username"
                type="email"
                autoComplete="username"
                required
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={authFieldClass}
                placeholder={t('auth.login.emailPlaceholder')}
              />
            </div>
            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-medium text-stone-800 dark:text-fg-default"
              >
                {t('auth.signup.password')}
              </label>
              <ul
                id="password-requirements"
                className="mb-2 list-inside list-disc text-xs text-stone-600 dark:text-fg-muted"
              >
                <li>At least {minLen} characters</li>
                {policy?.requireUpper ? <li>One uppercase letter</li> : null}
                {policy?.requireLower ? <li>One lowercase letter</li> : null}
                {policy?.requireDigit ? <li>One digit</li> : null}
                {policy?.requireSpecial ? <li>One symbol or punctuation character</li> : null}
                {policy == null || policy.checkHibp ? (
                  <li>Must not appear in known public breach lists (checked securely)</li>
                ) : null}
              </ul>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={minLen}
                aria-invalid={status === 'error' && message != null}
                aria-describedby="password-requirements password-strength"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={authFieldClass}
                placeholder={`At least ${minLen} characters`}
              />
              <div id="password-strength" className={password ? 'mt-2 flex items-center gap-2' : undefined} aria-live="polite">
                {password ? (
                  <>
                    <span className="text-xs font-medium text-stone-600 dark:text-fg-muted">Strength:</span>
                    <span className="text-xs font-semibold text-stone-800 dark:text-fg-default">{strengthLabel}</span>
                    <div className="h-1.5 flex-1 rounded-full bg-stone-200 dark:bg-neutral-700" aria-hidden>
                      <div
                        className={`h-full rounded-full ${ strengthKey === 'password.strength.weak' ? 'w-1/3 bg-rose-500' : strengthKey === 'password.strength.fair' ? 'w-2/3 bg-amber-500' : 'w-full bg-emerald-600' }`}
                      />
                    </div>
                  </>
                ) : null}
              </div>
            </div>

            <div className="rounded-lg border border-stone-200 bg-stone-50/80 px-3 py-3 dark:border-border-default/40">
              <TimezoneSelector
                value={timezone}
                onChange={(v) => setTimezone(v ?? detectBrowserTimezone())}
                showDetectedHint
              />
            </div>

            <RadioGroup
              name="accountKind"
              legend={t('auth.signup.accountKind.legend')}
              value={accountKind}
              onChange={(v) => setAccountKind(v === 'school_parent' ? 'school_parent' : 'standard')}
              className="rounded-lg border border-border-default bg-surface-sunken px-3 py-3"
            >
              <Radio
                value="standard"
                label={
                  <span className="leading-snug">
                    {t('auth.signup.accountKind.standard')}
                    <span className="mt-0.5 block text-xs font-normal text-fg-muted">
                      {t('auth.signup.accountKind.standardHint')}
                    </span>
                  </span>
                }
              />
              <Radio
                value="school_parent"
                label={
                  <span className="leading-snug">
                    {t('auth.signup.accountKind.schoolParent')}
                    <span className="mt-0.5 block text-xs font-normal text-fg-muted">
                      {t('auth.signup.accountKind.schoolParentHint')}
                    </span>
                  </span>
                }
              />
            </RadioGroup>

            {message && (
              <p className="text-sm text-rose-600 dark:text-rose-400" role="status">
                {message}
              </p>
            )}

            <button type="submit" disabled={status === 'loading'} className={authPrimaryButtonClass}>
              {status === 'loading' ? t('auth.signup.submitting') : t('auth.signup.submit')}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-stone-600 dark:text-fg-muted">
            {t('auth.signup.alreadyHave')}{' '}
            <Link to={authHandoffHref('/login', from)} state={{ from }} className={authMutedLinkClass}>
              {t('auth.signup.signIn')}
            </Link>
          </p>
        </div>
      <AuthLegalNotice variant="signup" />
    </PublicAuthShell>
  )
}
