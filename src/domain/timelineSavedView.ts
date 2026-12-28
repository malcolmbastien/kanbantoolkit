import {
  DEFAULT_TIMELINE_COLUMNS,
  EMPTY_TIMELINE_FILTERS,
  isTimelineColourBy,
  isTimelineColumn,
  isTimelineGrouping,
  isTimelineSort,
  sameTimelineColumns,
  type TimelineColourBy,
  type TimelineColumn,
  type TimelineGroupState,
  type TimelineFilters,
  type TimelineGrouping,
  type TimelineSort,
} from './timelineViewConfig'
import { DEFAULT_TIMELINE_SCALE, isTimelineScale, type TimelineScale } from './timelineScale'

/** One browser-local saved reading of the timeline. */
export interface TimelineSavedView {
  id: string
  name: string
  boardId: string
  scale: TimelineScale
  filters: TimelineFilters
  grouping: TimelineGrouping
  sort: TimelineSort
  showDependencies: boolean
  conflictsOnly: boolean
  criticalPath: boolean
  cascade: boolean
  weekdays: boolean
  colourBy: TimelineColourBy
  columns: TimelineColumn[]
  groupState: TimelineGroupState
  manualOrder: string[]
}

export interface TimelineViewReading {
  scale: TimelineScale
  filters: TimelineFilters
  grouping: TimelineGrouping
  sort: TimelineSort
  showDependencies: boolean
  conflictsOnly: boolean
  criticalPath: boolean
  cascade: boolean
  weekdays: boolean
  colourBy: TimelineColourBy
  columns: TimelineColumn[]
  groupState: TimelineGroupState
  manualOrder: string[]
}

export const TIMELINE_VIEWS_STORAGE_KEY = 'kanbantoolkit-timeline-views-v1'

export function sameTimelineFilters(a: TimelineFilters, b: TimelineFilters): boolean {
  return (
    a.query === b.query &&
    a.ownerId === b.ownerId &&
    a.stage === b.stage &&
    a.boardName === b.boardName &&
    a.priority === b.priority &&
    a.typeId === b.typeId &&
    a.kindId === b.kindId &&
    a.tagId === b.tagId &&
    a.warningsOnly === b.warningsOnly &&
    a.hideDone === b.hideDone
  )
}

export function sameTimelineReading(view: TimelineViewReading, reading: TimelineViewReading): boolean {
  return (
    view.scale === reading.scale &&
    view.grouping === reading.grouping &&
    view.sort === reading.sort &&
    view.showDependencies === reading.showDependencies &&
    view.conflictsOnly === reading.conflictsOnly &&
    view.criticalPath === reading.criticalPath &&
    view.cascade === reading.cascade &&
    view.weekdays === reading.weekdays &&
    view.colourBy === reading.colourBy &&
    sameTimelineGroupState(view.groupState, reading.groupState) &&
    sameTimelineList(view.manualOrder, reading.manualOrder) &&
    sameTimelineFilters(view.filters, reading.filters) &&
    sameTimelineColumns(view.columns, reading.columns)
  )
}

const stringOrNull = (value: unknown): string | null => (typeof value === 'string' && value.length > 0 ? value : null)

export function parseTimelineGroupState(value: unknown): TimelineGroupState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const entries = new Map<string, boolean>()
  for (const [id, collapsed] of Object.entries(value as Record<string, unknown>)) {
    if (id.length > 0 && id !== '__proto__' && id !== 'constructor' && id !== 'prototype' && typeof collapsed === 'boolean') {
      entries.set(id, collapsed)
    }
  }
  return Object.fromEntries(entries)
}

export function sameTimelineGroupState(a: TimelineGroupState, b: TimelineGroupState): boolean {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key])
}

export function sameTimelineList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index])
}

function filtersOf(value: unknown): TimelineFilters {
  if (!value || typeof value !== 'object') return { ...EMPTY_TIMELINE_FILTERS }
  const raw = value as Record<string, unknown>
  const stage = raw.stage
  const priority = raw.priority
  return {
    query: typeof raw.query === 'string' ? raw.query : '',
    ownerId: stringOrNull(raw.ownerId),
    stage:
      stage === 'backlog' || stage === 'notStarted' || stage === 'inProgress' || stage === 'done'
        ? stage
        : null,
    boardName: stringOrNull(raw.boardName),
    priority:
      priority === 'urgent' || priority === 'high' || priority === 'medium' || priority === 'low'
        ? priority
        : null,
    typeId: stringOrNull(raw.typeId),
    kindId: stringOrNull(raw.kindId),
    tagId: stringOrNull(raw.tagId),
    warningsOnly: raw.warningsOnly === true,
    hideDone: raw.hideDone === true,
  }
}

/** Parse the browser-local list defensively; a corrupt entry is skipped, never thrown. */
export function parseTimelineSavedViews(raw: string | null): TimelineSavedView[] {
  if (!raw) return []
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(parsed)) return []
  const out: TimelineSavedView[] = []
  for (const value of parsed) {
    if (!value || typeof value !== 'object') continue
    const entry = value as Record<string, unknown>
    if (typeof entry.id !== 'string' || typeof entry.name !== 'string' || typeof entry.boardId !== 'string') continue
    if (!entry.name.trim() || !isTimelineScale(entry.scale) || !isTimelineGrouping(entry.grouping) || !isTimelineSort(entry.sort)) {
      continue
    }
    const columns = Array.isArray(entry.columns)
      ? entry.columns.filter(isTimelineColumn)
      : DEFAULT_TIMELINE_COLUMNS
    out.push({
      id: entry.id,
      name: entry.name.trim(),
      boardId: entry.boardId,
      scale: entry.scale,
      filters: filtersOf(entry.filters),
      grouping: entry.grouping,
      sort: entry.sort,
      showDependencies: entry.showDependencies !== false,
      conflictsOnly: entry.conflictsOnly === true,
      criticalPath: entry.criticalPath === true,
      cascade: entry.cascade === true,
      weekdays: entry.weekdays === true,
      colourBy: isTimelineColourBy(entry.colourBy) ? entry.colourBy : 'stage',
      columns: columns.length > 0 ? columns : DEFAULT_TIMELINE_COLUMNS,
      groupState: parseTimelineGroupState(entry.groupState),
      manualOrder: Array.isArray(entry.manualOrder)
        ? [...new Set(entry.manualOrder.filter((id): id is string => typeof id === 'string' && id.length > 0))]
        : [],
    })
  }
  return out
}

export function defaultTimelineReading(): TimelineViewReading {
  return {
    scale: DEFAULT_TIMELINE_SCALE,
    filters: { ...EMPTY_TIMELINE_FILTERS },
    grouping: 'hierarchy',
    sort: 'start',
    showDependencies: true,
    conflictsOnly: false,
    criticalPath: false,
    cascade: false,
    weekdays: false,
    colourBy: 'stage',
    columns: DEFAULT_TIMELINE_COLUMNS,
    groupState: {},
    manualOrder: [],
  }
}
