import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Users } from 'lucide-react'
import { ParentHomeCards } from '../parent/parent-home-cards'
import { LinkButton } from '../ui'
import { setCachedHasParentChildren } from '../../lib/dashboard-view-preference'
import { fetchParentHome, type ParentHomeChild } from '../../lib/parent-api'

/**
 * "Your family this week" on the single parent home (DESIGN_TODO M2). Parents who also teach see
 * their children's week here, above the teaching signals, instead of switching between a family
 * and a teacher dashboard. Renders nothing until the parent has at least one child.
 */
export function FamilyHomeSection({ enabled }: { enabled: boolean }) {
  const { t } = useTranslation('parent')
  const [children, setChildren] = useState<ParentHomeChild[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    void fetchParentHome()
      .then((data) => {
        if (cancelled) return
        setChildren(data.children)
        // Other surfaces (navigation, family checks) read this cached answer.
        setCachedHasParentChildren(data.children.length > 0)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [enabled])

  if (!enabled || error || !children || children.length === 0) return null

  return (
    <section aria-labelledby="family-home-heading" className="mt-6 space-y-3" data-testid="family-home-section">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="family-home-heading" className="flex items-center gap-2 text-lg font-semibold text-fg-default">
          <Users className="h-5 w-5 text-accent-fg" aria-hidden />
          {t('parent.family.heading')}
        </h2>
        <div className="flex flex-wrap gap-2">
          <LinkButton to="/parent" variant="secondary" size="sm">
            {t('parent.family.details')}
          </LinkButton>
          <LinkButton to="/parent/records" variant="secondary" size="sm">
            {t('parent.records.open')}
          </LinkButton>
        </div>
      </div>
      <ParentHomeCards items={children} />
    </section>
  )
}
