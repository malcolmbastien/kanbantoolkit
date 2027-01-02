/**
 * What a fresh store believes before it has read a URL or a workspace.
 *
 * View state is deliberately not persisted: a selection, a filter and a multi-select are where a
 * person is, not a fact about the work. The seed fills the workspace; this fills the screen.
 */

import { NO_FILTERS } from '@/domain/filters'
import { DEFAULT_FLOW_WINDOW } from '@/domain/flowWindow'
import { DEFAULT_FLOW_SECTION } from '@/domain/flowSection'
import { DEFAULT_PLANNING_WINDOW } from '@/domain/planningWindow'
import { DEFAULT_PLANNING_SECTION } from '@/domain/planningSection'
import { DEFAULT_TIMELINE_SCALE } from '@/domain/timelineScale'
import { DEFAULT_TIMELINE_COLUMNS, EMPTY_TIMELINE_FILTERS } from '@/domain/timelineFilter'
import { DEFAULT_SERVICE_BASIS, DEFAULT_SERVICE_SHARE } from '@/lib/url'
import type { InboxState, ViewState } from '../store'

export const initialView: ViewState = {
  boardId: 'b-portfolio',
  boardRoles: {},
  selectedItemId: null,
  panelTab: 'overview',
  titleFocusItemId: null,
  commentFocusId: null,
  arrivedItemId: null,
  search: '',
  editMode: false,
  draft: null,
  objectiveDraft: null,
  showBoardSettings: false,
  showDashboard: false,
  showTimeline: false,
  showArchive: false,
  // The store's fallback is the board. The app's home is the workspace home, applied from the URL
  // before the first paint (`useUrl`), so a link that names a board still opens that board without
  // loading the home screen first.
  showBoards: false, homeTab: 'boards', homeBand: 'all', homeCategoryId: null, homeArchived: false, homeLabelIds: [], showToday: false, showFiles: false, showAdmin: false,
  showMyWork: false,
  showMetrics: false,
  showPlanning: false,
  showWorkMap: false,
  showDiscovery: false,
  showEndToEnd: false,
  flowWindow: DEFAULT_FLOW_WINDOW,
  planningWindow: DEFAULT_PLANNING_WINDOW,
  planningCategoryId: null,
  planningSection: DEFAULT_PLANNING_SECTION,
  metricsFlowId: null,
  metricsTypeId: null,
  metricsServiceBasis: DEFAULT_SERVICE_BASIS,
  metricsServiceShare: DEFAULT_SERVICE_SHARE,
  metricsSection: DEFAULT_FLOW_SECTION,
  boardDetail: {},
  boardSort: {},
  boardGrouping: {},
  boardDensity: {},
  connectionsOn: {},
  connectionScopeId: null,
  timelineScale: DEFAULT_TIMELINE_SCALE,
  timelineFilters: EMPTY_TIMELINE_FILTERS,
  timelineGrouping: 'hierarchy',
  timelineSort: 'start',
  timelineShowDependencies: true,
  timelineConflictsOnly: false,
  timelineCriticalPath: false,
  timelineWeekdays: false,
  timelineColourBy: 'stage',
  timelineColumns: DEFAULT_TIMELINE_COLUMNS,
  timelineGroupState: {},
  timelineManualOrder: [],
  recentItemIds: [],
  favouriteBoardIds: [],
  recentBoards: [],
  collapsedLanes: {},
  collapsedWorkflows: {},
  showFilters: false,
  showBoardActivity: false,
  showSearch: false,
  boardSearch: '',
  objectiveFocusId: undefined,
  filters: NO_FILTERS,
  filterDisplay: 'dim',
  savedFilters: [],
  boundaryId: null,
  parentPickId: null,
  childPickId: null,
  multiSelect: [],
  confirm: null,
  wipPrompt: null,
  moveBlocked: null,
  cardMenu: null,
  commitPick: null,
  readOnlyPanel: false,
}

export const initialInbox: InboxState = {
  watchedItemIds: [],
  watchStartedAt: {},
  inboxReadAt: 0,
  inboxRows: [],
  inboxUnread: 0,
}

/**
 * Whether the board surface is the one on screen. The one definition every reader of `isBoardSurface`
 * shares; it lived in the store's body and now sits beside the state it reads.
 */
export const isBoardSurface = (
  s: Pick<
    ViewState,
    'showDashboard' | 'showTimeline' | 'showArchive' | 'showBoards' | 'showToday' | 'showFiles' | 'showMetrics' | 'showPlanning' | 'showWorkMap' | 'showSearch' | 'showAdmin'
  > & { showDiscovery?: boolean; showEndToEnd?: boolean },
): boolean =>
  !s.showDashboard &&
  !s.showTimeline &&
  !s.showArchive &&
  !s.showBoards &&
  !s.showToday &&
  !s.showFiles &&
  !s.showMetrics &&
  !s.showPlanning &&
  !s.showWorkMap &&
  !s.showDiscovery &&
  !s.showEndToEnd &&
  !s.showSearch &&
  !s.showAdmin
