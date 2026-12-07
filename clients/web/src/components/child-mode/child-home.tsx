import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { ArrowRight, BookOpen, PartyPopper } from 'lucide-react'
import { authorizedFetch } from '../../lib/api'
import { fetchCourseStructure, type CoursePublic } from '../../lib/courses-api'
import { fetchModulesProgress } from '../../lib/conditional-release-api'
import { fetchMeProfile } from '../../lib/impersonation'
import { LinkButton, Skeleton } from '../ui'
import { firstUnfinishedItem, pickNextItem, type ChildNextItem } from './next-item'

type HomeState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; courses: CoursePublic[]; next: ChildNextItem | null }

async function loadNextForCourse(course: CoursePublic): Promise<ChildNextItem | null> {
  try {
    const [items, progress] = await Promise.all([
      fetchCourseStructure(course.courseCode),
      fetchModulesProgress(course.courseCode).catch(() => null),
    ])
    return firstUnfinishedItem(course.courseCode, course.title, items, progress)
  } catch {
    return null
  }
}

function kindLabel(t: TFunction<'common'>, kind: ChildNextItem['kind']): string {
  switch (kind) {
    case 'quiz':
      return t('childHome.kind.quiz')
    case 'assignment':
      return t('childHome.kind.assignment')
    case 'content_page':
      return t('childHome.kind.reading')
    default:
      return t('childHome.kind.activity')
  }
}

/**
 * Child mode home (C4): one clear "what do I do now" action, then the child's courses.
 * Large type, plain words, nothing about grades, purchases or settings.
 */
export function ChildHome() {
  const { t } = useTranslation('common')
  const [name, setName] = useState<string | null>(null)
  const [state, setState] = useState<HomeState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    void fetchMeProfile().then((me) => {
      if (!cancelled) setName(me?.displayName?.trim().split(/\s+/)[0] || null)
    })
    void (async () => {
      try {
        const res = await authorizedFetch('/api/v1/courses')
        if (!res.ok) throw new Error('courses')
        const data = (await res.json()) as { courses?: CoursePublic[] }
        const courses = data.courses ?? []
        const candidates = await Promise.all(courses.map(loadNextForCourse))
        if (!cancelled) setState({ status: 'ready', courses, next: pickNextItem(candidates) })
      } catch {
        if (!cancelled) setState({ status: 'error' })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8 text-lg" data-testid="child-home">
      <h1 className="text-3xl font-bold text-fg-default sm:text-4xl">{name ? t('childHome.greeting', { name }) : t('childHome.greetingNoName')}</h1>

      <section aria-labelledby="child-next-heading" className="rounded-2xl border border-border-default bg-surface-raised p-6 shadow-sm">
        <h2 id="child-next-heading" className="text-xl font-semibold text-fg-muted">
          {t('childHome.nextHeading')}
        </h2>
        {state.status === 'loading' ? (
          <div className="mt-4 flex flex-col gap-3" aria-busy="true">
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-14 w-48" />
          </div>
        ) : state.status === 'error' ? (
          <p className="mt-4 text-fg-default">
            {t('childHome.loadError')}
          </p>
        ) : state.next ? (
          <div className="mt-4 flex flex-col gap-4">
            <div>
              <p className="text-base font-medium text-fg-muted">
                {kindLabel(t, state.next.kind)} · {state.next.courseTitle}
              </p>
              <p className="mt-1 text-2xl font-bold text-fg-default sm:text-3xl" data-testid="child-next-title">
                {state.next.title}
              </p>
            </div>
            <div>
              <LinkButton to={state.next.href} size="lg" className="text-xl" data-testid="child-next-start">
                {t('childHome.start')}
                <ArrowRight className="h-6 w-6" aria-hidden />
              </LinkButton>
            </div>
          </div>
        ) : state.courses.length === 0 ? (
          <p className="mt-4 text-fg-default">
            {t('childHome.noCourses')}
          </p>
        ) : (
          <p className="mt-4 flex items-center gap-3 text-2xl font-semibold text-fg-default">
            <PartyPopper className="h-8 w-8 shrink-0 text-accent-fg" aria-hidden />
            {t('childHome.allDone')}
          </p>
        )}
      </section>

      {state.status === 'ready' && state.courses.length > 0 ? (
        <section aria-labelledby="child-courses-heading" className="flex flex-col gap-3">
          <h2 id="child-courses-heading" className="text-xl font-semibold text-fg-default">
            {t('childHome.coursesHeading')}
          </h2>
          <ul className="flex flex-col gap-3">
            {state.courses.map((c) => (
              <li key={c.courseCode}>
                <Link
                  to={`/courses/${encodeURIComponent(c.courseCode)}`}
                  className="flex min-h-16 items-center gap-4 rounded-2xl border border-border-default bg-surface-raised px-5 py-4 text-xl font-semibold text-fg-default shadow-sm motion-safe:transition-colors hover:bg-surface-sunken focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-solid/40"
                >
                  <BookOpen className="h-7 w-7 shrink-0 text-accent-fg" aria-hidden />
                  <span className="min-w-0 truncate">{c.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
