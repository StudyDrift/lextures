import { describe, expect, it } from 'vitest'
import { orgIdFromMe } from './me-org'

describe('orgIdFromMe', () => {
  it('reads the nested org.id the API returns', () => {
    expect(orgIdFromMe({ id: 'u1', org: { id: 'org-1', name: 'Org' } })).toBe('org-1')
  })

  it('falls back to a flat orgId', () => {
    expect(orgIdFromMe({ orgId: 'org-2' })).toBe('org-2')
  })

  it('prefers org.id over orgId', () => {
    expect(orgIdFromMe({ orgId: 'old', org: { id: 'new' } })).toBe('new')
  })

  it('returns null when there is no org', () => {
    expect(orgIdFromMe({ id: 'u1' })).toBeNull()
    expect(orgIdFromMe({ org: null })).toBeNull()
    expect(orgIdFromMe({ org: { id: '' } })).toBeNull()
    expect(orgIdFromMe(null)).toBeNull()
  })
})
