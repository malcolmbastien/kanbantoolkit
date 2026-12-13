import { initiativeTypeId, parentRefusal } from '../../src/domain/board.ts'
import { canDepend, canPlaceInSection, type Graph } from '../../src/domain/derive.ts'
import { STAGES, leavesUnder } from '../../src/domain/lanes.ts'
import type { Edge, Item, ItemLink, Placement } from '../../src/domain/types.ts'
import type { CardsResult } from './cards.ts'
import { count, warn, type Report } from './report.ts'
import type { Structure } from './structure.ts'
import type { KzExport } from './types.ts'

/**
 * The links between Kanbanize cards as the Toolkit's hierarchy, dependencies and related cards.
 *
 * `parent`/`child` become a decomposition edge, `predecessor`/`successor` an `ItemLink`, `relative`
 * a pair of `relatedIds`. The Toolkit's own rules decide what may be written (`canSetParent`,
 * `canDepend`): what they would refuse is kept as related cards instead, and a warning says so, so
 * nothing is lost and nothing is written that the app would not accept. Every relation is made once,
 * however many cards show it. Archived and discarded cards carry no links themselves but may be a
 * target, so a relation is read from either side. Relations are handled in a fixed order (card id,
 * then linked card id, hierarchy before dependencies before related cards), so a run always gives
 * the same result, also where an earlier decision decides a later one.
 *
 * Last, an initiative's cell must be one its work below allows (`canPlaceInSection`): where it is
 * not, the placement moves to the first cell of the first typed column that accepts it.
 *
 * Only ids and numbers go into the report, never a title or a text.
 */

/** The ceilings of `server/workspace/validate.ts`: more would be cut by the server. */
const MAX_RELATED = 200
const MAX_ROWS = 20_000

export interface LinksResult {
  edges: Edge[]
  links: ItemLink[]
  /** The items of the input, in the same order, with `relatedIds` added where cards are related. */
  items: Item[]
  /** The placements of the input, in the same order, with the cells of some initiatives corrected. */
  placements: Placement[]
}

/** A relation between two cards, `a` and `b` being Kanbanize card ids. `a` is the parent, the predecessor, or the smaller id of two relatives. */
interface Relation {
  a: number
  b: number
}

interface Relations {
  /** Parent (`a`) and child (`b`). */
  hierarchy: Relation[]
  /** Predecessor (`a`) and successor (`b`). */
  dependencies: Relation[]
  related: Relation[]
}

const cardNumber = (itemId: string): number => Number(itemId.slice('kz-card-'.length))
const itemIdOf = (card: number): string => `kz-card-${card}`
const pairRef = (a: number, b: number): string => `${a}-${b}`
const byPair = (x: Relation, y: Relation): number => x.a - y.a || x.b - y.b

/** The item as if it were not filed away; the same object when it is live already. */
function live(item: Item): Item {
  if (!item.archived) return item
  const { archived: _archived, ...rest } = item
  return rest
}

// ---- collecting ----------------------------------------------------------------------------------

/**
 * Every relation once, from whichever side shows it. A relation with a card outside the converted
 * boards is reported once and dropped; one between two cards outside is not this converter's business.
 */
