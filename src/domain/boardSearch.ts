import { isInitiativeItem } from './board'
import { isComplete, rollupOf } from './derive'
import { ageDays, createdAgeDays, initiativeScope, matchesFilters, updatedAgeDays, type CardFilters } from './filters'
import { effectiveStage, lanePath, STAGE_LABELS } from './lanes'
import { matchOf, noteMatch, SEARCH_FIELD_ORDER, type SearchHit } from './search'
import type { Edge, Item, ItemLink, ItemLogEntry, IssueType, Lane, Placement, Stage } from './types'

/**
 * Search a board's own live work, and page through the result.
 *
 * This is the reading surface, not the quick finder: same matching vocabulary as the top-bar
 * search (`matchOf` and `noteMatch`), narrowed by the board's existing `CardFilters`, and ordered
 * by the field the hit was found in and then the board's own arrangement. It is pure, so the
 * table, its tests and its URL cannot disagree about what a query found.
 */

/** A note the server answered with, scoped to this board. */
export interface BoardSearchNote {
  itemId: string
  entry: ItemLogEntry
}

/** How many rows one page of a board search holds. */
export const BOARD_SEARCH_PAGE_SIZE = 50

/** The day thresholds the Search Time in lane, Created and Last updated filters offer and count. */
export const BOARD_SEARCH_DAY_BUCKETS = [7, 14, 30] as const

export interface BoardSearchInput {
  boardId: string
  query: string
  items: Item[]
  placements: Placement[]
  lanes: Lane[]
  edges: Edge[]
  links: ItemLink[]
  issueTypes: IssueType[]
  filters: CardFilters
  /** Notes the server returned for this board. Local logs are always searched first. */
  notes?: readonly BoardSearchNote[]
  /** A search-only stage narrowing: the leaf's stage, or an initiative's derived section. */
  stage?: Stage | 'all'
  now?: number
}

export interface BoardSearchHit {
  item: Item
  /** Where the query matched; absent when the view lists live work without a query. */
  match?: SearchHit['match']
  /** The item's own placement on this board, when it has one. */
  placement?: Placement
  /** The leaf's stage, or an initiative's derived section. */
  stage?: Stage
  /** The Status column: a card's leaf lane path, or an initiative's section. */
  status: string
  /** Whether the item is finished — the same answer a due chip uses. */
  resolved: boolean
  /** The item's position in the board's own arrangement, the tie-break before anything arbitrary. */
  boardIndex: number
}

export interface BoardSearchPage {
  rows: BoardSearchHit[]
  /** 1-based page actually shown, after a page number beyond the end is clamped. */
  page: number
  pages: number
  total: number
}

/**
 * Matching-item counts for each Search filter choice. Each field is counted under the current
 * query, stage and every other filter, with only its own criterion left out so its choices show
 * what picking them would find rather than collapsing to the current selection.
 */
export interface BoardSearchFacetCounts {
  type: { all: number; byId: Record<string, number> }
  priority: { all: number; byId: Record<string, number> }
  tag: { all: number; byId: Record<string, number> }
  initiative: { all: number; byId: Record<string, number> }
  person: { all: number; byId: Record<string, number>; unassigned: number }
  age: { all: number; byDays: Record<number, number> }
  created: { all: number; byDays: Record<number, number> }
  updated: { all: number; byDays: Record<number, number> }
}

/** The stage an item reads as: a card's leaf, or an initiative's derived section. */
function stageOfItem(
  item: Item,
  placement: Placement | undefined,
  graph: { items: Item[]; edges: Edge[]; links: ItemLink[]; placements: Placement[]; lanes: Lane[] },
  issueTypes: IssueType[],
): Stage | undefined {
  if (isInitiativeItem(item, issueTypes)) return rollupOf(item.id, graph).bucket
  return placement ? effectiveStage(graph.lanes, placement.laneId) : undefined
}

/** What the Status column says for one item. */
function statusOf(item: Item, placement: Placement | undefined, stage: Stage | undefined, issueTypes: IssueType[], lanes: Lane[]): string {
  if (isInitiativeItem(item, issueTypes)) return stage ? STAGE_LABELS[stage] : 'No section'
  if (placement) {
    const path = lanePath(lanes, placement.laneId).filter(Boolean)
    if (path.length) return path.join(' / ')
  }
  return stage ? STAGE_LABELS[stage] : 'No stage'
}

