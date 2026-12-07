# Design TODO — UX audit, homeschool first

Findings from a UX audit of the web app (`clients/web`) run on 2026-12-06 against branch `feat/homeschool-readiness` at commit `7c674db2`.

The audience order is homeschool families first, higher education later. Findings are ranked for that order.

**Verdict:** the homeschool pieces exist (add a child, PIN sign-in, hours log, transcript), but they are bolted onto an institutional LMS. A parent who signs up today lands in a product that speaks to instructors and gives their 8-year-old the adult interface. It is not ready for homeschool families yet.

Related documents:

- [qa-sweep-2026-12-03.md](qa-sweep-2026-12-03.md) — functional defects; not repeated here.
- [plan/ui-ux/audit.md](plan/ui-ux/audit.md) — the August structural audit (`G-n` findings) and the `UX.*` plans.

## Method

- Ran an isolated local stack (fresh database, default platform feature flags).
- Walked it in a real browser as a new parent, then as an under-13 child, at desktop size, phone size (390×844) and in dark mode.
- Journey covered: signup, first dashboard, adding two children, copying a starter course, enrolling, Learn-as, family-device PIN sign-in, creating an assignment and a quiz, hours log, transcript export, course wizard.
- Read the code behind several findings to confirm the cause.

Each finding is marked:

- **Confirmed** — reproduced, and the cause was read in code.
- **Observed** — reproduced in the UI, cause not traced.

### Not covered

- AI features, payments, SSO, and email delivery.
- The native iOS and Android apps.
- Screen readers and moderated usability testing.
- Taking or grading a quiz end to end (the QA sweep covers the core loop).
- Any higher-ed flow.
- Production feature flags, which may differ from the defaults used here.

## Critical — fix before inviting families

### C1. There is no onboarding for a parent — Observed

- [x] Build a short family setup: add a child → pick or create a course → set up the child's sign-in.
- [x] Replace the first-run dashboard for parents with that setup until it is done.

Signup drops the parent on "Dashboard — Deadlines, grades, and teaching signals across your courses." Nothing asks them to add a child.

The onboarding wizard (`pages/onboarding/onboarding-page.tsx`) is off by default (`ffOnboardingFlow`). It is also written for a solo adult learner: topics include Python and Business, and it asks for a "daily study goal". With the flag off, `/onboarding` sat on "Loading onboarding…" in this run instead of redirecting.

### C2. Family dashboard and Records fail for a new parent — Observed

- [x] Return an empty list, not 403, when a parent has no children yet.
- [x] Show the "add your first learner" empty state on both pages.

Before a child is added:

- `/parent` shows "Failed to load children (403)". `GET /api/v1/parent/children` and `GET /api/v1/parent/home` both return 403.
- `/parent/records` shows "Failed to load records settings (403)" above a full set of live-looking controls.

Both pages work once a child exists.

### C3. Policy-update banner on a brand-new account — Observed

- [x] Record acceptance of the current policy versions at signup so the banner does not appear.
- [x] Shrink the banner on small screens.

Seconds after agreeing to the Terms and Privacy Policy on the signup form, every page shows "Privacy Policy has been updated… I acknowledge". On a phone the banner plus header fill about the top fifth of the screen. The cause was not traced; it may be tied to the legal version bump on this branch.

### C4. The child gets the adult product — Observed

- [x] Build a child mode: reduced navigation, larger type, one clear "what do I do now" action.
- [x] Remove Marketplace, My purchases, the iOS promo, Legal Agreements and Share Feedback from child accounts.
- [x] Block Create course and Starter library for child accounts at the route level.
- [ ] Get a legal view on the feedback form for under-13 accounts. (Form is now blocked for child accounts in the app and API; legal review still needed before re-enabling.)

A grade 3, under-13 learner sees the same dashboard as an adult, including "Add tasks in a notebook with /task or /todo" and "Course grade (so far)". The child also gets:

