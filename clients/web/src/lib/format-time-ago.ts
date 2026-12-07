import { formatRelativeTime } from './format'

/**
 * Locale-aware phrases for past events, like "15 minutes ago" or "now".
 *
 * A timestamp slightly in the future (server and browser clocks disagree) is clamped to the current
 * moment, so a just-recorded event never reads "in 7 seconds".
 */
export function formatTimeAgoFromIso(
  iso: string | null | undefined,
  nowMs = Date.now(),
): string {
  if (iso == null || iso === '') return 'Never'
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return 'Never'
  return formatRelativeTime(new Date(Math.min(then, nowMs)), new Date(nowMs))
}
