import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useIsChildAccount } from '../hooks/use-is-child-account'

/** Pages a child account never sees (C4): course creation, starter library, marketplace, purchases. */
export function BlockForChildAccount({ children }: { children: ReactNode }) {
  const child = useIsChildAccount()
  if (child) return <Navigate to="/" replace />
  return children
}
