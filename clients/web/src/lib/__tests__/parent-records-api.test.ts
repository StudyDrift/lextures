import { describe, expect, it } from 'vitest'
import { todayInTimeZone } from '../parent-records-api'

describe('todayInTimeZone', () => {
  // 03:00 UTC on Dec 7 is still the evening of Dec 6 in the US.
  const lateEvening = new Date('2026-12-07T03:00:00.000Z')

  it('uses the family time zone rather than UTC', () => {
    expect(todayInTimeZone('America/Denver', lateEvening)).toBe('2026-12-06')
    expect(todayInTimeZone('Asia/Tokyo', lateEvening)).toBe('2026-12-07')
  })

  it('falls back to the local calendar date for an unknown zone', () => {
    const local = todayInTimeZone(null, lateEvening)
    const expected = `${lateEvening.getFullYear()}-${String(lateEvening.getMonth() + 1).padStart(2, '0')}-${String(lateEvening.getDate()).padStart(2, '0')}`
    expect(local).toBe(expected)
    expect(todayInTimeZone('Not/AZone', lateEvening)).toBe(expected)
  })
})
