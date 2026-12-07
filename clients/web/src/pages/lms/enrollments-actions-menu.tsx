import { useId, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, GraduationCap, UserCheck, UserPlus, Users } from 'lucide-react'
import { Button, Menu, type MenuItem } from '../../components/ui'

type EnrollmentsActionsMenuProps = {
  disabled?: boolean
  canEnrollSelfAsStudent: boolean
  onEnrollAsStudent: () => void
  enrollAsStudentBusy: boolean
  onAddEnrollment: () => void
  /** When set, shows "Assign to learners" first (family accounts with managed learners). */
  onAssignLearners?: () => void
  /** When true, "Enable groups" is shown as already on. */
  groupsEnabled: boolean
  canToggleGroups: boolean
  onEnableGroups: () => void
  enableGroupsBusy: boolean
}

function itemLabel(icon: ReactNode, title: string, hint?: string): ReactNode {
  return (
    <span className="flex items-start gap-2 whitespace-normal">
      {icon}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-medium text-fg-default">{title}</span>
        {hint ? <span className="text-xs font-normal text-fg-muted">{hint}</span> : null}
      </span>
    </span>
  )
}

export function EnrollmentsActionsMenu({
  disabled,
  canEnrollSelfAsStudent,
  onEnrollAsStudent,
  enrollAsStudentBusy,
  onAddEnrollment,
  onAssignLearners,
  groupsEnabled,
  canToggleGroups,
  onEnableGroups,
  enableGroupsBusy,
}: EnrollmentsActionsMenuProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const iconClass = 'mt-0.5 h-4 w-4 shrink-0 text-fg-muted'

  const items: MenuItem[] = []
  if (onAssignLearners) {
    items.push({
      id: 'assign-learners',
      textValue: 'Assign to learners',
      label: itemLabel(<UserCheck className={iconClass} aria-hidden />, 'Assign to learners'),
      onSelect: onAssignLearners,
    })
  }
  if (canEnrollSelfAsStudent) {
    items.push({
      id: 'test-student',
      textValue: 'Add Test Student seat',
      disabled: enrollAsStudentBusy,
      label: itemLabel(
        <GraduationCap className={iconClass} aria-hidden />,
        enrollAsStudentBusy ? 'Adding…' : 'Add Test Student seat',
      ),
      onSelect: onEnrollAsStudent,
    })
  }
  items.push({
    id: 'add-enrollment',
    textValue: 'Add enrollment',
    label: itemLabel(<UserPlus className={iconClass} aria-hidden />, 'Add enrollment'),
    onSelect: onAddEnrollment,
  })
  if (canToggleGroups) {
    items.push({
      id: 'enable-groups',
      textValue: 'Enable groups',
      disabled: enableGroupsBusy || groupsEnabled,
      label: itemLabel(
        <Users className={iconClass} aria-hidden />,
        'Enable groups',
        groupsEnabled
          ? 'Group sets and the Groups tab are on.'
          : 'Sort students into named groups (an empty default set is created for you).',
      ),
      onSelect: () => {
        if (!groupsEnabled) onEnableGroups()
      },
    })
  }

  return (
    <div className="relative inline-block w-full text-start sm:w-auto">
      <Button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
        className="w-full sm:w-auto"
      >
        <span>Actions</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </Button>
      <Menu
        id={menuId}
        open={open}
        onOpenChange={setOpen}
        anchorRef={triggerRef}
        items={items}
        placement="bottom-end"
        aria-label="Enrollments actions"
        className="min-w-[14rem] max-w-[20rem]"
      />
    </div>
  )
}
