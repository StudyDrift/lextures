import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MANAGED_LEARNER_CONSENT_NOTICE } from '../../../lib/managed-learner-consent-notice'
import { createDependent } from '../../../lib/managed-learners-api'
import LearnersPage from '../learners-page'

vi.mock('../../../context/platform-features-context', () => ({
  usePlatformFeatures: () => ({
    loading: false,
    ffHomeschoolManagedLearners: true,
  }),
}))

vi.mock('../../../lib/managed-learners-api', () => ({
  listDependents: vi.fn().mockResolvedValue([]),
  listDependentCourses: vi.fn().mockResolvedValue([]),
  createDependent: vi.fn().mockResolvedValue({}),
  deleteDependent: vi.fn(),
  startLearnAs: vi.fn(),
}))

vi.mock('../../../lib/family-sign-in-api', () => ({
  listFamilyDevices: vi.fn().mockResolvedValue([]),
  registerThisFamilyDevice: vi.fn(),
  revokeFamilyDevice: vi.fn(),
}))

const createMock = vi.mocked(createDependent)

async function renderPage() {
  render(
    <MemoryRouter>
      <LearnersPage />
    </MemoryRouter>,
  )
  await screen.findByText(/No learners yet/i)
}

function fillName(value = 'Alex') {
  fireEvent.change(screen.getByLabelText(/Display name/i), { target: { value } })
}

function fillGrade(value: string) {
  fireEvent.change(screen.getByLabelText(/Grade level/i), { target: { value } })
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Add learner' }))
}

describe('Learners page: adding a learner', () => {
  beforeEach(() => {
    createMock.mockClear()
  })

  it('has no default age answer and will not add a learner without one', async () => {
    await renderPage()
    expect(screen.getByRole('radio', { name: 'Yes, under 13' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'No, 13 or older' })).not.toBeChecked()

    fillName()
    submit()

    expect(await screen.findByText('Answer whether this learner is under 13.')).toBeInTheDocument()
    expect(createMock).not.toHaveBeenCalled()
  })

  it('adds a learner who is 13 or older without consent fields', async () => {
    await renderPage()
    fillName('Sam')
    fillGrade('10')
    fireEvent.click(screen.getByRole('radio', { name: 'No, 13 or older' }))
    expect(screen.queryByText(MANAGED_LEARNER_CONSENT_NOTICE.title)).not.toBeInTheDocument()
    submit()

    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(1))
    expect(createMock).toHaveBeenCalledWith({ displayName: 'Sam', gradeLevel: '10', under13: false })
  })

  it('shows the notice for an under-13 learner and requires separate consent', async () => {
    await renderPage()
    fillName()
    fillGrade('2')
    fireEvent.click(screen.getByRole('radio', { name: 'Yes, under 13' }))

    const notice = screen.getByRole('note')
    expect(notice).toHaveTextContent(MANAGED_LEARNER_CONSENT_NOTICE.title)
    for (const section of MANAGED_LEARNER_CONSENT_NOTICE.sections) {
      expect(notice).toHaveTextContent(section.heading)
      expect(notice).toHaveTextContent(section.body)
    }
    const consent = screen.getByRole('checkbox', { name: MANAGED_LEARNER_CONSENT_NOTICE.consentLabel })
    expect(consent).not.toBeChecked()

    submit()
    expect(
      await screen.findByText('Read the notice and tick the consent box to add a learner under 13.'),
    ).toBeInTheDocument()
    expect(createMock).not.toHaveBeenCalled()

    fireEvent.click(consent)
    submit()
    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(1))
    expect(createMock).toHaveBeenCalledWith({
      displayName: 'Alex',
      gradeLevel: '2',
      under13: true,
      parentalConsent: true,
      consentNoticeVersion: MANAGED_LEARNER_CONSENT_NOTICE.version,
    })
  })

  it('asks the parent to confirm when the grade suggests a child under 13', async () => {
    await renderPage()
    fillName()
    fillGrade('2')
    fireEvent.click(screen.getByRole('radio', { name: 'No, 13 or older' }))
    submit()

    expect(await screen.findByText("Check this learner's age")).toBeInTheDocument()
    expect(createMock).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Go back and change' }))
    await waitFor(() => expect(screen.queryByText("Check this learner's age")).not.toBeInTheDocument())
    expect(createMock).not.toHaveBeenCalled()

    submit()
    fireEvent.click(await screen.findByRole('button', { name: 'Yes, 13 or older' }))
    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(1))
    expect(createMock).toHaveBeenCalledWith({ displayName: 'Alex', gradeLevel: '2', under13: false })
  })
})
