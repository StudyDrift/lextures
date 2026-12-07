import { useId } from 'react'
import { Button, Checkbox } from '../ui'

export type MultiSelectItem = { id: string; label: string; description?: string }

/** Checkbox list with a "Select all / Clear" shortcut, used to pick learners or courses. */
export function MultiSelectChecklist({
  items,
  selected,
  onChange,
  disabled,
  legend,
}: {
  items: readonly MultiSelectItem[]
  selected: readonly string[]
  onChange: (next: string[]) => void
  disabled?: boolean
  legend: string
}) {
  const baseId = useId()
  const allSelected = items.length > 0 && items.every((item) => selected.includes(item.id))
  return (
    <fieldset>
      <div className="mb-2 flex items-center justify-between gap-2">
        <legend className="text-xs font-medium text-fg-muted">{legend}</legend>
        {items.length > 1 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => onChange(allSelected ? [] : items.map((item) => item.id))}
          >
            {allSelected ? 'Clear' : 'Select all'}
          </Button>
        ) : null}
      </div>
      <ul className="max-h-60 space-y-1 overflow-y-auto rounded-xl border border-border-default p-2">
        {items.map((item) => {
          const checked = selected.includes(item.id)
          return (
            <li key={item.id} className="rounded-lg px-2 py-1.5 hover:bg-surface-sunken">
              <Checkbox
                id={`${baseId}-${item.id}`}
                checked={checked}
                disabled={disabled}
                label={item.label}
                description={item.description}
                onChange={() =>
                  onChange(checked ? selected.filter((id) => id !== item.id) : [...selected, item.id])
                }
              />
            </li>
          )
        })}
      </ul>
    </fieldset>
  )
}
