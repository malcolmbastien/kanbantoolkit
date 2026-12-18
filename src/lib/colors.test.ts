import { describe, expect, it } from 'vitest'
import { nextUnusedColor, VOCABULARY_PALETTE, VOCABULARY_SWATCHES } from './colors'

describe('a new vocabulary colour', () => {
  it('offers a named, distinct set of presets', () => {
    expect(VOCABULARY_SWATCHES).toHaveLength(18)
    expect(new Set(VOCABULARY_SWATCHES.map((swatch) => swatch.name.toLowerCase())).size).toBe(18)
    expect(new Set(VOCABULARY_SWATCHES.map((swatch) => swatch.value.toLowerCase())).size).toBe(18)
    for (const swatch of VOCABULARY_SWATCHES) expect(swatch.value).toMatch(/^#[0-9a-f]{6}$/)
    expect(VOCABULARY_SWATCHES.slice(-6).map((swatch) => swatch.name)).toEqual([
      'Red',
      'Yellow',
      'Green',
      'Blue',
      'Purple',
      'Fuchsia',
    ])
  })

  it('starts with the first free colour', () => {
    expect(nextUnusedColor([])).toBe(VOCABULARY_PALETTE[0])
    expect(nextUnusedColor([VOCABULARY_PALETTE[0]])).toBe(VOCABULARY_PALETTE[1])
  })

  it('does not care how a colour is spelled', () => {
    expect(nextUnusedColor([VOCABULARY_PALETTE[0].toUpperCase()])).toBe(VOCABULARY_PALETTE[1])
  })

  it('walks past the named palette rather than repeating a colour', () => {
    const used = [...VOCABULARY_PALETTE]
    const fresh = nextUnusedColor(used)
    expect(used.map((colour) => colour.toLowerCase())).not.toContain(fresh)
    expect(fresh).toMatch(/^#[0-9a-f]{6}$/)
  })
})
