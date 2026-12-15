import { describe, expect, it } from 'vitest'
import { THEME_PREFERENCES, isThemePreference, nextThemePreference, resolveTheme, themePreferenceFrom } from './theme'

describe('the theme preference', () => {
  it('has three answers, and follows the device first', () => {
    expect(THEME_PREFERENCES).toEqual(['system', 'light', 'dark'])
  })

  it('follows the device only when asked to', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })

  it('reads a missing or unknown stored value as following the device', () => {
    expect(themePreferenceFrom(null)).toBe('system')
    expect(themePreferenceFrom(undefined)).toBe('system')
    expect(themePreferenceFrom('sepia')).toBe('system')
    expect(themePreferenceFrom(1)).toBe('system')
    expect(themePreferenceFrom('dark')).toBe('dark')
    expect(isThemePreference('light')).toBe(true)
    expect(isThemePreference('Light')).toBe(false)
  })

  it('steps through the answers and wraps', () => {
    expect(nextThemePreference('system')).toBe('light')
    expect(nextThemePreference('light')).toBe('dark')
    expect(nextThemePreference('dark')).toBe('system')
  })
})
