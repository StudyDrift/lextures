import { beforeEach, describe, expect, it } from 'vitest'
import {
  familySetupEligible,
  familySetupState,
  isFamilySetupSkipped,
  setFamilySetupSkipped,
} from '../family-setup'
import type { DependentCourseEnrollment, ManagedDependent } from '../managed-learners-api'

function kid(id: string, over: Partial<ManagedDependent> = {}): ManagedDependent {
  return {
    id,
    displayName: `Kid ${id}`,
    relationship: 'parent',
    linkId: `l-${id}`,
    status: 'active',
    coppaMinor: true,
    createdAt: '2026-12-01T00:00:00Z',
    signInMethod: 'none',
    ...over,
  }
}

function enrolled(dependentId: string): DependentCourseEnrollment {
  return { dependentId, displayName: 'x', courseCode: 'C-1', courseTitle: 'Math', enrollmentId: 'e1' }
}

describe('familySetupState', () => {
  it('starts with adding a child', () => {
    const s = familySetupState([], [])
    expect(s.step).toBe('addChild')
    expect(s.completed).toEqual({ addChild: false, addCourse: false, signIn: false })
  })

  it('ignores removed learners', () => {
    expect(familySetupState([kid('a', { status: 'revoked' })], []).step).toBe('addChild')
  })

  it('asks for a course once a child exists', () => {
    const s = familySetupState([kid('a')], [])
    expect(s.step).toBe('addCourse')
    expect(s.learner?.id).toBe('a')
  })

  it('asks for sign-in for the enrolled child', () => {
    const s = familySetupState([kid('a'), kid('b')], [enrolled('b')])
    expect(s.step).toBe('signIn')
    expect(s.learner?.id).toBe('b')
  })

  it('is done when a child has a course and a PIN or picture sign-in', () => {
    expect(familySetupState([kid('a', { signInMethod: 'pin' })], [enrolled('a')]).step).toBe('done')
    expect(familySetupState([kid('a', { signInMethod: 'picture' })], [enrolled('a')]).step).toBe('done')
  })
})

describe('familySetupEligible', () => {
  const base = { homeschoolEnabled: true, accountType: 'standard', canCreateCourses: true }

  it('offers setup to full accounts that can create courses', () => {
    expect(familySetupEligible(base)).toBe(true)
    expect(familySetupEligible({ ...base, accountType: null })).toBe(true)
  })

  it('never offers setup to school-parent or child accounts', () => {
    expect(familySetupEligible({ ...base, accountType: 'parent' })).toBe(false)
    expect(familySetupEligible({ ...base, accountType: 'managed' })).toBe(false)
  })

  it('needs managed learners on and course creation', () => {
    expect(familySetupEligible({ ...base, homeschoolEnabled: false })).toBe(false)
    expect(familySetupEligible({ ...base, canCreateCourses: false })).toBe(false)
  })
})

describe('family setup skip', () => {
  beforeEach(() => localStorage.clear())

  it('is remembered per user', () => {
    expect(isFamilySetupSkipped('u1')).toBe(false)
    setFamilySetupSkipped('u1', true)
    expect(isFamilySetupSkipped('u1')).toBe(true)
    expect(isFamilySetupSkipped('u2')).toBe(false)
    setFamilySetupSkipped('u1', false)
    expect(isFamilySetupSkipped('u1')).toBe(false)
  })

  it('does nothing without a user id', () => {
    setFamilySetupSkipped(null, true)
    expect(isFamilySetupSkipped(null)).toBe(false)
  })
})
