import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FeatureToggleRow } from '../../components/settings/feature-toggle-row'
import { useConfirm } from '../../components/use-confirm'
import { useCourseNavFeatures } from '../../context/course-nav-features-context'
import { usePlatformFeatures } from '../../context/platform-features-context'
import { Disclosure, Input } from '../../components/ui'
import { serverGate, splitFeatureRows } from './course-features-gate'
import {
  fetchAdaptiveContentSettings,
  fetchContentToolsCatalog,
  fetchContentToolsSettings,
  fetchCourseCanvasLink,
  patchCourseCanvasGradeSync,
  patchCourseFeatures,
  putAdaptiveContentSettings,
  putContentToolsSettings,
  type AdaptiveContentSettings,
  type ContentToolsCatalogTool,
  type ContentToolsSettings,
} from '../../lib/courses-api'
import { invalidateChecklist } from '../../lib/course-checklist-invalidate'
import { isInternalContentTool } from '../../components/content-tools/authoring/tool-palette-utils'
import { toastMutationError, toastSaveOk } from '../../lib/lms-toast'
import type { CoursePublic } from '../../lib/courses-api'

type Props = {
  courseCode: string
  course: CoursePublic
  onCourseUpdated: (c: CoursePublic) => void
  /**
   * `create` is the last step of the course wizard: common tools first, the rest under "More tools",
   * and per-tool advanced settings left for Course settings.
   */
  variant?: 'settings' | 'create'
}

type CourseFeatureRow = {
  label: string
  description: string
  /** `core` tools are always listed; the rest sit under "More tools". */
  group?: 'core' | 'more'
  enabled: boolean
  disabled?: boolean
  disabledReason?: string
  onToggle: () => void
}

