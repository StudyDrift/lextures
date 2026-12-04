import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { PlatformFeaturesProvider } from '../../../context/platform-features-context'
import { CreateBoardDialog } from '../create-board-dialog'

vi.mock('../../../lib/boards-api', () => ({
  createBoard: vi.fn(),
  createBoardFromTemplate: vi.fn(),
  duplicateBoard: vi.fn(),
  fetchBoardCopyJob: vi.fn(),
  listBoardTemplates: vi.fn().mockResolvedValue([]),
  listBoards: vi.fn().mockResolvedValue([]),
}))

function Harness() {
  const [open, setOpen] = useState(false)
  return (
    <PlatformFeaturesProvider>
      <div id="root">
        <button type="button" onClick={() => setOpen(true)}>
          Open create board
        </button>
      </div>
      <CreateBoardDialog
        open={open}
        onClose={() => setOpen(false)}
        courseCode="C-1"
        onCreated={() => setOpen(false)}
      />
    </PlatformFeaturesProvider>
  )
}

describe('CreateBoardDialog keyboard contract (QA M1)', () => {
  it('moves focus in, traps Tab, closes on Escape and restores focus', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const trigger = screen.getByRole('button', { name: 'Open create board' })
    await user.click(trigger)

    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveAccessibleName()
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true))

    for (let i = 0; i < 12; i++) {
      await user.tab()
      expect(dialog.contains(document.activeElement)).toBe(true)
    }

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(document.activeElement).toBe(trigger))
  })
})
