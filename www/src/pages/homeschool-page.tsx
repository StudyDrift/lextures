import {
  AudienceCta,
  AudienceHero,
  CardGrid,
  MarketingPageShell,
} from '../components/marketing-page-shell'
import { SITE_LINKS } from '../lib/site-links'
import { publishedGuides } from '../lib/guides-data'

const FAMILY_STEPS = [
  {
    title: '1. Add your children',
    body: 'Type each child\'s name and grade. They do not need an email address. One parent account holds up to 8 children.',
  },
  {
    title: '2. Give them courses to work through',
    body: 'Copy a short starter course for their grade and subject, or build a course from the books and materials you already use. Enroll each child in the courses meant for them, and they work through each one at their own pace.',
  },
  {
    title: '3. Keep the records you need',
    body: 'Log hours and attendance as you go. At the end of the year, export the hours log as CSV or PDF, download a transcript PDF, and export a portfolio of selected work.',
  },
]

const FEATURES = [
  {
    title: 'Sign-in a young child can manage',
    body: 'On a shared family computer or tablet, each child signs in with a 4 to 6 digit PIN or a short sequence of pictures. You can also open a child\'s view yourself with "Learn as" to sit beside them.',
  },
  {
    title: 'Starter courses you can edit',
    body: 'The starter library has short courses, about 35 to 75 minutes each, in math, language arts, science, history, and electives for grades K–2, 3–5, 6–8, and 9–12. Each one has a few short readings, a hands-on activity, and an automatically scored quick check. Copy one, then change it to fit your family.',
  },
  {
    title: 'Progress and grades for each child',
    body: 'See each child\'s progress through a course and their scores in the gradebook. Each child\'s courses, grades, and records stay separate.',
  },
  {
    title: 'Courses from other authors',
    body: 'Browse the course marketplace for free and paid courses and assign them to your children. You stay in charge of what each child is enrolled in.',
  },
  {
    title: 'Practice that adjusts and review that repeats',
    body: 'Adaptive quizzes pick the next question based on how your child answered the last one. Review sessions bring back earlier material after a gap so it is not forgotten.',
  },
  {
    title: 'AI is off for young children by default',
    body: 'When you mark a child as under 13, AI features stay off for that child unless you ask us to turn them on.',
  },
]

const USE_CASES = [
  {
    title: 'Several children, different grades',
    body: 'Each child has their own courses and their own records, all under your one account. Switch between children from the same screen.',
  },
  {
    title: 'Your own curriculum',
    body: 'Already working through a textbook or a program you bought? Build a course around it so assignments, scores, and hours are recorded in one place.',
  },
  {
    title: 'Year-end paperwork',
    body: 'Keep the hours log up to date during the year and export it, with a transcript and portfolio, when you need to show what was covered. Check what your state or program asks for; requirements differ.',
  },
]

export function HomeschoolPage() {
  const guides = publishedGuides()
  return (
    <MarketingPageShell>
      <AudienceHero
        eyebrow="Homeschool"
        title="Teach your own children and keep the records in one place"
        lead="Add your children by name, enroll each one in the courses meant for them, and keep an hours log, transcript, and portfolio you can export at year end. A family account is free to start."
        primaryHref={SITE_LINKS.homeschoolSignup}
        primaryLabel="Create a family account"
        secondaryHref="/pricing"
        secondaryLabel="See pricing"
      />

      <CardGrid
        heading="How a family uses it"
        subheading="You are the teacher. Lextures holds the courses, the scores, and the records."
        items={FAMILY_STEPS}
        columns={3}
      />

      <CardGrid heading="What is included" items={FEATURES} columns={2} />

      <section className="border-b py-16 md:py-20" style={{ borderColor: 'var(--line)' }}>
        <div className="mx-auto max-w-[960px] px-5 md:px-10 xl:px-14">
          <h2 className="font-display text-[clamp(26px,3vw,34px)] font-semibold leading-tight" style={{ color: 'var(--ink)' }}>
            What a school day looks like
          </h2>
          <p className="mt-4 max-w-[640px] text-[16px] leading-relaxed" style={{ color: 'var(--text-soft)' }}>
            Your child sits down at the family computer, picks their name, and signs in with their
            PIN or pictures. They open the course you enrolled them in and work through the lesson
            and its questions. Later you check their progress and scores, and add the day&apos;s hours
            to the log. Nothing else needs to be set up for the next day.
          </p>
        </div>
      </section>

      <CardGrid heading="Common situations" items={USE_CASES} columns={3} />

      <section className="border-b py-16 md:py-20" style={{ borderColor: 'var(--line)' }}>
        <div className="mx-auto max-w-[960px] px-5 md:px-10 xl:px-14">
          <h2 className="font-display text-[clamp(26px,3vw,34px)] font-semibold leading-tight" style={{ color: 'var(--ink)' }}>
            What it costs
          </h2>
          <p className="mt-4 max-w-[640px] text-[16px] leading-relaxed" style={{ color: 'var(--text-soft)' }}>
            A family account is free. It includes adding your children, family sign-in, the starter
            library, your own courses, progress and grades, records and exports, and free
            marketplace courses. Paid marketplace courses can be bought one at a time, or you can
            subscribe for $20 a month. The subscription is per parent account, not per child, and
            gives that account access to every paid marketplace course. A course you buy one at a
            time can be assigned to a child on your account.{' '}
            <a href="/pricing">See pricing</a>.
          </p>
        </div>
      </section>

      {guides.length > 0 && (
        <section className="py-12" aria-labelledby="homeschool-guides">
          <div className="mx-auto max-w-[960px] px-5 md:px-10 xl:px-14">
            <h2 id="homeschool-guides" className="font-display text-[clamp(22px,2.6vw,28px)] font-semibold" style={{ color: 'var(--ink)' }}>Homeschool guides</h2>
            <ul className="mt-4 grid gap-2 text-[16px]">
              {guides.map(guide => <li key={guide.slug}><a href={guide.path}>{guide.linkLabel}</a></li>)}
            </ul>
          </div>
        </section>
      )}

      <section className="border-t py-12" style={{ borderColor: 'var(--line)' }}>
        <div className="mx-auto max-w-[960px] px-5 md:px-10 xl:px-14">
          <p className="text-[15px] leading-relaxed" style={{ color: 'var(--text-soft)' }}>
            <strong style={{ color: 'var(--ink-nav)' }}>Prefer to run it yourself?</strong> Lextures
            is open source. If you are comfortable running a server, you can{' '}
            <a href="/docs/self-hosting">self-host it</a> at no license cost. Most families use the
            hosted version at self.lextures.com.
          </p>
        </div>
      </section>

      <AudienceCta
        title="Set up your family in a few minutes"
        body="Create a free account at self.lextures.com, add your children, and copy a starter course for today. You can decide about paid marketplace courses later."
        primaryHref={SITE_LINKS.homeschoolSignup}
        primaryLabel="Create a family account"
        secondaryHref="/pricing"
        secondaryLabel="See pricing"
      />
    </MarketingPageShell>
  )
}
