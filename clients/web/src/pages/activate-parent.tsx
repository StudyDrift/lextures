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
  validateNewPassword,
  validatePasswordConfirm,
} from '../components/auth/auth-validation'
import { NewPasswordField } from '../components/auth/new-password-field'
import { checkPassword, usePasswordPolicy } from '../components/auth/password-check'
import { PublicAuthShell } from '../components/auth/public-auth-shell'
import { BrandLogo } from '../components/brand-logo'
import { Button, Field, PasswordInput } from '../components/ui'
import { getAccessToken } from '../lib/auth'
import { consumeParentInvite } from '../lib/parent-assign-api'

export default function ActivateParentPage() {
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
    return <Navigate to="/parent" replace />
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage(null)
    if (!tokenFromUrl.trim()) {
      setStatus('error')
      setMessage('This page needs a valid activate link from your invite email.')
      return
    }
    const passwordKey = validateNewPassword(password, effectivePolicy)
    const confirmKey = passwordKey ? null : validatePasswordConfirm(password, confirm)
    setPasswordError(passwordKey ? t(passwordKey, { minLength: effectivePolicy.minLength }) : null)
    setConfirmError(confirmKey ? t(confirmKey) : null)
    if (passwordKey || confirmKey || passwordBreached) {
      e.currentTarget
        .querySelector<HTMLInputElement>(confirmKey ? '#activate-confirm' : '#activate-password')
        ?.focus()
      return
    }

    setStatus('loading')
    try {
      const data = await consumeParentInvite(tokenFromUrl, password)
      setStatus('done')
      setMessage(data.message)
    } catch (err) {
      setStatus('error')
      // The invite endpoint only returns a message string; ask the password check whether
      // the rejection was a breach hit so we can explain it next to the field.
      const check = await checkPassword(password)
      if (check?.breached) {
        setPasswordBreached(true)
        document.getElementById('activate-password')?.focus()
        return
      }
      setMessage(err instanceof Error ? err.message : 'Could not activate your account.')
    }
  }

  return (
    <PublicAuthShell>
      <header className="mb-8 text-center">
        <div className="mb-5 flex justify-center px-2">
          <BrandLogo className="mx-auto h-14 w-auto max-w-[min(100%,240px)] object-contain" />
        </div>
        <h1 className={authTitleClass}>Activate parent account</h1>
        <p className={authSubtitleClass}>
          Set a password to connect to your child&apos;s Family dashboard.
        </p>
      </header>

      <div className={authCardClass}>
        {status === 'done' ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-fg-muted" role="status">
              {message}
            </p>
            <Link to="/login" state={{ from: '/parent' }} className={`inline-block text-sm ${authMutedLinkClass}`}>
              Sign in to Family dashboard
            </Link>
          </div>
        ) : (
          <form className="space-y-5" onSubmit={onSubmit} noValidate>
            {!tokenFromUrl.trim() ? (
              <p className="text-sm text-warning-fg" role="status">
                Missing token. Open the link from your invite email, or ask school staff to resend it.
              </p>
            ) : null}
            <NewPasswordField
              id="activate-password"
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
            <Field htmlFor="activate-confirm" label="Confirm password" error={confirmError ?? undefined}>
              <PasswordInput
                id="activate-confirm"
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
              />
            </Field>
            {status === 'error' && message ? (
              <p className={authErrorTextClass} role="alert">
                {message}
              </p>
            ) : null}
            <Button type="submit" loading={status === 'loading'} className={authPrimaryButtonClass}>
              {status === 'loading' ? 'Activating…' : 'Activate account'}
            </Button>
          </form>
        )}
      </div>
    </PublicAuthShell>
  )
}
