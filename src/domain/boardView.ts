import type { BoardDetail } from './boardDetail'
import { lastUpdatedAt } from './dates'
import type { Item, IssueType } from './types'

/**
 * Per-board reading choices a saved view remembers: how much card is drawn, how cards are ordered
 * inside a lane, whether they are grouped by a field, and how tight the board spacing is.
 *
 * All four are reading choices, not facts about the work: they change nothing derived, no
 * placement and no warning. A missing map entry means the default (Full, manual, no grouping,
 * comfortable), so an older workspace opens exactly as before the choice existed.
 */
export const CARD_SORTS = ['manual', 'priority', 'due', 'updated', 'created', 'title'] as const
export type CardSort = (typeof CARD_SORTS)[number]

export const CARD_SORT_LABEL: Record<CardSort, string> = {
  manual: 'Manual order',
  priority: 'Priority',
  due: 'Due date',
  updated: 'Recently updated',
  created: 'Newest created',
  title: 'Title',
}

export const CARD_SORT_HINT: Record<CardSort, string> = {
  manual: 'Keep the order cards were dragged into',
  priority: 'Urgent first, then High, Medium, Low and no priority',
  due: 'Earliest due date first; cards with no due date last',
  updated: 'Most recently changed first',
  created: 'Newest card first',
  title: 'A to Z by title',
}

export const CARD_GROUPINGS = ['none', 'priority', 'type'] as const
export type CardGrouping = (typeof CARD_GROUPINGS)[number]

export const CARD_GROUPING_LABEL: Record<CardGrouping, string> = {
  none: 'No grouping',
  priority: 'Priority',
  type: 'Card type',
}

export const CARD_GROUPING_HINT: Record<CardGrouping, string> = {
  none: 'One list in each lane',
  priority: 'Sections for Urgent, High, Medium, Low and No priority',
  type: 'Sections for each card type',
}

export const BOARD_DENSITIES = ['comfortable', 'compact'] as const
export type BoardDensity = (typeof BOARD_DENSITIES)[number]

export const BOARD_DENSITY_LABEL: Record<BoardDensity, string> = {
  comfortable: 'Comfortable',
  compact: 'Compact',
}

export const BOARD_DENSITY_HINT: Record<BoardDensity, string> = {
  comfortable: 'The board’s standard card padding and gaps',
  compact: 'Tighter card padding, lane headers and gaps to fit more in view',
}

export const DEFAULT_CARD_SORT: CardSort = 'manual'
export const DEFAULT_CARD_GROUPING: CardGrouping = 'none'
export const DEFAULT_BOARD_DENSITY: BoardDensity = 'comfortable'

export const isCardSort = (value: unknown): value is CardSort =>
  typeof value === 'string' && (CARD_SORTS as readonly string[]).includes(value)
export const isCardGrouping = (value: unknown): value is CardGrouping =>
  typeof value === 'string' && (CARD_GROUPINGS as readonly string[]).includes(value)
export const isBoardDensity = (value: unknown): value is BoardDensity =>
  typeof value === 'string' && (BOARD_DENSITIES as readonly string[]).includes(value)

export function cardSortFor(map: Readonly<Record<string, CardSort>> | undefined, boardId: string): CardSort {
  const value = map?.[boardId]
  return isCardSort(value) ? value : DEFAULT_CARD_SORT
}
export function cardGroupingFor(
  map: Readonly<Record<string, CardGrouping>> | undefined,
  boardId: string,
): CardGrouping {
  const value = map?.[boardId]
  return isCardGrouping(value) ? value : DEFAULT_CARD_GROUPING
}
export function boardDensityFor(
  map: Readonly<Record<string, BoardDensity>> | undefined,
  boardId: string,
): BoardDensity {
  const value = map?.[boardId]
  return isBoardDensity(value) ? value : DEFAULT_BOARD_DENSITY
}

/** The shape a board view contributes to a saved view snapshot. */
export interface BoardViewOptions {
  detail: BoardDetail
  sort: CardSort
  grouping: CardGrouping
  density: BoardDensity
}

const PRIORITY_GROUP_ORDER = ['urgent', 'high', 'medium', 'low'] as const
export type PriorityGroup = (typeof PRIORITY_GROUP_ORDER)[number] | 'none'
const PRIORITY_GROUP_LABEL: Record<PriorityGroup, string> = {
  urgent: 'Urgent',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  none: 'No priority',
}

