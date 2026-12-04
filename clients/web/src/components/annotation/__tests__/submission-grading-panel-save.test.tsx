import { fireEvent, render, screen, waitFor } from '@testing-library/react'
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

import { fetchSubmissionGrade, putSubmissionGrade } from '../../../lib/courses-api'

function renderPanel() {
  render(
    <SubmissionGradingPanel
      courseCode="COURSE"
      itemId="item-1"
      submissionId="sub-1"
      rubric={{ criteria: [] }}
      maxPoints={null}
    />,
  )
}

async function enterScoreAndSave(value: string) {
  const input = await screen.findByRole('spinbutton')
  await waitFor(() => expect(input).not.toBeDisabled())
  fireEvent.change(input, { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: /save grade/i }))
}

describe('SubmissionGradingPanel save', () => {
  beforeEach(() => {
    vi.mocked(fetchSubmissionGrade).mockReset().mockResolvedValue({
      studentUserId: 'stu-1',
      submissionId: 'sub-1',
      posted: false,
    })
    vi.mocked(putSubmissionGrade).mockReset()
  })

  it('reports the grade as posted when the server posted it on the first save', async () => {
    vi.mocked(putSubmissionGrade).mockResolvedValue({
      studentUserId: 'stu-1',
      submissionId: 'sub-1',
      pointsEarned: 8,
      posted: true,
    })
    renderPanel()
    await enterScoreAndSave('8')

    expect(await screen.findByText('Grade saved')).toBeInTheDocument()
    expect(screen.queryByText(/held until posted/)).not.toBeInTheDocument()
    expect(screen.getByText('Posted')).toBeInTheDocument()
  })

  it('keeps the Draft badge when the server holds the grade', async () => {
    vi.mocked(putSubmissionGrade).mockResolvedValue({
      studentUserId: 'stu-1',
      submissionId: 'sub-1',
      pointsEarned: 8,
      posted: false,
    })
    renderPanel()
    await enterScoreAndSave('8')

    expect(await screen.findByText('Grade saved (held until posted)')).toBeInTheDocument()
    expect(screen.getByText('Draft')).toBeInTheDocument()
    expect(screen.queryByText('Posted')).not.toBeInTheDocument()
  })

  it('shows the server error when the score is out of range', async () => {
    vi.mocked(putSubmissionGrade).mockRejectedValue(new Error('Score cannot exceed 10000 points.'))
    renderPanel()
    await enterScoreAndSave('99999999')

    expect(await screen.findByText('Score cannot exceed 10000 points.')).toBeInTheDocument()
  })
})
