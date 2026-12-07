import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ManagedDependent } from '../../lib/managed-learners-api'

const mocks = vi.hoisted(() => ({
  listDependents: vi.fn<() => Promise<ManagedDependent[]>>(),
  childSession: false,
}))

vi.mock('../../lib/managed-learners-api', () => ({ listDependents: mocks.listDependents }))
vi.mock('../../lib/managed-learner-session', () => ({
  isManagedLearnerSession: () => mocks.childSession,
}))
vi.mock('../../context/platform-features-context', () => ({
  usePlatformFeatures: () => ({ ffHomeschoolManagedLearners: true, loading: false }),
}))

const ava: ManagedDependent = {
  id: 'kid-1',
  displayName: 'Ava',
  relationship: 'parent',
  linkId: 'l1',
  status: 'active',
  coppaMinor: true,
  createdAt: '2026-12-01T00:00:00Z',
}

describe('useManagedLearners', () => {
  beforeEach(async () => {
    vi.resetModules()
    mocks.listDependents.mockReset()
    mocks.childSession = false
    localStorage.clear()
  })

  it('fetches the learner list once for every caller and marks the account as a family', async () => {
    mocks.listDependents.mockResolvedValue([ava])
    const mod = await import('../use-family-account')
    const a = renderHook(() => mod.useManagedLearners())
    const b = renderHook(() => mod.useTeachesOwnLearners())
    await waitFor(() => expect(a.result.current.learners).toHaveLength(1))
    await waitFor(() => expect(b.result.current).toBe(true))
    expect(mocks.listDependents).toHaveBeenCalledTimes(1)
    expect(mod.isFamilyAccount()).toBe(true)
  })

  it('refetches after the family changes', async () => {
    mocks.listDependents.mockResolvedValueOnce([]).mockResolvedValueOnce([ava])
    const mod = await import('../use-family-account')
    const { result } = renderHook(() => mod.useManagedLearners())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.learners).toHaveLength(0)
    await mod.refreshManagedLearners()
    await waitFor(() => expect(result.current.learners).toHaveLength(1))
  })

  it('never asks for dependents in a child session', async () => {
    mocks.childSession = true
    const mod = await import('../use-family-account')
    const { result } = renderHook(() => mod.useManagedLearners())
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.learners).toEqual([])
    await mod.refreshManagedLearners()
    expect(mocks.listDependents).not.toHaveBeenCalled()
  })
})
