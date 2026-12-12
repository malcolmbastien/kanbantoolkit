import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { parseItem } from '../../server/workspace/validate.ts'
import { canSetParent } from '../../src/domain/board.ts'
import { canDepend, canPlaceInSection, rollupOf, type Graph } from '../../src/domain/derive.ts'
import { effectiveStage } from '../../src/domain/lanes.ts'
import { relatedOf } from '../../src/domain/related.ts'
import type { Item } from '../../src/domain/types.ts'
import { convertCards } from './cards.ts'
import { convertLinks } from './links.ts'
import { readExport } from './read.ts'
import { newReport } from './report.ts'
import { convertStructure } from './structure.ts'
import type { KzCard, KzExport, KzLink } from './types.ts'

const FIXTURE = fileURLToPath(new URL('./fixture/', import.meta.url))

/** The fixture, converted up to and including the links; `change` may alter the export first. */
function convert(change?: (exp: KzExport) => void) {
  const exp = readExport(FIXTURE)
  change?.(exp)
  const report = newReport()
  const structure = convertStructure(exp, [20], report)
  const cards = convertCards(exp, structure, report)
  const input = structuredClone(cards)
  const result = convertLinks(exp, structure, cards, report)
  const graph: Graph = { items: result.items, edges: result.edges, links: result.links, placements: result.placements, lanes: structure.lanes }
  return { exp, structure, report, cards, input, ...result, graph }
}

/** Writes a link on one card only (the other side is not written, as for an archived card). */
function addLink(exp: KzExport, id: number, link: KzLink) {
  exp.cards = exp.cards.map((c) => (c.id === id ? { ...c, linkedCards: [...c.linkedCards, link] } : c))
}

/** Writes a link on both cards, each with the inverse type. */
function addBoth(exp: KzExport, id: number, link: KzLink) {
  const inverse = { child: 'parent', parent: 'child', relative: 'relative', predecessor: 'successor', successor: 'predecessor' } as const
  addLink(exp, id, link)
  addLink(exp, link.cardId, { cardId: id, type: inverse[link.type] })
}

function replace(exp: KzExport, id: number, changes: Partial<KzCard>) {
  exp.cards = exp.cards.map((c) => (c.id === id ? { ...c, ...changes } : c))
}

const item = (items: Item[], id: number): Item => {
  const found = items.find((i) => i.id === `kz-card-${id}`)
  if (!found) throw new Error(`no item for card ${id}`)
  return found
}
const warnings = (report: ReturnType<typeof newReport>, code: string) => report.warnings.filter((w) => w.code === code)

