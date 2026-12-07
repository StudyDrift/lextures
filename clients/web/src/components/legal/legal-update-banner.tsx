import { useEffect, useRef, useState } from 'react'
import {
  acknowledgeLegalDocument,
  fetchPendingLegalDocuments,
  normalizePendingLegalDocuments,
  type PendingLegalDocument,
} from '../../lib/legal-api'
import { PRIVACY_POLICY, TERMS_OF_SERVICE } from '../../lib/legal-documents'
import { Button } from '../ui'

const DOC_LINKS: Record<string, { label: string; href: string }> = {
  privacy_policy: { label: PRIVACY_POLICY.title, href: PRIVACY_POLICY.url },
  terms_of_service: { label: TERMS_OF_SERVICE.title, href: TERMS_OF_SERVICE.url },
}

export function LegalUpdateBanner() {
  const [pending, setPending] = useState<PendingLegalDocument[]>([])
  const [dismissing, setDismissing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // `disabled` only applies after a re-render, so a quick double click could post twice.
  const inFlight = useRef(false)

  useEffect(() => {
    let active = true
    fetchPendingLegalDocuments()
      .then(docs => { if (active) { setPending(normalizePendingLegalDocuments(docs)); setError(null) } })
      .catch(() => { if (active) setPending([]) })
    return () => { active = false }
  }, [])

  if (pending.length === 0) {
    return null
  }

  const primary = pending[0]
  const link = DOC_LINKS[primary.document]

  async function handleAcknowledge() {
    if (inFlight.current) return
    inFlight.current = true
    setDismissing(true)
    setError(null)
    const remaining = [...pending]
    try {
      // One POST per pending document; drop each as it succeeds so a retry does not repeat it.
      while (remaining.length > 0) {
        const doc = remaining[0]
        await acknowledgeLegalDocument(doc.document, doc.version)
        remaining.shift()
      }
      setPending([])
    } catch {
      setPending(remaining)
      setError('Could not save your acknowledgement. Please try again.')
    } finally {
      inFlight.current = false
      setDismissing(false)
    }
  }

  const headline = link ? `${link.label} has been updated.` : 'Our policies have been updated.'
  const reviewHref = link?.href ?? DOC_LINKS.privacy_policy.href

  // Compact on phones (C3): one short line plus the button, so the banner and header do not fill
  // the top of the screen. The full sentence appears from the sm breakpoint up.
  return (
    <div
      role="region"
      aria-label="Legal policy update"
      className="border-b border-warning-border bg-warning-surface px-3 py-1.5 text-xs text-warning-fg sm:px-4 sm:py-3 sm:text-sm"
    >
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 sm:flex-wrap sm:gap-3">
        <p className="min-w-0">
          <strong>{headline}</strong>{' '}
          <a href={reviewHref} className="font-medium underline underline-offset-2 sm:hidden">
            Review
          </a>
          <span className="hidden sm:inline">
            {link ? (
              <>
                Please review the{' '}
                <a href={link.href} className="font-medium underline underline-offset-2">
                  {link.label}
                </a>
                {pending.length > 1 ? ' and other updated policies' : ''} (effective{' '}
                {primary.effectiveDate}).
              </>
            ) : (
              <>Please review the updated legal documents (effective {primary.effectiveDate}).</>
            )}
          </span>
        </p>
        <div className="flex shrink-0 items-center gap-2">
          {error ? <span className="text-danger-fg">{error}</span> : null}
          <Button type="button" size="sm" onClick={() => void handleAcknowledge()} disabled={dismissing}>
            I acknowledge
          </Button>
        </div>
      </div>
    </div>
  )
}
