import { afterEach, describe, expect, it, vi } from 'vitest'
import { COARSE_QUERY, HANDHELD_QUERY, PHONE_QUERY, matches } from './viewport'

describe('the conditions', () => {
  it('are the exact values the layout and the stylesheet share', () => {
    expect(PHONE_QUERY).toBe('(max-width: 639.98px)')
    expect(HANDHELD_QUERY).toBe('(max-width: 639.98px), (max-height: 479.98px)')
    expect(COARSE_QUERY).toBe('(pointer: coarse)')
  })
})

describe('matches', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('is false where there is no window at all', () => {
    expect(matches(PHONE_QUERY)).toBe(false)
  })

  it('is false where the window has no matchMedia', () => {
    vi.stubGlobal('window', {})
    expect(matches(PHONE_QUERY)).toBe(false)
  })

  it('asks the browser when it can', () => {
    vi.stubGlobal('window', { matchMedia: (query: string) => ({ matches: query === PHONE_QUERY }) })
    expect(matches(PHONE_QUERY)).toBe(true)
    expect(matches(COARSE_QUERY)).toBe(false)
  })
})
