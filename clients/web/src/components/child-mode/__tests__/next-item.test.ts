import { describe, expect, it } from 'vitest'
import type { CourseStructureItem } from '../../../lib/courses-api'
import { firstUnfinishedItem, orderStructure, pickNextItem } from '../next-item'

function item(partial: Partial<CourseStructureItem> & Pick<CourseStructureItem, 'id' | 'kind'>): CourseStructureItem {
  return {
    sortOrder: 0,
    title: partial.id,
    parentId: null,
    published: true,
    visibleFrom: null,
    dueAt: null,
    assignmentGroupId: null,
    createdAt: '',
    updatedAt: '',
    ...partial,
  }
}

const structure = [
  item({ id: 'm2', kind: 'module', sortOrder: 2 }),
  item({ id: 'm1', kind: 'module', sortOrder: 1 }),
  item({ id: 'p2', kind: 'content_page', parentId: 'm1', sortOrder: 2 }),
  item({ id: 'h1', kind: 'heading', parentId: 'm1', sortOrder: 0 }),
  item({ id: 'p1', kind: 'content_page', parentId: 'm1', sortOrder: 1 }),
  item({ id: 'q1', kind: 'quiz', parentId: 'm2', sortOrder: 1 }),
]

describe('child next item', () => {
  it('orders modules then their items', () => {
    expect(orderStructure(structure).map((i) => i.id)).toEqual(['m1', 'h1', 'p1', 'p2', 'm2', 'q1'])
  })

  it('returns the first openable item when there is no progress data', () => {
    const next = firstUnfinishedItem('C1', 'Math', structure, null)
    expect(next?.itemId).toBe('p1')
    expect(next?.href).toBe('/courses/C1/modules/content/p1')
  })

  it('skips finished items and locked modules', () => {
    const next = firstUnfinishedItem('C1', 'Math', structure, {
      enrollmentId: 'e',
      modules: [
        {
          moduleId: 'm1',
          title: 'M1',
          sortOrder: 1,
          locked: false,
          complete: false,
          items: [
            { itemId: 'p1', locked: false, complete: true },
            { itemId: 'p2', locked: false, complete: true },
          ],
        },
      ],
    })
    expect(next?.itemId).toBe('q1')
    expect(next?.href).toBe('/courses/C1/modules/quiz/q1')
  })

  it('returns null when everything is done', () => {
    const done = firstUnfinishedItem('C1', 'Math', [item({ id: 'x', kind: 'content_page', published: false })], null)
    expect(done).toBeNull()
  })

  it('prefers the earliest due item across courses', () => {
    const a = { courseCode: 'A', courseTitle: 'A', itemId: 'a', title: 'a', kind: 'quiz' as const, dueAt: null, href: '/a' }
    const b = { ...a, courseCode: 'B', itemId: 'b', dueAt: '2026-12-10T00:00:00Z', href: '/b' }
    const c = { ...a, courseCode: 'C', itemId: 'c', dueAt: '2026-12-08T00:00:00Z', href: '/c' }
    expect(pickNextItem([a, b, c])?.itemId).toBe('c')
    expect(pickNextItem([null, a])?.itemId).toBe('a')
    expect(pickNextItem([null])).toBeNull()
  })
})
