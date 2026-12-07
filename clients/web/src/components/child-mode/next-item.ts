import type { CourseStructureItem } from '../../lib/courses-api'
import type { ModulesProgressSnapshot } from '../../lib/conditional-release-api'
import { hrefForLastVisited, type LastVisitedModuleKind } from '../../lib/last-visited-module-item'

/** Kinds a child can open and work on from the home screen. */
const DOABLE_KINDS = new Set<CourseStructureItem['kind']>([
  'content_page',
  'assignment',
  'quiz',
  'external_link',
  'lti_link',
  'h5p',
  'scorm',
  'vibe_activity',
])

export type ChildNextItem = {
  courseCode: string
  courseTitle: string
  itemId: string
  title: string
  kind: CourseStructureItem['kind']
  dueAt: string | null
  href: string
}

/** Structure rows in the order a learner sees them: each module, then its items. */
export function orderStructure(items: readonly CourseStructureItem[]): CourseStructureItem[] {
  const bySort = (a: CourseStructureItem, b: CourseStructureItem) => a.sortOrder - b.sortOrder
  const modules = items.filter((i) => i.kind === 'module').sort(bySort)
  const moduleIds = new Set(modules.map((m) => m.id))
  const out: CourseStructureItem[] = []
  for (const top of items.filter((i) => !i.parentId || !moduleIds.has(i.parentId)).sort(bySort)) {
    out.push(top)
    if (top.kind === 'module') {
      out.push(...items.filter((i) => i.parentId === top.id).sort(bySort))
    }
  }
  return out
}

/**
 * First item in the course the learner has not finished and can open. Uses module
 * progress when the course tracks it; without progress data it returns the first item.
 */
export function firstUnfinishedItem(
  courseCode: string,
  courseTitle: string,
  items: readonly CourseStructureItem[],
  progress: ModulesProgressSnapshot | null,
): ChildNextItem | null {
  const itemState = new Map<string, { complete: boolean; locked: boolean }>()
  const lockedModules = new Set<string>()
  for (const m of progress?.modules ?? []) {
    if (m.locked) lockedModules.add(m.moduleId)
    for (const it of m.items ?? []) itemState.set(it.itemId, { complete: it.complete, locked: it.locked })
  }
  for (const item of orderStructure(items)) {
    if (!DOABLE_KINDS.has(item.kind) || item.published === false || item.archived) continue
    if (item.parentId && lockedModules.has(item.parentId)) continue
    const state = itemState.get(item.id)
    if (state?.complete || state?.locked) continue
    return {
      courseCode,
      courseTitle,
      itemId: item.id,
      title: item.title,
      kind: item.kind,
      dueAt: item.dueAt,
      href: hrefForLastVisited(courseCode, item.kind as LastVisitedModuleKind, item.id),
    }
  }
  return null
}

/** Across courses: the earliest due item wins; otherwise the first course with something to do. */
export function pickNextItem(candidates: readonly (ChildNextItem | null)[]): ChildNextItem | null {
  const list = candidates.filter((c): c is ChildNextItem => c != null)
  const due = list
    .filter((c) => c.dueAt && !Number.isNaN(Date.parse(c.dueAt)))
    .sort((a, b) => Date.parse(a.dueAt as string) - Date.parse(b.dueAt as string))
  return due[0] ?? list[0] ?? null
}
