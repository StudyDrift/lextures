import { type FormEvent, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiUrl } from '../../lib/api'
import { readApiErrorMessage } from '../../lib/errors'
import { Button, Field, Input } from '../ui'
import { authErrorTextClass } from './auth-field-classes'
import { validateEmail } from './auth-validation'

type Props = {
  /** Optional app path to resume after sign-in (same-origin). */
  redirectTo?: string
  /** Prefill from password form (UX.5 FR-13 — no redundant re-entry). */
  defaultEmail?: string
}

export function MagicLinkRequestForm({ redirectTo, defaultEmail = '' }: Props) {
  const { t } = useTranslation('auth')
  const [email, setEmail] = useState(defaultEmail)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'sent'>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)

  // UX.5 FR-13: prefill from the password form so the user is not retyped.
  useEffect(() => {
    if (status !== 'idle') return
    if (defaultEmail) setEmail(defaultEmail)
  }, [defaultEmail, status])

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const emailKey = validateEmail(email)
    if (emailKey) {
      setEmailError(t(emailKey))
      e.currentTarget.querySelector<HTMLInputElement>('#magic-link-email')?.focus()
      return
    }
    setEmailError(null)
    setStatus('loading')
    setMessage(null)
    try {
      const body: { email: string; redirect_to?: string } = { email }
      if (redirectTo && redirectTo.trim() !== '') {
        body.redirect_to = redirectTo
      }
      const res = await fetch(apiUrl('/api/v1/auth/magic-link/request'), {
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
      if (!res.ok) {
        setStatus('error')
        setMessage(readApiErrorMessage(raw))
        return
      }
      const data = raw as { message?: string }
      setStatus('sent')
      setMessage(data.message ?? 'Check your inbox for a sign-in link.')
    } catch {
      setStatus('error')
      setMessage('Could not reach the server. Is the API running?')
    }
  }

  if (status === 'sent') {
    return (
      <p className="text-sm text-fg-muted" role="status" aria-live="polite">
        {message}
      </p>
    )
  }

  return (
    <form className="space-y-4 border-t border-border-default pt-5" onSubmit={onSubmit} noValidate>
      <p className="text-sm font-medium text-fg-default">Email me a magic link</p>
      <p className="text-xs text-fg-muted">We will email you a one-time link that signs you in without a password.</p>
      <Field htmlFor="magic-link-email" label="Email for magic link" error={emailError ?? undefined}>
        <Input
          id="magic-link-email"
          name="username"
          type="email"
          autoComplete="username"
          aria-required
          spellCheck={false}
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
      <Button type="submit" variant="secondary" loading={status === 'loading'} className="w-full py-2.5">
        {status === 'loading' ? 'Sending link…' : 'Send magic link'}
      </Button>
    </form>
  )
}
