/**
 * The app's place, as a URL.
 *
 * A place is a board, a view of it, and the card or initiative open over it — three facts, one
 * canonical query:
 *
 *     /app?board=b-atlas                          the board's own flow
 *     /app?board=b-atlas&view=timeline            a view of that board
 *     /app?board=b-atlas&view=flow&range=26       the Flow view over a longer window
 *     /app?board=b-atlas&view=flow&flow=f-cards   the Flow view of one cards flow
 *     /app?board=b-atlas&view=flow&type=t-bug     the Flow view of one card type
 *     /app?board=b-atlas&view=flow&sle=lead&sle-share=90  its service level on lead time at 90%
 *     /app?board=b-atlas&view=timeline&scale=week  the Timeline drawn week by week
 *     /app?board=b-atlas&view=search&q=signup    the board's search view on those words
 *     /app?board=b-atlas&item=init-signup         a card or initiative open on it
 *     /app?board=b-atlas&view=dashboard&item=…    both at once
 *
 * Canonical, not merely faithful: the query is rebuilt from the state every time and anything the
 * app does not recognise is dropped, so one place has exactly one URL and two people looking at
 * the same thing hold the same link.
 *
 * The other parameters the app understands (`?q=`, `?filters=`, `?viewState=`, `?collapse=`,
 * `?select=`, `?boundary=`, `?stress=`, `?edit=`) are *intentions* rather than places: they say
 * what to do on arrival and are consumed, normalised away, and never written back. `?edit=` is deliberately one
 * of them — edit mode is a mode, not a place, and the back button must never be the thing that
 * throws a board design away.
 */

import { DEFAULT_FLOW_WINDOW, flowWindowParam, isFlowWindow, type FlowWindow } from '@/domain/flowWindow'
import { DEFAULT_FLOW_SECTION, isFlowSection, type FlowSection } from '@/domain/flowSection'
import { DEFAULT_PLANNING_SECTION, isPlanningSection, type PlanningSection } from '@/domain/planningSection'
import type { ServiceBasis } from '@/domain/metrics'
import {
  DEFAULT_PLANNING_WINDOW,
  isPlanningWindow,
  planningWindowParam,
  type PlanningWindow,
} from '@/domain/planningWindow'
import {
  DEFAULT_TIMELINE_SCALE,
  isTimelineScale,
  timelineScaleParam,
  type TimelineScale,
} from '@/domain/timelineScale'
import {
  DEFAULT_TIMELINE_COLUMNS,
  isTimelineColourBy,
  isTimelineColumn,
  isTimelineGrouping,
  isTimelineSort,
  sameTimelineColumns,
  type TimelineColourBy,
  type TimelineColumn,
  type TimelineGrouping,
  type TimelineSort,
} from '@/domain/timelineViewConfig'
import type { RollupBucket } from '@/domain/derive'
import type { Item } from '@/domain/types'

/** Every view the app can be in. `board` is the board's own flow — the Board tab. */
export type ViewName = 'board' | 'discovery' | 'end-to-end' | 'dashboard' | 'timeline' | 'planning' | 'flow' | 'workmap' | 'archive' | 'search' | 'boards' | 'today' | 'files' | 'admin'

/** The Flow view's service-level defaults, left out of the URL so an ordinary link stays short. */
export const DEFAULT_SERVICE_BASIS: ServiceBasis = 'cycle'
export const DEFAULT_SERVICE_SHARE = 85

/** The view flags a place is read from. */
export interface ViewFlags {
  showBoards: boolean
  showArchive: boolean
  showDashboard: boolean
  showMetrics: boolean
  showPlanning: boolean
  /** The team board's read-only Work map: who is working on which initiatives. */
  showWorkMap: boolean
  /** The board's discovery flow working view. */
  showDiscovery?: boolean
  /** The board's read-only end-to-end composition. */
  showEndToEnd?: boolean
  showTimeline: boolean
  /** The board's search view: a reviewable table of this board's live work. */
  showSearch: boolean
  /** The workspace's own administration: the copies this browser keeps, and its storage. */
  showAdmin: boolean
  /** The workspace's daily reading. */
  showToday: boolean
  /** The workspace's read-only file listing. */
  showFiles: boolean
}