- a Marketplace listing a $20 course, and My purchases
- an iOS app promo and a Legal Agreements control
- a "Share Feedback" form that sends free text to Lextures staff
- the Create course and Starter library pages by URL (whether saving succeeds was not tested)

The child's Settings page is the one screen already written for a child, and is a good model.

### C5. "Exit to parent" has no gate — Confirmed

- [x] Require the parent's password or a parent PIN before leaving Learn-as mode.

In Learn-as mode, one click on the banner restores the full parent account, including the gradebook, records and account deletion. `components/ImpersonationBanner.tsx` calls `exitLearnAs()` directly.

### C6. Resume state leaks between family members — Confirmed

- [x] Scope "last visited" to the signed-in user, or move it to the server.

"Continue where you left off" is stored in `localStorage` under one key per course, not per user (`lib/last-visited-module-item.ts`). On a shared browser, which is the normal homeschool setup, the parent saw the child's last page and the child saw the parent's.

### C7. Starter courses are not curriculum — Observed

- [x] Add at least one auto-graded check to every starter course so the gradebook and progress have something to show.
- [x] Move teacher notes out of the learner-facing page body.
- [x] Decide what "a lesson each day" means in the product, or change the marketing copy. (Copy changed; no daily planner built.)
- [x] Fix "You're all caught up" appearing before a learner has started.

All 20 starter courses are 40–75 minutes long: two modules of short text pages, with no quiz or assignment. As a result:

- the gradebook stays empty
- the child's dashboard says "You're all caught up" before they begin
- the lesson the child reads includes "Edit any example so it matches your learner. This is a starter copy."

The marketing site (`www/src/pages/homeschool-page.tsx`) promises "a lesson each day". The product has no daily plan.

### C8. The transcript is not credible — Observed, date bug Confirmed

- [x] Prompt for the homeschool name before the first export.
- [x] Let the parent set credits per course; do not default a short starter to 1.00.
- [x] Drop the internal course code, explain "IP", and add a grading scale and student details.
- [x] Use the family's time zone for the generated date and the hours-log default date.

Problems on the exported PDF:

- The header reads "Homeschool" because nothing prompts for a school name.
- It awards 1.00 credit for a 50-minute third-grade starter.
- It prints the internal code `C-4BYQ4J` and an unexplained "IP".
- It has no grading scale, GPA or student details.
- It was dated Dec 7 when the local date was Dec 6.

The hours log has the same date problem: `pages/lms/parent/parent-records.tsx:43` defaults the date from `new Date().toISOString()`, which is UTC.

## Major

### M1. Navigation ignores the parent's jobs — Observed

- [x] Give parents their own sidebar: Family, Learners, Courses, Records, Messages.
- [x] Add Settings and Billing to the account menu.

The sidebar offers Todos, Review practice, Global notebook, My Notebooks and My purchases. Records, the main compliance feature, is only a button on the Family dashboard. The sidebar section named "Records" contains only "My purchases". The account menu has Profile and Sign out, with no Settings or Billing.

### M2. Two dashboards — Observed

- [x] Merge the family and teacher dashboards into one parent home.

Once a child exists, home becomes a "read-only" Family dashboard with a "Switch to teacher dashboard" toggle. A parent should not have to pick a persona.

### M3. Enrolling your own child is an admin task — Observed

- [x] Add "Assign to" on the course and on each learner card, with multi-select.
- [x] Open the dialog on the learners tab for family accounts and hide the role list.
- [x] Hide "Add Test Student seat" for family accounts.

The path is Course → Enrollments → Actions → Add enrollment → Managed learners. Along the way:

- the first menu item is "Add Test Student seat"
- the dialog opens on the Email tab
- the role list offers Instructor, Teaching assistant, Designer, Observer, Auditor and Librarian
- copying a starter course lets you assign only one child

### M4. Course creation is built for faculty — Observed

