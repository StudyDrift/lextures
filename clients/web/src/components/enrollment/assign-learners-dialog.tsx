import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Dialog, InlineAlert } from '../ui'
import { useManagedLearners } from '../../hooks/use-family-account'
import { formatAddEnrollmentsMessage } from '../../lib/add-enrollments-message'
import { assignLearnersToCourse } from '../../lib/assign-learners-api'
import { MultiSelectChecklist } from './multi-select-checklist'

/** "Assign to…" for a course: pick one or more of your learners and enroll them as students. */
export function AssignLearnersDialog({
  open,
  onClose,
  courseCode,
  courseTitle,
  onAssigned,
}: {
  open: boolean
  onClose: () => void
  courseCode: string
  courseTitle?: string
  onAssigned?: () => void
}) {
  const { learners, loading } = useManagedLearners()
  const [selected, setSelected] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setSelected([])
    setError(null)
    setResult(null)
  }, [open])

  async function onAssign() {
    if (selected.length === 0) {
      setError('Choose at least one learner.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const res = await assignLearnersToCourse(courseCode, selected)
      setResult(formatAddEnrollmentsMessage(res, new Map(learners.map((l) => [l.id, l.displayName]))))
      setSelected([])
      onAssigned?.()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not assign learners.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      closeLabel="Close"
      title={courseTitle ? `Assign ${courseTitle}` : 'Assign course'}
      description="Your learners will see this course on their dashboard. No email is sent."
      footer={
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
            {result ? 'Done' : 'Cancel'}
          </Button>
          <Button type="button" onClick={() => void onAssign()} disabled={busy || learners.length === 0}>
            {busy ? 'Assigning…' : 'Assign'}
          </Button>
        </div>
      }
    >
      {loading ? (
        <p className="text-sm text-fg-muted">Loading learners…</p>
      ) : learners.length === 0 ? (
        <p className="text-sm text-fg-muted">
          You have not added any learners yet.{' '}
          <Link to="/learners" className="font-medium text-accent-fg hover:underline">
            Add a learner
          </Link>
        </p>
      ) : (
        <MultiSelectChecklist
          legend="Learners"
          items={learners.map((l) => ({
            id: l.id,
            label: l.displayName,
            description: l.gradeLevel ? `Grade ${l.gradeLevel}` : undefined,
          }))}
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
