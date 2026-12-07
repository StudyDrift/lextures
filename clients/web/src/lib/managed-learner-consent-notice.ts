/**
 * Notice shown to a parent before a learner under 13 is added (Learners page).
 *
 * The server stores `version` with the consent record as evidence of what the parent was
 * shown, and only accepts consent given against the current version. When ANY wording below
 * changes, bump `version` here and `ManagedLearnerNoticeVersion` in
 * server/internal/service/coppa/managed_consent.go together
 * (`managed-learner-consent-notice.test.ts` fails until both are done).
 *
 * Every statement describes what the product does today. Check the code before editing a
 * claim. This text has not had legal review.
 */
export const MANAGED_LEARNER_PRIVACY_EMAIL = 'privacy@lextures.com'

export const MANAGED_LEARNER_CONSENT_NOTICE = {
  version: 'managed-learner-2026-12-06',
  title: 'Notice for parents: adding a learner under 13',
  sections: [
    {
      heading: 'What we collect about this learner',
      body:
        'The name you enter, the grade level if you enter one, the work they do in courses ' +
        '(such as answers, submissions and grades), messages they send or receive in Lextures, ' +
        'and their activity and progress. If you set up a PIN or picture sign-in for them, we ' +
        'store it in a scrambled (hashed) form. The learner does not need an email address. ' +
        'We save your email address with your consent.',
    },
    {
      heading: 'How we use it',
      body:
        'To provide the learning service to your family: showing courses, saving the ' +
        "learner's work, and showing you their progress.",
    },
    {
      heading: 'AI features',
      body:
        "AI features in this learner's account are off. We do not turn them on unless you " +
        'ask us to.',
    },
    {
      heading: 'Your choices',
      body:
        "You can see this learner's work and progress from your account at any time. You can " +
        'remove the learner from this page at any time. Removing withdraws your consent and ' +
        "closes the learner's account. Removing does not delete information that is already " +
        `saved. To ask us to delete it, email ${MANAGED_LEARNER_PRIVACY_EMAIL}.`,
    },
  ],
  consentLabel:
    "I am this child's parent or legal guardian. I have read this notice and I consent to " +
    "Lextures collecting and using this learner's information as described.",
} as const

/** The exact wording covered by `version`, in reading order. */
export function managedLearnerConsentNoticeText(): string {
  const n = MANAGED_LEARNER_CONSENT_NOTICE
  return [n.title, ...n.sections.flatMap((s) => [s.heading, s.body]), n.consentLabel].join('\n')
}
