import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { BookOpen, Calendar, Home, Inbox, Settings } from 'lucide-react'
import { SideNavLink } from './side-nav-link'

/**
 * Child mode sidebar (C4): only the places a child needs. No marketplace, purchases,
 * notebooks, review tools or admin links.
 */
export function SideNavChildLinks({ unreadBadge }: { unreadBadge?: ReactNode }) {
  const { t } = useTranslation('common')
  return (
    <div className="flex flex-col gap-1 text-base" data-testid="side-nav-child">
      <SideNavLink to="/" end icon={<Home className="h-6 w-6" />}>
        {t('nav.child.home')}
      </SideNavLink>
      <SideNavLink to="/courses" icon={<BookOpen className="h-6 w-6" />}>
        {t('nav.child.courses')}
      </SideNavLink>
      <SideNavLink to="/calendar" icon={<Calendar className="h-6 w-6" />}>
        {t('nav.child.calendar')}
      </SideNavLink>
      <SideNavLink to="/inbox" icon={<Inbox className="h-6 w-6" />} badge={unreadBadge}>
        {t('nav.child.messages')}
      </SideNavLink>
      <SideNavLink to="/settings" icon={<Settings className="h-6 w-6" />}>
        {t('nav.child.settings')}
      </SideNavLink>
    </div>
  )
}
