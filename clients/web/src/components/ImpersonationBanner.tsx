import { useCallback, useEffect, useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { getImpersonationToken } from '../lib/auth'
import { exitImpersonation, fetchMeProfile, type MeProfile } from '../lib/impersonation'
import { exitLearnAsToParent, LearnAsExitError } from '../lib/managed-learners-api'
import { FAMILY_PICKER_PATH } from '../lib/family-device'
import { signOutFamilySession } from '../lib/family-sign-in-api'
import { Button, Dialog, Field, InlineAlert, PasswordInput } from './ui'

/**
 * C5: leaving Learn-as needs the parent's password. The server checks it and issues the
 * parent session; this browser no longer holds the parent's tokens during Learn-as.
 */
function ExitToParentDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation('common')
  const navigate = useNavigate()
  const formId = useId()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) {
      setPassword('')
      setError(null)
    }
  }, [open])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!password.trim()) {
      setError(t('learnAs.exit.passwordRequired'))
      return
    }
    setBusy(true)
    setError(null)
    try {
      const outcome = await exitLearnAsToParent(password)
      onClose()
      navigate(outcome === 'restored' ? '/learners' : '/login', { replace: true })
    } catch (err) {
      setError(err instanceof LearnAsExitError ? err.message : t('learnAs.exit.failed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={t('learnAs.exit.title')}
      description={t('learnAs.exit.description')}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" type="button" onClick={onClose} disabled={busy}>
            {t('learnAs.exit.keepLearning')}
          </Button>
          <Button type="submit" form={formId} loading={busy}>
            {t('learnAs.exit.submit')}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-3">
        <Field label={t('learnAs.exit.passwordLabel')} error={error ?? undefined}>
          <PasswordInput
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={busy}
            data-testid="exit-learn-as-password"
          />
        </Field>
        {error ? null : (
          <InlineAlert tone="info">{t('learnAs.exit.forgotHint')}</InlineAlert>
        )}
      </form>
    </Dialog>
  )
}

export function ImpersonationBanner() {
  const { t } = useTranslation('common')
  const navigate = useNavigate()
  const bannerId = useId()
  const [profile, setProfile] = useState<MeProfile | null>(null)
  const [exiting, setExiting] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)

  const load = useCallback(async () => {
    if (!getImpersonationToken()) {
      setProfile(null)
      return
    }
    const me = await fetchMeProfile()
    setProfile(me?.impersonating || me?.learningAs ? me : null)
  }, [])

  useEffect(() => {
    void load()
    function onAuthChange() {
      void load()
    }
    window.addEventListener('studydrift-auth-token', onAuthChange)
    return () => window.removeEventListener('studydrift-auth-token', onAuthChange)
  }, [load])

  const isLearnAs = Boolean(profile?.learningAs)
  const isImpersonation = Boolean(profile?.impersonating)
  // Learner signed in themselves on a family device (#771): sign-out returns to the picker.
  const isFamilySession = profile?.learningAs?.via === 'family_device'

  async function handleExit() {
    if (isLearnAs && !isFamilySession) {
      setPasswordOpen(true)
      return
    }
    setExiting(true)
    try {
      if (isFamilySession) {
        await signOutFamilySession()
        navigate(FAMILY_PICKER_PATH, { replace: true })
      } else {
        await exitImpersonation()
        navigate('/org-admin/users', { replace: true })
      }
    } finally {
      setExiting(false)
    }
  }

  if (!isImpersonation && !isLearnAs) {
    return null
  }

  const displayName = profile?.displayName?.trim() || profile?.email || 'learner'

  return (
    <>
    <div
      id={bannerId}
      role="status"
      aria-live="polite"
      className="relative z-50 flex shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-warning-border bg-warning-surface px-4 py-2 text-sm font-medium text-warning-fg shadow-md"
    >
      <span>
        {isFamilySession
          ? t('learnAs.banner.signedInAs', { name: displayName })
          : isLearnAs
            ? t('learnAs.banner.learningAs', { name: displayName })
            : t('impersonation.banner.viewingAs', { name: displayName, defaultValue: 'You are viewing as {{name}}.' })}
      </span>
      <Button variant="secondary" size="sm" disabled={exiting} onClick={() => void handleExit()}>
        {exiting
          ? t('impersonation.banner.exiting', { defaultValue: 'Exiting…' })
          : isFamilySession
            ? t('learnAs.banner.signOut')
            : isLearnAs
              ? t('learnAs.banner.exitToParent')
              : t('impersonation.banner.exit', { defaultValue: 'Exit impersonation' })}
      </Button>
    </div>
    {isLearnAs && !isFamilySession ? (
      <ExitToParentDialog open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    ) : null}
    </>
  )
}
