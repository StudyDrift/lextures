import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, UserRound } from 'lucide-react'
import { ConfirmDialog } from '../../components/confirm-dialog'
import { AssignCoursesDialog } from '../../components/enrollment/assign-courses-dialog'
import { FamilyDevicePanel } from '../../components/family-sign-in/family-device-panel'
import { LearnerSignInDialog } from '../../components/family-sign-in/learner-sign-in-dialog'
import { Badge, Button, Callout, Checkbox, Field, InlineAlert, Input, Radio, RadioGroup } from '../../components/ui'
import { usePlatformFeatures } from '../../context/platform-features-context'
import { refreshManagedLearners } from '../../hooks/use-family-account'
import { gradeLevelSuggestsUnder13 } from '../../lib/grade-level-age'
import {
  MANAGED_LEARNER_CONSENT_NOTICE,
  MANAGED_LEARNER_PRIVACY_EMAIL,
} from '../../lib/managed-learner-consent-notice'
import {
  createDependent,
  deleteDependent,
  listDependentCourses,
  startLearnAs,
  type DependentCourseEnrollment,
  type ManagedDependent,
} from '../../lib/managed-learners-api'
import { MARKETING_LEGAL_URLS } from '../../lib/marketing-site'

type AgeAnswer = '' | 'under13' | '13plus'

const GRADE_CHECK_TITLE = "Check this learner's age"

function LearnerCourseLinks({
  dependentId,
  courses,
}: {
  dependentId: string
  courses: DependentCourseEnrollment[]
}) {
  const mine = courses.filter((course) => course.dependentId === dependentId)
  if (mine.length === 0) {
    return <p className="text-xs text-fg-muted">Not enrolled in a course yet.</p>
  }
  return (
    <ul className="mt-1 space-y-1">
      {mine.map((course) => (
        <li key={course.enrollmentId}>
          <Link
            to={`/courses/${encodeURIComponent(course.courseCode)}/students/${encodeURIComponent(course.enrollmentId)}/progress`}
            className="text-xs font-medium text-accent-fg hover:underline"
          >
            Progress in {course.courseTitle}
          </Link>
        </li>
      ))}
    </ul>
  )
}

