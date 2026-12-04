import { parseValidationErrorResponse } from './form/parse-validation-error'
import type { FieldViolation } from './form/types'

/** Parses JSON error bodies returned by the StudyDrift API. */
export function readApiErrorMessage(raw: unknown): string {
  // UX.6 §9 envelope — prefer human summary, never render as HTML.
  const envelope = parseValidationErrorResponse(raw)
  if (envelope?.message) return envelope.message

  if (raw && typeof raw === 'object' && 'type' in raw) {
    const t = (raw as { type?: unknown }).type
    if (t === 'password_policy_violation') {
      const d = (raw as { detail?: unknown }).detail
      if (typeof d === 'string' && d.trim()) return d
    }
  }
  if (raw && typeof raw === 'object' && 'error' in raw) {
    const err = (raw as { error?: unknown }).error
    // Legacy nested shape: { error: { message } }
    if (err && typeof err === 'object' && err !== null && 'message' in err) {
      const m = (err as { message?: unknown }).message
      if (typeof m === 'string' && m.trim()) return m
    }
    // UX.6 top-level error code string without full envelope
    if (typeof err === 'string' && err.trim()) return err
  }
  if (raw && typeof raw === 'object' && 'message' in raw) {
    const m = (raw as { message?: unknown }).message
    if (typeof m === 'string') return m
  }
  return 'Request failed'
}

/** Human message from an API error body. Non-JSON text is returned as-is. */
export function messageFromApiErrorBody(raw: string, fallback: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return fallback
  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch {
    return trimmed
  }
  if (parsed === null || typeof parsed !== 'object') return fallback
  const msg = readApiErrorMessage(parsed)
  return msg === 'Request failed' ? fallback : msg
}

/**
 * UX.6 FR-9 — extract field-addressable 422 violations when present.
 * Returns empty array for legacy banner-only errors.
 */
export function readApiFieldErrors(raw: unknown): FieldViolation[] {
  const envelope = parseValidationErrorResponse(raw)
  return envelope?.fields ?? []
}

export type { FieldViolation }

/** API error that keeps the HTTP status so pages can tell access denial from other failures. */
export class ApiStatusError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiStatusError'
    this.status = status
  }
}

/**
 * Throws an {@link ApiStatusError} built from a failed response, using the human message from the
 * JSON error body (never the raw body text).
 */
export async function throwApiStatusError(res: Response, fallback: string): Promise<never> {
  let body = ''
  try {
    body = await res.text()
  } catch {
    // ignore — fall back to the generic message
  }
  throw new ApiStatusError(res.status, messageFromApiErrorBody(body, fallback))
}

/**
 * True when a course-scoped request was refused because the viewer cannot access the course or
 * page (403, or the 404 "Course not found." the API returns to avoid leaking course existence).
 */
export function isAccessDeniedError(e: unknown): boolean {
  return e instanceof ApiStatusError && (e.status === 403 || e.status === 404)
}

/** True only for 403 — use where the API also returns 404 for ordinary "not set up yet" states. */
export function isForbiddenError(e: unknown): boolean {
  return e instanceof ApiStatusError && e.status === 403
}
