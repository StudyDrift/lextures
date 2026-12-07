/** Legal document versions — no markdown imports (keeps interactive chunks lean). */
export const LEGAL_VERSIONS = {
  privacy_policy: {
    version: '2026-12-06',
    effectiveDate: '2026-12-06',
    effectiveDateLabel: 'December 6, 2026',
  },
  terms_of_service: {
    version: '2026-12-06',
    effectiveDate: '2026-12-06',
    effectiveDateLabel: 'December 6, 2026',
  },
} as const

export type LegalDocumentId = keyof typeof LEGAL_VERSIONS
