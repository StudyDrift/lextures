/** Pure helpers for the Course tools list (course-features-section.tsx). */

type GateResult = { disabled?: boolean; disabledReason?: string }

/** Short, neutral copy for tools that need site setup this site does not have yet. */
export const NOT_AVAILABLE_ON_SITE = 'Not available on this site yet'

/**
 * Locks a tool's toggle while the site cannot run it. A tool that is already on can still be turned
 * off. `available` is undefined until platform features load, which counts as available.
 */
export function serverGate(
  available: boolean | undefined,
  enabled: boolean,
): GateResult {
  if (available !== false || enabled) return {}
  return { disabled: true, disabledReason: NOT_AVAILABLE_ON_SITE }
}

/** Splits tools into the always-visible core list and the "More tools" list. */
export function splitFeatureRows<T extends { group?: 'core' | 'more' }>(rows: readonly T[]) {
  return {
    core: rows.filter((r) => r.group === 'core'),
    more: rows.filter((r) => r.group !== 'core'),
  }
}
