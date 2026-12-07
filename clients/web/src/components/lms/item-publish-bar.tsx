import { useEffect, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Badge, Button } from '../ui'
import { fetchCourseStructure, patchCourseStructureItem } from '../../lib/courses-api'
import { toastMutationError, toastSaveOk } from '../../lib/lms-toast'

/**
 * Draft / published state for an assignment or quiz, with a one-click Publish (or Hide) action, so a
 * new item is not left as a hidden draft by accident (M4).
 */
export function ItemPublishBar({
  courseCode,
  itemId,
  kindLabel,
}: {
  courseCode: string
  itemId: string
  /** "assignment" or "quiz", used in the status text. */
  kindLabel: string
}) {
  const [published, setPublished] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    void fetchCourseStructure(courseCode)
      .then((items) => {
        if (cancelled) return
        const item = items.find((it) => it.id === itemId)
        setPublished(item ? item.published : null)
      })
      .catch(() => {
        if (!cancelled) setPublished(null)
      })
    return () => {
      cancelled = true
    }
  }, [courseCode, itemId])

  if (published === null) return null

  async function toggle() {
    const next = !published
    setBusy(true)
    try {
      const updated = await patchCourseStructureItem(courseCode, itemId, { published: next })
      setPublished(updated.published)
      toastSaveOk(updated.published ? 'Published. Learners can see it now.' : 'Hidden from learners.')
    } catch (e) {
      toastMutationError(e instanceof Error ? e.message : 'Could not change visibility.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
        published ? 'border-border-default bg-surface-raised' : 'border-warning-border bg-warning-surface'
      }`}
      data-testid="item-publish-bar"
    >
      <div className="flex min-w-0 items-center gap-2">
        <Badge tone={published ? 'success' : 'warning'}>{published ? 'Published' : 'Draft'}</Badge>
        <p className="text-sm text-fg-default">
          {published
            ? `Learners can see this ${kindLabel}.`
            : `Learners can't see this ${kindLabel} yet. Publish it when it's ready.`}
        </p>
      </div>
      <Button
        type="button"
        size="sm"
        variant={published ? 'secondary' : 'primary'}
        disabled={busy}
        onClick={() => void toggle()}
      >
        {published ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
        {busy ? 'Saving…' : published ? 'Hide from learners' : 'Publish'}
      </Button>
    </div>
  )
}
