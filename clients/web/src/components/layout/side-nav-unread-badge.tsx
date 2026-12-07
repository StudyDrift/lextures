/** Inbox unread count pill shared by the sidebars. */
export function SideNavUnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null
  return (
    <span
      className="inline-flex min-h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-danger-fg px-1.5 text-[11px] font-semibold tabular-nums leading-none text-fg-on-accent"
      aria-label={`${count} unread`}
    >
      {count > 99 ? '99+' : count}
    </span>
  )
}
