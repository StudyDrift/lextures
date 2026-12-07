import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { BrandLogo } from '../components/brand-logo'
import { authCardClass, authErrorTextClass, authMutedLinkClass } from '../components/auth/auth-field-classes'
import { PublicAuthShell } from '../components/auth/public-auth-shell'
import { Spinner } from '../components/ui'
import { getAccessToken } from '../lib/auth'
import { applyAuthTokenResponse } from '../lib/session-tokens'
import { pickPostAuthPath, sanitizeReturnPath } from '../lib/post-auth-redirect'
import { apiUrl } from '../lib/api'
import { readApiErrorMessage } from '../lib/errors'
import { applyUiTheme, parseUiTheme } from '../lib/ui-theme'
import { markPostLoginShortcutTip } from '../lib/post-login-shortcut-tip'
import { setMfaFlow } from '../lib/mfa-flow-storage'

export default function MagicLinkPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') ?? ''
  const redirectTo = params.get('redirect_to') ?? ''

  const [status, setStatus] = useState<'loading' | 'error'>(() =>
    token.trim() === '' ? 'error' : 'loading',
  )
  const [message, setMessage] = useState<string | null>(() =>
    token.trim() === ''
      ? 'This sign-in link is missing a token. Request a new link from the sign-in page.'
      : null,
  )

  useEffect(() => {
    if (getAccessToken()) {
      return
    }
    if (!token.trim()) {
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(apiUrl('/api/v1/auth/magic-link/consume'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        })
        let raw: unknown
        try {
          raw = await res.json()
        } catch {
          raw = {}
        }
        if (cancelled) return
        if (!res.ok) {
          setStatus('error')
          setMessage(readApiErrorMessage(raw))
          return
        }
        const data = raw as {
          access_token?: string
          mfa_pending_token?: string
          requires_mfa?: boolean
          mfa_setup_required?: boolean
          user?: { email?: string; uiTheme?: string | null }
        }
        if (data.requires_mfa && data.mfa_pending_token) {
          setMfaFlow({ token: data.mfa_pending_token, mode: 'challenge' })
          navigate('/login/mfa', {
            replace: true,
            state: { from: sanitizeReturnPath(redirectTo) },
          })
          return
        }
        if (data.mfa_setup_required && data.mfa_pending_token) {
          setMfaFlow({ token: data.mfa_pending_token, mode: 'setup' })
          navigate('/login/mfa', {
            replace: true,
            state: { from: sanitizeReturnPath(redirectTo) },
          })
          return
        }
        if (!data.access_token) {
          setStatus('error')
          setMessage('Unexpected sign-in response.')
          return
        }
        applyAuthTokenResponse(data)
        applyUiTheme(parseUiTheme(data.user?.uiTheme))
        markPostLoginShortcutTip()
        navigate(pickPostAuthPath(sanitizeReturnPath(redirectTo)), { replace: true })
      } catch {
        if (!cancelled) {
          setStatus('error')
          setMessage('Could not reach the server. Is the API running?')
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [navigate, redirectTo, token])

  if (getAccessToken()) {
    return <Navigate to={pickPostAuthPath(sanitizeReturnPath(redirectTo))} replace />
  }

  return (
    <PublicAuthShell>
      <div className="text-center">
        <div className="mb-6 flex justify-center px-2">
          <BrandLogo />
        </div>
        {status === 'loading' && (
          <>
            <p className="text-lg font-medium text-fg-default">Signing you in…</p>
            <p className="mt-2 text-sm text-fg-muted">One moment while we verify your link.</p>
            <div className="mt-8 flex justify-center text-accent-fg">
              <Spinner size="lg" label="Loading" />
            </div>
          </>
        )}
        {status === 'error' && message && (
          <div className={authCardClass}>
            <p className={authErrorTextClass} role="alert">
              {message}
            </p>
            <a href="/login" className={`mt-6 inline-block text-sm ${authMutedLinkClass}`}>
              Back to sign in
            </a>
          </div>
        )}
      </div>
    </PublicAuthShell>
  )
}
