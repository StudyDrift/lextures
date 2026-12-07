import { type FormEvent, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  authCardClass,
  authErrorTextClass,
  authMutedLinkClass,
  authPrimaryButtonClass,
  authSubtitleClass,
  authTitleClass,
} from '../components/auth/auth-field-classes'
import { validateEmail } from '../components/auth/auth-validation'
import { Button, Field, Input } from '../components/ui'
import { PublicAuthShell } from '../components/auth/public-auth-shell'
import { BrandLogo } from '../components/brand-logo'
import { getAccessToken } from '../lib/auth'
import { authHandoffHref, pickPostAuthPath, returnPathFromAuthLocation } from '../lib/post-auth-redirect'
import { apiUrl } from '../lib/api'
import { readApiErrorMessage } from '../lib/errors'

export default function ForgotPassword() {
  const { t } = useTranslation('auth')
  const location = useLocation()
  const from = returnPathFromAuthLocation(location)
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'sent'>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)

  if (getAccessToken()) {
    return <Navigate to={pickPostAuthPath(from)} replace />
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const emailKey = validateEmail(email)
    setEmailError(emailKey ? t(emailKey) : null)
    if (emailKey) {
      e.currentTarget.querySelector<HTMLInputElement>('#email')?.focus()
      return
    }
    setStatus('loading')
    setMessage(null)
    try {
      const res = await fetch(apiUrl('/api/v1/auth/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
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
      const data = raw as { message?: string }
      setStatus('sent')
      setMessage(data.message ?? 'Check your email for a reset link.')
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
        <h1 className={authTitleClass}>Forgot password</h1>
        <p className={authSubtitleClass}>
          Enter your email. If there is an account for it, you will receive a reset link shortly.
        </p>
      </header>

      <div className={authCardClass}>
        {status === 'sent' ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-fg-muted" role="status">
              {message}
            </p>
            <Link
              to={authHandoffHref('/login', from)}
              state={{ from }}
              className={`inline-block text-sm ${authMutedLinkClass}`}
            >
              Back to sign in
            </Link>
          </div>
        ) : (
          <form className="space-y-5" onSubmit={onSubmit} noValidate>
            <Field htmlFor="email" label="Email" error={emailError ?? undefined}>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                aria-required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (emailError) setEmailError(null)
                }}
                placeholder="you@example.com"
              />
            </Field>

            {message && status === 'error' && (
              <p className={authErrorTextClass} role="alert">
                {message}
              </p>
            )}

            <Button type="submit" loading={status === 'loading'} className={authPrimaryButtonClass}>
              {status === 'loading' ? 'Sending…' : 'Send reset link'}
            </Button>
          </form>
        )}

        {status !== 'sent' && (
          <p className="mt-6 text-center text-sm text-fg-muted">
            <Link to={authHandoffHref('/login', from)} state={{ from }} className={authMutedLinkClass}>
              Back to sign in
            </Link>
          </p>
        )}
      </div>
    </PublicAuthShell>
  )
}
