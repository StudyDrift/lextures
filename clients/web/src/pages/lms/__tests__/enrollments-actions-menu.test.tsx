import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EnrollmentsActionsMenu } from '../enrollments-actions-menu'

const base = {
  canEnrollSelfAsStudent: true,
  onEnrollAsStudent: vi.fn(),
  enrollAsStudentBusy: false,
  onAddEnrollment: vi.fn(),
  groupsEnabled: false,
  canToggleGroups: false,
  onEnableGroups: vi.fn(),
  enableGroupsBusy: false,
}

describe('EnrollmentsActionsMenu', () => {
  it('lists Assign to learners first when provided', () => {
    const onAssignLearners = vi.fn()
    render(<EnrollmentsActionsMenu {...base} canEnrollSelfAsStudent={false} onAssignLearners={onAssignLearners} />)
    fireEvent.click(screen.getByRole('button', { name: /Actions/ }))
    const items = screen.getAllByRole('menuitem')
    expect(items[0]).toHaveTextContent('Assign to learners')
    expect(screen.queryByRole('menuitem', { name: /Test Student/ })).not.toBeInTheDocument()
    fireEvent.click(items[0])
    expect(onAssignLearners).toHaveBeenCalledTimes(1)
  })

  it('keeps the staff items when no family action is given', () => {
    render(<EnrollmentsActionsMenu {...base} />)
    fireEvent.click(screen.getByRole('button', { name: /Actions/ }))
    expect(screen.getByRole('menuitem', { name: /Add Test Student seat/ })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /Add enrollment/ })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /Assign to learners/ })).not.toBeInTheDocument()
  })
})