/** Where the app is. */
export interface Place {
  boardId: string
  view: ViewName
  itemId: string | null
  /**
   * The Flow view's window, when it is not the default. Absence means the default — a place with
   * no window and one with the default are the same reading, and one URL.
   */
  range?: FlowWindow
  /** The Flow view's cards flow, when it is one rather than all of them. */
  flowId?: string | null
  /** The Flow view's card type, when it is one rather than every type on the board. */
  typeId?: string | null
  /** The Planning view's window, when it is not the default. */
  planningWindow?: PlanningWindow
  /** The initiative category the Planning view reads, when it is one rather than every category. */
  planningCategoryId?: string | null
  /** The Planning view's section, when it is not the default Plan section. */
  planningSection?: PlanningSection
  /** The Flow view's service-level clock, when it is lead rather than cycle. */
  serviceBasis?: ServiceBasis
  /** The Flow view's service-level confidence, when it is not the default 85 percent. */
  serviceShare?: number
  /** The Flow view's section, when it is not the default Cycle time section. */
  flowSection?: FlowSection
  /**
   * The Timeline's semantic scale, when it is not the default. Like the Flow view's window, it is
   * part of the place: a link that opens the axis by weeks or quarters must open that.
   */
  scale?: TimelineScale
  /** The board search's query, when the place is the Search view. */
  q?: string
  /** Timeline reading beyond scale: all optional, defaults applied by the store. */
  timelineGrouping?: TimelineGrouping
  timelineSort?: TimelineSort
  timelineQuery?: string
  timelineOwnerId?: string
  timelineBoard?: string
  timelineStage?: RollupBucket
  timelinePriority?: NonNullable<Item['priority']>
  timelineTypeId?: string
  timelineCategoryId?: string
  timelineTagId?: string
  timelineWarningsOnly?: boolean
  timelineHideDone?: boolean
  timelineShowDependencies?: boolean
  timelineConflictsOnly?: boolean
  timelineCriticalPath?: boolean
  timelineWeekdays?: boolean
  timelineColourBy?: TimelineColourBy
  timelineGroupState?: Record<string, boolean>
  timelineManualOrder?: string[]
  timelineColumns?: TimelineColumn[]
  /** Which workspace-home list a `view=boards` link names. */
  tab?: 'boards' | 'templates'
  /** Workspace Home reading choices: type, category and a single label. */
  homeBand?: 'team' | 'program' | 'portfolio'
  homeCategoryId?: string | null
  homeLabelIds?: string[]
}

/**
 * The view a set of flags names.
 *
 * The order is the order App renders in — first flag set wins — so a state that somehow holds two
 * still resolves to the view actually on screen. In practice only one is ever set: `setView` is the
 * one door, and the round trip through it is tested.
 */
export function viewOf(flags: ViewFlags): ViewName {
  if (flags.showToday) return 'today'
  if (flags.showFiles) return 'files'
  if (flags.showBoards) return 'boards'
  if (flags.showArchive) return 'archive'
  if (flags.showDiscovery) return 'discovery'
  if (flags.showEndToEnd) return 'end-to-end'
  if (flags.showDashboard) return 'dashboard'
  if (flags.showPlanning) return 'planning'
  if (flags.showWorkMap) return 'workmap'
  if (flags.showMetrics) return 'flow'
  if (flags.showTimeline) return 'timeline'
  if (flags.showSearch) return 'search'
  if (flags.showAdmin) return 'admin'
  return 'board'
}

/** Views that belong to the workspace rather than to one board; they never name a board in the URL. */
const WORKSPACE_VIEWS = new Set<ViewName>(['boards', 'today', 'files', 'admin'])

