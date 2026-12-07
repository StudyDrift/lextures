import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../ui/button'
import { TimezoneSelector } from '../timezone/timezone-selector'
import { detectBrowserTimezone } from '../../lib/format'

type SignupTimezoneProps = {
  value: string
  onChange: (value: string) => void
}

/**
 * Collapsed time-zone line for signup (M7): "Time zone: America/Denver · Change".
 * Most people never need to change the detected zone, so the full picker only opens on request.
 */
export function SignupTimezone({ value, onChange }: SignupTimezoneProps) {
  const { t } = useTranslation('auth')
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const label = value.replace(/_/g, ' ')

  return (
    <div className="text-body-sm text-fg-muted" data-testid="signup-timezone">
      <div className="flex flex-wrap items-center gap-x-2">
        <span>{t('auth.signup.timezoneSummary', { timezone: label })}</span>
        <span aria-hidden>·</span>
        <Button
          variant="ghost"
          size="sm"
          static
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          onClick={() => setOpen((o) => !o)}
          className="px-1 font-medium text-accent-fg hover:bg-transparent hover:text-accent-fg hover:underline"
        >
          {open ? t('auth.signup.timezoneDone') : t('auth.signup.timezoneChange')}
        </Button>
      </div>
      {open ? (
        <div id={panelId} className="mt-2 rounded-lg border border-border-default bg-surface-sunken px-3 py-3">
          <TimezoneSelector
            value={value}
            onChange={(v) => onChange(v ?? detectBrowserTimezone())}
            showDetectedHint
          />
        </div>
      ) : null}
    </div>
  )
}