- [x] Default the syllabus template to "Homeschool / K–12" for family accounts.
- [x] Replace the 28-toggle features step with a sensible default set and a "more tools" link.
- [x] Rewrite feature descriptions in plain language.
- [x] Open the editor straight after creating an assignment or quiz, and make publishing obvious.
- [x] Offer a rich-text editor instead of a Markdown box.

Details:

- The syllabus template defaults to "Higher ed".
- The final step is 28 toggles with copy such as "Y.js CRDT", "requires DIAGNOSTIC_ASSESSMENTS_ENABLED on the server" and "per-student monthly token budget".
- A new assignment is created from a name-only dialog, saved as a hidden draft, and edited through Actions → Edit in a "Section body (Markdown)" field.

### M5. Institutional language throughout — Observed

- [x] Sweep family-facing copy for instructor, staff, institution and administrator wording.

Examples: "View as: Staff", "Contact your instructor if something looks wrong", "Billing is not enabled for this institution" (while the pricing page sells $20/month), and "When instructors enable SRS on a course and tag questions". The client contains 21 "your institution" or "this institution" strings.

### M6. Too small on phones — Observed

- [x] Raise body text to 16px and lesson text higher for young learners.
- [x] Bring primary controls to at least 44px tall on touch screens.

Body text is mostly 12–14px, and lesson text is 15px for a third-grader. On the course modules page, 64 of 78 controls are under 44px tall.

### M7. Signup friction — Observed

- [x] Add a show-password toggle.
- [x] Check the password against the breach list before submit, or explain the failure inline.
- [x] Collapse the time-zone block to one line with a "Change" link.
- [x] Replace browser-default validation bubbles with inline errors.
- [x] Use the app's accent colour on the auth pages.

The teal primary button on the auth pages belongs to a different brand than the indigo app. `pages/signup.tsx` also still uses raw palette classes (`stone-*`, `rose-*`), against the token rule.

### M8. Three competing calls to action on first load — Observed

- [x] Keep one primary action on the first-run dashboard.

"Share Feedback" (indigo), "Start the tour" (orange) and "Start the intro course" (blue) all compete, and the last two go to the same intro course.

## Minor

- [x] "Last access: in 7 seconds" on the enrollments table (a future relative time).
- [x] Unlabeled "WEEK 99%" ring on the dashboard.
- [x] Help widget was still on "Loading…" when captured.
- [x] A child with no PIN or picture sign-in still appears on "Who's learning?" and hits a dead end.
- [x] Module descriptions show the placeholder "Course activities and items can be grouped under this module."
- [x] The dashboard requests `/api/v1/me/dependents` for child accounts and gets 403 on every load.

## What works — keep

- The under-13 consent notice is plain and specific.
- PIN and picture sign-in are well judged, including "That didn't match. 4 tries left."
- The child's Settings page is written for a child.
- The course Getting started checklist uses family language ("Enroll your kids").
- The hours log and exports worked first time.

## Design-system debt

Counts over `clients/web/src`, excluding tests.

| Measure | 2026-12-06 | August audit |
|---|---|---|
| Raw colour literals | 7,977 | 33,331 |
| Raw `<button>` outside the UI library | 1,959 | 2,016 |
| Hand-rolled `role="dialog"` | 142 | 129 |
| Component files using translations | 278 of 912 (30%) | 34% |

Tokens improved a lot. Component adoption and translation coverage have not moved.

## Higher ed

No higher-ed flow was walked in this audit. The breadth is there (about 200 routes, 121 features off by default), but a procurement review will test what the 3 December QA sweep already flagged: keyboard-dead dialogs, raw 403 pages, and admin lockouts. Close those and commission an external accessibility audit before selling to institutions.

## Suggested order

1. Fix the first run: C2, C3, then C1.
2. Child mode and the gated exit: C4, C5.
3. Per-user resume state: C6.
4. Real starter courses: C7.
5. Transcript and dates: C8.
6. Parent navigation and one dashboard: M1, M2.
7. Enrollment and course creation: M3, M4.
8. Copy, type size, signup: M5–M8.