/** The canonical query for a place. One place, one string. */
export function urlQuery(place: Place): string {
  const params = new URLSearchParams()
  const workspaceView = WORKSPACE_VIEWS.has(place.view)
  // A workspace-level place is not about one board: `/app` is the workspace home, and carrying
  // the last board id through it made a refresh look like a redirect to that board.
  if (place.boardId && !workspaceView) params.set('board', place.boardId)
  // The board's own flow is the absence of a view, not a view named `board`: `/app?board=x` is the
  // shortest true thing to say, and it is what a person writes by hand. Workspace Home is the
  // default place of `/app` too, so its plain reading is also the absence of a `view` parameter.
  if (place.view !== 'board' && place.view !== 'boards') params.set('view', place.view)
  // The Flow view's reading is part of the place: a link that shows a quarter of the Support flow
  // must open that, not the default quarter of every flow. The default window is left out, so
  // `/app?board=x&view=flow` stays the shortest true thing to say.
  if (place.view === 'flow') {
    if (place.range !== undefined && place.range !== DEFAULT_FLOW_WINDOW) params.set('range', flowWindowParam(place.range))
    if (place.flowId) params.set('flow', place.flowId)
    if (place.typeId) params.set('type', place.typeId)
    if (place.serviceBasis !== undefined && place.serviceBasis !== DEFAULT_SERVICE_BASIS) {
      params.set('sle', place.serviceBasis)
    }
    if (place.serviceShare !== undefined && place.serviceShare !== DEFAULT_SERVICE_SHARE) {
      params.set('sle-share', String(Math.round(place.serviceShare * 10) / 10))
    }
    if (place.flowSection !== undefined && place.flowSection !== DEFAULT_FLOW_SECTION) {
      params.set('section', place.flowSection)
    }
  }
  // The Planning view's window and initiative category are its reading, in calendar months.
  if (place.view === 'planning') {
    if (place.planningWindow !== undefined && place.planningWindow !== DEFAULT_PLANNING_WINDOW) {
      params.set('months', planningWindowParam(place.planningWindow))
    }
    if (place.planningCategoryId) params.set('category', place.planningCategoryId)
    if (place.planningSection !== undefined && place.planningSection !== DEFAULT_PLANNING_SECTION) {
      params.set('section', place.planningSection)
    }
  }
  // The same rule for the Timeline's scale: the default is left out, so an ordinary link stays
  // the shortest true thing to say.
  if (place.view === 'timeline') {
    if (place.scale !== undefined && place.scale !== DEFAULT_TIMELINE_SCALE) params.set('scale', timelineScaleParam(place.scale))
    if (place.timelineGrouping && place.timelineGrouping !== 'hierarchy') params.set('tlgroup', place.timelineGrouping)
    if (place.timelineSort && place.timelineSort !== 'start') params.set('tlsort', place.timelineSort)
    if (place.timelineQuery?.trim()) params.set('tlq', place.timelineQuery.trim())
    if (place.timelineOwnerId) params.set('tlowner', place.timelineOwnerId)
    if (place.timelineBoard) params.set('tlboard', place.timelineBoard)
    if (place.timelineStage) params.set('tlstage', place.timelineStage)
    if (place.timelinePriority) params.set('tlpriority', place.timelinePriority)
    if (place.timelineTypeId) params.set('tltype', place.timelineTypeId)
    if (place.timelineCategoryId) params.set('tlcategory', place.timelineCategoryId)
    if (place.timelineTagId) params.set('tltag', place.timelineTagId)
    if (place.timelineWarningsOnly) params.set('tlwarn', '1')
    if (place.timelineHideDone) params.set('tldone', '1')
    if (place.timelineShowDependencies === false) params.set('tldeps', 'off')
    if (place.timelineConflictsOnly) params.set('tlconflict', '1')
    if (place.timelineCriticalPath) params.set('tlcritical', '1')
    if (place.timelineWeekdays) params.set('tlweekdays', '1')
    if (place.timelineColourBy && place.timelineColourBy !== 'stage') params.set('tlcolor', place.timelineColourBy)
    if (place.timelineColumns && !sameTimelineColumns(place.timelineColumns, DEFAULT_TIMELINE_COLUMNS)) {
      params.set('tlcols', place.timelineColumns.join(','))
    }
    if (place.timelineGroupState) {
      for (const [id, collapsed] of Object.entries(place.timelineGroupState).sort(([a], [b]) => a.localeCompare(b))) {
        params.append(collapsed ? 'tlclosed' : 'tlopen', id)
      }
    }
    if (place.timelineManualOrder?.length) {
      for (const id of place.timelineManualOrder) params.append('tlorder', id)
    }
  }
  // The Search view's query is part of the place: a link that found something must open on the
  // same words. A blank query is the view's empty state, so it is not written.
  if (place.view === 'search' && place.q?.trim()) params.set('q', place.q.trim())
  if (place.view === 'boards') {
    if (place.tab === 'templates') params.set('tab', 'templates')
    if (place.homeBand) params.set('band', place.homeBand)
    if (place.homeCategoryId) params.set('category', place.homeCategoryId)
    for (const label of place.homeLabelIds ?? []) params.append('label', label)
  }
  if (place.itemId) params.set('item', place.itemId)
  const query = params.toString()
  return query ? `?${query}` : ''
}

