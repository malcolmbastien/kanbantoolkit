import { useSyncExternalStore } from 'react'
import { resolveTheme, themePreferenceFrom, type Theme, type ThemePreference } from '@/domain/theme'

/**
 * The theme, outside React and outside the workspace.
 *
 * It is applied as a class on the document element before the first render, so the app never
 * paints light and then turns dark, and it is kept under its own key: the workspace is a file
 * people export and share, and the theme is one browser's choice about one screen.
 */
export const THEME_KEY = 'kanbantoolkit-theme'

const DARK_QUERY = '(prefers-color-scheme: dark)'

const listeners = new Set<() => void>()

function read(): ThemePreference {
  try {
    return themePreferenceFrom(window.localStorage.getItem(THEME_KEY))
  } catch {
    // Storage can be refused outright (a locked-down browser, a private window): follow the device.
    return 'system'
  }
}

let preference: ThemePreference = typeof window === 'undefined' ? 'system' : read()

function deviceIsDark(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches
}

/** The theme being drawn now. */
export function currentTheme(): Theme {
  return resolveTheme(preference, deviceIsDark())
}

/**
 * The ground of the theme being drawn, as `#rrggbb`, read from the page itself.
 *
 * It is the body's own background (`--color-ground` in `index.css` and `dark.css`) rather than a second
 * copy of the colour, so a change to the ground is one edit. The canvas turns whatever notation the
 * browser reports (`oklch()` included) into the bytes a `theme-color` meta accepts everywhere.
 * `null` while the stylesheet is not there yet or where there is no canvas.
 */
function groundColour(): string | null {
  const background = getComputedStyle(document.body).backgroundColor
  if (!background || background === 'transparent' || /,\s*0\)$/.test(background)) return null
  const context = document.createElement('canvas').getContext?.('2d')
  if (!context) return null
  context.canvas.width = context.canvas.height = 1
  context.fillStyle = background
  context.fillRect(0, 0, 1, 1)
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

/**
 * The browser's own chrome takes the page's `theme-color`. The document ships one per device scheme so
 * the colour is right before any script runs; from here on every one carries the ground of the theme
 * actually drawn, so a chosen Light on a dark device is light in both.
 */
function syncThemeColour(): void {
  const colour = groundColour()
  if (!colour) return
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.setAttribute('content', colour)
}

function apply(): void {
  if (typeof document === 'undefined') return
  const theme = currentTheme()
  const root = document.documentElement
  // A theme change is one repaint. Components carry `transition` for hover and selection, so
  // switching the palette while those are live makes cards, buttons and badges slide their colours
  // at different times from the page around them. Suppress transitions for the style flush that
  // commits the new palette, then let interactions transition as usual.
  root.classList.add('theme-switching')
  root.classList.toggle('dark', theme === 'dark')
  root.dataset.theme = theme
  void root.offsetWidth
  root.classList.remove('theme-switching')
  syncThemeColour()
}

function changed(): void {
  apply()
  for (const listener of listeners) listener()
}

/** Choose a preference. It is drawn at once and remembered in this browser. */
export function setThemePreference(next: ThemePreference): void {
  preference = next
  try {
    if (next === 'system') window.localStorage.removeItem(THEME_KEY)
    else window.localStorage.setItem(THEME_KEY, next)
  } catch {
    // Not remembered, still drawn: the choice holds for this visit.
  }
  changed()
}

/**
 * Draw the stored theme and keep it in step: with the device, when the preference follows it, and
 * with another tab that changes the choice. Called once, before the app renders.
 */
export function startTheme(): void {
  if (typeof window === 'undefined') return
  apply()
  // The stylesheet may land after this script; the colour is read again once everything has.
  window.addEventListener('load', syncThemeColour, { once: true })
  if (typeof window.matchMedia === 'function') {
    window.matchMedia(DARK_QUERY).addEventListener('change', changed)
  }
  window.addEventListener('storage', (event) => {
    if (event.key !== THEME_KEY) return
    preference = themePreferenceFrom(event.newValue)
    changed()
  })
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The chosen preference, for the control that changes it. */
export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribe, () => preference, () => 'system' as const)
}

/** The theme being drawn, for the few things that must know it in script (a chart's canvas). */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, currentTheme, () => 'light' as const)
}
