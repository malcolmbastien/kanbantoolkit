import { describe, expect, it } from 'vitest'
import {
  BOARD_DETAIL_LEVELS,
  BOARD_DETAIL_LABEL,
  detailFor,
  isBoardDetail,
  LEAF_MIN_WIDTH,
  nextDetail,
} from './boardDetail'

describe('the board level of detail', () => {
  it('names the four levels from least to most detailed', () => {
    expect(BOARD_DETAIL_LEVELS).toEqual(['mini', 'compact', 'summary', 'full'])
    expect(BOARD_DETAIL_LABEL).toEqual({ mini: 'Mini', compact: 'Compact', summary: 'Summary', full: 'Full' })
  })

  it('defaults a board with no choice to Full', () => {
    expect(detailFor(undefined, 'b-atlas')).toBe('full')
    expect(detailFor({}, 'b-atlas')).toBe('full')
    expect(detailFor({ 'b-atlas': 'mini' }, 'b-atlas')).toBe('mini')
    expect(detailFor({ 'b-atlas': 'summary' }, 'b-nova')).toBe('full')
  })

  it('refuses a value this build does not draw', () => {
    expect(isBoardDetail('mini')).toBe(true)
    expect(isBoardDetail('compact')).toBe(true)
    expect(isBoardDetail('summary')).toBe(true)
    expect(isBoardDetail('full')).toBe(true)
    expect(isBoardDetail('tiny')).toBe(false)
    expect(isBoardDetail(2)).toBe(false)
    // A stored value from a future build falls back rather than half-rendering.
    expect(detailFor({ 'b-atlas': 'tiny' as never }, 'b-atlas')).toBe('full')
  })

  it('keeps one leaf floor across card detail levels and a smaller Mini tile floor', () => {
    expect(LEAF_MIN_WIDTH.mini).toBe(112)
    expect(LEAF_MIN_WIDTH.compact).toBe(280)
    expect(LEAF_MIN_WIDTH.summary).toBe(280)
    expect(LEAF_MIN_WIDTH.full).toBe(280)
    // Card detail changes what is drawn, not the board's column geometry.
    expect(LEAF_MIN_WIDTH.compact).toBe(LEAF_MIN_WIDTH.summary)
    expect(LEAF_MIN_WIDTH.summary).toBe(LEAF_MIN_WIDTH.full)
    expect(LEAF_MIN_WIDTH.mini).toBeLessThan(LEAF_MIN_WIDTH.full)
  })

  it('wraps the dial in both directions', () => {
    expect(nextDetail('mini', 1)).toBe('compact')
    expect(nextDetail('compact', 1)).toBe('summary')
    expect(nextDetail('summary', 1)).toBe('full')
    expect(nextDetail('full', 1)).toBe('mini')
    expect(nextDetail('full', -1)).toBe('summary')
    expect(nextDetail('summary', -1)).toBe('compact')
    expect(nextDetail('compact', -1)).toBe('mini')
    expect(nextDetail('mini', -1)).toBe('full')
  })
})