const priorityRank = (item: Item): number => {
  const rank = item.priority ? (PRIORITY_GROUP_ORDER as readonly string[]).indexOf(item.priority) : -1
  return rank < 0 ? PRIORITY_GROUP_ORDER.length : rank
}

const compareText = (a: string | undefined, b: string | undefined): number => {
  if (!a && !b) return 0
  if (!a) return 1
  if (!b) return -1
  return a.localeCompare(b)
}

/** Compare two cards under one chosen order. Manual returns 0 so the caller's stable order holds. */
export function compareCards(a: Item, b: Item, sort: CardSort): number {
  if (sort === 'manual') return 0
  if (sort === 'priority') {
    return priorityRank(a) - priorityRank(b)
  }
  if (sort === 'due') {
    return compareText(a.dueDate, b.dueDate)
  }
  if (sort === 'updated') {
    return (lastUpdatedAt(b) ?? 0) - (lastUpdatedAt(a) ?? 0)
  }
  if (sort === 'created') {
    return b.createdAt - a.createdAt
  }
  return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
}

export interface ArrangedCard<T extends Item = Item> {
  card: T
  /** Present when grouping is on: every card carries the heading it belongs under. */
  group?: { key: string; label: string }
}

/**
 * Put a lane's cards in the chosen order and, when grouping is on, into stable sections.
 *
 * The input order is the lane's own rank order, which is why a tie keeps it: a manual tie, or two
 * cards with the same priority and no chosen sort, still read the way the team arranged them.
 * Grouping is applied before the sort within each section; a section's key is stable across a
 * rename so React keeps the heading in place.
 */
export function arrangeCards<T extends Item>(
  cards: readonly T[],
  options: {
    sort: CardSort
    grouping: CardGrouping
    issueTypes?: readonly IssueType[]
  },
): ArrangedCard<T>[] {
  const indexed = cards.map((card, index) => ({ card, index }))
  const bySort = (a: { card: T; index: number }, b: { card: T; index: number }) =>
    compareCards(a.card, b.card, options.sort) || a.index - b.index

  if (options.grouping === 'none') {
    return [...indexed].sort(bySort).map(({ card }) => ({ card }))
  }

  if (options.grouping === 'priority') {
    const buckets = new Map<PriorityGroup, Array<{ card: T; index: number }>>()
    for (const entry of indexed) {
      const key: PriorityGroup = entry.card.priority && PRIORITY_GROUP_ORDER.includes(entry.card.priority as never)
        ? (entry.card.priority as PriorityGroup)
        : 'none'
      const bucket = buckets.get(key)
      if (bucket) bucket.push(entry)
      else buckets.set(key, [entry])
    }
    const out: ArrangedCard<T>[] = []
    for (const key of [...PRIORITY_GROUP_ORDER, 'none' as const]) {
      const bucket = buckets.get(key)
      if (!bucket?.length) continue
      for (const { card } of [...bucket].sort(bySort)) {
        out.push({ card, group: { key, label: PRIORITY_GROUP_LABEL[key] } })
      }
    }
    return out
  }

  // Group by the card's own type, in the workspace's type order (None first, then the order the
  // vocabulary keeps); a type no longer in the vocabulary sits after the known ones.
  const types = options.issueTypes ?? []
  const order = new Map(types.map((type, index) => [type.id, index]))
  const labelOf = (typeId: string) => types.find((type) => type.id === typeId)?.name ?? 'Unknown type'
  const buckets = new Map<string, Array<{ card: T; index: number }>>()
  for (const entry of indexed) {
    const bucket = buckets.get(entry.card.typeId)
    if (bucket) bucket.push(entry)
    else buckets.set(entry.card.typeId, [entry])
  }
  const keys = [...buckets.keys()].sort((a, b) => {
    const ao = order.get(a) ?? Number.MAX_SAFE_INTEGER
    const bo = order.get(b) ?? Number.MAX_SAFE_INTEGER
    return ao - bo || labelOf(a).localeCompare(labelOf(b)) || a.localeCompare(b)
  })
  const out: ArrangedCard<T>[] = []
  for (const key of keys) {
    const bucket = buckets.get(key)!
    for (const { card } of [...bucket].sort(bySort)) {
      out.push({ card, group: { key, label: labelOf(key) } })
    }
  }
  return out
}
