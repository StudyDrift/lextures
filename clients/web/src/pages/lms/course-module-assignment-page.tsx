import { ItemPublishBar } from '../../components/lms/item-publish-bar'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDateTime, formatDeadlineDisplay, isLearnerLocalTimezone } from '../../lib/format'
import { formatEntityLabel } from '../../lib/format-entity-label'
import { gradeSubmissionsLabel } from '../../lib/grade-submissions-label'
import { Link, useOutletContext, useParams, useSearchParams } from 'react-router-dom'
import { Eye } from 'lucide-react'
import { usePlatformFeatures } from '../../context/platform-features-context'
import { ContentPageReader } from '../../components/content-page/content-page-reader'
import {
  SyllabusBlockEditor,
  type ContentToolsFlushHandle,
} from '../../components/syllabus/syllabus-block-editor'
import { markdownToSectionsForEditor, sectionsToMarkdown } from '../../components/syllabus/syllabus-section-markdown'
import { usePermissions } from '../../context/use-permissions'
import {
  fetchCourse,
  courseGradebookViewPermission,
  fetchCourseEnrollmentsList,
  fetchCourseGradingSettings,
  fetchGraderAgentReviewQueue,
  fetchModuleAssignment,
  fetchModuleAssignmentSubmissions,
  fetchReaderMarkups,
  viewerIsCourseStaffEnrollment,
  patchCourseStructureItemAssignmentGroup,
  patchModuleAssignment,
  type ContentPageMarkup,
  type CourseEnrollmentRosterRow,
  type LateSubmissionPolicy,
  type OriginalityDetectionMode,
  type OriginalityStudentVisibility,
  type CoursePublic,
  type RubricDefinition,
  type SyllabusSection,
} from '../../lib/courses-api'
import {
  type MarkdownThemeCustom,
  type ResolvedMarkdownTheme,
  resolveMarkdownTheme,
} from '../../lib/markdown-theme'
import { useCoursePageTitle } from '../../context/course-document-title-context'
import { useLmsDarkMode } from '../../hooks/use-lms-dark-mode'
import { recordLastVisitedModuleItem } from '../../lib/last-visited-module-item'
import { getJwtSubject } from '../../lib/auth'
import { useCourseViewAs } from '../../lib/course-view-as'
import { permCourseItemCreate } from '../../lib/rbac-api'
import { AssignmentPageActionsMenu } from '../../components/assignment/assignment-page-actions-menu'
import { AssignmentPageSettingsPanel } from '../../components/assignment/assignment-page-settings-panel'
import { AssignmentRubricViewerDialog } from '../../components/assignment/assignment-rubric-viewer-dialog'
import { GraderAgentWorkflowModal } from '../../components/annotation/grader-agent/grader-agent-workflow-modal'
import { AcademicIntegrityNotice } from '../../components/assignment/academic-integrity-notice'
import { AssignmentAnnotationWorkbench } from '../../components/annotation/assignment-annotation-workbench'
import { LmsPage } from './lms-page'

import {
  datetimeLocalValueToIso,
  isoToDatetimeLocalValue,
} from '../../lib/format/datetime-local'

function assignmentDateTimeIsSet(iso: string | null): boolean {
  if (!iso) return false
  const d = new Date(iso)
  return !Number.isNaN(d.getTime())
}

function formatOptionalDateTime(iso: string | null, courseTimezone?: string | null): string {
  if (!iso) return 'Not set'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Not set'
  if (isLearnerLocalTimezone(courseTimezone)) {
    const formatted = formatDeadlineDisplay(d, {
      displayTimeZone: 'UTC',
      instructorTimeZone: 'LOCAL',
      dateStyle: 'medium',
      timeStyle: 'short',
    })
    return `${formatted.primary} ${formatted.abbrev}`
  }
  return formatDateTime(d, { dateStyle: 'medium', timeStyle: 'short' })
}

function formatPointsWorth(p: number | null): string {
  if (p == null) return 'Not set'
  return String(p)
}

function assignmentGroupDisplayName(
  groupId: string | null,
  groups: { id: string; name: string }[],
): string {
  if (!groupId) return 'Not set'
  const g = groups.find((x) => x.id === groupId)
  return g?.name ?? 'Unknown group'
}

function formatSubmissionTypes(text: boolean, file: boolean, url: boolean): string {
  const parts: string[] = []
  if (text) parts.push('Text')
  if (file) parts.push('File upload')
  if (url) parts.push('URL')
  return parts.join(', ')
}

function countEnrolledStudents(enrollments: CourseEnrollmentRosterRow[]): number {
  const seen = new Set<string>()
  for (const row of enrollments) {
    if (row.role.trim().toLowerCase() !== 'student') continue
    seen.add(row.userId)
  }
  return seen.size
}

function submissionTypesAreSet(text: boolean, file: boolean, url: boolean): boolean {
  return text || file || url
}

function formatLateSubmissionSummary(
  policy: LateSubmissionPolicy,
  penaltyPercent: number | null,
): string {
  if (policy === 'allow') return 'Allow (no penalty)'
  if (policy === 'block') return 'Block after due'
  return penaltyPercent != null ? `Penalty: ${penaltyPercent}% off` : 'Penalty (percent required when saving)'
}

function formatOriginalityDetection(mode: OriginalityDetectionMode): string {
  if (mode === 'plagiarism') return 'External similarity'
  if (mode === 'ai') return 'Internal AI signal'
  if (mode === 'both') return 'Similarity and AI signal'
  return 'Off'
}

function formatOriginalityStudentVisibility(v: OriginalityStudentVisibility): string {
  if (v === 'show') return 'Shown to students'
  if (v === 'show_after_grading') return 'Shown after a grade is posted'
  return 'Hidden from students'
}

