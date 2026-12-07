import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Button,
  Callout,
  Dialog,
  Field,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui'
import {
  downloadTranscriptPDF,
  fetchParentTranscript,
  parseCreditsDraft,
  ParentRecordsError,
  SCHOOL_NAME_REQUIRED,
  setParentTranscriptCredits,
  updateParentRecordsSettings,
  type ParentRecordsSettings,
  type ParentTranscriptPreview,
} from '../../../lib/parent-records-api'

type Props = {
  studentId: string
  schoolYear: string
  schoolName: string
  onSettingsSaved: (settings: ParentRecordsSettings) => void
  onMessage: (message: string) => void
}

function draftsFrom(preview: ParentTranscriptPreview): Record<string, string> {
  const out: Record<string, string> = {}
  for (const c of preview.courses) out[c.courseId] = c.credits == null ? '' : String(c.credits)
  return out
}

/**
 * Year-end transcript (C8): per-course credits set by the parent, and a confirmation step that
 * asks for the homeschool name before the first export.
 */
export function ParentRecordsTranscript({ studentId, schoolYear, schoolName, onSettingsSaved, onMessage }: Props) {
  const { t } = useTranslation('parent')
  const [preview, setPreview] = useState<ParentTranscriptPreview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [nameDraft, setNameDraft] = useState(schoolName)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!studentId || !schoolYear) return
    setError(null)
    try {
      const data = await fetchParentTranscript(studentId, { schoolYear })
      setPreview(data)
      setDrafts(draftsFrom(data))
    } catch (e) {
      setPreview(null)
      setError(e instanceof Error ? e.message : t('parent.records.transcriptLoadError'))
    }
  }, [studentId, schoolYear, t])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    setNameDraft(schoolName)
  }, [schoolName])

  const invalidCourse = preview?.courses.find((c) => !parseCreditsDraft(drafts[c.courseId] ?? '').ok)
  const unsetCount = preview?.courses.filter((c) => (drafts[c.courseId] ?? '').trim() === '').length ?? 0
  const needsName = schoolName.trim() === ''

  async function confirmAndDownload() {
    if (!preview || invalidCourse) return
    if (needsName && nameDraft.trim() === '') return
    setBusy(true)
    try {
      if (needsName) {
        onSettingsSaved(await updateParentRecordsSettings({ schoolName: nameDraft.trim() }))
      }
      for (const c of preview.courses) {
        const parsed = parseCreditsDraft(drafts[c.courseId] ?? '')
        if (parsed.ok && parsed.value !== c.credits) {
          await setParentTranscriptCredits(studentId, c.courseId, parsed.value)
        }
      }
      await downloadTranscriptPDF(studentId, schoolYear)
      setConfirmOpen(false)
      onMessage(t('parent.records.downloadOk'))
      await load()
    } catch (e) {
      if (e instanceof ParentRecordsError && e.code === SCHOOL_NAME_REQUIRED) {
        onMessage(t('parent.records.schoolNameRequired'))
      } else {
        onMessage(e instanceof Error ? e.message : t('parent.records.downloadError'))
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-3" aria-labelledby="records-transcript-heading">
      <h2 id="records-transcript-heading" className="text-lg font-semibold text-fg-default">
        {t('parent.records.transcriptHeading')}
      </h2>
      <p className="text-sm text-fg-muted">{t('parent.records.transcriptHelp')}</p>
      <p className="text-xs text-fg-muted">
        {t('parent.records.creditsHelp', { hours: preview?.hoursPerCredit ?? 120 })}
      </p>
      {error && <p className="text-sm text-danger-fg">{error}</p>}
      {preview && preview.courses.length === 0 && (
        <p className="text-sm text-fg-muted">{t('parent.records.transcriptEmpty')}</p>
      )}
      {preview && preview.courses.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('parent.records.course')}</TableHead>
              <TableHead>{t('parent.records.loggedHours')}</TableHead>
              <TableHead>{t('parent.records.grade')}</TableHead>
              <TableHead>{t('parent.records.credits')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {preview.courses.map((c) => (
              <TableRow key={c.courseId}>
                <TableCell>{c.title}</TableCell>
                <TableCell>{c.loggedHours.toFixed(2)}</TableCell>
                <TableCell>
                  {c.finalGrade === 'IP' ? t('parent.records.inProgress') : c.finalGrade}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      type="number"
                      min={0}
                      max={10}
                      step={0.25}
                      className="w-24"
                      aria-label={t('parent.records.creditsFor', { course: c.title })}
                      placeholder={t('parent.records.creditsUnset')}
                      value={drafts[c.courseId] ?? ''}
                      onChange={(e) => setDrafts((d) => ({ ...d, [c.courseId]: e.target.value }))}
                    />
                    {c.suggestedCredits != null && (drafts[c.courseId] ?? '') === '' && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setDrafts((d) => ({ ...d, [c.courseId]: String(c.suggestedCredits) }))
                        }
                      >
                        {t('parent.records.useSuggested', { credits: c.suggestedCredits.toFixed(2) })}
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Button
        type="button"
        size="sm"
        disabled={!studentId || !preview}
        onClick={() => setConfirmOpen(true)}
      >
        {t('parent.records.downloadTranscript')}
      </Button>

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={t('parent.records.confirmTitle')}
        description={t('parent.records.confirmBody')}
        closeLabel={t('parent.records.cancel')}
        footer={
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setConfirmOpen(false)}>
              {t('parent.records.cancel')}
            </Button>
            <Button
              type="button"
              disabled={busy || Boolean(invalidCourse) || (needsName && nameDraft.trim() === '')}
              onClick={() => void confirmAndDownload()}
            >
              {t('parent.records.confirmDownload')}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          {needsName && (
            <Field label={t('parent.records.schoolName')} required description={t('parent.records.schoolNamePrompt')}>
              <Input
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder={t('parent.records.schoolNamePlaceholder')}
              />
            </Field>
          )}
          {invalidCourse && (
            <Callout tone="danger">{t('parent.records.creditsInvalid', { course: invalidCourse.title })}</Callout>
          )}
          {unsetCount > 0 && !invalidCourse && (
            <Callout tone="warning">{t('parent.records.creditsUnsetWarning', { count: unsetCount })}</Callout>
          )}
          <p className="text-xs text-fg-muted">{t('parent.records.transcriptLegend')}</p>
        </div>
      </Dialog>
    </section>
  )
}
