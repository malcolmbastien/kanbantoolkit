import { describe, expect, it } from 'vitest'
import { isIsoDay, targetWindowReversed } from './dates'

describe('calendar day guards', () => {
  it('accepts only real calendar days written as YYYY-MM-DD', () => {
    expect(isIsoDay('2026-10-31')).toBe(true)
    expect(isIsoDay('2024-02-29')).toBe(true)
    expect(isIsoDay('2026-02-29')).toBe(false)
    expect(isIsoDay('2026-04-31')).toBe(false)
    expect(isIsoDay('2026-13-01')).toBe(false)
    expect(isIsoDay('2026-00-10')).toBe(false)
    expect(isIsoDay('2026-1-01')).toBe(false)
    expect(isIsoDay('1899-12-31')).toBe(false)
    expect(isIsoDay('2101-01-01')).toBe(false)
    expect(isIsoDay('9999-12-31')).toBe(false)
    expect(isIsoDay('20266-01-01')).toBe(false)
    expect(isIsoDay('tomorrow')).toBe(false)
    expect(isIsoDay(undefined)).toBe(false)
  })

  it('marks only a complete target window whose start falls after its end', () => {
    expect(targetWindowReversed('2026-11-10', '2026-11-02')).toBe(true)
    expect(targetWindowReversed('2026-11-02', '2026-11-10')).toBe(false)
    // One day is a valid plan, and a missing side is open-ended.
    expect(targetWindowReversed('2026-11-10', '2026-11-10')).toBe(false)
    expect(targetWindowReversed('2026-11-10', undefined)).toBe(false)
    expect(targetWindowReversed(undefined, '2026-11-02')).toBe(false)
    // A value that is not a day is not compared as one.
    expect(targetWindowReversed('soon', '2026-11-02')).toBe(false)
  })
})
