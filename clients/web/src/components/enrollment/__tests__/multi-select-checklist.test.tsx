import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MultiSelectChecklist } from '../multi-select-checklist'

const items = [
  { id: 'a', label: 'Alex', description: 'Grade 3' },
  { id: 'b', label: 'Blair' },
]

describe('MultiSelectChecklist', () => {
  it('toggles one item at a time', () => {
    const onChange = vi.fn()
    render(<MultiSelectChecklist legend="Learners" items={items} selected={['a']} onChange={onChange} />)
    fireEvent.click(screen.getByRole('checkbox', { name: /Blair/ }))
    expect(onChange).toHaveBeenCalledWith(['a', 'b'])
    fireEvent.click(screen.getByRole('checkbox', { name: /Alex/ }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })

  it('selects all, then clears', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <MultiSelectChecklist legend="Learners" items={items} selected={[]} onChange={onChange} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Select all' }))
    expect(onChange).toHaveBeenCalledWith(['a', 'b'])
    rerender(<MultiSelectChecklist legend="Learners" items={items} selected={['a', 'b']} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })
})
