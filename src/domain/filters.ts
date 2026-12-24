import { descendants, type Graph } from './derive'
import { lateStartDay } from './due'
import { subtreeIds } from './lanes'
import { ageDays, createdAgeDays, isDueSoon, isOverdue, updatedAgeDays } from './dates'
import type { Item, Lane, Placement, Stage } from './types'

export { ageDays, createdAgeDays, DUE_SOON_DAYS, isDueSoon, isOverdue, lastUpdatedAt, parseDay, STALE_AFTER_DAYS, updatedAgeDays } from './dates'

/**
 * Card filters for the board view. Filters combine with AND across categories
 * (type, blocked, overdue, unassigned); within a category they're a union.
 * An empty filter set matches everything.
 */
export type FilterDisplay = 'dim' | 'hide'

export interface CardFilters {
  /** Selected card-type ids. Empty = every type. */
  typeIds: string[]
  /** Only explicitly blocked cards. */
  blocked: boolean
  /** Only cards past their due date that aren't done. */
  overdue: boolean
  /** Only cards whose due date is within the next week and that aren't done. */
  dueSoon: boolean
  /** Only cards whose planned start passed while they are still unbegun. */
  lateStart: boolean
  /** Only cards with no assignees — the pseudo-entry in the assignee filter. */
  unassigned: boolean
  /** Only cards In Progress with no assignee — the ownership warning, narrower than unassigned. */
  unowned: boolean
  /** Selected assignee ids. Empty = anyone. */
  assigneeIds: string[]
  /** Selected priorities. Empty = any priority. */
  priorities: string[]
  /** Selected tag ids. Empty = any tag; several are a union, like every other category. */
  tagIds: string[]
  /**
   * Only the work under this initiative — itself and everything the decomposition puts below it.
   * Undefined = any. A card's place under an initiative is derived from the edges, not stored on
   * the card, which is why matching it needs `initiativeScope` alongside the filter.
   */
  initiativeId?: string
  /** Only cards that have sat in their lane at least this many days. Undefined = any age. */
  minAgeDays?: number
  /** Only cards created at least this many days ago. Undefined = any age since creation. */
  minCreatedDays?: number
  /** Only cards last changed at least this many days ago. Undefined = any age since update. */
  minUpdatedDays?: number
  /** Only cards whose title or description contains this text. Undefined/empty = any card. */
  text?: string
}

export const NO_FILTERS: CardFilters = {
  typeIds: [],
  blocked: false,
  overdue: false,
  dueSoon: false,
  lateStart: false,
  unassigned: false,
  unowned: false,
  assigneeIds: [],
  priorities: [],
  tagIds: [],
}

/**
 * The ids an initiative filter narrows to: the initiative and everything under it. Separate from
 * `matchesFilters` because it is the one filter that needs the graph — every other one is a fact
 * about the card itself.
 */
export function initiativeScope(f: CardFilters, graph: Graph): ReadonlySet<string> | undefined {
  if (!f.initiativeId) return undefined
  return new Set([f.initiativeId, ...descendants(f.initiativeId, graph)])
}

/**
 * Every known age inside a lane's subtree, in days: the card's placement names the leaf it
 * sits in, and counting a container means reading its descendants — a cell's work ages for
 * the column that holds it. Placements without a stamp say nothing and are skipped.
 */
export function laneAges(lanes: Lane[], placements: Placement[], laneId: string, now = Date.now()): number[] {
  const ids = new Set(subtreeIds(lanes, laneId))
  return placements
    .filter((p) => ids.has(p.laneId))
    .map((p) => ageDays(p, now))
    .filter((a): a is number => a !== undefined)
}

/**
 * The middle age, or the average of the two middle ones for an even count — one number for
 * "how long does work usually sit here", unmoved by one extreme old card.
 */
