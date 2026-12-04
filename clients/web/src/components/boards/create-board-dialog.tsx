import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  createBoard,
  createBoardFromTemplate,
  duplicateBoard,
  fetchBoardCopyJob,
  listBoardTemplates,
  listBoards,
  type Board,
  type BoardCopyJob,
  type BoardCopyMode,
  type BoardTemplate,
  type BoardTemplateScope,
} from '../../lib/boards-api'
import { toastMutationError } from '../../lib/lms-toast'
import { Button, Dialog } from '../ui'

type Tab = 'blank' | 'templates' | 'duplicate'

type Props = {
  open: boolean
  onClose: () => void
  courseCode: string
  onCreated: (board: Board) => void
}

export function CreateBoardDialog({ open, onClose, courseCode, onCreated }: Props) {
  const { t, i18n } = useTranslation('common')
  const formId = useId()
  const [tab, setTab] = useState<Tab>('blank')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [scopeFilter, setScopeFilter] = useState<BoardTemplateScope | ''>('')
  const [templateQuery, setTemplateQuery] = useState('')
  const [templates, setTemplates] = useState<BoardTemplate[]>([])
  const [templatesLoading, setTemplatesLoading] = useState(false)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)

  const [boards, setBoards] = useState<Board[]>([])
  const [boardsLoading, setBoardsLoading] = useState(false)
  const [sourceBoardId, setSourceBoardId] = useState('')
  const [copyMode, setCopyMode] = useState<BoardCopyMode>('structure')
  const [copyJob, setCopyJob] = useState<BoardCopyJob | null>(null)

  useEffect(() => {
    if (!open) return
    setTab('blank')
    setTitle('')
    setDescription('')
    setSelectedTemplateId(null)
    setSourceBoardId('')
    setCopyMode('structure')
    setCopyJob(null)
    setTemplateQuery('')
    setScopeFilter('')
  }, [open])

  useEffect(() => {
    if (!open || tab !== 'templates') return
    let cancelled = false
    setTemplatesLoading(true)
    void listBoardTemplates({
      scope: scopeFilter || undefined,
      courseCode,
      q: templateQuery.trim() || undefined,
      locale: i18n.language,
    })
      .then((list) => {
        if (!cancelled) setTemplates(list)
      })
      .catch(() => {
        if (!cancelled) setTemplates([])
      })
      .finally(() => {
        if (!cancelled) setTemplatesLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, tab, scopeFilter, templateQuery, courseCode, i18n.language])

  useEffect(() => {
    if (!open || tab !== 'duplicate') return
    let cancelled = false
    setBoardsLoading(true)
    void listBoards(courseCode)
      .then((list) => {
        if (!cancelled) setBoards(list)
      })
      .catch(() => {
        if (!cancelled) setBoards([])
      })
      .finally(() => {
        if (!cancelled) setBoardsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, tab, courseCode])

  useEffect(() => {
    if (!copyJob || copyJob.status === 'completed' || copyJob.status === 'failed') return
    const timer = window.setInterval(() => {
      void fetchBoardCopyJob(courseCode, copyJob.id)
        .then((job) => {
          setCopyJob(job)
          if (job.status === 'completed' && job.resultBoardId) {
            onCreated({
              id: job.resultBoardId,
              courseId: '',
              title: job.title,
              description: '',
              slug: '',
              archived: false,
              layout: 'wall',
              layoutLocked: false,
              settings: {},
              reactionMode: 'none',
              assignmentId: null,
              visibility: 'course',
              visibilityTarget: null,
              attribution: 'named',
              canPost: true,
              canInteract: true,
              canArrange: false,
              moderationMode: 'open',
              filterAction: 'flag',
              locked: false,
              frozenUntil: null,
              createdBy: null,
              createdAt: job.updatedAt,
              updatedAt: job.updatedAt,
            })
          }
        })
        .catch(() => {
          /* keep polling */
        })
    }, 1500)
    return () => window.clearInterval(timer)
  }, [copyJob, courseCode, onCreated])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setCopyJob(null)
    try {
      if (tab === 'blank') {
        if (!title.trim()) return
        const created = await createBoard(courseCode, title.trim(), description.trim())
        onCreated(created)
        return
      }
      if (tab === 'templates') {
        if (!selectedTemplateId) return
        const tmpl = templates.find((x) => x.id === selectedTemplateId)
        const created = await createBoardFromTemplate(
          courseCode,
          selectedTemplateId,
          title.trim() || tmpl?.title,
          description.trim(),
        )
        onCreated(created)
        return
      }
      if (!sourceBoardId) return
      const result = await duplicateBoard(
        courseCode,
        sourceBoardId,
        copyMode,
        title.trim() || undefined,
        description.trim(),
      )
      if (result.kind === 'job') {
        setCopyJob(result.job)
        return
      }
      onCreated(result.board)
    } catch (err) {
      toastMutationError(err instanceof Error ? err.message : String(err))
    } finally {
      setSubmitting(false)
    }
  }

  const canSubmit =
    tab === 'blank'
      ? !!title.trim()
      : tab === 'templates'
        ? !!selectedTemplateId
        : !!sourceBoardId

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('boards.create.dialogTitle')}
      description={t('boards.create.dialogSubtitle')}
      closeLabel={t('dialogs.close')}
      size="xl"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('dialogs.cancel')}
          </Button>
          <Button
            type="submit"
            form={formId}
            disabled={submitting || !canSubmit || (!!copyJob && copyJob.status !== 'failed')}
          >
            {submitting ? t('common.loading') : t('boards.create.submit')}
          </Button>
        </>
      }
    >
      <div
        className="flex gap-1 border-b border-border-default"
        role="tablist"
        aria-label={t('boards.create.tabsAria')}
      >
        {(
          [
            ['blank', 'boards.create.tabBlank'],
            ['templates', 'boards.create.tabTemplates'],
            ['duplicate', 'boards.create.tabDuplicate'],
          ] as const
        ).map(([id, labelKey]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            id={`create-board-tab-${id}`}
            aria-controls={`create-board-panel-${id}`}
            onClick={() => setTab(id)}
            className={`px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${ tab === id ? 'border-b-2 border-accent-solid text-accent-fg' : 'text-fg-muted hover:text-fg-default dark:text-fg-muted dark:hover:text-fg-default' }`}
          >
            {t(labelKey)}
          </button>
        ))}
      </div>

      <form
        id={formId}
        onSubmit={(e) => {
          void handleSubmit(e)
        }}
      >
        <div
          id={`create-board-panel-${tab}`}
          role="tabpanel"
          aria-labelledby={`create-board-tab-${tab}`}
          className="space-y-3 pt-3"
        >
          {tab === 'templates' ? (
            <>
              <div className="flex flex-wrap gap-2" role="group" aria-label={t('boards.template.filterAria')}>
                {(
                  [
                    ['', 'boards.template.filterAll'],
                    ['builtin', 'boards.template.filterBuiltin'],
                    ['course', 'boards.template.filterCourse'],
                    ['org', 'boards.template.filterOrg'],
                  ] as const
                ).map(([value, labelKey]) => (
                  <button
                    key={value || 'all'}
                    type="button"
                    onClick={() => setScopeFilter(value)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium ${ scopeFilter === value ? 'bg-accent-solid text-white' : 'bg-surface-sunken text-fg-muted dark:bg-surface-overlay dark:text-fg-default' }`}
                  >
                    {t(labelKey)}
                  </button>
                ))}
              </div>
              <label className="block text-sm">
                <span className="sr-only">{t('boards.template.search')}</span>
                <input
                  type="search"
                  value={templateQuery}
                  onChange={(e) => setTemplateQuery(e.target.value)}
                  placeholder={t('boards.template.search')}
                  className="w-full rounded-md border border-border-strong px-3 py-2 text-sm dark:border-border-default dark:bg-surface-overlay"
                />
              </label>
              {templatesLoading ? (
                <p className="text-sm text-fg-muted">{t('common.loading')}</p>
              ) : templates.length === 0 ? (
                <p className="text-sm text-fg-muted">{t('boards.template.empty')}</p>
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2" role="listbox" aria-label={t('boards.template.galleryAria')}>
                  {templates.map((tmpl) => {
                    const selected = selectedTemplateId === tmpl.id
                    return (
                      <li key={tmpl.id}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            setSelectedTemplateId(tmpl.id)
                            if (!title.trim()) setTitle(tmpl.title)
                          }}
                          className={`w-full rounded-md border p-3 text-start transition-[background-color,color,border-color] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${ selected ? 'border-accent-solid bg-accent-surface' : 'border-border-default hover:border-accent-border dark:border-border-default' }`}
                        >
                          <span className="block font-medium text-fg-default">
                            {tmpl.title}
                          </span>
                          <span className="mt-1 block text-xs text-fg-muted">
                            {tmpl.description}
                          </span>
                          {tmpl.tags.length > 0 ? (
                            <span className="mt-2 flex flex-wrap gap-1">
                              {tmpl.tags.slice(0, 4).map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded bg-surface-sunken px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-fg-muted dark:bg-surface-overlay dark:text-fg-muted"
                                >
                                  {tag}
                                </span>
                              ))}
                            </span>
                          ) : null}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </>
          ) : null}

          {tab === 'duplicate' ? (
            <>
              {boardsLoading ? (
                <p className="text-sm text-fg-muted">{t('common.loading')}</p>
              ) : boards.length === 0 ? (
                <p className="text-sm text-fg-muted">
                  {t('boards.create.duplicateEmpty')}
                </p>
              ) : (
                <label className="block text-sm">
                  <span className="font-medium text-fg-default">
                    {t('boards.create.sourceBoard')}
                  </span>
                  <select
                    value={sourceBoardId}
                    onChange={(e) => setSourceBoardId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border-strong px-3 py-2 text-sm dark:border-border-default dark:bg-surface-overlay"
                    required
                  >
                    <option value="">{t('boards.create.sourceBoardPlaceholder')}</option>
                    {boards.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium text-fg-default">
                  {t('boards.create.copyMode')}
                </legend>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="radio"
                    name="copy-mode"
                    checked={copyMode === 'structure'}
                    onChange={() => setCopyMode('structure')}
                    className="mt-1"
                  />
                  <span>
                    <span className="font-medium">{t('boards.create.modeStructure')}</span>
                    <span className="block text-xs text-fg-muted">
                      {t('boards.create.modeStructureHint')}
                    </span>
                  </span>
                </label>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="radio"
                    name="copy-mode"
                    checked={copyMode === 'full'}
                    onChange={() => setCopyMode('full')}
                    className="mt-1"
                  />
                  <span>
                    <span className="font-medium">{t('boards.create.modeFull')}</span>
                    <span className="block text-xs text-fg-muted">
                      {t('boards.create.modeFullHint')}
                    </span>
                  </span>
                </label>
              </fieldset>
              {copyJob ? (
                <div className="rounded-md border border-border-default p-3 dark:border-border-default" role="status">
                  <p className="text-sm font-medium text-fg-default">
                    {copyJob.status === 'failed'
                      ? t('boards.create.copyFailed')
                      : t('boards.create.copyProgress', { progress: copyJob.progress })}
                  </p>
                  <div className="mt-2 h-2 overflow-hidden rounded bg-surface-sunken">
                    <div
                      className="h-full bg-accent-solid motion-safe:transition-[width]"
                      style={{ width: `${Math.min(100, Math.max(0, copyJob.progress))}%` }}
                    />
                  </div>
                  {copyJob.status === 'failed' && copyJob.error ? (
                    <p className="mt-2 text-xs text-danger-fg">{copyJob.error}</p>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : null}

          <div>
            <label
              className="block text-sm font-medium text-fg-muted"
              htmlFor="create-board-title"
            >
              {t('boards.create.titleLabel')}
              {tab !== 'blank' ? (
                <span className="font-normal text-fg-muted"> ({t('boards.create.titleOptional')})</span>
              ) : null}
            </label>
            <input
              id="create-board-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              required={tab === 'blank'}
              className="mt-1 w-full rounded-md border border-border-strong px-3 py-2 text-sm shadow-sm focus:border-accent-solid focus:outline-none focus:ring-1 focus:ring-focus-ring dark:border-border-default dark:bg-surface-overlay dark:text-fg-default"
            />
          </div>
          <div>
            <label
              className="block text-sm font-medium text-fg-muted"
              htmlFor="create-board-description"
            >
              {t('boards.create.descriptionLabel')}
            </label>
            <textarea
              id="create-board-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="mt-1 w-full rounded-md border border-border-strong px-3 py-2 text-sm shadow-sm focus:border-accent-solid focus:outline-none focus:ring-1 focus:ring-focus-ring dark:border-border-default dark:bg-surface-overlay dark:text-fg-default"
            />
          </div>
        </div>
      </form>
    </Dialog>
  )
}
