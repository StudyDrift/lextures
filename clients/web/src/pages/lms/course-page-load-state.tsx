import { ErrorState, Skeleton } from '../../components/ui'
import { LmsPage } from './lms-page'

const ERROR_TITLE = "Couldn't load this page"
const ACCESS_DENIED_TITLE = "You don't have access to this page"

type CoursePageLoadStateProps = {
  /** Page title shown while loading or after a failure. */
  title: string
  /** When set, the page failed to load: show this message with a Retry action. */
  error?: string | null
  onRetry?: () => void
}

/**
 * Placeholder for course pages whose first request has not settled yet. Shows skeletons while
 * waiting and an error with Retry when the request failed or timed out, so a stalled API never
 * leaves a blank screen.
 */
export function CoursePageLoadState({ title, error, onRetry }: CoursePageLoadStateProps) {
  if (error) {
    return (
      <LmsPage title={title}>
        <div className="mt-6" role="alert">
          <ErrorState
            title={ERROR_TITLE}
            body={error}
            primaryAction={onRetry ? { label: 'Retry', onClick: onRetry } : undefined}
          />
        </div>
      </LmsPage>
    )
  }
  return (
    <LmsPage title={title}>
      <div className="mt-6 space-y-3" aria-busy="true">
        <Skeleton label="Loading" className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    </LmsPage>
  )
}

type CourseAccessDeniedStateProps = {
  /** Page title shown above the message. */
  pageTitle: string
  /** Course to link back to; omit to link to the course list. */
  courseCode?: string
}

/**
 * Shown when the API refuses a course page for this viewer (403, or the 404 the API uses to
 * avoid revealing a course). One consistent message instead of raw "Forbidden." /
 * "Course not found." strings or JSON bodies.
 */
export function CourseAccessDeniedState({ pageTitle, courseCode }: CourseAccessDeniedStateProps) {
  return (
    <LmsPage title={pageTitle}>
      <div className="mt-6" role="alert">
        <ErrorState
          title={ACCESS_DENIED_TITLE}
          body="This page is only available to people enrolled in the course with the right role."
          primaryAction={
            courseCode
              ? { label: 'Back to course home', to: `/courses/${encodeURIComponent(courseCode)}` }
              : { label: 'Back to courses', to: '/courses' }
          }
        />
      </div>
    </LmsPage>
  )
}
