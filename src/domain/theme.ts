/**
 * Light or dark.
 *
 * A reading choice like the board's level of detail, and one step further from the work: it is
 * not about a board or a workspace at all, but about the screen and the room it is in. So it is
 * this browser's, kept beside the workspace rather than in it — a workspace file that is exported
 * and opened elsewhere must not carry somebody's evening preference with it.
 *
 * The preference has three answers, not two. **system** follows the device and is the default: a
 * person who set their machine to dark has already said what they want, and an app that asks
 * again is one more setting to keep in step.
 */
export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const

export type ThemePreference = (typeof THEME_PREFERENCES)[number]

/** What is actually drawn. */
export type Theme = 'light' | 'dark'

/** The word on the control. */
export const THEME_LABEL: Record<ThemePreference, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
}

/** Whether a stored value is a preference this build knows. */
export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && (THEME_PREFERENCES as readonly string[]).includes(value)
}

/** A stored value as a preference: anything unknown or missing follows the device. */
export function themePreferenceFrom(value: unknown): ThemePreference {
  return isThemePreference(value) ? value : 'system'
}

/** The theme a preference draws, given what the device asks for. */
export function resolveTheme(preference: ThemePreference, deviceIsDark: boolean): Theme {
  if (preference === 'system') return deviceIsDark ? 'dark' : 'light'
  return preference
}

/** The next preference in order, wrapping — what one press of the control does. */
export function nextThemePreference(current: ThemePreference): ThemePreference {
  const index = THEME_PREFERENCES.indexOf(current)
  return THEME_PREFERENCES[(index + 1) % THEME_PREFERENCES.length]
}
