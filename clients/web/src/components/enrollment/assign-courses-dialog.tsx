import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Dialog, InlineAlert } from '../ui'
import {
  assignLearnerToCourses,
  listTeachableCourses,
  type TeachableCourse,
} from '../../lib/assign-learners-api'
import { MultiSelectChecklist } from './multi-select-checklist'

/** "Assign to…" on a learner card: pick one or more of your courses and enroll the learner in each. */
export function AssignCoursesDialog({
  learner,
  enrolledCourseCodes,
  onClose,
  onAssigned,
}: {
  learner: { id: string; displayName: string } | null
  /** Courses the learner is already in; shown as already assigned. */
  enrolledCourseCodes: readonly string[]
  onClose: () => void
  onAssigned?: () => void
}) {
  const open = learner !== null
  const [courses, setCourses] = useState<TeachableCourse[] | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setSelected([])
    setError(null)
    setResult(null)
    let cancelled = false
    void listTeachableCourses()
      .then((rows) => {
        if (!cancelled) setCourses(rows)
      })
      .catch((e: unknown) => {
        if (cancelled) return
        setCourses([])
        setError(e instanceof Error ? e.message : 'Could not load your courses.')
      })
    return () => {
      cancelled = true
    }
  }, [open])

  const available = (courses ?? []).filter((c) => !enrolledCourseCodes.includes(c.courseCode))

  async function onAssign() {
    if (!learner) return
    if (selected.length === 0) {
      setError('Choose at least one course.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const outcome = await assignLearnerToCourses(learner.id, selected)
      const title = (code: string) => courses?.find((c) => c.courseCode === code)?.title ?? code
      const parts: string[] = []
      if (outcome.assigned.length) parts.push(`Assigned ${outcome.assigned.map(title).join(', ')}`)
      if (outcome.alreadyEnrolled.length) parts.push(`Already in ${outcome.alreadyEnrolled.map(title).join(', ')}`)
      setResult(parts.length ? `${parts.join('. ')}.` : null)
      if (outcome.failed.length) {
        setError(outcome.failed.map((f) => `${title(f.courseCode)}: ${f.message}`).join(' '))
      }
      setSelected([])
      if (outcome.assigned.length) onAssigned?.()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      closeLabel="Close"
      title={learner ? `Assign courses to ${learner.displayName}` : 'Assign courses'}
      description="They will see these courses on their dashboard."
      footer={
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            {result ? 'Done' : 'Cancel'}
          </Button>
          <Button type="button" onClick={() => void onAssign()} disabled={busy || available.length === 0}>
            {busy ? 'Assigning…' : 'Assign'}
          </Button>
        </div>
      }
    >
      {courses === null ? (
        <p className="text-sm text-fg-muted">Loading your courses…</p>
      ) : available.length === 0 ? (
        <p className="text-sm text-fg-muted">
          {courses.length === 0 ? 'You have no courses yet. ' : `${learner?.displayName ?? 'This learner'} is already in all of your courses. `}
          <Link to="/courses/create" className="font-medium text-accent-fg hover:underline">
            Create a course
          </Link>
        </p>
      ) : (
        <MultiSelectChecklist
          legend="Courses"
          items={available.map((c) => ({ id: c.courseCode, label: c.title }))}
          selected={selected}
          onChange={setSelected}
          disabled={busy}
        />
      )}
      {error ? (
        <InlineAlert tone="danger" className="mt-3">
          {error}
        </InlineAlert>
      ) : null}
      {result ? (
        <InlineAlert tone="success" className="mt-3">
          {result}
        </InlineAlert>
      ) : null}
    </Dialog>
  )
}
