/**
 * The one way to ask the built-in manual to open.
 *
 * The manual is a lazy chunk mounted once by `Overlays`, the app's host for floating surfaces.
 * Triggers in the top bar, phone More menu and command palette ask by event, so none of them
 * downloads the manual or its screenshots until somebody opens it.
 */
export const MANUAL_EVENT = 'kanbantoolkit:manual'

export function openManual(page?: string): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent<string | undefined>(MANUAL_EVENT, { detail: page }))
}