export function medianOf(ages: number[]): number | undefined {
  if (ages.length === 0) return undefined
  const sorted = [...ages].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/** Number of active filter categories (for the button badge). */
export function activeFilterCount(f: CardFilters): number {
  return (
    (f.typeIds.length > 0 ? 1 : 0) +
    (f.blocked ? 1 : 0) +
    (f.overdue ? 1 : 0) +
    (f.dueSoon ? 1 : 0) +
    (f.lateStart ? 1 : 0) +
    (f.unassigned ? 1 : 0) +
    (f.unowned ? 1 : 0) +
    (f.assigneeIds.length > 0 ? 1 : 0) +
    (f.priorities.length > 0 ? 1 : 0) +
    (f.tagIds.length > 0 ? 1 : 0) +
    (f.initiativeId !== undefined ? 1 : 0) +
    (f.minAgeDays !== undefined ? 1 : 0) +
    (f.minCreatedDays !== undefined ? 1 : 0) +
    (f.minUpdatedDays !== undefined ? 1 : 0) +
    // An all-whitespace query narrows nothing, so it counts as nothing either.
    ((f.text ?? '').trim() ? 1 : 0)
  )
}

export function hasActiveFilters(f: CardFilters): boolean {
  return activeFilterCount(f) > 0
}

/** A card passes when it matches every active filter. */
export function matchesFilters(
  item: Item,
  f: CardFilters,
  resolved: boolean,
  now = Date.now(),
  /** The card's age in its lane, when it is known — see `ageDays`. */
  age?: number,
  /** The ids an initiative filter narrows to — see `initiativeScope`. */
  within?: ReadonlySet<string>,
  /** The card's stage, for rules that mean "has not begun" — see `lateStartDay`. */
  stage?: Stage,
): boolean {
  // An initiative filter with nothing to narrow to matches nothing rather than everything: a
  // filter that silently stops filtering is the one failure nobody would notice.
  if (f.initiativeId && !within?.has(item.id)) return false
  if (f.typeIds.length > 0 && !f.typeIds.includes(item.typeId)) return false
  if (f.blocked && item.blocked !== true) return false
  if (f.overdue && !isOverdue(item, resolved, now)) return false
  if (f.dueSoon && !isDueSoon(item, resolved, now)) return false
  if (f.lateStart && lateStartDay(item.targetStartDate, stage, now) === undefined) return false
  if (f.unowned && (stage !== 'inProgress' || (item.assignees ?? []).length > 0)) return false
  // Assignees are one concept with one control: the picked people and the unassigned
  // pseudo-entry draw from the same list, so they combine as a union within the category
  // — picking Alice and "no one" shows Alice's cards plus every card without an owner.
  const assigneePicked = f.assigneeIds.length > 0 || f.unassigned
  if (assigneePicked) {
    const a = item.assignees ?? []
    if (!(f.unassigned && a.length === 0) && !a.some((id) => f.assigneeIds.includes(id))) return false
  }
  // Within the remaining categories the filter is a union: any selected priority.
  if (f.priorities.length > 0 && (!item.priority || !f.priorities.includes(item.priority))) return false
  // Tags are a set on the item, so the filter is a union: any of the selected tags is enough.
  if (f.tagIds.length > 0 && !f.tagIds.some((id) => (item.tagIds ?? []).includes(id))) return false
  // An age filter excludes cards whose age is unknown, rather than pretending they are old.
  if (f.minAgeDays !== undefined && (age === undefined || age < f.minAgeDays)) return false
  // Date created counts from the card's own creation stamp, wherever it sits today.
  if (f.minCreatedDays !== undefined) {
    const created = createdAgeDays(item, now)
    if (created === undefined || created < f.minCreatedDays) return false
  }
  // Last updated counts from the latest recorded change, wherever that happened.
  if (f.minUpdatedDays !== undefined) {
    const updated = updatedAgeDays(item, now)
    if (updated === undefined || updated < f.minUpdatedDays) return false
  }
  // Text looks in the title and the description, case-insensitively. Whitespace alone
  // narrows nothing.
  const text = (f.text ?? '').trim().toLowerCase()
  if (text && !`${item.title}\n${item.description ?? ''}`.toLowerCase().includes(text)) return false
  return true
}

/**
 * Read a `?filters=` parameter, so a narrowed board can be linked.
 *
 * Tokens are comma-separated: `blocked`, `overdue`, `unassigned`, and then the dimensions
 * that carry a value — `priority:urgent`, `assignee:<userId>`, `age:7`, `created:7`, `updated:7`. An unknown
 * token is ignored rather than guessed at, and a malformed value is dropped rather than defaulted.
 */
export function filtersFromParam(param: string | null): CardFilters | undefined {
  if (!param) return undefined
  const tokens = param.split(',').map((t) => t.trim()).filter(Boolean)
  if (tokens.length === 0) return undefined
  // Every array is copied: NO_FILTERS is handed out by clearFilters, so pushing into
  // what it holds would edit the empty filter set for everyone.
  const next: CardFilters = { ...NO_FILTERS, typeIds: [], assigneeIds: [], priorities: [] }
  for (const token of tokens) {
    const [rawKey, rawValue] = token.split(':')
    const key = rawKey.toLowerCase()
    if (key === 'blocked') next.blocked = true
    else if (key === 'overdue') next.overdue = true
    else if (key === 'duesoon') next.dueSoon = true
    else if (key === 'latestart') next.lateStart = true
    else if (key === 'unassigned') next.unassigned = true
    else if (key === 'unowned') next.unowned = true
    else if (key === 'priority' && rawValue) {
      const level = rawValue.toLowerCase()
      if (!next.priorities.includes(level)) next.priorities.push(level)
    } else if (key === 'assignee' && rawValue) {
      if (!next.assigneeIds.includes(rawValue)) next.assigneeIds.push(rawValue)
    } else if (key === 'age' && rawValue) {
      const days = Number(rawValue)
      if (Number.isFinite(days) && days > 0) next.minAgeDays = days
    } else if (key === 'created' && rawValue) {
      const days = Number(rawValue)
      if (Number.isFinite(days) && days > 0) next.minCreatedDays = days
    } else if (key === 'updated' && rawValue) {
      const days = Number(rawValue)
      if (Number.isFinite(days) && days > 0) next.minUpdatedDays = days
    }
  }
  return next
}

/**
 * A named filter set the board can re-apply — the one deliberately persisted piece of
 * filter state. Everything else about filters stays view state.
 */
export interface SavedFilter {
  id: string
  name: string
  /**
   * The board it was saved against — a preset is that board's own way of reading itself. Absent
   * on a set saved before presets belonged to a board: it stays available on every board, because
   * claiming it for one of them would be inventing a fact about where it came from.
   */
  boardId?: string
  filters: CardFilters
}

/**
 * The saved filters that apply to one board: its own presets plus any saved before presets
 * belonged to a board, which stay shared everywhere.
 */
export function savedFiltersForBoard(saved: SavedFilter[], boardId: string): SavedFilter[] {
  return saved.filter((s) => !s.boardId || s.boardId === boardId)
}

/** Whether two filter sets would narrow the board the same way, whatever order they were built in. */
export function sameFilters(a: CardFilters, b: CardFilters): boolean {
  const set = (ids: string[]) => [...ids].sort().join()
  return (
    (a.text ?? '').trim() === (b.text ?? '').trim() &&
    a.blocked === b.blocked &&
    a.overdue === b.overdue &&
    a.dueSoon === b.dueSoon &&
    (a.lateStart === true) === (b.lateStart === true) &&
    a.unassigned === b.unassigned &&
    (a.unowned === true) === (b.unowned === true) &&
    a.minAgeDays === b.minAgeDays &&
    a.minCreatedDays === b.minCreatedDays &&
    a.minUpdatedDays === b.minUpdatedDays &&
    a.initiativeId === b.initiativeId &&
    set(a.typeIds) === set(b.typeIds) &&
    set(a.assigneeIds) === set(b.assigneeIds) &&
    set(a.priorities) === set(b.priorities) &&
    set(a.tagIds) === set(b.tagIds)
  )
}
