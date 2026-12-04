import { useId, useRef, useState } from 'react'
import { ChevronDown, Image, Kanban, LayoutGrid, LayoutList, Table } from 'lucide-react'

import { Menu, type MenuItem } from '../../components/ui'
import type { CourseCatalogView } from '../../lib/course-catalog-types'

type Props = {
  value: CourseCatalogView
  onChange: (view: CourseCatalogView) => void
}

const VIEW_OPTIONS: { id: CourseCatalogView; label: string; hint: string; icon: typeof LayoutGrid }[] = [
  {
    id: 'cards',
    label: 'Cards',
    hint: 'Visual grid with course cards',
    icon: LayoutGrid,
  },
  {
    id: 'list',
    label: 'List',
    hint: 'Compact rows with thumbnails',
    icon: LayoutList,
  },
  {
    id: 'gallery',
    label: 'Gallery',
    hint: 'Cover-focused tiles with minimal text',
    icon: Image,
  },
  {
    id: 'table',
    label: 'Compact table',
    hint: 'Dense rows with title, status, and term',
    icon: Table,
  },
  {
    id: 'status',
    label: 'By status',
    hint: 'Kanban board with todo, in progress, done, and hidden',
    icon: Kanban,
  },
]

export function CourseCatalogViewMenu({ value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const activeOption = VIEW_OPTIONS.find((option) => option.id === value) ?? VIEW_OPTIONS[0]
  const ActiveIcon = activeOption.icon

  const items: MenuItem[] = VIEW_OPTIONS.map((option) => {
    const Icon = option.icon
    return {
      id: option.id,
      textValue: option.label,
      checked: value === option.id,
      onSelect: () => onChange(option.id),
      label: (
        <span className="flex items-start gap-2.5 whitespace-normal">
          <Icon className="mt-0.5 h-4 w-4 shrink-0 text-fg-muted" aria-hidden />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="font-semibold text-fg-default">{option.label}</span>
            <span className="text-xs font-normal text-fg-muted">{option.hint}</span>
          </span>
        </span>
      ),
    }
  })

  return (
    <div className="relative block w-full text-start sm:inline-block sm:w-auto">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`View courses as ${activeOption.label}. Open menu to change catalog layout.`}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-default bg-surface-raised px-4 py-2.5 text-sm font-semibold text-fg-default shadow-sm transition-[background-color,color,border-color] hover:border-border-strong hover:bg-surface-base dark:border-border-default dark:bg-surface-raised dark:text-fg-default dark:hover:border-border-default dark:hover:bg-surface-overlay sm:w-auto"
      >
        <ActiveIcon className="h-4 w-4 shrink-0" aria-hidden />
        <span>View</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>
      <Menu
        id={menuId}
        open={open}
        onOpenChange={setOpen}
        anchorRef={triggerRef}
        items={items}
        placement="bottom-end"
        aria-label="Course catalog view"
        className="max-w-[20rem]"
      />
    </div>
  )
}
