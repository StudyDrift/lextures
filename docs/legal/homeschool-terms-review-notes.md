# Homeschool (family account) legal revisions: attorney review notes

**Status: DRAFT FOR ATTORNEY REVIEW. Not legal advice. Do not publish or deploy until counsel signs off.**

These notes accompany the draft revisions to the Privacy Policy and Terms of Service that extend both documents to the direct-to-family (homeschool) channel at self.lextures.com. They follow [review-checklist.md](review-checklist.md): counsel sign-off is recorded before release, and the version constants ship together with the documents.

Related engineering work is already tracked in [S08: Children's Privacy, Age Assurance and Design Codes](../plan/standards/S08-childrens-privacy-age-assurance-design-codes.md) (age assurance, amended COPPA rule conformance, separate consent for AI and third-party sharing, retention limits, parental review/deletion/withdrawal controls). See also S01 (data subject rights), S02 (retention and deletion engine), and S04 (consent ledger) in the same directory.

## 1. Files changed

| File | Change |
| --- | --- |
| `www/src/content/legal/privacy-policy.md` | Family account coverage (see section 2) |
| `www/src/content/legal/terms-of-service.md` | Family account coverage (see section 3) |
| `www/src/content/legal/privacy-history.md` | New row, version 2026-12-06 |
| `www/src/content/legal/terms-history.md` | New row, version 2026-12-06 |
| `www/src/lib/legal-versions.ts` | Both documents: version and effective date 2026-05-21 to 2026-12-06 |
| `clients/web/src/lib/legal-documents.ts` | Same bump (must match the server) |
| `server/internal/httpserver/legal_http.go` | Same bump in `currentLegalVersions` |

### Versioning and what it triggers

- Convention: the version string is the effective date (`YYYY-MM-DD`). It lives in three places that must match: `www/src/lib/legal-versions.ts`, `clients/web/src/lib/legal-documents.ts`, and `server/internal/httpserver/legal_http.go`. Each history file gets one new row at the top of the table.
- **The date 2026-12-06 is a provisional placeholder (the drafting date).** At release, set the version, effective date, label, and history rows to the real publication date in all three constants files and both history files.
- **Bumping the server constant triggers the in-product acknowledgement banner for every signed-in user**, for both documents. `GET /api/v1/legal/pending` returns each document for which the user has no row in `settings.user_legal_acknowledgements` at the current version (`server/internal/repos/legalack/repo.go`). The banner (`clients/web/src/components/legal/legal-update-banner.tsx`, mounted in `components/layout/app-shell.tsx`) is a non-blocking strip with one "I acknowledge" button that records both documents. It does not block use of the app.
- The banner is hidden while an admin view-as or parent Learn-as session is active (`useImpersonatingSession`). Not verified: whether a child signed in with PIN or picture sign-in on a family device would see the banner and be able to click "I acknowledge". [ATTORNEY REVIEW / ENGINEERING: a child must not be the one acknowledging legal terms; confirm and suppress for managed learner sessions if needed.]
- The marketing site and the app deploy separately. If the documents go live on the marketing site before the server constant ships (or the reverse), the banner and the published text will be out of step.

## 2. Privacy Policy: summary of every change

1. **Introduction.** "for educational institutions" now reads "for educational institutions and for homeschool families". The scope sentence became a two-item list: school or organization users (unchanged wording), plus parents and guardians who sign up directly and the children they add as learners.
2. **New section "School Accounts and Family Accounts"** (after Introduction, before Contact Us). Defines the two relationships. Family account: the parent or guardian is the account holder, Lextures deals with them directly, children do not create accounts, paid plans are handled by a third-party payment processor (Trust Center link).
3. **FERPA section.** First sentence now starts "This section applies to school accounts." All existing bullets unchanged. One closing paragraph says that in a family account there is no school administrator and requests come to Lextures directly.
4. **COPPA section.** Restructured into a short common introduction plus two subsections.
   - Common introduction: children under 13 use Lextures through a school account or a parent-created learner profile. The existing data-minimisation bullet moved here unchanged so that it covers both channels.
   - "School accounts": existing text. "Lextures is intended for use by schools. For users under 13, we rely on the school..." became "For users under 13 in a school account, we rely on the school...". The school consent bullet and the review/deletion bullet are unchanged.
   - The sentence "We do not knowingly permit children under 13 to create standalone consumer accounts outside a school relationship" became "We do not knowingly permit children under 13 to create their own accounts. Outside a school relationship, a child under 13 may use Lextures only through a learner profile created and controlled by a parent or guardian in a family account." This is the one place an existing sentence had to change in substance, because the old sentence excluded the family channel.
   - "Family accounts" (new): how a profile is created, the consent step (general wording only), what is collected, how it is used, and parent choices (review, stop further use, delete, withdraw consent, deleting the parent's own account), with privacy@lextures.com as the contact.
5. **GDPR section.** "or contact your institution" became "or, if you use a school account, contact your institution".
6. **AI section.** One added paragraph: AI is off for a learner profile marked under 13 unless the parent turns it on.
7. **Data Retention.** The account and course data bullet is now labelled "(school accounts)". New "Family accounts" bullet: kept while the account is open unless deletion is requested; removing a learner profile deactivates but does not delete. The closing sentence now lets parents with a family account, as well as institutions, request earlier deletion. No retention period was invented.
8. Nothing was removed from: Contact Us, California, Security, International Transfers, Changes, Accessibility, History.

No new claim of compliance with any law was added. The only laws named are the ones the policy already named.

## 3. Terms of Service: summary of every change

1. **New section "School Accounts and Family Accounts"** (after Agreement to Terms). In a family account the Terms are an agreement between the adult account holder and Lextures; the account holder accepts for themselves and for each child they add, and is responsible for the children's use.
2. **Eligibility and Age Requirements.** Split into "School accounts" (existing three bullets; the under-13 bullet now begins "In a school account,"), "Family accounts" (new: account holder is an adult, 18 or local age of majority; must be the child's parent or legal guardian; children do not create accounts; consent step for under 13 in general wording, with a pointer to the Privacy Policy; supervision), and "All accounts" (existing accuracy and credentials bullet, extended to learner PIN or picture sign-in).
3. **Acceptable Use.** "subject to institutional processes" became "subject to institutional processes for school accounts".
4. **Content Ownership.** License purpose now reads "for your institution or, in a family account, for your family". New paragraph: a child's content in a learner profile is treated as the account holder's content and the account holder grants the license on the child's behalf.
5. **New section "Family Plans and Payments"** (after Content Ownership). The buyer is the customer and must be the adult account holder; price and billing period are shown before payment; payments go through a third-party processor; a child in a learner profile cannot purchase or change billing. Institutional payment terms stay in the institution's agreement. No price, renewal, cancellation, or refund terms are stated (see open questions).
6. **AI-Generated Content.** One new bullet: the account holder decides how learners use AI tools; AI is off for under-13 learner profiles unless the account holder turns it on.
7. **Limitation of Liability.** "OR AMOUNTS PAID BY YOUR INSTITUTION FOR THE SERVICE IN THE TWELVE MONTHS BEFORE THE CLAIM" became "OR THE AMOUNTS PAID FOR THE SERVICE IN THE TWELVE MONTHS BEFORE THE CLAIM BY YOUR INSTITUTION (FOR A SCHOOL ACCOUNT) OR BY YOU (FOR A FAMILY ACCOUNT)". The USD $100 floor and the twelve-month period are unchanged.
8. Unchanged: DMCA, Dispute Resolution and Arbitration, Governing Law, Disclaimer of Warranties, Changes, History, Contact.

## 4. Code facts verified (with file references)

Creating a learner profile: `server/internal/service/managedlearners/service.go`, `Create`.

- Only a signed-in, non-managed, non-system user can add learners (`assertCanManageDependents`). The child never signs up.
- Stored on the child's user row: display name (required, max 120 characters), optional grade level (max 32 characters), `account_type = 'managed'`, `login_blocked = TRUE`, an unusable password hash (`"!"`), and a synthetic internal email of the form `<uuid>@managed.lextures.invalid` (`server/internal/repos/user`, `ManagedEmail`). No real email and no date of birth are collected by this flow.
- A `parent_student_links` row stores the relationship (`parent`, `guardian`, or `other`; defaults to `parent`).
- A parent can have at most 8 active learners (`MaxActiveManagedPerParent`). Not stated in the documents because it is a product limit that may change.
- When the request has `under13: true`: the child row gets `coppa_minor = TRUE`, `coppa_consent_status = 'approved'`, and the parent's email (encrypted); a `compliance.coppa_consents` row is inserted with the parent's email, `consent_method = 'direct'`, `consented_at = NOW()`, and `ai_features_enabled = FALSE`.
- When `under13` is false or omitted, no consent record is written and the profile is not flagged.

Consent step as shown to the parent today: `clients/web/src/pages/lms/learners-page.tsx`.

- A single optional checkbox, "This learner is under 13 (COPPA)", with helper text: "You are recorded as the consenting parent. AI features stay off until you opt this learner in, and adapted lessons wait for your approval."
- There is no separate notice, no explicit consent action beyond ticking the box and submitting, and no identity verification of the parent. Another change in progress makes the under-13 answer mandatory, adds a short notice, requires explicit consent, and records the notice version. The published wording ("we ask for your consent as the child's parent or guardian before we create the profile. We keep a record of that consent, including your account email address and the date and time") was chosen to be true under both flows.

Consent methods and records: `server/internal/service/coppa/service.go`.

- Methods: `email_signed`, `school_authorization`, `upload`, `direct`. The family flow uses `direct`, which is a self-declaration by the signed-in parent. The emailed signed-link flow (`InitiateEmailConsent` / `ConsumeConsentToken`, 72 hour token) exists but is not used by the family flow.
- `RevokeConsent` inserts a revocation row and sets `coppa_consent_status = 'revoked'` on the child. It does not delete data. The handler (`server/internal/httpserver/coppa_http.go`, `handleCoppaConsentRevoke`) is behind the COPPA feature flag and no web client screen calls it.
- `RevokeConsent` receives the parent's user id but does not check that the consent record belongs to one of that parent's children; the handler only checks that the caller is a parent-type viewer. [ENGINEERING: likely authorization gap; verify and fix before relying on this endpoint.]

AI for under-13 learners: `server/internal/service/coppa/ai_blocked.go` (`IsCoppaAIBlocked`), called from `server/internal/service/aigateway/service.go`.

- AI is blocked for a `coppa_minor` user unless consent is approved and `ai_features_enabled` is true on the active consent record. New family consent records start with it false.
- The opt-in endpoint exists (`PATCH /api/v1/compliance/coppa/ai-opt-in`) but no web client code calls it, so today a parent has no in-app way to turn AI on for an under-13 learner. The documents say AI is off "unless you ... choose to turn them on", which stays true.
- Verified at the AI gateway only. Not audited: whether every AI feature goes through the gateway.
- The block depends on the parent having declared the child under 13. A child under 13 added without that declaration is not blocked.

Removing a learner: `managedlearners.Deactivate` (same file), called by `DELETE /api/v1/me/dependents/{id}`.

- Sets `deactivated_at` and `login_blocked` on the child and sets the parent link to `revoked`. **Nothing is deleted or anonymised**: the display name, grade level, enrollments, submissions, grades, hours, consent record, and encrypted parent email all remain.
- The confirmation dialog says "will be deactivated and unlinked. This cannot be undone from the Learners page."

Deleting the parent's own account: `DELETE /api/v1/settings/account`, `server/internal/httpserver/settings_account.go` then `account_erase.go` (`eraseUserAccount`) and `server/internal/repos/gdpr/repo.go` (`AnonymiseUser`).

- Revokes sessions, deactivates the user, erases the adaptive learner profile, deletes product feedback rows, anonymises the user row (email, display name, first and last name, avatar, parent email, date of birth, timezone), and anonymises course reviews.
- **It does not cascade to the parent's managed learners.** Their rows, links, and course data remain, with no remaining active parent.
- It does not delete the parent's own course content, submissions, or grades.
- A child in a Learn-as or family sign-in session cannot call this endpoint (`managedLearnerGuardMiddleware` in `managed_learners_http.go`), and the same middleware blocks billing, checkout, purchases, password change, and learner management for those sessions.

Data export and privacy centre: `clients/web/src/pages/privacy-centre-page.tsx`, `server/internal/httpserver/gdpr_http.go`.

- The Privacy Center (consents and data subject requests) is only available when the GDPR module flag is on, and a request covers the signed-in user's own data. There is no way to file a request for a specific child from it. For that reason the documents send parents to privacy@lextures.com and do not mention the Privacy Center.
- Parent-facing read and export endpoints for a linked child exist under `/api/v1/parent/students/{sid}/...` (courses, grades, assignments, hours log CSV/PDF, transcript PDF, submissions, portfolio export, learner profile view/pause/reset/export): `parent_http.go`, `parent_records_http.go`, `parent_learner_profile.go`. The Learners page links to each learner's course progress. This supports "you can see each child's learner profile, courses, progress, and work from your own account".

Child sign-in: `server/internal/service/managedlearners/family_sign_in.go`.

- A parent can set a PIN or picture sequence for a learner; it is hashed with the password hasher (`auth.HashPassword`). Family devices are registered by the parent and identified by a hashed device token.

Payments: `server/internal/httpserver/billing_http.go`, `payments_http.go`.

- Checkout is a redirect to the payment provider (success and cancel URLs); a billing portal endpoint exists (`GET /api/v1/billing/portal`); refunds are an admin action. Stripe and PayPal webhooks are present.
- `clients/web/src/content/trust/sub-processors.ts` lists Stripe as "Payment processing (institutional billing)". The documents therefore say only "a third-party payment processor" and point to the Trust Center.

Advertising and tracking.

- No advertising or third-party analytics SDK was found in the signed-in web app (`clients/web/src`).
- The marketing site loads Google Analytics 4 from `www/index.html` and `www/src/lib/analytics.ts` and sets a first-touch attribution cookie. The existing policy sentence "We do not use tracking pixels on this Privacy Policy page" was left as is, but it may not be accurate if GA4 loads on `/privacy`. [ATTORNEY REVIEW / ENGINEERING: confirm and either exclude GA4 from the legal pages or correct the sentence.]

## 5. Where the code does not support a statement the business would probably want to make

1. **"Removing a learner deletes their data."** False today; Remove only deactivates and unlinks. The draft says so plainly and routes deletion to privacy@lextures.com.
2. **"Deleting your account deletes your children's profiles."** False today; no cascade. The draft says so and asks the parent to email.
3. **"Parents can delete or export a child's data on their own in the app."** There is no hard-delete control for a child and no per-child data request. Deletion depends on a manual process behind privacy@lextures.com. Not verified: that an internal runbook for that manual deletion exists.
4. **"Parents can withdraw consent in the app."** The revoke endpoint exists but has no screen and does not delete data.
5. **"We verify that the person giving consent is the parent."** No verification beyond being the signed-in account holder. No such claim is made.
6. **"The account holder is confirmed to be an adult."** Not verified in the signup flow. The Terms state it as a requirement on the user, not as something Lextures checks.
7. **"We never show ads to children / never use children's data for advertising or marketing."** The draft only repeats the existing commitment (no sale, no sharing for cross-context behavioral advertising). A broader promise would be new and was not added.
8. **A stated retention period for family data.** None exists in code or policy for family accounts. The draft says data is kept while the account is open unless deletion is requested, and does not say what happens after closure.
9. **Subscription terms** (price, renewal, cancellation, refunds). Not stated because the family plan's billing behaviour was not verified end to end.

## 6. Open questions for the attorney

COPPA and consent

1. [ATTORNEY REVIEW: Does a signed-in parent ticking a box or pressing a consent button (method recorded as `direct`) meet the verifiable parental consent standard in 16 CFR 312.5, including under the amended rule? If not, which method should the product implement (for example a payment-card transaction tied to the paid plan, knowledge-based check, signed form, or email-plus where permitted)? Note that the plan is optional, so a card is not always on file.]
2. [ATTORNEY REVIEW: Direct notice to the parent (16 CFR 312.4). What must the notice shown at the consent step contain, and must it be delivered separately (for example by email) and retained? The published policy currently describes the step only in general terms.]
3. [ATTORNEY REVIEW: Online notice content. Does the "Family accounts" subsection satisfy the required elements, including the operator's name, postal address, telephone number, and email address? The policy currently gives only privacy@lextures.com. Postal address and telephone number for Lextures, Inc.: unknown to the drafter.]
4. [ATTORNEY REVIEW: Is separate parental consent needed for disclosures to third parties, including AI providers, under the amended rule? Today AI is off by default for under-13 profiles and there is no screen to turn it on.]
5. [ATTORNEY REVIEW: Must the parent be able to consent to collection and use without consenting to third-party disclosure, and does the policy need to say so?]
6. [ATTORNEY REVIEW: The under-13 status relies on the parent's own declaration. Is any further age screening needed for learner profiles, and how should children aged 13 to 17 in family accounts be treated (state laws, design codes)?]
7. [ATTORNEY REVIEW: The sentence "We do not knowingly permit children under 13 to create their own accounts" is carried over. Is a neutral age screen at signup needed to support it?]

Deletion, retention, withdrawal

8. [ATTORNEY REVIEW: Must "Remove" hard-delete the child's data, or is deactivation plus deletion on request acceptable? What deadline applies to a deletion request?]
9. [ATTORNEY REVIEW: Retention. The amended COPPA rule calls for a written retention policy and does not allow indefinite retention. What retention period and wording should apply to learner profiles, to removed profiles, and to family data after the parent's account is closed?]
10. [ATTORNEY REVIEW: Parent account deletion leaves the children's profiles in place with no active parent. Is that acceptable for any period, or must deletion cascade?]
11. [ATTORNEY REVIEW: After consent is withdrawn, what may be kept (for example the consent record itself, payment records, security logs)?]
12. [ATTORNEY REVIEW: How should a deletion or review request from one parent be handled when the other parent or a guardian objects, and what verification is sufficient?]

Roles and other laws

13. [ATTORNEY REVIEW: FERPA. The draft only says the FERPA section "applies to school accounts". Is any further statement needed about whether FERPA applies to a family account?]
14. [ATTORNEY REVIEW: Role of Lextures in a family account (operator / controller / business) versus in a school account (school official / processor / service provider). The draft avoids these labels for family accounts. The GDPR section still says we may "coordinate with your school as data controller where applicable".]
15. [ATTORNEY REVIEW: State law. California (CCPA rules for consumers under 16, the Age-Appropriate Design Code status), state student privacy laws that reach operators without a school contract, state comprehensive privacy laws with children's provisions, and any state homeschool record rules affected by how records are stored or exported.]
16. [ATTORNEY REVIEW: Is the family app offered outside the United States? If so, GDPR Article 8 parental consent ages and the UK children's code need separate treatment. The GDPR section was not otherwise changed.]
17. [ATTORNEY REVIEW: Can other people see a child's name or work, for example other learners or instructors in a shared or purchased course? Not verified in code. If so, the policy needs to say it, and it may count as a disclosure.]

Terms of Service

18. [ATTORNEY REVIEW: Consumer contract terms for the paid plan: automatic renewal disclosures and consent, cancellation method, refunds, price changes, taxes, free trials if any. State automatic renewal laws and the FTC rules apply to a monthly consumer subscription. The draft says none of this yet.]
19. [ATTORNEY REVIEW: Binding arbitration and class waiver now reach individual consumers and, through the parent, minors. Enforceability, AAA consumer rules and fees, small-claims carve-out, and whether the 30-day opt-out is adequate.]
20. [ATTORNEY REVIEW: Is "the account holder accepts these Terms for themselves and for each child they add" effective and appropriately worded for minors?]
21. [ATTORNEY REVIEW: Limitation of liability and warranty disclaimer for consumers. The cap amounts are unchanged; a free family account is capped at USD $100. Check state consumer protection limits.]
22. [ATTORNEY REVIEW: Delaware governing law for consumer subscribers in other states.]
23. [ATTORNEY REVIEW: The license "to operate and improve the Service" now covers children's content in family accounts. Is "improve" acceptable for content from children under 13, or should it be limited to operating the service?]
24. [ATTORNEY REVIEW: Suspension and termination for family accounts, and what happens to the family's records and paid period on termination. Not addressed in the draft.]

Process

25. [ATTORNEY REVIEW: Is the non-blocking "I acknowledge" banner sufficient notice and assent for existing users to these changes, in particular the arbitration clause now applying to family accounts?]
26. [ATTORNEY REVIEW: Effective date and notice period before the changes take effect. 2026-12-06 is a placeholder.]

## 7. Follow-ups outside this change (not edited here)

- `docs/legal/review-checklist.md` still says "COPPA: under-13 consent via school" and "Minimum age (13+)". Update it to cover family accounts once counsel settles the wording.
- `clients/web/src/pages/trust-center-page.tsx` says "COPPA ... Student data under 13 requires institutional agreement", which conflicts with the family channel.
- `clients/web/src/content/trust/sub-processors.ts` describes Stripe as institutional billing only.
- Tests that hard-code `2026-05-21` as sample data (`clients/web/src/components/legal/__tests__/legal-update-banner.test.tsx`, `server/internal/httpserver/legal_nodb_test.go`) use mocks or unauthenticated paths and do not depend on the current version, so they were left unchanged.
