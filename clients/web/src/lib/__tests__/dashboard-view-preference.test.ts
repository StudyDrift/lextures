import { beforeEach, describe, expect, it } from 'vitest'
import {
  formatTimeSpent,
  getCachedHasParentChildren,
  setCachedHasParentChildren,
} from '../dashboard-view-preference'

describe('dashboard view helpers', () => {
  beforeEach(() => localStorage.clear())

  it('formats time spent', () => {
    expect(formatTimeSpent(0)).toBe('0m')
    expect(formatTimeSpent(59)).toBe('0m')
    expect(formatTimeSpent(720)).toBe('12m')
    expect(formatTimeSpent(3900)).toBe('1h 05m')
  })

  it('caches whether the account has children', () => {
    expect(getCachedHasParentChildren()).toBe(false)
    setCachedHasParentChildren(true)
    expect(getCachedHasParentChildren()).toBe(true)
    setCachedHasParentChildren(false)
    expect(getCachedHasParentChildren()).toBe(false)
  })
})
