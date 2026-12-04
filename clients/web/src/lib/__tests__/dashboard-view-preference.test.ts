import { beforeEach, describe, expect, it } from 'vitest'
import {
  formatTimeSpent,
  getCachedHasParentChildren,
  mayHaveParentChildren,
  setCachedHasParentChildren,
  getDashboardViewPreference,
  setDashboardViewPreference,
  shouldShowParentHome,
} from '../dashboard-view-preference'

describe('dashboard view preference', () => {
  beforeEach(() => localStorage.clear())

  it('remembers the chosen view', () => {
    expect(getDashboardViewPreference()).toBeNull()
    setDashboardViewPreference('teacher')
    expect(getDashboardViewPreference()).toBe('teacher')
    setDashboardViewPreference('parent')
    expect(getDashboardViewPreference()).toBe('parent')
  })

  it('defaults parents with children to Parent home unless they chose teacher', () => {
    expect(shouldShowParentHome(true, null)).toBe(true)
    expect(shouldShowParentHome(true, 'parent')).toBe(true)
    expect(shouldShowParentHome(true, 'teacher')).toBe(false)
    expect(shouldShowParentHome(false, 'parent')).toBe(false)
  })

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

describe('mayHaveParentChildren', () => {
  const none = { hasParentPermission: false, cachedHasChildren: false, hasManagedDependents: false }

  it('skips the probe when nothing points to a parent', () => {
    expect(mayHaveParentChildren(none)).toBe(false)
  })

  it('probes for the Parent role, a cached answer, or managed learners', () => {
    expect(mayHaveParentChildren({ ...none, hasParentPermission: true })).toBe(true)
    expect(mayHaveParentChildren({ ...none, cachedHasChildren: true })).toBe(true)
    expect(mayHaveParentChildren({ ...none, hasManagedDependents: true })).toBe(true)
  })
})
