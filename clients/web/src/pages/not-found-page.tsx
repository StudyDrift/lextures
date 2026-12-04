import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState } from '../components/ui'

const NOT_FOUND_TITLE = 'We couldn\u2019t find that page'
const NOT_FOUND_DOCUMENT_TITLE = 'Page not found · Lextures'

/** Catch-all page for unknown URLs (replaces the old silent redirect to the dashboard). */
export default function NotFoundPage() {
  const { pathname } = useLocation()

  useEffect(() => {
    const previous = document.title
    document.title = NOT_FOUND_DOCUMENT_TITLE
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <main
      className="flex min-h-screen items-center justify-center bg-surface-base px-4 py-16"
      data-testid="not-found-page"
    >
      <div className="w-full max-w-lg">
        <h1 className="sr-only">Page not found</h1>
        <EmptyState
          icon={Compass}
          title={NOT_FOUND_TITLE}
          body={
            <>
              <p>
                There&apos;s nothing at <code className="break-all font-mono text-xs text-fg-default">{pathname}</code>.
              </p>
              <p className="mt-1">The link may be broken, or the page may have moved.</p>
            </>
          }
          primaryAction={{ label: 'Go to dashboard', to: '/' }}
        />
      </div>
    </main>
  )
}
