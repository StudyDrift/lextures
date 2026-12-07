import { useTranslation } from 'react-i18next'
import { ArrowRight } from 'lucide-react'
import { LinkButton } from '../ui/link-button'

type WhatsNextReadyCardProps = {
  courseCode: string
  courseTitle: string
}

/**
 * Shown under "What's next" when there is no recommendation yet. A missing recommendation
 * usually means the learner has not started, so this invites them in rather than claiming
 * they are caught up.
 */
export function WhatsNextReadyCard({ courseCode, courseTitle }: WhatsNextReadyCardProps) {
  const { t } = useTranslation('dashboard')
  return (
    <div className="mt-3 rounded-2xl border border-border-default bg-surface-raised px-4 py-4">
      <p className="text-sm font-semibold text-fg-default">{t('dashboard.whatsNext.readyTitle')}</p>
      <p className="mt-1 text-sm text-fg-muted">
        {t('dashboard.whatsNext.readyBody', { courseTitle })}
      </p>
      <LinkButton
        to={`/courses/${encodeURIComponent(courseCode)}/modules`}
        size="sm"
        className="mt-3"
      >
        {t('dashboard.whatsNext.openCourse')}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </LinkButton>
    </div>
  )
}
