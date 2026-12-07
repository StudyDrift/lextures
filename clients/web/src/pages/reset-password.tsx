import { type FormEvent, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  authCardClass,
  authErrorTextClass,
  authMutedLinkClass,
  authPrimaryButtonClass,
  authSubtitleClass,
  authTitleClass,
} from '../components/auth/auth-field-classes'
import {
  DEFAULT_PASSWORD_POLICY,
  isBreachedPasswordError,
  isPasswordPolicyError,
  validateNewPassword,
  validatePasswordConfirm,
} from '../components/auth/auth-validation'
import { NewPasswordField } from '../components/auth/new-password-field'
import { usePasswordPolicy } from '../components/auth/password-check'
import { PublicAuthShell } from '../components/auth/public-auth-shell'
import { BrandLogo } from '../components/brand-logo'
import { Button, Field, PasswordInput } from '../components/ui'
import { getAccessToken } from '../lib/auth'
import { apiUrl } from '../lib/api'
import { readApiErrorMessage } from '../lib/errors'

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const tokenFromUrl = searchParams.get('token') ?? ''

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'done'>('idle')
  const { t } = useTranslation('auth')
  const [message, setMessage] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [confirmError, setConfirmError] = useState<string | null>(null)
  const [passwordBreached, setPasswordBreached] = useState(false)
  const policy = usePasswordPolicy()
  const effectivePolicy = policy ?? DEFAULT_PASSWORD_POLICY

  if (getAccessToken()) {
    return <Navigate to="/" replace />
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage(null)
    if (!tokenFromUrl.trim()) {
      setStatus('error')
      setMessage('This page needs a valid reset link. Open the link from your email.')
      return
    }
    const passwordKey = validateNewPassword(password, effectivePolicy)
    const confirmKey = passwordKey ? null : validatePasswordConfirm(password, confirm)
    setPasswordError(passwordKey ? t(passwordKey, { minLength: effectivePolicy.minLength }) : null)
    setConfirmError(confirmKey ? t(confirmKey) : null)
    if (passwordKey || confirmKey || passwordBreached) {
      e.currentTarget.querySelector<HTMLInputElement>(confirmKey ? '#confirm' : '#password')?.focus()
      return
    }

    setStatus('loading')
    try {
      const res = await fetch(apiUrl('/api/v1/auth/reset-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tokenFromUrl, password }),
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
      const data = raw as { message?: string }
      setStatus('done')
      setMessage(data.message ?? 'Your password has been updated.')
    } catch {
      setStatus('error')
      setMessage('Could not reach the server. Is the API running?')
    }
  }

  return (
    <PublicAuthShell>
      <header className="mb-8 text-center">
        <div className="mb-5 flex justify-center px-2">
          <BrandLogo className="mx-auto h-14 w-auto max-w-[min(100%,240px)] object-contain" />
        </div>
        <h1 className={authTitleClass}>Set a new password</h1>
        <p className={authSubtitleClass}>
          Choose a strong password you have not used on other sites.
        </p>
      </header>

      <div className={authCardClass}>
        {status === 'done' ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-fg-muted" role="status">
              {message}
            </p>
            <Link to="/login" className={`inline-block text-sm ${authMutedLinkClass}`}>
              Sign in
            </Link>
          </div>
        ) : (
          <form className="space-y-5" onSubmit={onSubmit} noValidate>
              {!tokenFromUrl.trim() && (
                <p className="text-sm text-warning-fg" role="status">
                  Missing token. Use the link from your reset email, or request a new link from the sign-in page.
                </p>
              )}
              <NewPasswordField
                id="password"
                label="New password"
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
              <Field htmlFor="confirm" label="Confirm password" error={confirmError ?? undefined}>
                <PasswordInput
                  id="confirm"
                  name="confirm"
                  autoComplete="new-password"
                  aria-required
                  value={confirm}
                  onChange={(e) => {
                    setConfirm(e.target.value)
                    if (confirmError) setConfirmError(null)
                  }}
                  showLabel={t('auth.password.show')}
                  hideLabel={t('auth.password.hide')}
                  placeholder="Repeat password"
                />
              </Field>

              {message && status === 'error' && (
                <p className={authErrorTextClass} role="alert">
                  {message}
                </p>
              )}

              <Button
                type="submit"
                loading={status === 'loading'}
                disabled={!tokenFromUrl.trim()}
                className={authPrimaryButtonClass}
              >
                {status === 'loading' ? 'Updating…' : 'Update password'}
              </Button>
            </form>
          )}

          {status !== 'done' && (
            <p className="mt-6 text-center text-sm text-fg-muted">
              <Link to="/login" className={authMutedLinkClass}>
                Back to sign in
              </Link>
            </p>
          )}
        </div>
    </PublicAuthShell>
  )
}