function collect(exp: KzExport, converted: Set<number>, report: Report): Relations {
  const seen = new Set<string>()
  const relations: Relations = { hierarchy: [], dependencies: [], related: [] }

  const add = (list: Relation[], kind: string, a: number, b: number) => {
    const key = kind === 'relative' ? `${kind}:${Math.min(a, b)}:${Math.max(a, b)}` : `${kind}:${a}:${b}`
    if (seen.has(key)) return
    seen.add(key)
    if (a === b) {
      count(report, 'verknuepfung_auf_sich')
      return
    }
    const inside = [a, b].filter((id) => converted.has(id))
    if (inside.length < 2) {
      if (inside.length === 1) warn(report, 'ziel_ausserhalb', String(inside[0]), String(a === inside[0] ? b : a))
      return
    }
    list.push(kind === 'relative' ? { a: Math.min(a, b), b: Math.max(a, b) } : { a, b })
  }

  for (const card of exp.cards) {
    for (const link of card.linkedCards) {
      // `type` is the role of the linked card, so a `child` link says this card is the parent.
      if (link.type === 'child') add(relations.hierarchy, 'hierarchy', card.id, link.cardId)
      else if (link.type === 'parent') add(relations.hierarchy, 'hierarchy', link.cardId, card.id)
      else if (link.type === 'successor') add(relations.dependencies, 'dependency', card.id, link.cardId)
      else if (link.type === 'predecessor') add(relations.dependencies, 'dependency', link.cardId, card.id)
      else if (link.type === 'relative') add(relations.related, 'relative', card.id, link.cardId)
    }
  }
  return relations
}

// ---- hierarchy -----------------------------------------------------------------------------------

/**
 * Decomposition edges, one per child. By child, then by parent, so a card that names two parents
 * keeps the smaller id. Whatever `canSetParent` refuses (a parent that is no initiative, a loop
 * card, a loop) is handed back to be related instead.
 */
function buildHierarchy(relations: Relation[], graph: Graph, structure: Structure, report: Report): Relation[] {
  const refused: Relation[] = []
  const parentOf = new Set<number>()
  for (const relation of [...relations].sort((x, y) => x.b - y.b || x.a - y.a)) {
    const child = itemIdOf(relation.b)
    const parent = itemIdOf(relation.a)
    let reason: string | undefined
    if (parentOf.has(relation.b)) reason = 'mehrere_eltern'
    else reason = parentRefusal(child, parent, graph, structure.issueTypes)
    if (reason === undefined && graph.edges.length >= MAX_ROWS) reason = 'grenze'
    if (reason !== undefined) {
      refused.push(relation)
      warn(report, 'eltern_zu_verwandt', pairRef(relation.a, relation.b), reason)
      continue
    }
    parentOf.add(relation.b)
    graph.edges.push({ id: `kz-edge-decomposition-${relation.b}`, kind: 'decomposition', from: parent, to: child })
    count(report, 'kanten')
  }
  return refused
}

// ---- dependencies --------------------------------------------------------------------------------

/**
 * Dependencies from predecessor to successor, in order of predecessor, then successor. What
 * `canDepend` refuses (along the hierarchy, a loop, a link that exists) is handed back to be related.
 */
function buildDependencies(relations: Relation[], graph: Graph, report: Report): Relation[] {
  const refused: Relation[] = []
  for (const relation of [...relations].sort(byPair)) {
    const from = itemIdOf(relation.a)
    const to = itemIdOf(relation.b)
    if (graph.links.length >= MAX_ROWS || !canDepend(to, from, graph)) {
      refused.push(relation)
      warn(report, 'abhaengigkeit_zu_verwandt', pairRef(relation.a, relation.b))
      continue
    }
    graph.links.push({ id: `kz-link-${relation.a}-${relation.b}`, from, to })
    count(report, 'abhaengigkeiten')
  }
  return refused
}

// ---- related cards -------------------------------------------------------------------------------

/**
 * `relatedIds` on both cards of every relation. The server keeps 200 per card: a relation that would
 * not fit on both is left out and counted (`verwandt_ausgelassen`), so none stays on one card only.
 */
function relate(items: Item[], relations: Relation[], report: Report): Item[] {
  const related = new Map<string, Set<string>>(items.map((item) => [item.id, new Set(item.relatedIds ?? [])]))
  for (const relation of relations) {
    const a = related.get(itemIdOf(relation.a))!
    const b = related.get(itemIdOf(relation.b))!
    const [idA, idB] = [itemIdOf(relation.a), itemIdOf(relation.b)]
    if (a.has(idB) && b.has(idA)) continue
    if ((!a.has(idB) && a.size >= MAX_RELATED) || (!b.has(idA) && b.size >= MAX_RELATED)) {
      count(report, 'verwandt_ausgelassen')
      warn(report, 'verwandt_ausgelassen', pairRef(relation.a, relation.b))
      continue
    }
    a.add(idB)
    b.add(idA)
    count(report, 'verwandt')
  }
  const order = (x: string, y: string) => cardNumber(x) - cardNumber(y)
  return items.map((item) => {
    const ids = [...related.get(item.id)!].sort(order)
    return ids.length === (item.relatedIds ?? []).length ? item : { ...item, relatedIds: ids }
  })
}

