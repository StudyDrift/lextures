import { ItemPublishBar } from '../../components/lms/item-publish-bar'
import { useCallback, useEffect, useId, useMemo, useRef, useState, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDateTime } from '../../lib/format'
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom'
import { Check, CheckCircle, ChevronDown, Download, Eye, FileText, Library, Loader2, BarChart3, Pencil, Plus, Sparkles, Trash2, WifiOff, X } from 'lucide-react'
import { useCoursePageTitle } from '../../context/course-document-title-context'
import { useOnlineStatus } from '../../hooks/use-online-status'
import { useOfflineContent } from '../../hooks/use-offline-content'
import { ContentPageReader } from '../../components/content-page/content-page-reader'
import { BuildContentPageWithAiModal } from '../../components/content-page/build-content-page-with-ai-modal'
import { ReadAloudControls } from '../../components/a11y/read-aloud-controls'
import {
  SyllabusBlockEditor,
  type ContentToolsFlushHandle,
} from '../../components/syllabus/syllabus-block-editor'
import { markdownToSectionsForEditor, sectionsToMarkdown } from '../../components/syllabus/syllabus-section-markdown'
import { usePermissions } from '../../context/use-permissions'
import { useCourseViewAs } from '../../lib/course-view-as'
import {
  fetchCourseQuestion,
  fetchCourseQuestions,
  defaultQuizAdvancedSettings,
  fetchCourse,
  fetchOrgType,
  courseGradebookViewPermission,
  fetchCourseEnrollmentsList,
  fetchCourseGradingSettings,
  fetchCourseStructure,
  fetchCourseOutcomes,
  fetchModuleQuiz,
  fetchQuizAttemptsList,
  type QuizAttemptsListPayload,
  fetchQuizFocusLossEvents,
  fetchReaderMarkups,
  buildQuizIntroWithAi,
  generateModuleQuizQuestions,
  importModuleQuizQuestionsFromMarkdown,
  courseModuleQuizAttemptHref,
  patchCourseStructureItemAssignmentGroup,
  patchModuleQuiz,
  quizAdvancedSettingsFromPayload,
  suggestQuizOutcomeLinks,
  type ContentPageMarkup,
  type CourseOutcome,
  type CoursePublic,
  type CourseStructureItem,
  type BankQuestionRow,
  type DraftContentPageSection,
  type LockdownMode,
  type OrgType,
  type QuizAdvancedSettings,
  type QuizOutcomeLinkSuggestion,
  type QuizQuestion,
  type SyllabusSection,
} from '../../lib/courses-api'
import { OutcomeLinksEditor } from '../../components/outcomes/outcome-links-editor'
import { SuggestQuizOutcomeLinksModal } from '../../components/outcomes/suggest-quiz-outcome-links-modal'
import { type ResolvedMarkdownTheme, resolveMarkdownTheme } from '../../lib/markdown-theme'
import { permCourseItemCreate, permCourseItemsCreate } from '../../lib/rbac-api'
import { CourseItemPromptEditor } from '../../components/course-item-prompt-editor'
import { expandQuizPromptWithRefs } from '../../lib/course-item-ref-tokens'
import { AdvancedNameDisclosure, AdvancedNameTip } from '../../components/quiz/advanced-name'
import { QuizPageSettingsPanel } from '../../components/quiz/quiz-page-settings-panel'
import { QuizStudentPreviewModal } from '../../components/quiz/quiz-student-preview-modal'
import { gradeSubmissionsLabel } from '../../lib/grade-submissions-label'
import { AuthoringSaveFootprint } from '../../components/authoring-save-footprint'
import { Switch } from '../../components/ui'
import { FeatureHelpTrigger } from '../../components/feature-help/feature-help-trigger'
import {
  assignmentGroupDisplayName,
  bankDetailToQuizQuestion,
  datetimeLocalValueToIso,
  defaultTypeConfigFor,
  formatGradePolicyShort,
  summarizeLearnerQuizStanding,
  formatItemPointsWorth,
  formatLockdownModeLabel,
  formatQuizDateTime,
  isoToDatetimeLocalValue,
  makeQuestion,
  newLocalId,
  setQuestionAllowAnyAnswer,
  QUESTION_TYPE_OPTIONS,
  quizDateTimeIsSet,
  structureKindLabel,
  type QuestionType,
} from './course-module-quiz-utils'
import { getAccountType } from '../../lib/auth'
import { isHomeschoolOrK12Audience } from '../../lib/family-audience'
import {
  forgetLastVisitedModuleItem,
  recordLastVisitedModuleItem,
} from '../../lib/last-visited-module-item'
import { quizAuthoringCopy } from '../../components/quiz/quiz-authoring-copy'
import { LmsPage } from './lms-page'
import { QuizAnalyticsModal } from '../../components/quiz/quiz-analytics-modal'
import { AssignmentAnnotationWorkbench } from '../../components/annotation/assignment-annotation-workbench'
import { GraderAgentWorkflowModal } from '../../components/annotation/grader-agent/grader-agent-workflow-modal'
import { computeQuizQuestionSlots } from '../../components/annotation/grader-agent/quiz-question-slots'

import { ProctoringPreExamChecklist } from '../../components/quiz/proctoring-pre-exam-checklist'
import { fetchQuizProctoringConfig, type ProctoringConfig } from '../../lib/courses-api'
import { usePlatformFeatures } from '../../context/platform-features-context'

function QuestionTypeDropdown({
  value,
  onChange,
}: {
  value: QuestionType
  onChange: (next: QuestionType) => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const selectedLabel = QUESTION_TYPE_OPTIONS.find((o) => o.value === value)?.label ?? 'Multiple choice'

  useEffect(() => {
    if (!open) return
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <label className="mb-1 block text-xs font-medium text-fg-muted">Question type</label>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex w-full items-center justify-between gap-2 rounded-lg border border-border-default bg-surface-raised px-2 py-1.5 text-sm font-medium text-fg-default transition-[background-color,color,border-color] hover:border-border-strong hover:bg-surface-base"
      >
        <span>{selectedLabel}</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Question type options"
          className="absolute z-50 mt-1 w-full overflow-hidden rounded-xl border border-border-default bg-surface-raised py-1 shadow-lg shadow-slate-900/10"
        >
          {QUESTION_TYPE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="menuitemradio"
              aria-checked={opt.value === value}
              onClick={() => {
                onChange(opt.value)
                setOpen(false)
              }}
              className="flex w-full items-center justify-between px-2.5 py-2 text-start text-sm text-fg-default transition-[background-color,color,border-color] hover:bg-surface-base"
            >
              <span>{opt.label}</span>
              {opt.value === value ? <Check className="h-4 w-4 text-accent-fg" aria-hidden /> : null}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function QuizEditorMoreMenu({
  disabled,
  onPreview,
  onEditIntro,
  onGenerate,
  onAnalytics,
  showGradingAgent = false,
  onGradingAgent,
  reviewCount = 0,
  plainLanguage = false,
  generateLabel = 'Generate questions',
  generateDetail = null,
}: {
  disabled: boolean
  onPreview: () => void
  onEditIntro: () => void
  onGenerate: () => void
  onAnalytics: () => void
  showGradingAgent?: boolean
  onGradingAgent?: () => void
  reviewCount?: number
  plainLanguage?: boolean
  generateLabel?: string
  generateDetail?: string | null
}) {
  const { t } = useTranslation('common')
  const graderLabel = plainLanguage ? t('gradingAgent.button.plain') : t('gradingAgent.button')
  const graderDetail = plainLanguage ? t('gradingAgent.button.plainDetail') : null
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface-raised px-2 py-1.5 text-sm font-semibold text-fg-default shadow-sm transition-[background-color,color,border-color] hover:bg-surface-base disabled:cursor-not-allowed disabled:opacity-60"
      >
        More
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="More quiz actions"
          className="absolute end-0 z-50 mt-1 min-w-[12rem] overflow-hidden rounded-xl border border-border-default bg-surface-raised py-1 shadow-lg shadow-slate-900/10 dark:border-border-default dark:bg-surface-raised"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onEditIntro()
              setOpen(false)
            }}
            className="flex w-full items-center gap-2 px-2.5 py-2 text-start text-sm font-medium text-fg-default transition-[background-color,color,border-color] hover:bg-surface-base dark:text-fg-default dark:hover:bg-surface-overlay"
          >
            <Pencil className="h-4 w-4 shrink-0 text-fg-muted" aria-hidden />
            Edit
          </button>
          {showGradingAgent && onGradingAgent ? (
            <AdvancedNameTip detail={graderDetail}>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onGradingAgent()
                  setOpen(false)
                }}
                className="flex w-full items-center gap-2 px-2.5 py-2 text-start text-sm font-medium text-fg-default transition-[background-color,color,border-color] hover:bg-surface-base dark:text-fg-default dark:hover:bg-surface-overlay"
              >
                <Sparkles className="h-4 w-4 shrink-0 text-fg-muted" aria-hidden />
                <span className="flex flex-1 items-center justify-between gap-2">
                  <span>{graderLabel}</span>
                  {reviewCount > 0 ? (
                    <span
                      className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-semibold text-white"
                      aria-live="polite"
                    >
                      {t('gradingAgent.review.inbox.countShort', { count: reviewCount })}
                    </span>
                  ) : null}
                </span>
              </button>
            </AdvancedNameTip>
          ) : null}
          <AdvancedNameTip detail={generateDetail}>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onGenerate()
                setOpen(false)
              }}
              className="flex w-full items-center gap-2 px-2.5 py-2 text-start text-sm font-medium text-fg-default transition-[background-color,color,border-color] hover:bg-surface-base dark:text-fg-default dark:hover:bg-surface-overlay"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-fg-muted" aria-hidden />
              {generateLabel}
            </button>
          </AdvancedNameTip>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onAnalytics()
              setOpen(false)
            }}
            className="flex w-full items-center gap-2 px-2.5 py-2 text-start text-sm font-medium text-fg-default transition-[background-color,color,border-color] hover:bg-surface-base dark:text-fg-default dark:hover:bg-surface-overlay"
          >
            <BarChart3 className="h-4 w-4 shrink-0 text-fg-muted" aria-hidden />
            Analytics
          </button>
          <div
            role="separator"
            aria-orientation="horizontal"
            className="my-1 border-t border-border-default"
          />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onPreview()
              setOpen(false)
            }}
            className="flex w-full items-center gap-2 px-2.5 py-2 text-start text-sm font-medium text-fg-default transition-[background-color,color,border-color] hover:bg-surface-base dark:text-fg-default dark:hover:bg-surface-overlay"
          >
            <Eye className="h-4 w-4 shrink-0 text-fg-muted" aria-hidden />
            Preview
          </button>
        </div>
      )}
    </div>
  )
}

function ImportQuestionsMenu({
  disabled,
  buttonRef,
  onMarkdown,
  onQuestionBank,
}: {
  disabled?: boolean
  buttonRef?: RefObject<HTMLButtonElement | null>
  onMarkdown: () => void
  onQuestionBank: () => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface-raised px-4 py-2.5 text-sm font-semibold text-fg-default shadow-sm transition-[background-color,color,border-color] hover:bg-surface-base disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Plus className="h-4 w-4" aria-hidden />
        Import Questions
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Import questions"
          className="absolute start-0 z-50 mt-1 min-w-[12rem] overflow-hidden rounded-xl border border-border-default bg-surface-raised py-1 shadow-lg shadow-slate-900/10 dark:border-border-default dark:bg-surface-raised"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onMarkdown()
              setOpen(false)
            }}
            className="flex w-full items-center gap-2 px-2.5 py-2 text-start text-sm font-medium text-fg-default transition-[background-color,color,border-color] hover:bg-surface-base dark:text-fg-default dark:hover:bg-surface-overlay"
          >
            <FileText className="h-4 w-4 shrink-0 text-fg-muted" aria-hidden />
            Markdown
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onQuestionBank()
              setOpen(false)
            }}
            className="flex w-full items-center gap-2 px-2.5 py-2 text-start text-sm font-medium text-fg-default transition-[background-color,color,border-color] hover:bg-surface-base dark:text-fg-default dark:hover:bg-surface-overlay"
          >
            <Library className="h-4 w-4 shrink-0 text-fg-muted" aria-hidden />
            Question Bank
          </button>
        </div>
      )}
    </div>
  )
}