export function CourseFeaturesSection({ courseCode, course, onCourseUpdated, variant = 'settings' }: Props) {
  const { t } = useTranslation('common')
  const {
    aiConfigured,
    diagnosticAssessmentsEnabled: diagnosticAvailable,
    srsPracticeEnabled: srsAvailable,
    loading: featuresLoading,
  } = usePlatformFeatures()
  // Course settings lists every tool; the creation wizard keeps the extras folded away.
  const [moreOpen, setMoreOpen] = useState(variant === 'settings')
  const aiAvailable = featuresLoading ? undefined : aiConfigured
  const { confirm, ConfirmDialogHost } = useConfirm()
  const { refresh } = useCourseNavFeatures()
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [canvasLinked, setCanvasLinked] = useState(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const link = await fetchCourseCanvasLink(courseCode)
        if (!cancelled) setCanvasLinked(Boolean(link.linked))
      } catch {
        if (!cancelled) setCanvasLinked(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [courseCode])

  const notebookEnabled = course.notebookEnabled !== false
  const feedEnabled = course.feedEnabled !== false
  const calendarEnabled = course.calendarEnabled !== false
  const questionBankEnabled = course.questionBankEnabled === true
  const lockdownModeEnabled = course.lockdownModeEnabled === true
  const standardsAlignmentEnabled = course.standardsAlignmentEnabled === true
  const adaptivePathsEnabled = course.adaptivePathsEnabled === true
  const srsEnabled = course.srsEnabled === true
  const diagnosticAssessmentsEnabled = course.diagnosticAssessmentsEnabled === true
  const hintScaffoldingEnabled = course.hintScaffoldingEnabled === true
  const misconceptionDetectionEnabled = course.misconceptionDetectionEnabled === true
  const sectionsEnabled = course.sectionsEnabled === true
  const discussionsEnabled = course.discussionsEnabled === true
  const collabDocsEnabled = course.collabDocsEnabled === true
  const liveSessionsEnabled = course.liveSessionsEnabled === true
  const officeHoursEnabled = course.officeHoursEnabled === true
  const aiTutorEnabled = course.aiTutorEnabled === true
  const modulesAiAssistantEnabled = course.modulesAiAssistantEnabled === true
  const multilingualMessagingEnabled = course.multilingualMessagingEnabled === true
  const filesEnabled = course.filesEnabled !== false
  const attendanceEnabled = course.attendanceEnabled === true
  const whiteboardEnabled = course.whiteboardEnabled === true
  const reportCardsEnabled = course.reportCardsEnabled === true
  const visualBoardsEnabled = course.visualBoardsEnabled === true
  const interactiveQuizzesEnabled = course.interactiveQuizzesEnabled === true
  const screenShareEnabled = course.screenShareEnabled === true
  const adaptiveContentEnabled = course.adaptiveContentEnabled === true
  const contentToolsEnabled = course.contentToolsEnabled !== false
  const canvasGradeSyncEnabled = course.canvasGradeSyncEnabled === true

  const [aceSettings, setAceSettings] = useState<AdaptiveContentSettings | null>(null)
  const [aceLoading, setAceLoading] = useState(false)
  const [aceSaving, setAceSaving] = useState(false)

  const [ctSettings, setCtSettings] = useState<ContentToolsSettings | null>(null)
  const [ctCatalog, setCtCatalog] = useState<ContentToolsCatalogTool[]>([])
  // Low (QA) — hide internal probe tools and show display names instead of raw ids.
  const visibleCtCatalog = ctCatalog.filter((tool) => !isInternalContentTool(tool.id))
  const [ctLoading, setCtLoading] = useState(false)
  const [ctSaving, setCtSaving] = useState(false)

  useEffect(() => {
    if (!adaptiveContentEnabled) {
      setAceSettings(null)
      return
    }
    let cancelled = false
    setAceLoading(true)
    void (async () => {
      try {
        const s = await fetchAdaptiveContentSettings(courseCode)
        if (!cancelled) setAceSettings(s)
      } catch {
        if (!cancelled) {
          setAceSettings({
            allowedAxes: ['emphasis', 'scaffolding', 'reading_level', 'misconception'],
            defaultStrategy: 'balanced',
            holdoutPercent: 0,
            monthlyTokenBudget: 0,
            requireInstructorApproval: false,
            studentOptoutAllowed: true,
          })
        }
      } finally {
        if (!cancelled) setAceLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [adaptiveContentEnabled, courseCode])

  useEffect(() => {
    if (!contentToolsEnabled) {
      setCtSettings(null)
      setCtCatalog([])
      return
    }
    let cancelled = false
    setCtLoading(true)
    void (async () => {
      try {
        const [settings, tools] = await Promise.all([
          fetchContentToolsSettings(courseCode),
          fetchContentToolsCatalog(courseCode),
        ])
        if (!cancelled) {
          setCtSettings(settings)
          setCtCatalog(tools)
        }
      } catch {
        if (!cancelled) {
          setCtSettings({
            allowedToolIds: [],
            studentResetAllowed: false,
            maxInstancesPerItem: 50,
            monthlyAiTokenBudget: 0,
            dailyAiCallsPerUser: 50,
            linkIngestionMode: 'public',
            linkHostAllowlist: [],
          })
          setCtCatalog([])
        }
      } finally {
        if (!cancelled) setCtLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [contentToolsEnabled, courseCode])

  const saveAceSettings = useCallback(async () => {
    if (!aceSettings) return
    setAceSaving(true)
    setError(null)
    try {
      const updated = await putAdaptiveContentSettings(courseCode, aceSettings)
      setAceSettings(updated)
      setMessage('Adaptive content settings saved.')
      toastSaveOk('Adaptive content settings saved')
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not save adaptive content settings.'
      setError(msg)
      toastMutationError(msg)
    } finally {
      setAceSaving(false)
    }
  }, [aceSettings, courseCode])

  const saveCtSettings = useCallback(async () => {
    if (!ctSettings) return
    setCtSaving(true)
    setError(null)
    try {
      const updated = await putContentToolsSettings(courseCode, ctSettings)
      setCtSettings(updated)
      const tools = await fetchContentToolsCatalog(courseCode)
      setCtCatalog(tools)
      setMessage(t('course.features.contentTools.settingsSaved'))
      toastSaveOk(t('course.features.contentTools.settingsSaved'))
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : t('course.features.contentTools.settingsSaveError')
      setError(msg)
      toastMutationError(msg)
    } finally {
      setCtSaving(false)
    }
  }, [ctSettings, courseCode, t])

  const persistCanvasGradeSync = useCallback(
    async (enabled: boolean) => {
      setSaving(true)
      setMessage(null)
      setError(null)
      try {
        const link = await patchCourseCanvasGradeSync(courseCode, enabled)
        onCourseUpdated({
          ...course,
          canvasGradeSyncEnabled: Boolean(link.gradeSyncEnabled),
        })
        setMessage('Saved.')
        toastSaveOk('Course tools updated')
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Could not save.'
        setError(msg)
        toastMutationError(msg)
      } finally {
        setSaving(false)
      }
    },
    [course, courseCode, onCourseUpdated],
  )

  const persist = useCallback(
    async (patch: {
      notebookEnabled?: boolean
      feedEnabled?: boolean
      calendarEnabled?: boolean
      questionBankEnabled?: boolean
      lockdownModeEnabled?: boolean
      standardsAlignmentEnabled?: boolean
      adaptivePathsEnabled?: boolean
      srsEnabled?: boolean
      diagnosticAssessmentsEnabled?: boolean
      hintScaffoldingEnabled?: boolean
      misconceptionDetectionEnabled?: boolean
      sectionsEnabled?: boolean
      discussionsEnabled?: boolean
      collabDocsEnabled?: boolean
      liveSessionsEnabled?: boolean
      officeHoursEnabled?: boolean
      aiTutorEnabled?: boolean
      modulesAiAssistantEnabled?: boolean
      multilingualMessagingEnabled?: boolean
      filesEnabled?: boolean
      attendanceEnabled?: boolean
      whiteboardEnabled?: boolean
      reportCardsEnabled?: boolean
      visualBoardsEnabled?: boolean
      interactiveQuizzesEnabled?: boolean
      screenShareEnabled?: boolean
      adaptiveContentEnabled?: boolean
      contentToolsEnabled?: boolean
    }) => {
      setSaving(true)
      setMessage(null)
      setError(null)
      try {
        const body = {
          notebookEnabled: patch.notebookEnabled ?? notebookEnabled,
          feedEnabled: patch.feedEnabled ?? feedEnabled,
          calendarEnabled: patch.calendarEnabled ?? calendarEnabled,
          questionBankEnabled: patch.questionBankEnabled ?? questionBankEnabled,
          lockdownModeEnabled: patch.lockdownModeEnabled ?? lockdownModeEnabled,
          standardsAlignmentEnabled: patch.standardsAlignmentEnabled ?? standardsAlignmentEnabled,
          adaptivePathsEnabled: patch.adaptivePathsEnabled ?? adaptivePathsEnabled,
          srsEnabled: patch.srsEnabled ?? srsEnabled,
          diagnosticAssessmentsEnabled:
            patch.diagnosticAssessmentsEnabled ?? diagnosticAssessmentsEnabled,
          hintScaffoldingEnabled: patch.hintScaffoldingEnabled ?? hintScaffoldingEnabled,
          misconceptionDetectionEnabled:
            patch.misconceptionDetectionEnabled ?? misconceptionDetectionEnabled,
          sectionsEnabled: patch.sectionsEnabled ?? sectionsEnabled,
          discussionsEnabled: patch.discussionsEnabled ?? discussionsEnabled,
          collabDocsEnabled: patch.collabDocsEnabled ?? collabDocsEnabled,
          liveSessionsEnabled: patch.liveSessionsEnabled ?? liveSessionsEnabled,
          officeHoursEnabled: patch.officeHoursEnabled ?? officeHoursEnabled,
          aiTutorEnabled: patch.aiTutorEnabled ?? aiTutorEnabled,
          modulesAiAssistantEnabled: patch.modulesAiAssistantEnabled ?? modulesAiAssistantEnabled,
          multilingualMessagingEnabled: patch.multilingualMessagingEnabled ?? multilingualMessagingEnabled,
          filesEnabled: patch.filesEnabled ?? filesEnabled,
          attendanceEnabled: patch.attendanceEnabled ?? attendanceEnabled,
          whiteboardEnabled: patch.whiteboardEnabled ?? whiteboardEnabled,
          reportCardsEnabled: patch.reportCardsEnabled ?? reportCardsEnabled,
          visualBoardsEnabled: patch.visualBoardsEnabled ?? visualBoardsEnabled,
          interactiveQuizzesEnabled: patch.interactiveQuizzesEnabled ?? interactiveQuizzesEnabled,
          screenShareEnabled: patch.screenShareEnabled ?? screenShareEnabled,
          adaptiveContentEnabled: patch.adaptiveContentEnabled ?? adaptiveContentEnabled,
          contentToolsEnabled: patch.contentToolsEnabled ?? contentToolsEnabled,
        }
        const updated = await patchCourseFeatures(courseCode, body)
        onCourseUpdated(updated)
        await refresh()
        invalidateChecklist(courseCode)
        setMessage('Saved.')
        toastSaveOk('Course tools updated')
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Could not save.'
        setError(msg)
        toastMutationError(msg)
      } finally {
        setSaving(false)
      }
    },
    [
      adaptivePathsEnabled,
      srsEnabled,
      diagnosticAssessmentsEnabled,
      hintScaffoldingEnabled,
      misconceptionDetectionEnabled,
      sectionsEnabled,
      discussionsEnabled,
      collabDocsEnabled,
      liveSessionsEnabled,
      officeHoursEnabled,
      aiTutorEnabled,
      modulesAiAssistantEnabled,
      multilingualMessagingEnabled,
      filesEnabled,
      attendanceEnabled,
      whiteboardEnabled,
      reportCardsEnabled,
      visualBoardsEnabled,
      interactiveQuizzesEnabled,
      screenShareEnabled,
      adaptiveContentEnabled,
      contentToolsEnabled,
      calendarEnabled,
      courseCode,
      feedEnabled,
      lockdownModeEnabled,
      notebookEnabled,
      onCourseUpdated,
      questionBankEnabled,
      refresh,
      standardsAlignmentEnabled,
    ],
  )

  const allFeatures = useMemo((): CourseFeatureRow[] => {
    const rows: CourseFeatureRow[] = [
        {
          label: 'Calendar',
          description: 'A calendar of everything that is due in this course.',
          group: 'core',
          enabled: calendarEnabled,
          onToggle: () => void persist({ calendarEnabled: !calendarEnabled }),
        },
        {
          label: 'Files',
          description: 'A place to upload and share worksheets, slides, and other files.',
          group: 'core',
          enabled: filesEnabled,
          onToggle: () => void persist({ filesEnabled: !filesEnabled }),
        },
        {
          label: 'Notebook',
          description: 'Private notes each learner keeps for this course.',
          group: 'core',
          enabled: notebookEnabled,
          onToggle: () => void persist({ notebookEnabled: !notebookEnabled }),
        },
        {
          label: 'Feed',
          description: 'Post updates and messages that everyone in the course can see.',
          group: 'core',
          enabled: feedEnabled,
          onToggle: () => void persist({ feedEnabled: !feedEnabled }),
        },
        {
          label: 'Content Tools',
          description: t('course.features.contentTools.description'),
          group: 'core',
          enabled: contentToolsEnabled,
          onToggle: () => {
            void (async () => {
              if (contentToolsEnabled) {
                const ok = await confirm({
                  title: t('course.features.contentTools.title'),
                  description: t('course.features.contentTools.disableConfirm'),
                  variant: 'danger',
                })
                if (!ok) return
              }
              await persist({ contentToolsEnabled: !contentToolsEnabled })
            })()
          },
        },
        {
          label: 'Report cards',
          description: 'Write report cards with comments and save them as a PDF to share.',
          group: 'core',
          enabled: reportCardsEnabled,
          onToggle: () => void persist({ reportCardsEnabled: !reportCardsEnabled }),
        },
        {
          label: 'Attendance',
          description: 'Keep a simple record of which days each learner attended.',
          group: 'core',
          enabled: attendanceEnabled,
          onToggle: () => void persist({ attendanceEnabled: !attendanceEnabled }),
        },
        {
          label: 'Discussion forums',
          description: 'Conversation threads where learners post and reply to each other.',
          enabled: discussionsEnabled,
          onToggle: () => void persist({ discussionsEnabled: !discussionsEnabled }),
        },
        {
          label: 'Question bank',
          description: 'Save quiz questions to reuse, and give each learner a different mix of questions.',
          enabled: questionBankEnabled,
          onToggle: () => void persist({ questionBankEnabled: !questionBankEnabled }),
        },
        {
          label: 'Quiz hints & worked examples',
          description: 'Learners can ask for a hint or see a worked example while taking a quiz.',
          enabled: hintScaffoldingEnabled,
          onToggle: () => void persist({ hintScaffoldingEnabled: !hintScaffoldingEnabled }),
        },
        {
          label: 'AI Tutor',
          description:
            'A helper chat on every course page that answers questions using this course. Each learner has a monthly limit on how much they can use it.',
          ...serverGate(aiAvailable, aiTutorEnabled),
          enabled: aiTutorEnabled,
          onToggle: () => {
            void persist({ aiTutorEnabled: !aiTutorEnabled })
          },
        },
        {
          label: 'Modules AI assistant',
          description: 'Describe changes to your course outline in a chat, and the assistant suggests them for you.',
          ...serverGate(aiAvailable, modulesAiAssistantEnabled),
          enabled: modulesAiAssistantEnabled,
          onToggle: () => {
            void persist({ modulesAiAssistantEnabled: !modulesAiAssistantEnabled })
          },
        },
        {
          label: 'Adaptive Content',
          description: 'Lessons are reworded for each learner after a quick check of what they already know.',
          enabled: adaptiveContentEnabled,
          onToggle: () => {
            void persist({ adaptiveContentEnabled: !adaptiveContentEnabled })
          },
        },
        {
          label: 'Adaptive learning paths',
          description:
            'Send learners to different modules depending on how well they did. You set the rules on each module.',
          enabled: adaptivePathsEnabled,
          onToggle: () => {
            void persist({ adaptivePathsEnabled: !adaptivePathsEnabled })
          },
        },
        {
          label: 'Placement diagnostic',
          description: 'A short quiz when a learner joins, to find the right starting level.',
          ...serverGate(diagnosticAvailable, diagnosticAssessmentsEnabled),
          enabled: diagnosticAssessmentsEnabled,
          onToggle: () =>
            void persist({ diagnosticAssessmentsEnabled: !diagnosticAssessmentsEnabled }),
        },
        {
          label: 'Spaced repetition (review)',
          description: 'Brings back questions you choose for review a few days later, so learners remember them.',
          ...serverGate(srsAvailable, srsEnabled),
          enabled: srsEnabled,
          onToggle: () => void persist({ srsEnabled: !srsEnabled }),
        },
        {
          label: 'Misconception detection',
          description:
            'When a learner picks a wrong answer you have marked as a common mistake, they get help on that mistake.',
          enabled: misconceptionDetectionEnabled,
          onToggle: () =>
            void persist({ misconceptionDetectionEnabled: !misconceptionDetectionEnabled }),
        },
        {
          label: 'Standards alignment',
          description: 'Link lessons to standards such as Common Core and see which ones you have covered.',
          enabled: standardsAlignmentEnabled,
          onToggle: () => void persist({ standardsAlignmentEnabled: !standardsAlignmentEnabled }),
        },
        {
          label: 'Collaborative documents',
          description: 'Documents and whiteboards that several people can edit at the same time.',
          enabled: collabDocsEnabled,
          onToggle: () => void persist({ collabDocsEnabled: !collabDocsEnabled }),
        },
        {
          label: 'Whiteboard',
          description: 'A drawing space for sketching diagrams and explaining ideas. Boards can be saved.',
          enabled: whiteboardEnabled,
          onToggle: () => void persist({ whiteboardEnabled: !whiteboardEnabled }),
        },
        {
          label: 'Collaboration boards',
          description: 'A shared wall where learners post notes, pictures, and links.',
          enabled: visualBoardsEnabled,
          onToggle: () => void persist({ visualBoardsEnabled: !visualBoardsEnabled }),
        },
        {
          label: 'Live Quizzes',
          description: 'Play quiz games together with a join code and a scoreboard.',
          enabled: interactiveQuizzesEnabled,
          onToggle: () => void persist({ interactiveQuizzesEnabled: !interactiveQuizzesEnabled }),
        },
        {
          label: 'Live sessions',
          description: 'Schedule and join video lessons (Zoom, Jitsi, and others).',
          enabled: liveSessionsEnabled,
          onToggle: () => void persist({ liveSessionsEnabled: !liveSessionsEnabled }),
        },
        {
          label: 'Screen sharing',
          description: 'Show your screen to everyone in the course without a cable.',
          enabled: screenShareEnabled,
          onToggle: () => void persist({ screenShareEnabled: !screenShareEnabled }),
        },
        {
          label: 'Office hours',
          description: 'Set times you are available and let learners book a one-to-one slot.',
          enabled: officeHoursEnabled,
          onToggle: () => void persist({ officeHoursEnabled: !officeHoursEnabled }),
        },
        {
          label: 'Multilingual Messaging',
          description: 'Adds a Translate button to posts and messages.',
          enabled: multilingualMessagingEnabled,
          onToggle: () =>
            void persist({ multilingualMessagingEnabled: !multilingualMessagingEnabled }),
        },
        {
          label: 'Quiz lockdown / kiosk',
          description:
            'Show quiz questions one at a time, and note when a learner leaves the quiz window.',
          enabled: lockdownModeEnabled,
          onToggle: () => void persist({ lockdownModeEnabled: !lockdownModeEnabled }),
        },
        {
          label: 'Course sections',
          description: 'Split one course into separate groups, each with its own list of learners and due dates.',
          enabled: sectionsEnabled,
          onToggle: () => void persist({ sectionsEnabled: !sectionsEnabled }),
        },
        ...(canvasLinked
          ? ([
              {
                label: 'Canvas grade sync',
                description:
                  'Send grades saved here back to the linked Canvas course. Needs the Canvas access key from Import settings in this browser.',
                enabled: canvasGradeSyncEnabled,
                onToggle: () => {
                  void persistCanvasGradeSync(!canvasGradeSyncEnabled)
                },
              },
            ] satisfies CourseFeatureRow[])
          : []),
      ]
    return rows
  }, [
      adaptiveContentEnabled,
      contentToolsEnabled,
      adaptivePathsEnabled,
      aiTutorEnabled,
      modulesAiAssistantEnabled,
      attendanceEnabled,
      calendarEnabled,
      canvasGradeSyncEnabled,
      canvasLinked,
      collabDocsEnabled,
      sectionsEnabled,
      discussionsEnabled,
      feedEnabled,
      filesEnabled,
      liveSessionsEnabled,
      misconceptionDetectionEnabled,
      multilingualMessagingEnabled,
      notebookEnabled,
      officeHoursEnabled,
      diagnosticAssessmentsEnabled,
      questionBankEnabled,
      hintScaffoldingEnabled,
      lockdownModeEnabled,
      srsEnabled,
      standardsAlignmentEnabled,
      whiteboardEnabled,
      reportCardsEnabled,
      visualBoardsEnabled,
      interactiveQuizzesEnabled,
      screenShareEnabled,
      aiAvailable,
      diagnosticAvailable,
      srsAvailable,
      persist,
      persistCanvasGradeSync,
      confirm,
      t,
  ])

  const visibleFeatures = useMemo(() => {
    if (!query.trim()) return allFeatures
    const q = query.toLowerCase()
    return allFeatures.filter(
      (f) => f.label.toLowerCase().includes(q) || f.description.toLowerCase().includes(q),
    )
  }, [allFeatures, query])

  const { core: coreFeatures, more: moreFeatures } = splitFeatureRows(allFeatures)
  const moreEnabledCount = moreFeatures.filter((f) => f.enabled).length

  function renderRow(f: CourseFeatureRow) {
    return (
      <FeatureToggleRow
        key={f.label}
        label={f.label}
        description={f.description}
        enabled={f.enabled}
        disabled={saving || Boolean(f.disabled)}
        disabledReason={f.disabledReason}
        onToggle={f.onToggle}
      />
    )
  }

  return (
    <section
      className="rounded-2xl border border-border-default bg-surface-raised p-5 shadow-sm shadow-slate-900/5 dark:border-border-subtle dark:bg-surface-base"
      data-focus-anchor="course.features.grid"
    >
      <h2 className="text-sm font-semibold text-fg-default">Course tools</h2>
      <p className="mt-1 text-sm text-fg-muted">
        {variant === 'create'
          ? 'The usual tools are ready to go. Turn any of them off, or open More tools for extras. You can change these any time in Course settings.'
          : 'Turn tools on or off for everyone in this course. Tools that are off disappear from the course menu until you turn them on again.'}
      </p>

      <div className="mt-3">
        <Input
          type="search"
          aria-label="Search tools"
          placeholder="Search tools…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {query.trim() ? (
        <div className="mt-1 divide-y divide-border-subtle">
          {visibleFeatures.length === 0 ? (
            <p className="py-6 text-center text-sm text-fg-subtle">
              No tools match &ldquo;{query}&rdquo;
            </p>
          ) : (
            visibleFeatures.map(renderRow)
          )}
        </div>
      ) : (
        <>
          <div className="mt-1 divide-y divide-border-subtle">{coreFeatures.map(renderRow)}</div>
          <Disclosure
            className="mt-3"
            open={moreOpen}
            onOpenChange={setMoreOpen}
            title={
              <span>
                More tools
                <span className="ms-2 text-xs font-normal text-fg-muted">
                  {moreEnabledCount > 0
                    ? `${moreFeatures.length} more · ${moreEnabledCount} on`
                    : `${moreFeatures.length} more`}
                </span>
              </span>
            }
          >
            <div className="divide-y divide-border-subtle">{moreFeatures.map(renderRow)}</div>
          </Disclosure>
        </>
      )}

      {variant === 'create' ? null : (
        <>
      <div className="mt-6 rounded-xl border border-border-default bg-slate-50/80 p-4 dark:border-border-subtle/50">
        <h3 className="text-sm font-semibold text-fg-default">
          Adaptive Content settings
        </h3>
        <p id="adaptive-content-settings-help" className="mt-1 text-xs text-fg-muted">
          Course-wide defaults for which adaptation axes are allowed, cost budget, and holdout
          percent. Unit authoring, preview, and approval live under Settings → Adaptive Content.
        </p>
        {!adaptiveContentEnabled ? (
          <p className="mt-3 text-sm text-fg-muted">
            Turn on <span className="font-medium">Adaptive Content</span> to configure.
          </p>
        ) : aceLoading || !aceSettings ? (
          <p className="mt-3 text-sm text-fg-muted">Loading settings…</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-medium text-fg-muted">
              Default strategy
              <select
                className="rounded-lg border border-border-default bg-surface-raised px-2 py-1.5 text-sm dark:border-border-default dark:bg-surface-base dark:text-fg-default"
                value={aceSettings.defaultStrategy}
                onChange={(e) =>
                  setAceSettings({ ...aceSettings, defaultStrategy: e.target.value })
                }
                aria-describedby="adaptive-content-settings-help"
              >
                <option value="gentle">gentle</option>
                <option value="balanced">balanced</option>
                <option value="aggressive">aggressive</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-fg-muted">
              Holdout percent (0–50)
              <input
                type="number"
                min={0}
                max={50}
                className="rounded-lg border border-border-default bg-surface-raised px-2 py-1.5 text-sm dark:border-border-default dark:bg-surface-base dark:text-fg-default"
                value={aceSettings.holdoutPercent}
                onChange={(e) =>
                  setAceSettings({
                    ...aceSettings,
                    holdoutPercent: Number(e.target.value),
                  })
                }
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-fg-muted">
              Monthly token budget (0 = unlimited)
              <input
                type="number"
                min={0}
                className="rounded-lg border border-border-default bg-surface-raised px-2 py-1.5 text-sm dark:border-border-default dark:bg-surface-base dark:text-fg-default"
                value={aceSettings.monthlyTokenBudget}
                onChange={(e) =>
                  setAceSettings({
                    ...aceSettings,
                    monthlyTokenBudget: Number(e.target.value),
                  })
                }
              />
            </label>
            <div className="flex flex-col gap-2 justify-end">
              <label className="flex items-center gap-2 text-sm text-fg-muted">
                <input
                  type="checkbox"
                  checked={aceSettings.requireInstructorApproval}
                  onChange={(e) =>
                    setAceSettings({
                      ...aceSettings,
                      requireInstructorApproval: e.target.checked,
                    })
                  }
                />
                Require instructor approval
              </label>
              <label className="flex items-center gap-2 text-sm text-fg-muted">
                <input
                  type="checkbox"
                  checked={aceSettings.studentOptoutAllowed}
                  onChange={(e) =>
                    setAceSettings({
                      ...aceSettings,
                      studentOptoutAllowed: e.target.checked,
                    })
                  }
                />
                Allow student opt-out
              </label>
            </div>
            <div className="sm:col-span-2">
              <button
                type="button"
                disabled={aceSaving || saving}
                onClick={() => void saveAceSettings()}
                className="rounded-lg bg-accent-solid px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {aceSaving ? 'Saving…' : 'Save Adaptive Content settings'}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 rounded-xl border border-border-default bg-slate-50/80 p-4 dark:border-border-subtle/50">
        <h3 className="text-sm font-semibold text-fg-default">
          {t('course.features.contentTools.title')} settings
        </h3>
        <p id="content-tools-settings-help" className="mt-1 text-xs text-fg-muted">
          {t('course.features.contentTools.allowlistHelp')}
        </p>
        {!contentToolsEnabled ? (
          <p className="mt-3 text-sm text-fg-muted">
            Turn on <span className="font-medium">{t('course.features.contentTools.title')}</span> to
            configure.
          </p>
        ) : ctLoading || !ctSettings ? (
          <p className="mt-3 text-sm text-fg-muted">Loading settings…</p>
        ) : (
          <div className="mt-3 grid gap-3">
            <fieldset>
              <legend className="text-xs font-medium text-fg-muted">
                {t('course.features.contentTools.allowlistLabel')}
              </legend>
              {visibleCtCatalog.length === 0 ? (
                <p className="mt-2 text-sm text-fg-muted">
                  No tools in the catalog yet.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {visibleCtCatalog.map((tool) => {
                    const checked = ctSettings.allowedToolIds.includes(tool.id)
                    return (
                      <li key={tool.id}>
                        <label className="flex items-center gap-2 text-sm text-fg-muted">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...ctSettings.allowedToolIds, tool.id]
                                : ctSettings.allowedToolIds.filter((id) => id !== tool.id)
                              setCtSettings({ ...ctSettings, allowedToolIds: next })
                            }}
                          />
                          <span className="text-fg-default">
                            {t(`contentTools.tools.${tool.id}.name`, {
                              ns: 'contentTools',
                              defaultValue: tool.name || tool.id,
                            })}
                          </span>
                          {tool.category ? (
                            <span className="text-xs capitalize text-fg-subtle">
                              ({tool.category.replace(/_/g, ' ')})
                            </span>
                          ) : null}
                        </label>
                      </li>
                    )
                  })}
                </ul>
              )}
            </fieldset>
            <label className="flex items-center gap-2 text-sm text-fg-muted">
              <input
                type="checkbox"
                checked={ctSettings.studentResetAllowed}
                onChange={(e) =>
                  setCtSettings({
                    ...ctSettings,
                    studentResetAllowed: e.target.checked,
                  })
                }
              />
              {t('course.features.contentTools.studentResetAllowed')}
            </label>
            <label className="flex max-w-xs flex-col gap-1 text-xs font-medium text-fg-muted">
              {t('course.features.contentTools.maxInstancesPerItem')}
              <input
                type="number"
                min={1}
                max={200}
                className="rounded-lg border border-border-default bg-surface-raised px-2 py-1.5 text-sm dark:border-border-default dark:bg-surface-base dark:text-fg-default"
                value={ctSettings.maxInstancesPerItem}
                onChange={(e) =>
                  setCtSettings({
                    ...ctSettings,
                    maxInstancesPerItem: Number(e.target.value),
                  })
                }
                aria-describedby="content-tools-settings-help"
              />
            </label>
            <label className="flex max-w-xs flex-col gap-1 text-xs font-medium text-fg-muted">
              {t('course.features.contentTools.linkIngestionMode')}
              <select
                className="rounded-lg border border-border-default bg-surface-raised px-2 py-1.5 text-sm dark:border-border-default dark:bg-surface-base dark:text-fg-default"
                value={ctSettings.linkIngestionMode}
                onChange={(e) =>
                  setCtSettings({
                    ...ctSettings,
                    linkIngestionMode: e.target.value as ContentToolsSettings['linkIngestionMode'],
                  })
                }
                data-testid="ct-link-ingestion-mode"
              >
                <option value="public">{t('course.features.contentTools.linkIngestionPublic')}</option>
                <option value="allowlist">
                  {t('course.features.contentTools.linkIngestionAllowlist')}
                </option>
                <option value="off">{t('course.features.contentTools.linkIngestionOff')}</option>
              </select>
            </label>
            {ctSettings.linkIngestionMode === 'allowlist' ? (
              <label className="flex max-w-lg flex-col gap-1 text-xs font-medium text-fg-muted">
                {t('course.features.contentTools.linkHostAllowlist')}
                <input
                  type="text"
                  className="rounded-lg border border-border-default bg-surface-raised px-2 py-1.5 text-sm dark:border-border-default dark:bg-surface-base dark:text-fg-default"
                  value={ctSettings.linkHostAllowlist.join(', ')}
                  onChange={(e) =>
                    setCtSettings({
                      ...ctSettings,
                      linkHostAllowlist: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="example.com, docs.example.org"
                />
              </label>
            ) : null}
            <label className="flex max-w-xs flex-col gap-1 text-xs font-medium text-fg-muted">
              {t('course.features.contentTools.dailyAiCallsPerUser')}
              <input
                type="number"
                min={1}
                max={10000}
                className="rounded-lg border border-border-default bg-surface-raised px-2 py-1.5 text-sm dark:border-border-default dark:bg-surface-base dark:text-fg-default"
                value={ctSettings.dailyAiCallsPerUser}
                onChange={(e) =>
                  setCtSettings({
                    ...ctSettings,
                    dailyAiCallsPerUser: Number(e.target.value),
                  })
                }
              />
            </label>
            <label className="flex max-w-xs flex-col gap-1 text-xs font-medium text-fg-muted">
              {t('course.features.contentTools.monthlyAiTokenBudget')}
              <input
                type="number"
                min={0}
                className="rounded-lg border border-border-default bg-surface-raised px-2 py-1.5 text-sm dark:border-border-default dark:bg-surface-base dark:text-fg-default"
                value={ctSettings.monthlyAiTokenBudget}
                onChange={(e) =>
                  setCtSettings({
                    ...ctSettings,
                    monthlyAiTokenBudget: Number(e.target.value),
                  })
                }
              />
            </label>
            <div>
              <button
                type="button"
                disabled={ctSaving || saving}
                onClick={() => void saveCtSettings()}
                className="rounded-lg bg-accent-solid px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {ctSaving
                  ? t('course.features.contentTools.saving')
                  : t('course.features.contentTools.save')}
              </button>
            </div>
          </div>
        )}
      </div>

        </>
      )}

      {message && (
        <p className="mt-4 text-sm text-emerald-700 dark:text-emerald-400" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="mt-4 text-sm text-rose-700 dark:text-rose-400" role="status">
          {error}
        </p>
      )}
      {ConfirmDialogHost}
    </section>
  )
}