/**
 * Every live item on the board that matches the query and the filters.
 *
 * The board's own placements are the scope: an item on another board is not a result here, even
 * if its words match. A note is merged only for an item already in that scope, so a note server
 * that answered too widely cannot leak another board's work into this table.
 */
export function searchBoard(input: BoardSearchInput): BoardSearchHit[] {
  const { boardId, query, items, placements, lanes, edges, links, issueTypes, filters } = input
  const q = query.trim()
  const needle = q.toLowerCase()

  const now = input.now ?? Date.now()
  const graph = { items, edges, links, placements, lanes }
  const subtaskTypeId = issueTypes.find((type) => type.name === 'Sub-task')?.id

  // The board's placements in rank order are the board's own reading order. The item is looked up
  // through the placement, not through the workspace's whole item list, so another board's card
  // cannot appear just because it was found first. Sub-task is a reserved system type, not live
  // work of its own, so Search leaves it out.
  const ordered = placements
    .filter((placement) => placement.boardId === boardId)
    .map((placement, index) => ({ placement, index }))
    .sort(
      (a, b) =>
        (a.placement.rank ?? Number.MAX_SAFE_INTEGER) - (b.placement.rank ?? Number.MAX_SAFE_INTEGER) ||
        a.index - b.index,
    )
    .map(({ placement }) => ({ placement, item: items.find((item) => item.id === placement.itemId) }))
    .filter(
      (row): row is { placement: Placement; item: Item } =>
        Boolean(row.item) && !row.item!.archived && row.item!.typeId !== subtaskTypeId,
    )

  const byId = new Map(ordered.map((row, boardIndex) => [row.item.id, { ...row, boardIndex }]))
  const titleById = new Map(items.map((item) => [item.id, item.title]))
  const refs = { card: (id: string) => titleById.get(id) }
  const scope = initiativeScope(filters, graph)
  // The query is the text reading; the board's text filter is the same idea and would narrow the
  // notes away, so it is not applied twice.
  const filtersWithoutText: CardFilters = { ...filters, text: undefined }

  const hits: BoardSearchHit[] = []
  const matched = new Set<string>()
  for (const { item, placement, boardIndex } of byId.values()) {
    const match = needle ? matchOf(item, q, refs) : undefined
    if (needle && !match) continue
    const itemStage = stageOfItem(item, placement, graph, issueTypes)
    if (input.stage && input.stage !== 'all' && itemStage !== input.stage) continue
    const resolved = isComplete(item.id, graph)
    if (
      !matchesFilters(
        item,
        filtersWithoutText,
        resolved,
        now,
        ageDays(placement, now),
        scope,
        itemStage,
      )
    ) {
      continue
    }
    hits.push({
      item,
      ...(match ? { match } : {}),
      placement,
      stage: itemStage,
      status: statusOf(item, placement, itemStage, issueTypes, lanes),
      resolved,
      boardIndex,
    })
    matched.add(item.id)
  }

  // A note read from the server is a result only when the card's own fields did not already match
  // it — the field order says a title is a better answer than a comment. The newest note wins.
  for (const note of needle ? (input.notes ?? []) : []) {
    if (matched.has(note.itemId)) continue
    const row = byId.get(note.itemId)
    if (!row) continue
    const match = noteMatch(note.entry, q)
    if (!match) continue
    const { item, placement, boardIndex } = row
    const itemStage = stageOfItem(item, placement, graph, issueTypes)
    if (input.stage && input.stage !== 'all' && itemStage !== input.stage) continue
    const resolved = isComplete(item.id, graph)
    if (!matchesFilters(item, filtersWithoutText, resolved, now, ageDays(placement, now), scope, itemStage)) continue
    hits.push({
      item,
      match,
      placement,
      stage: itemStage,
      status: statusOf(item, placement, itemStage, issueTypes, lanes),
      resolved,
      boardIndex,
    })
    matched.add(item.id)
  }

  // Relevance is the reading: the field the match was found in, with the board's own order
  // breaking every tie.
  const order = (hit: BoardSearchHit) => (hit.match ? SEARCH_FIELD_ORDER[hit.match.field] : -1)
  return hits.sort((a, b) => order(a) - order(b) || a.boardIndex - b.boardIndex)
}

