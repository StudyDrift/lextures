import { Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { BlockDuringImpersonation } from './auth/block-during-impersonation'
import { BlockForChildAccount } from './auth/block-for-child-account'
import { ManagedLearnerSwitch } from './auth/managed-learner-switch'
import { RequireAuth } from './auth/require-auth'
import { RequireCoursePermission } from './auth/require-course-permission'
import { ApiErrorBoundary } from './components/api-error-boundary'
import { AppShell } from './components/layout/app-shell'
import { RouteFallback } from './components/route-fallback'
import * as Pages from './lazy-pages'
import { OnboardingRedirect } from './components/onboarding/onboarding-redirect'
import { authHandoffHref } from './lib/post-auth-redirect'
import { applyDocumentScrollMode, isStandalonePublicRoute } from './lib/standalone-public-routes'

export default function App() {
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    applyDocumentScrollMode(location.pathname)
  }, [location.pathname])

  useEffect(() => {
    function onAuthRequired() {
      const from = `${location.pathname}${location.search}${location.hash}`
      if (isStandalonePublicRoute(location.pathname)) {
        return
      }
      navigate(authHandoffHref('/login', from), { replace: true, state: { from } })
    }
    window.addEventListener('studydrift-auth-required', onAuthRequired)
    return () => {
      window.removeEventListener('studydrift-auth-required', onAuthRequired)
    }
  }, [location.hash, location.pathname, location.search, navigate])

  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login/:orgSlug" element={<Pages.Login />} />
        <Route path="/login" element={<Pages.Login />} />
        <Route path="/login/magic-link" element={<Pages.MagicLinkPage />} />
        <Route path="/login/mfa" element={<Pages.MfaLogin />} />
        <Route path="/saml-callback" element={<Pages.SamlCallback />} />
        <Route path="/sso-error" element={<Pages.SsoError />} />
        <Route path="/signup" element={<Pages.Signup />} />
        <Route path="/terms" element={<Pages.LegalRedirectPage document="terms" />} />
        <Route path="/privacy" element={<Pages.LegalRedirectPage document="privacy" />} />
        <Route path="/forgot-password" element={<Pages.ForgotPassword />} />
        <Route path="/reset-password" element={<Pages.ResetPassword />} />
        <Route path="/activate-parent" element={<Pages.ActivateParent />} />
        <Route path="/family" element={<Pages.FamilySignInPage />} />
        <Route path="/ai-disclosure" element={<Pages.AiDisclosurePage />} />
        <Route path="/trust" element={<Pages.TrustCenterPage />} />
        <Route path="/type" element={<Pages.TypefacePage />} />
        <Route path="/design/tokens" element={<Pages.TokensGalleryPage />} />
        <Route path="/design/components" element={<Pages.ComponentsGalleryPage />} />
        <Route path="/p/:slug/content/:aid" element={<Pages.PublicPortfolioContentPage />} />
        <Route path="/p/:slug" element={<Pages.PublicPortfolioPage />} />
        <Route path="/paths" element={<Pages.PathsCatalogPage />} />
        <Route path="/paths/:slug" element={<Pages.PathLandingPage />} />
        <Route path="/verify" element={<Pages.CcrVerifyPage />} />
        <Route path="/verify/:token" element={<Pages.CcrVerifyPage />} />
        <Route path="/r/t/:token" element={<Pages.TranscriptSharePage />} />
        <Route path="/wallet/s/:token" element={<Pages.WalletSharePage />} />
        <Route path="/board-links/:token" element={<Pages.BoardSharePage />} />
        <Route path="/play" element={<Pages.LiveQuizPlayPage />} />
        <Route path="/play/:code" element={<Pages.LiveQuizPlayPage />} />
        <Route path="/badges/:handle/:badgeSlug" element={<Pages.PublicBadgeDetailPage />} />
        <Route path="/badges/:handle" element={<Pages.PublicBadgeListPage />} />
        <Route path="/explore" element={<Pages.ExploreCatalogPage />} />
        <Route path="/explore/:slug" element={<Pages.ExploreCoursePage />} />
        <Route element={<RequireAuth />}>
          <Route path="/onboarding" element={<Pages.OnboardingPage />} />
          <Route path="/cli-auth" element={<Pages.CliAuthPage />} />
          <Route
            element={
              <ApiErrorBoundary>
                <OnboardingRedirect>
                  <AppShell />
                </OnboardingRedirect>
              </ApiErrorBoundary>
            }
          >
            <Route path="/" element={<Pages.Dashboard />} />
            <Route path="/help/course-checklist/research" element={<Pages.CourseDesignResearchPage />} />
            <Route path="/help/course-checklist" element={<Pages.CourseChecklistHelpPage />} />
            {/* Old plan-path URL; keep a redirect so bookmarked chips still work. */}
            <Route
              path="/docs/plan/checklist/course-design-research"
              element={<Navigate to="/help/course-checklist/research" replace />}
            />
            <Route path="/privacy-centre" element={<Pages.PrivacyCentrePage />} />
            <Route path="/me/study-insights" element={<Pages.StudyInsightsPage />} />
            <Route path="/me/profile" element={<Pages.MyProfilePage />} />
            <Route path="/me/ccr" element={<Pages.MyCCR />} />
            <Route path="/me/credentials" element={<Pages.MyCredentials />} />
            <Route path="/me/wallet" element={<Pages.CredentialWalletPage />} />
            <Route path="/me/badges" element={<Pages.MyBadges />} />
            <Route path="/me/ce-transcript" element={<Pages.CeTranscript />} />
            <Route
              path="/me/billing"
              element={
                <BlockDuringImpersonation>
                  <Pages.BillingSettingsPage />
                </BlockDuringImpersonation>
              }
            />
            <Route path="/me/purchases" element={<BlockForChildAccount><Pages.MyPurchasesPage /></BlockForChildAccount>} />
            <Route path="/me/creator/earnings" element={<Pages.CreatorEarningsPage />} />
            <Route path="/admin/tax" element={<Pages.OrgTaxSettingsPage />} />
            <Route path="/checkout/success" element={<Pages.CheckoutSuccessPage />} />
            <Route path="/checkout/cancel" element={<Pages.CheckoutCancelPage />} />
            <Route path="/transcripts" element={<Pages.TranscriptsPage />} />
            <Route path="/advising-notes" element={<Pages.AdvisingNotesPage />} />
            <Route path="/me/research-studies" element={<Pages.ResearchStudiesPage />} />
            <Route path="/me/accommodations" element={<Pages.MyAccommodationsPage />} />
            <Route path="/parent" element={<Pages.ParentDashboard />} />
            <Route
              path="/learners"
              element={
                <BlockDuringImpersonation>
                  <Pages.LearnersPage />
                </BlockDuringImpersonation>
              }
            />
            <Route path="/parent/conferences" element={<Pages.ConferenceBooking />} />
            <Route path="/parent/records" element={<Pages.ParentRecords />} />
            <Route path="/parent/messages" element={<Pages.ParentMessages />} />
            <Route path="/conferences/availability" element={<Pages.ConferenceAvailabilitySetup />} />
            <Route path="/ai" element={<Pages.AskAiPage />} />
            <Route path="/review" element={<Pages.ReviewSessionPage />} />
            <Route path="/courses" element={<Pages.Courses />} />
            <Route path="/starter-library" element={<BlockForChildAccount><Pages.StarterLibraryPage /></BlockForChildAccount>} />
            <Route path="/my-paths" element={<Pages.MyPaths />} />
            <Route path="/creator/learning-paths" element={<Pages.CreatorLearningPathsPage />} />
            <Route path="/notebooks/global" element={<Pages.GlobalNotebookPage />} />
            <Route path="/notebooks" element={<Pages.MyNotebooksPage />} />
            <Route path="/courses/create" element={<BlockForChildAccount><Pages.CourseCreate /></BlockForChildAccount>} />
            <Route path="/courses/:courseCode" element={<Pages.CourseLayout />}>
              <Route path="settings/*" element={<Pages.CourseSettings />} />
              <Route path="feed" element={<Pages.CourseFeedPage />} />
              <Route path="discussions" element={<Pages.CourseDiscussionsPage />} />
              <Route path="collab-docs/:docId?" element={<Pages.CourseCollabDocsPage />} />
              <Route path="boards" element={<Pages.CourseBoardsPage />} />
              <Route path="boards/:boardId" element={<Pages.CourseBoardDetailPage />} />
              <Route path="live-quizzes" element={<Pages.LiveQuizKitsPage />} />
              <Route path="live-quizzes/library" element={<Pages.LiveQuizLibraryPage />} />
              <Route path="live-quizzes/games/:gameId/present" element={<Pages.LiveQuizPresentPage />} />
              <Route path="screen-share" element={<Pages.ScreenSharePage />} />
              <Route path="screen-share/:sessionId/present" element={<Pages.ScreenSharePresentPage />} />
              <Route path="live-quizzes/games/:gameId/report" element={<Pages.LiveQuizReportPage />} />
              <Route path="live-quizzes/games/:gameId/my-results" element={<Pages.LiveQuizMyResultsPage />} />
              <Route path="live-quizzes/games/:gameId" element={<Pages.LiveQuizHostPage />} />
              <Route path="live-quizzes/:kitId" element={<Pages.LiveQuizKitEditorPage />} />
              <Route path="files" element={<Pages.CourseFilesPage />} />
              <Route path="groups" element={<Pages.CourseGroupsPage />} />
              <Route path="lesson-generator" element={<Pages.LessonGeneratorPage />} />
              <Route path="syllabus" element={<Pages.CourseSyllabus />} />
              <Route path="modules/content/:itemId" element={<Pages.CourseModuleContentPage />} />
              <Route path="modules/assignment/:itemId" element={<Pages.CourseModuleAssignmentPage />} />
              <Route
                path="modules/assignment/:itemId/moderation"
                element={<Pages.ModerationDashboard />}
              />
              <Route
                path="modules/assignment/:itemId/peer-review"
                element={<Pages.PeerReviewSummaryPage />}
              />
              <Route path="peer-reviews" element={<Pages.PeerReviewsPage />} />
              <Route path="modules/quiz/:itemId/attempt" element={<Pages.CourseModuleQuizAttemptPage />} />
              <Route path="modules/quiz/:itemId" element={<Pages.CourseModuleQuizPage />} />
              <Route path="diagnostic" element={<Pages.CourseDiagnosticPage />} />
              <Route path="modules/external-link/:itemId" element={<Pages.CourseModuleExternalLinkPage />} />
              <Route path="modules/h5p/:itemId" element={<Pages.CourseModuleH5PPage />} />
              <Route path="modules/scorm/:itemId" element={<Pages.CourseModuleScormPage />} />
              <Route path="modules/lti/:itemId" element={<Pages.CourseModuleLtiPage />} />
              <Route path="modules/vibe-activity/:itemId" element={<Pages.CourseModuleVibeActivityPage />} />
              <Route path="modules/textbook-resource/:itemId" element={<Pages.CourseModuleTextbookResourcePage />} />
              <Route path="modules" element={<Pages.CourseModules />} />
              <Route path="live" element={<Pages.CourseLivePage />} />
              <Route path="office-hours" element={<Pages.CourseOfficeHoursPage />} />
              <Route path="notebook" element={<Pages.CourseNotebookPage />} />
              <Route path="calendar" element={<Pages.CourseCalendarPage />} />
              <Route path="my-grades" element={<Pages.CourseMyGrades />} />
              <Route path="gradebook" element={<Pages.CourseGradebook />} />
              <Route path="reports" element={<Pages.CourseStudentReportsPage />} />
              <Route path="at-risk" element={<Pages.CourseAtRiskPage />} />
              <Route path="checklist" element={<Pages.CourseChecklistPage />} />
              <Route path="students/:enrollmentId/progress" element={<Pages.StudentProgressPage />} />
              <Route path="standards-coverage" element={<Pages.CourseStandardsCoveragePage />} />
              <Route path="outcomes-report" element={<Pages.CourseOutcomesReport />} />
              <Route path="content-tools" element={<Pages.CourseContentToolsInsights />} />
              <Route path="enrollments" element={<Pages.CourseEnrollments />} />
              <Route path="attendance" element={<Pages.CourseAttendance />} />
              <Route path="reading-dashboard" element={<Pages.ReadingDashboardPage />} />
              <Route path="whiteboard" element={<Pages.CourseWhiteboardPage />} />
              <Route path="whiteboard/:boardId" element={<Pages.CourseWhiteboardPage />} />
              <Route path="final-grades" element={<Pages.FinalGradeSubmission />} />
              <Route path="evaluation" element={<Pages.CourseEvaluation />} />
              <Route path="evaluation-results" element={<Pages.CourseEvaluationResults />} />
              {/* Instructor-only pages: redirect to course home when the viewer lacks access (QA M3). */}
              <Route element={<RequireCoursePermission capability="question-bank" />}>
                <Route path="questions" element={<Pages.CourseQuestionBankPage />} />
                <Route path="misconception-report" element={<Pages.CourseMisconceptionReportPage />} />
              </Route>
              <Route element={<RequireCoursePermission capability="gradebook" />}>
                <Route path="event-log" element={<Pages.CourseEventLogPage />} />
                <Route path="standards-gradebook" element={<Pages.CourseStandardsGradebook />} />
                <Route path="mastery-heatmap" element={<Pages.CourseMasteryHeatmap />} />
                <Route path="whats-working" element={<Pages.CourseWhatsWorking />} />
                <Route path="behavior" element={<Pages.CourseBehavior />} />
                <Route path="report-cards" element={<Pages.CourseReportCards />} />
              </Route>
              <Route index element={<Pages.CourseDetail />} />
            </Route>
            <Route path="/calendar" element={<Pages.Calendar />} />
            <Route path="/todos" element={<Pages.TodosPage />} />
            <Route path="/admin/accommodations" element={<Pages.AdminAccommodationsPage />} />
            <Route path="/assign-parents" element={<Pages.AssignParentsPage />} />
            <Route path="/org-admin" element={<Pages.AdminLayout />}>
              <Route index element={<Pages.AdminOverview />} />
              <Route path="users" element={<Pages.AdminUsers />} />
              <Route path="users/:userId" element={<Pages.AdminUserDetail />} />
              <Route path="custom-fields" element={<Pages.AdminCustomFields />} />
              <Route path="import" element={<Pages.AdminImport />} />
              <Route path="courses" element={<Pages.AdminCourses />} />
              <Route path="integrations" element={<Pages.AdminIntegrations />} />
              {/* Notices live at /admin/banners so they work when Admin Console is disabled.
                  AdminLayout also redirects this path early; this is a fallback. */}
              <Route
                path="banners"
                element={<Navigate to="/admin/banners" replace />}
              />
              <Route path="settings" element={<Pages.AdminSettingsPage />} />
              <Route path="audit-log" element={<Pages.AdminAuditLog />} />
              <Route path="search" element={<Pages.AdminSearchResults />} />
            </Route>
            <Route path="/admin/accommodations/audit" element={<Pages.AccommodationAuditPage />} />
            <Route path="/admin/ccr/achievements" element={<Pages.AdminCCRAchievementsPage />} />
            <Route path="/admin/quarantine" element={<Pages.AdminQuarantinePage />} />
            <Route path="/catalog" element={<Pages.CourseCatalogPage />} />
            <Route path="/marketplace" element={<BlockForChildAccount><Pages.MarketplacePage /></BlockForChildAccount>} />
            <Route path="/marketplace/:slug" element={<BlockForChildAccount><Pages.MarketplaceCoursePage /></BlockForChildAccount>} />
            <Route
              path="/marketplace/:slug/claim"
              element={<BlockForChildAccount><Pages.MarketplacePurchaseActionPage /></BlockForChildAccount>}
            />
            <Route
              path="/marketplace/:slug/checkout"
              element={<BlockForChildAccount><Pages.MarketplacePurchaseActionPage /></BlockForChildAccount>}
            />
            <Route path="/tool-marketplace" element={<Pages.ToolMarketplacePage />} />
            <Route path="/tool-marketplace/:toolId" element={<Pages.ToolMarketplaceDetailPage />} />
            <Route path="/developer/tools" element={<Pages.DeveloperToolsPage />} />
            <Route path="/admin/tool-reviews" element={<Pages.ToolReviewsPage />} />
            <Route path="/portfolios" element={<Pages.MyPortfoliosPage />} />
            <Route path="/portfolios/:pid/content/:aid" element={<Pages.PortfolioArtifactContentPage />} />
            <Route path="/portfolios/:pid" element={<Pages.PortfolioEditorPage />} />
            <Route path="/library/:orgId" element={<Pages.LibraryCatalogPage />} />
            <Route path="/reading-log" element={<Pages.ReadingLogPage />} />
            <Route path="/admin/compliance/iso" element={<Pages.IsoComplianceAdminPage />} />
            <Route path="/admin/compliance/security-reports" element={<Pages.SecurityDisclosureAdminPage />} />
            <Route path="/admin/compliance/backup" element={<Pages.BackupOpsAdminPage />} />
            <Route path="/admin/caption-compliance" element={<Pages.CaptionComplianceReportPage />} />
            <Route path="/admin/attendance/dashboard" element={<Pages.AttendanceDashboard />} />
            <Route path="/admin/attendance/export" element={<Pages.AttendanceExport />} />
            <Route path="/admin/behavior/dashboard" element={<Pages.BehaviorDashboard />} />
            <Route path="/admin/broadcasts/:orgId" element={<Pages.BroadcastComposer />} />
            <Route path="/admin/conferences/schedule" element={<Pages.ConferenceScheduleGrid />} />
            <Route path="/admin/demographics/student" element={<Pages.StudentDemographicsPage />} />
            <Route path="/admin/demographics/title1" element={<Pages.Title1ReportPage />} />
            <Route path="/admin/content-filter" element={<Pages.ContentFilterSettingsPage />} />
            <Route path="/admin/boards" element={<Pages.BoardsGovernancePage />} />
            <Route path="/admin/live-quizzes" element={<Pages.LiveQuizzesGovernancePage />} />
            <Route path="/admin/sis" element={<Pages.SisIntegrationPage />} />
            <Route path="/admin/integrations" element={<Pages.IntegrationsAdminPage />} />
            <Route path="/admin/webhooks" element={<Pages.WebhooksAdminPage />} />
            <Route path="/admin/scheduled-jobs" element={<Pages.ScheduledJobsAdminPage />} />
            <Route path="/admin/content-tools" element={<Pages.ContentToolsAdminPage />} />
            <Route path="/admin/banners" element={<Pages.AdminBanners />} />
            <Route path="/admin/transcripts" element={<Pages.AdminTranscripts />} />
            <Route path="/admin/diplomas" element={<Pages.AdminDiplomas />} />
            <Route path="/admin/bookstore" element={<Pages.BookstoreIntegrationPage />} />
            <Route path="/admin/final-grades/status" element={<Pages.GradeSubmissionStatus />} />
            <Route path="/admin/incompletes" element={<Pages.IncompletesAdminPage />} />
            <Route path="/admin/academic-calendar" element={<Pages.AcademicCalendarAdminPage />} />
            <Route path="/admin/consent-studies" element={<Pages.ConsentStudiesAdminPage />} />
            <Route path="/admin/consortium" element={<Pages.ConsortiumAgreementsPage />} />
            <Route path="/admin/accessibility" element={<Pages.AccessibilityServicesPage />} />
            <Route path="/admin/evaluations/templates" element={<Pages.EvaluationTemplates />} />
            <Route path="/admin/email-templates" element={<Pages.AdminEmailTemplates />} />
            <Route path="/admin/marketing-content" element={<Pages.MarketingContentPage />} />
            <Route path="/admin/marketing-content/editorial" element={<Pages.MarketingContentEditorialPage />} />
            <Route path="/admin/marketing-content/:articleId" element={<Pages.MarketingContentArticleEditorPage />} />
            <Route path="/admin/marketing-content/*" element={<Pages.MarketingContentPage />} />
            <Route path="/admin/licenses" element={<Pages.SuperAdminLicenses />} />
            <Route path="/admin/evaluations/report" element={<Pages.EvaluationReport />} />
            <Route path="/admin/reviews" element={<Pages.CourseReviewsModerationPage />} />
            <Route path="/reports" element={<Pages.Reports />} />
            <Route path="/inbox" element={<Pages.Inbox />} />
            <Route
              path="/settings"
              element={
                <ManagedLearnerSwitch kid={<Pages.KidSettings />}>
                  <BlockDuringImpersonation>
                    <Navigate to="/settings/account" replace />
                  </BlockDuringImpersonation>
                </ManagedLearnerSwitch>
              }
            />
            <Route
              path="/settings/ai"
              element={
                <BlockDuringImpersonation>
                  <Navigate to="/settings/ai/models" replace />
                </BlockDuringImpersonation>
              }
            />
            <Route
              path="/settings/ai/:aiSection"
              element={
                <BlockDuringImpersonation>
                  <Pages.Settings />
                </BlockDuringImpersonation>
              }
            />
            <Route
              path="/settings/feedback/:id"
              element={
                <BlockDuringImpersonation>
                  <Pages.Settings />
                </BlockDuringImpersonation>
              }
            />
            <Route
              path="/settings/:tab"
              element={
                <ManagedLearnerSwitch kid={<Navigate to="/settings" replace />}>
                  <BlockDuringImpersonation>
                    <Pages.Settings />
                  </BlockDuringImpersonation>
                </ManagedLearnerSwitch>
              }
            />
          </Route>
        </Route>
        {/* Legacy alias: older links and tests still point at /dashboard. */}
        <Route path="/dashboard" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Pages.NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
