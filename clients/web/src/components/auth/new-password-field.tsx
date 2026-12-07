import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Field } from '../ui/field'
import { PasswordInput } from '../ui/password-input'
import { passwordStrengthKey } from '../../lib/password-strength'
import { DEFAULT_PASSWORD_POLICY, validateNewPassword, type PasswordPolicy } from './auth-validation'
import { checkPassword } from './password-check'

type NewPasswordFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  /** Loaded policy, or null while loading (defaults apply). */
  policy: PasswordPolicy | null
  /** Translated inline error (local validation or a non-breach server rejection). */
  error?: string | null
  /** The password is known to be in a breach list (from the pre-submit check or the server). */
  breached: boolean
  /** Called with true when the pre-submit check finds the password in a breach list. */
  onBreachedChange: (breached: boolean) => void
  /** Run the server breach check when the field loses focus (default true). */
  checkOnBlur?: boolean
}

/**
 * New-password input for signup / reset / activation (M7): requirement list, show-password
 * toggle, strength meter, pre-submit breach check and an inline explanation when a password
 * is rejected for appearing in a breach list.
 */
export function NewPasswordField({
  id,
  label,
  value,
  onChange,
  policy,
  error,
  breached,
  onBreachedChange,
  checkOnBlur = true,
}: NewPasswordFieldProps) {
  const { t } = useTranslation('auth')
  const effective = policy ?? DEFAULT_PASSWORD_POLICY
  const lastChecked = useRef<string | null>(null)
  const [checking, setChecking] = useState(false)
  const reqId = `${id}-requirements`
  const strengthId = `${id}-strength`
  const strength = passwordStrengthKey(value)

  async function onBlur() {
    if (!checkOnBlur || !effective.checkHibp) return
    if (!value || value === lastChecked.current) return
    if (validateNewPassword(value, effective) != null) return
    lastChecked.current = value
    setChecking(true)
    const res = await checkPassword(value)
    setChecking(false)
    if (res?.breached) onBreachedChange(true)
  }

  const fieldError = breached ? (
    <>
      <span className="block">{t('auth.password.breachedTitle')}</span>
      <span className="mt-1 block font-normal">{t('auth.password.breachedHelp')}</span>
    </>
  ) : (
    error || undefined
  )

  return (
    <Field label={label} htmlFor={id} error={fieldError} busy={checking}>
      <ul id={reqId} className="mb-2 list-inside list-disc text-caption text-fg-muted">
        <li>{t('auth.password.req.minLength', { minLength: effective.minLength })}</li>
        {effective.requireUpper ? <li>{t('auth.password.req.upper')}</li> : null}
        {effective.requireLower ? <li>{t('auth.password.req.lower')}</li> : null}
        {effective.requireDigit ? <li>{t('auth.password.req.digit')}</li> : null}
        {effective.requireSpecial ? <li>{t('auth.password.req.symbol')}</li> : null}
        {effective.checkHibp ? <li>{t('auth.password.req.breach')}</li> : null}
      </ul>
      <PasswordInput
        id={id}
        name="password"
        aria-required
        autoComplete="new-password"
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          if (breached) onBreachedChange(false)
        }}
        onBlur={() => void onBlur()}
        aria-describedby={`${reqId} ${strengthId}`}
        showLabel={t('auth.password.show')}
        hideLabel={t('auth.password.hide')}
        placeholder={t('auth.password.req.minLength', { minLength: effective.minLength })}
      />
      <div id={strengthId} className={value ? 'mt-2 flex items-center gap-2' : undefined} aria-live="polite">
        {value ? (
          <>
            <span className="text-caption font-medium text-fg-muted">{t('auth.password.strength')}</span>
            <span className="text-caption font-semibold text-fg-default">{t(`auth.${strength}`)}</span>
            <div className="h-1.5 flex-1 rounded-full bg-surface-sunken" aria-hidden>
              <div
                className={`h-full rounded-full ${
                  strength === 'password.strength.weak'
                    ? 'w-1/3 bg-danger-fg'
                    : strength === 'password.strength.fair'
                      ? 'w-2/3 bg-warning-fg'
                      : 'w-full bg-success-fg'
                }`}
              />
            </div>
          </>
        ) : null}
      </div>
    </Field>
  )
}
