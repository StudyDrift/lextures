import type { ReactNode } from 'react'
import { useIsChildAccount } from '../hooks/use-is-child-account'

/**
 * Renders `kid` instead of `children` while a managed learner (kid) session is active (#775),
 * e.g. the simplified Settings page in place of the parent-owned account settings.
 */
export function ManagedLearnerSwitch({ kid, children }: { kid: ReactNode; children: ReactNode }) {
  const managedLearner = useIsChildAccount()
  return managedLearner ? kid : children
}
