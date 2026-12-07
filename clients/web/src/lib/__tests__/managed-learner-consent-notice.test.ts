import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  MANAGED_LEARNER_CONSENT_NOTICE,
  managedLearnerConsentNoticeText,
} from '../managed-learner-consent-notice'

/**
 * SHA-256 of the notice wording for each published version. The version is stored with a
 * parent's consent as evidence of what they were shown, so wording must never change under
 * an existing version. If this test fails because you edited the notice: bump `version` in
 * managed-learner-consent-notice.ts and `ManagedLearnerNoticeVersion` in
 * server/internal/service/coppa/managed_consent.go, then ADD a line here (keep old lines).
 */
const NOTICE_TEXT_SHA256: Record<string, string> = {
  'managed-learner-2026-12-06': '0ef3ce3c070b952dc2b76f2eca3459a3446a54f6f065718e3e0fa46b847e8166',
}

describe('managed learner consent notice', () => {
  it('has unchanged wording for its version', () => {
    const digest = createHash('sha256').update(managedLearnerConsentNoticeText()).digest('hex')
    expect(NOTICE_TEXT_SHA256[MANAGED_LEARNER_CONSENT_NOTICE.version]).toBe(digest)
  })

  it('uses the notice version the server accepts', () => {
    const goSource = readFileSync(
      resolve(__dirname, '../../../../../server/internal/service/coppa/managed_consent.go'),
      'utf8',
    )
    const match = goSource.match(/const ManagedLearnerNoticeVersion = "([^"]+)"/)
    expect(match?.[1]).toBe(MANAGED_LEARNER_CONSENT_NOTICE.version)
  })

  it('covers what is collected, how it is used, AI, and the parent choices', () => {
    const text = managedLearnerConsentNoticeText()
    expect(text).toMatch(/name you enter/i)
    expect(text).toMatch(/grade level/i)
    expect(text).toMatch(/activity and progress/i)
    expect(text).toMatch(/provide the learning service/i)
    expect(text).toMatch(/AI features in this learner's account are off/i)
    expect(text).toMatch(/withdraws your consent/i)
    expect(text).toMatch(/does not delete information that is already saved/i)
    expect(text).not.toMatch(/compliant/i)
  })
})