function newLocalId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export default function CourseModuleAssignmentPage() {
  const { t } = useTranslation('common')
  const { courseCode, itemId } = useParams<{ courseCode: string; itemId: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const { allows, loading: permLoading } = usePermissions()
  const courseViewPreview = useCourseViewAs(courseCode)
  const previewAsLearner = courseViewPreview === 'student'
  const { graderAgentEnabled, graderAgentReviewInboxEnabled } = usePlatformFeatures()
  const outlet = useOutletContext<{ course?: CoursePublic | null } | null>()
  const courseTimezone = outlet?.course?.courseTimezone ?? null

  const [title, setTitle] = useState('')
  const [markdown, setMarkdown] = useState('')
  const [dueAt, setDueAt] = useState<string | null>(null)
  const [pointsWorth, setPointsWorth] = useState<number | null>(null)
  const [availableFromAt, setAvailableFromAt] = useState<string | null>(null)
  const [availableUntilAt, setAvailableUntilAt] = useState<string | null>(null)
  const [submissionAllowText, setSubmissionAllowText] = useState(true)
  const [submissionAllowFileUpload, setSubmissionAllowFileUpload] = useState(false)
  const [submissionAllowUrl, setSubmissionAllowUrl] = useState(false)
  const [assignmentAccessCode, setAssignmentAccessCode] = useState('')
  const [requiresAssignmentAccessCode, setRequiresAssignmentAccessCode] = useState(false)
  const [lateSubmissionPolicy, setLateSubmissionPolicy] =
    useState<LateSubmissionPolicy>('allow')
  const [latePenaltyPercent, setLatePenaltyPercent] = useState<number | null>(null)

  const [draftDueLocal, setDraftDueLocal] = useState('')
  const [draftAvailableFromLocal, setDraftAvailableFromLocal] = useState('')
  const [draftAvailableUntilLocal, setDraftAvailableUntilLocal] = useState('')
  const [draftPointsWorth, setDraftPointsWorth] = useState<number | null>(null)
  const [draftSubmissionAllowText, setDraftSubmissionAllowText] = useState(true)
  const [draftSubmissionAllowFileUpload, setDraftSubmissionAllowFileUpload] = useState(false)
  const [draftSubmissionAllowUrl, setDraftSubmissionAllowUrl] = useState(false)
  const [draftAssignmentAccessCode, setDraftAssignmentAccessCode] = useState('')
  const [draftLateSubmissionPolicy, setDraftLateSubmissionPolicy] =
    useState<LateSubmissionPolicy>('allow')
  const [draftLatePenaltyPercent, setDraftLatePenaltyPercent] = useState<number | null>(null)
  const [rubric, setRubric] = useState<RubricDefinition | null>(null)
  const [draftRubric, setDraftRubric] = useState<RubricDefinition | null>(null)
  const [draftBlindGrading, setDraftBlindGrading] = useState(false)

  const [moderatedGrading, setModeratedGrading] = useState(false)
  const [draftModeratedGrading, setDraftModeratedGrading] = useState(false)
  const [moderationThresholdPct, setModerationThresholdPct] = useState(15)
  const [draftModerationThresholdPct, setDraftModerationThresholdPct] = useState(15)
  const [moderatorUserId, setModeratorUserId] = useState<string | null>(null)
  const [draftModeratorUserId, setDraftModeratorUserId] = useState<string | null>(null)
  const [provisionalGraderUserIds, setProvisionalGraderUserIds] = useState<string[]>([])
  const [draftProvisionalGraderUserIds, setDraftProvisionalGraderUserIds] = useState<string[]>([])
  const [originalityDetection, setOriginalityDetection] = useState<OriginalityDetectionMode>('disabled')
  const [draftOriginalityDetection, setDraftOriginalityDetection] =
    useState<OriginalityDetectionMode>('disabled')
  const [originalityStudentVisibility, setOriginalityStudentVisibility] =
    useState<OriginalityStudentVisibility>('hide')
  const [draftOriginalityStudentVisibility, setDraftOriginalityStudentVisibility] =
    useState<OriginalityStudentVisibility>('hide')
  const [staffRoster, setStaffRoster] = useState<CourseEnrollmentRosterRow[] | null>(null)

  const [gradingGroups, setGradingGroups] = useState<{ id: string; name: string }[]>([])
  const [gradingType, setGradingType] = useState('')
  const [draftGradingType, setDraftGradingType] = useState('')
  const [postingPolicy, setPostingPolicy] = useState<'automatic' | 'manual'>('automatic')
  const [draftPostingPolicy, setDraftPostingPolicy] = useState<'automatic' | 'manual'>('automatic')
  const [releaseAt, setReleaseAt] = useState<string | null>(null)
  const [draftReleaseLocal, setDraftReleaseLocal] = useState('')
  const [assignmentGroupId, setAssignmentGroupId] = useState<string | null>(null)
  const [neverDrop, setNeverDrop] = useState(false)
  const [replaceWithFinal, setReplaceWithFinal] = useState(false)
  const [draftNeverDrop, setDraftNeverDrop] = useState(false)
  const [draftReplaceWithFinal, setDraftReplaceWithFinal] = useState(false)
  const [assignmentGroupPatching, setAssignmentGroupPatching] = useState(false)
  const [assignmentGroupPatchError, setAssignmentGroupPatchError] = useState<string | null>(null)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [markups, setMarkups] = useState<ContentPageMarkup[]>([])
  const [viewerEnrollmentRoles, setViewerEnrollmentRoles] = useState<string[]>([])
  const [annotationsEnabled, setAnnotationsEnabled] = useState(false)
  const [resubmissionWorkflowEnabled, setResubmissionWorkflowEnabled] = useState(false)
  const [scheduleMode, setScheduleMode] = useState<string>('fixed')
  const [relativeScheduleAnchorAt, setRelativeScheduleAnchorAt] = useState<string | null>(null)
  const [feedbackMediaEnabled, setFeedbackMediaEnabled] = useState(false)
  const [blindGrading, setBlindGrading] = useState(false)
  const [identitiesRevealedAt, setIdentitiesRevealedAt] = useState<string | null>(null)
  const [viewerCanRevealIdentities, setViewerCanRevealIdentities] = useState(false)
  const [gradingOpen, setGradingOpen] = useState(false)
  const [rubricViewerOpen, setRubricViewerOpen] = useState(false)
  const [gradingAgentOpen, setGradingAgentOpen] = useState(false)
  const [graderReviewCount, setGraderReviewCount] = useState(0)
  const [ungradedSubmissionCount, setUngradedSubmissionCount] = useState<number | null>(null)
  const [enrolledStudentCount, setEnrolledStudentCount] = useState<number | null>(null)

  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (!previewAsLearner) return
    setEditing(false)
    setGradingOpen(false)
    setGradingAgentOpen(false)
  }, [previewAsLearner])

  const [draft, setDraft] = useState<SyllabusSection[]>([])
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [mdPreset, setMdPreset] = useState<string>('classic')
  const [mdCustom, setMdCustom] = useState<MarkdownThemeCustom | null>(null)
  const contentToolsFlushRef = useRef<ContentToolsFlushHandle | null>(null)
  const lmsUiDark = useLmsDarkMode()
  const mdTheme = useMemo(
    (): ResolvedMarkdownTheme => resolveMarkdownTheme(mdPreset, mdCustom, { lmsUiDark }),
    [mdPreset, mdCustom, lmsUiDark],
  )

  const assignmentMarkupTarget = useMemo(
    () => ({ variant: 'assignment' as const, itemId: itemId! }),
    [itemId],
  )

  const loadMarkups = useCallback(async () => {
    if (!courseCode || !itemId) return
    try {
      const list = await fetchReaderMarkups(courseCode, assignmentMarkupTarget)
      setMarkups(list)
    } catch {
      setMarkups([])
    }
  }, [assignmentMarkupTarget, courseCode, itemId])

  const canEdit = Boolean(
    courseCode &&
      itemId &&
      !permLoading &&
      allows(permCourseItemCreate(courseCode)) &&
      !previewAsLearner,
  )

  const load = useCallback(async () => {
    if (!courseCode || !itemId) return
    setLoading(true)
    setLoadError(null)
    try {
      const [data, courseRow] = await Promise.all([
        fetchModuleAssignment(courseCode, itemId),
        fetchCourse(courseCode),
      ])
      setTitle(data.title)
      setMarkdown(data.markdown)
      setDueAt(data.dueAt)
      setPointsWorth(data.pointsWorth ?? null)
      setAvailableFromAt(data.availableFrom)
      setAvailableUntilAt(data.availableUntil)
      setSubmissionAllowText(data.submissionAllowText)
      setSubmissionAllowFileUpload(data.submissionAllowFileUpload)
      setSubmissionAllowUrl(data.submissionAllowUrl)
      setRequiresAssignmentAccessCode(data.requiresAssignmentAccessCode)
      setAssignmentAccessCode(data.assignmentAccessCode ?? '')
      setLateSubmissionPolicy(data.lateSubmissionPolicy)
      setLatePenaltyPercent(data.latePenaltyPercent)
      setRubric(data.rubric)
      setDraftRubric(data.rubric)
      setBlindGrading(data.blindGrading)
      setDraftBlindGrading(data.blindGrading)
      setModeratedGrading(Boolean(data.moderatedGrading))
      setDraftModeratedGrading(Boolean(data.moderatedGrading))
      setModerationThresholdPct(data.moderationThresholdPct ?? 15)
      setDraftModerationThresholdPct(data.moderationThresholdPct ?? 15)
      setModeratorUserId(data.moderatorUserId)
      setDraftModeratorUserId(data.moderatorUserId)
      setProvisionalGraderUserIds(data.provisionalGraderUserIds ?? [])
      setDraftProvisionalGraderUserIds(data.provisionalGraderUserIds ?? [])
      setIdentitiesRevealedAt(data.identitiesRevealedAt)
      setViewerCanRevealIdentities(data.viewerCanRevealIdentities)
      setOriginalityDetection(data.originalityDetection)
      setDraftOriginalityDetection(data.originalityDetection)
      setOriginalityStudentVisibility(data.originalityStudentVisibility)
      setDraftOriginalityStudentVisibility(data.originalityStudentVisibility)
      setGradingType(data.gradingType ?? '')
      setDraftGradingType(data.gradingType ?? '')
      const pp = data.postingPolicy === 'manual' ? 'manual' : 'automatic'
      setPostingPolicy(pp)
      setDraftPostingPolicy(pp)
      setReleaseAt(data.releaseAt ?? null)
      setDraftReleaseLocal(isoToDatetimeLocalValue(data.releaseAt ?? null, courseTimezone))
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
      if (allows(permCourseItemCreate(courseCode))) {
        try {
          const roster = await fetchCourseEnrollmentsList(courseCode)
          setStaffRoster(
            roster.filter((r) => r.role === 'Teacher' || r.role === 'Instructor'),
          )
        } catch {
          setStaffRoster([])
        }
      } else {
        setStaffRoster(null)
      }
      setUpdatedAt(data.updatedAt)
      setMdPreset(courseRow.markdownThemePreset)
      setMdCustom(courseRow.markdownThemeCustom)
      setViewerEnrollmentRoles(courseRow.viewerEnrollmentRoles ?? [])
      setAnnotationsEnabled(Boolean(courseRow.annotationsEnabled))
      setResubmissionWorkflowEnabled(Boolean(courseRow.resubmissionWorkflowEnabled))
      setFeedbackMediaEnabled(Boolean(courseRow.feedbackMediaEnabled))
      setScheduleMode(courseRow.scheduleMode === 'relative' ? 'relative' : 'fixed')
      setRelativeScheduleAnchorAt(courseRow.relativeScheduleAnchorAt ?? null)
      recordLastVisitedModuleItem(courseCode, {
        itemId,
        kind: 'assignment',
        title: data.title,
      })
      void loadMarkups()
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Could not load this assignment.')
      setTitle('')
      setMarkdown('')
      setDueAt(null)
      setPointsWorth(null)
      setAvailableFromAt(null)
      setAvailableUntilAt(null)
      setGradingGroups([])
      setAssignmentGroupId(null)
      setNeverDrop(false)
      setReplaceWithFinal(false)
      setDraftNeverDrop(false)
      setDraftReplaceWithFinal(false)
      setRubric(null)
      setDraftRubric(null)
      setUpdatedAt(null)
      setMarkups([])
      setViewerEnrollmentRoles([])
      setAnnotationsEnabled(false)
      setResubmissionWorkflowEnabled(false)
      setScheduleMode('fixed')
      setRelativeScheduleAnchorAt(null)
      setBlindGrading(false)
      setDraftBlindGrading(false)
      setModeratedGrading(false)
      setDraftModeratedGrading(false)
      setModerationThresholdPct(15)
      setDraftModerationThresholdPct(15)
      setModeratorUserId(null)
      setDraftModeratorUserId(null)
      setProvisionalGraderUserIds([])
      setDraftProvisionalGraderUserIds([])
      setIdentitiesRevealedAt(null)
      setViewerCanRevealIdentities(false)
      setOriginalityDetection('disabled')
      setDraftOriginalityDetection('disabled')
      setOriginalityStudentVisibility('hide')
      setDraftOriginalityStudentVisibility('hide')
      setGradingType('')
      setDraftGradingType('')
      setStaffRoster(null)
    } finally {
      setLoading(false)
    }
  }, [allows, courseCode, itemId, loadMarkups, permLoading])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!courseCode || !itemId || !graderAgentEnabled || !graderAgentReviewInboxEnabled || !canEdit) {
      setGraderReviewCount(0)
      return
    }
    let cancelled = false
    void (async () => {
      try {
        const queue = await fetchGraderAgentReviewQueue(courseCode, itemId)
        if (!cancelled) setGraderReviewCount(queue.totalCount)
      } catch {
        if (!cancelled) setGraderReviewCount(0)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [canEdit, courseCode, graderAgentEnabled, graderAgentReviewInboxEnabled, itemId, gradingAgentOpen])

  useCoursePageTitle(!loading && title ? title : null)

  const viewerIsCourseStaff =
    viewerIsCourseStaffEnrollment(viewerEnrollmentRoles) && !previewAsLearner

  const assignmentAcceptsSubmissions = submissionTypesAreSet(
    submissionAllowText,
    submissionAllowFileUpload,
    submissionAllowUrl,
  )

  const viewerCanPreviewSubmissions = canEdit || viewerIsCourseStaff

  const annotationsActive = Boolean(annotationsEnabled && submissionAllowFileUpload)
  const showSubmissionWorkbench = Boolean(
    itemId && (assignmentAcceptsSubmissions || feedbackMediaEnabled),
  )

  const showPreviewSubmissionsAction = Boolean(
    !loading &&
      !loadError &&
      !editing &&
      viewerCanPreviewSubmissions &&
      assignmentAcceptsSubmissions,
  )

  const showAssignmentActionsMenu = Boolean(!loading && !loadError && !editing && canEdit)

  const gradeSubmissionsButtonLabel = gradeSubmissionsLabel(
    ungradedSubmissionCount,
    enrolledStudentCount,
  )
  const allSubmissionsGraded =
    ungradedSubmissionCount != null && ungradedSubmissionCount === 0

  useEffect(() => {
    if (!showPreviewSubmissionsAction || !courseCode || !itemId) {
      setUngradedSubmissionCount(null)
      setEnrolledStudentCount(null)
      return
    }
    let cancelled = false
    void (async () => {
      try {
        const [submissions, enrollments] = await Promise.all([
          fetchModuleAssignmentSubmissions(courseCode, itemId),
          fetchCourseEnrollmentsList(courseCode),
        ])
        if (!cancelled) {
          const present = submissions.filter((submission) => Boolean(submission.id))
          setUngradedSubmissionCount(present.filter((submission) => !submission.isGraded).length)
          setEnrolledStudentCount(countEnrolledStudents(enrollments))
        }
      } catch {
        if (!cancelled) {
          setUngradedSubmissionCount(null)
          setEnrolledStudentCount(null)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [courseCode, itemId, showPreviewSubmissionsAction])

  useEffect(() => {
    if (!showPreviewSubmissionsAction) return
    const preview = searchParams.get('preview')
    if (preview === 'grading' || preview === 'submissions' || preview === '1') {
      setGradingOpen(true)
    }
  }, [showPreviewSubmissionsAction, searchParams])

  function openGrader() {
    setGradingOpen(true)
    const preview = searchParams.get('preview')
    if (preview === 'grading' || preview === 'submissions' || preview === '1') return
    const next = new URLSearchParams(searchParams)
    next.set('preview', 'submissions')
    setSearchParams(next, { replace: true })
  }

  // `?edit=1` (set right after creating an assignment) opens the editor once the item loads.
  const openEditorOnLoad = searchParams.get('edit') === '1'
  useEffect(() => {
    if (!openEditorOnLoad || loading || loadError || !canEdit || editing) return
    beginEdit()
    const next = new URLSearchParams(searchParams)
    next.delete('edit')
    setSearchParams(next, { replace: true })
    // beginEdit reads the loaded item; run once when loading settles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openEditorOnLoad, loading, loadError, canEdit])

  function closeGrader() {
    setGradingOpen(false)
    if (!searchParams.has('preview')) return
    const next = new URLSearchParams(searchParams)
    next.delete('preview')
    setSearchParams(next, { replace: true })
  }

  function syncDraftsFromSaved() {
    setDraftDueLocal(isoToDatetimeLocalValue(dueAt, courseTimezone))
    setDraftAvailableFromLocal(isoToDatetimeLocalValue(availableFromAt, courseTimezone))
    setDraftAvailableUntilLocal(isoToDatetimeLocalValue(availableUntilAt, courseTimezone))
    setDraftPointsWorth(pointsWorth)
    setDraftSubmissionAllowText(submissionAllowText)
    setDraftSubmissionAllowFileUpload(submissionAllowFileUpload)
    setDraftSubmissionAllowUrl(submissionAllowUrl)
    setDraftAssignmentAccessCode(assignmentAccessCode)
    setDraftLateSubmissionPolicy(lateSubmissionPolicy)
    setDraftLatePenaltyPercent(latePenaltyPercent)
    setDraftRubric(rubric)
    setDraftBlindGrading(blindGrading)
    setDraftModeratedGrading(moderatedGrading)
    setDraftModerationThresholdPct(moderationThresholdPct)
    setDraftModeratorUserId(moderatorUserId)
    setDraftProvisionalGraderUserIds(provisionalGraderUserIds)
    setDraftOriginalityDetection(originalityDetection)
    setDraftOriginalityStudentVisibility(originalityStudentVisibility)
    setDraftGradingType(gradingType)
    setDraftPostingPolicy(postingPolicy)
    setDraftReleaseLocal(isoToDatetimeLocalValue(releaseAt, courseTimezone))
    setDraftNeverDrop(neverDrop)
    setDraftReplaceWithFinal(replaceWithFinal)
  }

  function beginEdit() {
    setSaveError(null)
    setAssignmentGroupPatchError(null)
    setDraft(markdownToSectionsForEditor(markdown, newLocalId))
    syncDraftsFromSaved()
    setEditing(true)
  }

  function cancelEdit() {
    setSaveError(null)
    setAssignmentGroupPatchError(null)
    setEditing(false)
    setDraft([])
    syncDraftsFromSaved()
  }

  async function onAssignmentGroupChange(next: string | null) {
    if (!courseCode || !itemId || !canEdit) return
    setAssignmentGroupPatchError(null)
    setAssignmentGroupPatching(true)
    try {
      const updated = await patchCourseStructureItemAssignmentGroup(courseCode, itemId, next)
      setAssignmentGroupId(updated.assignmentGroupId ?? null)
      if (updated.updatedAt) setUpdatedAt(updated.updatedAt)
    } catch (e) {
      setAssignmentGroupPatchError(
        e instanceof Error ? e.message : 'Could not update assignment group.',
      )
    } finally {
      setAssignmentGroupPatching(false)
    }
  }

  async function save() {
    if (!courseCode || !itemId) return
    const body = sectionsToMarkdown(draft)
    setSaveError(null)
    setSaving(true)
    try {
      await contentToolsFlushRef.current?.flush()
      const data = await patchModuleAssignment(courseCode, itemId, {
        markdown: body,
        dueAt: datetimeLocalValueToIso(draftDueLocal, courseTimezone),
        pointsWorth: draftPointsWorth,
        availableFrom: datetimeLocalValueToIso(draftAvailableFromLocal, courseTimezone),
        availableUntil: datetimeLocalValueToIso(draftAvailableUntilLocal, courseTimezone),
        assignmentAccessCode: draftAssignmentAccessCode.trim() === '' ? null : draftAssignmentAccessCode.trim(),
        submissionAllowText: draftSubmissionAllowText,
        submissionAllowFileUpload: draftSubmissionAllowFileUpload,
        submissionAllowUrl: draftSubmissionAllowUrl,
        lateSubmissionPolicy: draftLateSubmissionPolicy,
        latePenaltyPercent: draftLatePenaltyPercent,
        rubric: draftRubric,
        blindGrading: draftBlindGrading,
        moderatedGrading: draftModeratedGrading,
        moderationThresholdPct: draftModerationThresholdPct,
        moderatorUserId: draftModeratedGrading ? draftModeratorUserId : null,
        provisionalGraderUserIds: draftModeratedGrading ? draftProvisionalGraderUserIds : [],
        originalityDetection: draftOriginalityDetection,
        originalityStudentVisibility: draftOriginalityStudentVisibility,
        gradingType: draftGradingType.trim() === '' ? null : draftGradingType.trim(),
        postingPolicy: draftPostingPolicy,
        releaseAt: datetimeLocalValueToIso(draftReleaseLocal, courseTimezone),
        neverDrop: draftNeverDrop,
        replaceWithFinal: draftReplaceWithFinal,
      })
      setMarkdown(data.markdown)
      setDueAt(data.dueAt)
      setPointsWorth(data.pointsWorth ?? null)
      setAvailableFromAt(data.availableFrom)
      setAvailableUntilAt(data.availableUntil)
      setSubmissionAllowText(data.submissionAllowText)
      setSubmissionAllowFileUpload(data.submissionAllowFileUpload)
      setSubmissionAllowUrl(data.submissionAllowUrl)
      setLateSubmissionPolicy(data.lateSubmissionPolicy)
      setLatePenaltyPercent(data.latePenaltyPercent)
      setRubric(data.rubric)
      setDraftRubric(data.rubric)
      setBlindGrading(data.blindGrading)
      setDraftBlindGrading(data.blindGrading)
      setModeratedGrading(Boolean(data.moderatedGrading))
      setDraftModeratedGrading(Boolean(data.moderatedGrading))
      setModerationThresholdPct(data.moderationThresholdPct ?? 15)
      setDraftModerationThresholdPct(data.moderationThresholdPct ?? 15)
      setModeratorUserId(data.moderatorUserId)
      setDraftModeratorUserId(data.moderatorUserId)
      setProvisionalGraderUserIds(data.provisionalGraderUserIds ?? [])
      setDraftProvisionalGraderUserIds(data.provisionalGraderUserIds ?? [])
      setIdentitiesRevealedAt(data.identitiesRevealedAt)
      setViewerCanRevealIdentities(data.viewerCanRevealIdentities)
      setOriginalityDetection(data.originalityDetection)
      setDraftOriginalityDetection(data.originalityDetection)
      setOriginalityStudentVisibility(data.originalityStudentVisibility)
      setDraftOriginalityStudentVisibility(data.originalityStudentVisibility)
      setGradingType(data.gradingType ?? '')
      setDraftGradingType(data.gradingType ?? '')
      const ppa = data.postingPolicy === 'manual' ? 'manual' : 'automatic'
      setPostingPolicy(ppa)
      setDraftPostingPolicy(ppa)
      setReleaseAt(data.releaseAt ?? null)
      setDraftReleaseLocal(isoToDatetimeLocalValue(data.releaseAt ?? null, courseTimezone))
      setRequiresAssignmentAccessCode(data.requiresAssignmentAccessCode)
      setAssignmentAccessCode(data.assignmentAccessCode ?? '')
      setAssignmentGroupId(data.assignmentGroupId ?? null)
      const savedNd = data.neverDrop === true
      const savedRwf = data.replaceWithFinal === true
      setNeverDrop(savedNd)
      setReplaceWithFinal(savedRwf)
      setDraftNeverDrop(savedNd)
      setDraftReplaceWithFinal(savedRwf)
      setUpdatedAt(data.updatedAt)
      setEditing(false)
      setDraft([])
      void loadMarkups()
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  const staffDirectory = useMemo(
    () =>
      (staffRoster ?? []).map((r) => ({
        userId: r.userId,
        label: formatEntityLabel({
          name: r.displayName,
          fallback: t('entityLabel.unknownStaff'),
        }),
      })),
    [staffRoster, t],
  )

  const myUserId = getJwtSubject()
  const viewerCanModerate = Boolean(
    !previewAsLearner &&
      (viewerCanRevealIdentities || (moderatorUserId != null && moderatorUserId === myUserId)),
  )

  const moderationDashboardPath =
    courseCode && itemId
      ? `/courses/${encodeURIComponent(courseCode)}/modules/assignment/${encodeURIComponent(itemId)}/moderation`
      : ''

  if (!courseCode || !itemId) {
    return (
      <LmsPage title="Assignment" description="">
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

  return (
    <LmsPage
      title={loading ? 'Assignment' : title || 'Assignment'}
      description={description}
      actions={
        editing ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={cancelEdit}
              disabled={saving}
              className="rounded-xl border border-border-strong bg-surface-raised px-4 py-2.5 text-sm font-semibold text-fg-default shadow-sm transition-[background-color,color,border-color] hover:bg-surface-base disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={saving}
              className="rounded-xl bg-accent-solid px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-[background-color,color,border-color] hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {showAssignmentActionsMenu ? (
              <AssignmentPageActionsMenu
                disabled={loading}
                onEdit={beginEdit}
                showGradingAgent={graderAgentEnabled}
                onGradingAgent={() => setGradingAgentOpen(true)}
                reviewCount={graderAgentReviewInboxEnabled ? graderReviewCount : 0}
              />
            ) : null}
            {showPreviewSubmissionsAction ? (
              <button
                type="button"
                onClick={openGrader}
                className={
                  allSubmissionsGraded
                    ? 'inline-flex h-10 items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-semibold text-emerald-900 shadow-sm transition-[background-color,color,border-color] hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-100 dark:hover:bg-emerald-950'
                    : 'inline-flex h-10 items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 text-sm font-semibold text-indigo-900 shadow-sm transition-[background-color,color,border-color] hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-100 dark:hover:bg-indigo-950'
                }
              >
                <Eye className="h-4 w-4" aria-hidden />
                {gradeSubmissionsButtonLabel}
              </button>
            ) : null}

            {viewerCanModerate && moderatedGrading ? (
              <Link
                to={moderationDashboardPath}
                className="inline-flex items-center rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-900 shadow-sm transition-[background-color,color,border-color] hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-100 dark:hover:bg-indigo-950"
              >
                Reconciliation
              </Link>
            ) : null}
          </div>
        )
      }
    >
      <p className="mt-2 text-start text-sm">
        <Link to={backTo} className="font-medium text-accent-fg hover:text-indigo-500">
          ← Back to modules
        </Link>
      </p>
      {canEdit && courseCode && itemId && !loading && !loadError ? (
        <div className="mx-auto w-full max-w-5xl min-w-0">
          <ItemPublishBar courseCode={courseCode} itemId={itemId} kindLabel="assignment" />
        </div>
      ) : null}

      <div className="mx-auto w-full max-w-5xl min-w-0">
        {loadError && (
          <p className="mt-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {loadError}
          </p>
        )}
        {loading && <p className="mt-8 text-sm text-fg-muted">Loading…</p>}

        {!loading && !loadError && !editing && (
          <div className="mt-8 space-y-6">
            <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 dark:border-border-default/90">
              <dl className="space-y-2 text-sm">
                {assignmentDateTimeIsSet(dueAt) ? (
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-fg-muted">Due date</dt>
                    <dd className="min-w-0 text-end font-medium text-fg-default">
                      {formatOptionalDateTime(dueAt, courseTimezone)}
                    </dd>
                  </div>
                ) : null}
                {assignmentDateTimeIsSet(availableFromAt) ? (
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-fg-muted">Visibility start</dt>
                    <dd className="min-w-0 text-end font-medium text-fg-default">
                      {formatOptionalDateTime(availableFromAt, courseTimezone)}
                    </dd>
                  </div>
                ) : null}
                {assignmentDateTimeIsSet(availableUntilAt) ? (
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-fg-muted">Visibility end</dt>
                    <dd className="min-w-0 text-end font-medium text-fg-default">
                      {formatOptionalDateTime(availableUntilAt, courseTimezone)}
                    </dd>
                  </div>
                ) : null}
                {submissionTypesAreSet(submissionAllowText, submissionAllowFileUpload, submissionAllowUrl) ? (
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-fg-muted">Submission types</dt>
                    <dd className="min-w-0 text-end font-medium text-fg-default">
                      {formatSubmissionTypes(submissionAllowText, submissionAllowFileUpload, submissionAllowUrl)}
                    </dd>
                  </div>
                ) : null}
                {originalityDetection !== 'disabled' ? (
                  <>
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-fg-muted">Originality checks</dt>
                      <dd className="min-w-0 text-end font-medium text-fg-default">
                        {formatOriginalityDetection(originalityDetection)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="shrink-0 text-fg-muted">Student score visibility</dt>
                      <dd className="min-w-0 text-end font-medium text-fg-default">
                        {formatOriginalityStudentVisibility(originalityStudentVisibility)}
                      </dd>
                    </div>
                  </>
                ) : null}
                <div className="flex justify-between gap-4">
                  <dt className="shrink-0 text-fg-muted">Late submission</dt>
                  <dd className="min-w-0 text-end font-medium text-fg-default">
                    {formatLateSubmissionSummary(lateSubmissionPolicy, latePenaltyPercent)}
                  </dd>
                </div>
                {pointsWorth != null ? (
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-fg-muted">Points</dt>
                    <dd className="min-w-0 text-end font-medium text-fg-default">
                      {formatPointsWorth(pointsWorth)}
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
                {rubric && rubric.criteria.length > 0 ? (
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-fg-muted">Rubric</dt>
                    <dd className="min-w-0 text-end font-medium text-fg-default">
                      <button
                        type="button"
                        onClick={() => setRubricViewerOpen(true)}
                        className="font-medium text-accent-fg underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-indigo-400"
                        aria-haspopup="dialog"
                      >
                        {rubric.criteria.length === 1
                          ? '1 criterion'
                          : `${rubric.criteria.length} criteria`}
                      </button>
                    </dd>
                  </div>
                ) : null}
                {blindGrading ? (
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-fg-muted">Blind grading</dt>
                    <dd className="min-w-0 text-end font-medium text-fg-default">
                      {identitiesRevealedAt
                        ? `Identities revealed ${formatOptionalDateTime(identitiesRevealedAt)}`
                        : 'Active (identities hidden)'}
                    </dd>
                  </div>
                ) : null}
                {viewerIsCourseStaff && moderatedGrading ? (
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-fg-muted">Moderated grading</dt>
                    <dd className="min-w-0 text-end font-medium text-fg-default">
                      Enabled ({moderationThresholdPct}% threshold)
                    </dd>
                  </div>
                ) : null}
                {requiresAssignmentAccessCode ? (
                  <div className="flex justify-between gap-4">
                    <dt className="shrink-0 text-fg-muted">Access code</dt>
                    <dd className="min-w-0 text-end font-medium text-fg-default">Required</dd>
                  </div>
                ) : null}
              </dl>
            </div>
            <ContentPageReader
              markdown={markdown}
              theme={mdTheme}
              markups={markups}
              onMarkupsChange={loadMarkups}
              courseCode={courseCode}
              markupTarget={assignmentMarkupTarget}
              contentTitle={title || 'Assignment'}
              emptyMessage={
                canEdit
                  ? 'No instructions yet. Open the Assignment actions menu and choose Edit to add some.'
                  : 'No instructions yet.'
              }
            />
            {showSubmissionWorkbench && !viewerCanPreviewSubmissions ? (
              <>
                {originalityDetection !== 'disabled' ? (
                  <AcademicIntegrityNotice className="mt-6" />
                ) : null}
                <AssignmentAnnotationWorkbench
                  courseCode={courseCode}
                  itemId={itemId}
                  assignmentTitle={title}
                  mode="student"
                  submissionAllowsFile={submissionAllowFileUpload}
                  submissionAllowsText={submissionAllowText}
                  submissionAllowsUrl={submissionAllowUrl}
                  annotationsActive={annotationsActive}
                  feedbackMediaEnabled={Boolean(feedbackMediaEnabled)}
                  resubmissionWorkflowEnabled={resubmissionWorkflowEnabled}
                  blindGradingActive={false}
                  canRevealIdentities={false}
                  moderatedGradingActive={false}
                  assignmentPointsWorth={pointsWorth}
                  assignmentRubric={rubric}
                  provisionalGraderUserIds={provisionalGraderUserIds}
                  originalityDetection={originalityDetection}
                  presentation="inline"
                />
              </>
            ) : null}
          </div>
        )}
      </div>

      {!loading && !loadError && editing && (
        <div className="mt-6 -mx-6 md:-mx-8">
          {saveError && (
            <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-6 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200 md:px-8">
              {saveError}
            </p>
          )}
          {assignmentGroupPatchError && (
            <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-6 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200 md:px-8">
              {assignmentGroupPatchError}
            </p>
          )}
          <div className="px-4 md:px-8">
            <SyllabusBlockEditor
              courseCode={courseCode}
              structureItemId={itemId}
              hostKind="assignment"
              sections={draft}
              onChange={setDraft}
              disabled={saving}
              documentVariant="page"
              contentToolsFlushRef={contentToolsFlushRef}
              pageDocumentPanel={
                canEdit ? (
                  <AssignmentPageSettingsPanel
                    disabled={saving}
                    scheduleMode={scheduleMode}
                    relativeScheduleAnchorAt={relativeScheduleAnchorAt}
                    dueLocal={draftDueLocal}
                    onDueLocalChange={setDraftDueLocal}
                    availableFromLocal={draftAvailableFromLocal}
                    onAvailableFromLocalChange={setDraftAvailableFromLocal}
                    availableUntilLocal={draftAvailableUntilLocal}
                    onAvailableUntilLocalChange={setDraftAvailableUntilLocal}
                    pointsWorth={draftPointsWorth}
                    onPointsWorthChange={setDraftPointsWorth}
                    gradingGroups={gradingGroups}
                    assignmentGroupId={assignmentGroupId}
                    onAssignmentGroupChange={(gid) => void onAssignmentGroupChange(gid)}
                    assignmentGroupSelectDisabled={assignmentGroupPatching}
                    submissionAllowText={draftSubmissionAllowText}
                    onSubmissionAllowTextChange={setDraftSubmissionAllowText}
                    submissionAllowFileUpload={draftSubmissionAllowFileUpload}
                    onSubmissionAllowFileUploadChange={setDraftSubmissionAllowFileUpload}
                    submissionAllowUrl={draftSubmissionAllowUrl}
                    onSubmissionAllowUrlChange={setDraftSubmissionAllowUrl}
                    assignmentAccessCode={draftAssignmentAccessCode}
                    onAssignmentAccessCodeChange={setDraftAssignmentAccessCode}
                    lateSubmissionPolicy={draftLateSubmissionPolicy}
                    onLateSubmissionPolicyChange={setDraftLateSubmissionPolicy}
                    latePenaltyPercent={draftLatePenaltyPercent}
                    onLatePenaltyPercentChange={setDraftLatePenaltyPercent}
                    draftRubric={draftRubric}
                    onDraftRubricChange={setDraftRubric}
                    courseCode={courseCode}
                    assignmentItemId={itemId}
                    assignmentMarkdown={sectionsToMarkdown(draft)}
                    blindGrading={draftBlindGrading}
                    onBlindGradingChange={setDraftBlindGrading}
                    moderatedGrading={draftModeratedGrading}
                    onModeratedGradingChange={setDraftModeratedGrading}
                    moderationThresholdPct={draftModerationThresholdPct}
                    onModerationThresholdPctChange={setDraftModerationThresholdPct}
                    moderatorUserId={draftModeratorUserId}
                    onModeratorUserIdChange={setDraftModeratorUserId}
                    provisionalGraderUserIds={draftProvisionalGraderUserIds}
                    onProvisionalGraderUserIdsChange={setDraftProvisionalGraderUserIds}
                    staffDirectory={staffDirectory}
                    originalityDetection={draftOriginalityDetection}
                    onOriginalityDetectionChange={setDraftOriginalityDetection}
                    originalityStudentVisibility={draftOriginalityStudentVisibility}
                    onOriginalityStudentVisibilityChange={setDraftOriginalityStudentVisibility}
                    gradingDisplayType={draftGradingType}
                    onGradingDisplayTypeChange={setDraftGradingType}
                    postingPolicy={draftPostingPolicy}
                    onPostingPolicyChange={setDraftPostingPolicy}
                    releaseAtLocal={draftReleaseLocal}
                    onReleaseAtLocalChange={setDraftReleaseLocal}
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
      <AssignmentRubricViewerDialog
        open={rubricViewerOpen}
        rubric={rubric}
        onClose={() => setRubricViewerOpen(false)}
      />
      {viewerCanPreviewSubmissions && assignmentAcceptsSubmissions && gradingOpen ? (
        <AssignmentAnnotationWorkbench
          courseCode={courseCode}
          itemId={itemId}
          assignmentTitle={title}
          mode="staff"
          submissionAllowsFile={submissionAllowFileUpload}
          submissionAllowsText={submissionAllowText}
          submissionAllowsUrl={submissionAllowUrl}
          annotationsActive={annotationsActive}
          feedbackMediaEnabled={Boolean(feedbackMediaEnabled)}
          resubmissionWorkflowEnabled={resubmissionWorkflowEnabled}
          blindGradingActive={Boolean(blindGrading && !identitiesRevealedAt && viewerIsCourseStaff)}
          canRevealIdentities={viewerCanRevealIdentities}
          onAfterRevealIdentities={() => void load()}
          moderatedGradingActive={Boolean(moderatedGrading && viewerIsCourseStaff)}
          assignmentPointsWorth={pointsWorth}
          assignmentRubric={rubric}
          provisionalGraderUserIds={provisionalGraderUserIds}
          originalityDetection={originalityDetection}
          presentation="modal"
          modalOpen
          onModalClose={closeGrader}
        />
      ) : null}
      <GraderAgentWorkflowModal
        open={gradingAgentOpen}
        onClose={() => setGradingAgentOpen(false)}
        onApplied={() => {
          if (graderAgentReviewInboxEnabled && courseCode && itemId) {
            void fetchGraderAgentReviewQueue(courseCode, itemId)
              .then((queue) => setGraderReviewCount(queue.totalCount))
              .catch(() => setGraderReviewCount(0))
          }
        }}
        courseCode={courseCode}
        itemId={itemId}
        assignmentTitle={title}
        submissionId={null}
        rubric={rubric}
        maxPoints={pointsWorth}
      />
    </LmsPage>
  )
}
