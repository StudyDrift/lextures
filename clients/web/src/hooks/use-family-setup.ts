import { useCallback, useEffect, useState } from 'react'
import { familySetupState, type FamilySetupState } from '../lib/family-setup'
import {
  listDependentCourses,
  type DependentCourseEnrollment,
  type ManagedDependent,
} from '../lib/managed-learners-api'
import { refreshManagedLearners } from './use-family-account'

export type FamilySetupData = {
  dependents: ManagedDependent[]
  enrollments: DependentCourseEnrollment[]
}

export type FamilySetupLoad = {
  loading: boolean
  error: string | null
  data: FamilySetupData | null
  state: FamilySetupState | null
  reload: () => Promise<void>
}

/** Loads the parent's learners and their courses and derives where the family setup stands. */
export function useFamilySetup(enabled: boolean): FamilySetupLoad {
  const [data, setData] = useState<FamilySetupData | null>(null)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Refreshing the shared learner list also updates every other family hook (sidebar, dialogs).
      const [dependents, enrollments] = await Promise.all([refreshManagedLearners(), listDependentCourses()])
      setData({ dependents, enrollments })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'load_failed')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!enabled) {
      setLoading(false)
      return
    }
    void reload()
  }, [enabled, reload])

  const state = data ? familySetupState(data.dependents, data.enrollments) : null
  return { loading, error, data, state, reload }
}
