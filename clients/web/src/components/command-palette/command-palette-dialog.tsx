import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Clock,
  FileText,
  Layers,
  Navigation,
  Search,
  Users,
  Zap,
  Stars,
} from 'lucide-react'
import { useCourseNavFeatures } from '../../context/course-nav-features-context'
import { usePermissions } from '../../context/use-permissions'
import { usePlatformFeatures } from '../../context/platform-features-context'
import { usePlatformScimEnabled } from '../../hooks/use-platform-scim-enabled'
import { PERM_MARKETING_CONTENT_VIEW, PERM_RBAC_MANAGE } from '../../lib/rbac-api'
import {
  capSearchResults,
  filterSearchItems,
  SEARCH_GROUP_LABEL,
  sortSearchItems,
  buildLocalSearchCandidates,
  type SearchGroup,
  type SearchListItem,
} from '../../lib/build-search-items'
import { buildCommandPaletteGoToItems } from '../../lib/command-palette-go-to'
import { buildSearchHubItems } from '../../lib/search-hub'
import {
  applyCoursePickerSelection,
  parseCoursePickerState,
  parseSearchQuery,
} from '../../lib/search-query-parse'
import { listSearchRecents, recordSearchRecent } from '../../lib/search-recents'
import {
  fetchSearchIndex,
  fetchSearchQuery,
  queryResultsToSearchItems,
  type SearchCourseItem,
} from '../../lib/search-api'
import { mergeCoursesWithNavFeatures } from '../../lib/search-course-features'
import { LiveRegion } from '../a11y/live-region'
import { overlayClassNames } from '../../lib/overlay-motion'
import type { OverlayPresence } from '../../lib/use-overlay-presence'
import { useCommandPalette } from './use-command-palette'
import { createFocusTrap } from '../../lib/a11y/focus-trap'
import { useInertBackground } from '../ui/use-inert-background'

const GROUP_ICONS: Record<SearchGroup, typeof BookOpen> = {
  recent: Clock,
  goto: Navigation,
  action: Zap,
  course: BookOpen,
  person: Users,
  page: FileText,
  content: Layers,
  ai: Stars,
}

const SEARCH_DEBOUNCE_MS = 200
const EMPTY_SERVER_ITEMS: SearchListItem[] = []

/** IDREF-safe option ids (no whitespace) so aria-activedescendant always resolves. */
function resultOptionId(itemId: string): string {
  return `cmd-result-${itemId.replace(/\s+/g, '_')}`
}

function pickerOptionId(courseCode: string): string {
  return `cmd-course-${encodeURIComponent(courseCode)}`
}

function currentCourseCodeFromPath(pathname: string): string | null {
  const m = /^\/courses\/([^/]+)/.exec(pathname)
  if (!m?.[1]) return null
  try {
    return decodeURIComponent(m[1]).trim() || null
  } catch {
    return m[1].trim() || null
  }
}

