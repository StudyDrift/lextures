import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { createKitFromTemplate, listQuizTemplates, type QuizKit } from '../../lib/live-quiz-api'
import { toastMutationError } from '../../lib/lms-toast'
import { Button, Dialog } from '../ui'

type Props = {
  courseCode: string
  open: boolean
  onClose: () => void
  onCreated: (kit: QuizKit) => void
}

export function TemplatePickerDialog({ courseCode, open, onClose, onCreated }: Props) {
  const { t } = useTranslation('common')
  const [templates, setTemplates] = useState<QuizKit[]>([])
  const [loading, setLoading] = useState(false)
  const [creatingId, setCreatingId] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setLoading(true)
    void listQuizTemplates({ courseCode })
      .then(setTemplates)
      .catch((err) => toastMutationError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false))
  }, [open, courseCode])

  async function handleCreate(templateId: string) {
    setCreatingId(templateId)
    try {
      const kit = await createKitFromTemplate(templateId, courseCode)
      onCreated(kit)
      onClose()
    } catch (err) {
      toastMutationError(err instanceof Error ? err.message : String(err))
    } finally {
      setCreatingId(null)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('liveQuiz.template.pickerTitle')}
      description={t('liveQuiz.template.pickerSubtitle')}
      closeLabel={t('dialogs.close')}
      size="xl"
      footer={
        <Button variant="ghost" onClick={onClose}>
          {t('dialogs.cancel')}
        </Button>
      }
    >
      {loading ? (
        <p className="text-sm text-fg-muted">{t('common.loading')}</p>
      ) : templates.length === 0 ? (
        <p className="text-sm text-fg-muted">{t('liveQuiz.template.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {templates.map((tmpl) => (
            <li
              key={tmpl.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border-default p-3"
            >
              <div>
                <p className="font-medium text-fg-default">{tmpl.title}</p>
                {tmpl.description ? (
                  <p className="mt-0.5 text-sm text-fg-muted">{tmpl.description}</p>
                ) : null}
                <p className="mt-1 text-xs text-fg-muted">
                  {tmpl.templateScope ?? 'system'} ·{' '}
                  {t('liveQuiz.gallery.questionCount', { count: tmpl.questionCount })}
                </p>
              </div>
              <Button
                disabled={creatingId === tmpl.id}
                onClick={() => void handleCreate(tmpl.id)}
              >
                {creatingId === tmpl.id ? t('common.loading') : t('liveQuiz.template.use')}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  )
}
