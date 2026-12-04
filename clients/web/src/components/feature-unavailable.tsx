import type { ReactNode } from 'react'
import { PowerOff } from 'lucide-react'
import { EmptyState, type EmptyStateAction } from './ui'
import { LmsPage } from '../pages/lms/lms-page'

type FeatureUnavailablePageProps = {
  /** Page title shown in the header (e.g. "Evaluation results"). */
  pageTitle: string
  /** Human name of the feature, used in the body copy. */
  featureName: string
  primaryAction?: EmptyStateAction
}

/**
 * M6 — friendly "not available" state for pages whose backing platform feature is off,
 * instead of letting the page surface a raw 404 from the API.
 */
export function FeatureUnavailablePage({
  pageTitle,
  featureName,
  primaryAction,
}: FeatureUnavailablePageProps) {
  return (
    <LmsPage title={pageTitle}>
      <div className="mt-6" data-testid="feature-unavailable">
        <EmptyState
          icon={PowerOff}
          title={`${featureName} isn't available`}
          body="This feature is turned off on this site. Ask a platform administrator if you need it."
          primaryAction={primaryAction}
        />
      </div>
    </LmsPage>
  )
}

type RequireFeatureProps = FeatureUnavailablePageProps & {
  enabled: boolean
  /** While flags are loading, render nothing rather than flashing the unavailable state. */
  loading?: boolean
  children: ReactNode
}

/** Renders children when `enabled`; otherwise a {@link FeatureUnavailablePage}. */
export function RequireFeature({ enabled, loading = false, children, ...rest }: RequireFeatureProps) {
  if (loading) return null
  if (!enabled) return <FeatureUnavailablePage {...rest} />
  return <>{children}</>
}
