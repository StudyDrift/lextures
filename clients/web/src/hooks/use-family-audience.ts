import { useEffect, useMemo, useState } from 'react'
import { getAccountType } from '../lib/auth'
import { isHomeschoolOrK12Audience } from '../lib/family-audience'
import { fetchOrgType, type CoursePublic, type OrgType } from '../lib/courses-api'
import { useManagedLearners } from './use-family-account'

export function useFamilyAudience(course: CoursePublic | null | undefined): boolean {
  const [orgType, setOrgType] = useState<OrgType | null>(null)
  const orgId = course?.orgId?.trim() ?? ''
  const gradeLevels = course?.gradeLevels

  useEffect(() => {
    const hasGradeLevels = (gradeLevels ?? []).some((level) => level.trim() !== '')
    if (!orgId || hasGradeLevels) {
      setOrgType(null)
      return
    }
    let cancelled = false
    void fetchOrgType(orgId)
      .then((next) => {
        if (!cancelled) setOrgType(next)
      })
      .catch(() => {
        if (!cancelled) setOrgType('higher-ed')
      })
    return () => {
      cancelled = true
    }
  }, [orgId, gradeLevels])

  return isHomeschoolOrK12Audience({
    accountType: getAccountType(),
    orgKnown: course != null,
    orgId: course?.orgId,
    gradeLevels,
    orgType,
  })
}

/**
 * Family progress UI for homeschool / K–12 courses, and for any course that
 * currently enrolls one of the viewer's managed learners.
 */
export function useFamilyProgressAudience(
  course: CoursePublic | null | undefined,
  rosterUserIds: readonly string[],
): boolean {
  const courseFamily = useFamilyAudience(course)
  const { learners } = useManagedLearners()
  const managedOnRoster = useMemo(() => {
    if (learners.length === 0 || rosterUserIds.length === 0) return false
    const ids = new Set(learners.map((d) => d.id))
    return rosterUserIds.some((id) => ids.has(id))
  }, [learners, rosterUserIds])

  return courseFamily || managedOnRoster
}