export function CommandPaletteDialog({
  open,
  presence,
}: {
  open: boolean
  presence: OverlayPresence
}) {
  const { close } = useCommandPalette()
  const navigate = useNavigate()
  const location = useLocation()
  const { allows } = usePermissions()
  const canManageRbac = allows(PERM_RBAC_MANAGE)
  const { ragNotebookEnabled, ffMarketingContent } = usePlatformFeatures()
  const marketingContentItem = useMemo(() => ffMarketingContent && allows(PERM_MARKETING_CONTENT_VIEW) ? {
    id: 'global:marketing-content', group: 'page' as const, title: 'Marketing Content',
    subtitle: 'Manage blog and help-center articles', path: '/admin/marketing-content',
    haystack: 'marketing content blog help center articles admin', exemptFromCap: true,
  } : null, [allows, ffMarketingContent])
  const motion = overlayClassNames({
    kind: 'menu',
    phase: presence.phase,
    enabled: presence.enabled,
    reduceMotion: presence.reducedMotion,
  })
  const durationStyle = {
    '--lx-overlay-duration': `${motion.durationMs}ms`,
    '--lx-overlay-origin': 'top center',
  } as CSSProperties
  const { scimEnabled } = usePlatformScimEnabled(canManageRbac)
  const globalSearchOptions = useMemo(
    () => ({
      scimEnabled: canManageRbac && scimEnabled,
      ragNotebookEnabled,
    }),
    [canManageRbac, scimEnabled, ragNotebookEnabled],
  )
  const navFeatures = useCourseNavFeatures()
  const inputRef = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const activeRowRef = useRef<HTMLButtonElement | null>(null)

  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const [courses, setCourses] = useState<SearchCourseItem[]>([])
  const [loadState, setLoadState] = useState<'loading' | 'error' | 'ready'>('loading')
  const [serverItems, setServerItems] = useState<SearchListItem[]>([])
  const [serverLoading, setServerLoading] = useState(false)

  const currentCourseCode = useMemo(
    () => currentCourseCodeFromPath(location.pathname),
    [location.pathname],
  )

  const coursesForSearch = useMemo(
    () => mergeCoursesWithNavFeatures(courses, currentCourseCode, navFeatures),
    [courses, currentCourseCode, navFeatures],
  )

  useEffect(() => {
    if (!presence.mounted) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [presence.mounted])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setCursor(0)
    setLoadState('loading')
    void fetchSearchIndex()
      .then((data) => {
        setCourses(Array.isArray(data.courses) ? data.courses : [])
        setLoadState('ready')
      })
      .catch(() => {
        setLoadState('error')
        setCourses([])
      })
  }, [open])

  useInertBackground(presence.mounted && presence.phase !== 'closing' && presence.phase !== 'closed')

  useEffect(() => {
    if (!presence.entered || !dialogRef.current) return
    const trap = createFocusTrap(dialogRef.current, {
      initialFocus: inputRef.current,
    })
    trap.activate()
    return () => trap.deactivate()
  }, [presence.entered])

  useEffect(() => {
    if (!presence.mounted) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [close, presence.mounted])

  const parsed = useMemo(() => parseSearchQuery(query), [query])
  const coursePicker = useMemo(() => parseCoursePickerState(query), [query])
  const isHubMode = parsed.raw === '' && !coursePicker.active
  const serverSearchActive = parsed.text.length >= 2
  const activeServerItems = serverSearchActive ? serverItems : EMPTY_SERVER_ITEMS
  const activeServerLoading = serverSearchActive && serverLoading

  const pickerCourses = useMemo(() => {
    if (!coursePicker.active) return []
    const f = coursePicker.filter
    return coursesForSearch.filter((c) => {
      if (!f) return true
      const code = c.courseCode.toLowerCase()
      const title = c.title.toLowerCase()
      return code.includes(f) || title.includes(f)
    })
  }, [coursePicker, coursesForSearch])

  useEffect(() => {
    if (!serverSearchActive) {
      return
    }
    let cancelled = false
    const timer = window.setTimeout(() => {
      if (cancelled) return
      setServerLoading(true)
      const types = parsed.types
      const typeParam = types
        ? [...types].filter((t) => t === 'course' || t === 'person' || t === 'content').join(',')
        : undefined
      void fetchSearchQuery({
        q: parsed.text,
        scope: parsed.scopeCourseCode,
        types: typeParam,
      })
        .then((data) => {
          if (cancelled) return
          setServerItems(queryResultsToSearchItems(data.groups))
        })
        .catch(() => {
          if (cancelled) return
          setServerItems([])
        })
        .finally(() => {
          if (!cancelled) setServerLoading(false)
        })
    }, SEARCH_DEBOUNCE_MS)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [serverSearchActive, parsed.text, parsed.scopeCourseCode, parsed.types])

  const pinnedCourseCode = isHubMode ? currentCourseCode : parsed.scopeCourseCode

  const filtered = useMemo(() => {
    if (isHubMode) {
      return capSearchResults(
        [...(marketingContentItem ? [marketingContentItem] : []), ...buildSearchHubItems(coursesForSearch, allows, currentCourseCode, globalSearchOptions)],
        {
          hubMode: true,
          pinnedCourseCode,
        },
      )
    }

    const localFiltered = filterSearchItems(
      [
        ...(marketingContentItem ? [marketingContentItem] : []),
        ...buildLocalSearchCandidates(coursesForSearch, allows, parsed, globalSearchOptions),
      ],
      query,
      { currentCourseCode },
    )
    const go = buildCommandPaletteGoToItems(query, coursesForSearch, allows)

    const seen = new Set<string>()
    const merged: SearchListItem[] = []
    for (const it of [...go, ...activeServerItems, ...localFiltered]) {
      if (seen.has(it.id)) continue
      seen.add(it.id)
      merged.push(it)
    }

    return capSearchResults(sortSearchItems(merged), { pinnedCourseCode })
  }, [
    isHubMode,
    coursesForSearch,
    allows,
    currentCourseCode,
    parsed,
    query,
    activeServerItems,
    pinnedCourseCode,
    globalSearchOptions,
    marketingContentItem,
  ])

  const listLength = coursePicker.active ? pickerCourses.length : filtered.length
  const safeIndex = listLength === 0 ? 0 : Math.min(cursor, Math.max(0, listLength - 1))

  const resultGroups = useMemo(() => {
    const sections: { group: SearchGroup; start: number; items: SearchListItem[] }[] = []
    filtered.forEach((item, idx) => {
      const last = sections[sections.length - 1]
      if (last && last.group === item.group) last.items.push(item)
      else sections.push({ group: item.group, start: idx, items: [item] })
    })
    return sections
  }, [filtered])

  // Only point at an option that is actually rendered — while results load
  // (or on error) no options exist, and a dangling idref fails aria-valid-attr-value.
  const activeDescendantId =
    loadState !== 'ready'
      ? undefined
      : coursePicker.active
        ? pickerCourses[safeIndex]
          ? pickerOptionId(pickerCourses[safeIndex]!.courseCode)
          : undefined
        : filtered[safeIndex]
          ? resultOptionId(filtered[safeIndex]!.id)
          : undefined

  useLayoutEffect(() => {
    activeRowRef.current?.scrollIntoView({ block: 'nearest' })
  }, [safeIndex, filtered, pickerCourses, coursePicker.active])

  const selectPickerCourse = (course: SearchCourseItem) => {
    setQuery(applyCoursePickerSelection(query, coursePicker.atIndex, course.courseCode))
    setCursor(0)
    window.setTimeout(() => inputRef.current?.focus(), 0)
  }

  const go = (item: SearchListItem) => {
    if (item.id === 'global:ask-ai') {
      const t = query.trim()
      navigate(t ? `/ai?q=${encodeURIComponent(t)}` : '/ai')
    } else {
      navigate(item.path)
    }
    if (item.group === 'recent') {
      const stored = listSearchRecents().find((r) => `recent:${r.id}` === item.id)
      if (stored) {
        recordSearchRecent({
          id: stored.id,
          group: stored.group,
          title: stored.title,
          subtitle: stored.subtitle,
          path: stored.path,
          haystack: '',
        })
      }
    } else {
      recordSearchRecent(item)
    }
    close()
  }

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (coursePicker.active) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        if (pickerCourses.length === 0) return
        setCursor((c) => {
          const at = Math.min(c, pickerCourses.length - 1)
          return (at + 1) % pickerCourses.length
        })
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        if (pickerCourses.length === 0) return
        setCursor((c) => {
          const at = Math.min(c, pickerCourses.length - 1)
          return (at - 1 + pickerCourses.length) % pickerCourses.length
        })
        return
      }
      if (e.key === 'Enter') {
        e.preventDefault()
        const course = pickerCourses[safeIndex]
        if (course) selectPickerCourse(course)
        return
      }
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (filtered.length === 0) return
      setCursor((c) => {
        const at = Math.min(c, filtered.length - 1)
        return (at + 1) % filtered.length
      })
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (filtered.length === 0) return
      setCursor((c) => {
        const at = Math.min(c, filtered.length - 1)
        return (at - 1 + filtered.length) % filtered.length
      })
      return
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      const item = filtered[safeIndex]
      if (item) go(item)
    }
  }

  const resultsAnnouncement =
    loadState === 'ready'
      ? coursePicker.active
        ? pickerCourses.length === 0
          ? 'No matching courses'
          : `${pickerCourses.length} ${pickerCourses.length === 1 ? 'course' : 'courses'}`
        : filtered.length === 0
          ? activeServerLoading
            ? 'Searching'
            : 'No results'
          : `${filtered.length} ${filtered.length === 1 ? 'result' : 'results'}`
      : ''

  if (!presence.mounted) return null

  // Exit keeps the portal mounted at opacity 0 — do not block shell nav / Links.
  const exiting = presence.phase === 'closing'

  const palette = (
    <div
      className={`fixed inset-0 z-[100] flex items-start justify-center px-3 pt-12 pb-[env(safe-area-inset-bottom)] sm:px-4 sm:pt-[min(12vh,8rem)] ${exiting ? 'pointer-events-none' : ''}`}
      role="dialog"
      aria-modal={!exiting}
      aria-label="Command Palette"
      ref={dialogRef}
      style={durationStyle}
      data-overlay-phase={presence.phase}
    >
      <button
        type="button"
        className={`absolute inset-0 cursor-default bg-slate-950/55 backdrop-blur-md/75 ${motion.scrim}`}
        aria-label="Close search"
        tabIndex={-1}
        disabled={exiting}
        onClick={() => {
          if (!exiting) close()
        }}
      />
      <div className={`relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200/80 bg-surface-raised shadow-2xl shadow-slate-900/20 dark:border-border-default dark:bg-surface-raised dark:shadow-black/50 ${motion.panel}`}>
        <div className="flex items-center gap-3 border-b border-border-default px-4 py-3 dark:border-border-default">
          <Search className="h-5 w-5 shrink-0 text-fg-subtle" aria-hidden />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setCursor(0)
            }}
            onKeyDown={onInputKeyDown}
            placeholder="Search courses, content, people… (@course to scope)"
            aria-label="Search"
            className="min-w-0 flex-1 border-0 bg-transparent text-base text-fg-default outline-none placeholder:text-fg-muted dark:text-fg-default dark:placeholder:text-fg-muted"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-controls={coursePicker.active ? 'command-palette-course-picker' : 'command-palette-results'}
            aria-activedescendant={activeDescendantId}
          />
          <kbd className="hidden shrink-0 rounded-md border border-border-default bg-surface-base px-2 py-1 font-mono text-[11px] text-fg-muted sm:inline dark:border-border-default dark:bg-surface-overlay dark:text-fg-muted">
            esc
          </kbd>
        </div>

        <LiveRegion>{resultsAnnouncement}</LiveRegion>

        <div className="max-h-[min(60vh,420px)] overflow-y-auto px-2 py-2">
          {/* Status copy lives outside the listbox: a listbox may only own options/groups (axe aria-required-children). */}
          {loadState === 'loading' && (
            <p className="px-3 py-8 text-center text-sm text-fg-muted">Loading…</p>
          )}
          {loadState === 'error' && (
            <p className="px-3 py-8 text-center text-sm text-danger-fg">
              Could not load search.
            </p>
          )}
          {loadState === 'ready' && coursePicker.active && (
            <div
              className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-fg-muted"
              aria-hidden="true"
            >
              Scope to course
            </div>
          )}
          {loadState === 'ready' && coursePicker.active && pickerCourses.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-fg-muted">No matching courses.</p>
          )}
          {loadState === 'ready' && !coursePicker.active && activeServerLoading && filtered.length === 0 && !isHubMode && (
            <p className="px-3 py-8 text-center text-sm text-fg-muted">Searching…</p>
          )}
          {loadState === 'ready' && !coursePicker.active && !activeServerLoading && filtered.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-fg-muted">No results.</p>
          )}
          <div
            id={coursePicker.active ? 'command-palette-course-picker' : 'command-palette-results'}
            role="listbox"
            aria-label={coursePicker.active ? 'Choose a course' : 'Search results'}
            aria-busy={loadState === 'loading' || activeServerLoading ? true : undefined}
          >
            {loadState === 'ready' && coursePicker.active &&
              pickerCourses.map((course, idx) => {
                const selected = idx === safeIndex
                return (
                  <button
                    key={course.courseCode}
                    id={pickerOptionId(course.courseCode)}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    ref={selected ? activeRowRef : undefined}
                    className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition-[background-color,color,border-color] ${selected ? 'bg-indigo-50 text-fg-default dark:bg-indigo-950/70 dark:text-fg-default' : 'text-fg-muted hover:bg-surface-base dark:text-fg-muted dark:hover:bg-neutral-800/80' }`}
                    onMouseEnter={() => setCursor(idx)}
                    onClick={() => selectPickerCourse(course)}
                  >
                    <BookOpen
                      className={`mt-0.5 h-4 w-4 shrink-0 ${selected ? 'text-accent-fg' : 'text-fg-subtle' }`}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium leading-snug">{course.title}</span>
                      <span className="block text-xs text-fg-muted">{course.courseCode}</span>
                    </span>
                  </button>
                )
              })}
            {loadState === 'ready' && !coursePicker.active &&
              resultGroups.map((section) => {
                const headerId = `command-palette-group-${section.group}-${section.start}`
                const Icon = GROUP_ICONS[section.group]
                return (
                  <div key={headerId} role="group" aria-labelledby={headerId}>
                    <div
                      id={headerId}
                      aria-hidden="true"
                      className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-fg-muted"
                    >
                      {SEARCH_GROUP_LABEL[section.group]}
                    </div>
                    {section.items.map((item, offset) => {
                      const idx = section.start + offset
                      const selected = idx === safeIndex
                      return (
                        <button
                          key={item.id}
                          id={resultOptionId(item.id)}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          ref={selected ? activeRowRef : undefined}
                          className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition-[background-color,color,border-color] ${selected ? 'bg-indigo-50 text-fg-default dark:bg-indigo-950/70 dark:text-fg-default' : 'text-fg-muted hover:bg-surface-base dark:text-fg-muted dark:hover:bg-neutral-800/80' }`}
                          onMouseEnter={() => setCursor(idx)}
                          onClick={() => go(item)}
                        >
                          <Icon
                            className={`mt-0.5 h-4 w-4 shrink-0 ${selected ? 'text-accent-fg' : 'text-fg-subtle' }`}
                            aria-hidden
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block font-medium leading-snug">{item.title}</span>
                            <span className="block text-xs text-fg-muted">{item.subtitle}</span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )
              })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle px-4 py-2 text-[11px] text-fg-muted dark:border-border-default dark:text-fg-muted">
          <span className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <ArrowUp className="h-3.5 w-3.5 opacity-90" aria-hidden />
              <ArrowDown className="h-3.5 w-3.5 opacity-90" aria-hidden />
              Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-border-default bg-surface-base px-1.5 py-0.5 font-mono dark:border-border-default dark:bg-surface-overlay dark:text-fg-muted">
                ↵
              </kbd>
              Open
            </span>
          </span>
        </div>
      </div>
    </div>
  )

  return createPortal(palette, document.body)
}
