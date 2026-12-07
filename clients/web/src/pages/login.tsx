import { type FormEvent, useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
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
import { setMfaFlow } from '../lib/mfa-flow-storage'
import { syncUserLocale } from '../lib/sync-user-locale'
import { normalizeOrgSlug } from '../lib/org-slug'
import {
  authCardClass,
  authErrorTextClass,
  authMutedLinkClass,
  authOutlineButtonClass,
  authPrimaryButtonClass,
  authSubtitleClass,
  authTitleClass,
} from '../components/auth/auth-field-classes'
import { validateEmail, validatePasswordPresent } from '../components/auth/auth-validation'
import { Button, Field, Input, PasswordInput } from '../components/ui'
import { MagicLinkRequestForm } from '../components/auth/magic-link-request-form'
import { PublicAuthShell } from '../components/auth/public-auth-shell'
import { AuthLegalNotice } from '../components/auth/auth-legal-notice'

type LocationState = { from?: string; orgSlug?: string }

export default function Login() {
  const { t } = useTranslation('auth')
  const navigate = useNavigate()
  const location = useLocation()
  const params = useParams()
  const state = location.state as LocationState | undefined
  const from = returnPathFromAuthLocation(location)

  const orgSlug = normalizeOrgSlug(params.orgSlug ?? state?.orgSlug ?? '')
  const [orgName, setOrgName] = useState<string | null>(null)
  const [orgLookupError, setOrgLookupError] = useState<string | null>(null)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  // Rate-limit (plan 17.6): count failed attempts and honour 429 Retry-After.
  const [failedAttempts, setFailedAttempts] = useState(0)
  const [retryAfter, setRetryAfter] = useState(0)
  const [saml, setSaml] = useState<{
    enabled: boolean
    idp?: { id: string; label: string; forceSaml: boolean }
  } | null>(null)

  useEffect(() => {
    if (!orgSlug) {
      setOrgName(null)
      setOrgLookupError(null)
      return
    }
    let alive = true
    ;(async () => {
      try {
        const res = await fetch(apiUrl(`/api/v1/public/orgs/by-slug/${encodeURIComponent(orgSlug)}`))
        const raw: unknown = await res.json().catch(() => ({}))
        if (!alive) return
        if (!res.ok) {
          setOrgName(null)
          setOrgLookupError(t('auth.login.orgNotFound'))
          return
        }
        const data = raw as { name?: string }
        setOrgName(data.name?.trim() || orgSlug)
        setOrgLookupError(null)
      } catch {
        if (alive) {
          setOrgName(null)
          setOrgLookupError(t('auth.login.serverUnreachable'))
        }
      }
    })()
    return () => {
      alive = false
    }
  }, [orgSlug, t])

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const res = await fetch(apiUrl('/api/v1/auth/saml/status'))
        const raw: unknown = await res.json().catch(() => ({}))
        if (!alive) return
        const o = raw as {
          enabled?: boolean
          idp?: { id: string; label: string; forceSaml: boolean }
        }
        if (o.enabled && o.idp) {
          setSaml({ enabled: true, idp: o.idp })
        } else if (o.enabled) {
          setSaml({ enabled: true })
        } else {
          setSaml({ enabled: false })
        }
      } catch {
        if (alive) setSaml({ enabled: false })
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  // Count down the rate-limit cooldown once a 429 sets retryAfter.
  useEffect(() => {
    if (retryAfter <= 0) return
    const id = window.setInterval(() => {
      setRetryAfter((s) => (s <= 1 ? 0 : s - 1))
    }, 1000)
    return () => window.clearInterval(id)
  }, [retryAfter])

  if (getAccessToken()) {
    return <Navigate to={pickPostAuthPath(from)} replace />
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (orgSlug && orgLookupError) return
    if (retryAfter > 0) return
    const emailKey = validateEmail(email)
    const passwordKey = validatePasswordPresent(password)
    setEmailError(emailKey ? t(emailKey) : null)
    setPasswordError(passwordKey ? t(passwordKey) : null)
    if (emailKey || passwordKey) {
      e.currentTarget.querySelector<HTMLInputElement>(emailKey ? '#email' : '#password')?.focus()
      return
    }
    setStatus('loading')
    setMessage(null)
    try {
      const body: Record<string, string> = { email, password }
      if (orgSlug) body.org_slug = orgSlug
      const res = await fetch(apiUrl('/api/v1/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      let raw: unknown
      try {
        raw = await res.json()
      } catch {
        raw = {}
      }
      if (res.status === 429) {
        const headerVal = Number(res.headers.get('Retry-After'))
        const secs = Number.isFinite(headerVal) && headerVal > 0 ? Math.ceil(headerVal) : 60
        setRetryAfter(secs)
        setStatus('error')
        setMessage(t('auth.login.rateLimited', { seconds: secs }))
        return
      }
      if (!res.ok) {
        const attempts = failedAttempts + 1
        setFailedAttempts(attempts)
        setStatus('error')
        // Warn before the server-side 429 threshold (plan 17.6 §10).
        setMessage(attempts >= 5 ? t('auth.login.tooManyAttempts') : readApiErrorMessage(raw))
        return
      }
      setFailedAttempts(0)
      const data = raw as {
        access_token?: string
        mfa_pending_token?: string
        requires_mfa?: boolean
        mfa_setup_required?: boolean
        user?: { email?: string; uiTheme?: string | null; locale?: string | null; accountType?: string }
      }
      const mfaState: LocationState = { from, orgSlug: orgSlug || undefined }
      if (data.requires_mfa && data.mfa_pending_token) {
        setMfaFlow({ token: data.mfa_pending_token, mode: 'challenge' })
        navigate(authHandoffHref('/login/mfa', from), { replace: true, state: mfaState })
        return
      }
      if (data.mfa_setup_required && data.mfa_pending_token) {
        setMfaFlow({ token: data.mfa_pending_token, mode: 'setup' })
        navigate(authHandoffHref('/login/mfa', from), { replace: true, state: mfaState })
        return
      }
      if (!data.access_token) {
        setStatus('error')
        setMessage(t('auth.login.unexpectedResponse'))
        return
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

  const subtitle = orgName ? t('auth.login.orgSubtitle', { name: orgName }) : t('auth.login.subtitle')

  return (
    <PublicAuthShell>
      <header className="mb-8 text-center">
        <div className="mb-5 flex justify-center px-2">
          <BrandLogo className="mx-auto h-14 w-auto max-w-[min(100%,240px)] object-contain" />
        </div>
        <h1 className={authTitleClass}>{t('auth.login.title')}</h1>
        <p className={authSubtitleClass}>{subtitle}</p>
        {orgSlug && (
          <p className="mt-2 text-xs text-fg-muted">
            {t('auth.login.orgSlugLabel')}:{' '}
            <code className="rounded bg-surface-sunken px-1.5 py-0.5 font-mono">{orgSlug}</code>
          </p>
        )}
      </header>

      <div className={authCardClass}>
        {orgLookupError ? (
          <p className={authErrorTextClass} role="alert">
            {orgLookupError}
          </p>
        ) : (
          <>
            <OidcSignInButtons nextPath={from} />
            {saml?.enabled && saml.idp && (
              <div className="mb-6">
                <a
                  className={authOutlineButtonClass}
                  href={apiUrl(
                    `/auth/saml/login?idpId=${encodeURIComponent(saml.idp.id)}&RelayState=${encodeURIComponent(from)}`,
                  )}
                  aria-label={t('auth.login.ssoAria')}
                >
                  {t('auth.login.ssoButton', { label: saml.idp.label })}
                </a>
              </div>
            )}
            {saml?.enabled && saml.idp?.forceSaml && (
              <p className="mb-4 text-center text-sm text-fg-muted">
                {t('auth.login.ssoRequired')}
              </p>
            )}
            {!saml?.idp?.forceSaml && (
              <form className="space-y-5" onSubmit={onSubmit} noValidate>
                <Field htmlFor="email" label={t('auth.login.email')} error={emailError ?? undefined}>
                  <Input
                    id="email"
                    name="username"
                    type="email"
                    autoComplete="username"
                    autoFocus
                    aria-required
                    spellCheck={false}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (emailError) setEmailError(null)
                    }}
                    placeholder={t('auth.login.emailPlaceholder')}
                  />
                </Field>
                <div>
                  <Field htmlFor="password" label={t('auth.login.password')} error={passwordError ?? undefined}>
                    {/* UX.5 FR-16/FR-18: never block paste — password managers depend on it. */}
                    <PasswordInput
                      id="password"
                      name="password"
                      autoComplete="current-password"
                      aria-required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value)
                        if (passwordError) setPasswordError(null)
                      }}
                      showLabel={t('auth.password.show')}
                      hideLabel={t('auth.password.hide')}
                      placeholder="••••••••"
                    />
                  </Field>
                  <div className="mt-2 text-end">
                    <Link
                      to={authHandoffHref('/forgot-password', from)}
                      state={{ from }}
                      className={`text-sm ${authMutedLinkClass}`}
                    >
                      {t('auth.login.forgotPassword')}
                    </Link>
                  </div>
                </div>

                {message && (
                  <p className={authErrorTextClass} role="alert">
                    {message}
                  </p>
                )}

                <Button
                  type="submit"
                  loading={status === 'loading'}
                  disabled={retryAfter > 0}
                  className={authPrimaryButtonClass}
                >
                  {status === 'loading'
                    ? t('auth.login.submitting')
                    : retryAfter > 0
                      ? t('auth.login.rateLimited', { seconds: retryAfter })
                      : t('auth.login.submit')}
                </Button>
              </form>
            )}

            {!saml?.idp?.forceSaml && <MagicLinkRequestForm redirectTo={from} defaultEmail={email} />}

            {!saml?.idp?.forceSaml && (
              <p className="mt-6 text-center text-sm text-fg-muted">
                {t('auth.login.newHere')}{' '}
                <Link to={authHandoffHref('/signup', from)} state={{ from }} className={authMutedLinkClass}>
                  {t('auth.login.createAccount')}
                </Link>
              </p>
            )}
          </>
        )}
      </div>
      <AuthLegalNotice variant="login" />
    </PublicAuthShell>
  )
}