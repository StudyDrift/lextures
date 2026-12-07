import {
  Award,
  BookMarked,
  BookOpen,
  Bot,
  Calendar,
  CreditCard,
  DollarSign,
  FileText,
  FolderOpen,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  Library,
  ListTodo,
  Route,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  ShoppingBag,
  UsersRound,
} from 'lucide-react'
import { useInboxUnreadCount } from '../../context/use-inbox-unread'
import { usePlatformFeatures } from '../../context/platform-features-context'
import { usePermissions } from '../../context/use-permissions'
import { useImpersonatingSession } from '../../hooks/use-impersonating-session'
import { useIsChildAccount } from '../../hooks/use-is-child-account'
import {
  PERM_PARENT_DASHBOARD,
} from '../../lib/rbac-api'
import { useIsFamilyAccount } from '../../hooks/use-family-account'
import { SideNavChildLinks } from './side-nav-child-links'
import { SideNavFamilyLinks } from './side-nav-family-links'
import { SideNavAdminSection } from './side-nav-admin-section'
import { SideNavUnreadBadge } from './side-nav-unread-badge'
import { SideNavLink } from './side-nav-link'
import { SideNavSectionLabel } from './side-nav-section-label'

export function SideNavMainLinks() {
  const unreadInboxCount = useInboxUnreadCount()
  const { allows, loading: permLoading } = usePermissions()
  const {
    selfReflectionEnabled,
    ffEportfolio,
    ffTranscripts,
    ffAdvisingIntegration,
    ffResearchConsent,
    ffAccessibilityIntake,
    ffCoCurricularTranscript,
    ffCeuTracking,
    ffDiplomas,
    ffStripeBilling,
    ffRevenueShare,
    ffLearningPaths,
    ffCompletionCredentials,
    ffCompetencyBadges,
    ffCatalogIntegration,
    ffCourseMarketplace,
    ffLibrary,
    ffConferenceScheduling,
    ragNotebookEnabled,
    ffHomeschoolManagedLearners,
  } = usePlatformFeatures()
  const impersonating = useImpersonatingSession()
  const managedLearner = useIsChildAccount()
  const familyAccount = useIsFamilyAccount()

  const isParent = !permLoading && allows(PERM_PARENT_DASHBOARD)
  const inboxBadge = unreadInboxCount > 0 ? <SideNavUnreadBadge count={unreadInboxCount} /> : null

  // Child mode (C4) and family accounts (M1) get their own, shorter sidebars.
  if (managedLearner) return <SideNavChildLinks unreadBadge={inboxBadge} />
  if (familyAccount) return <SideNavFamilyLinks unreadBadge={inboxBadge} />

  const showWallet =
    ffTranscripts ||
    ffCoCurricularTranscript ||
    ffCompetencyBadges ||
    ffCompletionCredentials ||
    ffCeuTracking ||
    ffDiplomas

  const showLearners = Boolean(ffHomeschoolManagedLearners) && !impersonating
  const showBilling = Boolean(ffStripeBilling) && !impersonating

  const showRecords =
    showWallet ||
    ffAdvisingIntegration ||
    ffResearchConsent ||
    ffAccessibilityIntake ||
    showBilling ||
    ffRevenueShare

  return (
    <>
      <SideNavLink to="/" end icon={<LayoutDashboard className="h-5 w-5" />}>
        Dashboard
      </SideNavLink>
      <SideNavLink to="/courses" icon={<BookOpen className="h-5 w-5" />}>
        Courses
      </SideNavLink>
      <SideNavLink to="/calendar" icon={<Calendar className="h-5 w-5" />}>
        Calendar
      </SideNavLink>
      <SideNavLink to="/todos" icon={<ListTodo className="h-5 w-5" />}>
        Todos
      </SideNavLink>

      <SideNavSectionLabel first>Learning</SideNavSectionLabel>
      {showLearners ? (
        <SideNavLink to="/learners" icon={<UsersRound className="h-5 w-5" />}>
          Learners
        </SideNavLink>
      ) : null}
      {ragNotebookEnabled ? (
        <SideNavLink to="/ai" icon={<Bot className="h-5 w-5" />}>
          Ask AI
        </SideNavLink>
      ) : null}
      {ffCatalogIntegration ? (
        <SideNavLink to="/catalog" icon={<GraduationCap className="h-5 w-5" />}>
          Course catalog
        </SideNavLink>
      ) : null}
      {ffCourseMarketplace ? (
        <>
          <SideNavLink to="/marketplace" icon={<Store className="h-5 w-5" />}>
            Marketplace
          </SideNavLink>
          <SideNavLink to="/me/purchases" icon={<ShoppingBag className="h-5 w-5" />}>
            My purchases
          </SideNavLink>
        </>
      ) : null}
      {ffLearningPaths ? (
        <SideNavLink to="/my-paths" icon={<Route className="h-5 w-5" />}>
          My learning paths
        </SideNavLink>
      ) : null}
      {ffLibrary ? (
        <SideNavLink to="/reading-log" icon={<Library className="h-5 w-5" />}>
          Reading log
        </SideNavLink>
      ) : null}
      <SideNavLink to="/review" icon={<RotateCcw className="h-5 w-5" />}>
        Review practice
      </SideNavLink>
      {selfReflectionEnabled ? (
        <SideNavLink to="/me/study-insights" icon={<Sparkles className="h-5 w-5" />}>
          Study insights
        </SideNavLink>
      ) : null}

      <SideNavSectionLabel>Notes & portfolio</SideNavSectionLabel>
      <SideNavLink to="/notebooks/global" icon={<BookMarked className="h-5 w-5" />}>
        Global notebook
      </SideNavLink>
      <SideNavLink to="/notebooks" end icon={<BookMarked className="h-5 w-5" />}>
        My Notebooks
      </SideNavLink>
      {ffEportfolio ? (
        <SideNavLink to="/portfolios" icon={<FolderOpen className="h-5 w-5" />}>
          My Portfolio
        </SideNavLink>
      ) : null}

      {showRecords ? (
        <>
          <SideNavSectionLabel>Records</SideNavSectionLabel>
          {ffAdvisingIntegration ? (
            <SideNavLink to="/advising-notes" icon={<GraduationCap className="h-5 w-5" />}>
              Advising notes
            </SideNavLink>
          ) : null}
          {showBilling ? (
            <SideNavLink to="/me/billing" icon={<CreditCard className="h-5 w-5" />}>
              Billing
            </SideNavLink>
          ) : null}
          {ffCeuTracking ? (
            <SideNavLink to="/me/ce-transcript" icon={<FileText className="h-5 w-5" />}>
              CE transcript
            </SideNavLink>
          ) : null}
          {ffRevenueShare ? (
            <SideNavLink to="/me/creator/earnings" icon={<DollarSign className="h-5 w-5" />}>
              Creator earnings
            </SideNavLink>
          ) : null}
          {ffAccessibilityIntake ? (
            <SideNavLink to="/me/accommodations" icon={<ShieldCheck className="h-5 w-5" />}>
              My accommodations
            </SideNavLink>
          ) : null}
          {showWallet ? (
            <SideNavLink to="/me/wallet" icon={<Award className="h-5 w-5" />}>
              Credential wallet
            </SideNavLink>
          ) : null}
          {ffCoCurricularTranscript ? (
            <SideNavLink to="/me/ccr" icon={<Award className="h-5 w-5" />}>
              My achievements
            </SideNavLink>
          ) : null}
          {ffCompletionCredentials ? (
            <SideNavLink to="/me/credentials" icon={<Award className="h-5 w-5" />}>
              My credentials
            </SideNavLink>
          ) : null}
          {ffResearchConsent ? (
            <SideNavLink to="/me/research-studies" icon={<ShieldCheck className="h-5 w-5" />}>
              Research studies
            </SideNavLink>
          ) : null}
          {ffTranscripts ? (
            <SideNavLink to="/transcripts" icon={<FileText className="h-5 w-5" />}>
              Transcripts
            </SideNavLink>
          ) : null}
        </>
      ) : null}

      {isParent ? (
        <>
          <SideNavSectionLabel>Family</SideNavSectionLabel>
          {ffConferenceScheduling ? (
            <SideNavLink to="/parent/conferences" icon={<Calendar className="h-5 w-5" />}>
              Conference booking
            </SideNavLink>
          ) : null}
          <SideNavLink to="/parent" icon={<UsersRound className="h-5 w-5" />}>
            Family dashboard
          </SideNavLink>
        </>
      ) : null}

      <SideNavAdminSection />

      <SideNavSectionLabel>Account</SideNavSectionLabel>
      <SideNavLink
        to="/inbox"
        data-onboarding="nav-inbox"
        icon={<Inbox className="h-5 w-5" />}
        badge={inboxBadge}
      >
        Inbox
      </SideNavLink>
      {/* Account settings (password, sessions, delete) are parent/admin-owned; hide during view-as (#762).
          Managed learners get a simplified Settings page instead (#775). */}
      {!impersonating || managedLearner ? (
        <SideNavLink to="/settings" data-onboarding="nav-settings" icon={<Settings className="h-5 w-5" />}>
          Settings
        </SideNavLink>
      ) : null}
    </>
  )
}