export default function CourseModuleQuizPage() {
  const { courseCode, itemId } = useParams<{ courseCode: string; itemId: string }>()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { allows, loading: permLoading } = usePermissions()
  const outlet = useOutletContext<{ course?: CoursePublic | null } | null>()
  const outletCourse = outlet?.course ?? null
  const courseTimezone = outletCourse?.courseTimezone ?? null
  const [orgType, setOrgType] = useState<OrgType | null>(null)
  useEffect(() => {
    const orgId = outletCourse?.orgId?.trim()
    const hasGradeLevels = (outletCourse?.gradeLevels ?? []).some((level) => level.trim() !== '')
    if (!orgId || hasGradeLevels) {
      setOrgType(null)
      return
    }
    let cancelled = false
    void fetchOrgType(orgId)
      .then((next) => {
        if (!cancelled) setOrgType(next)
      })
      .catch(() => {
        if (!cancelled) setOrgType('higher-ed')
      })
    return () => {
      cancelled = true
    }
  }, [outletCourse?.orgId, outletCourse?.gradeLevels])
  const familyAudience = isHomeschoolOrK12Audience({
    accountType: getAccountType(),
    orgKnown: outletCourse != null,
    orgId: outletCourse?.orgId,
    gradeLevels: outletCourse?.gradeLevels,
    orgType,
  })
  const authoringCopy = quizAuthoringCopy(familyAudience)
  // Same “View as Test Student” switch as the course home and assignment pages.
  const previewAsLearner = useCourseViewAs(courseCode) === 'student'
  const staffCanEdit = Boolean(courseCode && itemId && !permLoading && allows(permCourseItemCreate(courseCode)))
  const canEdit = staffCanEdit && !previewAsLearner
  const staffCanEditQuizItems = Boolean(
    courseCode && itemId && !permLoading && allows(permCourseItemsCreate(courseCode)),
  )
  const canEditQuizItems = staffCanEditQuizItems && !previewAsLearner
  const staffCanGradeQuiz = Boolean(
    courseCode && itemId && !permLoading && allows(courseGradebookViewPermission(courseCode)),
  )
  const canGradeQuiz = staffCanGradeQuiz && !previewAsLearner
  const [title, setTitle] = useState('')
  const [markdown, setMarkdown] = useState('')
  const [dueAt, setDueAt] = useState<string | null>(null)
  const [availableFromAt, setAvailableFromAt] = useState<string | null>(null)
  const [availableUntilAt, setAvailableUntilAt] = useState<string | null>(null)
  const [unlimitedAttempts, setUnlimitedAttempts] = useState(false)
  const [oneQuestionAtATime, setOneQuestionAtATime] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [lastLocalAuthoringSave, setLastLocalAuthoringSave] = useState<string | null>(null)
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [markups, setMarkups] = useState<ContentPageMarkup[]>([])
  const [editingContent, setEditingContent] = useState(false)
  const [draft, setDraft] = useState<SyllabusSection[]>([])
  const [buildAiOpen, setBuildAiOpen] = useState(false)
  const [draftTitle, setDraftTitle] = useState('')
  const quizTitleFieldId = useId()
  const [draftDueLocal, setDraftDueLocal] = useState('')
  const [draftAvailableFromLocal, setDraftAvailableFromLocal] = useState('')
  const [draftAvailableUntilLocal, setDraftAvailableUntilLocal] = useState('')
  const [draftUnlimitedAttempts, setDraftUnlimitedAttempts] = useState(false)
  const [draftOneQuestionAtATime, setDraftOneQuestionAtATime] = useState(false)
  const [courseLockdownEnabled, setCourseLockdownEnabled] = useState(false)
  const [scheduleMode, setScheduleMode] = useState<string>('fixed')
  const [relativeScheduleAnchorAt, setRelativeScheduleAnchorAt] = useState<string | null>(null)
  const [lockdownMode, setLockdownMode] = useState<LockdownMode>('standard')
  const [draftLockdownMode, setDraftLockdownMode] = useState<LockdownMode>('standard')
  const [focusLossThreshold, setFocusLossThreshold] = useState<number | null>(null)
  const [draftFocusLossThreshold, setDraftFocusLossThreshold] = useState<number | null>(null)
  const [focusInspectAttemptId, setFocusInspectAttemptId] = useState('')
  const [focusInspectLoading, setFocusInspectLoading] = useState(false)
  const [focusInspectError, setFocusInspectError] = useState<string | null>(null)
  const [focusInspectData, setFocusInspectData] = useState<{
    events: { id: string; eventType: string; createdAt: string; durationMs?: number | null }[]
    total: number
  } | null>(null)
  const [pointsWorth, setPointsWorth] = useState<number | null>(null)
  const [draftPointsWorth, setDraftPointsWorth] = useState<number | null>(null)
  const [gradingGroups, setGradingGroups] = useState<{ id: string; name: string }[]>([])
  const [assignmentGroupId, setAssignmentGroupId] = useState<string | null>(null)
  const [neverDrop, setNeverDrop] = useState(false)
  const [replaceWithFinal, setReplaceWithFinal] = useState(false)
  const [draftNeverDrop, setDraftNeverDrop] = useState(false)
  const [draftReplaceWithFinal, setDraftReplaceWithFinal] = useState(false)
  const [assignmentGroupPatching, setAssignmentGroupPatching] = useState(false)
  const [assignmentGroupPatchError, setAssignmentGroupPatchError] = useState<string | null>(null)
  const [quizAdvanced, setQuizAdvanced] = useState<QuizAdvancedSettings>(() => defaultQuizAdvancedSettings())
  const [draftQuizAdvanced, setDraftQuizAdvanced] = useState<QuizAdvancedSettings>(() => defaultQuizAdvancedSettings())
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [questionsOpen, setQuestionsOpen] = useState(false)
  useEffect(() => {
    if (!previewAsLearner) return
    setEditingContent(false)
    setQuestionsOpen(false)
    setBuildAiOpen(false)
  }, [previewAsLearner])
  const [questionsDraft, setQuestionsDraft] = useState<QuizQuestion[]>([])
  const [questionsSaving, setQuestionsSaving] = useState(false)
  const [questionsError, setQuestionsError] = useState<string | null>(null)
  const [qeOutcomes, setQeOutcomes] = useState<CourseOutcome[]>([])
  const [qeOutcomesLoading, setQeOutcomesLoading] = useState(false)
  const [qeOutcomesError, setQeOutcomesError] = useState<string | null>(null)
  const [qeSuggestOutcomesBusy, setQeSuggestOutcomesBusy] = useState(false)
  const [qeSuggestOutcomesError, setQeSuggestOutcomesError] = useState<string | null>(null)
  const [qeSuggestOutcomesOpen, setQeSuggestOutcomesOpen] = useState(false)
  const [qeSuggestOutcomesDrafts, setQeSuggestOutcomesDrafts] = useState<QuizOutcomeLinkSuggestion[]>(
    [],
  )
  const [importQuestionsOpen, setImportQuestionsOpen] = useState(false)
  const [importQuestionsLoading, setImportQuestionsLoading] = useState(false)
  const [importQuestionsError, setImportQuestionsError] = useState<string | null>(null)
  const [importQuestionsQuery, setImportQuestionsQuery] = useState('')
  const [importQuestionsType, setImportQuestionsType] = useState('all')
  const [importRows, setImportRows] = useState<BankQuestionRow[]>([])
  const [selectedImportQuestionId, setSelectedImportQuestionId] = useState<string | null>(null)
  const [importingQuestionId, setImportingQuestionId] = useState<string | null>(null)
  const [importPopoverPos, setImportPopoverPos] = useState<{ top: number; left: number; width: number } | null>(
    null,
  )
  const [importMarkdownOpen, setImportMarkdownOpen] = useState(false)
  const [importMarkdownText, setImportMarkdownText] = useState('')
  const [importMarkdownBusy, setImportMarkdownBusy] = useState(false)
  const [importMarkdownError, setImportMarkdownError] = useState<string | null>(null)
  const [structureItems, setStructureItems] = useState<CourseStructureItem[]>([])
  const [qeAdaptiveOn, setQeAdaptiveOn] = useState(false)
  const [qeAdaptivePrompt, setQeAdaptivePrompt] = useState('')
  const [qeAdaptiveSources, setQeAdaptiveSources] = useState<string[]>([])
  const [qeAdaptiveQuestionCount, setQeAdaptiveQuestionCount] = useState(5)
  const [isAdaptive, setIsAdaptive] = useState(false)
  const [adaptiveSystemPrompt, setAdaptiveSystemPrompt] = useState('')
  const [adaptiveSourceItemIds, setAdaptiveSourceItemIds] = useState<string[]>([])
  const [adaptiveQuestionCount, setAdaptiveQuestionCount] = useState(5)
  const [adaptiveDeliveryMode, setAdaptiveDeliveryMode] = useState<'ai' | 'cat'>('ai')
  const [qeAdaptiveDeliveryMode, setQeAdaptiveDeliveryMode] = useState<'ai' | 'cat'>('ai')
  const [courseQuestionBankEnabled, setCourseQuestionBankEnabled] = useState(false)
  const [generateModalOpen, setGenerateModalOpen] = useState(false)
  const [generatePrompt, setGeneratePrompt] = useState('')
  const [generateCount, setGenerateCount] = useState(5)
  const [generateBusy, setGenerateBusy] = useState(false)
  const [generateError, setGenerateError] = useState<string | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [analyticsOpen, setAnalyticsOpen] = useState(false)
  const [gradingOpen, setGradingOpen] = useState(false)
  const [gradingAgentOpen, setGradingAgentOpen] = useState(false)
  const [ungradedAttemptCount, setUngradedAttemptCount] = useState<number | null>(null)
  const [enrolledStudentCount, setEnrolledStudentCount] = useState<number | null>(null)
  const [studentQuizBanner, setStudentQuizBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)
  const [learnerAttemptList, setLearnerAttemptList] = useState<QuizAttemptsListPayload | null>(null)
  const [proctoringConfig, setProctoringConfig] = useState<ProctoringConfig | null | undefined>(undefined)
  const [proctoringChecklistOpen, setProctoringChecklistOpen] = useState(false)
  const { ffProctoringIntegration, aiConfigured, graderAgentEnabled } = usePlatformFeatures()
  const [mdTheme, setMdTheme] = useState<ResolvedMarkdownTheme>(() =>
    resolveMarkdownTheme('classic', null),
  )

  const isOnline = useOnlineStatus()
  const { status: offlineStatus, saveForOffline } = useOfflineContent(itemId)

  const quizMarkupTarget = useMemo(() => ({ variant: 'quiz' as const, itemId: itemId! }), [itemId])

  const quizQuestionSlots = useMemo(
    () =>
      computeQuizQuestionSlots({
        questions,
        randomQuestionPoolCount: quizAdvanced.randomQuestionPoolCount,
        shuffleQuestions: quizAdvanced.shuffleQuestions,
        usesServerQuestionSampling: false,
      }),
    [questions, quizAdvanced.randomQuestionPoolCount, quizAdvanced.shuffleQuestions],
  )

  const loadMarkups = useCallback(async () => {
    if (!courseCode || !itemId) return
    try {
      const list = await fetchReaderMarkups(courseCode, quizMarkupTarget)
      setMarkups(list)
    } catch {
      setMarkups([])
    }
  }, [courseCode, itemId, quizMarkupTarget])

  const load = useCallback(async () => {
    if (!courseCode || !itemId) return
    setLoading(true)
    setLoadError(null)
    try {
      const [data, courseRow] = await Promise.all([fetchModuleQuiz(courseCode, itemId), fetchCourse(courseCode)])
      setAssignmentGroupId(data.assignmentGroupId ?? null)
      const nd = data.neverDrop === true
      const rwf = data.replaceWithFinal === true
      setNeverDrop(nd)
      setReplaceWithFinal(rwf)
      setDraftNeverDrop(nd)
      setDraftReplaceWithFinal(rwf)
      setAssignmentGroupPatchError(null)
      if (!permLoading && allows(courseGradebookViewPermission(courseCode))) {
        try {
          const grading = await fetchCourseGradingSettings(courseCode)
          setGradingGroups(
            grading.assignmentGroups.filter((g) => g.id.trim()).map((g) => ({ id: g.id, name: g.name })),
          )
        } catch {
          setGradingGroups([])
        }
      } else if (!permLoading) {
        setGradingGroups([])
      }
      setTitle(data.title)
      setMarkdown(data.markdown)
      setDueAt(data.dueAt)
      setAvailableFromAt(data.availableFrom ?? null)
      setAvailableUntilAt(data.availableUntil ?? null)
      setUnlimitedAttempts(Boolean(data.unlimitedAttempts))
      setOneQuestionAtATime(Boolean(data.oneQuestionAtATime))
      setPointsWorth(data.pointsWorth ?? null)
      setDraftPointsWorth(data.pointsWorth ?? null)
      const adv = quizAdvancedSettingsFromPayload(data)
      setQuizAdvanced(adv)
      setDraftQuizAdvanced(adv)
      setUpdatedAt(data.updatedAt)
      setQuestions(data.questions)
      setIsAdaptive(Boolean(data.isAdaptive))
      setAdaptiveSystemPrompt(data.adaptiveSystemPrompt ?? '')
      setAdaptiveSourceItemIds(data.adaptiveSourceItemIds ?? [])
      setAdaptiveQuestionCount(
        typeof data.adaptiveQuestionCount === 'number' ? data.adaptiveQuestionCount : 5,
      )
      setAdaptiveDeliveryMode(data.adaptiveDeliveryMode === 'cat' ? 'cat' : 'ai')
      setCourseQuestionBankEnabled(courseRow.questionBankEnabled === true)
      setCourseLockdownEnabled(courseRow.lockdownModeEnabled === true)
      setScheduleMode(courseRow.scheduleMode === 'relative' ? 'relative' : 'fixed')
      setRelativeScheduleAnchorAt(courseRow.relativeScheduleAnchorAt ?? null)
      setLockdownMode(data.lockdownMode)
      setDraftLockdownMode(data.lockdownMode)
      const lossTh = data.focusLossThreshold
      setFocusLossThreshold(typeof lossTh === 'number' ? lossTh : null)
      setDraftFocusLossThreshold(typeof lossTh === 'number' ? lossTh : null)
      setMdTheme(resolveMarkdownTheme(courseRow.markdownThemePreset, courseRow.markdownThemeCustom))
      recordLastVisitedModuleItem(courseCode, {
        itemId,
        kind: 'quiz',
        title: data.title,
      })
      void loadMarkups()
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not load this quiz.'
      if (/not found/i.test(message)) forgetLastVisitedModuleItem(courseCode, itemId)
      setQuestionsOpen(false)
      setLoadError(message)
      setTitle('')
      setMarkdown('')
      setDueAt(null)
      setAvailableFromAt(null)
      setAvailableUntilAt(null)
      setUnlimitedAttempts(false)
      setOneQuestionAtATime(false)
      setPointsWorth(null)
      setDraftPointsWorth(null)
      const blankAdv = defaultQuizAdvancedSettings()
      setQuizAdvanced(blankAdv)
      setDraftQuizAdvanced(blankAdv)
      setUpdatedAt(null)
      setQuestions([])
      setIsAdaptive(false)
      setAdaptiveSystemPrompt('')
      setAdaptiveSourceItemIds([])
      setAdaptiveQuestionCount(5)
      setGradingGroups([])
      setAssignmentGroupId(null)
      setNeverDrop(false)
      setReplaceWithFinal(false)
      setDraftNeverDrop(false)
      setDraftReplaceWithFinal(false)
      setMarkups([])
      setCourseLockdownEnabled(false)
      setScheduleMode('fixed')
      setRelativeScheduleAnchorAt(null)
      setLockdownMode('standard')
      setDraftLockdownMode('standard')
      setFocusLossThreshold(null)
      setDraftFocusLossThreshold(null)
    } finally {
      setLoading(false)
    }
  }, [allows, courseCode, itemId, loadMarkups, permLoading])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!canGradeQuiz || !courseCode || !itemId) {
      setUngradedAttemptCount(null)
      setEnrolledStudentCount(null)
      return
    }
    let cancelled = false
    void (async () => {
      try {
        const [data, enrollments] = await Promise.all([
          fetchQuizAttemptsList(courseCode, itemId),
          fetchCourseEnrollmentsList(courseCode),
        ])
        if (cancelled) return
        const byStudent = new Map<string, (typeof data.attempts)[number]>()
        for (const attempt of data.attempts) {
          const sid = attempt.studentUserId?.trim() || attempt.id
          const prev = byStudent.get(sid)
          if (!prev || attempt.attemptNumber >= prev.attemptNumber) {
            byStudent.set(sid, attempt)
          }
        }
        setUngradedAttemptCount(
          [...byStudent.values()].filter((attempt) => Boolean(attempt.needsManualGrading)).length,
        )
        const students = new Set<string>()
        for (const row of enrollments) {
          if (row.role.trim().toLowerCase() === 'student') students.add(row.userId)
        }
        setEnrolledStudentCount(students.size)
      } catch {
        if (!cancelled) {
          setUngradedAttemptCount(null)
          setEnrolledStudentCount(null)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [canGradeQuiz, courseCode, itemId, gradingOpen])

  const showLearnerAttemptStanding = Boolean(courseCode && itemId) && !canEdit && !staffCanGradeQuiz

  useEffect(() => {
    if (!showLearnerAttemptStanding || !courseCode || !itemId) {
      setLearnerAttemptList(null)
      return
    }
    let cancelled = false
    void (async () => {
      try {
        const data = await fetchQuizAttemptsList(courseCode, itemId)
        if (!cancelled) setLearnerAttemptList(data)
      } catch {
        if (!cancelled) setLearnerAttemptList(null)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [showLearnerAttemptStanding, courseCode, itemId])

  const learnerStanding = useMemo(() => {
    if (!learnerAttemptList || learnerAttemptList.attempts.length === 0) return null
    const unlimited = learnerAttemptList.unlimitedAttempts ?? unlimitedAttempts
    return summarizeLearnerQuizStanding({
      attempts: learnerAttemptList.attempts,
      policy: learnerAttemptList.retakePolicy || quizAdvanced.gradeAttemptPolicy,
      unlimited,
      maxAttempts: learnerAttemptList.maxAttempts ?? quizAdvanced.maxAttempts,
      attemptsRemaining: learnerAttemptList.attemptsRemaining,
    })
  }, [learnerAttemptList, quizAdvanced.gradeAttemptPolicy, quizAdvanced.maxAttempts, unlimitedAttempts])

  useEffect(() => {
    if (!canGradeQuiz || loading || loadError) return
    const preview = searchParams.get('preview')
    if (preview === 'grading' || preview === 'submissions') {
      setGradingOpen(true)
    }
  }, [canGradeQuiz, loading, loadError, searchParams])

  useCoursePageTitle(!loading && title ? title : null)

  useEffect(() => {
    if (!questionsOpen || !courseCode) return
    let cancelled = false
    void (async () => {
      try {
        const items = await fetchCourseStructure(courseCode)
        if (!cancelled) setStructureItems(items)
      } catch {
        if (!cancelled) setStructureItems([])
      }
    })()
    return () => {
      cancelled = true
    }
  }, [questionsOpen, courseCode])

  const reloadQeOutcomes = useCallback(async (opts?: { silent?: boolean }) => {
    if (!courseCode) return
    if (!opts?.silent) {
      setQeOutcomesLoading(true)
      setQeOutcomesError(null)
    }
    try {
      const data = await fetchCourseOutcomes(courseCode)
      setQeOutcomes(data.outcomes)
      setQeOutcomesError(null)
    } catch (e) {
      setQeOutcomesError(e instanceof Error ? e.message : 'Could not load outcomes.')
    } finally {
      if (!opts?.silent) setQeOutcomesLoading(false)
    }
  }, [courseCode])

  useEffect(() => {
    if (!questionsOpen || !courseCode) return
    void reloadQeOutcomes()
  }, [questionsOpen, courseCode, reloadQeOutcomes])

  const savedQuestionIds = useMemo(() => new Set(questions.map((q) => q.id)), [questions])

  async function onSuggestOutcomeLinks() {
    if (!courseCode || !itemId || !aiConfigured || qeSuggestOutcomesBusy) return
    if (qeOutcomes.length === 0) return
    setQeSuggestOutcomesBusy(true)
    setQeSuggestOutcomesError(null)
    try {
      const questionsPayload = qeAdaptiveOn
        ? []
        : questionsDraft.map((q) => ({ id: q.id, prompt: q.prompt }))
      const { suggestions } = await suggestQuizOutcomeLinks(courseCode, itemId, {
        questions: questionsPayload,
      })
      if (suggestions.length === 0) {
        setQeSuggestOutcomesError(
          'No new outcome mappings were suggested. Try refining questions or outcomes, then try again.',
        )
        return
      }
      setQeSuggestOutcomesDrafts(suggestions)
      setQeSuggestOutcomesOpen(true)
    } catch (e) {
      setQeSuggestOutcomesError(
        e instanceof Error ? e.message : 'Could not suggest outcome mappings.',
      )
    } finally {
      setQeSuggestOutcomesBusy(false)
    }
  }

  useEffect(() => {
    if (!generateModalOpen) return
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      if (generateBusy) return
      e.preventDefault()
      setGenerateModalOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [generateModalOpen, generateBusy])

  useEffect(() => {
    if (!questionsOpen) return
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      if (questionsSaving) return
      e.preventDefault()
      setQuestionsOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [questionsOpen, questionsSaving])

  useEffect(() => {
    if (!importQuestionsOpen) return
    function onDocMouseDown(e: MouseEvent) {
      const target = e.target as Node
      if (importDropdownRef.current?.contains(target)) return
      if (importButtonRef.current?.contains(target)) return
      setImportQuestionsOpen(false)
    }
    document.addEventListener('mousedown', onDocMouseDown)
    return () => document.removeEventListener('mousedown', onDocMouseDown)
  }, [importQuestionsOpen])

  useEffect(() => {
    if (!importQuestionsOpen) return
    function positionImportPopover() {
      const anchor = importButtonRef.current
      if (!anchor) return
      const rect = anchor.getBoundingClientRect()
      const width = Math.min(704, Math.max(320, window.innerWidth - 24))
      const left = Math.min(Math.max(12, rect.right - width), Math.max(12, window.innerWidth - width - 12))
      const top = Math.max(12, rect.top - 8)
      setImportPopoverPos({ top, left, width })
    }
    positionImportPopover()
    window.addEventListener('resize', positionImportPopover)
    window.addEventListener('scroll', positionImportPopover, true)
    return () => {
      window.removeEventListener('resize', positionImportPopover)
      window.removeEventListener('scroll', positionImportPopover, true)
    }
  }, [importQuestionsOpen])

  const quizActionsRef = useRef<HTMLDivElement>(null)
  const importDropdownRef = useRef<HTMLDivElement>(null)
  const importButtonRef = useRef<HTMLButtonElement>(null)
  const contentToolsFlushRef = useRef<ContentToolsFlushHandle | null>(null)

  function beginEditContent() {
    setSaveError(null)
    setAssignmentGroupPatchError(null)
    setDraft(markdownToSectionsForEditor(markdown, newLocalId))
    setDraftTitle(title)
    setDraftDueLocal(isoToDatetimeLocalValue(dueAt, courseTimezone))
    setDraftAvailableFromLocal(isoToDatetimeLocalValue(availableFromAt, courseTimezone))
    setDraftAvailableUntilLocal(isoToDatetimeLocalValue(availableUntilAt, courseTimezone))
    setDraftUnlimitedAttempts(unlimitedAttempts)
    setDraftOneQuestionAtATime(oneQuestionAtATime)
    setDraftLockdownMode(lockdownMode)
    setDraftFocusLossThreshold(focusLossThreshold)
    setDraftPointsWorth(pointsWorth)
    setDraftQuizAdvanced(quizAdvanced)
    setDraftNeverDrop(neverDrop)
    setDraftReplaceWithFinal(replaceWithFinal)
    setEditingContent(true)
  }

  // `?edit=1` (set right after creating a quiz) opens the editor once the quiz loads.
  const openEditorOnLoad = searchParams.get('edit') === '1'
  useEffect(() => {
    if (!openEditorOnLoad || loading || loadError || !canEdit || editingContent) return
    beginEditContent()
    const next = new URLSearchParams(searchParams)
    next.delete('edit')
    setSearchParams(next, { replace: true })
    // beginEditContent reads the loaded quiz; run once when loading settles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openEditorOnLoad, loading, loadError, canEdit])

  function cancelEditContent() {
    setSaveError(null)
    setAssignmentGroupPatchError(null)
    setBuildAiOpen(false)
    setEditingContent(false)
    setDraft([])
    setDraftTitle(title)
    setDraftDueLocal(isoToDatetimeLocalValue(dueAt, courseTimezone))
    setDraftAvailableFromLocal(isoToDatetimeLocalValue(availableFromAt, courseTimezone))
    setDraftAvailableUntilLocal(isoToDatetimeLocalValue(availableUntilAt, courseTimezone))
    setDraftUnlimitedAttempts(unlimitedAttempts)
    setDraftOneQuestionAtATime(oneQuestionAtATime)
    setDraftLockdownMode(lockdownMode)
    setDraftFocusLossThreshold(focusLossThreshold)
    setDraftPointsWorth(pointsWorth)
    setDraftQuizAdvanced(quizAdvanced)
    setDraftNeverDrop(neverDrop)
    setDraftReplaceWithFinal(replaceWithFinal)
  }

  async function onQuizAssignmentGroupChange(next: string | null) {
    if (!courseCode || !itemId || !canEdit) return
    setAssignmentGroupPatchError(null)
    setAssignmentGroupPatching(true)
    try {
      const updated = await patchCourseStructureItemAssignmentGroup(courseCode, itemId, next)
      setAssignmentGroupId(updated.assignmentGroupId ?? null)
    } catch (e) {
      setAssignmentGroupPatchError(
        e instanceof Error ? e.message : 'Could not update assignment group.',
      )
    } finally {
      setAssignmentGroupPatching(false)
    }
  }

  async function loadFocusInspectEvents() {
    if (!courseCode || !itemId) return
    const id = focusInspectAttemptId.trim()
    if (!id) {
      setFocusInspectError('Enter an attempt id.')
      return
    }
    setFocusInspectLoading(true)
    setFocusInspectError(null)
    setFocusInspectData(null)
    try {
      const data = await fetchQuizFocusLossEvents(courseCode, itemId, id)
      setFocusInspectData(data)
    } catch (e) {
      setFocusInspectError(e instanceof Error ? e.message : 'Could not load events.')
    } finally {
      setFocusInspectLoading(false)
    }
  }

  async function saveContent() {
    if (!courseCode || !itemId) return
    const trimmedTitle = draftTitle.trim()
    if (!trimmedTitle) {
      setSaveError('Title is required.')
      return
    }
    const body = sectionsToMarkdown(draft)
    setSaveError(null)
    setSaving(true)
    try {
      await contentToolsFlushRef.current?.flush()
      const code = draftQuizAdvanced.quizAccessCode.trim()
      const data = await patchModuleQuiz(courseCode, itemId, {
        title: trimmedTitle,
        markdown: body,
        dueAt: datetimeLocalValueToIso(draftDueLocal, courseTimezone),
        availableFrom: datetimeLocalValueToIso(draftAvailableFromLocal, courseTimezone),
        availableUntil: datetimeLocalValueToIso(draftAvailableUntilLocal, courseTimezone),
        unlimitedAttempts: draftUnlimitedAttempts,
        oneQuestionAtATime: draftOneQuestionAtATime,
        maxAttempts: draftQuizAdvanced.maxAttempts,
        gradeAttemptPolicy: draftQuizAdvanced.gradeAttemptPolicy,
        passingScorePercent: draftQuizAdvanced.passingScorePercent,
        pointsWorth: draftPointsWorth,
        lateSubmissionPolicy: draftQuizAdvanced.lateSubmissionPolicy,
        latePenaltyPercent: draftQuizAdvanced.latePenaltyPercent,
        timeLimitMinutes: draftQuizAdvanced.timeLimitMinutes,
        timerPauseWhenTabHidden: draftQuizAdvanced.timerPauseWhenTabHidden,
        perQuestionTimeLimitSeconds: draftQuizAdvanced.perQuestionTimeLimitSeconds,
        showScoreTiming: draftQuizAdvanced.showScoreTiming,
        reviewVisibility: draftQuizAdvanced.reviewVisibility,
        reviewWhen: draftQuizAdvanced.reviewWhen,
        shuffleQuestions: draftQuizAdvanced.shuffleQuestions,
        shuffleChoices: draftQuizAdvanced.shuffleChoices,
        allowBackNavigation: draftQuizAdvanced.allowBackNavigation,
        lockdownMode: draftLockdownMode,
        focusLossThreshold: draftFocusLossThreshold,
        quizAccessCode: code.length > 0 ? code : null,
        adaptiveDifficulty: draftQuizAdvanced.adaptiveDifficulty,
        adaptiveTopicBalance: draftQuizAdvanced.adaptiveTopicBalance,
        adaptiveStopRule: draftQuizAdvanced.adaptiveStopRule,
        randomQuestionPoolCount: draftQuizAdvanced.randomQuestionPoolCount,
        neverDrop: draftNeverDrop,
        replaceWithFinal: draftReplaceWithFinal,
      })
      setTitle(data.title)
      setMarkdown(data.markdown)
      setDueAt(data.dueAt)
      setAvailableFromAt(data.availableFrom ?? null)
      setAvailableUntilAt(data.availableUntil ?? null)
      setUnlimitedAttempts(Boolean(data.unlimitedAttempts))
      setOneQuestionAtATime(Boolean(data.oneQuestionAtATime))
      setLockdownMode(data.lockdownMode)
      setDraftLockdownMode(data.lockdownMode)
      const thSaved = data.focusLossThreshold
      setFocusLossThreshold(typeof thSaved === 'number' ? thSaved : null)
      setDraftFocusLossThreshold(typeof thSaved === 'number' ? thSaved : null)
      setPointsWorth(data.pointsWorth ?? null)
      setDraftPointsWorth(data.pointsWorth ?? null)
      setAssignmentGroupId(data.assignmentGroupId ?? null)
      const savedNd = data.neverDrop === true
      const savedRwf = data.replaceWithFinal === true
      setNeverDrop(savedNd)
      setReplaceWithFinal(savedRwf)
      setDraftNeverDrop(savedNd)
      setDraftReplaceWithFinal(savedRwf)
      const adv = quizAdvancedSettingsFromPayload(data)
      setQuizAdvanced(adv)
      setDraftQuizAdvanced(adv)
      setUpdatedAt(data.updatedAt)
      setLastLocalAuthoringSave(new Date().toISOString())
      setEditingContent(false)
      setDraft([])
      void loadMarkups()
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  function openQuestionsEditor() {
    if (!canEditQuizItems) return
    setQuestionsError(null)
    setQuestionsDraft(
      questions.map((q) => ({
        ...q,
        choices: [...q.choices],
        typeConfig: q.typeConfig ? { ...q.typeConfig } : {},
      })),
    )
    setQeAdaptiveOn(isAdaptive)
    setQeAdaptivePrompt(adaptiveSystemPrompt)
    setQeAdaptiveSources([...adaptiveSourceItemIds])
    setQeAdaptiveQuestionCount(adaptiveQuestionCount)
    setQeAdaptiveDeliveryMode(adaptiveDeliveryMode)
    setImportQuestionsOpen(false)
    setImportQuestionsError(null)
    setImportQuestionsQuery('')
    setImportQuestionsType('all')
    setSelectedImportQuestionId(null)
    setImportRows([])
    setQuestionsOpen(true)
  }

  async function loadBankQuestionsForImport(search: string) {
    if (!courseCode) return
    setImportQuestionsLoading(true)
    setImportQuestionsError(null)
    try {
      const rows = await fetchCourseQuestions(courseCode, {
        q: search.trim() || undefined,
        type: importQuestionsType !== 'all' ? importQuestionsType : undefined,
      })
      setImportRows(rows)
      if (!rows.some((row) => row.id === selectedImportQuestionId)) {
        setSelectedImportQuestionId(rows[0]?.id ?? null)
      }
    } catch (e) {
      setImportQuestionsError(e instanceof Error ? e.message : 'Could not load question bank items.')
      setImportRows([])
    } finally {
      setImportQuestionsLoading(false)
    }
  }

  function openImportFromBank() {
    if (!courseCode) return
    setImportMarkdownOpen(false)
    setImportQuestionsError(null)
    setImportQuestionsOpen(true)
    void loadBankQuestionsForImport(importQuestionsQuery)
  }

  function openImportFromMarkdown() {
    setImportQuestionsOpen(false)
    setImportMarkdownError(null)
    setImportMarkdownText('')
    setImportMarkdownOpen(true)
  }

  async function runImportFromMarkdown() {
    if (!courseCode || !itemId || !canEditQuizItems) return
    const markdown = importMarkdownText.trim()
    if (!markdown) {
      setImportMarkdownError('Paste markdown that contains quiz questions.')
      return
    }
    setImportMarkdownError(null)
    setImportMarkdownBusy(true)
    try {
      const { questions: imported } = await importModuleQuizQuestionsFromMarkdown(courseCode, itemId, {
        markdown,
      })
      setQuestionsDraft((prev) => [...prev, ...imported])
      setImportMarkdownOpen(false)
      setImportMarkdownText('')
    } catch (e) {
      setImportMarkdownError(e instanceof Error ? e.message : 'Could not import questions from markdown.')
    } finally {
      setImportMarkdownBusy(false)
    }
  }

  async function importQuestionFromBank(questionId: string) {
    if (!courseCode) return
    setImportQuestionsError(null)
    setImportingQuestionId(questionId)
    try {
      const detail = await fetchCourseQuestion(courseCode, questionId)
      setQuestionsDraft((prev) => [...prev, bankDetailToQuizQuestion(detail)])
      setImportQuestionsOpen(false)
    } catch (e) {
      setImportQuestionsError(e instanceof Error ? e.message : 'Could not import this question.')
    } finally {
      setImportingQuestionId(null)
    }
  }

  async function saveQuestions() {
    if (!courseCode || !itemId || !canEditQuizItems) return
    if (qeAdaptiveOn && qeAdaptiveDeliveryMode === 'ai' && qeAdaptiveSources.length === 0) {
      setQuestionsError('Choose at least one course item to use as reference material.')
      return
    }
    if (qeAdaptiveOn && qeAdaptiveDeliveryMode === 'cat' && !courseQuestionBankEnabled) {
      setQuestionsError('Enable the course question bank (course features) before using adaptive CAT.')
      return
    }
    const adaptiveCount = Math.min(30, Math.max(1, Math.floor(Number(qeAdaptiveQuestionCount)) || 1))
    setQuestionsError(null)
    setQuestionsSaving(true)
    try {
      if (qeAdaptiveOn) {
        const data = await patchModuleQuiz(courseCode, itemId, {
          questions: [],
          isAdaptive: true,
          adaptiveSystemPrompt: qeAdaptivePrompt.trim(),
          adaptiveSourceItemIds: qeAdaptiveSources,
          adaptiveQuestionCount: adaptiveCount,
          adaptiveDeliveryMode: qeAdaptiveDeliveryMode,
        })
        setQuestions(data.questions)
        setIsAdaptive(Boolean(data.isAdaptive))
        setAdaptiveSystemPrompt(data.adaptiveSystemPrompt ?? '')
        setAdaptiveSourceItemIds(data.adaptiveSourceItemIds ?? [])
        setAdaptiveQuestionCount(
          typeof data.adaptiveQuestionCount === 'number' ? data.adaptiveQuestionCount : adaptiveCount,
        )
        setAdaptiveDeliveryMode(data.adaptiveDeliveryMode === 'cat' ? 'cat' : 'ai')
        setQuizAdvanced(quizAdvancedSettingsFromPayload(data))
        setLockdownMode(data.lockdownMode)
        setDraftLockdownMode(data.lockdownMode)
        const thAdaptive = data.focusLossThreshold
        setFocusLossThreshold(typeof thAdaptive === 'number' ? thAdaptive : null)
        setDraftFocusLossThreshold(typeof thAdaptive === 'number' ? thAdaptive : null)
        setPointsWorth(data.pointsWorth ?? null)
        setDraftPointsWorth(data.pointsWorth ?? null)
        setAssignmentGroupId(data.assignmentGroupId ?? null)
        {
          const a = data.neverDrop === true
          const b = data.replaceWithFinal === true
          setNeverDrop(a)
          setReplaceWithFinal(b)
          setDraftNeverDrop(a)
          setDraftReplaceWithFinal(b)
        }
        setUpdatedAt(data.updatedAt)
        setLastLocalAuthoringSave(new Date().toISOString())
      } else {
        const payload = questionsDraft.map((q) => ({
          ...q,
          prompt: q.prompt.trim(),
          choices: q.choices.map((c) => c.trim()).filter((c) => c.length > 0),
        }))
        const data = await patchModuleQuiz(courseCode, itemId, {
          questions: payload,
          isAdaptive: false,
          adaptiveSystemPrompt: '',
          adaptiveSourceItemIds: [],
          adaptiveQuestionCount: 5,
          adaptiveDeliveryMode: 'ai',
        })
        setQuestions(data.questions)
        setIsAdaptive(Boolean(data.isAdaptive))
        setAdaptiveSystemPrompt(data.adaptiveSystemPrompt ?? '')
        setAdaptiveSourceItemIds(data.adaptiveSourceItemIds ?? [])
        setAdaptiveQuestionCount(5)
        setAdaptiveDeliveryMode('ai')
        setQuizAdvanced(quizAdvancedSettingsFromPayload(data))
        setLockdownMode(data.lockdownMode)
        setDraftLockdownMode(data.lockdownMode)
        const thStatic = data.focusLossThreshold
        setFocusLossThreshold(typeof thStatic === 'number' ? thStatic : null)
        setDraftFocusLossThreshold(typeof thStatic === 'number' ? thStatic : null)
        setPointsWorth(data.pointsWorth ?? null)
        setDraftPointsWorth(data.pointsWorth ?? null)
        setAssignmentGroupId(data.assignmentGroupId ?? null)
        {
          const a = data.neverDrop === true
          const b = data.replaceWithFinal === true
          setNeverDrop(a)
          setReplaceWithFinal(b)
          setDraftNeverDrop(a)
          setDraftReplaceWithFinal(b)
        }
        setUpdatedAt(data.updatedAt)
        setLastLocalAuthoringSave(new Date().toISOString())
      }
      setQuestionsOpen(false)
      setQuestionsDraft([])
    } catch (e) {
      setQuestionsError(e instanceof Error ? e.message : 'Could not save questions.')
    } finally {
      setQuestionsSaving(false)
    }
  }

  function openGenerateModal() {
    if (!canEditQuizItems) return
    setGenerateError(null)
    setGeneratePrompt('')
    setGenerateCount(5)
    setGenerateModalOpen(true)
  }

  async function runGenerateQuestions() {
    if (!courseCode || !itemId || !canEditQuizItems) return
    const prompt = generatePrompt.trim()
    if (!prompt) {
      setGenerateError('Describe what the quiz should cover.')
      return
    }
    const n = Math.min(30, Math.max(1, Math.floor(Number(generateCount)) || 1))
    setGenerateError(null)
    setGenerateBusy(true)
    try {
      const expandedPrompt = await expandQuizPromptWithRefs(courseCode, prompt)
      const { questions: generated } = await generateModuleQuizQuestions(courseCode, itemId, {
        prompt: expandedPrompt,
        questionCount: n,
      })
      setQuestionsDraft((prev) => {
        const base = questionsOpen
          ? prev
          : questions.map((q) => ({ ...q, choices: [...q.choices] }))
        return [...base, ...generated]
      })
      setQeAdaptiveOn(isAdaptive)
      setQeAdaptivePrompt(adaptiveSystemPrompt)
      setQeAdaptiveSources([...adaptiveSourceItemIds])
      setQeAdaptiveQuestionCount(adaptiveQuestionCount)
      setQuestionsOpen(true)
      setGenerateModalOpen(false)
    } catch (e) {
      setGenerateError(e instanceof Error ? e.message : 'Could not generate questions.')
    } finally {
      setGenerateBusy(false)
    }
  }

  function goToQuizAttempt() {
    if (!courseCode || !itemId) return
    navigate(courseModuleQuizAttemptHref(courseCode, itemId))
  }

  async function handleStudentStartQuiz() {
    if (!courseCode || !itemId) return
    setStudentQuizBanner(null)
    if (ffProctoringIntegration) {
      // Load proctoring config if not already fetched.
      let cfg = proctoringConfig
      if (cfg === undefined) {
        try {
          cfg = await fetchQuizProctoringConfig(courseCode, itemId)
          setProctoringConfig(cfg)
        } catch {
          cfg = null
          setProctoringConfig(null)
        }
      }
      if (cfg) {
        setProctoringChecklistOpen(true)
        return
      }
    }
    goToQuizAttempt()
  }

  async function handleSaveQuizForOffline() {
    if (!courseCode || !itemId || !title || !markdown) return
    await saveForOffline({
      id: itemId,
      course_id: courseCode,
      type: 'quiz',
      title,
      content: markdown,
      updated_at: updatedAt ?? new Date().toISOString(),
    })
  }

  if (!courseCode || !itemId) {
    return (
      <LmsPage title="Quiz" description="">
        <p className="mt-6 text-sm text-fg-muted">Invalid link.</p>
      </LmsPage>
    )
  }

  const description =
    updatedAt == null
      ? ''
      : `Updated ${formatDateTime(updatedAt, {
          dateStyle: 'medium',
          timeStyle: 'short',
        })}`

  const backTo = `/courses/${encodeURIComponent(courseCode)}/modules`

  const displayTitle = loading ? 'Quiz' : title || 'Quiz'
  const titleTrimmed = draftTitle.trim()
  const canSaveContent = Boolean(titleTrimmed)

  return (
    <LmsPage
      actionsContainerRef={quizActionsRef}
      title={displayTitle}
      titleContent={
        editingContent && !loading ? (
          <h1 className="m-0 text-2xl font-semibold tracking-tight text-fg-default">
            <label htmlFor={quizTitleFieldId} className="sr-only">
              Quiz title
            </label>
            <input
              id={quizTitleFieldId}
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              disabled={saving}
              autoComplete="off"
              className="w-full min-w-0 border-0 border-b border-transparent bg-transparent p-0 pb-0.5 text-2xl font-semibold tracking-tight text-fg-default outline-none ring-0 transition-[background-color,color,border-color] placeholder:text-fg-subtle focus:border-indigo-500 disabled:opacity-60 dark:border-transparent dark:text-fg-default dark:focus:border-indigo-400"
              placeholder="Quiz title"
            />
          </h1>
        ) : undefined
      }
      description={description}
      actions={
        editingContent ? (
          <div className="flex flex-wrap items-center gap-2">
            {canEdit ? <FeatureHelpTrigger topic="quiz-authoring" /> : null}
            {canEdit && aiConfigured ? (
              <AdvancedNameTip detail={authoringCopy.buildWithAiDetail}>
                <button
                  type="button"
                  onClick={() => setBuildAiOpen(true)}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-sm font-semibold text-accent-fg shadow-sm transition-[background-color,color,border-color] hover:border-indigo-300 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200 dark:hover:bg-indigo-950/70"
                >
                  <Sparkles className="h-4 w-4" aria-hidden />
                  {authoringCopy.buildWithAi}
                </button>
              </AdvancedNameTip>
            ) : null}
            <button
              type="button"
              onClick={cancelEditContent}
              disabled={saving}
              className="rounded-xl border border-border-strong bg-surface-raised px-4 py-2.5 text-sm font-semibold text-fg-default shadow-sm transition-[background-color,color,border-color] hover:bg-surface-base disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void saveContent()}
              disabled={saving || !canSaveContent}
              className="rounded-xl bg-accent-solid px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-[background-color,color,border-color] hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        ) : !loadError && (canEdit || canGradeQuiz) ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {canGradeQuiz ? (
              <button
                type="button"
                onClick={() => setGradingOpen(true)}
                disabled={loading}
                className={
                  ungradedAttemptCount != null && ungradedAttemptCount === 0
                    ? 'inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-900 shadow-sm transition-[background-color,color,border-color] hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-50 dark:hover:bg-emerald-950/60'
                    : 'inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-950 shadow-sm transition-[background-color,color,border-color] hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-50 dark:hover:bg-amber-950/60'
                }
              >
                {gradeSubmissionsLabel(ungradedAttemptCount, enrolledStudentCount)}
              </button>
            ) : null}
            {canEditQuizItems ? (
              <>
                <FeatureHelpTrigger topic="quiz-authoring" />
                <QuizEditorMoreMenu
                  disabled={loading}
                  onPreview={() => setPreviewOpen(true)}
                  onEditIntro={beginEditContent}
                  onGenerate={openGenerateModal}
                  onAnalytics={() => setAnalyticsOpen(true)}
                  showGradingAgent={graderAgentEnabled}
                  onGradingAgent={() => setGradingAgentOpen(true)}
                  plainLanguage={familyAudience}
                  generateLabel={authoringCopy.suggestQuestions}
                  generateDetail={authoringCopy.suggestQuestionsDetail}
                />
                <button
                  type="button"
                  onClick={openQuestionsEditor}
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-xl bg-accent-solid px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-[background-color,color,border-color] hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Edit questions
                </button>
              </>
            ) : null}
          </div>
        ) : undefined
      }
    >
      <p className="mt-2 text-start text-sm">
        <Link to={backTo} className="font-medium text-accent-fg hover:text-indigo-500">
          ← Back to modules
        </Link>
      </p>
      {canEdit && courseCode && itemId && !loading && !loadError ? (
        <ItemPublishBar courseCode={courseCode} itemId={itemId} kindLabel="quiz" />
      ) : null}

      {!canEdit && studentQuizBanner ? (
        <p
          className={`mt-4 rounded-lg border px-4 py-3 text-sm ${ studentQuizBanner.kind === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-rose-200 bg-rose-50 text-rose-800' }`}
          role="status"
        >
          {studentQuizBanner.text}
        </p>
      ) : null}

      <div className="mx-auto w-full max-w-5xl min-w-0">
        {canEdit && !loading && !loadError && (editingContent || questionsOpen) ? (
          <div className="mt-6">
            <AuthoringSaveFootprint
              savedLabel="Quiz content saved"
              lastSavedIso={lastLocalAuthoringSave ?? updatedAt}
              saving={saving || questionsSaving}
              error={saveError ?? questionsError}
              onRetry={() => {
                if (saveError) void saveContent()
                else if (questionsError) void saveQuestions()
              }}
            />
          </div>
        ) : null}
        {canEdit && !loading && !loadError && !editingContent && !questionsOpen ? (
          <div className="mt-6">
            <AuthoringSaveFootprint
              savedLabel="Quiz content saved"
              lastSavedIso={lastLocalAuthoringSave ?? updatedAt}
              saving={false}
              error={null}
            />
          </div>
        ) : null}
        {loadError && (
          <p className="mt-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {loadError}
          </p>
        )}
        {loading && <p className="mt-8 text-sm text-fg-muted">Loading…</p>}

        {!loading && !loadError && !editingContent && (
          <div className="mt-8 flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
            <div className="min-w-0 flex-1">
              <ContentPageReader
                markdown={markdown}
                theme={mdTheme}
                markups={markups}
                onMarkupsChange={loadMarkups}
                courseCode={courseCode}
                markupTarget={quizMarkupTarget}
                contentTitle={title || 'Quiz'}
                emptyMessage={
                  canEdit
                    ? 'No quiz intro yet. Open More, then Edit, to add details.'
                    : 'No quiz intro yet.'
                }
              />
            </div>
            <aside
              className="order-first shrink-0 lg:sticky lg:top-6 lg:order-none lg:w-72 lg:max-w-[min(100%,18rem)] lg:self-start xl:w-80 xl:max-w-[min(100%,20rem)]"
              aria-label="Quiz summary"
            >
              {!canEdit ? (
                <div className="mb-4 flex flex-col items-stretch gap-3">
                  {learnerStanding ? (
                    <div className="space-y-1" role="status">
                      <p className="text-body-sm font-semibold text-fg-default">{learnerStanding.scoreLabel}</p>
                      <p className="text-body-sm text-fg-muted">{learnerStanding.attemptsLabel}</p>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center justify-end gap-2">
                  <ReadAloudControls />
                  {isOnline ? (
                    <button
                      type="button"
                      onClick={() => void handleSaveQuizForOffline()}
                      disabled={offlineStatus === 'saving'}
                      aria-label={offlineStatus === 'cached' ? 'Quiz saved for offline' : 'Save quiz for offline'}
                      title={
                        offlineStatus === 'cached'
                          ? 'Quiz saved for offline access'
                          : 'Save quiz intro for offline access'
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border-strong bg-surface-raised px-3 py-2.5 text-sm font-semibold text-fg-muted shadow-sm transition-[background-color,color,border-color] hover:bg-surface-base disabled:cursor-not-allowed disabled:opacity-60 dark:border-border-default dark:bg-surface-raised dark:text-fg-default dark:hover:bg-surface-overlay"
                    >
                      {offlineStatus === 'saving' ? (
                        <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
                      ) : offlineStatus === 'cached' ? (
                        <CheckCircle className="h-4 w-4 text-emerald-600" aria-hidden />
                      ) : (
                        <Download className="h-4 w-4" aria-hidden />
                      )}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => handleStudentStartQuiz()}
                    disabled={loading || !isOnline || learnerStanding?.exhausted === true}
                    aria-disabled={!isOnline || learnerStanding?.exhausted === true}
                    title={!isOnline ? 'Available when online' : undefined}
                    className="inline-flex items-center gap-2 rounded-xl bg-accent-solid px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-[background-color,color,border-color] hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {!isOnline && <WifiOff className="h-4 w-4" aria-hidden />}
                    {learnerStanding?.exhausted ? 'No attempts remaining.' : 'Start Quiz'}
                  </button>
                  </div>
                </div>
              ) : null}
              <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 dark:border-border-default/90">
                <p className="text-sm font-semibold text-fg-default">
                  {isAdaptive
                    ? `Adaptive · up to ${adaptiveQuestionCount} generated questions`
                    : `${questions.length} ${questions.length === 1 ? 'question' : 'questions'}`}
                </p>
                <p className="mt-1 text-sm text-fg-muted">
                  {canEdit ? (
                    isAdaptive ? (
                      <>
                        Use <span className="font-medium">Edit questions</span> to configure adaptive sources and
                        prompts. Questions are generated when learners take the quiz.
                      </>
                    ) : (
                      <>
                        Use <span className="font-medium">Edit questions</span> to build or update quiz questions.
                      </>
                    )
                  ) : isAdaptive ? (
                    'This quiz uses adaptive AI-generated questions.'
                  ) : (
                    'Quiz questions for this item.'
                  )}
                </p>
                <dl className="mt-4 space-y-2 border-t border-slate-200/80 pt-3 text-sm dark:border-border-default">
                  {quizDateTimeIsSet(dueAt) ? (
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-fg-muted">Due date</dt>
                      <dd className="min-w-0 text-end font-medium text-fg-default">
                        {formatQuizDateTime(dueAt, courseTimezone)}
                      </dd>
                    </div>
                  ) : null}
                  {quizDateTimeIsSet(availableFromAt) ? (
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-fg-muted">Visibility start</dt>
                      <dd className="min-w-0 text-end font-medium text-fg-default">
                        {formatQuizDateTime(availableFromAt, courseTimezone)}
                      </dd>
                    </div>
                  ) : null}
                  {quizDateTimeIsSet(availableUntilAt) ? (
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-fg-muted">Visibility end</dt>
                      <dd className="min-w-0 text-end font-medium text-fg-default">
                        {formatQuizDateTime(availableUntilAt, courseTimezone)}
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-fg-muted">Unlimited attempts</dt>
                    <dd className="min-w-0 text-end font-medium text-fg-default">
                      {unlimitedAttempts ? 'Yes' : 'No'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-fg-muted">One question at a time</dt>
                    <dd className="min-w-0 text-end font-medium text-fg-default">
                      {oneQuestionAtATime ? 'Yes' : 'No'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-fg-muted">
                      <AdvancedNameTip detail={authoringCopy.lockdownSummaryDetail}>
                        <span
                          tabIndex={authoringCopy.lockdownSummaryDetail ? 0 : undefined}
                          className={authoringCopy.lockdownSummaryDetail ? 'cursor-help' : undefined}
                        >
                          {authoringCopy.lockdownSummary}
                        </span>
                      </AdvancedNameTip>
                    </dt>
                    <dd className="min-w-0 text-end font-medium text-fg-default">
                      {courseLockdownEnabled ? 'On' : 'Off'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-fg-muted">Delivery mode</dt>
                    <dd className="min-w-0 text-end font-medium text-fg-default">
                      {formatLockdownModeLabel(lockdownMode, familyAudience)}
                    </dd>
                  </div>
                  {lockdownMode === 'kiosk' ? (
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-fg-muted">{authoringCopy.focusLossSummary}</dt>
                      <dd className="min-w-0 text-end font-medium text-fg-default">
                        {focusLossThreshold != null ? String(focusLossThreshold) : 'None'}
                      </dd>
                    </div>
                  ) : null}
                  {!courseLockdownEnabled && lockdownMode !== 'standard' ? (
                    <p className="text-xs leading-snug text-amber-800 dark:text-amber-200/90">
                      {authoringCopy.lockdownOffNote(formatLockdownModeLabel(lockdownMode, familyAudience))}
                    </p>
                  ) : null}
                  {authoringCopy.advancedLockdown ? (
                    <AdvancedNameDisclosure detail={authoringCopy.advancedLockdown} />
                  ) : null}
                  {!unlimitedAttempts ? (
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-fg-muted">Max attempts</dt>
                      <dd className="min-w-0 text-end font-medium text-fg-default">
                        {quizAdvanced.maxAttempts}
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-fg-muted">Grade uses</dt>
                    <dd className="min-w-0 text-end font-medium text-fg-default">
                      {formatGradePolicyShort(quizAdvanced.gradeAttemptPolicy)}
                    </dd>
                  </div>
                  {pointsWorth != null ? (
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-fg-muted">Points</dt>
                      <dd className="min-w-0 text-end font-medium text-fg-default">
                        {formatItemPointsWorth(pointsWorth)}
                      </dd>
                    </div>
                  ) : null}
                  {assignmentGroupId ? (
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-fg-muted">Assignment group</dt>
                      <dd className="min-w-0 text-end font-medium text-fg-default">
                        {assignmentGroupDisplayName(assignmentGroupId, gradingGroups)}
                      </dd>
                    </div>
                  ) : null}
                  {quizAdvanced.passingScorePercent != null ? (
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-fg-muted">Passing score</dt>
                      <dd className="min-w-0 text-end font-medium text-fg-default">
                        {`${quizAdvanced.passingScorePercent}%`}
                      </dd>
                    </div>
                  ) : null}
                  {quizAdvanced.timeLimitMinutes != null ? (
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-fg-muted">Time limit</dt>
                      <dd className="min-w-0 text-end font-medium text-fg-default">
                        {`${quizAdvanced.timeLimitMinutes} min`}
                      </dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-fg-muted">Shuffle questions</dt>
                    <dd className="min-w-0 text-end font-medium text-fg-default">
                      {quizAdvanced.shuffleQuestions ? 'Yes' : 'No'}
                    </dd>
                  </div>
                  {quizAdvanced.requiresQuizAccessCode ? (
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-fg-muted">Access code</dt>
                      <dd className="min-w-0 text-end font-medium text-fg-default">Required</dd>
                    </div>
                  ) : null}
                  {isAdaptive ? (
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-fg-muted">Adaptive difficulty</dt>
                      <dd className="min-w-0 text-end font-medium capitalize text-fg-default">
                        {quizAdvanced.adaptiveDifficulty}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </div>
              {canEdit && courseLockdownEnabled && lockdownMode === 'kiosk' && !isAdaptive ? (
                <div className="mt-4 rounded-2xl border border-slate-200/90 bg-surface-raised p-4 dark:border-border-default/80">
                  <p className="text-sm font-semibold text-fg-default">
                    Kiosk focus-loss log
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-fg-muted">
                    Enter a learner attempt id to list recorded tab or window events (instructors only).
                  </p>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={focusInspectAttemptId}
                      onChange={(e) => setFocusInspectAttemptId(e.target.value)}
                      placeholder="Attempt UUID"
                      className="min-w-0 flex-1 rounded-lg border border-border-default px-2.5 py-2 font-mono text-xs text-fg-default dark:border-border-default dark:bg-surface-raised dark:text-fg-default"
                      spellCheck={false}
                    />
                    <button
                      type="button"
                      onClick={() => void loadFocusInspectEvents()}
                      disabled={focusInspectLoading}
                      className="shrink-0 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-neutral-200 dark:text-neutral-900 dark:hover:bg-surface-raised"
                    >
                      {focusInspectLoading ? 'Loading…' : 'Load events'}
                    </button>
                  </div>
                  {focusInspectError ? (
                    <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{focusInspectError}</p>
                  ) : null}
                  {focusInspectData ? (
                    <div className="mt-3">
                      <p className="text-xs font-medium text-fg-muted">
                        {focusInspectData.total} event{focusInspectData.total === 1 ? '' : 's'}
                      </p>
                      <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto text-[11px] leading-snug text-fg-muted">
                        {focusInspectData.events.map((ev) => (
                          <li
                            key={ev.id}
                            className="rounded border border-border-subtle bg-slate-50/80 px-2 py-1.5 dark:border-border-subtle/60"
                          >
                            <span className="font-mono text-fg-subtle">
                              {formatDateTime(ev.createdAt)}
                            </span>{' '}
                            <span className="font-medium">{ev.eventType}</span>
                            {ev.durationMs != null ? (
                              <span className="text-fg-subtle">
                                {' '}
                                ({ev.durationMs} ms)
                              </span>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </aside>
          </div>
        )}

      </div>

      {!loading && !loadError && editingContent && (
        <div className="mt-6 -mx-6 md:-mx-8">
          {saveError && (
            <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-6 py-3 text-sm text-rose-800 md:px-8">
              {saveError}
            </p>
          )}
          {assignmentGroupPatchError && (
            <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-6 py-3 text-sm text-rose-800 md:px-8">
              {assignmentGroupPatchError}
            </p>
          )}
          <div className="px-4 md:px-8">
            <SyllabusBlockEditor
              courseCode={courseCode}
              structureItemId={itemId}
              hostKind="quiz"
              sections={draft}
              onChange={setDraft}
              disabled={saving}
              documentVariant="page"
              contentToolsFlushRef={contentToolsFlushRef}
              pageDocumentPanel={
                canEdit ? (
                  <QuizPageSettingsPanel
                    disabled={saving}
                    scheduleMode={scheduleMode}
                    relativeScheduleAnchorAt={relativeScheduleAnchorAt}
                    dueLocal={draftDueLocal}
                    onDueLocalChange={setDraftDueLocal}
                    availableFromLocal={draftAvailableFromLocal}
                    onAvailableFromLocalChange={setDraftAvailableFromLocal}
                    availableUntilLocal={draftAvailableUntilLocal}
                    onAvailableUntilLocalChange={setDraftAvailableUntilLocal}
                    unlimitedAttempts={draftUnlimitedAttempts}
                    onUnlimitedAttemptsChange={setDraftUnlimitedAttempts}
                    oneQuestionAtATime={draftOneQuestionAtATime}
                    onOneQuestionAtATimeChange={setDraftOneQuestionAtATime}
                    pointsWorth={draftPointsWorth}
                    onPointsWorthChange={setDraftPointsWorth}
                    gradingGroups={gradingGroups}
                    assignmentGroupId={assignmentGroupId}
                    onAssignmentGroupChange={(gid) => void onQuizAssignmentGroupChange(gid)}
                    assignmentGroupSelectDisabled={assignmentGroupPatching}
                    advanced={draftQuizAdvanced}
                    onAdvancedChange={setDraftQuizAdvanced}
                    showAdaptiveSection={isAdaptive}
                    courseCode={courseCode}
                    quizItemId={itemId}
                    quizOutcomesQuestions={questions.map((q) => ({ id: q.id, prompt: q.prompt }))}
                    lockdownDeliveryEnabled={courseLockdownEnabled}
                    familyAudience={familyAudience}
                    lockdownMode={draftLockdownMode}
                    onLockdownModeChange={(mode) => {
                      setDraftLockdownMode(mode)
                      if (mode === 'kiosk' || mode === 'one_at_a_time') {
                        setDraftOneQuestionAtATime(true)
                        setDraftQuizAdvanced((prev) => ({ ...prev, allowBackNavigation: false }))
                      }
                    }}
                    focusLossThreshold={draftFocusLossThreshold}
                    onFocusLossThresholdChange={setDraftFocusLossThreshold}
                    neverDrop={draftNeverDrop}
                    onNeverDropChange={setDraftNeverDrop}
                    replaceWithFinal={draftReplaceWithFinal}
                    onReplaceWithFinalChange={setDraftReplaceWithFinal}
                  />
                ) : null
              }
            />
          </div>
        </div>
      )}

      {courseCode && itemId ? (
        <BuildContentPageWithAiModal
          open={buildAiOpen}
          existingMarkdown={sectionsToMarkdown(draft)}
          title={authoringCopy.buildWithAi}
          advancedDetail={authoringCopy.buildWithAiDetail}
          submitHint={authoringCopy.buildWithAiSubmitHint}
          description={authoringCopy.buildWithAiDescription}
          placeholder={authoringCopy.buildWithAiPlaceholder}
          onClose={() => setBuildAiOpen(false)}
          onBuild={async ({ prompt, existingMarkdown }) => {
            // Quiz intro is prose-only (no content tools).
            const { sections } = await buildQuizIntroWithAi(courseCode, itemId, {
              prompt,
              existingMarkdown: existingMarkdown || undefined,
            })
            return sections
          }}
          onBuilt={(sections: DraftContentPageSection[]) => {
            setDraft(
              sections.map((s) => ({
                id: newLocalId(),
                heading: s.heading,
                markdown: s.markdown,
              })),
            )
            setBuildAiOpen(false)
          }}
        />
      ) : null}

      {generateModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quiz-generate-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !generateBusy) setGenerateModalOpen(false)
          }}
        >
          <div className="w-full max-w-lg overflow-visible rounded-2xl border border-border-default bg-surface-raised shadow-xl">
            <div className="flex items-center justify-between border-b border-border-default px-4 py-3">
              <h3 id="quiz-generate-title" className="text-sm font-semibold text-fg-default">
                {authoringCopy.suggestQuestions}
              </h3>
              <button
                type="button"
                onClick={() => setGenerateModalOpen(false)}
                disabled={generateBusy}
                className="rounded-lg p-1.5 text-fg-muted hover:bg-surface-sunken hover:text-fg-default disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 p-4">
              <p className="text-sm text-fg-muted">{authoringCopy.suggestQuestionsBody}</p>
              {authoringCopy.suggestQuestionsAdvanced ? (
                <AdvancedNameDisclosure detail={authoringCopy.suggestQuestionsAdvanced} />
              ) : null}
              <div>
                <label className="mb-1 block text-xs font-medium text-fg-muted" htmlFor="quiz-generate-prompt">
                  {authoringCopy.suggestQuestionsPromptLabel}
                </label>
                <CourseItemPromptEditor
                  id="quiz-generate-prompt"
                  courseCode={courseCode}
                  value={generatePrompt}
                  onChange={setGeneratePrompt}
                  disabled={generateBusy}
                  autoFocus
                  placeholder={authoringCopy.suggestQuestionsPlaceholder}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-fg-muted" htmlFor="quiz-generate-count">
                  Number of questions
                </label>
                <input
                  id="quiz-generate-count"
                  type="number"
                  min={1}
                  max={30}
                  value={generateCount}
                  onChange={(e) => setGenerateCount(Number(e.target.value))}
                  disabled={generateBusy}
                  className="w-full max-w-[8rem] rounded-xl border border-border-default px-2 py-1.5 text-sm text-fg-default focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30 disabled:opacity-60"
                />
                <p className="mt-1 text-xs text-fg-muted">Between 1 and 30.</p>
              </div>
              {generateError && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {generateError}
                </p>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border-default bg-slate-50/80 px-4 py-3">
              <button
                type="button"
                onClick={() => setGenerateModalOpen(false)}
                disabled={generateBusy}
                className="rounded-xl px-3 py-2 text-sm font-medium text-fg-muted hover:bg-surface-sunken disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void runGenerateQuestions()}
                disabled={generateBusy}
                className="inline-flex items-center gap-2 rounded-xl bg-accent-solid px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
              >
                {generateBusy ? authoringCopy.suggestQuestionsBusy : authoringCopy.suggestQuestionsAction}
              </button>
            </div>
          </div>
        </div>
      )}

      {importMarkdownOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quiz-import-markdown-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !importMarkdownBusy) setImportMarkdownOpen(false)
          }}
        >
          <div className="w-full max-w-2xl overflow-visible rounded-2xl border border-border-default bg-surface-raised shadow-xl">
            <div className="flex items-center justify-between border-b border-border-default px-4 py-3">
              <h3 id="quiz-import-markdown-title" className="text-sm font-semibold text-fg-default">
                Import from Markdown
              </h3>
              <button
                type="button"
                onClick={() => setImportMarkdownOpen(false)}
                disabled={importMarkdownBusy}
                className="rounded-lg p-1.5 text-fg-muted hover:bg-surface-sunken hover:text-fg-default disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 p-4">
              <p className="text-sm text-fg-muted">
                Paste quiz questions written in Markdown. AI converts them into Lextures question types
                (multiple choice, true/false, short answer, and more) so you can review before saving.
              </p>
              <div>
                <label
                  className="mb-1 block text-xs font-medium text-fg-muted"
                  htmlFor="quiz-import-markdown"
                >
                  Markdown
                </label>
                <textarea
                  id="quiz-import-markdown"
                  value={importMarkdownText}
                  onChange={(e) => setImportMarkdownText(e.target.value)}
                  disabled={importMarkdownBusy}
                  autoFocus
                  rows={14}
                  placeholder={`## Question 1\nWhat is photosynthesis?\n- A) A chemical reaction in animals\n- B) How plants make food from light\n- C) A type of cell division\n\nCorrect: B`}
                  className="w-full rounded-xl border border-border-default px-3 py-2 font-mono text-sm text-fg-default focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30 disabled:opacity-60"
                />
              </div>
              {importMarkdownError && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {importMarkdownError}
                </p>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border-default bg-slate-50/80 px-4 py-3">
              <button
                type="button"
                onClick={() => setImportMarkdownOpen(false)}
                disabled={importMarkdownBusy}
                className="rounded-xl px-3 py-2 text-sm font-medium text-fg-muted hover:bg-surface-sunken disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void runImportFromMarkdown()}
                disabled={importMarkdownBusy}
                className="inline-flex items-center gap-2 rounded-xl bg-accent-solid px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
              >
                {importMarkdownBusy ? 'Importing…' : 'Import'}
              </button>
            </div>
          </div>
        </div>
      )}

      <QuizAnalyticsModal
        open={analyticsOpen}
        onClose={() => setAnalyticsOpen(false)}
        courseCode={courseCode ?? ''}
        itemId={itemId ?? ''}
        quizTitle={title || 'Quiz'}
      />

      <QuizStudentPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        quizTitle={title || 'Quiz'}
        markdown={markdown}
        dueAt={dueAt}
        questions={questions}
        theme={mdTheme}
        courseCode={courseCode}
        itemId={itemId}
        isAdaptive={isAdaptive}
        adaptiveQuestionCount={adaptiveQuestionCount}
        advanced={quizAdvanced}
        oneQuestionAtATime={oneQuestionAtATime}
      />

      {canGradeQuiz && courseCode && itemId ? (
        <AssignmentAnnotationWorkbench
          courseCode={courseCode}
          itemId={itemId}
          itemKind="quiz"
          assignmentTitle={title || 'Quiz'}
          mode="staff"
          submissionAllowsFile={false}
          presentation="modal"
          modalOpen={gradingOpen}
          onModalClose={() => setGradingOpen(false)}
        />
      ) : null}

      {courseCode && itemId ? (
        <GraderAgentWorkflowModal
          open={gradingAgentOpen}
          onClose={() => setGradingAgentOpen(false)}
          courseCode={courseCode}
          itemId={itemId}
          itemKind="quiz"
          assignmentTitle={title || 'Quiz'}
          plainLanguage={familyAudience}
          submissionId={null}
          rubric={null}
          maxPoints={pointsWorth}
          quizQuestionSlots={quizQuestionSlots}
          quizQuestions={questions}
        />
      ) : null}

      {proctoringConfig && proctoringChecklistOpen && (
        <ProctoringPreExamChecklist
          open={proctoringChecklistOpen}
          vendor={proctoringConfig.vendor}
          required={proctoringConfig.required}
          onProceed={() => {
            setProctoringChecklistOpen(false)
            goToQuizAttempt()
          }}
          onClose={() => setProctoringChecklistOpen(false)}
        />
      )}

      {questionsOpen && !loadError && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !questionsSaving) setQuestionsOpen(false)
          }}
        >
          <div
            className={`w-full overflow-hidden rounded-2xl border border-border-default bg-surface-raised shadow-xl dark:border-border-default dark:bg-surface-raised ${ qeAdaptiveOn ? 'max-h-[min(36rem,92vh)] max-w-xl' : 'h-[88vh] max-w-6xl' }`}
          >
            <div className="flex items-center justify-between border-b border-border-default px-4 py-3 dark:border-border-default">
              <h3 className="text-sm font-semibold text-fg-default">Edit questions</h3>
              <button
                type="button"
                onClick={() => setQuestionsOpen(false)}
                disabled={questionsSaving}
                className="rounded-lg p-1.5 text-fg-muted hover:bg-surface-sunken hover:text-fg-default disabled:opacity-50 dark:text-fg-muted dark:hover:bg-surface-overlay dark:hover:text-fg-default"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div
              className={`overflow-y-auto bg-slate-50/60 p-4/40 ${ qeAdaptiveOn ? 'max-h-[calc(min(36rem,92vh)-7.5rem)]' : 'h-[calc(88vh-7.5rem)]' }`}
            >
              <div className="space-y-3">
                {courseCode && itemId && qeOutcomes.length > 0 ? (
                  <div className="rounded-xl border border-slate-200/90 bg-surface-raised p-4 shadow-sm shadow-slate-900/[0.03] dark:border-border-default dark:bg-surface-raised">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-fg-default">
                          Quiz outcomes
                        </p>
                        <p className="mt-1 text-xs text-fg-muted">
                          Tie this quiz and its questions to course learning outcomes.
                        </p>
                      </div>
                      {aiConfigured ? (
                        <button
                          type="button"
                          onClick={() => void onSuggestOutcomeLinks()}
                          disabled={qeSuggestOutcomesBusy || questionsSaving}
                          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-accent-fg shadow-sm motion-safe:transition-[background-color,color,border-color] hover:border-indigo-300 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200 dark:hover:bg-indigo-950/70"
                        >
                          {qeSuggestOutcomesBusy ? (
                            <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
                          ) : (
                            <Sparkles className="h-4 w-4" aria-hidden />
                          )}
                          {qeSuggestOutcomesBusy ? 'Suggesting…' : 'Suggest with AI'}
                        </button>
                      ) : null}
                    </div>
                    {qeSuggestOutcomesError ? (
                      <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
                        {qeSuggestOutcomesError}
                      </p>
                    ) : null}
                    <div className="mt-3 border-t border-border-subtle pt-3 dark:border-border-subtle">
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-fg-muted">
                        Whole quiz
                      </p>
                      <OutcomeLinksEditor
                        courseCode={courseCode}
                        itemId={itemId}
                        targetKind="quiz"
                        disabled={questionsSaving}
                        variant="compact"
                        outcomes={qeOutcomes}
                        outcomesLoading={qeOutcomesLoading}
                        outcomesError={qeOutcomesError}
                        onOutcomesChange={() => reloadQeOutcomes({ silent: true })}
                        hideHeaderHint
                        emptyLabel="No whole-quiz outcome links yet."
                      />
                    </div>
                  </div>
                ) : null}

                <div className="rounded-xl border border-slate-200/90 bg-surface-raised p-4 shadow-sm shadow-slate-900/[0.03] dark:border-border-default dark:bg-surface-raised">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-fg-default">Is adaptive</p>
                      <p className="mt-1 text-xs text-fg-muted">
                        When on, the quiz does not use a fixed question list. Instead it picks one question at a
                        time based on how the learner answered the previous one, using the course items and
                        instructions you choose below.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={qeAdaptiveOn}
                      disabled={questionsSaving}
                      onClick={() => {
                        const next = !qeAdaptiveOn
                        setQeAdaptiveOn(next)
                        if (next) {
                          setQuestionsDraft([])
                        } else {
                          setQuestionsDraft(questions.map((q) => ({ ...q, choices: [...q.choices] })))
                        }
                      }}
                      className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full motion-safe:transition-colors disabled:opacity-50 ${ qeAdaptiveOn ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-neutral-600' }`}
                    >
                      <span
                        className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface-raised shadow motion-safe:transition-colors ${ qeAdaptiveOn ? 'start-5' : 'start-0.5' }`}
                      />
                    </button>
                  </div>
                </div>

                {qeAdaptiveOn ? (
                  <div className="space-y-4">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-fg-muted" htmlFor="adaptive-delivery-mode">
                        Adaptive delivery
                      </label>
                      <select
                        id="adaptive-delivery-mode"
                        value={qeAdaptiveDeliveryMode}
                        disabled={questionsSaving}
                        onChange={(e) => setQeAdaptiveDeliveryMode(e.target.value === 'cat' ? 'cat' : 'ai')}
                        className="w-full max-w-md rounded-xl border border-border-default bg-surface-raised px-2 py-1.5 text-sm text-fg-default focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30 disabled:opacity-60"
                      >
                        <option value="ai">AI-generated</option>
                        <option value="cat" disabled={!courseQuestionBankEnabled}>
                          IRT pool — computerized adaptive (CAT)
                        </option>
                      </select>
                      {!courseQuestionBankEnabled ? (
                        <p className="mt-1 text-xs text-amber-800">
                          Turn on the question bank in course features to enable CAT. CAT also needs a single pool
                          configured for this quiz via question bank delivery.
                        </p>
                      ) : null}
                    </div>
                    {qeAdaptiveDeliveryMode === 'ai' ? (
                      <div>
                        <p className="mb-2 text-xs font-medium text-fg-muted">Reference course items</p>
                        <p className="mb-2 text-xs text-fg-muted">
                          Select pages, assignments, or other quizzes whose text the AI should use when generating
                          questions.
                        </p>
                        <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-border-default bg-surface-raised p-2">
                          {structureItems.filter(
                            (it) =>
                              (it.kind === 'content_page' || it.kind === 'assignment' || it.kind === 'quiz') &&
                              it.id !== itemId,
                          ).length === 0 ? (
                            <p className="px-2 py-3 text-xs text-fg-muted">No linkable items found in this course.</p>
                          ) : (
                            structureItems
                              .filter(
                                (it) =>
                                  (it.kind === 'content_page' || it.kind === 'assignment' || it.kind === 'quiz') &&
                                  it.id !== itemId,
                              )
                              .map((it) => (
                                <label
                                  key={it.id}
                                  className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-2 text-sm text-fg-default hover:bg-surface-base"
                                >
                                  <input
                                    type="checkbox"
                                    checked={qeAdaptiveSources.includes(it.id)}
                                    onChange={() => {
                                      setQeAdaptiveSources((prev) =>
                                        prev.includes(it.id) ? prev.filter((x) => x !== it.id) : [...prev, it.id],
                                      )
                                    }}
                                    className="mt-0.5 rounded border-border-strong text-accent-fg focus:ring-indigo-500/30"
                                  />
                                  <span className="min-w-0">
                                    <span className="font-medium">{it.title || 'Untitled'}</span>
                                    <span className="ms-2 text-xs text-fg-muted">({structureKindLabel(it.kind)})</span>
                                  </span>
                                </label>
                              ))
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="rounded-xl border border-border-default bg-surface-raised p-3 text-xs text-fg-muted">
                        CAT mode serves calibrated multiple-choice or true/false items from your pool (exactly one pool
                        row on this quiz). Set <span className="font-medium">IRT_CAT_MODE_ENABLED=1</span> on the server
                        before learners can take a CAT attempt.
                      </p>
                    )}
                    {qeAdaptiveDeliveryMode === 'ai' ? (
                      <>
                        <div>
                          <label
                            className="mb-1 block text-xs font-medium text-fg-muted"
                            htmlFor="adaptive-system-prompt"
                          >
                            System prompt
                          </label>
                          <textarea
                            id="adaptive-system-prompt"
                            value={qeAdaptivePrompt}
                            onChange={(e) => setQeAdaptivePrompt(e.target.value)}
                            disabled={questionsSaving}
                            rows={5}
                            placeholder="Instructions for the AI (tone, difficulty, topics to emphasize or avoid)…"
                            className="w-full rounded-xl border border-border-default px-3 py-2 text-sm text-fg-default placeholder:text-fg-subtle focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30 disabled:opacity-60"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-fg-muted" htmlFor="adaptive-q-count">
                            Number of questions
                          </label>
                          <input
                            id="adaptive-q-count"
                            type="number"
                            min={1}
                            max={30}
                            value={qeAdaptiveQuestionCount}
                            onChange={(e) => setQeAdaptiveQuestionCount(Number(e.target.value))}
                            disabled={questionsSaving}
                            className="w-full max-w-[8rem] rounded-xl border border-border-default px-2 py-1.5 text-sm text-fg-default focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30 disabled:opacity-60"
                          />
                          <p className="mt-1 text-xs text-fg-muted">Between 1 and 30 per attempt.</p>
                        </div>
                      </>
                    ) : (
                      <div>
                        <label
                          className="mb-1 block text-xs font-medium text-fg-muted"
                          htmlFor="adaptive-q-count-cat"
                        >
                          Number of questions
                        </label>
                        <input
                          id="adaptive-q-count-cat"
                          type="number"
                          min={1}
                          max={30}
                          value={qeAdaptiveQuestionCount}
                          onChange={(e) => setQeAdaptiveQuestionCount(Number(e.target.value))}
                          disabled={questionsSaving}
                          className="w-full max-w-[8rem] rounded-xl border border-border-default px-2 py-1.5 text-sm text-fg-default focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30 disabled:opacity-60"
                        />
                        <p className="mt-1 text-xs text-fg-muted">How many pool items to administer per attempt.</p>
                      </div>
                    )}
                  </div>
                ) : null}

                {!qeAdaptiveOn
                  ? questionsDraft.map((q, index) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-200/90 bg-surface-raised p-5 shadow-sm shadow-slate-900/[0.03]"
                  >
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                        Question {index + 1}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setQuestionsDraft((prev) => prev.filter((it) => it.id !== q.id))
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-700 transition-[background-color,color,border-color] hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden />
                        Remove
                      </button>
                    </div>
                    <div className="space-y-3">
                      <textarea
                        value={q.prompt}
                        onChange={(e) =>
                          setQuestionsDraft((prev) =>
                            prev.map((it) => (it.id === q.id ? { ...it, prompt: e.target.value } : it)),
                          )
                        }
                        rows={2}
                        placeholder="Enter question prompt"
                        className="w-full rounded-xl border border-border-default px-2 py-1.5 text-sm text-fg-default focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
                      />
                      <div className="max-w-sm">
                        <QuestionTypeDropdown
                          value={q.questionType}
                          onChange={(nextType) => {
                            setQuestionsDraft((prev) =>
                              prev.map((it) =>
                                it.id === q.id
                                  ? {
                                      ...it,
                                      questionType: nextType,
                                      choices:
                                        nextType === 'multiple_choice'
                                          ? it.choices.length > 0
                                            ? it.choices
                                            : ['', '', '', '']
                                          : nextType === 'true_false'
                                            ? ['True', 'False']
                                            : [],
                                      correctChoiceIndex:
                                        nextType === 'multiple_choice' || nextType === 'true_false'
                                          ? it.correctChoiceIndex
                                          : null,
                                      typeConfig:
                                        it.questionType === nextType
                                          ? (it.typeConfig ?? {})
                                          : defaultTypeConfigFor(nextType),
                                    }
                                  : it,
                              ),
                            )
                          }}
                        />
                      </div>
                    </div>
                    {(q.questionType === 'multiple_choice' || q.questionType === 'true_false') && (
                      <div className="mt-5 space-y-4">
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-fg-default">Choices</p>
                          <p className="text-xs text-fg-muted">
                            {q.allowAnyAnswer
                              ? 'Any choice earns the full points for this question. Learners are graded on participation.'
                              : 'Use the circle to mark the correct answer (optional).'}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg bg-slate-50/90 px-3 py-2.5 text-xs text-fg-muted">
                          <label className="inline-flex cursor-pointer items-center gap-2">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={q.multipleAnswer}
                              onClick={() =>
                                setQuestionsDraft((prev) =>
                                  prev.map((it) =>
                                    it.id === q.id ? { ...it, multipleAnswer: !it.multipleAnswer } : it,
                                  ),
                                )
                              }
                              className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${ q.multipleAnswer ? 'bg-indigo-500' : 'bg-slate-300' }`}
                            >
                              <span
                                className={`absolute top-0.5 h-4 w-4 rounded-full bg-surface-raised transition-colors ${ q.multipleAnswer ? 'start-4.5' : 'start-0.5' }`}
                              />
                            </button>
                            Multiple answer
                          </label>
                          <label className="inline-flex cursor-pointer items-center gap-2">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={q.answerWithImage}
                              onClick={() =>
                                setQuestionsDraft((prev) =>
                                  prev.map((it) =>
                                    it.id === q.id ? { ...it, answerWithImage: !it.answerWithImage } : it,
                                  ),
                                )
                              }
                              className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${ q.answerWithImage ? 'bg-indigo-500' : 'bg-slate-300' }`}
                            >
                              <span
                                className={`absolute top-0.5 h-4 w-4 rounded-full bg-surface-raised transition-colors ${ q.answerWithImage ? 'start-4.5' : 'start-0.5' }`}
                              />
                            </button>
                            Answer with image
                          </label>
                          <label className="inline-flex cursor-pointer items-center gap-2">
                            <Switch
                              checked={q.allowAnyAnswer}
                              onCheckedChange={(next) =>
                                setQuestionsDraft((prev) =>
                                  prev.map((it) =>
                                    it.id === q.id ? setQuestionAllowAnyAnswer(it, next) : it,
                                  ),
                                )
                              }
                            />
                            Allow any answer
                          </label>
                        </div>
                        <div className="space-y-2">
                          {q.choices.map((choice, choiceIdx) => (
                            <div
                              key={`${q.id}-choice-${choiceIdx}`}
                              className="group flex items-center gap-2 rounded-lg border border-transparent py-0.5 ps-0.5 pe-1 motion-safe:transition-colors hover:border-border-subtle hover:bg-slate-50/60"
                            >
                              <button
                                type="button"
                                aria-label={
                                  q.allowAnyAnswer
                                    ? `Option ${choiceIdx + 1} is not a keyed answer`
                                    : `Mark option ${choiceIdx + 1} as correct`
                                }
                                aria-pressed={!q.allowAnyAnswer && q.correctChoiceIndex === choiceIdx}
                                disabled={q.allowAnyAnswer}
                                onClick={() =>
                                  setQuestionsDraft((prev) =>
                                    prev.map((it) => {
                                      if (it.id !== q.id || it.allowAnyAnswer) return it
                                      return {
                                        ...it,
                                        correctChoiceIndex:
                                          it.correctChoiceIndex === choiceIdx ? null : choiceIdx,
                                      }
                                    }),
                                  )
                                }
                                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border-default bg-surface-raised text-fg-muted transition-[background-color,color,border-color] hover:border-border-strong disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <span
                                  className={`h-3 w-3 rounded-full ${ !q.allowAnyAnswer && q.correctChoiceIndex === choiceIdx ? 'bg-accent-solid' : 'bg-transparent' }`}
                                />
                              </button>
                              <input
                                type="text"
                                value={choice}
                                onChange={(e) =>
                                  setQuestionsDraft((prev) =>
                                    prev.map((it) =>
                                      it.id === q.id
                                        ? {
                                            ...it,
                                            choices: it.choices.map((c, i) =>
                                              i === choiceIdx ? e.target.value : c,
                                            ),
                                          }
                                        : it,
                                    ),
                                  )
                                }
                                placeholder={`Choice ${choiceIdx + 1}`}
                                className="min-w-0 flex-1 rounded-lg border border-border-default bg-surface-raised px-2 py-1.5 text-sm text-fg-default focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
                              />
                              <button
                                type="button"
                                disabled={q.choices.length <= 1}
                                onClick={() =>
                                  setQuestionsDraft((prev) =>
                                    prev.map((it) => {
                                      if (it.id !== q.id) return it
                                      if (it.choices.length <= 1) return it
                                      const nextChoices = it.choices.filter((_, i) => i !== choiceIdx)
                                      let nextCorrect = it.correctChoiceIndex
                                      if (nextCorrect === choiceIdx) nextCorrect = null
                                      else if (
                                        nextCorrect != null &&
                                        typeof nextCorrect === 'number' &&
                                        nextCorrect > choiceIdx
                                      ) {
                                        nextCorrect = nextCorrect - 1
                                      }
                                      return {
                                        ...it,
                                        choices: nextChoices,
                                        correctChoiceIndex: nextCorrect,
                                      }
                                    }),
                                  )
                                }
                                aria-label={`Delete choice ${choiceIdx + 1}`}
                                title={
                                  q.choices.length <= 1 ? 'At least one choice is required' : 'Delete option'
                                }
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-fg-subtle opacity-0 transition-[opacity,background-color,color,border-color] hover:bg-rose-50 hover:text-rose-700 focus-visible:opacity-100 enabled:group-hover:opacity-100 enabled:group-focus-within:opacity-100 disabled:invisible disabled:pointer-events-none"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden />
                              </button>
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setQuestionsDraft((prev) =>
                              prev.map((it) =>
                                it.id === q.id ? { ...it, choices: [...it.choices, ''] } : it,
                              ),
                            )
                          }
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent-fg transition-[background-color,color,border-color] hover:text-accent-fg"
                        >
                          <Plus className="h-4 w-4" aria-hidden />
                          Add option
                        </button>
                      </div>
                    )}
                    {q.questionType === 'fill_in_blank' && (
                      <p className="mt-3 text-xs text-fg-muted">
                        Learners provide text for blanks. Add guidance in the question prompt.
                      </p>
                    )}
                    {(q.questionType === 'essay' || q.questionType === 'short_answer') && (
                      <p className="mt-3 text-xs text-fg-muted">
                        Open-response question type. No answer choices are shown to learners.
                      </p>
                    )}
                    {q.questionType === 'ordering' && (
                      <div className="mt-4 space-y-2">
                        <p className="text-sm font-medium text-fg-default">Ordering items</p>
                        {(
                          Array.isArray(q.typeConfig?.items)
                            ? q.typeConfig.items.map((x) => String(x))
                            : []
                        ).map((item, itemIdx) => (
                          <div key={`${q.id}-ordering-${itemIdx}`} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={item}
                              onChange={(e) =>
                                setQuestionsDraft((prev) =>
                                  prev.map((it) => {
                                    if (it.id !== q.id) return it
                                    const items = Array.isArray(it.typeConfig?.items)
                                      ? it.typeConfig.items.map((x) => String(x))
                                      : []
                                    const nextItems = items.map((x, i) => (i === itemIdx ? e.target.value : x))
                                    return { ...it, typeConfig: { ...(it.typeConfig ?? {}), items: nextItems } }
                                  }),
                                )
                              }
                              placeholder={`Ordering item ${itemIdx + 1}`}
                              className="min-w-0 flex-1 rounded-lg border border-border-default bg-surface-raised px-2 py-1.5 text-sm text-fg-default focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setQuestionsDraft((prev) =>
                                  prev.map((it) => {
                                    if (it.id !== q.id) return it
                                    const items = Array.isArray(it.typeConfig?.items)
                                      ? it.typeConfig.items.map((x) => String(x))
                                      : []
                                    const nextItems = items.filter((_, i) => i !== itemIdx)
                                    return { ...it, typeConfig: { ...(it.typeConfig ?? {}), items: nextItems } }
                                  }),
                                )
                              }
                              className="rounded-lg border border-border-default px-2 py-1 text-xs text-fg-muted hover:bg-surface-base"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            setQuestionsDraft((prev) =>
                              prev.map((it) => {
                                if (it.id !== q.id) return it
                                const items = Array.isArray(it.typeConfig?.items)
                                  ? it.typeConfig.items.map((x) => String(x))
                                  : []
                                return {
                                  ...it,
                                  typeConfig: { ...(it.typeConfig ?? {}), items: [...items, ''] },
                                }
                              }),
                            )
                          }
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent-fg transition-[background-color,color,border-color] hover:text-accent-fg"
                        >
                          <Plus className="h-4 w-4" aria-hidden />
                          Add ordering item
                        </button>
                      </div>
                    )}
                    {q.questionType === 'numeric' && (
                      <div className="mt-4 grid gap-3 md:grid-cols-3">
                        <label className="text-xs text-fg-muted">
                          Correct value
                          <input
                            type="number"
                            step="any"
                            value={String((q.typeConfig?.correct as number | undefined) ?? '')}
                            onChange={(e) =>
                              setQuestionsDraft((prev) =>
                                prev.map((it) =>
                                  it.id === q.id
                                    ? {
                                        ...it,
                                        typeConfig: {
                                          ...(it.typeConfig ?? {}),
                                          correct:
                                            e.target.value.trim() === '' ? undefined : Number(e.target.value),
                                        },
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-border-default px-3 py-2 text-sm"
                          />
                        </label>
                        <label className="text-xs text-fg-muted">
                          Tolerance (+/-)
                          <input
                            type="number"
                            step="any"
                            value={String((q.typeConfig?.toleranceAbs as number | undefined) ?? '')}
                            onChange={(e) =>
                              setQuestionsDraft((prev) =>
                                prev.map((it) =>
                                  it.id === q.id
                                    ? {
                                        ...it,
                                        typeConfig: {
                                          ...(it.typeConfig ?? {}),
                                          toleranceAbs:
                                            e.target.value.trim() === '' ? undefined : Number(e.target.value),
                                        },
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-border-default px-3 py-2 text-sm"
                          />
                        </label>
                        <label className="text-xs text-fg-muted">
                          Unit (optional)
                          <input
                            type="text"
                            value={String((q.typeConfig?.unit as string | undefined) ?? '')}
                            onChange={(e) =>
                              setQuestionsDraft((prev) =>
                                prev.map((it) =>
                                  it.id === q.id
                                    ? {
                                        ...it,
                                        typeConfig: { ...(it.typeConfig ?? {}), unit: e.target.value },
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-border-default px-3 py-2 text-sm"
                          />
                        </label>
                      </div>
                    )}
                    {q.questionType === 'code' && (
                      <div className="mt-4 space-y-3">
                        <label className="block text-xs text-fg-muted">
                          Language
                          <input
                            type="text"
                            value={String((q.typeConfig?.language as string | undefined) ?? 'javascript')}
                            onChange={(e) =>
                              setQuestionsDraft((prev) =>
                                prev.map((it) =>
                                  it.id === q.id
                                    ? {
                                        ...it,
                                        typeConfig: { ...(it.typeConfig ?? {}), language: e.target.value },
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 w-full max-w-xs rounded-lg border border-border-default px-3 py-2 text-sm"
                          />
                        </label>
                        <label className="block text-xs text-fg-muted">
                          Starter code (optional)
                          <textarea
                            rows={6}
                            value={String((q.typeConfig?.starterCode as string | undefined) ?? '')}
                            onChange={(e) =>
                              setQuestionsDraft((prev) =>
                                prev.map((it) =>
                                  it.id === q.id
                                    ? {
                                        ...it,
                                        typeConfig: { ...(it.typeConfig ?? {}), starterCode: e.target.value },
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 w-full resize-y rounded-lg border border-border-default px-3 py-2 font-mono text-sm"
                          />
                        </label>
                        <div className="rounded-lg border border-border-default bg-surface-base p-3">
                          <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">Test cases</p>
                          <div className="mt-2 space-y-3">
                            {(Array.isArray(q.typeConfig?.testCases) ? q.typeConfig.testCases : []).map((tc, tcIdx) => {
                              const t = tc as {
                                input?: string
                                expectedOutput?: string
                                isHidden?: boolean
                                timeLimitMs?: number
                                memoryLimitKb?: number
                              }
                              return (
                                <div key={`${q.id}-code-tc-${tcIdx}`} className="rounded-md border border-border-default bg-surface-raised p-2">
                                  <div className="grid gap-2 md:grid-cols-2">
                                    <label className="text-xs text-fg-muted">
                                      Input
                                      <textarea
                                        rows={3}
                                        value={t.input ?? ''}
                                        onChange={(e) =>
                                          setQuestionsDraft((prev) =>
                                            prev.map((it) => {
                                              if (it.id !== q.id) return it
                                              const testCases = (
                                                Array.isArray(it.typeConfig?.testCases) ? it.typeConfig.testCases : []
                                              ).map((x) => ({ ...(x as Record<string, unknown>) }))
                                              testCases[tcIdx] = { ...(testCases[tcIdx] ?? {}), input: e.target.value }
                                              return { ...it, typeConfig: { ...(it.typeConfig ?? {}), testCases } }
                                            }),
                                          )
                                        }
                                        className="mt-1 w-full resize-y rounded-lg border border-border-default px-2 py-1.5 font-mono text-xs"
                                      />
                                    </label>
                                    <label className="text-xs text-fg-muted">
                                      Expected output
                                      <textarea
                                        rows={3}
                                        value={t.expectedOutput ?? ''}
                                        onChange={(e) =>
                                          setQuestionsDraft((prev) =>
                                            prev.map((it) => {
                                              if (it.id !== q.id) return it
                                              const testCases = (
                                                Array.isArray(it.typeConfig?.testCases) ? it.typeConfig.testCases : []
                                              ).map((x) => ({ ...(x as Record<string, unknown>) }))
                                              testCases[tcIdx] = { ...(testCases[tcIdx] ?? {}), expectedOutput: e.target.value }
                                              return { ...it, typeConfig: { ...(it.typeConfig ?? {}), testCases } }
                                            }),
                                          )
                                        }
                                        className="mt-1 w-full resize-y rounded-lg border border-border-default px-2 py-1.5 font-mono text-xs"
                                      />
                                    </label>
                                  </div>
                                  <div className="mt-2 grid gap-2 md:grid-cols-3">
                                    <label className="inline-flex items-center gap-2 text-xs text-fg-muted">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(t.isHidden)}
                                        onChange={(e) =>
                                          setQuestionsDraft((prev) =>
                                            prev.map((it) => {
                                              if (it.id !== q.id) return it
                                              const testCases = (
                                                Array.isArray(it.typeConfig?.testCases) ? it.typeConfig.testCases : []
                                              ).map((x) => ({ ...(x as Record<string, unknown>) }))
                                              testCases[tcIdx] = { ...(testCases[tcIdx] ?? {}), isHidden: e.target.checked }
                                              return { ...it, typeConfig: { ...(it.typeConfig ?? {}), testCases } }
                                            }),
                                          )
                                        }
                                      />
                                      Hidden
                                    </label>
                                    <label className="text-xs text-fg-muted">
                                      Time limit (ms)
                                      <input
                                        type="number"
                                        min={100}
                                        value={String(t.timeLimitMs ?? 2000)}
                                        onChange={(e) =>
                                          setQuestionsDraft((prev) =>
                                            prev.map((it) => {
                                              if (it.id !== q.id) return it
                                              const testCases = (
                                                Array.isArray(it.typeConfig?.testCases) ? it.typeConfig.testCases : []
                                              ).map((x) => ({ ...(x as Record<string, unknown>) }))
                                              testCases[tcIdx] = {
                                                ...(testCases[tcIdx] ?? {}),
                                                timeLimitMs: Number(e.target.value) || 2000,
                                              }
                                              return { ...it, typeConfig: { ...(it.typeConfig ?? {}), testCases } }
                                            }),
                                          )
                                        }
                                        className="mt-1 w-full rounded-lg border border-border-default px-2 py-1.5 text-xs"
                                      />
                                    </label>
                                    <label className="text-xs text-fg-muted">
                                      Memory (KB)
                                      <input
                                        type="number"
                                        min={1024}
                                        value={String(t.memoryLimitKb ?? 262144)}
                                        onChange={(e) =>
                                          setQuestionsDraft((prev) =>
                                            prev.map((it) => {
                                              if (it.id !== q.id) return it
                                              const testCases = (
                                                Array.isArray(it.typeConfig?.testCases) ? it.typeConfig.testCases : []
                                              ).map((x) => ({ ...(x as Record<string, unknown>) }))
                                              testCases[tcIdx] = {
                                                ...(testCases[tcIdx] ?? {}),
                                                memoryLimitKb: Number(e.target.value) || 262144,
                                              }
                                              return { ...it, typeConfig: { ...(it.typeConfig ?? {}), testCases } }
                                            }),
                                          )
                                        }
                                        className="mt-1 w-full rounded-lg border border-border-default px-2 py-1.5 text-xs"
                                      />
                                    </label>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setQuestionsDraft((prev) =>
                                prev.map((it) => {
                                  if (it.id !== q.id) return it
                                  const testCases = (Array.isArray(it.typeConfig?.testCases) ? it.typeConfig.testCases : []).map(
                                    (x) => ({ ...(x as Record<string, unknown>) }),
                                  )
                                  testCases.push({
                                    input: '',
                                    expectedOutput: '',
                                    isHidden: false,
                                    timeLimitMs: 2000,
                                    memoryLimitKb: 262144,
                                  })
                                  return { ...it, typeConfig: { ...(it.typeConfig ?? {}), testCases } }
                                }),
                              )
                            }
                            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface-raised px-3 py-1.5 text-xs font-medium text-fg-muted hover:bg-surface-sunken"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden />
                            Add test case
                          </button>
                        </div>
                      </div>
                    )}
                    {q.questionType === 'matching' && (
                      <div className="mt-4 space-y-2">
                        <p className="text-sm font-medium text-fg-default">Matching pairs</p>
                        {(Array.isArray(q.typeConfig?.pairs) ? q.typeConfig.pairs : []).map((pair, pairIdx) => {
                          const p = pair as { left?: string; right?: string; leftId?: string; rightId?: string }
                          return (
                            <div key={`${q.id}-pair-${pairIdx}`} className="grid gap-2 md:grid-cols-2">
                              <input
                                type="text"
                                value={p.left ?? ''}
                                onChange={(e) =>
                                  setQuestionsDraft((prev) =>
                                    prev.map((it) => {
                                      if (it.id !== q.id) return it
                                      const pairs = (Array.isArray(it.typeConfig?.pairs) ? it.typeConfig.pairs : []).map(
                                        (x) => ({ ...(x as Record<string, unknown>) }),
                                      )
                                      const existing = pairs[pairIdx] ?? {}
                                      pairs[pairIdx] = { ...existing, left: e.target.value }
                                      return { ...it, typeConfig: { ...(it.typeConfig ?? {}), pairs } }
                                    }),
                                  )
                                }
                                placeholder={`Left item ${pairIdx + 1}`}
                                className="rounded-lg border border-border-default bg-surface-raised px-3 py-2 text-sm"
                              />
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={p.right ?? ''}
                                  onChange={(e) =>
                                    setQuestionsDraft((prev) =>
                                      prev.map((it) => {
                                        if (it.id !== q.id) return it
                                        const pairs = (Array.isArray(it.typeConfig?.pairs) ? it.typeConfig.pairs : []).map(
                                          (x) => ({ ...(x as Record<string, unknown>) }),
                                        )
                                        const existing = pairs[pairIdx] ?? {}
                                        pairs[pairIdx] = { ...existing, right: e.target.value }
                                        return { ...it, typeConfig: { ...(it.typeConfig ?? {}), pairs } }
                                      }),
                                    )
                                  }
                                  placeholder={`Right item ${pairIdx + 1}`}
                                  className="min-w-0 flex-1 rounded-lg border border-border-default bg-surface-raised px-3 py-2 text-sm"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setQuestionsDraft((prev) =>
                                      prev.map((it) => {
                                        if (it.id !== q.id) return it
                                        const pairs = (Array.isArray(it.typeConfig?.pairs) ? it.typeConfig.pairs : []).filter(
                                          (_, i) => i !== pairIdx,
                                        )
                                        return { ...it, typeConfig: { ...(it.typeConfig ?? {}), pairs } }
                                      }),
                                    )
                                  }
                                  className="rounded-lg border border-border-default px-2 py-1 text-xs text-fg-muted hover:bg-surface-base"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          )
                        })}
                        <button
                          type="button"
                          onClick={() =>
                            setQuestionsDraft((prev) =>
                              prev.map((it) => {
                                if (it.id !== q.id) return it
                                const pairs = Array.isArray(it.typeConfig?.pairs) ? [...it.typeConfig.pairs] : []
                                const n = pairs.length + 1
                                pairs.push({
                                  leftId: `left-${n}`,
                                  rightId: `right-${n}`,
                                  left: '',
                                  right: '',
                                })
                                return { ...it, typeConfig: { ...(it.typeConfig ?? {}), pairs } }
                              }),
                            )
                          }
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent-fg transition-[background-color,color,border-color] hover:text-accent-fg"
                        >
                          <Plus className="h-4 w-4" aria-hidden />
                          Add pair
                        </button>
                      </div>
                    )}
                    {q.questionType === 'formula' && (
                      <div className="mt-4 grid gap-3 md:grid-cols-2">
                        <label className="text-xs text-fg-muted">
                          Correct LaTeX answer
                          <input
                            type="text"
                            value={String((q.typeConfig?.latexAnswer as string | undefined) ?? '')}
                            onChange={(e) =>
                              setQuestionsDraft((prev) =>
                                prev.map((it) =>
                                  it.id === q.id
                                    ? {
                                        ...it,
                                        typeConfig: { ...(it.typeConfig ?? {}), latexAnswer: e.target.value },
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-border-default px-3 py-2 text-sm"
                          />
                        </label>
                        <label className="text-xs text-fg-muted">
                          Equivalent forms (comma-separated)
                          <input
                            type="text"
                            value={Array.isArray(q.typeConfig?.equivalences) ? q.typeConfig.equivalences.join(', ') : ''}
                            onChange={(e) =>
                              setQuestionsDraft((prev) =>
                                prev.map((it) =>
                                  it.id === q.id
                                    ? {
                                        ...it,
                                        typeConfig: {
                                          ...(it.typeConfig ?? {}),
                                          equivalences: e.target.value
                                            .split(',')
                                            .map((x) => x.trim())
                                            .filter((x) => x.length > 0),
                                        },
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-border-default px-3 py-2 text-sm"
                          />
                        </label>
                      </div>
                    )}
                    {q.questionType === 'hotspot' && (
                      <div className="mt-4 space-y-3">
                        <label className="block text-xs text-fg-muted">
                          Image URL
                          <input
                            type="url"
                            value={String((q.typeConfig?.imageUrl as string | undefined) ?? '')}
                            onChange={(e) =>
                              setQuestionsDraft((prev) =>
                                prev.map((it) =>
                                  it.id === q.id
                                    ? { ...it, typeConfig: { ...(it.typeConfig ?? {}), imageUrl: e.target.value } }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-border-default px-3 py-2 text-sm"
                          />
                        </label>
                        <p className="text-xs text-fg-muted">
                          Region editor is coordinate-based in this pass via JSON metadata.
                        </p>
                      </div>
                    )}
                    {q.questionType === 'file_upload' && (
                      <div className="mt-4 grid gap-3 md:grid-cols-2">
                        <label className="text-xs text-fg-muted">
                          Max file size (MB)
                          <input
                            type="number"
                            min={1}
                            value={String((q.typeConfig?.maxMb as number | undefined) ?? 50)}
                            onChange={(e) =>
                              setQuestionsDraft((prev) =>
                                prev.map((it) =>
                                  it.id === q.id
                                    ? {
                                        ...it,
                                        typeConfig: { ...(it.typeConfig ?? {}), maxMb: Number(e.target.value) || 50 },
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-border-default px-3 py-2 text-sm"
                          />
                        </label>
                        <label className="text-xs text-fg-muted">
                          Allowed MIME types (comma-separated)
                          <input
                            type="text"
                            value={
                              Array.isArray(q.typeConfig?.allowedMimeTypes)
                                ? q.typeConfig.allowedMimeTypes.join(', ')
                                : ''
                            }
                            onChange={(e) =>
                              setQuestionsDraft((prev) =>
                                prev.map((it) =>
                                  it.id === q.id
                                    ? {
                                        ...it,
                                        typeConfig: {
                                          ...(it.typeConfig ?? {}),
                                          allowedMimeTypes: e.target.value
                                            .split(',')
                                            .map((x) => x.trim())
                                            .filter((x) => x.length > 0),
                                        },
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-border-default px-3 py-2 text-sm"
                          />
                        </label>
                      </div>
                    )}
                    {q.questionType === 'audio_response' && (
                      <div className="mt-4">
                        <label className="text-xs text-fg-muted">
                          Max duration (seconds)
                          <input
                            type="number"
                            min={10}
                            value={String((q.typeConfig?.maxDurationS as number | undefined) ?? 300)}
                            onChange={(e) =>
                              setQuestionsDraft((prev) =>
                                prev.map((it) =>
                                  it.id === q.id
                                    ? {
                                        ...it,
                                        typeConfig: {
                                          ...(it.typeConfig ?? {}),
                                          maxDurationS: Number(e.target.value) || 300,
                                        },
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 w-full max-w-xs rounded-lg border border-border-default px-3 py-2 text-sm"
                          />
                        </label>
                      </div>
                    )}
                    {q.questionType === 'video_response' && (
                      <div className="mt-4 grid gap-3 md:grid-cols-2">
                        <label className="text-xs text-fg-muted">
                          Max duration (seconds)
                          <input
                            type="number"
                            min={10}
                            value={String((q.typeConfig?.maxDurationS as number | undefined) ?? 600)}
                            onChange={(e) =>
                              setQuestionsDraft((prev) =>
                                prev.map((it) =>
                                  it.id === q.id
                                    ? {
                                        ...it,
                                        typeConfig: {
                                          ...(it.typeConfig ?? {}),
                                          maxDurationS: Number(e.target.value) || 600,
                                        },
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-border-default px-3 py-2 text-sm"
                          />
                        </label>
                        <label className="text-xs text-fg-muted">
                          Max upload size (MB)
                          <input
                            type="number"
                            min={1}
                            value={String((q.typeConfig?.maxMb as number | undefined) ?? 200)}
                            onChange={(e) =>
                              setQuestionsDraft((prev) =>
                                prev.map((it) =>
                                  it.id === q.id
                                    ? {
                                        ...it,
                                        typeConfig: { ...(it.typeConfig ?? {}), maxMb: Number(e.target.value) || 200 },
                                      }
                                    : it,
                                ),
                              )
                            }
                            className="mt-1 w-full rounded-lg border border-border-default px-3 py-2 text-sm"
                          />
                        </label>
                      </div>
                    )}
                    <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-border-subtle pt-4">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-fg-muted">
                        <input
                          type="checkbox"
                          checked={q.required}
                          onChange={(e) =>
                            setQuestionsDraft((prev) =>
                              prev.map((it) => (it.id === q.id ? { ...it, required: e.target.checked } : it)),
                            )
                          }
                          className="rounded border-border-strong text-accent-fg focus:ring-indigo-500/30"
                        />
                        Required
                      </label>
                    </div>
                    {courseCode && itemId && qeOutcomes.length > 0 ? (
                      <div className="mt-4 space-y-2 border-t border-border-subtle pt-4 dark:border-border-subtle">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                            Outcomes
                          </p>
                          <p className="mt-1 text-xs text-fg-subtle">
                            Link this question to one or more learning outcomes.
                          </p>
                        </div>
                        <OutcomeLinksEditor
                          courseCode={courseCode}
                          itemId={itemId}
                          targetKind="quiz_question"
                          quizQuestionId={q.id}
                          disabled={questionsSaving}
                          variant="compact"
                          outcomes={qeOutcomes}
                          outcomesLoading={qeOutcomesLoading}
                          outcomesError={qeOutcomesError}
                          onOutcomesChange={() => reloadQeOutcomes({ silent: true })}
                          hideHeaderHint
                          linkDisabledReason={
                            savedQuestionIds.has(q.id)
                              ? null
                              : 'Save questions to link outcomes.'
                          }
                          emptyLabel="No outcomes linked to this question."
                        />
                      </div>
                    ) : null}
                  </div>
                ))
                : null}

              {!qeAdaptiveOn ? (
                <>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQuestionsDraft((prev) => [...prev, makeQuestion()])}
                      className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface-raised px-4 py-2.5 text-sm font-semibold text-fg-default shadow-sm transition-[background-color,color,border-color] hover:bg-surface-base"
                    >
                      <Plus className="h-4 w-4" />
                      Add question
                    </button>
                    <ImportQuestionsMenu
                      buttonRef={importButtonRef}
                      onMarkdown={openImportFromMarkdown}
                      onQuestionBank={openImportFromBank}
                    />
                  </div>
                </>
              ) : null}
              {questionsError && (
                <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {questionsError}
                </p>
              )}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border-default bg-surface-raised px-4 py-3 dark:border-border-default dark:bg-surface-raised">
              <button
                type="button"
                onClick={() => setQuestionsOpen(false)}
                disabled={questionsSaving}
                className="rounded-xl px-3 py-2 text-sm font-medium text-fg-muted hover:bg-surface-sunken disabled:opacity-50 dark:text-fg-muted dark:hover:bg-surface-overlay"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void saveQuestions()}
                disabled={questionsSaving}
                className="rounded-xl bg-accent-solid px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
              >
                {questionsSaving ? 'Saving…' : 'Save questions'}
              </button>
            </div>
          </div>
        </div>
      )}
      {courseCode && itemId ? (
        <SuggestQuizOutcomeLinksModal
          open={qeSuggestOutcomesOpen}
          courseCode={courseCode}
          itemId={itemId}
          suggestions={qeSuggestOutcomesDrafts}
          outcomes={qeOutcomes}
          questions={
            qeAdaptiveOn
              ? []
              : questionsDraft.map((q) => ({ id: q.id, prompt: q.prompt }))
          }
          savedQuestionIds={savedQuestionIds}
          onClose={() => {
            setQeSuggestOutcomesOpen(false)
            setQeSuggestOutcomesDrafts([])
          }}
          onApplied={async () => {
            await reloadQeOutcomes({ silent: true })
          }}
        />
      ) : null}
      {questionsOpen && !loadError && !qeAdaptiveOn && importQuestionsOpen && importPopoverPos && (
        <div
          ref={importDropdownRef}
          className="fixed z-[70] space-y-3 rounded-xl border border-border-default bg-surface-raised p-3 shadow-xl shadow-slate-900/10"
          style={{
            top: importPopoverPos.top,
            left: importPopoverPos.left,
            width: importPopoverPos.width,
            transform: 'translateY(calc(-100% - 8px))',
          }}
        >
          <div className="grid gap-2 sm:grid-cols-[1fr_12rem_auto]">
            <input
              type="text"
              value={importQuestionsQuery}
              onChange={(e) => setImportQuestionsQuery(e.target.value)}
              placeholder="Search question bank..."
              className="min-w-[14rem] flex-1 rounded-lg border border-border-default bg-surface-raised px-2 py-1.5 text-sm text-fg-default focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
            />
            <select
              value={importQuestionsType}
              onChange={(e) => setImportQuestionsType(e.target.value)}
              className="rounded-lg border border-border-default bg-surface-raised px-2 py-1.5 text-sm text-fg-default focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
            >
              <option value="all">All types</option>
              <option value="mc_single">Multiple choice (single)</option>
              <option value="mc_multiple">Multiple choice (multiple)</option>
              <option value="true_false">True / False</option>
              <option value="short_answer">Short answer</option>
              <option value="numeric">Numeric</option>
              <option value="matching">Matching</option>
              <option value="ordering">Ordering</option>
              <option value="hotspot">Hotspot</option>
              <option value="formula">Formula</option>
              <option value="code">Code</option>
              <option value="file_upload">File upload</option>
              <option value="audio_response">Audio response</option>
              <option value="video_response">Video response</option>
            </select>
            <button
              type="button"
              onClick={() => void loadBankQuestionsForImport(importQuestionsQuery)}
              disabled={importQuestionsLoading}
              className="rounded-lg border border-border-strong bg-surface-raised px-3 py-2 text-sm font-medium text-fg-muted transition-[background-color,color,border-color] hover:bg-surface-sunken disabled:opacity-60"
            >
              {importQuestionsLoading ? 'Searching…' : 'Search'}
            </button>
          </div>
          <div className="max-h-60 space-y-2 overflow-auto pe-1">
            {!importQuestionsLoading && importRows.length === 0 ? (
              <p className="text-sm text-fg-muted">No question bank items found.</p>
            ) : null}
            {importRows.map((row) => (
              <div
                key={row.id}
                className={`flex items-start gap-3 rounded-lg border px-3 py-2 transition-colors ${ selectedImportQuestionId === row.id ? 'border-indigo-300 bg-indigo-50/40' : 'border-border-default bg-surface-raised' }`}
              >
                <input
                  type="radio"
                  name="import-question-select"
                  checked={selectedImportQuestionId === row.id}
                  onChange={() => setSelectedImportQuestionId(row.id)}
                  className="mt-1 h-4 w-4 border-border-strong text-accent-fg focus:ring-indigo-500/30"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-fg-default">{row.stem || 'Untitled question'}</p>
                  <p className="mt-1 text-xs text-fg-muted">
                    {row.questionType} • {row.points} pts
                  </p>
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-end gap-2 border-t border-border-subtle pt-2">
            <button
              type="button"
              onClick={() => setImportQuestionsOpen(false)}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-fg-muted hover:bg-surface-sunken"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() =>
                selectedImportQuestionId
                  ? void importQuestionFromBank(selectedImportQuestionId)
                  : undefined
              }
              disabled={!selectedImportQuestionId || importingQuestionId != null}
              className="rounded-lg bg-accent-solid px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
            >
              {importingQuestionId ? 'Importing…' : 'Import selected'}
            </button>
          </div>
          {importQuestionsError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {importQuestionsError}
            </p>
          )}
        </div>
      )}
    </LmsPage>
  )
}
