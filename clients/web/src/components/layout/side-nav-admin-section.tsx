import { Accessibility, BarChart3, Building2, Newspaper, Settings2, UserPlus } from 'lucide-react'
import { usePlatformFeatures } from '../../context/platform-features-context'
import { usePermissions } from '../../context/use-permissions'
import {
  PERM_ACCOMMODATIONS_MANAGE,
  PERM_MARKETING_CONTENT_VIEW,
  PERM_PARENT_LINKS_MANAGE,
  PERM_RBAC_MANAGE,
  PERM_REPORTS_VIEW,
} from '../../lib/rbac-api'
import { SideNavLink } from './side-nav-link'
import { SideNavSectionLabel } from './side-nav-section-label'

/** Administration links (perm-gated), shared by the standard and family sidebars. */
export function SideNavAdminSection() {
  const { allows, loading: permLoading } = usePermissions()
  const { accommodationsEngineEnabled, ffParentPortal, ffMarketingContent, adminConsoleEnabled } =
    usePlatformFeatures()
  const canViewReports = !permLoading && allows(PERM_REPORTS_VIEW)
  const canManageAccommodations = !permLoading && allows(PERM_ACCOMMODATIONS_MANAGE)
  const canManageRbac = !permLoading && allows(PERM_RBAC_MANAGE)
  const canAssignParents =
    !permLoading &&
    ffParentPortal &&
    (allows(PERM_PARENT_LINKS_MANAGE) || canManageRbac)
  const canViewMarketingContent =
    !permLoading && ffMarketingContent && allows(PERM_MARKETING_CONTENT_VIEW)

  return (
    <>
    {(canManageRbac || canViewReports || canManageAccommodations || canAssignParents || canViewMarketingContent) ? (
      <>
        <SideNavSectionLabel>Administration</SideNavSectionLabel>
        {/* #791: admins reach the console and system settings from the main nav, not only via Settings. */}
        {canManageRbac && adminConsoleEnabled ? (
          <SideNavLink to="/org-admin" icon={<Building2 className="h-5 w-5" />}>
            Admin console
          </SideNavLink>
        ) : null}
        {canManageRbac ? (
          <SideNavLink to="/settings/platform" icon={<Settings2 className="h-5 w-5" />}>
            System settings
          </SideNavLink>
        ) : null}
        {canAssignParents ? (
          <SideNavLink to="/assign-parents" icon={<UserPlus className="h-5 w-5" />}>
            Assign parents
          </SideNavLink>
        ) : null}
        {canManageAccommodations && accommodationsEngineEnabled ? (
          <SideNavLink to="/admin/accommodations/audit" icon={<Accessibility className="h-5 w-5" />}>
            Accommodation audit
          </SideNavLink>
        ) : null}
        {canManageAccommodations ? (
          <SideNavLink to="/admin/accommodations" icon={<Accessibility className="h-5 w-5" />}>
            Accommodations
          </SideNavLink>
        ) : null}
        {canViewMarketingContent ? (
          <SideNavLink to="/admin/marketing-content" icon={<Newspaper className="h-5 w-5" />}>
            Marketing Content
          </SideNavLink>
        ) : null}
        {canViewReports ? (
          <SideNavLink to="/reports" icon={<BarChart3 className="h-5 w-5" />}>
            Reports
          </SideNavLink>
        ) : null}
      </>
    ) : null}

    </>
  )
}
