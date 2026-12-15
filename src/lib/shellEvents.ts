/**
 * Ways to open a surface without a key or a trigger of its own.
 *
 * The command palette is a lazy chunk mounted once by `App` and opened by ⌘K; the account menu is
 * opened by its own button in the wide bar. A phone has neither a ⌘K nor room for that button, so
 * the narrow bar's More asks by event, the way `openShortcuts` asks for the shortcut sheet: the
 * caller needs no prop path to the surface and does not download it by importing it.
 */
export const PALETTE_EVENT = 'kanbantoolkit:palette'
export const ACCOUNT_EVENT = 'kanbantoolkit:account'

export function openCommandPalette(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(PALETTE_EVENT))
}

export function openAccountMenu(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(ACCOUNT_EVENT))
}
