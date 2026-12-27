import { descendants, type Graph } from './derive'
import { lateStartDay } from './due'
import { subtreeIds } from './lanes'
import { ageDays, createdAgeDays, isDueSoon, isOverdue, updatedAgeDays } from './dates'
import { detailFor, isBoardDetail, type BoardDetail } from './boardDetail'
import {
  boardDensityFor,
  cardGroupingFor,
  cardSortFor,
  isBoardDensity,
  isCardGrouping,
  isCardSort,
  type BoardDensity,
  type CardGrouping,
  type CardSort,
} from './boardView'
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
  /** The view choices the set was saved with. Absent on an older filter-only saved entry. */
  detail?: BoardDetail
  sort?: CardSort
  grouping?: CardGrouping
  density?: BoardDensity
  filterDisplay?: FilterDisplay
}

/** Alias for the user-facing name: a saved filter now remembers its whole board view. */
export type SavedView = SavedFilter

/** The current board's view choices, read from the per-board maps with safe defaults. */
export interface ViewConfiguration {
  detail: BoardDetail
  sort: CardSort
  grouping: CardGrouping
  density: BoardDensity
  filterDisplay: FilterDisplay
}

export interface ViewConfigState {
  boardDetail: Record<string, BoardDetail>
  boardSort: Record<string, CardSort>
  boardGrouping: Record<string, CardGrouping>
  boardDensity: Record<string, BoardDensity>
  filterDisplay: FilterDisplay
}

export function viewConfigOf(state: ViewConfigState, boardId: string): ViewConfiguration {
  return {
    detail: detailFor(state.boardDetail, boardId),
    sort: cardSortFor(state.boardSort, boardId),
    grouping: cardGroupingFor(state.boardGrouping, boardId),
    density: boardDensityFor(state.boardDensity, boardId),
    filterDisplay: state.filterDisplay,
  }
}

/** A snapshot of the live board view, ready to save or share. */
export function snapshotOfView(filters: CardFilters, view: ViewConfiguration): ViewSnapshot {
  return {
    filters: cloneFilters(filters),
    detail: view.detail,
    sort: view.sort,
    grouping: view.grouping,
    density: view.density,
    filterDisplay: view.filterDisplay,
  }
}

/**
 * A snapshot of a saved view. Entries saved before view choices existed use the fallback for
 * whichever fields they do not carry, so sharing one still reproduces the reader's screen.
 */
export function snapshotOfSavedView(saved: SavedFilter, fallback: ViewConfiguration): ViewSnapshot {
  return {
    filters: cloneFilters(saved.filters),
    detail: saved.detail ?? fallback.detail,
    sort: saved.sort ?? fallback.sort,
    grouping: saved.grouping ?? fallback.grouping,
    density: saved.density ?? fallback.density,
    filterDisplay: saved.filterDisplay ?? fallback.filterDisplay,
  }
}

/**
 * Whether a saved view matches what is live. Filters must match; view choices match only when
 * the saved entry carries them, so an older filter-only preset stays active under any layout.
 */
export function sameSavedView(saved: SavedFilter, filters: CardFilters, view: ViewConfiguration): boolean {
  return (
    sameFilters(saved.filters, filters) &&
    (saved.detail === undefined || saved.detail === view.detail) &&
    (saved.sort === undefined || saved.sort === view.sort) &&
    (saved.grouping === undefined || saved.grouping === view.grouping) &&
    (saved.density === undefined || saved.density === view.density) &&
    (saved.filterDisplay === undefined || saved.filterDisplay === view.filterDisplay)
  )
}

/** One-click baseline filters built into the card filter drawer and Search. */
export type QuickFilterKey = 'mine' | 'urgent' | 'blocked' | 'dueSoon' | 'unassigned'

export const QUICK_FILTERS: ReadonlyArray<{ key: QuickFilterKey; label: string; hint: string }> = [
  { key: 'mine', label: 'My items', hint: 'Assigned to you' },
  { key: 'urgent', label: 'Urgent', hint: 'Priority Urgent' },
  { key: 'blocked', label: 'Blocked', hint: 'Explicitly blocked' },
  { key: 'dueSoon', label: 'Due soon', hint: 'Due within the next week' },
  { key: 'unassigned', label: 'Unassigned', hint: 'Nobody is assigned' },
]

export function quickFilterActive(f: CardFilters, key: QuickFilterKey, meUserId?: string): boolean {
  if (key === 'mine') return Boolean(meUserId && f.assigneeIds.includes(meUserId))
  if (key === 'urgent') return f.priorities.includes('urgent')
  if (key === 'blocked') return f.blocked
  if (key === 'dueSoon') return f.dueSoon
  return f.unassigned
}

/**
 * Toggle one quick filter while preserving every other choice. A quick filter is a shortcut for
 * its own facet, not a replacement: adding My items adds the current person to the assignee
 * union instead of discarding the people or status filters already chosen.
 */
