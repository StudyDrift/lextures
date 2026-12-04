import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PlatformFeaturesProvider } from '../../../context/platform-features-context'
import { TemplatePickerDialog } from '../template-picker-dialog'

vi.mock('../../../lib/live-quiz-api', () => ({
  createKitFromTemplate: vi.fn(),
  listQuizTemplates: vi.fn().mockResolvedValue([]),
}))

describe('TemplatePickerDialog keyboard contract (QA M1)', () => {
  it('is named, takes focus and closes on Escape', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <PlatformFeaturesProvider>
        <TemplatePickerDialog courseCode="C-1" open onClose={onClose} onCreated={() => {}} />
      </PlatformFeaturesProvider>,
    )
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveAccessibleName()
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true))
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })
})
