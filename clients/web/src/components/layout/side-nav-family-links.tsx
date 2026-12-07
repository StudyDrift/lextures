import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { BookOpen, FileText, Inbox, MessagesSquare, Settings, UsersRound, UserRound } from 'lucide-react'
import { usePlatformFeatures } from '../../context/platform-features-context'
import { SideNavAdminSection } from './side-nav-admin-section'
import { SideNavLink } from './side-nav-link'
import { SideNavSectionLabel } from './side-nav-section-label'

/**
 * Parent / family sidebar (M1): the parent's jobs first. Learner tools (Todos, Review
 * practice, notebooks, purchases) stay reachable by URL and from course pages.
 */
export function SideNavFamilyLinks({ unreadBadge }: { unreadBadge?: ReactNode }) {
  const { t } = useTranslation('common')
  const { ffHomeschoolManagedLearners } = usePlatformFeatures()
  return (
    <>
      <SideNavLink to="/parent" end icon={<UsersRound className="h-5 w-5" />}>
        {t('nav.family.family')}
      </SideNavLink>
      {ffHomeschoolManagedLearners ? (
        <SideNavLink to="/learners" icon={<UserRound className="h-5 w-5" />}>
          {t('nav.family.learners')}
        </SideNavLink>
      ) : null}
      <SideNavLink to="/courses" icon={<BookOpen className="h-5 w-5" />}>
        {t('nav.family.courses')}
      </SideNavLink>
      <SideNavLink to="/parent/records" icon={<FileText className="h-5 w-5" />}>
        {t('nav.family.records')}
      </SideNavLink>
      <SideNavLink to="/parent/messages" icon={<MessagesSquare className="h-5 w-5" />}>
        {t('nav.family.messages')}
      </SideNavLink>

      <SideNavAdminSection />

      <SideNavSectionLabel>{t('nav.family.account')}</SideNavSectionLabel>
      <SideNavLink to="/inbox" data-onboarding="nav-inbox" icon={<Inbox className="h-5 w-5" />} badge={unreadBadge}>
        {t('nav.family.inbox')}
      </SideNavLink>
      <SideNavLink to="/settings" data-onboarding="nav-settings" icon={<Settings className="h-5 w-5" />}>
        {t('nav.family.settings')}
      </SideNavLink>
    </>
  )
}
