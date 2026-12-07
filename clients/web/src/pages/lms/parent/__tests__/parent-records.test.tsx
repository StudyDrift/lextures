import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  fetchParentRecordsSettings: vi.fn(),
  fetchParentTranscript: vi.fn(),
  updateParentRecordsSettings: vi.fn(),
  setParentTranscriptCredits: vi.fn(),
  downloadTranscriptPDF: vi.fn(),
}))
const parentApi = vi.hoisted(() => ({ fetchParentChildren: vi.fn() }))

vi.mock('../../../../lib/parent-records-api', async (orig) => ({
  ...(await orig<typeof import('../../../../lib/parent-records-api')>()),
  ...api,
}))
vi.mock('../../../../lib/parent-api', () => parentApi)

import ParentRecordsPage from '../parent-records'
import { ParentRecordsTranscript } from '../parent-records-transcript'
import { parseCreditsDraft } from '../../../../lib/parent-records-api'

const settings = {
  schoolName: '',
  schoolYearStartMonth: 8,
  schoolYearStartDay: 1,
  currentSchoolYear: '2026-2027',
  currentFrom: '2026-08-01',
  currentTo: '2027-07-31',
  timeZone: 'America/Denver',
  today: '2026-12-06',
  hasLearners: false,
}

describe('ParentRecordsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows an add-your-first-learner empty state instead of controls (C2)', async () => {
    api.fetchParentRecordsSettings.mockResolvedValue(settings)
    render(
      <MemoryRouter>
        <ParentRecordsPage />
      </MemoryRouter>,
    )
    const link = await screen.findByRole('link', { name: /add a learner/i })
    expect(link).toHaveAttribute('href', '/learners')
    expect(screen.queryByRole('button', { name: /add offline hours/i })).toBeNull()
    expect(screen.queryByText(/failed to load/i)).toBeNull()
    expect(parentApi.fetchParentChildren).not.toHaveBeenCalled()
  })
})

describe('ParentRecordsTranscript', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('leaves short courses without credits and asks for the school name before export (C8)', async () => {
    api.fetchParentTranscript.mockResolvedValue({
      schoolYear: '2026-2027',
      schoolName: '',
      studentName: 'Kid',
      gradeLevel: '3',
      hoursPerCredit: 120,
      courses: [
        {
          courseId: 'c1',
          title: 'Starter Math',
          credits: null,
          creditsSource: '',
          suggestedCredits: null,
          loggedHours: 0.83,
          finalGrade: 'IP',
          termLabel: '',
        },
      ],
    })
    api.updateParentRecordsSettings.mockResolvedValue({ ...settings, schoolName: 'Maple Homeschool' })
    api.downloadTranscriptPDF.mockResolvedValue(undefined)
    const onSettingsSaved = vi.fn()

    render(
      <ParentRecordsTranscript
        studentId="kid-1"
        schoolYear="2026-2027"
        schoolName=""
        onSettingsSaved={onSettingsSaved}
        onMessage={() => {}}
      />,
    )
    const credits = await screen.findByRole('spinbutton', { name: /credits for starter math/i })
    expect(credits).toHaveValue(null)
    expect(screen.getByText(/in progress/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /download transcript/i }))
    const confirm = await screen.findByRole('button', { name: /save and download/i })
    expect(confirm).toBeDisabled()
    expect(screen.getByText(/courses without credits: 1/i)).toBeInTheDocument()

    fireEvent.change(screen.getByRole('textbox', { name: /homeschool name/i }), {
      target: { value: 'Maple Homeschool' },
    })
    expect(confirm).toBeEnabled()
    fireEvent.click(confirm)

    await waitFor(() => expect(api.downloadTranscriptPDF).toHaveBeenCalledWith('kid-1', '2026-2027'))
    expect(api.updateParentRecordsSettings).toHaveBeenCalledWith({ schoolName: 'Maple Homeschool' })
    expect(onSettingsSaved).toHaveBeenCalled()
    expect(api.setParentTranscriptCredits).not.toHaveBeenCalled()
  })

  it('parses credit drafts', () => {
    expect(parseCreditsDraft('')).toEqual({ ok: true, value: null })
    expect(parseCreditsDraft('0.5')).toEqual({ ok: true, value: 0.5 })
    expect(parseCreditsDraft('11')).toEqual({ ok: false })
    expect(parseCreditsDraft('abc')).toEqual({ ok: false })
  })
})
