import { createContext } from 'react'

export type PermissionsContextValue = {
  permissionStrings: string[]
  loading: boolean
  error: string | null
  allows: (required: string) => boolean
  /**
   * Course code the current `permissionStrings` were resolved for (`null` = no course context).
   * Briefly differs from the route's course after navigating between courses, before the refetch
   * lands — course-scoped guards should treat that window as loading.
   */
  loadedCourseCode?: string | null
  refresh: () => Promise<void>
}

export const PermissionsContext = createContext<PermissionsContextValue | null>(null)
