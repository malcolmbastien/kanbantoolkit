import { describe, expect, it } from 'vitest'
import { initiativeTypeId } from './board'
import { createFixture } from './fixture'
import { createSeed } from './seed'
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

  it('states a parent’s uncommitted finding from the card’s perspective, not from above', () => {
    // The demo seed, not the trimmed fixture: the Nova board this finding was reported on.
    const seed = createSeed()
    const graph: Graph = { items: seed.items, edges: seed.edges, links: seed.links, placements: seed.placements, lanes: seed.lanes }
    const model = buildBoardModel(graph)
    const item = graph.items.find((entry) => entry.id === 'st-cost-attribution')!
    const rows = parentWarningRows(item, graph, initiativeTypeId(seed.issueTypes), Date.now(), new Set(), model)
    const row = rows.find((entry) => entry.key.endsWith('-uncommitted'))!
    expect(row).toBeTruthy()
    // The initiative's own reading counts cards below it; on this card the same finding is
    // about this card: still in Backlog while its initiative has committed past it.
    expect(row.label).toBe('Still in Backlog')
    expect(row.why).toBe("This card's initiative is committed, so this card should be too.")
    expect(row.parent.title).toBe('Lakehouse cutover')
  })

  it('does not repeat the parent’s rolled-up overdue and due-before-target findings on the card', () => {
    const state = createFixture()
    const graph = graphOf(state)
    const card = graph.items.find((entry) => entry.id === 'st-signup-form')!
    card.dueDate = '2020-01-01'
    card.targetEndDate = '2020-12-31'
    const model = buildBoardModel(graph)
    const parent = graph.items.find((entry) => entry.id === 'init-signup')!
    const flags = belowWarningRows(parent.id, graph, Date.now(), model).map((row) => row.key)
    expect(flags).toContain('overdue')
    expect(flags).toContain('dueBeforeTarget')
    const rows = parentWarningRows(
      card,
      graph,
      parent.typeId,
      Date.now(),
      new Set(['overdue', 'dueBeforeTarget']),
      model,
    )
    expect(rows.some((row) => row.key.endsWith('-overdue'))).toBe(false)
    expect(rows.some((row) => row.key.endsWith('-dueBeforeTarget'))).toBe(false)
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
