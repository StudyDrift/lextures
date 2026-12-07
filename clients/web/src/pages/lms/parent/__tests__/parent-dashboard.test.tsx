import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ParentDashboard from '../parent-dashboard'

const api = vi.hoisted(() => ({
  fetchParentChildren: vi.fn(),
  fetchParentHome: vi.fn(),
  fetchParentStudentAssignments: vi.fn(),
  fetchParentStudentAttendanceSummary: vi.fn(),
  fetchParentStudentBehavior: vi.fn(),
  fetchParentStudentGrades: vi.fn(),
  fetchParentStudentReportCards: vi.fn(),
}))

vi.mock('../../../../lib/parent-api', () => api)

describe('ParentDashboard', () => {
  beforeEach(() => {
    localStorage.clear()
    api.fetchParentChildren.mockResolvedValue({ children: [] })
    api.fetchParentHome.mockResolvedValue({ children: [], weekStart: '', weekEnd: '', timezone: 'UTC' })
  })

  it('shows the add-your-first-learner empty state for a new family (C2)', async () => {
    render(
      <MemoryRouter>
        <ParentDashboard />
      </MemoryRouter>,
    )
    expect(await screen.findByRole('link', { name: /add your first learner/i })).toHaveAttribute('href', '/learners')
    expect(screen.queryByText(/failed to load/i)).not.toBeInTheDocument()
  })

  it('has no persona toggle (M2)', async () => {
    render(
      <MemoryRouter>
        <ParentDashboard />
      </MemoryRouter>,
    )
    await screen.findByRole('link', { name: /add your first learner/i })
    expect(screen.queryByRole('button', { name: /teacher dashboard/i })).not.toBeInTheDocument()
  })
})
