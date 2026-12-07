import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Field } from '../field'
import { PasswordInput } from '../password-input'

describe('PasswordInput', () => {
  it('toggles visibility and keeps the field label association', async () => {
    const user = userEvent.setup()
    render(
      <Field label="Password" error="Enter a password.">
        <PasswordInput defaultValue="hunter22" />
      </Field>,
    )
    // Exactly one element is labelled "Password" (the toggle is named by its own text).
    expect(screen.getAllByLabelText(/password/i)).toHaveLength(1)
    const input = screen.getByLabelText('Password')
    expect(input).toHaveAttribute('type', 'password')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input.getAttribute('aria-describedby')).toMatch(/-err/)

    const toggle = screen.getByRole('button', { name: 'Show password' })
    expect(toggle).toHaveAttribute('aria-controls', input.id)

    await user.click(toggle)
    expect(input).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(input).toHaveAttribute('type', 'password')
  })

  it('accepts translated toggle labels', () => {
    render(<PasswordInput aria-label="Mot de passe" showLabel="Afficher" hideLabel="Masquer" />)
    expect(screen.getByRole('button', { name: 'Afficher' })).toBeInTheDocument()
  })
})
