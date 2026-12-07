/**
 * Shared styles for logged-out auth flows (login, signup, MFA, etc.).
 * Semantic tokens only (UX.1) — the accent follows the app / org brand, not a separate auth palette (M7).
 */

export const authCardClass =
  'rounded-xl border border-border-default bg-surface-raised p-7 shadow-sm'

/** Page heading on auth screens. */
export const authTitleClass = 'lex-auth-display text-[1.7rem] leading-snug text-fg-default'

/** Supporting copy under the auth heading. */
export const authSubtitleClass = 'mt-2 text-sm leading-relaxed text-fg-muted'

/** Raw `<input>` styling for auth fields that are not yet on `components/ui` Input. */
export const authFieldClass =
  'w-full rounded-lg border border-border-default bg-surface-raised px-3 py-2.5 text-fg-default shadow-sm outline-none transition-[background-color,color,border-color] placeholder:text-fg-subtle focus:border-accent-border focus:ring-2 focus:ring-border-focus'

/** Extra classes for a full-width primary `Button` on auth pages. */
export const authPrimaryButtonClass = 'w-full py-2.5'

export const authMutedLinkClass =
  'font-medium text-accent-fg underline-offset-4 hover:underline'

/** Outline-style action rendered as a link (e.g. SAML sign-in). */
export const authOutlineButtonClass =
  'flex w-full items-center justify-center rounded-xl border border-border-default bg-surface-raised px-4 py-2.5 text-sm font-semibold text-fg-default shadow-sm transition-[background-color,color,border-color] hover:border-accent-border hover:bg-surface-sunken'

/** Form-level error text (not tied to a single field). */
export const authErrorTextClass = 'text-sm text-danger-fg'
