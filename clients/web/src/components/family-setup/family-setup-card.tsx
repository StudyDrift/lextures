import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, Circle } from 'lucide-react'
import { AssignCoursesDialog } from '../enrollment/assign-courses-dialog'
import { LearnerSignInDialog } from '../family-sign-in/learner-sign-in-dialog'
import { Button, Card, InlineAlert, LinkButton, ProgressBar } from '../ui'
import type { FamilySetupStep } from '../../lib/family-setup'
import type { FamilySetupLoad } from '../../hooks/use-family-setup'

const STEPS: Exclude<FamilySetupStep, 'done'>[] = ['addChild', 'addCourse', 'signIn']

/**
 * Family setup (DESIGN_TODO C1): shown on home in place of the first-run dashboard until the parent
 * has a child, the child has a course, and the child can sign in. One primary action at a time.
 */
export function FamilySetupCard({ setup, onSkip }: { setup: FamilySetupLoad; onSkip: () => void }) {
  const { t } = useTranslation('parent')
  const [assignOpen, setAssignOpen] = useState(false)
  const [signInOpen, setSignInOpen] = useState(false)
  const { state, data, reload } = setup

  if (!state || state.step === 'done') return null
  const learner = state.learner
  const name = learner?.displayName ?? ''
  const doneCount = STEPS.filter((s) => state.completed[s]).length

  const refresh = () => {
    void reload()
  }

  return (
    <Card padding="lg" className="mt-6" data-testid="family-setup">
      <section aria-labelledby="family-setup-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="family-setup-heading" className="text-xl font-semibold tracking-tight text-fg-default">
              {t('parent.setup.title')}
            </h2>
            <p className="mt-1 max-w-prose text-base text-fg-muted">{t('parent.setup.subtitle')}</p>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onSkip}>
            {t('parent.setup.skip')}
          </Button>
        </div>

        <ProgressBar
          className="mt-4"
          value={doneCount}
          max={STEPS.length}
          label={t('parent.setup.progress', { done: doneCount, total: STEPS.length })}
        />

        {setup.error ? (
          <InlineAlert tone="danger" className="mt-4">
            {t('parent.setup.loadError')}
          </InlineAlert>
        ) : null}

        <ol className="mt-5 space-y-3">
          {STEPS.map((step, i) => {
            const done = state.completed[step]
            const current = state.step === step
            return (
              <li
                key={step}
                aria-current={current ? 'step' : undefined}
                className={
                  current
                    ? 'rounded-xl border border-accent-border bg-accent-surface p-4'
                    : 'rounded-xl border border-border-subtle p-4'
                }
              >
                <div className="flex items-start gap-3">
                  {done ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success-fg" aria-hidden />
                  ) : (
                    <Circle className="mt-0.5 h-5 w-5 shrink-0 text-fg-subtle" aria-hidden />
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-semibold text-fg-default">
                      <span className="sr-only">
                        {done ? t('parent.setup.stepDone') : t('parent.setup.stepTodo')}{' '}
                      </span>
                      {t('parent.setup.stepNumber', { n: i + 1 })} {t(`parent.setup.${step}.title`)}
                    </h3>
                    {current ? (
                      <>
                        <p className="mt-1 text-base text-fg-muted">
                          {t(`parent.setup.${step}.body`, { name })}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          {step === 'addChild' ? (
                            <LinkButton to="/learners">{t('parent.setup.addChild.action')}</LinkButton>
                          ) : null}
                          {step === 'addCourse' ? (
                            <>
                              <LinkButton to="/starter-library">{t('parent.setup.addCourse.action')}</LinkButton>
                              <Button type="button" variant="secondary" onClick={() => setAssignOpen(true)}>
                                {t('parent.setup.addCourse.assignExisting')}
                              </Button>
                              <Link to="/courses/create" className="text-sm font-medium text-accent-fg hover:underline">
                                {t('parent.setup.addCourse.create')}
                              </Link>
                            </>
                          ) : null}
                          {step === 'signIn' ? (
                            <Button type="button" onClick={() => setSignInOpen(true)}>
                              {t('parent.setup.signIn.action', { name })}
                            </Button>
                          ) : null}
                        </div>
                      </>
                    ) : null}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      </section>

      <AssignCoursesDialog
        learner={assignOpen && learner ? learner : null}
        enrolledCourseCodes={
          learner && data ? data.enrollments.filter((e) => e.dependentId === learner.id).map((e) => e.courseCode) : []
        }
        onClose={() => setAssignOpen(false)}
        onAssigned={refresh}
      />
      <LearnerSignInDialog
        learner={signInOpen ? learner : null}
        onClose={() => setSignInOpen(false)}
        onSaved={() => {
          setSignInOpen(false)
          refresh()
        }}
      />
    </Card>
  )
}
