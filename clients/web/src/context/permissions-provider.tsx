import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { matchPath, useLocation } from 'react-router-dom'
import { getAccessToken } from '../lib/auth'
import { courseViewStorageKey, getCourseViewAs } from '../lib/course-view-as'
import { anyGrantMatches } from '../lib/permission-match'
import { fetchMyPermissionStrings } from '../lib/rbac-api'
import { PermissionsContext } from './permissions-context'

function courseCodeFromPathname(pathname: string): string | null {
  const m = matchPath({ path: '/courses/:courseCode', end: false }, pathname)
  return m?.params.courseCode ?? null
}

export function PermissionsProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  /** Always read the latest path inside async refresh (e.g. auth / view-as events). */
  const pathnameRef = useRef(location.pathname)
  pathnameRef.current = location.pathname

  const courseCodeFromRoute = useMemo(
    () => courseCodeFromPathname(location.pathname),
    [location.pathname],
  )

  const [permissionStrings, setPermissionStrings] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loadedCourseCode, setLoadedCourseCode] = useState<string | null>(null)
  /** Only the latest refresh may commit, so a slow response for a previous course cannot win. */
  const requestSeqRef = useRef(0)

  const refresh = useCallback(async () => {
    const seq = ++requestSeqRef.current
    const courseCode = courseCodeFromPathname(pathnameRef.current)
    const token = getAccessToken()
    if (!token) {
      setPermissionStrings([])
      setLoadedCourseCode(courseCode)
      setLoading(false)
      setError(null)
      return
    }
    setLoading(true)
    setError(null)
    try {
      let list: string[]
      if (courseCode && getCourseViewAs(courseCode) === 'student') {
        try {
          list = await fetchMyPermissionStrings({ courseCode, viewAs: 'student' })
        } catch {
          if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(courseViewStorageKey(courseCode))
          }
          list = await fetchMyPermissionStrings({ courseCode })
        }
      } else if (courseCode) {
        list = await fetchMyPermissionStrings({ courseCode })
      } else {
        list = await fetchMyPermissionStrings()
      }
      if (seq !== requestSeqRef.current) return
      setPermissionStrings(list)
    } catch (e) {
      if (seq !== requestSeqRef.current) return
      setPermissionStrings([])
      setError(e instanceof Error ? e.message : 'Could not load permissions.')
    } finally {
      if (seq === requestSeqRef.current) {
        setLoadedCourseCode(courseCode)
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void refresh()
    // Refetch when the *course* context changes (including leaving a course), not on every
    // in-course path segment change — otherwise `loading` flashes and permission-gated nav
    // (e.g. Gradebook) appears late on every page transition.
  }, [courseCodeFromRoute, refresh])

  useEffect(() => {
    const onAuth = () => void refresh()
    const onView = () => void refresh()
    window.addEventListener('studydrift-auth-token', onAuth)
    window.addEventListener('studydrift-course-view-as', onView)
    return () => {
      window.removeEventListener('studydrift-auth-token', onAuth)
      window.removeEventListener('studydrift-course-view-as', onView)
    }
  }, [refresh])

  const allows = useCallback(
    (required: string) => anyGrantMatches(permissionStrings, required),
    [permissionStrings],
  )

  const value = useMemo(
    () => ({
      permissionStrings,
      loading,
      error,
      allows,
      refresh,
      loadedCourseCode,
    }),
    [permissionStrings, loading, error, allows, refresh, loadedCourseCode],
  )

  return <PermissionsContext.Provider value={value}>{children}</PermissionsContext.Provider>
}
