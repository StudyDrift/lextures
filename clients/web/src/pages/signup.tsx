import { type FormEvent, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BrandLogo } from '../components/brand-logo'
import { OidcSignInButtons } from '../components/oidc-sign-in-buttons'
import { getAccessToken } from '../lib/auth'
import { applyAuthTokenResponse } from '../lib/session-tokens'
import { authHandoffHref, pickPostAuthPath, returnPathFromAuthLocation } from '../lib/post-auth-redirect'
import { apiUrl } from '../lib/api'
import { readApiErrorMessage } from '../lib/errors'
import { applyUiTheme, parseUiTheme } from '../lib/ui-theme'
import { markPostLoginShortcutTip } from '../lib/post-login-shortcut-tip'
import { syncUserLocale } from '../lib/sync-user-locale'
import {
  authCardClass,
  authErrorTextClass,
  authMutedLinkClass,
  authPrimaryButtonClass,
  authSubtitleClass,
  authTitleClass,
} from '../components/auth/auth-field-classes'
import { PublicAuthShell } from '../components/auth/public-auth-shell'
import { AuthLegalNotice } from '../components/auth/auth-legal-notice'
import { NewPasswordField } from '../components/auth/new-password-field'
import { SignupTimezone } from '../components/auth/signup-timezone'
import { usePasswordPolicy } from '../components/auth/password-check'
import {
  DEFAULT_PASSWORD_POLICY,
  isBreachedPasswordError,
  isPasswordPolicyError,
  validateEmail,
  validateNewPassword,
} from '../components/auth/auth-validation'
import { Button, Field, Input, Radio, RadioGroup } from '../components/ui'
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
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordBreached, setPasswordBreached] = useState(false)
  const policy = usePasswordPolicy()
  const effectivePolicy = policy ?? DEFAULT_PASSWORD_POLICY

  if (getAccessToken()) {
    return <Navigate to={pickPostAuthPath(from)} replace />
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage(null)
    const emailKey = validateEmail(email)
    const passwordKey = validateNewPassword(password, effectivePolicy)
    setEmailError(emailKey ? t(emailKey) : null)
    setPasswordError(passwordKey ? t(passwordKey, { minLength: effectivePolicy.minLength }) : null)
    if (emailKey || passwordKey || passwordBreached) {
      const firstInvalid = emailKey ? 'email' : 'password'
      e.currentTarget.querySelector<HTMLInputElement>(`#${firstInvalid}`)?.focus()
      return
    }
    setStatus('loading')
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
        if (isBreachedPasswordError(raw)) {
          setPasswordBreached(true)
          document.getElementById('password')?.focus()
        } else if (isPasswordPolicyError(raw)) {
          setPasswordError(readApiErrorMessage(raw))
          document.getElementById('password')?.focus()
        } else {
          setMessage(readApiErrorMessage(raw))
        }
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
        <h1 className={authTitleClass}>{t('auth.signup.title')}</h1>
        <p className={authSubtitleClass}>{t('auth.signup.subtitle')}</p>
      </header>

      <div className={authCardClass}>
        <OidcSignInButtons nextPath={from} />
        <form className="mt-4 space-y-5" onSubmit={onSubmit} noValidate>
            <Field
              htmlFor="displayName"
              label={
                <>
                  {t('auth.signup.displayName')}{' '}
                  <span className="font-normal text-fg-muted">{t('auth.signup.displayNameOptional')}</span>
                </>
              }
            >
              <Input
                id="displayName"
                name="displayName"
                type="text"
                autoComplete="nickname"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t('auth.signup.displayNamePlaceholder')}
              />
            </Field>
            <Field htmlFor="email" label={t('auth.signup.email')} error={emailError ?? undefined}>
              <Input
                id="email"
                aria-required
                name="username"
                type="email"
                autoComplete="username"
                spellCheck={false}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (emailError) setEmailError(null)
                }}
                placeholder={t('auth.login.emailPlaceholder')}
              />
            </Field>
            <NewPasswordField
              id="password"
              label={t('auth.signup.password')}
              value={password}
              onChange={(v) => {
                setPassword(v)
                if (passwordError) setPasswordError(null)
              }}
              policy={policy}
              error={passwordError}
              breached={passwordBreached}
              onBreachedChange={setPasswordBreached}
            />

            <SignupTimezone value={timezone} onChange={setTimezone} />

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
              <p className={authErrorTextClass} role="alert">
                {message}
              </p>
            )}

            <Button type="submit" loading={status === 'loading'} className={authPrimaryButtonClass}>
              {status === 'loading' ? t('auth.signup.submitting') : t('auth.signup.submit')}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-fg-muted">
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
