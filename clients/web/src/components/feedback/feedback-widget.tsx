import { useRef, useState, type RefObject } from 'react'
import { MessageSquarePlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { usePlatformFeatures } from '../../context/platform-features-context'
import { Button } from '../ui'
import { FeedbackDialog } from './feedback-dialog'

function FeedbackWidgetTrigger({
  open,
  label,
  onOpen,
  triggerRef,
}: {
  open: boolean
  label: string
  onOpen: () => void
  triggerRef: RefObject<HTMLButtonElement | null>
}) {
  // Secondary styling (M8): feedback is always available but must not compete with the page's
  // one primary action.
  return (
    <Button
      ref={triggerRef}
      type="button"
      variant="secondary"
      aria-label={label}
      aria-expanded={open}
      aria-haspopup="dialog"
      onClick={onOpen}
      data-testid="feedback-widget-trigger"
      className="h-9 shrink-0 gap-1 px-2 text-xs md:px-2.5"
    >
      <MessageSquarePlus className="h-4 w-4 shrink-0" aria-hidden />
      <span className="hidden max-w-[8rem] truncate lg:inline">{label}</span>
    </Button>
  )
}

export function FeedbackWidgetMenu() {
  const { ffFeedback } = usePlatformFeatures()
  const { t } = useTranslation('common')
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const label = t('feedback.button')

  if (!ffFeedback) return null

  function handleClose() {
    setOpen(false)
    window.setTimeout(() => triggerRef.current?.focus(), 0)
  }

  return (
    <>
      <FeedbackWidgetTrigger
        open={open}
        label={label}
        triggerRef={triggerRef}
        onOpen={() => setOpen(true)}
      />
      <FeedbackDialog open={open} onClose={handleClose} />
    </>
  )
}