describe('convertLinks', () => {
  it('makes one decomposition edge per parent and child', () => {
    const { edges, report } = convert()
    // 109 names its children 110 and 103, 110 names 109 as parent and 104 as child: each is seen from both cards.
    expect(edges).toEqual([
      { id: 'kz-edge-decomposition-103', kind: 'decomposition', from: 'kz-card-109', to: 'kz-card-103' },
      { id: 'kz-edge-decomposition-104', kind: 'decomposition', from: 'kz-card-110', to: 'kz-card-104' },
      { id: 'kz-edge-decomposition-110', kind: 'decomposition', from: 'kz-card-109', to: 'kz-card-110' },
    ])
    expect(report.counts.kanten).toBe(3)
  })

  it('makes an edge from a relation that only one card shows', () => {
    const { edges } = convert((exp) => addLink(exp, 109, { cardId: 112, type: 'child' }))
    expect(edges.map((e) => e.id)).toContain('kz-edge-decomposition-112')
    expect(edges.filter((e) => e.to === 'kz-card-112')).toHaveLength(1)
  })

  it('turns a parent that is not an initiative into related cards', () => {
    const { edges, items, report } = convert()
    // 101 is a card of a cards workflow and the parent of 102.
    expect(edges.some((e) => e.to === 'kz-card-102')).toBe(false)
    expect(item(items, 101).relatedIds).toContain('kz-card-102')
    expect(item(items, 102).relatedIds).toEqual(['kz-card-101'])
    expect(warnings(report, 'eltern_zu_verwandt')).toEqual([{ code: 'eltern_zu_verwandt', ref: '101-102', detail: 'not_initiative' }])
  })

  it('keeps one parent when a card names two', () => {
    const { edges, items, report } = convert((exp) => addBoth(exp, 110, { cardId: 103, type: 'child' }))
    // 103 already has the parent 109: the smaller id wins, 110 becomes a related card.
    expect(edges.filter((e) => e.to === 'kz-card-103')).toEqual([
      { id: 'kz-edge-decomposition-103', kind: 'decomposition', from: 'kz-card-109', to: 'kz-card-103' },
    ])
    expect(item(items, 103).relatedIds).toEqual(['kz-card-101', 'kz-card-110'])
    expect(item(items, 110).relatedIds).toEqual(['kz-card-103'])
    expect(warnings(report, 'eltern_zu_verwandt')).toContainEqual({ code: 'eltern_zu_verwandt', ref: '110-103', detail: 'mehrere_eltern' })
  })

  it('does not close a loop in the hierarchy', () => {
    const { edges, items, report } = convert((exp) => addBoth(exp, 110, { cardId: 109, type: 'child' }))
    // 109 and 110 each name the other as parent. Children go by id, so 109 gets 110 as parent first;
    // 109 as the parent of 110 would then be a cycle and is kept as a related card.
    expect(edges.filter((e) => e.id === 'kz-edge-decomposition-109' || e.id === 'kz-edge-decomposition-110').map((e) => e.id)).toEqual([
      'kz-edge-decomposition-109',
    ])
    expect(item(items, 109).relatedIds).toEqual(['kz-card-110'])
    expect(warnings(report, 'eltern_zu_verwandt')).toContainEqual({ code: 'eltern_zu_verwandt', ref: '109-110', detail: 'cycle' })
  })

  it('makes a dependency from predecessor to successor, once', () => {
    const { links, report, items } = convert()
    // 104 names 105 as predecessor, 105 names 104 as successor.
    expect(links).toEqual([{ id: 'kz-link-105-104', from: 'kz-card-105', to: 'kz-card-104' }])
    expect(report.counts.abhaengigkeiten).toBe(1)
    expect(item(items, 104).relatedIds).toBeUndefined()
  })

  it('makes a dependency that only one card shows', () => {
    const { links } = convert((exp) => addLink(exp, 106, { cardId: 108, type: 'predecessor' }))
    expect(links.map((l) => l.id)).toEqual(['kz-link-105-104', 'kz-link-108-106'])
  })

  it('turns a dependency the Toolkit refuses into related cards', () => {
    // 110 is the parent of 104: a dependency along the hierarchy is refused.
    const { links, items, report, graph } = convert((exp) => addBoth(exp, 104, { cardId: 110, type: 'predecessor' }))
    expect(links.map((l) => l.id)).toEqual(['kz-link-105-104'])
    expect(item(items, 104).relatedIds).toEqual(['kz-card-110'])
    expect(item(items, 110).relatedIds).toEqual(['kz-card-104'])
    expect(warnings(report, 'abhaengigkeit_zu_verwandt')).toEqual([{ code: 'abhaengigkeit_zu_verwandt', ref: '110-104' }])
    expect(canDepend('kz-card-104', 'kz-card-110', graph)).toBe(false)
  })

  it('turns a dependency that would close a loop into related cards', () => {
    const { links, report } = convert((exp) => addBoth(exp, 105, { cardId: 104, type: 'predecessor' }))
    // 105 before 104 exists; 104 before 105 would wait on itself. The smaller pair (104, 105) is decided first.
    expect(links.map((l) => l.id)).toEqual(['kz-link-104-105'])
    expect(warnings(report, 'abhaengigkeit_zu_verwandt')).toEqual([{ code: 'abhaengigkeit_zu_verwandt', ref: '105-104' }])
  })

  it('writes relatives on both cards', () => {
    const { items } = convert()
    expect(item(items, 101).relatedIds).toEqual(['kz-card-102', 'kz-card-103'])
    expect(item(items, 103).relatedIds).toEqual(['kz-card-101'])
    // 112 names the archived 201, which carries no links: one side shows it, both cards get it.
    expect(item(items, 112).relatedIds).toEqual(['kz-card-201'])
    expect(item(items, 201).relatedIds).toEqual(['kz-card-112'])
    expect(relatedOf('kz-card-201', items)).toEqual(['kz-card-112'])
  })

  it('writes a relation seen from both sides once', () => {
    const { items } = convert((exp) => addBoth(exp, 106, { cardId: 108, type: 'relative' }))
    expect(item(items, 106).relatedIds).toEqual(['kz-card-108'])
    expect(item(items, 108).relatedIds).toEqual(['kz-card-106'])
  })

  it('gives an archived card its edge and its dependency, seen from the live side only', () => {
    const { edges, links, items, report, cards, graph } = convert((exp) => {
      addLink(exp, 112, { cardId: 201, type: 'successor' })
      addLink(exp, 109, { cardId: 201, type: 'child' })
      replace(exp, 201, { columnId: 2004 }) // filed from Done, so it counts as completed work
    })
    // 201 is archived and carries no links; the live cards name it. Archived alone refuses nothing.
    expect(edges).toContainEqual({ id: 'kz-edge-decomposition-201', kind: 'decomposition', from: 'kz-card-109', to: 'kz-card-201' })
    expect(links).toContainEqual({ id: 'kz-link-112-201', from: 'kz-card-112', to: 'kz-card-201' })
    expect(report.warnings.filter((w) => w.code === 'eltern_zu_verwandt' || w.code === 'abhaengigkeit_zu_verwandt' ).map((w) => w.ref)).toEqual(['101-102'])
    // The archived card is still archived in the items, and the items given were not touched.
    expect(item(items, 201).archived).toBe(true)
    expect(cards.items.find((i) => i.id === 'kz-card-201')!.archived).toBe(true)
    // It still counts in the parent's rollup: one of the three leaves of 109 is done.
    const roll = rollupOf('kz-card-109', graph)
    expect(roll.total).toBe(3)
    expect(roll.done).toBe(1)
  })

  it('warns about a target outside the converted boards', () => {
    const { report, items, links } = convert()
    // 105 links to the card 9999, which is not in the export.
    expect(report.warnings.filter((w) => w.code === 'ziel_ausserhalb')).toEqual([{ code: 'ziel_ausserhalb', ref: '105', detail: '9999' }])
    expect(JSON.stringify(items)).not.toContain('9999')
    expect(JSON.stringify(links)).not.toContain('9999')
  })

  it('warns once about a target outside, however it is named', () => {
    const { report } = convert((exp) => {
      addLink(exp, 105, { cardId: 9999, type: 'relative' }) // the fixture has it already
      addLink(exp, 106, { cardId: 9999, type: 'relative' })
    })
    expect(report.warnings.filter((w) => w.code === 'ziel_ausserhalb').map((w) => w.ref)).toEqual(['105', '106'])
  })

  it('moves an initiative to a section its children allow', () => {
    const { graph, placements, cards, structure, report } = convert()
    const moved = (id: number) => placements.find((p) => p.itemId === `kz-card-${id}`)!
    const was = (id: number) => cards.placements.find((p) => p.itemId === `kz-card-${id}`)!
    // 109 sat in In progress; its leaves are 104 (Backlog) and 103 (committed, not started): Not started.
    expect(effectiveStage(structure.lanes, was(109).laneId)).toBe('inProgress')
    expect(effectiveStage(structure.lanes, moved(109).laneId)).toBe('notStarted')
    // 110 sat in Not started; its only leaf, 104, is in Backlog.
    expect(effectiveStage(structure.lanes, moved(110).laneId)).toBe('backlog')
    // The cell is the first of its column, rank and time stay.
    expect(moved(109).laneId).toBe('kz-stage-4-41-notStarted')
    expect(moved(110).laneId).toBe('kz-stage-4-41-backlog')
    expect(moved(109).rank).toBe(was(109).rank)
    expect(moved(109).laneEnteredAt).toBe(was(109).laneEnteredAt)
    expect(report.counts.initiative_umgesetzt).toBe(2)
    expect(warnings(report, 'initiative_umgesetzt').map((w) => w.ref)).toEqual(['109', '110'])
    // Every initiative may sit where it sits now.
    const initiatives = graph.items.filter((i) => i.typeId === 'kz-type-initiative')
    expect(initiatives.length).toBeGreaterThan(0)
    for (const i of initiatives) {
      const placement = placements.find((p) => p.itemId === i.id)!
      expect(canPlaceInSection(i.id, placement.laneId, graph)).toBe(true)
    }
  })

  it('leaves an initiative alone that has no work below', () => {
    const { placements, cards, report } = convert((exp) => {
      replace(exp, 110, { linkedCards: [] })
      replace(exp, 104, { linkedCards: [] })
    })
    // Nobody names 110 as a parent now, so it has no children and keeps its cell.
    const was = cards.placements.find((p) => p.itemId === 'kz-card-110')!
    expect(placements.find((p) => p.itemId === 'kz-card-110')).toEqual(was)
    expect(report.counts.initiative_umgesetzt).toBe(1)
  })

  it('keeps the hierarchy of an archived initiative and its cell', () => {
    const { placements, cards, edges, report, graph } = convert((exp) => {
      replace(exp, 110, { state: 'archived', archivedAt: '2026-02-01T09:00:00Z' })
    })
    // 110 is archived and still the child of 109 and the parent of 104.
    expect(edges.map((e) => e.id)).toEqual(['kz-edge-decomposition-103', 'kz-edge-decomposition-104', 'kz-edge-decomposition-110'])
    expect(warnings(report, 'eltern_zu_verwandt').map((w) => w.detail)).not.toContain('archived')
    // An archived initiative keeps the cell Task 8 gave it.
    expect(placements.find((p) => p.itemId === 'kz-card-110')).toEqual(cards.placements.find((p) => p.itemId === 'kz-card-110'))
    // A live initiative above it is placed by what is below: 110 counts as completed work.
    const live = graph.items.filter((i) => i.typeId === 'kz-type-initiative' && !i.archived)
    expect(live.map((i) => i.id)).toEqual(['kz-card-109'])
    expect(canPlaceInSection('kz-card-109', placements.find((p) => p.itemId === 'kz-card-109')!.laneId, graph)).toBe(true)
  })

  it('places a live initiative whose children are all discarded in Backlog', () => {
    const { placements, structure, graph, edges } = convert((exp) => {
      replace(exp, 110, { state: 'discarded', discardedAt: '2026-02-01T09:00:00Z' })
      replace(exp, 103, { state: 'discarded', discardedAt: '2026-02-02T09:00:00Z' })
    })
    expect(edges.filter((e) => e.from === 'kz-card-109').map((e) => e.to)).toEqual(['kz-card-103', 'kz-card-110'])
    // Discarded work is not counted: nothing is below, so the bucket is Backlog.
    expect(rollupOf('kz-card-109', graph).total).toBe(0)
    const cell = placements.find((p) => p.itemId === 'kz-card-109')!.laneId
    expect(effectiveStage(structure.lanes, cell)).toBe('backlog')
    expect(canPlaceInSection('kz-card-109', cell, graph)).toBe(true)
  })

  it('agrees with canSetParent and canDepend for everything it wrote', () => {
    const { graph, edges, links, structure } = convert()
    for (const edge of edges) {
      const without = { ...graph, edges: edges.filter((e) => e !== edge) }
      expect(canSetParent(edge.to, edge.from, without, structure.issueTypes)).toBe(true)
    }
    for (const link of links) {
      const without = { ...graph, links: links.filter((l) => l !== link) }
      expect(canDepend(link.to, link.from, without)).toBe(true)
    }
    expect(new Set(edges.map((e) => e.id)).size).toBe(edges.length)
    expect(new Set(links.map((l) => l.id)).size).toBe(links.length)
  })

  it('keeps every item valid for the server and leaves the input alone', () => {
    const { items, placements, cards, input } = convert()
    expect(cards).toEqual(input)
    expect(items.map((i) => i.id)).toEqual(cards.items.map((i) => i.id))
    expect(placements.map((p) => p.id)).toEqual(cards.placements.map((p) => p.id))
    for (const i of items) expect(parseItem(i)).toEqual(i)
    // Items without a relation are the very objects Task 8 made.
    expect(items.find((i) => i.id === 'kz-card-107')).toBe(cards.items.find((i) => i.id === 'kz-card-107'))
  })

  it('leaves out a relation that does not fit the 200 related cards the server keeps', () => {
    const { items, report } = convert((exp) => {
      const extra: KzCard[] = Array.from({ length: 201 }, (_, n) => ({ ...exp.cards.find((c) => c.id === 112)!, id: 1000 + n, linkedCards: [] }))
      exp.cards = [...exp.cards, ...extra]
      for (const card of extra) addBoth(exp, 106, { cardId: card.id, type: 'relative' })
    })
    expect(item(items, 106).relatedIds).toHaveLength(200)
    // Each card named by 106 is related to it, the one that did not fit is on neither side.
    const left = warnings(report, 'verwandt_ausgelassen')
    expect(left.length).toBe(report.counts.verwandt_ausgelassen)
    expect(left.length).toBeGreaterThan(0)
    for (const w of left) {
      const other = Number(w.ref.split('-')[1])
      expect(items.find((i) => i.id === `kz-card-${other}`)?.relatedIds ?? []).not.toContain('kz-card-106')
    }
  })

  it('is deterministic', () => {
    const first = convert()
    const second = convert()
    expect(second.edges).toEqual(first.edges)
    expect(second.links).toEqual(first.links)
    expect(second.items).toEqual(first.items)
    expect(second.placements).toEqual(first.placements)
    expect(second.report).toEqual(first.report)
  })

  it('names only ids and numbers in the report', () => {
    const { report } = convert()
    for (const w of report.warnings) expect(`${w.ref} ${w.detail ?? ''}`).toMatch(/^[\w-]+( [\w-]+)?\s*$/)
    expect(JSON.stringify(report)).not.toMatch(/Plan the open day|Book the hall|Stage talks/)
  })
})
