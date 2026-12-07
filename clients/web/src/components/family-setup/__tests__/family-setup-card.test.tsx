import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FamilySetupCard } from '../family-setup-card'
import { useFamilySetup } from '../../../hooks/use-family-setup'
import type { DependentCourseEnrollment, ManagedDependent } from '../../../lib/managed-learners-api'

const api = vi.hoisted(() => ({
  listDependents: vi.fn<() => Promise<ManagedDependent[]>>(),
  listDependentCourses: vi.fn<() => Promise<DependentCourseEnrollment[]>>(),
}))

vi.mock('../../../lib/managed-learners-api', () => api)

function Harness({ onSkip = () => {} }: { onSkip?: () => void }) {
  const setup = useFamilySetup(true)
  return <FamilySetupCard setup={setup} onSkip={onSkip} />
}

function renderCard(onSkip?: () => void) {
  return render(
    <MemoryRouter>
      <Harness onSkip={onSkip} />
    </MemoryRouter>,
  )
}

const ava: ManagedDependent = {
  id: 'kid-1',
  displayName: 'Ava',
  relationship: 'parent',
  linkId: 'l1',
  status: 'active',
  coppaMinor: true,
  createdAt: '2026-12-01T00:00:00Z',
  signInMethod: 'none',
}

describe('FamilySetupCard', () => {
  beforeEach(() => {
    api.listDependents.mockReset()
    api.listDependentCourses.mockReset()
  })

  it('starts by asking the parent to add a child', async () => {
    api.listDependents.mockResolvedValue([])
    api.listDependentCourses.mockResolvedValue([])
    renderCard()
    expect(await screen.findByRole('heading', { name: /set up your family/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /add a child/i })).toHaveAttribute('href', '/learners')
    expect(screen.getByText(/0 of 3 done/i)).toBeInTheDocument()
  })

  it('offers starter courses once a child exists', async () => {
    api.listDependents.mockResolvedValue([ava])
    api.listDependentCourses.mockResolvedValue([])
    renderCard()
    expect(await screen.findByRole('link', { name: /browse starter courses/i })).toHaveAttribute(
      'href',
      '/starter-library',
    )
    expect(screen.getByRole('button', { name: /use a course i have/i })).toBeInTheDocument()
  })

  it('asks for the child sign-in after a course is assigned', async () => {
    api.listDependents.mockResolvedValue([ava])
    api.listDependentCourses.mockResolvedValue([
      { dependentId: 'kid-1', displayName: 'Ava', courseCode: 'C-1', courseTitle: 'Math', enrollmentId: 'e1' },
    ])
    renderCard()
    expect(await screen.findByRole('button', { name: /set up sign-in for ava/i })).toBeInTheDocument()
  })

  it('renders nothing once setup is complete', async () => {
    api.listDependents.mockResolvedValue([{ ...ava, signInMethod: 'pin' }])
    api.listDependentCourses.mockResolvedValue([
      { dependentId: 'kid-1', displayName: 'Ava', courseCode: 'C-1', courseTitle: 'Math', enrollmentId: 'e1' },
    ])
    const { container } = renderCard()
    await vi.waitFor(() => expect(api.listDependentCourses).toHaveBeenCalled())
    await new Promise((r) => setTimeout(r, 0))
    expect(container).toBeEmptyDOMElement()
  })

  it('lets the parent skip setup', async () => {
    api.listDependents.mockResolvedValue([])
    api.listDependentCourses.mockResolvedValue([])
    const onSkip = vi.fn()
    renderCard(onSkip)
    await userEvent.click(await screen.findByRole('button', { name: /skip for now/i }))
    expect(onSkip).toHaveBeenCalled()
  })
})
