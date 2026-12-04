import { Navigate, Outlet, useOutletContext, useParams } from 'react-router-dom'
import { RouteFallback } from '../components/route-fallback'
import { usePermissions } from '../context/use-permissions'
import {
  courseGradebookViewPermission,
  courseItemsCreatePermission,
} from '../lib/courses-api'

/**
 * Course-scoped capability a route requires. Mirrors the side-nav gating in
 * `components/layout/side-nav-course-links.tsx` so a page reachable by URL is exactly a page
 * the nav would show.
 */
export type CourseRouteCapability = 'gradebook' | 'question-bank'

const PERMISSION_FOR: Record<CourseRouteCapability, (courseCode: string) => string> = {
  gradebook: courseGradebookViewPermission,
  'question-bank': courseItemsCreatePermission,
}

type RequireCoursePermissionProps = {
  capability: CourseRouteCapability
}

/**
 * Layout route for instructor-only course pages (QA M3). While permissions for the current
 * course load, shows the route fallback; when the viewer lacks the capability, redirects to the
 * course home — the same behaviour as the gradebook and enrollments pages — instead of
 * rendering a page shell that only shows the API's 403.
 */
export function RequireCoursePermission({ capability }: RequireCoursePermissionProps) {
  const { courseCode } = useParams<{ courseCode: string }>()
  const { allows, loading, loadedCourseCode } = usePermissions()
  // Forward the course layout's outlet context: pages below call `useOutletContext()`.
  const outletContext = useOutletContext()

  if (!courseCode) {
    return <Navigate to="/courses" replace />
  }

  const staleCourse = loadedCourseCode !== undefined && loadedCourseCode !== courseCode
  if (loading || staleCourse) {
    return <RouteFallback />
  }

  if (!allows(PERMISSION_FOR[capability](courseCode))) {
    return <Navigate to={`/courses/${encodeURIComponent(courseCode)}`} replace />
  }

  return <Outlet context={outletContext} />
}