/**
 * What a view is called in a URL, and what each name means.
 *
 * `metrics` is the store's word for the Flow view and is accepted so links written before this
 * existed still land; `flow` is what the tab has always said and is the only thing written back.
 */
const VIEW_NAMES: Record<string, ViewName> = {
  board: 'board',
  delivery: 'board',
  discovery: 'discovery',
  'end-to-end': 'end-to-end',
  dashboard: 'dashboard',
  timeline: 'timeline',
  planning: 'planning',
  flow: 'flow',
  workmap: 'workmap',
  metrics: 'flow',
  archive: 'archive',
  search: 'search',
  boards: 'boards',
  today: 'today',
  files: 'files',
  admin: 'admin',
}

/**
 * The place a query names — what a link means, followed at boot or with the back button.
 *
 * An absent `view` means the **workspace home** — every board — unless the query names a board or
 * something that only makes sense on one. A board, a card, a search, a filter, a focused card or a
 * load-test board are all board intentions; with none of them the honest place to land is home.
 *
 * A view name nobody knows lands on the board's flow: a URL with a view this build does not know is
 * still asking for a board surface, and the board is a real place to be.
 */
const BOARD_INTENTIONS = ['q', 'filters', 'viewState', 'stress', 'boundary', 'collapse', 'select', 'edit'] as const

// Keys that must never be assigned as group-state properties, even from a shared link.
const UNSAFE_GROUP_IDS = new Set(['__proto__', 'constructor', 'prototype'])