// ---- initiatives ---------------------------------------------------------------------------------

/**
 * The first cell of each typed column of a board's initiatives flow, in the order of the columns
 * (Backlog, Not started, In progress, Done).
 */
function sectionCells(boardId: string, structure: Structure): string[] {
  const flow = structure.flows.find((f) => f.boardId === boardId && f.kind === 'initiatives')
  if (!flow) return []
  const root = structure.lanes.find((l) => l.flowId === flow.id && l.parentId === null)
  if (!root) return []
  const cells: string[] = []
  for (const stage of STAGES) {
    const column = structure.lanes.find((l) => l.parentId === root.id && l.stage === stage)
    const first = column ? leavesUnder(structure.lanes, column.id)[0] : undefined
    if (first) cells.push(first.id)
  }
  return cells
}

/**
 * Moves each initiative whose cell `canPlaceInSection` refuses to the first section that accepts it.
 * `rank` and `laneEnteredAt` stay. An initiative with no work below accepts every cell, and an
 * archived or discarded one stays where Task 8 put it: it is off the board, nobody moves it, and
 * `canPlaceInSection` is a rule for a move (nothing in the Toolkit reads it as a state of an archived
 * item; `rollupOf` reads its leaves whatever the cell).
 */
function placeInitiatives(graph: Graph, structure: Structure, report: Report): Placement[] {
  const initiativeType = initiativeTypeId(structure.issueTypes)
  const initiatives = new Set(graph.items.filter((i) => initiativeType !== undefined && i.typeId === initiativeType).map((i) => i.id))
  const archived = new Set(graph.items.filter((i) => i.archived).map((i) => i.id))
  return graph.placements.map((placement) => {
    if (!initiatives.has(placement.itemId) || archived.has(placement.itemId) || canPlaceInSection(placement.itemId, placement.laneId, graph)) return placement
    const target = sectionCells(placement.boardId, structure).find((cell) => canPlaceInSection(placement.itemId, cell, graph))
    const ref = String(cardNumber(placement.itemId))
    if (target === undefined) {
      warn(report, 'initiative_ohne_platz', ref)
      return placement
    }
    count(report, 'initiative_umgesetzt')
    warn(report, 'initiative_umgesetzt', ref)
    return { ...placement, laneId: target }
  })
}

// ---- the whole step ------------------------------------------------------------------------------

export function convertLinks(exp: KzExport, structure: Structure, cards: CardsResult, report: Report): LinksResult {
  const converted = new Set(cards.items.map((item) => cardNumber(item.id)))
  const relations = collect(exp, converted, report)

  // The graph the Toolkit's rules read. Edges and links are added to it as they are decided.
  const graph: Graph = { items: cards.items, edges: [], links: [], placements: cards.placements, lanes: structure.lanes }
  // An archived card is no new work in the running app, but a migrated link is one that already
  // exists, as the Toolkit keeps when a card is filed away. So the rules judge it as if it were live.
  // The copies share the edge and link lists with `graph`; the items given are not touched.
  const judged: Graph = { ...graph, items: cards.items.map(live) }
  const notParents = buildHierarchy(relations.hierarchy, judged, structure, report)
  const notDependencies = buildDependencies(relations.dependencies, judged, report)

  const items = relate(cards.items, [...relations.related, ...notParents, ...notDependencies].sort(byPair), report)
  const placements = placeInitiatives({ ...graph, items }, structure, report)
  return { edges: graph.edges, links: graph.links, items, placements }
}
