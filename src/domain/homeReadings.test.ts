import { describe, expect, it } from 'vitest'
import { createSeed } from './seed'
import { homeBoardReadings } from './homeReadings'

describe('homeBoardReadings', () => {
  it('always returns the fixed factual cells for work and portfolio boards', () => {
    const s = createSeed()
    const readings = homeBoardReadings({
      boards: s.boards,
      graph: { items: s.items, edges: s.edges, links: s.links, placements: s.placements, lanes: s.lanes },
      issueTypes: s.issueTypes,
      flows: s.flows,
      objectives: s.objectives,
      periods: s.periods,
      keyResults: s.keyResults,
      now: Date.UTC(2026, 9, 15, 9, 0, 0),
    })
    const atlas = readings.get('b-atlas')!
    expect(atlas.kind).toBe('work')
    expect(atlas.cells.map((cell) => cell.key)).toEqual(['open', 'blocked', 'waiting', 'discovery'])
    expect(atlas.cells.map((cell) => cell.value)).toEqual([9, 2, 1, 3])
    const strategy = readings.get('b-strategy')!
    expect(strategy.kind).toBe('portfolio')
    expect(strategy.cells.map((cell) => cell.key)).toEqual(['objectives', 'onTrack', 'watch', 'atRisk', 'unserved'])
    expect(strategy.cells.map((cell) => cell.value)).toEqual([3, 0, 0, 2, 1])
  })
})
