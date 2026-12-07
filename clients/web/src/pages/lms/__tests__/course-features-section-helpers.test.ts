import { describe, expect, it } from 'vitest'
import { NOT_AVAILABLE_ON_SITE, serverGate, splitFeatureRows } from '../course-features-gate'

describe('serverGate', () => {
  it('locks an off tool the site cannot run, with neutral copy', () => {
    expect(serverGate(false, false)).toEqual({ disabled: true, disabledReason: NOT_AVAILABLE_ON_SITE })
    expect(NOT_AVAILABLE_ON_SITE).not.toMatch(/[A-Z]{3,}_/)
  })

  it('still lets an enabled tool be turned off, and treats unknown as available', () => {
    expect(serverGate(false, true)).toEqual({})
    expect(serverGate(undefined, false)).toEqual({})
    expect(serverGate(true, false)).toEqual({})
  })
})

describe('splitFeatureRows', () => {
  it('keeps core tools visible and folds the rest under More tools', () => {
    const rows = [{ label: 'Calendar', group: 'core' as const }, { label: 'Whiteboard' }]
    const { core, more } = splitFeatureRows(rows)
    expect(core.map((r) => r.label)).toEqual(['Calendar'])
    expect(more.map((r) => r.label)).toEqual(['Whiteboard'])
  })
})
