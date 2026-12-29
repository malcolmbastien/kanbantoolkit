import type { RollupBucket } from './derive'
import type { Item } from './types'

/** The timeline's reading filters: what a reader wants to see on the plan right now. */
/** The filter value that selects initiatives with no category. */
export const TIMELINE_NO_CATEGORY = 'none'

export interface TimelineFilters {
  query: string
  ownerId: string | null
  stage: RollupBucket | null
  boardName: string | null
  priority: NonNullable<Item['priority']> | null
  /** A card's issue type; cards of other types drop while initiative swimlanes remain context. */
  typeId: string | null
  /** An initiative's category; only swimlanes of that category remain (cards stay with a matching root). */
  categoryId: string | null
  /** A tag carried by an item. */
  tagId: string | null
  warningsOnly: boolean
  hideDone: boolean
}

export const EMPTY_TIMELINE_FILTERS: TimelineFilters = {
  query: '',
  ownerId: null,
  stage: null,
  boardName: null,
  priority: null,
  typeId: null,
  categoryId: null,
  tagId: null,
  warningsOnly: false,
  hideDone: false,
}

export function timelineFiltersActive(filters: TimelineFilters): boolean {
  return (
    filters.query.trim().length > 0 ||
    filters.ownerId !== null ||
    filters.stage !== null ||
    filters.boardName !== null ||
    filters.priority !== null ||
    filters.typeId !== null ||
    filters.categoryId !== null ||
    filters.tagId !== null ||
    filters.warningsOnly ||
    filters.hideDone
  )
}

export const TIMELINE_GROUPINGS = ['hierarchy', 'board', 'owner', 'stage', 'priority'] as const
export type TimelineGrouping = (typeof TIMELINE_GROUPINGS)[number]

export const TIMELINE_GROUPING_LABELS: Record<TimelineGrouping, string> = {
  hierarchy: 'Hierarchy',
  board: 'Board',
  owner: 'Owner',
  stage: 'Stage',
  priority: 'Priority',
}

export function isTimelineGrouping(value: unknown): value is TimelineGrouping {
  return typeof value === 'string' && (TIMELINE_GROUPINGS as readonly string[]).includes(value)
}

export const TIMELINE_SORTS = ['start', 'end', 'title', 'priority', 'manual'] as const
export type TimelineSort = (typeof TIMELINE_SORTS)[number]

export const TIMELINE_SORT_LABELS: Record<TimelineSort, string> = {
  start: 'Start date',
  end: 'End date',
  title: 'Title',
  priority: 'Priority',
  manual: 'Manual order',
}

export function isTimelineSort(value: unknown): value is TimelineSort {
  return typeof value === 'string' && (TIMELINE_SORTS as readonly string[]).includes(value)
}

export const TIMELINE_COLUMNS = ['dates', 'board', 'type', 'status', 'owner', 'progress'] as const
export type TimelineColumn = (typeof TIMELINE_COLUMNS)[number]

export const TIMELINE_COLUMN_LABELS: Record<TimelineColumn, string> = {
  dates: 'Dates',
  board: 'Board',
  type: 'Type / category',
  status: 'Status',
  owner: 'Owner',
  progress: 'Progress',
}

export const DEFAULT_TIMELINE_COLUMNS: TimelineColumn[] = ['dates', 'board', 'type', 'status', 'progress']

export function isTimelineColumn(value: unknown): value is TimelineColumn {
  return typeof value === 'string' && (TIMELINE_COLUMNS as readonly string[]).includes(value)
}

export const TIMELINE_COLOUR_BYS = ['stage', 'health', 'owner', 'board'] as const
export type TimelineColourBy = (typeof TIMELINE_COLOUR_BYS)[number]

export const TIMELINE_COLOUR_BY_LABELS: Record<TimelineColourBy, string> = {
  stage: 'Stage',
  health: 'Health',
  owner: 'Owner',
  board: 'Board',
}

export function isTimelineColourBy(value: unknown): value is TimelineColourBy {
  return typeof value === 'string' && (TIMELINE_COLOUR_BYS as readonly string[]).includes(value)
}

export function sameTimelineColumns(a: readonly TimelineColumn[], b: readonly TimelineColumn[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index])
}

/** Toggle one optional label column, keeping the canonical column order. */
export function toggleTimelineColumn(columns: readonly TimelineColumn[], column: TimelineColumn): TimelineColumn[] {
  const next = new Set(columns)
  if (next.has(column)) next.delete(column)
  else next.add(column)
  return TIMELINE_COLUMNS.filter((value) => next.has(value))
}


/** Explicit group expansion choices: true means that group is collapsed. */
export type TimelineGroupState = Record<string, boolean>
