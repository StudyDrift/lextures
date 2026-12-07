import { describe, expect, it } from 'vitest'
import { formatTimeAgoFromIso } from '../format-time-ago'

describe('formatTimeAgoFromIso', () => {
  const now = Date.parse('2026-12-01T12:00:00.000Z')

  it('returns Never for missing or invalid values', () => {
    expect(formatTimeAgoFromIso(null, now)).toBe('Never')
    expect(formatTimeAgoFromIso('', now)).toBe('Never')
    expect(formatTimeAgoFromIso('not a date', now)).toBe('Never')
  })

  it('formats past timestamps', () => {
    expect(formatTimeAgoFromIso('2026-12-01T11:45:00.000Z', now)).toMatch(/15 minutes ago/)
  })

  it('clamps a future timestamp (clock skew) to now instead of "in N seconds"', () => {
    const label = formatTimeAgoFromIso('2026-12-01T12:00:07.000Z', now)
    expect(label).not.toMatch(/^in /)
    expect(label).toBe(formatTimeAgoFromIso('2026-12-01T12:00:00.000Z', now))
  })
})
