import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SubmissionGradingPanel } from '../submission-grading-panel'

vi.mock('../../../context/platform-features-context', () => ({
  usePlatformFeatures: () => ({ graderAgentEnabled: false }),
}))

vi.mock('../../../lib/courses-api', () => ({
  fetchAssignmentStudentGrade: vi.fn(),
  fetchCourseCanvasLink: vi.fn(async () => ({ linked: false, gradeSyncEnabled: false })),
  fetchCourseEnrollmentsList: vi.fn(async () => []),
  fetchCourseMyGrades: vi.fn(),
  fetchModuleAssignment: vi.fn(),
  fetchSubmissionGrade: vi.fn(),
  postGraderAgentRegradeRequest: vi.fn(),
  putAssignmentStudentGrade: vi.fn(),
  putSubmissionGrade: vi.fn(),
}))

import {
  fetchCourseEnrollmentsList,
  fetchCourseMyGrades,
  fetchSubmissionGrade,
} from '../../../lib/courses-api'

function myGrades(grades: Record<string, string>, heldGradeItemIds: string[] = []) {
  return {
    columns: [],
    grades,
    displayGrades: {},
    assignmentGroups: [],
    heldGradeItemIds,
  }
}

describe('SubmissionGradingPanel student view', () => {
  beforeEach(() => {
    vi.mocked(fetchSubmissionGrade).mockReset()
    vi.mocked(fetchCourseEnrollmentsList).mockClear()
    // Falls back to asking the grade endpoint when /my-grades is unavailable.
    vi.mocked(fetchCourseMyGrades).mockReset().mockRejectedValue(new Error('unavailable'))
  })

  it('skips the staff roster and the grade request when no grade is released', async () => {
    vi.mocked(fetchCourseMyGrades).mockResolvedValue(myGrades({}))

    render(
      <SubmissionGradingPanel
        mode="student"
        courseCode="COURSE"
        itemId="item-1"
        submissionId="sub-1"
        rubric={{ criteria: [] }}
        maxPoints={10}
        disabled
      />,
    )

    await waitFor(() => {
      expect(fetchCourseMyGrades).toHaveBeenCalledWith('COURSE')
      expect(screen.queryByText('Loading grade…')).not.toBeInTheDocument()
    })
    expect(fetchSubmissionGrade).not.toHaveBeenCalled()
    expect(fetchCourseEnrollmentsList).not.toHaveBeenCalled()
    expect(screen.getByText('No feedback has been posted yet.')).toBeInTheDocument()
  })

  it('skips the grade request while the grade is held', async () => {
    vi.mocked(fetchCourseMyGrades).mockResolvedValue(myGrades({ 'item-1': '8' }, ['item-1']))

    render(
      <SubmissionGradingPanel
        mode="student"
        courseCode="COURSE"
        itemId="item-1"
        submissionId="sub-1"
        rubric={{ criteria: [] }}
        maxPoints={10}
        disabled
      />,
    )

    await waitFor(() => {
      expect(screen.queryByText('Loading grade…')).not.toBeInTheDocument()
    })
    expect(fetchSubmissionGrade).not.toHaveBeenCalled()
  })

  it('does not show a permission error when the grade is not posted yet', async () => {
    vi.mocked(fetchSubmissionGrade).mockRejectedValue(
      new Error('You do not have permission to view grades.'),
    )

    render(
      <SubmissionGradingPanel
        mode="student"
        courseCode="COURSE"
        itemId="item-1"
        submissionId="sub-1"
        rubric={{ criteria: [] }}
        maxPoints={10}
        disabled
      />,
    )

    await waitFor(() => {
      expect(fetchSubmissionGrade).toHaveBeenCalled()
      expect(screen.queryByText('Loading grade…')).not.toBeInTheDocument()
    })
    expect(screen.getByText('—')).toBeInTheDocument()
    expect(screen.queryByText(/do not have permission to view grades/i)).not.toBeInTheDocument()
    expect(screen.queryByText('Draft')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save grade' })).not.toBeInTheDocument()
    expect(screen.queryByText('Score (out of 10)')).not.toBeInTheDocument()
    expect(screen.getByText('No feedback has been posted yet.')).toBeInTheDocument()
  })

  it('shows a posted score without the grade editor', async () => {
    vi.mocked(fetchCourseMyGrades).mockResolvedValue(myGrades({ 'item-1': '8' }))
    vi.mocked(fetchSubmissionGrade).mockResolvedValue({
      pointsEarned: 8,
      posted: true,
      comments: [],
    })

    render(
      <SubmissionGradingPanel
        mode="student"
        courseCode="COURSE"
        itemId="item-1"
        submissionId="sub-1"
        rubric={{ criteria: [] }}
        maxPoints={10}
        disabled
      />,
    )

    await waitFor(() => {
      expect(screen.getByText('8')).toBeInTheDocument()
    })
    expect(screen.getByText('Posted')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save grade' })).not.toBeInTheDocument()
    expect(screen.queryByText(/do not have permission to view grades/i)).not.toBeInTheDocument()
  })
})
