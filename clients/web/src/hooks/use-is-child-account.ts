import { useEffect, useState } from 'react'
import { isManagedLearnerSession } from '../lib/managed-learner-session'

/**
 * True when the signed-in person is a child (managed learner) — Learn-as from the parent
 * or a family-device sign-in (#771, #775). Child mode (C4) uses this one check for reduced
 * navigation, larger type, the child home, restricted messaging, and hiding purchases,
 * feedback, legal and app promos. Re-reads on `studydrift-auth-token` so the shell updates
 * without a reload.
 */
export function useIsChildAccount(): boolean {
  const [tokenVersion, setTokenVersion] = useState(0)

  useEffect(() => {
    function onAuth() {
      setTokenVersion((version) => version + 1)
    }
    window.addEventListener('studydrift-auth-token', onAuth)
    return () => window.removeEventListener('studydrift-auth-token', onAuth)
  }, [])

  void tokenVersion
  return isManagedLearnerSession()
}