function LearnerSignInStatus({ learner }: { learner: ManagedDependent }) {
  const locked = learner.signInLockedUntil && new Date(learner.signInLockedUntil) > new Date()
  if (locked) {
    return (
      <Badge tone="warning" className="mt-1">
        Sign-in locked until {new Date(learner.signInLockedUntil as string).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
      </Badge>
    )
  }
  if (learner.signInMethod === 'pin') return <Badge tone="success" className="mt-1">PIN sign-in on</Badge>
  if (learner.signInMethod === 'picture') return <Badge tone="success" className="mt-1">Picture sign-in on</Badge>
  return null
}

export default function LearnersPage() {
  const { ffHomeschoolManagedLearners, loading: featuresLoading } = usePlatformFeatures()
  const [searchParams] = useSearchParams()
  const focusLearnerId = searchParams.get('learner')
  const [deps, setDeps] = useState<ManagedDependent[]>([])
  const [courses, setCourses] = useState<DependentCourseEnrollment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [grade, setGrade] = useState('')
  // No default: the parent must answer the age question for every learner.
  const [ageAnswer, setAgeAnswer] = useState<AgeAnswer>('')
  const [consentGiven, setConsentGiven] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [gradeCheckOpen, setGradeCheckOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [removeTarget, setRemoveTarget] = useState<ManagedDependent | null>(null)
  const [signInTarget, setSignInTarget] = useState<ManagedDependent | null>(null)
  const [assignTarget, setAssignTarget] = useState<ManagedDependent | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Shared with the sidebar and family hooks so adding a first child switches to family navigation.
      const [nextDeps, nextCourses] = await Promise.all([refreshManagedLearners(), listDependentCourses()])
      setDeps(nextDeps)
      setCourses(nextCourses)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load learners')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (featuresLoading) return
    if (!ffHomeschoolManagedLearners) {
      setLoading(false)
      return
    }
    void reload()
  }, [featuresLoading, ffHomeschoolManagedLearners, reload])

  useEffect(() => {
    if (loading || !focusLearnerId) return
    document.getElementById(`learner-${focusLearnerId}`)?.scrollIntoView({ block: 'nearest' })
  }, [loading, focusLearnerId, deps])

  async function addLearner() {
    const under13 = ageAnswer === 'under13'
    setSaving(true)
    setError(null)
    try {
      await createDependent({
        displayName: name.trim(),
        gradeLevel: grade.trim() || undefined,
        under13,
        ...(under13
          ? { parentalConsent: true, consentNoticeVersion: MANAGED_LEARNER_CONSENT_NOTICE.version }
          : {}),
      })
      setName('')
      setGrade('')
      setAgeAnswer('')
      setConsentGiven(false)
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add learner')
    } finally {
      setSaving(false)
    }
  }

  function onAdd(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    if (ageAnswer === '') {
      setFormError('Answer whether this learner is under 13.')
      return
    }
    if (ageAnswer === 'under13' && !consentGiven) {
      setFormError('Read the notice and tick the consent box to add a learner under 13.')
      return
    }
    setFormError(null)
    // Grade does not decide age, so this only asks the parent to double-check.
    if (ageAnswer === '13plus' && gradeLevelSuggestsUnder13(grade)) {
      setGradeCheckOpen(true)
      return
    }
    void addLearner()
  }

  async function onLearnAs(id: string) {
    setBusyId(id)
    setError(null)
    try {
      await startLearnAs(id)
      window.location.assign('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to Learn as')
      setBusyId(null)
    }
  }

  async function onRemoveConfirmed() {
    if (!removeTarget) return
    const id = removeTarget.id
    setBusyId(id)
    setError(null)
    try {
      await deleteDependent(id)
      setRemoveTarget(null)
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove')
    } finally {
      setBusyId(null)
    }
  }

  if (featuresLoading) {
    return <div className="p-6 text-sm text-fg-muted">Loading…</div>
  }
  if (!ffHomeschoolManagedLearners) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <h1 className="text-xl font-semibold text-fg-default">Learners</h1>
        <p className="mt-2 text-sm text-fg-muted">Managed learners are not enabled on this platform.</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <div>
        <h1 className="text-xl font-semibold text-fg-default">Learners</h1>
        <p className="mt-1 text-sm text-fg-muted">
          Add children by name (no email required), enroll them in your courses, then Learn as them or give them their own PIN or picture sign-in on a family device.
        </p>
      </div>

      {error && <InlineAlert tone="danger">{error}</InlineAlert>}

      <form onSubmit={onAdd} noValidate className="rounded-2xl border border-border-default bg-surface-raised p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-fg-default">Add learner</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Display name" htmlFor="learner-name" required className="sm:col-span-2">
            <Input
              id="learner-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Alex"
              disabled={saving}
            />
          </Field>
          <Field label="Grade level (optional)" htmlFor="learner-grade">
            <Input
              id="learner-grade"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              placeholder="K, 1–12, …"
              disabled={saving}
            />
          </Field>
          <div className="sm:col-span-2">
            <RadioGroup
              name="learner-age"
              legend="Is this learner under 13? (required)"
              value={ageAnswer}
              onChange={(value) => {
                setAgeAnswer(value as AgeAnswer)
                // Consent is a fresh act each time the notice is shown.
                setConsentGiven(false)
                setFormError(null)
              }}
              disabled={saving}
            >
              <Radio value="under13" label="Yes, under 13" />
              <Radio value="13plus" label="No, 13 or older" />
            </RadioGroup>
            <p className="mt-2 max-w-prose text-xs leading-relaxed text-fg-muted">
              We ask because adding a child under 13 needs your consent as their parent, and AI features start
              off for them.
            </p>
          </div>
          {ageAnswer === 'under13' && (
            <div className="space-y-3 sm:col-span-2">
              <Callout tone="neutral" title={MANAGED_LEARNER_CONSENT_NOTICE.title}>
                <div id="learner-consent-notice" className="max-w-prose space-y-2">
                  {MANAGED_LEARNER_CONSENT_NOTICE.sections.map((section) => (
                    <p key={section.heading}>
                      <span className="font-semibold">{section.heading}.</span> {section.body}
                    </p>
                  ))}
                  <p className="text-xs text-fg-muted">
                    More detail:{' '}
                    <a href={MARKETING_LEGAL_URLS.privacy} className="font-medium text-accent-fg hover:underline">
                      Privacy policy
                    </a>
                    {' · '}
                    <Link to="/trust" className="font-medium text-accent-fg hover:underline">
                      Trust Center
                    </Link>
                    {' · '}
                    <a
                      href={`mailto:${MANAGED_LEARNER_PRIVACY_EMAIL}`}
                      className="font-medium text-accent-fg hover:underline"
                    >
                      {MANAGED_LEARNER_PRIVACY_EMAIL}
                    </a>
                  </p>
                </div>
              </Callout>
              <Checkbox
                id="learner-parental-consent"
                checked={consentGiven}
                onChange={(e) => {
                  setConsentGiven(e.target.checked)
                  setFormError(null)
                }}
                disabled={saving}
                aria-describedby="learner-consent-notice"
                label={MANAGED_LEARNER_CONSENT_NOTICE.consentLabel}
              />
            </div>
          )}
        </div>
        {formError && (
          <InlineAlert tone="danger" className="mt-3">
            {formError}
          </InlineAlert>
        )}
        <Button type="submit" className="mt-4 min-h-6 min-w-6" disabled={saving || !name.trim()}>
          <Plus className="h-4 w-4" aria-hidden />
          {saving ? 'Adding…' : 'Add learner'}
        </Button>
      </form>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-fg-default">Your learners</h2>
        {loading ? (
          <p className="text-sm text-fg-muted">Loading…</p>
        ) : deps.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border-default px-4 py-8 text-center text-sm text-fg-muted">
            No learners yet. Add a child above, then use Assign courses to give them their courses.
          </p>
        ) : (
          <ul className="divide-y divide-border-default overflow-hidden rounded-2xl border border-border-default bg-surface-raised">
            {deps.map((d) => (
              <li
                key={d.id}
                id={`learner-${d.id}`}
                className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${
                  focusLearnerId === d.id ? 'ring-2 ring-inset ring-accent-solid' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-surface text-accent-fg">
                    <UserRound className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-fg-default">{d.displayName}</p>
                    <p className="text-xs text-fg-muted">
                      {d.gradeLevel ? `Grade ${d.gradeLevel}` : 'No grade'}
                      {d.coppaMinor ? ' · Under 13' : ''}
                    </p>
                    <LearnerSignInStatus learner={d} />
                    <LearnerCourseLinks dependentId={d.id} courses={courses} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={busyId === d.id}
                    onClick={() => setAssignTarget(d)}
                  >
                    Assign courses…
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={busyId === d.id}
                    onClick={() => setSignInTarget(d)}
                  >
                    {d.signInMethod === 'pin' || d.signInMethod === 'picture' ? 'Sign-in…' : 'Set up sign-in'}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={busyId === d.id}
                    onClick={() => void onLearnAs(d.id)}
                  >
                    Learn as…
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-danger-fg hover:text-danger-fg"
                    disabled={busyId === d.id}
                    onClick={() => setRemoveTarget(d)}
                  >
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-fg-muted">
          Tip: use Assign courses on a learner, or Assign to learners on a course page. No email is needed.{' '}
          <Link to="/courses" className="text-accent-fg hover:underline">
            Browse courses
          </Link>
        </p>
      </section>

      <FamilyDevicePanel />

      <AssignCoursesDialog
        learner={assignTarget}
        enrolledCourseCodes={
          assignTarget ? courses.filter((c) => c.dependentId === assignTarget.id).map((c) => c.courseCode) : []
        }
        onClose={() => setAssignTarget(null)}
        onAssigned={() => void reload()}
      />

      <LearnerSignInDialog
        learner={signInTarget}
        onClose={() => setSignInTarget(null)}
        onSaved={(updated) => {
          setDeps((prev) => prev.map((d) => (d.id === updated.id ? { ...d, ...updated } : d)))
          setSignInTarget(null)
        }}
      />

      <ConfirmDialog
        open={gradeCheckOpen}
        title={GRADE_CHECK_TITLE}
        description={
          <span>
            You entered grade &ldquo;{grade.trim()}&rdquo;, which usually means a child under 13, but you
            answered &ldquo;13 or older&rdquo;. Is {name.trim() || 'this learner'} 13 or older?
          </span>
        }
        confirmLabel="Yes, 13 or older"
        cancelLabel="Go back and change"
        onConfirm={() => {
          setGradeCheckOpen(false)
          void addLearner()
        }}
        onClose={() => setGradeCheckOpen(false)}
      />

      <ConfirmDialog
        open={removeTarget !== null}
        title="Remove learner?"
        description={
          removeTarget ? (
            <span>
              {removeTarget.displayName}&apos;s account will be closed and unlinked from yours
              {removeTarget.coppaMinor ? ', and your consent for this learner will be recorded as withdrawn' : ''}.
              This cannot be undone from the Learners page. Removing does not delete information that is
              already saved; to ask us to delete it, email {MANAGED_LEARNER_PRIVACY_EMAIL}.
            </span>
          ) : null
        }
        confirmLabel="Remove"
        variant="danger"
        busy={removeTarget !== null && busyId === removeTarget.id}
        onConfirm={() => void onRemoveConfirmed()}
        onClose={() => {
          if (busyId) return
          setRemoveTarget(null)
        }}
      />
    </div>
  )
}
