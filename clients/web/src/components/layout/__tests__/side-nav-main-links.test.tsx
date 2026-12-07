import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearImpersonationToken, setImpersonationToken } from '../../../lib/auth'
import { PERM_MARKETING_CONTENT_VIEW, PERM_RBAC_MANAGE, PERM_REPORTS_VIEW } from '../../../lib/rbac-api'
import { ShellNavProvider } from '../shell-nav-context'
import { SideNavMainLinks } from '../side-nav-main-links'

const allowsMock = vi.fn((p: string) => p === PERM_REPORTS_VIEW)

const platformFeaturesMock = vi.fn((): Record<string, boolean> => ({
  accommodationsEngineEnabled: false,
  ffEportfolio: false,
  ragNotebookEnabled: true,
  ffCourseMarketplace: false,
  ffMarketingContent: false,
}))

vi.mock('../../../context/use-inbox-unread', () => ({
  useInboxUnreadCount: () => 2,
}))

vi.mock('../../../context/use-permissions', () => ({
  usePermissions: () => ({
    allows: (p: string) => allowsMock(p),
    loading: false,
  }),
}))

vi.mock('../../../context/platform-features-context', () => ({
  usePlatformFeatures: () => platformFeaturesMock(),
}))

describe('SideNavMainLinks', () => {
  beforeEach(() => {
    clearImpersonationToken()
    allowsMock.mockImplementation((p: string) => p === PERM_REPORTS_VIEW)
    platformFeaturesMock.mockReturnValue({
      accommodationsEngineEnabled: false,
      ffEportfolio: false,
      ragNotebookEnabled: true,
      ffCourseMarketplace: false,
      ffMarketingContent: false,
    })
  })

  it('renders core navigation and unread badge when inbox has items', () => {
    render(
      <MemoryRouter>
        <ShellNavProvider>
          <SideNavMainLinks />
        </ShellNavProvider>
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: /^dashboard$/i })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: /^courses$/i })).toHaveAttribute('href', '/courses')
    expect(screen.getByRole('link', { name: /^ask ai$/i })).toHaveAttribute('href', '/ai')
    expect(screen.getByLabelText('2 unread')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^reports$/i })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^my portfolio$/i })).not.toBeInTheDocument()
  })

  it('hides Ask AI when notebook AI is disabled', () => {
    platformFeaturesMock.mockReturnValue({
      accommodationsEngineEnabled: false,
      ffEportfolio: false,
      ragNotebookEnabled: false,
      ffCourseMarketplace: false,
      ffMarketingContent: false,
    })

    render(
      <MemoryRouter>
        <ShellNavProvider>
          <SideNavMainLinks />
        </ShellNavProvider>
      </MemoryRouter>,
    )

    expect(screen.queryByRole('link', { name: /^ask ai$/i })).not.toBeInTheDocument()
  })

  it('shows My Portfolio when ePortfolio is enabled', () => {
    platformFeaturesMock.mockReturnValue({
      accommodationsEngineEnabled: false,
      ffEportfolio: true,
      ragNotebookEnabled: true,
      ffCourseMarketplace: false,
      ffMarketingContent: false,
    })

    render(
      <MemoryRouter>
        <ShellNavProvider>
          <SideNavMainLinks />
        </ShellNavProvider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: /^my portfolio$/i })).toHaveAttribute('href', '/portfolios')
  })

  it('shows Marketplace when course marketplace is enabled', () => {
    platformFeaturesMock.mockReturnValue({
      accommodationsEngineEnabled: false,
      ffEportfolio: false,
      ragNotebookEnabled: true,
      ffCourseMarketplace: true,
      ffMarketingContent: false,
    })

    render(
      <MemoryRouter>
        <ShellNavProvider>
          <SideNavMainLinks />
        </ShellNavProvider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: /^marketplace$/i })).toHaveAttribute('href', '/marketplace')
    expect(screen.getByRole('link', { name: /^my purchases$/i })).toHaveAttribute('href', '/me/purchases')
  })

  it('hides Marketplace when course marketplace is disabled', () => {
    platformFeaturesMock.mockReturnValue({
      accommodationsEngineEnabled: false,
      ffEportfolio: false,
      ragNotebookEnabled: true,
      ffCourseMarketplace: false,
      ffMarketingContent: false,
    })

    render(
      <MemoryRouter>
        <ShellNavProvider>
          <SideNavMainLinks />
        </ShellNavProvider>
      </MemoryRouter>,
    )

    expect(screen.queryByRole('link', { name: /^marketplace$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^my purchases$/i })).not.toBeInTheDocument()
  })

  it('shows Marketing Content when the workspace flag and view permission are on', () => {
    allowsMock.mockImplementation((p: string) => p === PERM_MARKETING_CONTENT_VIEW)
    platformFeaturesMock.mockReturnValue({
      accommodationsEngineEnabled: false,
      ffEportfolio: false,
      ragNotebookEnabled: true,
      ffCourseMarketplace: false,
      ffMarketingContent: true,
    })

    render(
      <MemoryRouter>
        <ShellNavProvider>
          <SideNavMainLinks />
        </ShellNavProvider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: /^marketing content$/i })).toHaveAttribute(
      'href',
      '/admin/marketing-content',
    )
  })

  it('hides Marketing Content when the workspace flag is on but the viewer lacks permission', () => {
    platformFeaturesMock.mockReturnValue({
      accommodationsEngineEnabled: false,
      ffEportfolio: false,
      ragNotebookEnabled: true,
      ffCourseMarketplace: false,
      ffMarketingContent: true,
    })

    render(
      <MemoryRouter>
        <ShellNavProvider>
          <SideNavMainLinks />
        </ShellNavProvider>
      </MemoryRouter>,
    )

    expect(screen.queryByRole('link', { name: /^marketing content$/i })).not.toBeInTheDocument()
  })

  it('shows Learners and Billing when those platform flags are on', () => {
    platformFeaturesMock.mockReturnValue({
      accommodationsEngineEnabled: false,
      ffEportfolio: false,
      ragNotebookEnabled: false,
      ffCourseMarketplace: false,
      ffMarketingContent: false,
      ffHomeschoolManagedLearners: true,
      ffStripeBilling: true,
    })

    render(
      <MemoryRouter>
        <ShellNavProvider>
          <SideNavMainLinks />
        </ShellNavProvider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: /^learners$/i })).toHaveAttribute('href', '/learners')
    expect(screen.getByRole('link', { name: /^billing$/i })).toHaveAttribute('href', '/me/billing')
  })

  it('hides Learners, Billing, and Settings during a Learn-as or view-as session', () => {
    setImpersonationToken('learn-as-token')
    platformFeaturesMock.mockReturnValue({
      accommodationsEngineEnabled: false,
      ffEportfolio: false,
      ragNotebookEnabled: true,
      ffCourseMarketplace: false,
      ffMarketingContent: false,
      ffHomeschoolManagedLearners: true,
      ffStripeBilling: true,
    })

    render(
      <MemoryRouter>
        <ShellNavProvider>
          <SideNavMainLinks />
        </ShellNavProvider>
      </MemoryRouter>,
    )

    expect(screen.queryByRole('link', { name: /^learners$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^billing$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^settings$/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^ask ai$/i })).toBeInTheDocument()
  })
  it('shows the simplified Settings link to a managed learner (#775)', () => {
    const payload = btoa(JSON.stringify({ typ: 'managed_learner', sub: 'kid' }))
      .replace(/=+$/, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
    setImpersonationToken(`h.${payload}.s`)
    platformFeaturesMock.mockReturnValue({
      accommodationsEngineEnabled: false,
      ffEportfolio: false,
      ragNotebookEnabled: true,
      ffCourseMarketplace: false,
      ffMarketingContent: false,
      ffHomeschoolManagedLearners: true,
      ffStripeBilling: true,
    })

    render(
      <MemoryRouter>
        <ShellNavProvider>
          <SideNavMainLinks />
        </ShellNavProvider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: /^settings$/i })).toHaveAttribute('href', '/settings')
    expect(screen.queryByRole('link', { name: /^learners$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^billing$/i })).not.toBeInTheDocument()
  })

  it('gives admins the admin console and system settings in the Administration section (#791)', () => {
    allowsMock.mockImplementation((p: string) => p === PERM_RBAC_MANAGE)
    platformFeaturesMock.mockReturnValue({
      accommodationsEngineEnabled: false,
      ffEportfolio: false,
      ragNotebookEnabled: true,
      ffCourseMarketplace: false,
      ffMarketingContent: false,
      adminConsoleEnabled: true,
    })

    render(
      <MemoryRouter>
        <ShellNavProvider>
          <SideNavMainLinks />
        </ShellNavProvider>
      </MemoryRouter>,
    )

    expect(screen.getByText('Administration')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /^admin console$/i })).toHaveAttribute('href', '/org-admin')
    expect(screen.getByRole('link', { name: /^system settings$/i })).toHaveAttribute('href', '/settings/platform')
  })

  it('does not show admin console links to non-admins', () => {
    platformFeaturesMock.mockReturnValue({
      accommodationsEngineEnabled: false,
      ffEportfolio: false,
      ragNotebookEnabled: true,
      ffCourseMarketplace: false,
      ffMarketingContent: false,
      adminConsoleEnabled: true,
    })

    render(
      <MemoryRouter>
        <ShellNavProvider>
          <SideNavMainLinks />
        </ShellNavProvider>
      </MemoryRouter>,
    )

    expect(screen.queryByRole('link', { name: /^admin console$/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^system settings$/i })).not.toBeInTheDocument()
  })

  it('gives a child a short sidebar with no marketplace, purchases or notebooks (C4)', () => {
    const payload = btoa(JSON.stringify({ typ: 'managed_learner', sub: 'kid' }))
      .replace(/=+$/, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
    setImpersonationToken(`h.${payload}.s`)
    platformFeaturesMock.mockReturnValue({
      accommodationsEngineEnabled: false,
      ffEportfolio: true,
      ragNotebookEnabled: true,
      ffCourseMarketplace: true,
      ffMarketingContent: false,
    })

    render(
      <MemoryRouter>
        <ShellNavProvider>
          <SideNavMainLinks />
        </ShellNavProvider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: /^home$/i })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: /^my courses$/i })).toHaveAttribute('href', '/courses')
    for (const name of [/^marketplace$/i, /^my purchases$/i, /^todos$/i, /^global notebook$/i, /^reports$/i]) {
      expect(screen.queryByRole('link', { name })).not.toBeInTheDocument()
    }
  })

  it('gives a family account Family, Learners, Courses, Records and Messages (M1)', () => {
    localStorage.setItem('studydrift_account_type', 'parent')
    allowsMock.mockImplementation(() => false)
    platformFeaturesMock.mockReturnValue({
      accommodationsEngineEnabled: false,
      ffEportfolio: false,
      ragNotebookEnabled: true,
      ffCourseMarketplace: true,
      ffMarketingContent: false,
      ffHomeschoolManagedLearners: true,
    })

    render(
      <MemoryRouter>
        <ShellNavProvider>
          <SideNavMainLinks />
        </ShellNavProvider>
      </MemoryRouter>,
    )
    localStorage.removeItem('studydrift_account_type')

    expect(screen.getByRole('link', { name: /^family$/i })).toHaveAttribute('href', '/parent')
    expect(screen.getByRole('link', { name: /^learners$/i })).toHaveAttribute('href', '/learners')
    expect(screen.getByRole('link', { name: /^courses$/i })).toHaveAttribute('href', '/courses')
    expect(screen.getByRole('link', { name: /^records$/i })).toHaveAttribute('href', '/parent/records')
    expect(screen.getByRole('link', { name: /^messages$/i })).toHaveAttribute('href', '/parent/messages')
    for (const name of [/^todos$/i, /^review practice$/i, /^global notebook$/i, /^my notebooks$/i, /^my purchases$/i]) {
      expect(screen.queryByRole('link', { name })).not.toBeInTheDocument()
    }
  })

  it('does not put My purchases alone under a "Records" heading', () => {
    platformFeaturesMock.mockReturnValue({
      accommodationsEngineEnabled: false,
      ffEportfolio: false,
      ragNotebookEnabled: true,
      ffCourseMarketplace: true,
      ffMarketingContent: false,
    })

    render(
      <MemoryRouter>
        <ShellNavProvider>
          <SideNavMainLinks />
        </ShellNavProvider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: /^my purchases$/i })).toBeInTheDocument()
    expect(screen.queryByText('Records')).not.toBeInTheDocument()
  })
})