/** Count how many matching items each Search filter choice holds, ignoring that field's own filter. */
export function searchFacetCounts(input: BoardSearchInput): BoardSearchFacetCounts {
  const now = input.now ?? Date.now()
  const matches = (patch: Partial<CardFilters>) =>
    searchBoard({ ...input, now, filters: { ...input.filters, ...patch } })

  const typeHits = matches({ typeIds: [] })
  const priorityHits = matches({ priorities: [] })
  const tagHits = matches({ tagIds: [] })
  const initiativeHits = matches({ initiativeId: undefined })
  const personHits = matches({ assigneeIds: [], unassigned: false })
  const ageHits = matches({ minAgeDays: undefined })
  const createdHits = matches({ minCreatedDays: undefined })
  const updatedHits = matches({ minUpdatedDays: undefined })

  const tally = (hits: readonly BoardSearchHit[], add: (item: BoardSearchHit['item']) => void) => {
    for (const hit of hits) add(hit.item)
  }
  const bump = (map: Record<string, number>, key: string) => {
    map[key] = (map[key] ?? 0) + 1
  }

  const byType: Record<string, number> = {}
  tally(typeHits, (item) => bump(byType, item.typeId))

  const byPriority: Record<string, number> = {}
  tally(priorityHits, (item) => {
    if (item.priority) bump(byPriority, item.priority)
  })

  const byTag: Record<string, number> = {}
  tally(tagHits, (item) => {
    for (const id of new Set(item.tagIds ?? [])) bump(byTag, id)
  })

  const initiativeIds = new Set(
    input.items.filter((item) => isInitiativeItem(item, input.issueTypes)).map((item) => item.id),
  )
  const parents = new Map<string, string>()
  for (const edge of input.edges) if (edge.kind === 'decomposition') parents.set(edge.to, edge.from)
  const byInitiative: Record<string, number> = {}
  tally(initiativeHits, (item) => {
    let current: string | undefined = item.id
    const seen = new Set<string>()
    while (current && !seen.has(current)) {
      seen.add(current)
      if (initiativeIds.has(current)) bump(byInitiative, current)
      current = parents.get(current)
    }
  })

  const byAssignee: Record<string, number> = {}
  let unassigned = 0
  tally(personHits, (item) => {
    const assignees = item.assignees ?? []
    if (assignees.length === 0) unassigned += 1
    for (const id of new Set(assignees)) bump(byAssignee, id)
  })

  const ageByDays: Record<number, number> = {}
  const createdByDays: Record<number, number> = {}
  const updatedByDays: Record<number, number> = {}
  for (const days of BOARD_SEARCH_DAY_BUCKETS) {
    ageByDays[days] = 0
    createdByDays[days] = 0
    updatedByDays[days] = 0
  }
  for (const hit of ageHits) {
    const age = ageDays(hit.placement, now)
    if (age === undefined) continue
    for (const days of BOARD_SEARCH_DAY_BUCKETS) if (age >= days) ageByDays[days] += 1
  }
  for (const hit of createdHits) {
    const created = createdAgeDays(hit.item, now)
    if (created === undefined) continue
    for (const days of BOARD_SEARCH_DAY_BUCKETS) if (created >= days) createdByDays[days] += 1
  }
  for (const hit of updatedHits) {
    const updated = updatedAgeDays(hit.item, now)
    if (updated === undefined) continue
    for (const days of BOARD_SEARCH_DAY_BUCKETS) if (updated >= days) updatedByDays[days] += 1
  }

  return {
    type: { all: typeHits.length, byId: byType },
    priority: { all: priorityHits.length, byId: byPriority },
    tag: { all: tagHits.length, byId: byTag },
    initiative: { all: initiativeHits.length, byId: byInitiative },
    person: { all: personHits.length, byId: byAssignee, unassigned },
    age: { all: ageHits.length, byDays: ageByDays },
    created: { all: createdHits.length, byDays: createdByDays },
    updated: { all: updatedHits.length, byDays: updatedByDays },
  }
}

/** One page of a result set, clamped to a page that exists. */
export function pageOf(hits: readonly BoardSearchHit[], page: number, size = BOARD_SEARCH_PAGE_SIZE): BoardSearchPage {
  const total = hits.length
  const pages = Math.max(1, Math.ceil(total / size))
  const shown = Math.min(Math.max(0, page), pages - 1)
  return { rows: hits.slice(shown * size, shown * size + size), page: shown + 1, pages, total }
}