export function toggleQuickFilter(f: CardFilters, key: QuickFilterKey, meUserId?: string): CardFilters {
  if (key === 'mine') {
    if (!meUserId) return f
    const on = f.assigneeIds.includes(meUserId)
    return {
      ...f,
      assigneeIds: on ? f.assigneeIds.filter((id) => id !== meUserId) : [...f.assigneeIds, meUserId],
    }
  }
  if (key === 'urgent') {
    const on = f.priorities.includes('urgent')
    return { ...f, priorities: on ? f.priorities.filter((p) => p !== 'urgent') : [...f.priorities, 'urgent'] }
  }
  if (key === 'blocked') return { ...f, blocked: !f.blocked }
  if (key === 'dueSoon') return { ...f, dueSoon: !f.dueSoon }
  return { ...f, unassigned: !f.unassigned }
}

/** A self-contained view snapshot suitable for a shared link. */
export interface ViewSnapshot {
  filters: CardFilters
  detail: BoardDetail
  sort: CardSort
  grouping: CardGrouping
  density: BoardDensity
  filterDisplay: FilterDisplay
}

const cloneFilters = (f: CardFilters): CardFilters => ({
  ...f,
  text: f.text?.trim() || undefined,
  typeIds: [...f.typeIds],
  assigneeIds: [...f.assigneeIds],
  priorities: [...f.priorities],
  tagIds: [...f.tagIds],
})

function parseFiltersValue(raw: unknown): CardFilters | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const r = raw as Record<string, unknown>
  const list = (value: unknown): string[] | undefined => {
    if (value === undefined) return []
    if (!Array.isArray(value) || !value.every((entry) => typeof entry === 'string')) return undefined
    return [...new Set(value)]
  }
  const bool = (value: unknown): boolean | undefined => {
    if (value === undefined) return false
    return typeof value === 'boolean' ? value : undefined
  }
  const age = (value: unknown): number | undefined | null => {
    if (value === undefined) return undefined
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null
    return value
  }
  const text = r.text
  if (text !== undefined && typeof text !== 'string') return undefined
  const initiativeId = r.initiativeId
  if (initiativeId !== undefined && typeof initiativeId !== 'string') return undefined
  const typeIds = list(r.typeIds)
  const assigneeIds = list(r.assigneeIds)
  const priorities = list(r.priorities)
  const tagIds = list(r.tagIds)
  const blocked = bool(r.blocked)
  const overdue = bool(r.overdue)
  const dueSoon = bool(r.dueSoon)
  const lateStart = bool(r.lateStart)
  const unassigned = bool(r.unassigned)
  const unowned = bool(r.unowned)
  const minAgeDays = age(r.minAgeDays)
  const minCreatedDays = age(r.minCreatedDays)
  const minUpdatedDays = age(r.minUpdatedDays)
  if (
    !typeIds || !assigneeIds || !priorities || !tagIds ||
    blocked === undefined || overdue === undefined || dueSoon === undefined ||
    lateStart === undefined || unassigned === undefined || unowned === undefined ||
    minAgeDays === null || minCreatedDays === null || minUpdatedDays === null
  ) {
    return undefined
  }
  return {
    typeIds,
    blocked,
    overdue,
    dueSoon,
    lateStart,
    unassigned,
    unowned,
    assigneeIds,
    priorities,
    tagIds,
    ...(initiativeId ? { initiativeId } : {}),
    ...(minAgeDays !== undefined ? { minAgeDays } : {}),
    ...(minCreatedDays !== undefined ? { minCreatedDays } : {}),
    ...(minUpdatedDays !== undefined ? { minUpdatedDays } : {}),
    ...(typeof text === 'string' && text.trim() ? { text: text.trim() } : {}),
  }
}

/** Encode a view snapshot into one URL-safe token. */
export function encodeViewSnapshot(view: ViewSnapshot): string {
  const json = JSON.stringify({
    filters: cloneFilters(view.filters),
    detail: view.detail,
    sort: view.sort,
    grouping: view.grouping,
    density: view.density,
    filterDisplay: view.filterDisplay,
  })
  const bytes = new TextEncoder().encode(json)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Decode a shared view token; anything malformed or unknown is ignored rather than guessed. */
export function decodeViewSnapshot(token: string | null | undefined): ViewSnapshot | undefined {
  if (!token) return undefined
  try {
    const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (token.length % 4)) % 4)
    const binary = atob(padded)
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
    const raw: unknown = JSON.parse(new TextDecoder().decode(bytes))
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
    const r = raw as Record<string, unknown>
    const filters = parseFiltersValue(r.filters)
    if (!filters) return undefined
    if (!isBoardDetail(r.detail) || !isCardSort(r.sort) || !isCardGrouping(r.grouping) || !isBoardDensity(r.density)) {
      return undefined
    }
    if (r.filterDisplay !== 'dim' && r.filterDisplay !== 'hide') return undefined
    return {
      filters,
      detail: r.detail,
      sort: r.sort,
      grouping: r.grouping,
      density: r.density,
      filterDisplay: r.filterDisplay,
    }
  } catch {
    return undefined
  }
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
