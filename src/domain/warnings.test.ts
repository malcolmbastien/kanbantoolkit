import { describe, expect, it } from 'vitest'
import { createFixture } from './fixture'
import { attentionSignals } from './attention'
import { buildBoardModel } from './boardModel'
import { belowWarningRows, ownWarningRows, parentWarningRows, warningKeys } from './warnings'
import type { Graph } from './derive'
import { statusOf } from './derive'
import { effectiveStage } from './lanes'
import { ageDays } from './filters'

const graphOf = (state: { items: Graph['items']; edges: Graph['edges']; links: Graph['links']; placements: Graph['placements']; lanes: Graph['lanes'] }): Graph => ({
  items: state.items,
  edges: state.edges,
  links: state.links,
  placements: state.placements,
  lanes: state.lanes,
})

describe('warnings with provenance', () => {
  it('keeps a card’s own rows identical to attentionSignals', () => {
    const state = createFixture()
    const graph = graphOf(state)
    const item = graph.items.find((entry) => entry.blocked) ?? graph.items[0]
    const placement = graph.placements.find((entry) => entry.itemId === item.id)
    const stage = (placement ? effectiveStage(graph.lanes, placement.laneId) : undefined) ?? 'backlog'
    const age = ageDays(placement, Date.now())
    const expected = attentionSignals(item, stage, age, Date.now(), graph)
    const rows = ownWarningRows(item, stage, age, Date.now(), graph)
    expect(rows.map((row) => row.key)).toEqual(expected.map((signal) => signal.key))
    for (const row of rows) {
      expect(row.provenance).toBe('own')
      const signal = expected.find((entry) => entry.key === row.key)!
      expect(row).toMatchObject({ label: signal.label, why: signal.why, tone: signal.tone })
    }
  })

  it('names a parent finding that includes the card, with the ancestor attached', () => {
    const state = createFixture()
    const graph = graphOf(state)
    const model = buildBoardModel(graph)
    const initiatives = new Set(
      graph.items.filter((item) => item.typeId === 't-initiative' || item.typeId === 'initiative').map((item) => item.id),
    )
    // Find a card a health rule actually names, rather than assuming one particular fixture shape.
    for (const item of graph.items) {
      if (initiatives.has(item.id)) continue
      const rows = parentWarningRows(item, graph, 'initiative', Date.now(), new Set(), model)
      const below = belowWarningRows(item.id, graph, Date.now(), model)
      for (const row of rows) {
        expect(row.provenance).toBe('parent')
        expect(row.parent).toBeTruthy()
        expect(row.itemIds).toContain(item.id)
      }
      expect(below.every((row) => row.provenance === 'below')).toBe(true)
    }
  })

  it('does not repeat a rule the card already carries', () => {
    const state = createFixture()
    const graph = graphOf(state)
    const model = buildBoardModel(graph)
    const blocked = graph.items.filter((item) => item.blocked)
    for (const item of blocked) {
      const rows = parentWarningRows(item, graph, 'initiative', Date.now(), new Set(['blocked']), model)
      expect(rows.some((row) => row.key.endsWith('-blocked'))).toBe(false)
    }
    expect(warningKeys([])).toEqual(new Set())
    expect(statusOf(graph.items[0].id, graph)).toBeTruthy()
  })
})