export function placeFromQuery(search: string): Partial<Place> {
  const params = new URLSearchParams(search)
  const namesBoard =
    params.has('board') || params.has('item') || BOARD_INTENTIONS.some((key) => params.has(key))
  const view = params.has('view')
    ? (VIEW_NAMES[params.get('view') ?? ''] ?? 'board')
    : namesBoard
      ? 'board'
      : 'boards'
  const place: Partial<Place> = { view }
  const board = params.get('board')
  if (board) place.boardId = board
  const item = params.get('item')
  if (item) place.itemId = item
  // A window or flow this build does not know is not a reading it can give: dropped, the way an
  // unknown view is. The rest of the link still lands somewhere real.
  const range = params.get('range')
  if (range !== null) {
    const window = range === 'all' ? 'all' : Number(range)
    if (isFlowWindow(window)) place.range = window
  }
  const flow = params.get('flow')
  if (flow) place.flowId = flow
  const type = params.get('type')
  if (type) place.typeId = type
  const months = params.get('months') ?? params.get('periods')
  if (months !== null) {
    const window = months === 'all' ? 'all' : Number(months)
    if (isPlanningWindow(window)) place.planningWindow = window
  }
  const category = params.get('category') ?? params.get('kind')
  if (category) place.planningCategoryId = category
  const sle = params.get('sle')
  if (sle === 'cycle' || sle === 'lead') place.serviceBasis = sle
  const sleShare = params.get('sle-share')
  if (sleShare !== null) {
    const share = Number(sleShare)
    if (Number.isFinite(share) && share >= 1 && share <= 99) place.serviceShare = Math.round(share * 10) / 10
  }
  const section = params.get('section')
  if (view === 'flow' && section !== null && isFlowSection(section)) place.flowSection = section
  if (view === 'planning' && section !== null && isPlanningSection(section)) place.planningSection = section
  // Semantic scale is the current Timeline reading. Old `zoom` links still land: compact was the
  // week-like reading and normal/wide stay on the day-by-day scale.
  const scale = params.get('scale')
  if (scale !== null && isTimelineScale(scale)) place.scale = scale
  else {
    const legacyZoom = params.get('zoom')
    if (legacyZoom === 'compact') place.scale = 'week'
    else if (legacyZoom === 'normal' || legacyZoom === 'wide') place.scale = 'day'
  }
  if (view === 'timeline') {
    const group = params.get('tlgroup')
    if (group !== null && isTimelineGrouping(group)) place.timelineGrouping = group
    const sort = params.get('tlsort')
    if (sort !== null && isTimelineSort(sort)) place.timelineSort = sort
    const query = params.get('tlq')
    if (query) place.timelineQuery = query
    const owner = params.get('tlowner')
    if (owner) place.timelineOwnerId = owner
    const board = params.get('tlboard')
    if (board) place.timelineBoard = board
    const stage = params.get('tlstage')
    if (stage === 'backlog' || stage === 'notStarted' || stage === 'committed' || stage === 'inProgress' || stage === 'done') {
      place.timelineStage = stage
    }
    const priority = params.get('tlpriority')
    if (priority === 'urgent' || priority === 'high' || priority === 'medium' || priority === 'low') {
      place.timelinePriority = priority
    }
    const typeId = params.get('tltype')
    if (typeId) place.timelineTypeId = typeId
    const categoryId = params.get('tlcategory') ?? params.get('tlkind')
    if (categoryId) place.timelineCategoryId = categoryId
    const tagId = params.get('tltag')
    if (tagId) place.timelineTagId = tagId
    if (params.get('tlwarn') === '1') place.timelineWarningsOnly = true
    if (params.get('tldone') === '1') place.timelineHideDone = true
    if (params.get('tldeps') === 'off') place.timelineShowDependencies = false
    if (params.get('tlconflict') === '1') place.timelineConflictsOnly = true
    if (params.get('tlcritical') === '1') place.timelineCriticalPath = true
    if (params.get('tlweekdays') === '1') place.timelineWeekdays = true
    const colourBy = params.get('tlcolor')
    if (colourBy !== null && isTimelineColourBy(colourBy)) place.timelineColourBy = colourBy
    const columns = params.get('tlcols')
    if (columns !== null) {
      const parsed = columns.split(',').filter(isTimelineColumn)
      if (parsed.length > 0) place.timelineColumns = parsed
    }
    const open = params.getAll('tlopen')
    const closed = params.getAll('tlclosed')
    if (open.length > 0 || closed.length > 0) {
      // Build through a Map so URL text can never write an object prototype key such as
      // `__proto__`; `Object.fromEntries` installs ordinary own properties only.
      const groupState = new Map<string, boolean>()
      for (const id of open) if (id && !UNSAFE_GROUP_IDS.has(id)) groupState.set(id, false)
      for (const id of closed) if (id && !UNSAFE_GROUP_IDS.has(id)) groupState.set(id, true)
      if (groupState.size > 0) place.timelineGroupState = Object.fromEntries(groupState)
    }
    const order = [...new Set(params.getAll('tlorder').filter(Boolean))]
    if (order.length > 0) place.timelineManualOrder = order
  }
  // The Search view's query is a place, not a one-shot intention: back/forward and a shared link
  // must restore the words. On any other view `?q=` keeps its old meaning as an intention.
  if (view === 'search') {
    const q = params.get('q')
    if (q) place.q = q
  }
  if (view === 'boards') {
    if (params.get('tab') === 'templates') place.tab = 'templates'
    const band = params.get('band')
    if (band === 'team' || band === 'program' || band === 'portfolio') place.homeBand = band
    const category = params.get('category')
    if (category) place.homeCategoryId = category
    const labels = [...new Set(params.getAll('label').filter((id) => id.length > 0 && id.length <= 100))]
    if (labels.length > 0) place.homeLabelIds = labels
  }
  return place
}
