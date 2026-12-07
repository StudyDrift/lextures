import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { i18n } from '../../../i18n'
import { WhatsNextReadyCard } from '../whats-next-ready-card'

describe('WhatsNextReadyCard', () => {
  it('invites the learner to start instead of saying they are caught up', async () => {
    await i18n.changeLanguage('en')
    render(
      <MemoryRouter>
        <WhatsNextReadyCard courseCode="C-123" courseTitle="Numbers and patterns" />
      </MemoryRouter>,
    )
    expect(screen.getByText('Ready to start')).toBeInTheDocument()
    expect(screen.getByText(/Open Numbers and patterns to start/)).toBeInTheDocument()
    expect(screen.queryByText(/caught up/i)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Open course/ })).toHaveAttribute(
      'href',
      '/courses/C-123/modules',
    )
  })
})
