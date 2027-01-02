import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { addLaneNode, ancestorsOf, defaultColumns, duplicateLaneNode, effectiveStage, insertLaneAfterNode, isDiscoveryStage, isLeaf, laneHoldsCards, lanePath, leafLanes, moveLaneNode, movesBackward, nextRank, placementsInOrder, removeLaneNodes, setLaneOrientationNode, splitLaneNodes } from '@/domain/lanes'
import { moveCard as moveCardOperation, moveInitiative as moveInitiativeOperation, moveSentence } from '@/domain/move'
import { promoteToInitiative as promoteCard } from '@/domain/promote'
import { commitOption as commitOptionOperation, type CommitOutcome } from '@/domain/commit'
import { criterionTextOf, MAX_CRITERION_TEXT, MAX_EXIT_CRITERIA, exitCriteriaBlock, openCriteria, toggleCriterion, withFreshCriterionIds } from '@/domain/exitCriteria'
import { boardTags, canDesignBoard, canLinkWorkflow, canRetype, canServeObjective, canSetParent, canTemplateBoard, defaultDropLane, initiativeCategoryById, initiativesCarryingCategory, isAggregating, isPortfolio, duplicateBoard as copyBoardDesign, isInitiativeItem, lanesFromTemplate, NONE_TYPE_ID, parentRefusal, placementOn, templateFromBoard } from '@/domain/board'
import { ensureGeneralCategory, GENERAL_CATEGORY_ID, GENERAL_CATEGORY_NAME, pruneBoardLabelIds, sameCategoryName, sameLabelName } from '@/domain/boardOrganization'
import { canDepend, canPlaceInSection, decompositionParent, descendants, inDiscovery, statusOf, uncommittedBelow, withChecklistEntry, withChecklistEntryAssignee, withChecklistEntryDue, withChecklistEntryText, withToggledChecklistEntry, withoutChecklistEntry } from '@/domain/derive'
import {
  canRemoveFlow,
  canRenameFlow,
  canReorderFlow,
  cardsFlows,
  copyCardsFlow as copyCardsFlowOperation,
  createDiscoveryFlow,
  FLOW_DESCRIPTION_LIMIT,
  initiativesFlow,
  isFlowColor,
  kindOf,
  nextFlowName,
} from '@/domain/flows'
import { isTypeIconKey } from '@/domain/typeIcons'
import { itemOnArchivedBoard } from '@/domain/archivedBoard'
import { isIsoDay, targetWindowReversed } from '@/domain/dates'
import {
  applySchedulePatch,
  pickSchedulePatch,
  schedulePatchChanged,
  scheduleRefusalMessage,
  scheduleValidationError,
  type SchedulePatch,
} from '@/domain/timelineSchedule'
import { can, isBoardRole, type BoardRole } from '@/domain/roles'
import { hasActiveFilters, NO_FILTERS, sameSavedView, type CardFilters, type FilterDisplay, type SavedFilter, type ViewSnapshot, viewConfigOf } from '@/domain/filters'
import { isBoardDensity, isCardGrouping, isCardSort, type BoardDensity, type CardGrouping, type CardSort } from '@/domain/boardView'
import { createSeed } from '@/domain/seed'
import { templateAddFlow, withInitiatives } from '@/domain/template'
import { workspaceVocabulary } from '@/domain/demo'
import { quarantineUnreadable } from '@/lib/quarantine'
import { announce } from '@/lib/announce'
import { migratePersisted, migrateState, PERSIST_VERSION, MIN_MIGRATABLE_VERSION } from './store/migrations'
export { migratePersisted, migrateState, PERSIST_VERSION, MIN_MIGRATABLE_VERSION }
import { bindStore } from './store/bind'
import { currentAuthor, setCurrentAuthor } from './store/author'
import { flushQueue } from './store/sync'
import { gatedStorage, PERSIST_KEY, persistedEqual, persistedSlice, WORKSPACE_KEYS } from './store/persistence'
import { initialInbox, initialView, isBoardSurface } from './store/view'
import {
  activityEvent,
  addedLog,
  boardOnScreen,
  clip,
  createdItem,
  creator,
  descriptionEditEntry,
  fieldEditEntries,
  fileAway,
  logEntry,
  mergeBoardActivity,
  moved,
  placeCard,
  raisedWarning,
  recordBoardChange,
  recordDeletedItems,
  subtreeRoots,
  toLane,
  uid,
  writeItems,
} from './store/workspace'
export { flushQueue }
export { PERSIST_KEY, persistedEqual, persistedSlice, WORKSPACE_KEYS }
export { isBoardSurface }
import { appendHistory, mergeLog, postBoardActivity } from '@/lib/history'
import { saveAttribution } from '@/lib/attribution'
import { queue } from '@/lib/queue'
import { useAuth } from '@/lib/auth'
import { heldByOther, usePresence } from '@/lib/presence'
import { useSync } from '@/lib/sync'
import { onFeedExpired, onLiveItem, startLive, stopLive } from '@/lib/live'
import { reflectAccount } from '@/lib/workspaceSync'
import type { ImportPlan } from '@/domain/import'
import { DEFAULT_SERVICE_BASIS, DEFAULT_SERVICE_SHARE, viewOf, type ViewName } from '@/lib/url'
import type { FlowWindow } from '@/domain/flowWindow'
import type { FlowSection } from '@/domain/flowSection'
import { isPlanningWindow, type PlanningWindow } from '@/domain/planningWindow'
import type { PlanningSection } from '@/domain/planningSection'
import type { ServiceBasis } from '@/domain/metrics'
import type { TimelineScale } from '@/domain/timelineScale'
import type { TimelineColourBy, TimelineColumn, TimelineFilters, TimelineGrouping, TimelineGroupState, TimelineSort } from '@/domain/timelineFilter'
import { AUTO_ARCHIVE_DAYS } from '@/domain/autoArchive'
import { externalLabelOf, safeExternalUrl } from '@/domain/externalLink'
import { isBoardDetail, type BoardDetail } from '@/domain/boardDetail'
import { isDemoWorkspace } from '@/lib/demo'
import { noteVisit, pruneFavourites, pruneVisits, toggleFavourite, type BoardVisit } from '@/domain/boardShortcuts'
import type { Board, BoardActivityEvent, BoardBand, BoardFlow, BoardLabel, BoardTemplate, Edge, ExitCriterion, FlowState, InitiativeCategory, IssueType, Item, ItemLogEntry, KeyResult, Lane, LaneKind, Objective, Period, Placement, SplitOrientation, Tag, TemplateFlow, TemplateLane } from '@/domain/types'
import { demoInboxRows, type InboxRow } from '@/domain/inbox'

export interface Draft {
  boards: FlowState['boards']
  flows: FlowState['flows']
  lanes: FlowState['lanes']
  placements: FlowState['placements']
  boardId: string
}

/**
 * Whether the design on screen differs from the snapshot `beginEdit` took.
 *
 * Compared by content, not by reference or by touch: design actions rebuild slices wholesale
 * (a lane rename remaps the array), and some rebuild them with equal content — re-committing an
 * unchanged name — so only the JSON of each slice says whether the board actually moved.
 * Undoing every change by hand therefore reads unchanged again, which is the answer the Save
 * button owes its reader. No draft (not editing) is never a change.
 */
export function draftChanged(draft: Draft | null, current: Draft): boolean {
  if (!draft) return false
  if (draft.boardId !== current.boardId) return true
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
  return (
    !same(draft.boards, current.boards) ||
    !same(draft.flows, current.flows) ||
    !same(draft.lanes, current.lanes) ||
    !same(draft.placements, current.placements)
  )
}

/**
 * An open **Edit objectives** session: a snapshot of the portfolio vocabulary being arranged.
 * Changes stay in this draft until Save; Cancel drops it, and the vocabulary sync never sees an
 * unsaved edit. Objectives can be removed, so the attribution edges that leave with them ride
 * along to be removed only when the draft is saved.
 */
export interface ObjectiveDraft {
  boardId: string
  periods: Period[]
  objectives: Objective[]
  keyResults: KeyResult[]
  removedAttribution: Edge[]
}

/** Whether an Edit objectives draft differs from the live vocabulary. */
export function objectiveDraftChanged(
  draft: ObjectiveDraft | null,
  current: { periods: Period[]; objectives: Objective[]; keyResults: KeyResult[] },
): boolean {
  if (!draft) return false
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
  return (
    !same(draft.periods, current.periods) ||
    !same(draft.objectives, current.objectives) ||
    !same(draft.keyResults, current.keyResults)
  )
}

/** A pending confirmation, rendered by the global ConfirmDialog. */
export interface ConfirmRequest {
  title: string
  body?: string
  confirmLabel?: string
  /** The way out of the dialog; Cancel by default, Keep where the action itself is Cancel. */
  dismissLabel?: string
  /** Destructive actions get a red confirm button. */
  danger?: boolean
  /**
   * An optional note to ask for alongside the confirmation. The dialog's confirm callback receives
   * the trimmed text, or `undefined` when it was left empty.
   */
  note?: { label: string; placeholder?: string }
  onConfirm: (note?: string) => void
}

/**
 * A move that would exceed a WIP limit on a `justify` board: the move is held
 * until the user supplies a reason, rendered by ReasonDialog.
 */
export interface WipPrompt {
  itemId: string
  boardId: string
  laneId: string
  /** The lane whose limit would be exceeded. */
  laneName: string
  limit: number
  /**
   * The place the card was dropped at, when the gesture had one. A drop is a move *and* a
   * position, and the prompt interrupts the gesture: held without this, answering it later
   * landed the card at the end of the lane rather than where it was put.
   */
  index?: number
}

/** A visible refusal when a card cannot move forward out of a cell with unticked exit criteria. */
export interface MoveBlocked {
  /** Fresh per refusal, so a repeated attempt restarts the notice. */
  id: string
  boardId: string
  /** "Email verification was not moved", or the count for a bulk move. */
  headline: string
  /** The domain sentence, e.g. "Backlog has 1 unticked exit criterion." */
  message: string
  /** The unticked criteria of the cell, in order, for the detail line. */
  criteria: string[]
  /** The card a single-card refusal was about; ticking its criterion clears the notice. */
  itemId?: string
}

/** The open card context menu, anchored at a viewport position. */
export interface CardMenuState {
  itemId: string
  x: number
  y: number
  /** The board the card was right-clicked on, when it is a linked band from another board. */
  boardId?: string
}

export interface CommitPickState {
  /** One option being committed; absent for a bulk selection. */
  itemId?: string
  /** A bulk selection of ready options, sent together to one destination. */
  itemIds?: string[]
  boardId: string
  targetFlowId?: string
  held?: { laneId: string; laneName: string; limit: number; message: string }
}

/** What a bulk commit answered: every option landed, or nothing changed and why. */
export type CommitOptionsOutcome =
  | { kind: 'committed'; itemIds: string[]; targetFlowName: string }
  | { kind: 'refused'; itemId: string; message: string; held?: boolean }

/** Whose browser this is: My work reads it. Persisted with the workspace like the users it points into. */
interface WorkspaceIdentity {
  meUserId?: string
}

/**
 * What this person watches, and what has happened to it.
 *
 * `watchedItemIds` and `inboxReadAt` are the demo's record, held in this browser like a saved
 * filter: a static build has no server to keep them. On an instance they are a **cache** — the
 * account owns the watch list and the cursor, and `lib/watch.ts` replaces both from the server.
 * The rows and the count are view data and are never persisted: they are a reading of the outbox,
 * not a second history.
 */
export interface InboxState {
  watchedItemIds: string[]
  /**
   * When this browser started watching each card. A watch shows what happens next; the history
   * before it is not news. An instance keeps the equivalent position on the server.
   */
  watchStartedAt: Record<string, number>
  /** The moment the demo's inbox has been read up to. An instance keeps its cursor on the server. */
  inboxReadAt: number
  inboxRows: InboxRow[]
  inboxUnread: number
}

export type ItemPanelTab = 'overview' | 'comments' | 'hierarchy' | 'history'

export interface ViewState {
  boardId: string
  /** The caller's effective board role per visible board, as the server answered. Never persisted. */
  boardRoles: Record<string, BoardRole>
  selectedItemId: string | null
  /**
   * The board the open drawer's controls act on, when a card was opened from a linked band on
   * another board. Absent falls back to `boardId`.
   */
  itemPanelBoardId?: string
  /**
   * The face of the open drawer. It is view state: another item opens on Overview, while the
   * dependency badge opens Hierarchy with the item's own connections showing.
   */
  panelTab: ItemPanelTab
  /**
   * A card just made wants the drawer's title field once. It is view state: it is consumed when
   * the panel focuses the field, and never persisted.
   */
  titleFocusItemId: string | null
  /** The comment a mention opened, so the drawer can scroll to it and mark it. View state. */
  commentFocusId: string | null
  /** The item just created, so only its card plays the settle entrance once. View state. */
  arrivedItemId: string | null
  search: string
  /** Board design controls (split / add / rename / delete lanes) only show in edit mode. */
  editMode: boolean
  /** Snapshot taken on entering edit mode; Cancel restores it, Save drops it. */
  draft: Draft | null
  /** Snapshot taken on entering Edit objectives; Save commits it, Cancel drops it. */
  objectiveDraft: ObjectiveDraft | null
  /** Show the board settings dialog. */
  showBoardSettings: boolean
  /** Show the management dashboard for the current board (management boards only). */
  showDashboard: boolean
  /** Show the timeline view — the board's initiatives laid out over time. */
  showTimeline: boolean
  /** Show the board's own search view — a reading of this board's live work. */
  showSearch: boolean
  /** The board search's query. The URL carries it (`?view=search&q=…`), so a result view is shareable. */
  boardSearch: string
  /** The objective a portfolio search result (or link) asked to focus; consumed by the Strategy map. */
  objectiveFocusId: string | undefined
  /** Show the Archive view (filed-away items) instead of a board. */
  showArchive: boolean
  /** Show the board workspace — every board in the organisation — instead of a board. */
  showBoards: boolean
  /** Which list the workspace home is showing. View state, named in the URL. */
  homeTab: 'boards' | 'templates'
  /** Workspace Home's reading: type, category and single label selection. View state only. */
  homeBand: BoardBand | 'all'
  homeCategoryId: string | null
  /** Browse archived boards in the current category and band instead of its live boards. */
  homeArchived: boolean
  homeLabelIds: string[]
  /** Show Today — the workspace's daily reading. */
  showToday: boolean
  /** Show Files — the workspace's read-only attachment list. */
  showFiles: boolean
  showAdmin: boolean
  /** The My work drawer open — a left-side panel over whatever surface is in front. */
  showMyWork: boolean
  /** Show the Flow view for the current board — derived, read-only. */
  showMetrics: boolean
  /** Show initiative planning for the current board — derived delivery history and forecasts. */
  showPlanning: boolean
  /** Show the Work map — live initiatives and the people working on them, for a team board. */
  showWorkMap: boolean
  /** Show the board's Discovery flow working view. */
  showDiscovery: boolean
  /** Show the board's read-only End-to-end view. */
  showEndToEnd: boolean
  /** The Planning view's history window, in calendar months, or all recorded history. */
  planningWindow: PlanningWindow
  /** The initiative category the Planning view reads, or null for every category on the board. */
  planningCategoryId: string | null
  /** The Planning view's active section. Part of the place in the URL. */
  planningSection: PlanningSection
  /**
   * The Flow view's window: how many weeks back, or all recorded history. View state, so a board
   * read over a quarter and the same board read over a year are two readings of one dataset.
   */
  flowWindow: FlowWindow
  /**
   * The cards flow the Flow view reads, or `null` for every cards flow on the board. Cleared when
   * another board opens, because a flow id belongs to one board.
   */
  metricsFlowId: string | null
  /**
   * The card type the Flow view reads, or `null` for every type on the board. Like the flow, it is
   * a reading of one board and is cleared when another board opens.
   */
  metricsTypeId: string | null
  /**
   * The Flow view's service-level clock: cycle (after commitment) or lead (from creation). A
   * reading of the same sample, so it is view state rather than workspace data.
   */
  metricsServiceBasis: ServiceBasis
  /** The Flow view's active section. Part of the place in the URL. */
  metricsSection: FlowSection
  /**
   * The Flow view's confidence, in percent. The days are read from it; a custom value is kept as a
   * decimal so a duration the reader typed can round-trip through the URL.
   */
  metricsServiceShare: number
  /**
   * How much of a card each board draws, by board id. A reading choice, not workspace data: two
   * people on one board may choose different levels, and a missing board is `full`.
   */
  boardDetail: Record<string, BoardDetail>
  /** How cards are ordered inside each lane, per board. Missing = Manual order. */
  boardSort: Record<string, CardSort>
  /** Whether lane cards are grouped into sections, per board. Missing = no grouping. */
  boardGrouping: Record<string, CardGrouping>
  /** Board spacing density, per board. Missing = comfortable. */
  boardDensity: Record<string, BoardDensity>
  /**
   * Whether the Connections lens is on, by board id. A browser reading like the Detail level,
   * but deliberately kept outside the persisted workspace slice: a link shared with somebody
   * must not turn their board into a diagram.
   */
  connectionsOn: Record<string, boolean>
  /**
   * The item whose own hierarchy and dependency strings the Connections lens draws, or null for
   * the whole board. It belongs to the open drawer: closing the drawer or changing board clears it,
   * and it is never written down.
   */
  connectionScopeId: string | null
  /**
   * The timeline's semantic time scale (day/week/month/quarter/year). A lens on the board rather
   * than workspace data: it is written into the place (the URL) and never into the vocabulary, so a
   * link is what reproduces it.
   */
  timelineScale: TimelineScale
  /** The timeline's grouping, sort, filters, columns and dependency layer — all view state. */
  timelineFilters: TimelineFilters
  timelineGrouping: TimelineGrouping
  timelineSort: TimelineSort
  timelineShowDependencies: boolean
  timelineConflictsOnly: boolean
  timelineCriticalPath: boolean
  timelineWeekdays: boolean
  timelineColourBy: TimelineColourBy
  timelineColumns: TimelineColumn[]
  timelineGroupState: TimelineGroupState
  timelineManualOrder: string[]
  /**
   * Items opened lately, newest first — the command palette's empty state. View state, and
   * deliberately not persisted: it is about this session, not about the work.
   */
  recentItemIds: string[]
  /**
   * The boards this browser keeps on the home, and the ones it opened lately. Persisted and
   * device-local: a favourite is one person's shortcut, not a fact about the board, so it never
   * travels in the design or vocabulary syncs. A workspace file carries them like saved filters;
   * adopting a server workspace does not, so this browser keeps its own.
   */
  favouriteBoardIds: string[]
  recentBoards: BoardVisit[]
  /** Collapsed top-level columns, keyed by lane id. Persisted. */
  collapsedLanes: Record<string, boolean>
  /** Folded workflow bands, keyed by flow id (or `initiatives:<board>`). View state, not persisted. */
  collapsedWorkflows: Record<string, boolean>
  /** Card filters panel open (a right-side panel, like the item panel). */
  showFilters: boolean
  /** The board activity drawer open. One side panel at a time, like the card and filter drawers. */
  showBoardActivity: boolean
  /** Active card filters applied to the current board. */
  filters: CardFilters
  /**
   * How cards that do not match the filters read: dimmed in place or hidden. A view choice, not
   * workspace data; it starts on Dim so filtering does not erase the board's context.
   */
  filterDisplay: FilterDisplay
  /**
   * Named filter sets the board can re-apply — the one deliberately persisted piece of
   * filter state. Filter *state* is view state; the collection of saved sets is data.
   */
  savedFilters: SavedFilter[]
  /**
   * An external dependency (from the boundary workflow) being inspected; the local
   * cards that wait on it are highlighted on the board. View-only.
   */
  boundaryId: string | null
  /**
   * The card waiting for a parent, if one is. Set from the card's context menu, cleared by
   * picking an initiative, by Escape, or by clicking anything that is not one. The shape
   * `boundaryId` already has: one id in the store and the board reads it. View-only.
   */
  parentPickId: string | null
  /**
   * The initiative waiting for a card, if one is — the same act from the other end. One edge
   * either way, so one mode with a direction rather than two mechanisms. View-only.
   */
  childPickId: string | null
  /**
   * Multi-select group (shift+click on cards). Non-empty hides the item panel
   * and shows the bulk-action bar. View-only.
   */
  multiSelect: string[]
  /** Pending confirmation (destructive actions) — rendered by ConfirmDialog. */
  confirm: ConfirmRequest | null
  /** A move held back by a `justify` WIP limit — rendered by ReasonDialog. */
  wipPrompt: WipPrompt | null
  /** A move refused because the card's cell has unticked exit criteria — rendered as a notice. */
  moveBlocked: MoveBlocked | null
  /** The open card context menu (a topmost layer for Escape/click-away). */
  cardMenu: CardMenuState | null
  /** The commitment destination/reason picker. View-only. */
  commitPick: CommitPickState | null
  /** The open drawer is read-only because it was opened from the End-to-end view. */
  readOnlyPanel: boolean
}
export interface Actions {
  /**
   * Watch or unwatch one item, locally.
   *
   * The store owns the local record; the network half is `lib/watch.ts`, because this action is
   * also how a create, an assignment and a note subscribe the person acting. A manager keeps this
   * synchronous so the control answers at once, and an instance's server is told by the caller that
   * has one to tell.
   */
  setWatching: (itemId: string, watching: boolean) => void
  /** Replace the cache with the account's list — an instance's answer, not a local edit. */
  replaceWatches: (itemIds: string[]) => void
  /** Replace the inbox rows and unread count with a reading of the outbox. */
  replaceInbox: (rows: InboxRow[], unread: number) => void
  /** Rebuild the demo's inbox from the items' histories. No-op on an instance's cached rows. */
  recomputeInbox: () => void
  /** Mark every row read in this browser and move the demo's cursor to now. */
  markInboxReadLocally: () => void
  selectBoard: (id: string) => void
  /** Keep a board on the home, or take it off. This browser's shortcut, not the workspace's. */
  toggleFavouriteBoard: (id: string) => void
  /**
   * Open an item's drawer. Reading an item does not change the board behind it. `boardId` names
   * the board its controls act on when the card was opened from another board's linked band.
   */
  openItem: (id: string | null, boardId?: string, readOnly?: boolean) => void
  /**
   * Open a card, navigating to it: select its board when it is elsewhere, unfold its workflow band
   * and every folded column above its cell, then open the drawer. The board's reveal hook scrolls
   * the card into view after the drawer has taken its room.
   */
  revealItem: (id: string) => void
  /** Fold or unfold a workflow band, by the key `BoardView` gives it. */
  toggleWorkflow: (key: string) => void
  /**
   * Open an item at its dependencies: the drawer's Hierarchy face, and the Connections lens
   * narrowed to that one item. The badge on a card is the door.
   */
  openItemDependencies: (id: string) => void
  /** Choose the open drawer's face. */
  setPanelTab: (tab: ItemPanelTab) => void
  /** Point the drawer at one comment — what a mention in My work asks for. */
  focusComment: (entryId: string | null) => void
  /** Consume the one-shot title focus requested by a newly made card. */
  clearTitleFocus: () => void
  setSearch: (q: string) => void
  /** Set the board search's query, the reading the Search view shows. */
  setBoardSearch: (q: string) => void
  /** Ask the portfolio Strategy map to focus one objective, then clear the request. */
  focusObjective: (id: string | undefined) => void
  /** Open the board search view with a query — the bridge from the global finder. */
  openBoardSearch: (q: string) => void
  beginEdit: () => void
  saveEdit: () => void
  cancelEdit: () => void
  /** Open the portfolio objectives editor with a draft of periods, objectives and key results. */
  beginObjectiveEdit: () => void
  saveObjectiveEdit: () => void
  cancelObjectiveEdit: () => void
  /** The board itself as the active view — a tab, not a toggle: every view flag clears. */
  setBoard: () => void
  /** Go to a view by name — the URL's names, and the one door for all seven. */
  setView: (view: ViewName) => void
  /** Open/close the board settings dialog. */
  toggleBoardSettings: () => void
  setDashboard: (v: boolean) => void
  setTimeline: (v: boolean) => void
  setArchive: (v: boolean) => void
  /** The board's flow metrics — derived from movement history, never stored. */
  setMetrics: (v: boolean) => void
  /** The Flow view's window — a number of weeks, or all recorded history. */
  setFlowWindow: (window: FlowWindow) => void
  /** The Flow view's cards flow, or `null` for all of them. */
  setMetricsFlow: (flowId: string | null) => void
  /** The Flow view's card type, or `null` for every type on the board. */
  setMetricsType: (typeId: string | null) => void
  /** The Flow view's service-level clock: cycle or lead. */
  setMetricsServiceBasis: (basis: ServiceBasis) => void
  /** The Flow view's service-level confidence, in percent. Kept between 1 and 99. */
  setMetricsServiceShare: (share: number) => void
  /** The Flow view's active section, from the section navigation or the URL. */
  setMetricsSection: (section: FlowSection) => void
  /** The board's initiative planning — delivery history and forecasts, derived, never stored. */
  setPlanning: (v: boolean) => void
  /** The team board's read-only Work map — live initiatives and their people, derived. */
  setWorkMap: (v: boolean) => void
  /** The board's Discovery flow working view. */
  setDiscovery: (v: boolean) => void
  /** The board's read-only End-to-end view. */
  setEndToEnd: (v: boolean) => void
  /** The Planning view's window — a number of calendar months, or all history. */
  setPlanningWindow: (window: PlanningWindow) => void
  /** The initiative category the Planning view reads, or null for every category. */
  setPlanningCategory: (categoryId: string | null) => void
  /** The Planning view's active section, from the section navigation or the URL. */
  setPlanningSection: (section: PlanningSection) => void
  /** How much of a card one board draws. Remembered in this browser, per board. */
  setBoardDetail: (boardId: string, detail: BoardDetail) => void
  /** How cards are ordered inside a lane on one board. */
  setBoardSort: (boardId: string, sort: CardSort) => void
  /** Whether cards are grouped into sections inside a lane on one board. */
  setBoardGrouping: (boardId: string, grouping: CardGrouping) => void
  /** How tight one board draws its card padding, headers and gaps. */
  setBoardDensity: (boardId: string, density: BoardDensity) => void
  /** Show or hide every hierarchy and dependency edge on one board. */
  setBoardConnections: (boardId: string, on: boolean) => void
  /** Narrow the Connections lens to one item's strings, or clear it with `null`. */
  setConnectionScope: (id: string | null) => void
  /** The timeline's scale — a lens on the board, kept in the URL rather than in the workspace. */
  setTimelineScale: (scale: TimelineScale) => void
  setTimelineFilters: (filters: TimelineFilters) => void
  setTimelineGrouping: (grouping: TimelineGrouping) => void
  setTimelineSort: (sort: TimelineSort) => void
  setTimelineShowDependencies: (show: boolean) => void
  setTimelineConflictsOnly: (conflictsOnly: boolean) => void
  setTimelineCriticalPath: (on: boolean) => void
  setTimelineWeekdays: (on: boolean) => void
  setTimelineColourBy: (colourBy: TimelineColourBy) => void
  setTimelineColumns: (columns: TimelineColumn[]) => void
  setTimelineGroupState: (groupState: TimelineGroupState) => void
  setTimelineManualOrder: (order: string[]) => void
  toggleBoards: () => void
  setBoards: (v: boolean) => void
  setHomeTab: (tab: 'boards' | 'templates') => void
  setHomeBand: (band: BoardBand | 'all') => void
  setHomeCategory: (categoryId: string | null) => void
  setHomeArchived: (archived: boolean) => void
  setHomeLabelIds: (labelIds: string[]) => void
  toggleHomeLabel: (labelId: string) => void
  clearHomeFilters: () => void
  /** Show or hide Today — the workspace's daily reading. */
  setToday: (v: boolean) => void
  /** Show or hide Files — the workspace's read-only attachment list. */
  setFiles: (v: boolean) => void
  /** The workspace's own administration: copies and storage. Not a board surface. */
  setAdmin: (v: boolean) => void
  /** Toggle the filters side panel (closes the item panel when opening). */
  toggleFilters: () => void
  /** Open/close the board activity drawer. One side panel at a time. */
  toggleBoardActivity: () => void
  setShowBoardActivity: (v: boolean) => void
  /** Add one local board activity event and send it when an instance is there to receive it. */
  appendBoardActivity: (event: BoardActivityEvent, redactItemId?: string) => void
  /** Merge events read from the server, with the server's copy winning a shared id. */
  mergeBoardActivity: (events: BoardActivityEvent[]) => void
  /** Remove a card id from every local event: a deleted card leaves no reference behind. */
  redactBoardActivity: (itemId: string) => void
  /** Merge a patch into the active card filters. */
  setFilters: (patch: Partial<CardFilters>) => void
  /** Read non-matching cards dimmed or hide them. */
  setFilterDisplay: (display: FilterDisplay) => void
  /** Save the active filters as a named set; `text` overrides the live text (the Search query). */
  saveFilter: (name: string, text?: string) => void
  /** Replace a saved filter's filters with the active ones, keeping its name, id and board. */
  updateSavedFilter: (id: string, text?: string) => void
  /** Apply a saved filter set in full — it replaces whatever is active. */
  applySavedFilter: (id: string) => void
  /**
   * Adopt a self-contained view snapshot (a shared link): its filters, detail, sort, grouping,
   * density and filter mode, all at once. In Search its text becomes the query.
   */
  applyViewSnapshot: (snapshot: ViewSnapshot) => void
  /** Forget a saved filter set. */
  removeSavedFilter: (id: string) => void
  /** Add/remove a card type from the type filter. */
  toggleFilterType: (typeId: string) => void
  clearFilters: () => void
  /** Select/clear the boundary-lane external dependency to highlight its local dependents. */
  toggleBoundary: (id: string) => void

  /** Shift+click a card: add/remove it from the multi-select group (seeding from the open card). */
  toggleMultiSelect: (id: string) => void
  clearMultiSelect: () => void
  /** Bulk actions over the multi-select group. */
  /**
   * Move a selection of cards into one lane, as a block, in the order given.
   *
   * The moves go through `moveCard`'s rule — WIP included — before anything is written, so a
   * group that would breach a lane is refused as a whole rather than half-applied. `index` is
   * where the block starts among the cards that stay; absent means the end of the lane.
   */
  moveCardsToLane: (itemIds: string[], laneId: string, index?: number, boardId?: string) => boolean
  setItemsType: (itemIds: string[], typeId: string) => void
  /** Set or clear priority across a selection. */
  setItemsPriority: (itemIds: string[], priority: Item['priority']) => void
  /** Add a tag defined on the board to every listed item, once each. */
  addItemsTag: (boardId: string, itemIds: string[], tagId: string) => void
  /** Remove every tag from the listed items. */
  clearItemsTags: (itemIds: string[]) => void
  /**
   * Add an **existing** person to an item. A person is named by id, and an id the directory does
   * not hold is refused: an item does not mint people, and an invitation is the way in.
   */
  addAssignee: (itemId: string, userId: string) => void
  /** Add an existing person, by id, to every listed item. */
  addItemsAssignee: (itemIds: string[], userId: string) => void
  /** Clear every assignee on the listed items. */
  clearItemsAssignees: (itemIds: string[]) => void
  /** Remove one assignee (by user id) from every listed item. */
  removeItemsAssignee: (itemIds: string[], userId: string) => void
  setItemsTargetStart: (itemIds: string[], date: string | undefined) => boolean
  setItemsTargetEnd: (itemIds: string[], date: string | undefined) => boolean
  /** Set or clear the one-day promise on every listed item. */
  setItemsDueDate: (itemIds: string[], date: string | undefined) => void
  /**
   * When this one piece of work is due — one day, and a promise; empty clears it.
   *
   * Refused for an id the workspace does not hold and for a filed-away item, because the archive is
   * read-only: restoring is the way back to editing it. The edit is written to the item's log like
   * every other field worth keeping in a history, and it changes nothing about status, rollup, WIP
   * or a dependency — a deadline is a date, not a state.
   */
  setDueDate: (itemId: string, date: string | undefined) => void
  /**
   * The external link on a card: a label and an address, or neither.
   *
   * An empty address clears both — a label with nowhere to go is not a link. Only `http`/`https`
   * are written; anything else is refused and answers `false`, so the panel can say why rather than
   * store something a reader would press. A filed-away item is refused like every other edit, and
   * the change is one log line naming the label, not one per field.
   */
  setExternalLink: (itemId: string, label: string, url: string) => boolean
  /** Block every listed item (an optional reason, recorded in each item's log). */
  blockItems: (itemIds: string[], reason?: string) => void
  unblockItems: (itemIds: string[], note?: string) => void
  archiveItems: (itemIds: string[], note?: string) => void
  deleteItems: (itemIds: string[]) => void

  /** Ask the user to confirm a destructive action (a styled in-app modal). */
  askConfirm: (request: ConfirmRequest) => void
  closeConfirm: () => void
  /** Supply a reason for a held-back WIP move, or drop it. */
  confirmWipPrompt: (reason: string) => void
  cancelWipPrompt: () => void
  /** Dismiss the visible notice about a move refused by exit criteria. */
  dismissMoveBlocked: () => void
  /** Open/close the card context menu. `boardId` scopes it to a linked band's source board. */
  openCardMenu: (itemId: string, x: number, y: number, boardId?: string) => void
  closeCardMenu: () => void
  openCommitPicker: (itemId: string, boardId: string) => void
  /** Open the delivery destination picker for a whole selection of ready options. */
  openCommitPickerFor: (itemIds: string[], boardId: string) => void
  closeCommitPicker: () => void

  addObjective: (title: string, periodId: string) => string | undefined
  updateObjective: (id: string, patch: Partial<Objective>) => void
  /** Move an objective one place earlier or later among the objectives of its own period. */
  moveObjective: (id: string, direction: -1 | 1) => void
  /** Reassign an objective to another period, placing it last among that period's objectives. */
  moveObjectiveToPeriod: (id: string, periodId: string) => void
  /** Copy an objective and its key results into another period, returning the new objective's id. */
  copyObjectiveToPeriod: (id: string, periodId: string) => string | undefined
  removeObjective: (id: string) => void
  /** A new period, refused when the name is already taken (two periods called Q4 are one period). */
  addPeriod: (name: string, start?: string, end?: string) => string | undefined
  updatePeriod: (id: string, patch: Partial<Period>) => void
  /** Removes a period only while no objective is committed for it — an objective never loses its window. */
  removePeriod: (id: string) => void
  addKeyResult: (objectiveId: string, title: string) => void
  updateKeyResult: (id: string, patch: Partial<KeyResult>) => void
  removeKeyResult: (id: string) => void
  /** Link a board's workflow under another board (aggregation). Refused on a duplicate or cycle. */
  addLinkedWorkflow: (parentId: string, boardId: string, flowId: string) => void
  removeLinkedWorkflow: (parentId: string, boardId: string, flowId: string) => void
  /** Link a board's initiatives flow under another board. */
  addLinkedBoard: (parentId: string, childId: string) => void
  /** Unlink every workflow of one board from another. */
  removeLinkedBoard: (parentId: string, childId: string) => void
  /** Open or close the My work drawer. It does not change the surface in front. */
  setMyWork: (v: boolean) => void
  /** Whose work My work shows (undefined until the person picks themselves). */
  setUser: (id: string | undefined) => void
  setBoardRoles: (roles: Record<string, BoardRole>) => void
  resetDemo: () => void
  /**
   * Replace the workspace with an imported one; validated at the picker, trusted, migrated and
   * whitelisted here. A file with no boards is refused unless the caller says it means it: an
   * account's empty workspace is a real answer, and a file with nothing in it is not a workspace.
   */
  importWorkspace: (state: Record<string, unknown>, version: number, options?: { allowEmpty?: boolean }) => void
  /** Begin from an empty workspace, with the app's own vocabulary and nothing else. */
  startEmptyWorkspace: () => void

  addIssueType: (name: string, color: string, icon?: string) => string
  updateIssueType: (id: string, patch: Partial<IssueType>) => void
  removeIssueType: (id: string) => void

  addBoardCategory: (name: string) => string | undefined
  renameBoardCategory: (id: string, name: string) => boolean
  removeBoardCategory: (id: string) => void
  setBoardCategory: (boardId: string, categoryId: string | undefined) => boolean
  addBoardLabel: (name: string, color: string) => string | undefined
  updateBoardLabel: (id: string, patch: Partial<Pick<BoardLabel, 'name' | 'color'>>) => boolean
  removeBoardLabel: (id: string) => void
  setBoardLabels: (boardId: string, labelIds: string[]) => boolean

  /**
   * Create a board, and return its id. `open` (the default) switches to it — in edit mode when the
   * board has a design to shape; `false` leaves the reader where they are, and the caller can open
   * it with the normal navigation. `templateId` supplies the design — otherwise the standard typed
   * columns — and is applied only to a team or program board, the kinds with a design of their
   * own.
   */
  addBoard: (name: string, band?: BoardBand, open?: boolean, templateId?: string) => string
  /**
   * Add one board from an import plan, as a single update. The plan is already parsed and mapped;
   * this creates the flows, lanes, tags, people, cards, placements and parent edges together and
   * returns the new board's id. It never replaces another board.
   */
  importBoard: (plan: ImportPlan) => string
  /**
   * Save a board's *design* as a reusable template: its lane tree, card types and WIP
   * policy. Its items, placements and linked boards are deliberately left behind.
   */
  saveBoardAsTemplate: (boardId: string, name?: string) => void
  /**
   * Start a template from scratch: a name and the board type of the boards it will
   * create (team or program). It begins as the standard typed columns; save a board as a template
   * to capture a richer design. Answers the new template's id so the caller can open it.
   */
  newBoardTemplate: (name: string, band: BoardBand) => string | undefined
  removeBoardTemplate: (id: string) => void
  renameBoardTemplate: (id: string, name: string) => void
  duplicateBoardTemplate: (id: string) => string | undefined
  /**
   * Write a template's lanes back after an edit. The lane logic itself is pure and lives
   * in the domain (`templateSplitLane`, `templateAddLane`, …); this stores the result.
   */
  setTemplateLanes: (templateId: string, lanes: TemplateLane[]) => void
  /**
   * Write a template's design back — its flows, its lanes, or both. The flow logic is the
   * domain's (`templateAddFlow`, `templateRenameFlow`, `templateMoveFlow`, `templateRemoveFlow`).
   */
  setTemplateDesign: (templateId: string, patch: { flows?: TemplateFlow[]; lanes?: TemplateLane[] }) => void
  /**
   * Replace a template whole, as the editor's **Save** does. The design is normalised — the
   * initiatives flow fixed at the top — and a band a template cannot describe is left as it was.
   */
  replaceBoardTemplate: (template: BoardTemplate) => void
  /** Change a template's settings — its board type, card types, default type, WIP policy. */
  updateBoardTemplate: (id: string, patch: Partial<Omit<BoardTemplate, 'id' | 'lanes'>>) => void
  removeBoard: (id: string) => void
  /**
   * Retire a board without destroying it: hidden from the picker, the workspace's list and
   * the aggregation bands, while its lanes, items, placements and edges are untouched.
   */
  archiveBoard: (id: string) => void
  unarchiveBoard: (id: string) => void
  /**
   * Deep-copy a board's design — its lanes, settings and links — with fresh ids. Its work
   * is deliberately left behind: items live in placements, and copying them would copy the
   * work itself. The copy lands in the list without switching to it, as a new board does.
   */
  duplicateBoard: (boardId: string, name?: string) => void
  renameBoard: (id: string, name: string) => void
  /** Write the board's own description. */
  setBoardDescription: (id: string, description: string) => void
  /**
   * A board's type is fixed when it is made — it decides which surfaces the board has and
   * where its initiatives roll up, so changing it on a board that already holds work would hide
   * that work rather than move it. Refused here as well as in the settings panel and on the
   * server: a stale tab or a queued design cannot talk its way past the rule. Answers false.
   */
  setBoardBand: (id: string, band: BoardBand) => boolean
  setBoardDefaultCardType: (id: string, typeId: string | undefined) => void
  /**
   * Move a selection to another board. It lands in that board's default drop column — the same
   * cell a new card would go to, which is what that setting is for.
   */
  moveCardsToBoard: (itemIds: string[], boardId: string, sourceBoardId?: string) => void
  /** The cell new cards land in, and where a card moved onto this board lands. */
  setBoardDefaultDropLane: (id: string, laneId: string | undefined) => void
  /** Set which card types are allowed on a board (empty = every card type). */
  setBoardWipEnforcement: (id: string, mode: 'visualize' | 'justify' | 'block') => void

  /**
   * Give a board another cards flow: its own four typed columns, its own name, after the ones it
   * has. Answers the new flow's id, or `undefined` on a board that makes no cards.
   */
  addCardsFlow: (name?: string) => string | undefined
  /**
   * Copy a cards flow's columns and description, with "Copy" appended to its name. Its cards stay
   * in the source; the copy is an empty design.
   */
  copyCardsFlow: (flowId: string) => string | undefined
  /** Name a flow. Empty is refused; a team board may name its initiatives flow too. */
  renameFlow: (flowId: string, name: string) => boolean
  /**
   * What this workflow is for, in the board's own words — or empty for no line at all. A
   * description is design, but it is not naming: the initiatives flow may carry one too.
   */
  setFlowDescription: (flowId: string, description: string) => void
  /** Choose a workflow’s own colour, from the vocabulary presets. */
  setFlowColor: (flowId: string, color: string) => void
  /** Choose or clear a workflow’s icon, from the curated set. */
  setFlowIcon: (flowId: string, icon: string | undefined) => void
  /** Move a cards flow within the strip (delta -1 = left, +1 = right). */
  moveFlow: (flowId: string, delta: number) => boolean
  /**
   * Remove a cards flow and its lanes. Refused for the last one and for one that still holds a
   * card — moving or discarding those cards is a person's decision, not a side effect.
   */
  removeFlow: (flowId: string) => boolean

  /**
   * Make a card and place it. `parentId` rolls it up to an initiative as part of the same act —
   * a child is created with its lineage, not created and then re-parented.
   */
  addCard: (input: { boardId: string; typeId: string; laneId: string; title: string; parentId?: string }) => void
  /**
   * Turn one card into an initiative on the board it is placed on.
   *
   * The item itself is converted — never copied — so its id, people, tags, links, dependencies,
   * parent and history all survive; it wears the reserved Initiative type, and the type label it
   * gives up is named in its history. Its placement leaves the cards flow for the initiatives
   * section of the same stage, in the same write. One card at a time, because each conversion has
   * its own section to land in and its own old type to record. Answers whether it happened.
   */
  promoteToInitiative: (itemId: string) => boolean
  /** Commit a discovery option into one own delivery flow. */
  commitOption: (itemId: string, boardId: string, targetFlowId?: string, reason?: string) => CommitOutcome
  /** Commit a whole selection of Ready to commit options into one delivery flow, all or nothing. */
  commitOptions: (itemIds: string[], boardId: string, targetFlowId?: string) => CommitOptionsOutcome
  /**
   * Give an initiative its category — or `undefined` for None. Refused for anything that is not an
   * initiative, and for an id no board defines: the rule is the model's, not the panel's.
   */
  setInitiativeCategory: (itemId: string, categoryId: string | undefined) => void
  /** The same for a whole selection — a category is set on whatever in it is an initiative. */
  setItemsCategory: (itemIds: string[], categoryId: string | undefined) => void
  /** A board's own vocabulary for its initiatives. None is not an entry here — it is absence. */
  addInitiativeCategory: (boardId: string, name: string, color: string, icon?: string) => void
  updateInitiativeCategory: (boardId: string, id: string, patch: Partial<InitiativeCategory>) => void
  /**
   * Remove a category. **Refused while any initiative still carries it** — refused rather than
   * corrected, never a silent blanking; the settings panel says how many carry it and disables
   * the control.
   */
  removeInitiativeCategory: (boardId: string, id: string) => void
  /**
   * Add or remove one of a board's tags on an item — a card or an initiative alike. Adding is
   * refused for a tag that board does not define; removing is always allowed, so an item can
   * always be cleared even if its tag is long gone.
   */
  toggleItemTag: (boardId: string, itemId: string, tagId: string) => void
  /** A board's own tags. */
  addTag: (boardId: string, name: string, color: string, icon?: string) => string | undefined
  updateTag: (boardId: string, id: string, patch: Partial<Tag>) => void
  /** Refused while any item still carries it, and the settings say how many do. */
  removeTag: (boardId: string, id: string) => void
  /**
   * Build the load-test board (see `stressBoard`) and open it. Asking again *replaces* it, so the
   * size can be changed without piling boards up, and everything it made is recognised by the
   * `stress-` prefix it carries — a real board is never touched, and Reset removes it with
   * everything else.
   */
  addStressBoard: (cards: number) => Promise<void>
  /**
   * Copy a card: the same shape, none of the original's commitments. The copy carries the
   * title, type, description and a fresh checklist (new entry ids, nothing ticked) —
   * never assignees, dates, priority, blocking, resolvedAt, a parent or links.
   *
   * A copy lands where the original sits, so it needs a cell: copying an item that has no
   * placement on the current board creates nothing and answers `undefined`, and the caller
   * says why rather than the copy landing somewhere nobody chose.
   */
  duplicateCard: (itemId: string, boardId?: string) => string | undefined
  /**
   * Move a card between lanes — the one seam a board's WIP policy can intercept, because every
   * path into a lane goes through it: a drop, the card menu, the bulk bar.
   *
   * It answers whether the card is now in `laneId`. `true` when it moved, and when it was
   * already there — nothing to do, but that is the caller's business and not the policy's.
   * `false` when the move did not happen: a `block` limit refused it, or a `justify` limit held
   * it until a reason arrives (`wipPrompt`). A caller that also has a position to write must
   * write nothing on `false` — a drop that wrote it anyway landed the card the policy had just
   * stopped, with no reason recorded and nothing to answer.
   *
   * `opts.index` is the place the gesture offered: a move lands there directly, and a held move
   * keeps it so answering the prompt still lands the card where it was dropped.
   */
  moveCard: (
    itemId: string,
    boardId: string,
    laneId: string,
    opts?: { reason?: string; index?: number },
  ) => boolean
  /**
   * Move an initiative between the cells of its section. The section itself is
   * derived from the work below, so a move that would cross it is refused — only
   * the arrangement within a section is the user's to set.
   */
  moveInitiative: (itemId: string, boardId: string, laneId: string) => void
  /** Land an initiative at a position in a cell — a rank within the cell, like a card's. */
  moveInitiativeToIndex: (itemId: string, boardId: string, laneId: string, index: number) => void
  /** Move a card one place up or down within its lane (delta -1 = up). */
  reorderCard: (itemId: string, delta: number) => void
  /** Land a card at a position in a lane, counting the cards already there. */
  moveCardToIndex: (itemId: string, boardId: string, laneId: string, index: number) => void
  setItemFields: (id: string, patch: Partial<Item>) => boolean
  /**
   * The timeline's scheduling door: one date patch or an atomic batch of them. Every target is
   * validated, permission-checked, archive-checked and lease-checked before anything is written;
   * a refusal leaves every bar where it was and says why. Accepted changes log each item through
   * the normal field-edit history and enter the ordinary sync/offline queue.
   */
  setSchedule: (changes: Array<{ id: string; patch: SchedulePatch }>) => boolean
  /**
   * Ticks one exit criterion on a card, or unticks it. The tick stays on the card when it leaves
   * the cell. Refused for a filed-away card and for a criterion no cell lists (unticking is always allowed).
   */
  toggleCriterionCheck: (itemId: string, criterionId: string) => void

  /** Checklist inside a card — sub-tasks (never schedulable, never WIP). */
  addChecklistItem: (itemId: string, text: string) => void
  toggleChecklistItem: (itemId: string, entryId: string) => void
  /** Reorder a checklist entry within its card (delta -1 = up, +1 = down). */
  moveChecklistItem: (itemId: string, entryId: string, delta: number) => void
  removeChecklistItem: (itemId: string, entryId: string) => void

  splitLane: (laneId: string, orientation: SplitOrientation, count?: number) => void
  addLane: (parentId: string) => void
  /** Insert a new sibling lane immediately after this one. */
  insertLaneAfter: (laneId: string) => void
  /** Duplicate a lane and its whole sub-lane subtree (cards are not copied). */
  duplicateLane: (laneId: string) => void
  toggleCollapse: (laneId: string) => void
  /** Reorder a lane within its parent (delta -1 = left/up, +1 = right/down). */
  moveLane: (laneId: string, delta: number) => void
  setLaneOrientation: (laneId: string, orientation: SplitOrientation) => void
  /** Remove a sub-lane. Answers whether it went: a cards lane with work in it does not. */
  removeLane: (laneId: string) => boolean
  renameLane: (laneId: string, name: string) => void
  setLaneWip: (laneId: string, wipLimit: number | undefined) => void
  /** Set a lane's policy text (entry/exit rules). */
  setLaneDescription: (laneId: string, description: string | undefined) => void
  /**
   * Sets what a card meets before it leaves a cell: at most 50, a blank text dropped, a text cut to
   * 2,000 characters. An empty list clears them. Ticks on the cards stay as they are.
   */
  setLaneExitCriteria: (laneId: string, criteria: ExitCriterion[]) => void
  /**
   * Mark a cards-flow lane Queue or Active. Refused on the initiatives flow, whose lanes
   * arrange initiatives rather than deliver work — the same hiding the WIP limit gets there.
   */
  setLaneKind: (laneId: string, kind: LaneKind) => void

  setParent: (childId: string, parentId: string | null) => void
  /**
   * The same for a whole selection, in one write. `false` when the rule refuses any of it — and
   * nothing is written then, so a refused gesture changes no item.
   */
  setParents: (itemIds: string[], parentId: string) => boolean
  /** The card waiting for a parent, if one is. See `parentPickId` in the view state. */
  startParentPick: (itemId: string) => void
  cancelParentPick: () => void
  /** The initiative waiting for a card, if one is. See `childPickId` in the view state. */
  startChildPick: (itemId: string) => void
  cancelChildPick: () => void
  /**
   * A card's checklist — its sub-tasks. They are not work of their own: no placement, no WIP,
   * no status beyond ticked. An initiative has children instead, and they are items.
   */
  addChecklistEntry: (itemId: string, text: string) => void
  /** Rename an entry. Clearing the text removes it. */
  setChecklistEntryText: (itemId: string, entryId: string, text: string) => void
  toggleChecklistEntry: (itemId: string, entryId: string) => void
  setChecklistEntryAssignee: (itemId: string, entryId: string, personId: string | undefined) => void
  setChecklistEntryDue: (itemId: string, entryId: string, day: string | undefined) => void
  removeChecklistEntry: (itemId: string, entryId: string) => void
  /** Create a team-level initiative on a team board, linked (as a child) to a management initiative. */
  linkTeamInitiative: (parentId: string, boardId: string, title: string) => void

  /** Link two items: `dependentId` depends on `dependencyId`. Immediate — no approval step.
   *  Answers whether the link was made; a self-link, a link along the decomposition or one that
   *  would close a loop is refused without writing. */
  addDependency: (dependencyId: string, dependentId: string, reason?: string) => boolean
  /** Remove a dependency link. Both directions are in the dependent's own history. */
  removeDependency: (dependencyId: string, dependentId: string) => void
  setAttribution: (itemId: string, objectiveId: string, on: boolean) => void

  /** Explicitly block/unblock an item — a status independent of any link. */
  blockItem: (itemId: string, reason?: string) => void
  unblockItem: (itemId: string, note?: string) => void
  /**
   * Leave a note on an item, with the people it mentions as ids. A mention is part of the note;
   * there is no reply or thread. The ids are deduplicated and omitted when there are none.
   */
  addLogNote: (itemId: string, note: string, mentions?: string[]) => void
  /**
   * Keep history a read answered with, without writing it to the server.
   *
   * The drawer asks for a card's pages and search asks for notes; both are reads, so neither is a
   * change and neither takes a revision. Entries are keyed by id, so asking the same page twice
   * adds nothing. In a static deployment this is never called: the card already carries its log.
   */
  recordHistory: (itemId: string, entries: ItemLogEntry[]) => void
  /**
   * Record a free-text edit once the person has finished typing it. The panel calls this on
   * blur: a title is typed a letter at a time, and a history of every keystroke is not a
   * history. `before` is what the field held when it was focused.
   */
  logTextEdit: (itemId: string, field: 'title' | 'description', before: string) => void

  /** File an item away (cascades to its whole subtree); stays searchable and in links. */
  archiveItem: (itemId: string, note?: string) => void
  unarchiveItem: (itemId: string) => void
  /**
   * File finished work that has sat long enough: a week after it was done, always. The age is the
   * product's constant (`AUTO_ARCHIVE_DAYS`), not a workspace setting, so there is nothing to pass.
   */
  runAutoArchive: () => void
  /** Delete a card and every relationship it participates in. */
  deleteItem: (itemId: string) => void
}

export type Store = FlowState & WorkspaceIdentity & ViewState & InboxState & Actions

quarantineUnreadable({ build: PERSIST_VERSION, minKnown: MIN_MIGRATABLE_VERSION })

/**
 * Take another tab's workspace. Used by the tab channel; the persist write it causes is suppressed
 * by the channel, so adopting a change does not echo it back as a new one.
 */
export function adoptWorkspace(state: Record<string, unknown>): void {
  useStore.setState(state as Partial<Store>)
}

/** A copy of a filter set that never aliases live arrays, with trimmed text. */
function snapshotFilters(f: CardFilters): CardFilters {
  return {
    ...f,
    text: f.text?.trim() || undefined,
    typeIds: [...f.typeIds],
    assigneeIds: [...f.assigneeIds],
    priorities: [...f.priorities],
    tagIds: [...f.tagIds],
  }
}

/** Whether a board is archived, and therefore read-only for every write. */
function boardLocked(state: Pick<Store, 'boards'>, boardId: string | undefined): boolean {
  return Boolean(state.boards.find((board) => board.id === boardId)?.archived)
}

/** Whether an item sits on any archived board, and is therefore read-only. */
function itemLocked(state: Pick<Store, 'boards' | 'placements'>, itemId: string): boolean {
  return itemOnArchivedBoard(state.boards, state.placements, itemId)
}

function lockedBoardOfFlow(state: Pick<Store, 'boards' | 'flows'>, flowId: string): boolean {
  return boardLocked(state, state.flows.find((flow) => flow.id === flowId)?.boardId)
}

function lockedBoardOfLane(state: Pick<Store, 'boards' | 'lanes'>, laneId: string): boolean {
  return boardLocked(state, state.lanes.find((lane) => lane.id === laneId)?.boardId)
}

let arrivedTimer: ReturnType<typeof setTimeout> | undefined

/** Mark a newly created item for the one-shot settle entrance, then let the flag drop. */
function noteItemArrival(id: string, set: (state: Pick<ViewState, 'arrivedItemId'>) => void, get: () => Store): void {
  if (arrivedTimer !== undefined) clearTimeout(arrivedTimer)
  set({ arrivedItemId: id })
  arrivedTimer = setTimeout(() => {
    if (get().arrivedItemId === id) set({ arrivedItemId: null })
  }, 320)
}

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...createSeed(),
      ...initialView,
      ...initialInbox,

      setWatching: (itemId, watching) => {
        const state = get()
        // A watch points at a card: an id this workspace does not hold is not one.
        if (!state.items.some((item) => item.id === itemId)) return
        const watchingNow = state.watchedItemIds.includes(itemId)
        if (watchingNow === watching) return
        set({
          watchedItemIds: watching
            ? [...state.watchedItemIds, itemId]
            : state.watchedItemIds.filter((id) => id !== itemId),
          watchStartedAt: watching
            ? { ...state.watchStartedAt, [itemId]: Date.now() }
            : Object.fromEntries(Object.entries(state.watchStartedAt).filter(([id]) => id !== itemId)),
        })
      },
      replaceWatches: (itemIds) => {
        const ids = [...new Set(itemIds.filter((id): id is string => typeof id === 'string' && id.length > 0))]
        set({ watchedItemIds: ids })
      },
      replaceInbox: (rows, unread) => set({ inboxRows: rows, inboxUnread: Math.max(0, unread) }),
      recomputeInbox: () => {
        const state = get()
        const rows = demoInboxRows({
          items: state.items,
          users: state.users,
          boards: state.boards,
          lanes: state.lanes,
          watchedItemIds: state.watchedItemIds,
          watchStartedAt: state.watchStartedAt,
          readAt: state.inboxReadAt,
          ...(state.meUserId ? { userId: state.meUserId } : {}),
        })
        set({ inboxRows: rows, inboxUnread: rows.filter((row) => !row.read).length })
      },
      markInboxReadLocally: () => {
        set({
          inboxReadAt: Date.now(),
          inboxRows: get().inboxRows.map((row) => ({ ...row, read: true })),
          inboxUnread: 0,
        })
      },
      selectBoard: (boardId) => {
        const state = get()
        // A board design is an unsaved draft of the board's own structure. Opening another board
        // would leave that draft behind without saying so, so the one door every switcher uses
        // refuses until the design is saved or cancelled.
        if (state.editMode || state.objectiveDraft) {
          announce('Save or cancel first.')
          return
        }
        // Objectives are a portfolio board's own surface, so opening another board leaves it.
        set({
          boardId,
          selectedItemId: null,
          objectiveFocusId: undefined,
          itemPanelBoardId: undefined,
          titleFocusItemId: null,
          filters: NO_FILTERS,
          boardSearch: '',
          showDashboard: false,
          showTimeline: false,
          showArchive: false,
          showBoards: false,
          showToday: false,
          showFiles: false,
          showAdmin: false,
          showMetrics: false,
          showPlanning: false,
          showWorkMap: false, showDiscovery: false, showEndToEnd: false,
          showBoardActivity: false,
          showSearch: false,
          metricsFlowId: null,
          metricsTypeId: null,
          planningCategoryId: null,
          metricsServiceBasis: DEFAULT_SERVICE_BASIS,
          metricsServiceShare: DEFAULT_SERVICE_SHARE,
          timelineGroupState: {},
          timelineManualOrder: [],
          boundaryId: null,
          connectionScopeId: null,
          moveBlocked: null,
          // A lens is off whenever a board is loaded: it is a reading asked for now, not a
          // preference that follows the person from their last visit.
          connectionsOn: {},
          multiSelect: [],
          cardMenu: null,
          // Opening a board is what the recent list means. Only a board that is here is a visit:
          // a URL naming a deleted board is not a place the person went.
          ...(state.boards.some((b) => b.id === boardId)
            ? { recentBoards: noteVisit(state.recentBoards, boardId, Date.now()) }
            : {}),
        })
      },
      toggleFavouriteBoard: (boardId) => {
        const state = get()
        // A board that is not here is not a shortcut: both sections only show boards this browser
        // can open.
        if (!state.boards.some((board) => board.id === boardId)) return
        set({ favouriteBoardIds: toggleFavourite(state.favouriteBoardIds, boardId) })
      },
      revealItem: (itemId) => {
        const state = get()
        const placement =
          state.placements.find((p) => p.itemId === itemId && p.boardId === state.boardId) ??
          state.placements.find((p) => p.itemId === itemId)
        const lane = placement ? state.lanes.find((l) => l.id === placement.laneId) : undefined
        // A filed-away child has no cell to reveal: open it, and let the drawer say it is archived.
        if (!placement || !lane) {
          get().openItem(itemId)
          return
        }
        if (placement.boardId !== state.boardId) {
          if (state.editMode) {
            // A board design is an unsaved draft; switching is refused by the one board door.
            get().openItem(itemId)
            return
          }
          get().selectBoard(placement.boardId)
        }
        const now = get()
        const collapsedLanes = { ...now.collapsedLanes }
        // The cell and every container above it: fold a split column and its section's ancestor,
        // and opening the card is a request to see it, not to hunt for the unfolded one.
        for (const folded of [lane, ...ancestorsOf(now.lanes, lane.id)]) collapsedLanes[folded.id] = false
        const flow = now.flows.find((f) => f.id === lane.flowId)
        const workflowKey = flow?.kind === 'initiatives' ? `initiatives:${placement.boardId}` : lane.flowId
        set({
          collapsedLanes,
          collapsedWorkflows: { ...now.collapsedWorkflows, [workflowKey]: false },
        })
        get().openItem(itemId)
      },

      toggleWorkflow: (key) =>
        set({
          collapsedWorkflows: { ...get().collapsedWorkflows, [key]: !get().collapsedWorkflows[key] },
        }),

      openItem: (selectedItemId, boardId, readOnly = false) => {
        const s = get()
        set({
          selectedItemId,
          // End-to-end is a read-only composition, including when a link opens it with an item.
          readOnlyPanel: Boolean(selectedItemId) && (readOnly || s.showEndToEnd),
          itemPanelBoardId: selectedItemId ? boardId : undefined,
          // Every door opens on the same face unless it says otherwise; the dependency badge is
          // the one that asks for Hierarchy below.
          panelTab: 'overview',
          // A focus request belongs to the card that asked for it; opening another card ends it.
          titleFocusItemId: null,
          commentFocusId: null,
          multiSelect: [],
          moveBlocked: null,
          // An item's own connections belong to its open drawer; opening another item or closing
          // the drawer ends that reading, the same way it ends the boundary focus below.
          connectionScopeId: null,
          // Opening or closing a card ends the boundary lens. It is a highlight of *one*
          // relationship, and a card's own panel is the next focus — leaving the board dimmed
          // behind the drawer would say two things at once.
          boundaryId: null,
          ...(selectedItemId
            ? {
                showFilters: false,
                showBoardActivity: false,
                // Opening a card is what "recently" means: the list is the order cards were
                // opened in, and re-opening one moves it back to the front rather than doubling it.
                recentItemIds: [selectedItemId, ...s.recentItemIds.filter((id) => id !== selectedItemId)].slice(0, 8),
              }
            : {}),
        })
      },
      clearTitleFocus: () => set({ titleFocusItemId: null }),
      setPanelTab: (panelTab) => set({ panelTab }),
      focusComment: (commentFocusId) => set({ commentFocusId }),
      openItemDependencies: (itemId) => {
        const state = get()
        // An initiative's hierarchy and connections are a lens over the cards around it. Its badge
        // scopes that lens and leaves the drawer closed so the reader can see the hierarchy; the
        // same press again clears the scope.
        if (isInitiativeItem(state.items.find((item) => item.id === itemId), state.issueTypes)) {
          if (state.connectionScopeId === itemId) {
            set({ connectionScopeId: null })
            return
          }
          if (state.selectedItemId !== null) get().openItem(null)
          set({ connectionScopeId: itemId, boundaryId: null })
          return
        }
        // The badge is a toggle: the same card, already open on its scoped connections, closes
        // both the reading and the drawer. That is the second press a reader expects from a door
        // that is also a lens, and it leaves the board's own lens alone.
        if (state.selectedItemId === itemId && state.connectionScopeId === itemId) {
          get().openItem(null)
          return
        }
        // The drawer opens through the one door, then says which face and which reading it was
        // asked for. `openItem` has already cleared the old scope; this is the new one.
        get().openItem(itemId)
        set({ panelTab: 'hierarchy', connectionScopeId: itemId })
      },
      setSearch: (search) => set({ search }),
      setBoardSearch: (boardSearch) => set({ boardSearch }),
      focusObjective: (objectiveFocusId) => set({ objectiveFocusId }),
      openBoardSearch: (q) =>
        set({
          showSearch: true,
          boardSearch: q,
          filters: NO_FILTERS,
          showDashboard: false,
          showTimeline: false,
          showArchive: false,
          showBoards: false,
          showToday: false,
          showFiles: false,
          showAdmin: false,
          showMetrics: false,
          showPlanning: false,
          showWorkMap: false, showDiscovery: false, showEndToEnd: false,
          showBoardActivity: false,
          selectedItemId: null,
        }),
      toggleFilters: () => {
        const show = !get().showFilters
        // The cards drawer, filter and activity panels replace each other. My work is a second
        // sidebar and stays where it is.
        set({ showFilters: show, ...(show ? { selectedItemId: null, showBoardActivity: false } : {}) })
      },
      toggleBoardActivity: () => {
        const show = !get().showBoardActivity
        // The cards drawer, filter and activity panels replace each other; My work stays.
        set({ showBoardActivity: show, ...(show ? { selectedItemId: null, showFilters: false } : {}) })
      },
      setShowBoardActivity: (v) =>
        set({ showBoardActivity: v, ...(v ? { selectedItemId: null, showFilters: false } : {}) }),
      appendBoardActivity: (event, redactItemId) => {
        // Typing is many accepted writes; one card edit should be one row. Coalesce a card update
        // with the previous update for the same card, board and actor inside a short window, keeping
        // the event's id so a server retry updates the same row.
        const { next, written } = mergeBoardActivity(get().boardActivity ?? [], event)
        set({ boardActivity: next })
        void postBoardActivity(written, redactItemId)
      },
      mergeBoardActivity: (events) => {
        if (events.length === 0) return
        const byId = new Map((get().boardActivity ?? []).map((entry) => [entry.id, entry]))
        for (const event of events) byId.set(event.id, event)
        set({ boardActivity: [...byId.values()].sort((a, b) => b.at - a.at || b.id.localeCompare(a.id)) })
      },
      redactBoardActivity: (itemId) => {
        set({
          boardActivity: (get().boardActivity ?? []).map((entry) => {
            if (entry.itemId !== itemId) return entry
            const { itemId: _gone, ...rest } = entry
            return rest
          }),
        })
      },
      saveFilter: (name, text) => {
        const state = get()
        const trimmed = name.trim()
        if (!trimmed) return
        const current = state.filters
        const f = text === undefined ? current : { ...current, text }
        if (!hasActiveFilters(f)) return
        const filters = snapshotFilters(f)
        const view = viewConfigOf(state, state.boardId)
        // Saved against the board it was built on: a preset is one board's way of reading itself.
        set({
          savedFilters: [
            ...state.savedFilters,
            { id: uid(), name: trimmed, boardId: state.boardId, filters, ...view },
          ],
        })
      },
      updateSavedFilter: (id, text) => {
        const state = get()
        if (!state.savedFilters.some((s) => s.id === id)) return
        const current = state.filters
        const f = text === undefined ? current : { ...current, text }
        if (!hasActiveFilters(f)) return
        const filters = snapshotFilters(f)
        const view = viewConfigOf(state, state.boardId)
        set({
          savedFilters: state.savedFilters.map((saved) =>
            saved.id === id ? { ...saved, filters, ...view } : saved,
          ),
        })
      },
      applySavedFilter: (id) => {
        const state = get()
        const saved = state.savedFilters.find((s) => s.id === id)
        if (!saved) return
        const boardId = state.boardId
        const nextDetail = { ...state.boardDetail }
        if (saved.detail === 'full') delete nextDetail[boardId]
        else if (saved.detail) nextDetail[boardId] = saved.detail
        const nextSort = { ...state.boardSort }
        if (saved.sort === 'manual') delete nextSort[boardId]
        else if (saved.sort) nextSort[boardId] = saved.sort
        const nextGrouping = { ...state.boardGrouping }
        if (saved.grouping === 'none') delete nextGrouping[boardId]
        else if (saved.grouping) nextGrouping[boardId] = saved.grouping
        const nextDensity = { ...state.boardDensity }
        if (saved.density === 'comfortable') delete nextDensity[boardId]
        else if (saved.density) nextDensity[boardId] = saved.density
        // A full replacement, not a merge — applying a named view means adopting it, and
        // clearing afterwards leaves exactly NO_FILTERS, so no residue can linger.
        set({
          filters: {
            ...saved.filters,
            typeIds: [...saved.filters.typeIds],
            assigneeIds: [...saved.filters.assigneeIds],
            priorities: [...saved.filters.priorities],
            tagIds: [...saved.filters.tagIds],
          },
          ...(saved.filterDisplay ? { filterDisplay: saved.filterDisplay } : {}),
          boardDetail: nextDetail,
          boardSort: nextSort,
          boardGrouping: nextGrouping,
          boardDensity: nextDensity,
        })
      },
      applyViewSnapshot: (snapshot) => {
        const state = get()
        const boardId = state.boardId
        const filters: CardFilters = {
          ...snapshot.filters,
          typeIds: [...snapshot.filters.typeIds],
          assigneeIds: [...snapshot.filters.assigneeIds],
          priorities: [...snapshot.filters.priorities],
          tagIds: [...snapshot.filters.tagIds],
        }
        const search = viewOf(state) === 'search'
        const query = filters.text?.trim() ?? ''
        if (search) filters.text = undefined
        const nextDetail = { ...state.boardDetail }
        if (snapshot.detail === 'full') delete nextDetail[boardId]
        else nextDetail[boardId] = snapshot.detail
        const nextSort = { ...state.boardSort }
        if (snapshot.sort === 'manual') delete nextSort[boardId]
        else nextSort[boardId] = snapshot.sort
        const nextGrouping = { ...state.boardGrouping }
        if (snapshot.grouping === 'none') delete nextGrouping[boardId]
        else nextGrouping[boardId] = snapshot.grouping
        const nextDensity = { ...state.boardDensity }
        if (snapshot.density === 'comfortable') delete nextDensity[boardId]
        else nextDensity[boardId] = snapshot.density
        set({
          filters,
          filterDisplay: snapshot.filterDisplay,
          ...(search ? { boardSearch: query } : {}),
          boardDetail: nextDetail,
          boardSort: nextSort,
          boardGrouping: nextGrouping,
          boardDensity: nextDensity,
        })
      },
      removeSavedFilter: (id) => {
        const s = get()
        const saved = s.savedFilters.find((entry) => entry.id === id)
        if (!saved) return
        // Search carries its text in the query instead of the board's Text filter, so the set it
        // shows active is compared against that query. Deleting that active set clears the reading
        // it stood for; deleting any other set leaves the live filters alone.
        const live = s.showSearch ? { ...s.filters, text: s.boardSearch.trim() || undefined } : s.filters
        const view = viewConfigOf(s, s.boardId)
        const active = hasActiveFilters(live) && sameSavedView(saved, live, view)
        set({
          savedFilters: s.savedFilters.filter((entry) => entry.id !== id),
          ...(active ? { filters: NO_FILTERS, ...(s.showSearch ? { boardSearch: '' } : {}) } : {}),
        })
      },
      setFilters: (patch) => set({ filters: { ...get().filters, ...patch } }),
      setFilterDisplay: (filterDisplay) => set({ filterDisplay }),
      toggleFilterType: (typeId) => {
        const f = get().filters
        const typeIds = f.typeIds.includes(typeId) ? f.typeIds.filter((t) => t !== typeId) : [...f.typeIds, typeId]
        set({ filters: { ...f, typeIds } })
      },
      clearFilters: () => set({ filters: NO_FILTERS }),
      toggleBoundary: (id) => set({ boundaryId: get().boundaryId === id ? null : id }),

      startParentPick: (itemId) => {
        if (inDiscovery(itemId, get())) return
        set({ parentPickId: itemId, cardMenu: null })
      },
      cancelParentPick: () => set({ parentPickId: null }),
      startChildPick: (itemId) => {
        if (inDiscovery(itemId, get())) return
        set({ childPickId: itemId, cardMenu: null })
      },
      cancelChildPick: () => set({ childPickId: null }),

      toggleMultiSelect: (id) => {
        const s = get()
        const item = s.items.find((i) => i.id === id)
        if (!item) return
        const clickedInitiative = isInitiativeItem(item, s.issueTypes)
        // A group is one kind of work: cards or initiatives. Seeding from the open card only works
        // when it is the same kind as the one being shift-clicked; otherwise the click starts the
        // group from itself rather than mixing a card with an initiative.
        const seed = s.multiSelect.length === 0 && s.selectedItemId ? s.items.find((i) => i.id === s.selectedItemId) : undefined
        const seeded = seed && isInitiativeItem(seed, s.issueTypes) === clickedInitiative ? [seed.id] : []
        const base = s.multiSelect.length > 0 ? s.multiSelect : seeded
        if (base.length > 0) {
          const first = s.items.find((i) => i.id === base[0])
          if (!first || isInitiativeItem(first, s.issueTypes) !== clickedInitiative) {
            announce(clickedInitiative ? 'An initiative cannot join a card selection.' : 'A card cannot join an initiative selection.')
            return
          }
        }
        const group = base.includes(id) ? base.filter((x) => x !== id) : [...base, id]
        // A group is a different selection from the open card, so the focus the open card may have
        // set ends with it — a highlighted lineage under a bulk action would read as part of the
        // group.
        set({ multiSelect: group, selectedItemId: null, showFilters: false })
      },
      clearMultiSelect: () => set({ multiSelect: [] }),
      askConfirm: (confirm) => set({ confirm }),
      closeConfirm: () => set({ confirm: null }),
      confirmWipPrompt: (reason) => {
        const prompt = get().wipPrompt
        set({ wipPrompt: null })
        if (!prompt) return
        // The move the prompt held back, now allowed — carrying the place the gesture offered, so
        // a drop interrupted by the prompt still lands where it was dropped.
        const took = get().moveCard(prompt.itemId, prompt.boardId, prompt.laneId, {
          reason: reason.trim(),
          index: prompt.index,
        })
        if (!took) return
      },
      cancelWipPrompt: () => set({ wipPrompt: null }),
      dismissMoveBlocked: () => set({ moveBlocked: null }),
      openCardMenu: (itemId, x, y, boardId) => {
        const state = get()
        // A pick mode owns the next click: the board is asking for a parent or a child, so a
        // context menu would cover the choice and compete with the task. It stays closed until
        // the mode ends by picking, Escape or Cancel.
        if (state.parentPickId || state.childPickId) return
        set({ cardMenu: { itemId, x, y, ...(boardId ? { boardId } : {}) } })
      },
      closeCardMenu: () => set({ cardMenu: null }),
      openCommitPicker: (itemId, boardId) => set({ commitPick: { itemId, boardId }, cardMenu: null }),
      openCommitPickerFor: (itemIds, boardId) =>
        set({ commitPick: { ...(itemIds.length === 1 ? { itemId: itemIds[0] } : { itemIds: [...itemIds] }), boardId }, cardMenu: null }),
      closeCommitPicker: () => set({ commitPick: null }),

      moveCardsToBoard: (itemIds, targetBoardId, sourceBoardId) => {
        const state = get()
        const fromBoardId = sourceBoardId ?? state.boardId
        const ids = new Set(itemIds)
        // A board with nowhere to put them cannot take them, and doing nothing is better than
        // dropping the cards on the floor. Moving a board to itself is not a move.
        if (targetBoardId === fromBoardId) return
        // Archived boards are read-only at both ends of a move.
        if (boardLocked(state, fromBoardId) || boardLocked(state, targetBoardId)) return
        // Discovery work is contained to its own board: an option is committed on this board, never
        // carried to another board as a card.
        const discoveryFlowIds = new Set(
          state.flows.filter((flow) => flow.boardId === fromBoardId && flow.kind === 'discovery').map((flow) => flow.id),
        )
        const discoveryLaneIds = new Set(
          state.lanes.filter((lane) => discoveryFlowIds.has(lane.flowId)).map((lane) => lane.id),
        )
        if (state.placements.some((p) => p.boardId === fromBoardId && ids.has(p.itemId) && discoveryLaneIds.has(p.laneId))) {
          announce('Discovery options stay on their board; commit them into one of its delivery flows instead.')
          return
        }
        const lane = defaultDropLane(state.boards.find((b) => b.id === targetBoardId), state.flows, state.lanes, targetBoardId)
        if (!lane) return
        // Handing cards to another board asks for exit criteria only when it moves them forward;
        // landing in an earlier stage is a backward move, which criteria do not gate. The whole
        // selection is judged before anything moves.
        const blocked = state.items
          .filter((item) => ids.has(item.id))
          .map((item) => {
            const placement = state.placements.find((p) => p.itemId === item.id && p.boardId === fromBoardId)
            const source = placement ? state.lanes.find((l) => l.id === placement.laneId) : undefined
            return {
              item,
              source,
              refusal: movesBackward(state.lanes, placement?.laneId, lane.id)
                ? undefined
                : exitCriteriaBlock(item, state.lanes, placement?.laneId, lane.id),
            }
          })
          .find((entry) => entry.refusal)
        if (blocked?.refusal) {
          const count = ids.size
          const headline = `${count} card${count === 1 ? '' : 's'} ${count === 1 ? 'was' : 'were'} not moved`
          announce(`${headline}: ${blocked.refusal.message}`)
          const open =
            count === 1
              ? openCriteria(blocked.item, state.lanes, blocked.refusal.laneId, lane.id).map((criterion) => criterion.text)
              : []
          set({
            moveBlocked: {
              id: uid(),
              boardId: fromBoardId,
              headline,
              message: blocked.refusal.message,
              criteria: open,
              ...(count === 1 ? { itemId: blocked.item.id } : {}),
            },
          })
          return
        }
        const stage = effectiveStage(state.lanes, lane.id)
        const at = nextRank(state.placements, lane.id)
        const now = Date.now()
        set({
          // A move, not a copy: the card leaves the board it was on, because one card counted by
          // two boards is counted twice. Any placement it already had on the target goes too —
          // one per board — and one is written for every card, so a card that had no placement
          // at all still arrives.
          placements: [
            ...state.placements.filter((p) => !(ids.has(p.itemId) && (p.boardId === fromBoardId || p.boardId === targetBoardId))),
            ...state.items
              .filter((i) => ids.has(i.id))
              .map((i, n) => ({
                id: uid(),
                boardId: targetBoardId,
                itemId: i.id,
                laneId: lane.id,
                laneEnteredAt: now,
                rank: at + n,
              })),
          ],
          // Keep the auto-archive clock in step with the stage they land in.
          items: state.items.map((i) => {
            if (!ids.has(i.id)) return i
            let next = i
            if (stage === 'done' && !i.resolvedAt) next = { ...next, resolvedAt: now }
            if (stage !== 'done' && i.resolvedAt) next = { ...next, resolvedAt: null }
            return { ...next, updatedAt: now }
          }),
          // They are not on this board any more, so they are not selected on it either.
          multiSelect: [],
          moveBlocked: null,
        })
      },

      moveCardsToLane: (itemIds, laneId, index, boardId) => {
        const state = get()
        const sourceBoardId = boardId ?? state.boardId
        if (boardLocked(state, sourceBoardId) || lockedBoardOfLane(state, laneId)) return false
        const ids = itemIds.filter((id, position) => itemIds.indexOf(id) === position)
        if (ids.length === 0) return false
        // One snapshot, advanced by each accepted move, is the whole transaction. Nothing is
        // written to the store until every card has passed the same rule a single drag reads.
        let slice = {
          items: state.items,
          placements: state.placements,
          lanes: state.lanes,
          boards: state.boards,
          flows: state.flows,
          edges: state.edges,
          links: state.links,
        }
        const at = Date.now()
        let atIndex = index
        const movedIds: string[] = []
        for (const id of ids) {
          if (!slice.placements.some((p) => p.boardId === sourceBoardId && p.itemId === id)) continue
          const outcome = moveCardOperation(
            slice,
            { itemId: id, boardId: sourceBoardId, laneId, ...(atIndex === undefined ? {} : { index: atIndex }) },
            { at, by: currentAuthor(), id: uid },
          )
          if (outcome.kind === 'refused') {
            const count = ids.length
            const headline = `${count} card${count === 1 ? '' : 's'} ${count === 1 ? 'was' : 'were'} not moved`
            const refusal = outcome.refusal
            announce(`${headline}: ${refusal.message}`)
            if (refusal.code === 'exit_criteria_open') {
              const item = state.items.find((entry) => entry.id === id)
              const open =
                count === 1 && item
                  ? openCriteria(item, state.lanes, refusal.details.laneId).map((criterion) => criterion.text)
                  : []
              set({
                moveBlocked: {
                  id: uid(),
                  boardId: sourceBoardId,
                  headline,
                  message: refusal.message,
                  criteria: open,
                  ...(count === 1 ? { itemId: id } : {}),
                },
              })
            }
            return false
          }
          if (outcome.kind === 'held') {
            announce(`Move held: ${outcome.laneName} is at its limit of ${outcome.limit}. Move the cards one at a time to record a reason.`)
            return false
          }
          slice = { ...slice, items: outcome.items, placements: outcome.placements }
          movedIds.push(id)
          if (atIndex !== undefined) atIndex += 1
        }
        if (movedIds.length === 0) return false
        set({ items: slice.items, placements: slice.placements, moveBlocked: null })
        const after = get()
        for (const id of movedIds) {
          void appendHistory(id, addedLog(state, after, id))
          get().appendBoardActivity(activityEvent(sourceBoardId, 'card.updated', id))
        }
        const count = movedIds.length
        announce(`${count} card${count === 1 ? '' : 's'} moved to ${lanePath(state.lanes, laneId).join(' / ') || 'another lane'}.`)
        return true
      },

      setItemsType: (itemIds, typeId) => {
        const state = get()
        const ids = new Set(itemIds)
        // An initiative cannot be retyped into a card type, and nothing becomes an
        // initiative — see `canRetype`. Refused rather than corrected.
        set({
          items: writeItems(state, (i) =>
            ids.has(i.id) && canRetype(i, typeId, state.issueTypes) ? { ...i, typeId } : i,
          ),
        })
      },

      setItemsPriority: (itemIds, priority) => {
        if (priority !== undefined && !['urgent', 'high', 'medium', 'low'].includes(priority)) return
        const ids = new Set(itemIds)
        set({
          items: writeItems(get(), (i) =>
            ids.has(i.id) && i.priority !== priority ? { ...i, priority } : i,
          ),
        })
      },

      addItemsTag: (boardId, itemIds, tagId) => {
        const state = get()
        // Adding needs the tag to belong to the board, as the single-card picker does.
        if (!boardTags(state.boards.find((b) => b.id === boardId)).some((t) => t.id === tagId)) return
        const ids = new Set(itemIds)
        set({
          items: writeItems(state, (i) => {
            if (!ids.has(i.id)) return i
            const carried = i.tagIds ?? []
            return carried.includes(tagId) ? i : { ...i, tagIds: [...carried, tagId] }
          }),
        })
      },

      clearItemsTags: (itemIds) => {
        const ids = new Set(itemIds)
        set({
          items: writeItems(get(), (i) =>
            ids.has(i.id) && (i.tagIds ?? []).length > 0 ? { ...i, tagIds: undefined } : i,
          ),
        })
      },

      addAssignee: (itemId, userId) => {
        const state = get()
        // An item does not mint people: the id has to be somebody this workspace already has.
        if (!state.users.some((user) => user.id === userId)) return
        set({
          items: writeItems(state, (i) => {
            if (i.id !== itemId || (i.assignees ?? []).includes(userId)) return i
            const next: Item = { ...i, assignees: [...(i.assignees ?? []), userId] }
            return { ...next, log: [...(next.log ?? []), ...fieldEditEntries(i, next, state)] }
          }),
        })
        // Being put on a piece of work is the moment a person starts caring what happens to it —
        // and in this browser only one person is "me", so another assignee is not my subscription.
        if (userId === get().meUserId) get().setWatching(itemId, true)
      },
      addItemsAssignee: (itemIds, userId) => {
        const state = get()
        // The directory is the source of people; a bulk assignment cannot invent one either.
        if (!state.users.some((user) => user.id === userId)) return
        const ids = new Set(itemIds)
        set({
          items: writeItems(state, (i) => {
            if (!ids.has(i.id) || (i.assignees ?? []).includes(userId)) return i
            const next: Item = { ...i, assignees: [...(i.assignees ?? []), userId] }
            return { ...next, log: [...(next.log ?? []), ...fieldEditEntries(i, next, state)] }
          }),
        })
        if (userId === get().meUserId) for (const id of itemIds) get().setWatching(id, true)
      },
      clearItemsAssignees: (itemIds) => {
        const state = get()
        const ids = new Set(itemIds)
        set({
          items: writeItems(state, (i) => {
            if (!ids.has(i.id)) return i
            const next: Item = { ...i, assignees: undefined }
            const entries = fieldEditEntries(i, next, state)
            return entries.length ? { ...next, log: [...(next.log ?? []), ...entries] } : next
          }),
        })
      },
      removeItemsAssignee: (itemIds, userId) => {
        const state = get()
        const ids = new Set(itemIds)
        set({
          items: writeItems(state, (i) => {
            if (!ids.has(i.id) || !(i.assignees ?? []).includes(userId)) return i
            const next = (i.assignees ?? []).filter((a) => a !== userId)
            const changed: Item = { ...i, assignees: next.length > 0 ? next : undefined }
            return { ...changed, log: [...(changed.log ?? []), ...fieldEditEntries(i, changed, state)] }
          }),
        })
      },
      setItemsTargetStart: (itemIds, date) => {
        const targetStartDate = date?.trim() || undefined
        if (targetStartDate !== undefined && !isIsoDay(targetStartDate)) return false
        const state = get()
        const ids = new Set(itemIds)
        const targets = state.items.filter((item) => ids.has(item.id))
        if (targets.length === 0) return false
        // A start after any selected card's end would write a backwards window; refuse the whole
        // write so the selection is never half-changed.
        if (targets.some((item) => targetWindowReversed(targetStartDate, item.targetEndDate))) return false
        set({
          items: writeItems(state, (i) =>
            ids.has(i.id) && i.targetStartDate !== targetStartDate ? { ...i, targetStartDate } : i,
          ),
        })
        return true
      },
      setItemsTargetEnd: (itemIds, targetEndDate) => {
        const nextEnd = targetEndDate?.trim() || undefined
        if (nextEnd !== undefined && !isIsoDay(nextEnd)) return false
        const state = get()
        const ids = new Set(itemIds)
        const targets = state.items.filter((item) => ids.has(item.id))
        if (targets.length === 0) return false
        if (targets.some((item) => targetWindowReversed(item.targetStartDate, nextEnd))) return false
        set({
          items: writeItems(state, (i) =>
            ids.has(i.id) && i.targetEndDate !== nextEnd ? { ...i, targetEndDate: nextEnd } : i,
          ),
        })
        return true
      },
      setItemsDueDate: (itemIds, date) => {
        const dueDate = date?.trim() || undefined
        if (dueDate !== undefined && !isIsoDay(dueDate)) return
        const ids = new Set(itemIds)
        set({
          items: writeItems(get(), (i) =>
            ids.has(i.id) && i.dueDate !== dueDate ? { ...i, dueDate } : i,
          ),
        })
      },
      setDueDate: (itemId, date) => {
        const state = get()
        const item = state.items.find((i) => i.id === itemId)
        // A missing item is a stale surface, and a filed-away one is read-only; neither is a write.
        if (!item || item.archived) return
        const dueDate = date?.trim() || undefined
        // A door, not only a control: a date input offers days, so anything else is a caller that
        // is guessing, and a stored non-day would be a promise nobody can read.
        if (dueDate !== undefined && !isIsoDay(dueDate)) return
        get().setItemFields(itemId, { dueDate })
      },
      setExternalLink: (itemId, label, url) => {
        const state = get()
        const item = state.items.find((i) => i.id === itemId)
        if (!item || item.archived || itemLocked(state, itemId)) return false
        const cleanLabel = label.trim()
        const address = safeExternalUrl(url)
        // An empty address means no link, and both fields go together: a label pointing nowhere is
        // not something a reader can press.
        if (!url.trim()) {
          if (!item.externalUrl && !item.externalLabel) return true
          set({
            items: writeItems(state, (i) =>
              i.id === itemId
                ? {
                    ...i,
                    externalLabel: undefined,
                    externalUrl: undefined,
                    log: [...(i.log ?? []), logEntry('edited', `external link: ${externalLabelOf(i) ?? 'none'} → none`)],
                  }
                : i,
            ),
          })
          return true
        }
        // A scheme a browser may follow, or nothing. The panel shows the refusal; the store never
        // writes a value the card could not safely press.
        if (!address) return false
        const nextLabel = cleanLabel || undefined
        if (item.externalUrl === address && (item.externalLabel ?? '') === (nextLabel ?? '')) return true
        const before = externalLabelOf(item) ?? 'none'
        const after = nextLabel ?? new URL(address).host
        set({
          items: writeItems(state, (i) =>
            i.id === itemId
              ? {
                  ...i,
                  externalLabel: nextLabel,
                  externalUrl: address,
                  log: [...(i.log ?? []), logEntry('edited', `external link: ${before} → ${after}`)],
                }
              : i,
          ),
        })
        return true
      },
      blockItems: (itemIds, reason) => {
        const note = reason?.trim() || undefined
        const ids = new Set(itemIds)
        set({
          items: writeItems(get(), (i) =>
            ids.has(i.id) ? { ...i, blocked: true, blockedReason: note, log: [...(i.log ?? []), logEntry('blocked', note)] } : i,
          ),
        })
      },
      unblockItems: (itemIds, note) => {
        const text = note?.trim() || undefined
        const ids = new Set(itemIds)
        set({
          items: writeItems(get(), (i) =>
            ids.has(i.id) ? { ...i, blocked: false, blockedReason: undefined, log: [...(i.log ?? []), logEntry('unblocked', text)] } : i,
          ),
        })
      },

      archiveItems: (itemIds, note) => {
        const state = get()
        const ids = subtreeRoots(itemIds, state)
        if (ids.size === 0) return
        set({ items: fileAway(state, ids, Date.now(), note, new Set(itemIds)), multiSelect: [] })
      },

      deleteItems: (itemIds) => {
        const state = get()
        const ids = new Set(itemIds.filter((id) => !itemLocked(state, id)))
        if (ids.size === 0) return
        set({
          items: state.items.filter((i) => !ids.has(i.id)),
          placements: state.placements.filter((p) => !ids.has(p.itemId)),
          edges: state.edges.filter(
            (e) =>
              !(e.kind === 'decomposition' && (ids.has(e.from) || ids.has(e.to))) &&
              !(e.kind === 'attribution' && ids.has(e.to)),
          ),
          links: state.links.filter((l) => !ids.has(l.from) && !ids.has(l.to)),
          selectedItemId: state.selectedItemId && ids.has(state.selectedItemId) ? null : state.selectedItemId,
          multiSelect: [],
        })
        recordDeletedItems(state, ids)
      },

      beginEdit: () => {
        const s = get()
        if (s.editMode || s.objectiveDraft) return
        if (boardLocked(s, s.boardId)) {
          announce('Archived boards are read-only.')
          return
        }
        // A portfolio has no design of its own to shape: its objectives are its shape, and they are
        // made in the strategy map. Refused here rather than only hidden, so no entry point — the
        // toolbar, the palette or a `?edit` link — can open an edit mode with nothing to act on.
        if (!canDesignBoard(s.boards.find((b) => b.id === s.boardId))) return
        set({
          editMode: true,
          draft: {
            boards: structuredClone(s.boards),
            flows: structuredClone(s.flows),
            lanes: structuredClone(s.lanes),
            placements: structuredClone(s.placements),
            boardId: s.boardId,
          },
        })
      },
      saveEdit: () => set({ editMode: false, draft: null }),
      beginObjectiveEdit: () => {
        const state = get()
        if (state.objectiveDraft) return
        if (boardLocked(state, state.boardId)) return
        const board = state.boards.find((b) => b.id === state.boardId)
        if (!board || board.band !== 'portfolio') return
        set({
          objectiveDraft: {
            boardId: state.boardId,
            periods: structuredClone(state.periods),
            objectives: structuredClone(state.objectives),
            keyResults: structuredClone(state.keyResults),
            removedAttribution: [],
          },
        })
      },
      saveObjectiveEdit: () => {
        const state = get()
        const draft = state.objectiveDraft
        if (!draft) return
        const removed = new Set(draft.removedAttribution.map((edge) => edge.id))
        const changed = objectiveDraftChanged(draft, state) || removed.size > 0
        if (!changed) {
          set({ objectiveDraft: null })
          return
        }
        set({
          objectiveDraft: null,
          periods: draft.periods,
          objectives: draft.objectives,
          keyResults: draft.keyResults,
          ...(removed.size ? { edges: state.edges.filter((edge) => !removed.has(edge.id)) } : {}),
        })
      },
      cancelObjectiveEdit: () => set({ objectiveDraft: null }),
      toggleBoardSettings: () => {
        const state = get()
        if (!state.showBoardSettings && boardLocked(state, state.boardId)) return
        set({ showBoardSettings: !state.showBoardSettings })
      },
      // My work is a secondary sidebar: it opens beside whatever work is being read, and closing
      // it leaves the card, filter or activity panel where it was.
      setMyWork: (v) => set({ showMyWork: v }),
      /** Whose work the My work view shows — no default: the person picks themselves. */
      setUser: (id: string | undefined) => set({ meUserId: id }),
      setBoardRoles: (roles) => set({ boardRoles: roles }),
      // The nav is tabs, not toggles: a tab selects its view and never switches off, and the
      // Board tab is the board itself — every view flag clears, the workspace with it.
      setBoard: () => set({ showDashboard: false, showTimeline: false, showArchive: false, showBoards: false, showToday: false, showFiles: false, showAdmin: false, showMetrics: false, showPlanning: false, showWorkMap: false, showDiscovery: false, showEndToEnd: false, showSearch: false }),
      /**
       * Go to a view by name — what a URL says, and the one door for all seven.
       *
       * It delegates to the tab setters rather than clearing the flags again, so the rules about
       * which view clears what (the workspace drops a board's side panel) live in one place. The
       * names are the URL's; `viewOf` in `lib/url` is the other direction, and the round trip
       * between the two is tested.
       */
      setView: (view) => {
        const s = get()
        const changed = viewOf(s) !== view
        set({
          showBoardActivity: false,
          moveBlocked: null,
          // Navigating a board's top nav is a fresh reading: active card filters and the Search
          // query stay with the view they were made on rather than following the person.
          ...(changed ? { filters: NO_FILTERS, boardSearch: '' } : {}),
        })
        if (view === 'dashboard') s.setDashboard(true)
        else if (view === 'timeline') s.setTimeline(true)
        else if (view === 'flow') s.setMetrics(true)
        else if (view === 'planning') s.setPlanning(true)
        else if (view === 'workmap') s.setWorkMap(true)
        else if (view === 'discovery') s.setDiscovery(true)
        else if (view === 'end-to-end') s.setEndToEnd(true)
        else if (view === 'archive') s.setArchive(true)
        else if (view === 'boards') s.setBoards(true)
        else if (view === 'today') s.setToday(true)
        else if (view === 'files') s.setFiles(true)
        else if (view === 'admin') s.setAdmin(true)
        else if (view === 'search') {
          if (changed) s.openBoardSearch('')
        } else s.setBoard()
      },
      setDashboard: (v) => set({ showDashboard: v, ...(v ? { showTimeline: false, showArchive: false, showBoards: false, showToday: false, showFiles: false, showAdmin: false, showMetrics: false, showPlanning: false, showWorkMap: false, showDiscovery: false, showEndToEnd: false, showSearch: false } : {}) }),
      setTimeline: (v) => set({ showTimeline: v, ...(v ? { showDashboard: false, showArchive: false, showBoards: false, showToday: false, showFiles: false, showAdmin: false, showMetrics: false, showPlanning: false, showWorkMap: false, showDiscovery: false, showEndToEnd: false, showSearch: false } : {}) }),
      setArchive: (v) => set({ showArchive: v, ...(v ? { showDashboard: false, showTimeline: false, showBoards: false, showToday: false, showFiles: false, showAdmin: false, showMetrics: false, showPlanning: false, showWorkMap: false, showDiscovery: false, showEndToEnd: false, showSearch: false } : {}) }),
      // Flow sits with the board tabs and clears them like every other view does. A team board
      // reads its cards flows; a program compares its linked workflows.
      setMetrics: (v) => {
        // A portfolio is read through its strategy map and has no Flow of its own — a link or an
        // old state that asks for one stays where it is rather than opening an empty report.
        if (v && isPortfolio(get().boards.find((board) => board.id === get().boardId))) return
        set({
          showMetrics: v,
          ...(v ? { showDashboard: false, showTimeline: false, showArchive: false, showBoards: false, showToday: false, showFiles: false, showAdmin: false, showPlanning: false, showWorkMap: false, showDiscovery: false, showEndToEnd: false, showSearch: false } : {}),
        })
      },
      // Planning reads a board's own initiatives. A portfolio holds none of its own, so a link or
      // an old state asking for Planning there stays on its strategy map rather than opening an
      // empty forecast.
      setPlanning: (v) => {
        if (v && isPortfolio(get().boards.find((board) => board.id === get().boardId))) return
        set({
          showPlanning: v,
          ...(v ? { showDashboard: false, showTimeline: false, showArchive: false, showBoards: false, showToday: false, showFiles: false, showAdmin: false, showMetrics: false, showWorkMap: false, showDiscovery: false, showEndToEnd: false, showSearch: false } : {}),
        })
      },
      // A team board's Work map reads its own initiatives and people; a program board's reads how
      // teams connect to its own initiatives. A portfolio has neither, so a link or old state
      // asking for one there stays on its strategy map.
      setWorkMap: (v) => {
        if (v) {
          const band = get().boards.find((board) => board.id === get().boardId)?.band
          if (band !== 'team' && band !== 'program') return
        }
        set({
          showWorkMap: v,
          ...(v
            ? {
                showDashboard: false,
                showTimeline: false,
                showArchive: false,
                showBoards: false,
                showToday: false,
                showFiles: false,
                showAdmin: false,
                showMetrics: false,
                showPlanning: false,
                showDiscovery: false,
                showEndToEnd: false,
                showSearch: false,
                showFilters: false,
                showBoardActivity: false,
                selectedItemId: null,
              }
            : {}),
        })
      },
      setDiscovery: (v) => {
        if (v && isPortfolio(get().boards.find((board) => board.id === get().boardId))) return
        set({
          showDiscovery: v,
          ...(v
            ? {
                showDashboard: false,
                showTimeline: false,
                showArchive: false,
                showBoards: false,
                showToday: false,
                showFiles: false,
                showAdmin: false,
                showMetrics: false,
                showPlanning: false,
                showWorkMap: false,
                showEndToEnd: false,
                showSearch: false,
                showFilters: false,
                showBoardActivity: false,
                selectedItemId: null,
                multiSelect: [],
                cardMenu: null,
                commitPick: null,
                moveBlocked: null,
              }
            : {}),
        })
      },
      setEndToEnd: (v) => {
        if (v && isPortfolio(get().boards.find((board) => board.id === get().boardId))) return
        set({
          showEndToEnd: v,
          ...(v
            ? {
                showDashboard: false,
                showTimeline: false,
                showArchive: false,
                showBoards: false,
                showToday: false,
                showFiles: false,
                showAdmin: false,
                showMetrics: false,
                showPlanning: false,
                showWorkMap: false,
                showDiscovery: false,
                showSearch: false,
                showFilters: false,
                showBoardActivity: false,
                selectedItemId: null,
                multiSelect: [],
                cardMenu: null,
                commitPick: null,
                moveBlocked: null,
              }
            : {}),
        })
      },
      setPlanningWindow: (planningWindow) => {
        if (isPlanningWindow(planningWindow)) set({ planningWindow })
      },
      setPlanningCategory: (planningCategoryId) => set({ planningCategoryId }),
      setPlanningSection: (planningSection) => set({ planningSection }),
      setFlowWindow: (flowWindow) => set({ flowWindow }),
      setMetricsFlow: (metricsFlowId) => set({ metricsFlowId }),
      setMetricsType: (metricsTypeId) => set({ metricsTypeId }),
      setMetricsServiceBasis: (metricsServiceBasis) => set({ metricsServiceBasis }),
      setMetricsServiceShare: (share) => {
        // A share outside 1–99 is not a confidence this screen can draw; keep the old one rather
        // than clamping a typo into a reading somebody might plan against.
        if (!Number.isFinite(share) || share < 1 || share > 99) return
        set({ metricsServiceShare: Math.round(share * 10) / 10 })
      },
      setMetricsSection: (metricsSection) => set({ metricsSection }),
      setBoardDetail: (boardId, detail) => {
        // A value this build cannot draw is not written; the default is Full, and a stale entry
        // would keep a board on a level no renderer knows.
        if (!isBoardDetail(detail)) return
        const next = { ...get().boardDetail }
        if (detail === 'full') delete next[boardId]
        else next[boardId] = detail
        set({ boardDetail: next })
      },
      setBoardSort: (boardId, sort) => {
        if (!isCardSort(sort)) return
        const next = { ...get().boardSort }
        if (sort === 'manual') delete next[boardId]
        else next[boardId] = sort
        set({ boardSort: next })
      },
      setBoardGrouping: (boardId, grouping) => {
        if (!isCardGrouping(grouping)) return
        const next = { ...get().boardGrouping }
        if (grouping === 'none') delete next[boardId]
        else next[boardId] = grouping
        set({ boardGrouping: next })
      },
      setBoardDensity: (boardId, density) => {
        if (!isBoardDensity(density)) return
        const next = { ...get().boardDensity }
        if (density === 'comfortable') delete next[boardId]
        else next[boardId] = density
        set({ boardDensity: next })
      },
      setBoardConnections: (boardId, on) => {
        const next = { ...get().connectionsOn }
        if (on) next[boardId] = true
        else delete next[boardId]
        set({ connectionsOn: next, ...(on ? {} : { connectionScopeId: null }) })
      },
      setConnectionScope: (id) => set({ connectionScopeId: id }),
      setTimelineScale: (timelineScale) => set({ timelineScale }),
      setTimelineFilters: (timelineFilters) => set({ timelineFilters }),
      setTimelineGrouping: (timelineGrouping) => set({ timelineGrouping }),
      setTimelineSort: (timelineSort) => set({ timelineSort }),
      setTimelineShowDependencies: (timelineShowDependencies) => set({ timelineShowDependencies }),
      setTimelineConflictsOnly: (timelineConflictsOnly) => set({ timelineConflictsOnly }),
      setTimelineCriticalPath: (timelineCriticalPath) => set({ timelineCriticalPath }),
      setTimelineWeekdays: (timelineWeekdays) => set({ timelineWeekdays }),
      setTimelineColourBy: (timelineColourBy) => set({ timelineColourBy }),
      setTimelineColumns: (timelineColumns) => set({ timelineColumns }),
      setTimelineGroupState: (timelineGroupState) => set({ timelineGroupState }),
      setTimelineManualOrder: (timelineManualOrder) => set({ timelineManualOrder }),
      toggleBoards: () => {
        const on = !get().showBoards
        set({
          showBoards: on,
          showToday: false,
          showFiles: false,
          showDashboard: false,
          showTimeline: false,
          showPlanning: false,
          showArchive: false,
          // The workspace is organisation-level, so a board's side panel has no place in it.
          ...(on ? { showFilters: false, selectedItemId: null } : {}),
        })
      },
      setHomeTab: (homeTab) => set({ homeTab }),
      setHomeBand: (homeBand) => set({ homeBand }),
      setHomeCategory: (homeCategoryId) => set({ homeCategoryId }),
      setHomeArchived: (homeArchived) => set({ homeArchived }),
      setHomeLabelIds: (homeLabelIds) => {
        const unique = [...new Set(homeLabelIds)]
        set({ homeLabelIds: unique.length > 0 ? [unique[unique.length - 1]] : [] })
      },
      toggleHomeLabel: (labelId) => {
        const selected = get().homeLabelIds
        set({ homeLabelIds: selected.includes(labelId) ? [] : [labelId] })
      },
      clearHomeFilters: () => set({ homeBand: 'all', homeCategoryId: null, homeLabelIds: [], homeArchived: false }),
      setBoards: (v) =>
        set({
          showBoards: v,
          ...(v
            ? { showDashboard: false, showTimeline: false, showArchive: false, showToday: false, showFiles: false, showAdmin: false, showMetrics: false, showPlanning: false, showWorkMap: false, showDiscovery: false, showEndToEnd: false, showFilters: false, selectedItemId: null, showSearch: false }
            : {}),
        }),
      setToday: (v) =>
        set({
          showToday: v,
          ...(v
            ? { showDashboard: false, showTimeline: false, showArchive: false, showBoards: false, showFiles: false, showAdmin: false, showMetrics: false, showPlanning: false, showWorkMap: false, showDiscovery: false, showEndToEnd: false, showFilters: false, selectedItemId: null, showSearch: false, showBoardActivity: false }
            : {}),
        }),
      setFiles: (v) =>
        set({
          showFiles: v,
          ...(v
            ? { showDashboard: false, showTimeline: false, showArchive: false, showBoards: false, showToday: false, showAdmin: false, showMetrics: false, showPlanning: false, showWorkMap: false, showDiscovery: false, showEndToEnd: false, showFilters: false, selectedItemId: null, showSearch: false, showBoardActivity: false }
            : {}),
        }),

      // Admin is organisation-level, like the workspace: it closes a board's side panels with it.
      setAdmin: (v) =>
        set({
          showAdmin: v,
          ...(v
            ? { showDashboard: false, showTimeline: false, showArchive: false, showBoards: false, showToday: false, showFiles: false, showMetrics: false, showPlanning: false, showWorkMap: false, showDiscovery: false, showEndToEnd: false, showFilters: false, selectedItemId: null, showSearch: false }
            : {}),
        }),

      addPeriod: (name, start, end) => {
        const state = get()
        const draft = state.objectiveDraft
        const periods = draft?.periods ?? state.periods
        const label = name.trim()
        // Two periods called "Q4" would be two windows a reader cannot tell apart in a select.
        if (!label || periods.some((p) => p.name.trim().toLowerCase() === label.toLowerCase())) return undefined
        const id = uid()
        const next = [...periods, { id, name: label, ...(start ? { start } : {}), ...(end ? { end } : {}) }]
        if (draft) set({ objectiveDraft: { ...draft, periods: next } })
        else set({ periods: next })
        return id
      },
      updatePeriod: (id, patch) => {
        const state = get()
        const draft = state.objectiveDraft
        const periods = draft?.periods ?? state.periods
        const next = periods.map((p) => (p.id === id ? { ...p, ...patch } : p))
        if (draft) set({ objectiveDraft: { ...draft, periods: next } })
        else set({ periods: next })
      },
      removePeriod: (id) => {
        const state = get()
        const draft = state.objectiveDraft
        const objectives = draft?.objectives ?? state.objectives
        // A period retires with its last objective: an objective never loses the window it is
        // committed for, and a period nobody is working for is just a leftover in a select.
        if (objectives.some((o) => o.periodId === id)) return
        const periods = (draft?.periods ?? state.periods).filter((p) => p.id !== id)
        if (draft) set({ objectiveDraft: { ...draft, periods } })
        else set({ periods })
      },
      addObjective: (title, periodId) => {
        const state = get()
        const draft = state.objectiveDraft
        const objectives = draft?.objectives ?? state.objectives
        const peers = objectives.filter((o) => o.periodId === periodId)
        const order = peers.reduce((last, o) => Math.max(last, o.order ?? 0), -1) + 1
        const id = uid()
        const next = [...objectives, { id, title, periodId, order }]
        if (draft) set({ objectiveDraft: { ...draft, objectives: next } })
        else set({ objectives: next })
        return id
      },
      updateObjective: (id, patch) => {
        const state = get()
        const draft = state.objectiveDraft
        const objectives = (draft?.objectives ?? state.objectives).map((o) => (o.id === id ? { ...o, ...patch } : o))
        if (draft) set({ objectiveDraft: { ...draft, objectives } })
        else set({ objectives })
      },
      moveObjective: (id, direction) => {
        const state = get()
        const draft = state.objectiveDraft
        const objectives = draft?.objectives ?? state.objectives
        const target = objectives.find((o) => o.id === id)
        if (!target) return
        const peers = objectives
          .filter((o) => o.periodId === target.periodId)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        const at = peers.findIndex((o) => o.id === id)
        const to = at + direction
        if (at < 0 || to < 0 || to >= peers.length) return
        const ordered = [...peers]
        ;[ordered[at], ordered[to]] = [ordered[to], ordered[at]]
        // Rewrite the whole period as 0…n-1: the swap leaves the same set, and a contiguous rank
        // is what a later insert, a reload and the server all read the same way.
        const rank = new Map(ordered.map((o, index) => [o.id, index]))
        const next = objectives.map((o) => {
          const nextOrder = rank.get(o.id)
          return nextOrder === undefined ? o : { ...o, order: nextOrder }
        })
        if (draft) set({ objectiveDraft: { ...draft, objectives: next } })
        else set({ objectives: next })
      },
      moveObjectiveToPeriod: (id, periodId) => {
        const state = get()
        const draft = state.objectiveDraft
        const periods = draft?.periods ?? state.periods
        const targetPeriod = periods.find((p) => p.id === periodId)
        if (!targetPeriod) return
        const objectives = draft?.objectives ?? state.objectives
        const target = objectives.find((o) => o.id === id)
        if (!target || target.periodId === periodId) return
        const peers = objectives.filter((o) => o.periodId === periodId)
        const order = peers.reduce((last, o) => Math.max(last, o.order ?? 0), -1) + 1
        const next = objectives.map((o) => (o.id === id ? { ...o, periodId, order } : o))
        if (draft) set({ objectiveDraft: { ...draft, objectives: next } })
        else set({ objectives: next })
        announce(`“${target.title}” moved to ${targetPeriod.name}.`)
      },
      copyObjectiveToPeriod: (id, periodId) => {
        const state = get()
        const draft = state.objectiveDraft
        const periods = draft?.periods ?? state.periods
        const targetPeriod = periods.find((p) => p.id === periodId)
        if (!targetPeriod) return undefined
        const objectives = draft?.objectives ?? state.objectives
        const keyResults = draft?.keyResults ?? state.keyResults
        const source = objectives.find((o) => o.id === id)
        if (!source) return undefined
        const nextId = uid()
        const peers = objectives.filter((o) => o.periodId === periodId)
        const order = peers.reduce((last, o) => Math.max(last, o.order ?? 0), -1) + 1
        const clone: Objective = { ...source, id: nextId, periodId, order }
        const copiedKeyResults = keyResults
          .filter((k) => k.objectiveId === id)
          .map((k) => ({ ...k, id: uid(), objectiveId: nextId }))
        const nextObjectives = [...objectives, clone]
        const nextKeyResults = [...keyResults, ...copiedKeyResults]
        if (draft) set({ objectiveDraft: { ...draft, objectives: nextObjectives, keyResults: nextKeyResults } })
        else set({ objectives: nextObjectives, keyResults: nextKeyResults })
        announce(`“${source.title}” copied to ${targetPeriod.name}.`)
        return nextId
      },
      removeObjective: (id) => {
        const state = get()
        const draft = state.objectiveDraft
        if (draft) {
          const gone = state.edges.filter(
            (edge) =>
              edge.kind === 'attribution' &&
              edge.from === id &&
              !draft.removedAttribution.some((removed) => removed.id === edge.id),
          )
          set({
            objectiveDraft: {
              ...draft,
              objectives: draft.objectives.filter((o) => o.id !== id),
              keyResults: draft.keyResults.filter((k) => k.objectiveId !== id),
              ...(gone.length ? { removedAttribution: [...draft.removedAttribution, ...gone] } : {}),
            },
          })
          return
        }
        set({
          objectives: state.objectives.filter((o) => o.id !== id),
          keyResults: state.keyResults.filter((k) => k.objectiveId !== id),
          edges: state.edges.filter((e) => !(e.kind === 'attribution' && e.from === id)),
        })
      },
      addKeyResult: (objectiveId, title) => {
        const state = get()
        const draft = state.objectiveDraft
        const next = [...(draft?.keyResults ?? state.keyResults), { id: uid(), objectiveId, title }]
        if (draft) set({ objectiveDraft: { ...draft, keyResults: next } })
        else set({ keyResults: next })
      },
      updateKeyResult: (id, patch) => {
        const state = get()
        const draft = state.objectiveDraft
        const next = (draft?.keyResults ?? state.keyResults).map((k) => (k.id === id ? { ...k, ...patch } : k))
        if (draft) set({ objectiveDraft: { ...draft, keyResults: next } })
        else set({ keyResults: next })
      },
      removeKeyResult: (id) => {
        const state = get()
        const draft = state.objectiveDraft
        const next = (draft?.keyResults ?? state.keyResults).filter((k) => k.id !== id)
        if (draft) set({ objectiveDraft: { ...draft, keyResults: next } })
        else set({ keyResults: next })
      },

      addLinkedWorkflow: (parentId, boardId, flowId) => {
        const state = get()
        if (boardLocked(state, parentId)) return
        if (!canLinkWorkflow(state.boards, state.flows, parentId, boardId, flowId)) return
        set({
          boards: state.boards.map((b) =>
            b.id === parentId
              ? { ...b, linkedWorkflows: [...(b.linkedWorkflows ?? []), { boardId, flowId }] }
              : b,
          ),
        })
        const source = state.boards.find((b) => b.id === boardId)?.name ?? 'a board'
        const flow = state.flows.find((f) => f.id === flowId)
        recordBoardChange(
          parentId,
          `linked ${source} ${flow?.kind === 'cards' ? `cards flow “${flow.name}”` : 'initiatives flow'}`,
        )
      },
      removeLinkedWorkflow: (parentId, boardId, flowId) => {
        if (boardLocked(get(), parentId)) return
        set({
          boards: get().boards.map((b) =>
            b.id === parentId
              ? {
                  ...b,
                  linkedWorkflows: (b.linkedWorkflows ?? []).filter(
                    (link) => !(link.boardId === boardId && link.flowId === flowId),
                  ),
                }
              : b,
          ),
        })
        recordBoardChange(parentId, 'unlinked a workflow')
      },
      addLinkedBoard: (parentId, childId) => {
        const flow = initiativesFlow(get().flows, childId)
        if (!flow) return
        get().addLinkedWorkflow(parentId, childId, flow.id)
      },
      removeLinkedBoard: (parentId, childId) => {
        if (boardLocked(get(), parentId)) return
        set({
          boards: get().boards.map((b) =>
            b.id === parentId
              ? { ...b, linkedWorkflows: (b.linkedWorkflows ?? []).filter((link) => link.boardId !== childId) }
              : b,
          ),
        })
        recordBoardChange(parentId, 'unlinked a board')
      },
      cancelEdit: () => {
        const d = get().draft
        if (!d) {
          set({ editMode: false })
          return
        }
        set({ editMode: false, draft: null, boards: d.boards, flows: d.flows, lanes: d.lanes, placements: d.placements, boardId: d.boardId })
      },
      resetDemo: () => set({ ...createSeed(), meUserId: undefined, ...initialView }),
      importWorkspace: (state, version, options) => {
        // Validation happened at the file picker; here the migrated shape is whitelisted —
        // only what the app persists comes across, so an unknown key cannot leak in — and
        // every entity the file does not mention starts empty.
        // Read the shortcuts before the migration runs: it backfills them on the very object it
        // is given, and "did the file carry this?" has to be asked of the file.
        const carriesShortcuts = 'favouriteBoardIds' in state
        const carriesRecent = 'recentBoards' in state
        const migrated = migratePersisted(state, version) as Record<string, unknown>
        const blank: Record<string, unknown> = {
          users: [],
          issueTypes: [],
          items: [],
          edges: [],
          links: [],
          objectives: [],
          periods: [],
          keyResults: [],
          boardTemplates: [],
          boardCategories: [],
          boardLabels: [],
          boardActivity: [],
          savedFilters: [],
          collapsedLanes: {},
          favouriteBoardIds: [],
          recentBoards: [],
          meUserId: undefined,
          boardId: undefined,
          boards: [],
          flows: [],
          lanes: [],
          placements: [],
        }
        const data: Record<string, unknown> = {}
        for (const k of WORKSPACE_KEYS) data[k] = k in migrated ? migrated[k] : blank[k]
        // The home's shortcuts are this browser's. A file that carries them replaces them; a server
        // workspace (or an older export) does not, so the ones already here stay — pruned below to
        // the boards the incoming workspace actually has.
        data.favouriteBoardIds = carriesShortcuts ? migrated.favouriteBoardIds : get().favouriteBoardIds
        data.recentBoards = carriesRecent ? migrated.recentBoards : get().recentBoards
        // A workspace without a vocabulary cannot hold a card — a board made in it has no type to
        // make one with. So the app's own types are merged in wherever they are missing: the issue
        // types and the board templates belong to the application rather than to anyone's data.
        //
        // Merge by name, not "only when the list is empty": a migration may have added some types
        // (Sub-task and Epic) to an otherwise empty list, and a workspace without the Initiative
        // type is one where "New initiative" cannot make anything.
        const vocabulary = workspaceVocabulary()
        const existingTypes = Array.isArray(data.issueTypes) ? (data.issueTypes as IssueType[]) : []
        const typeNames = new Set(existingTypes.map((type) => type.name))
        const typeIds = new Set(existingTypes.map((type) => type.id))
        const missingTypes = vocabulary.issueTypes
          .filter((type) => !typeNames.has(type.name))
          // An id already in use by a different-named type is not reused: the row is keyed by id.
          .map((type) => (typeIds.has(type.id) ? { ...type, id: uid() } : type))
        data.issueTypes = [...existingTypes, ...missingTypes]
        if (!Array.isArray(data.boardTemplates) || (data.boardTemplates as unknown[]).length === 0) {
          data.boardTemplates = vocabulary.boardTemplates
        }
        // Every workspace has the built-in General category, and every board belongs to one.
        const importedCategories = ensureGeneralCategory(Array.isArray(data.boardCategories) ? (data.boardCategories as import('@/domain/types').BoardCategory[]) : [])
        data.boardCategories = importedCategories
        const importedCategoryIds = new Set(importedCategories.map((category) => category.id))
        data.boards = (data.boards as Board[]).map((board) => ({
          ...board,
          boardCategoryId:
            board.boardCategoryId && importedCategoryIds.has(board.boardCategoryId) ? board.boardCategoryId : GENERAL_CATEGORY_ID,
        }))
        const boards = data.boards as { id: string }[]
        if (boards.length === 0 && !options?.allowEmpty) return
        const ids = new Set(boards.map((b) => b.id))
        // A shortcut for a board this workspace does not have is dropped rather than kept for a
        // render to filter; a person's favourites for boards that still exist survive an adoption.
        data.favouriteBoardIds = pruneFavourites((data.favouriteBoardIds as string[] | undefined) ?? [], ids)
        data.recentBoards = pruneVisits((data.recentBoards as BoardVisit[] | undefined) ?? [], ids)
        // Land on the workspace's own board when it exists, else the first one written. A workspace
        // with no boards is a real answer — a fresh instance is one — and it lands on the board
        // list, which is where a board is made rather than a board with nothing in it.
        const boardId = typeof data.boardId === 'string' && ids.has(data.boardId) ? data.boardId : boards[0]?.id
        // The workspace was replaced, not the session's place in it: whatever surface the
        // person is on (a board, the workspace, the timeline) keeps showing, now fed by the
        // imported data. Focus-like state (selection, filters, drafting, settling) resets.
        const s = get()
        // An empty workspace has nothing else to show, so it says so on the board list — unless a
        // non-board surface (Workspace settings, Today, Files) was the place being refreshed.
        const empty = boards.length === 0
        const nonBoard = s.showAdmin || s.showToday || s.showFiles
        // A reloaded card URL opened its item before the account workspace arrived; keep that
        // drawer when the item is still in the workspace rather than closing it on adoption.
        const incomingItems = Array.isArray(data.items) ? (data.items as Item[]) : []
        const keptItem = s.selectedItemId && incomingItems.some((item) => item.id === s.selectedItemId) ? s.selectedItemId : null
        const view = {
          ...initialView,
          selectedItemId: keptItem,
          itemPanelBoardId: keptItem ? s.itemPanelBoardId : undefined,
          panelTab: keptItem ? s.panelTab : 'overview',
          showDashboard: s.showDashboard,
          showTimeline: s.showTimeline,
          showArchive: s.showArchive,
          showBoards: empty && !nonBoard ? true : s.showBoards,
          showToday: empty ? false : s.showToday,
          showFiles: empty ? false : s.showFiles,
          showMetrics: s.showMetrics,
          showPlanning: s.showPlanning,
          showWorkMap: s.showWorkMap,
          showDiscovery: s.showDiscovery,
          showEndToEnd: s.showEndToEnd,
          showSearch: s.showSearch,
          showAdmin: s.showAdmin,
          showMyWork: s.showMyWork,
        }
        const incomingRoles: Record<string, BoardRole> = {}
        if (state.boardRoles && typeof state.boardRoles === 'object' && !Array.isArray(state.boardRoles)) {
          for (const [id, role] of Object.entries(state.boardRoles as Record<string, unknown>)) {
            if (isBoardRole(role)) incomingRoles[id] = role
          }
        }
        set({ ...view, ...data, boardId, boardRoles: incomingRoles } as Partial<Store>)
      },

      /**
       * A workspace with nothing in it, keeping the vocabulary every workspace has.
       *
       * This is what a fresh instance gives its first administrator: no boards, no cards, no
       * people — and the issue types and board templates the app ships, because a board with no
       * type cannot hold a card, and "empty" means "nothing of yours yet" rather than "nothing at
       * all".
       */
      startEmptyWorkspace: () => {
        const { issueTypes, boardTemplates, boardCategories, boardLabels } = workspaceVocabulary()
        set({
          ...initialView,
          showBoards: true,
          users: [],
          issueTypes,
          boardTemplates,
          boardCategories,
          boardLabels,
          boards: [],
          flows: [],
          lanes: [],
          placements: [],
          items: [],
          edges: [],
          links: [],
          objectives: [],
          periods: [],
          keyResults: [],
          savedFilters: [],
          collapsedLanes: {},
          meUserId: undefined,
          boardId: undefined,
          watchedItemIds: [],
          watchStartedAt: {},
          inboxReadAt: 0,
          inboxRows: [],
          inboxUnread: 0,
        } as Partial<Store>)
      },

      addIssueType: (name, color, icon) => {
        const label = name.trim()
        // None is built in: a second one would be two labels with one meaning.
        if (!label || label.toLowerCase() === 'none') return NONE_TYPE_ID
        const id = uid()
        set({ issueTypes: [...get().issueTypes, { id, name: label, color, ...(icon ? { icon } : {}) }] })
        const boardId = boardOnScreen()
        if (boardId) recordBoardChange(boardId, `added the card type “${label}”`)
        return id
      },
      updateIssueType: (id, patch) => {
        // Built-in means built-in: the None label is never renamed or recoloured, and no other
        // type may take its name.
        if (id === NONE_TYPE_ID) return
        if (patch.name && patch.name.trim().toLowerCase() === 'none') return
        const before = get().issueTypes.find((t) => t.id === id)
        set({ issueTypes: get().issueTypes.map((t) => (t.id === id ? { ...t, ...patch } : t)) })
        const boardId = boardOnScreen()
        if (before && boardId) {
          const renamed = patch.name?.trim()
          recordBoardChange(
            boardId,
            renamed && renamed !== before.name
              ? `renamed the card type “${before.name}” to “${renamed}”`
              : `changed the card type “${before.name}”`,
          )
        }
      },
      removeIssueType: (id) => {
        if (id === NONE_TYPE_ID) return
        const before = get().issueTypes.find((t) => t.id === id)
        set({ issueTypes: get().issueTypes.filter((t) => t.id !== id) })
        const boardId = boardOnScreen()
        if (before && boardId) recordBoardChange(boardId, `removed the card type “${before.name}”`)
      },

      addBoardCategory: (name) => {
        const label = name.trim().slice(0, 80)
        const categories = ensureGeneralCategory(get().boardCategories)
        const reserved =
          label.toLowerCase() === GENERAL_CATEGORY_NAME.toLowerCase() || label.toLowerCase() === 'unfiled'
        if (!label || reserved) return undefined
        if (sameCategoryName(label, categories)) return undefined
        const id = uid()
        set({ boardCategories: [...categories, { id, name: label }] })
        return id
      },
      renameBoardCategory: (id, name) => {
        const label = name.trim().slice(0, 80)
        const categories = ensureGeneralCategory(get().boardCategories)
        const current = categories.find((category) => category.id === id)
        const reserved =
          label.toLowerCase() === GENERAL_CATEGORY_NAME.toLowerCase() || label.toLowerCase() === 'unfiled'
        if (!current || id === GENERAL_CATEGORY_ID || !label || reserved) return false
        if (sameCategoryName(label, categories, id)) return false
        set({ boardCategories: categories.map((category) => (category.id === id ? { ...category, name: label } : category)) })
        return true
      },
      removeBoardCategory: (id) => {
        if (id === GENERAL_CATEGORY_ID) return
        if (!get().boardCategories.some((category) => category.id === id)) return
        set({
          boardCategories: ensureGeneralCategory(get().boardCategories.filter((category) => category.id !== id)),
          boards: get().boards.map((board) => {
            if (board.boardCategoryId !== id || board.archived) return board
            return { ...board, boardCategoryId: GENERAL_CATEGORY_ID }
          }),
        })
      },
      setBoardCategory: (boardId, categoryId) => {
        const state = get()
        const board = state.boards.find((candidate) => candidate.id === boardId)
        if (!board || board.archived) return false
        const categories = ensureGeneralCategory(state.boardCategories)
        const resolved =
          categoryId && categories.some((category) => category.id === categoryId)
            ? categoryId
            : GENERAL_CATEGORY_ID
        set({
          boardCategories: categories,
          boards: state.boards.map((candidate) =>
            candidate.id === boardId ? { ...candidate, boardCategoryId: resolved } : candidate,
          ),
        })
        return true
      },

      addBoardLabel: (name, color) => {
        const label = name.trim().slice(0, 60)
        const labels = get().boardLabels
        if (!label || sameLabelName(label, labels)) return undefined
        const id = uid()
        set({ boardLabels: [...labels, { id, name: label, color: color || '#64748b' }] })
        return id
      },
      updateBoardLabel: (id, patch) => {
        const labels = get().boardLabels
        const current = labels.find((label) => label.id === id)
        if (!current) return false
        const name = patch.name === undefined ? current.name : patch.name.trim().slice(0, 60)
        if (!name) return false
        if (patch.name !== undefined && sameLabelName(name, labels, id)) return false
        const color = patch.color === undefined ? current.color : patch.color
        set({ boardLabels: labels.map((label) => (label.id === id ? { ...label, name, color } : label)) })
        return true
      },
      removeBoardLabel: (id) => {
        if (!get().boardLabels.some((label) => label.id === id)) return
        const labels = get().boardLabels.filter((label) => label.id !== id)
        set({
          boardLabels: labels,
          boards: get().boards.map((board) =>
            !board.archived && board.labelIds?.includes(id)
              ? { ...board, labelIds: pruneBoardLabelIds(board.labelIds, labels) }
              : board,
          ),
        })
      },
      setBoardLabels: (boardId, labelIds) => {
        const state = get()
        const board = state.boards.find((candidate) => candidate.id === boardId)
        if (!board || board.archived) return false
        const next = pruneBoardLabelIds(labelIds, state.boardLabels)
        set({
          boards: state.boards.map((candidate) => {
            if (candidate.id !== boardId) return candidate
            if (next.length === 0) {
              const { labelIds: _removed, ...rest } = candidate
              return rest
            }
            return { ...candidate, labelIds: next }
          }),
        })
        return true
      },

      addBoard: (name, band, open = true, templateId) => {
        const boardId = uid()
        const template = templateId ? get().boardTemplates.find((t) => t.id === templateId) : undefined
        // A template's band is the sensible default; an explicit band always wins.
        const resolvedBand = band ?? template?.band ?? 'team'
        // Templates describe the two boards that have a design of their own: a team's flows and a
        // program's initiatives. A portfolio tracks objectives and coverage, so it keeps the
        // standard shape and a template is never applied to it.
        const applied =
          template && template.band === resolvedBand && canTemplateBoard(resolvedBand) ? withInitiatives(template) : undefined
        const board: Board = {
          id: boardId,
          name,
          band: resolvedBand,
          boardCategoryId: GENERAL_CATEGORY_ID,
          description: '',
          ...(resolvedBand === 'program' ? { linkedWorkflows: [] } : {}),
          // A board keeps its categories as its own vocabulary, so a template's labels are minted
          // fresh for each board made from it.
          ...(applied?.initiativeCategories?.length
            ? { initiativeCategories: applied.initiativeCategories.map((category) => ({ ...category, id: uid() })) }
            : {}),
          ...(resolvedBand === 'team' && applied?.defaultCardTypeId ? { defaultCardTypeId: applied.defaultCardTypeId } : {}),
          ...(resolvedBand === 'team' && applied?.wipEnforcement ? { wipEnforcement: applied.wipEnforcement } : {}),
        }
        // The design is one instantiation of the template, flows and lanes together.
        const design = applied ? lanesFromTemplate(applied, boardId, uid) : undefined
        const templateCards = design?.flows.filter((flow) => flow.kind === 'cards') ?? []
        const templateInitiatives = design?.flows.find((flow) => flow.kind === 'initiatives')
        // A team board takes the template's cards flows. A program makes no cards: it keeps the
        // scaffold flow the model gives every board (hidden on an aggregating board), while its
        // initiatives flow is the template's — which is the one thing a program arranges.
        const useTemplateCards = resolvedBand === 'team' && templateCards.length > 0
        const cardsFlowsForBoard: BoardFlow[] = useTemplateCards
          ? templateCards
          : [{ id: uid(), boardId, kind: 'cards', name: 'Cards', order: 0 }]
        const cardsRoots: Lane[] = useTemplateCards
          ? []
          : cardsFlowsForBoard.map((flow) => ({
              id: uid(),
              boardId,
              parentId: null,
              order: 0,
              name: '',
              orientation: 'columns',
              flowId: flow.id,
            }))
        const cards: Lane[] =
          useTemplateCards && design
            ? design.lanes.filter((lane) => templateCards.some((flow) => flow.id === lane.flowId))
            : defaultColumns(boardId, cardsRoots[0].id, cardsFlowsForBoard[0].id, uid)
        const initFlow: BoardFlow = templateInitiatives
          ? { ...templateInitiatives, name: 'Initiatives' }
          : { id: uid(), boardId, kind: 'initiatives', name: 'Initiatives', order: 0 }
        const initRoot: Lane | undefined = templateInitiatives
          ? undefined
          : { id: uid(), boardId, parentId: null, order: 0, name: '', orientation: 'columns', flowId: initFlow.id }
        const initiatives = templateInitiatives
          ? (design?.lanes.filter((lane) => lane.flowId === templateInitiatives.id) ?? [])
          : initRoot
            ? defaultColumns(boardId, initRoot.id, initFlow.id, uid)
            : []
        const discovery = resolvedBand === 'portfolio' ? undefined : createDiscoveryFlow(boardId, uid)
        const creatorRole = useAuth.getState().user?.role
        set({
          boards: [...get().boards, board],
          flows: [...get().flows, ...cardsFlowsForBoard, initFlow, ...(discovery ? [discovery.flow] : [])],
          lanes: [...get().lanes, ...cardsRoots, ...(initRoot ? [initRoot] : []), ...cards, ...initiatives, ...(discovery ? discovery.lanes : [])],
          ...(creatorRole === 'editor' ? { boardRoles: { ...get().boardRoles, [boardId]: 'admin' as BoardRole } } : {}),
          ...(open ? { boardId, editMode: canDesignBoard(board) } : {}),
        })
        return boardId
      },

      saveBoardAsTemplate: (boardId, name) => {
        const state = get()
        const board = state.boards.find((b) => b.id === boardId)
        // A portfolio has no design to keep: its shape is its objectives and the typed columns.
        if (!board || !canTemplateBoard(board.band)) return
        const label = (name ?? board.name).trim() || board.name
        set({ boardTemplates: [...state.boardTemplates, withInitiatives(templateFromBoard(uid(), label, board, state.lanes, state.flows))] })
      },
      newBoardTemplate: (name, band) => {
        const label = name.trim()
        // Templates describe a team's flows and a program's initiatives; a portfolio is a
        // reading of the work, not a design.
        if (!label || !canTemplateBoard(band)) return undefined
        const base: BoardTemplate = { id: uid(), name: label, band, flows: [], lanes: [] }
        // A team template starts with its cards flow; a program has none, and the initiatives
        // flow both kinds carry is added below.
        const withCards =
          band === 'team'
            ? (() => {
                const added = templateAddFlow(base)
                return { ...base, flows: added.flows, lanes: added.lanes }
              })()
            : base
        const template = withInitiatives(withCards)
        set({ boardTemplates: [...get().boardTemplates, template] })
        return template.id
      },
      removeBoardTemplate: (id) => set({ boardTemplates: get().boardTemplates.filter((t) => t.id !== id) }),
      renameBoardTemplate: (id, name) =>
        set({ boardTemplates: get().boardTemplates.map((t) => (t.id === id ? { ...t, name } : t)) }),
      duplicateBoardTemplate: (id) => {
        const templates = get().boardTemplates
        const source = templates.find((template) => template.id === id)
        if (!source) return undefined
        const base = `${source.name} copy`
        const names = new Set(templates.map((template) => template.name))
        let name = base
        let n = 2
        while (names.has(name)) name = `${base} ${n++}`
        const copy: BoardTemplate = { ...structuredClone(source), id: uid(), name }
        set({ boardTemplates: [...templates, copy] })
        return copy.id
      },
      setTemplateLanes: (templateId, lanes) =>
        set({ boardTemplates: get().boardTemplates.map((t) => (t.id === templateId ? { ...t, lanes } : t)) }),

      setTemplateDesign: (templateId, patch) =>
        set({
          boardTemplates: get().boardTemplates.map((t) =>
            t.id === templateId ? { ...t, ...(patch.flows ? { flows: patch.flows } : {}), ...(patch.lanes ? { lanes: patch.lanes } : {}) } : t,
          ),
        }),
      replaceBoardTemplate: (template) =>
        set({
          boardTemplates: get().boardTemplates.map((t) =>
            t.id === template.id && canTemplateBoard(template.band) ? withInitiatives(template) : t,
          ),
        }),
      updateBoardTemplate: (id, patch) =>
        set({
          boardTemplates: get().boardTemplates.map((template) => {
            if (template.id !== id) return template
            // A template is a team's or a program's; a portfolio has no design to template.
            if (patch.band !== undefined && patch.band !== template.band) {
              if (patch.band === 'portfolio') return template
              if (patch.band === 'program') {
                // A program makes no cards: its cards flows and their card settings go with the
                // board type, while the initiatives flow stays (and is supplied if it was missing).
                const normal = withInitiatives(template)
                const initiatives = normal.flows.find((flow) => flow.kind === 'initiatives')!
                return {
                  ...normal,
                  ...patch,
                  flows: [{ ...initiatives, order: 0 }],
                  lanes: normal.lanes.filter((lane) => lane.flowKey === initiatives.key),
                  defaultCardTypeId: undefined,
                  wipEnforcement: undefined,
                }
              }
              // Back to a team: a team makes cards, so it has at least one cards flow.
              const adopted = { ...template, ...patch }
              if (adopted.flows.some((flow) => flow.kind === 'cards')) return adopted
              const added = templateAddFlow(adopted)
              return {
                ...adopted,
                flows: added.flows.map((flow, order) => ({ ...flow, order })),
                lanes: added.lanes,
              }
            }
            return { ...template, ...patch }
          }),
        }),

      removeBoard: (id) => {
        const state = get()
        if (state.boards.length <= 1) return
        if (boardLocked(state, id)) return
        const laneIds = new Set(state.lanes.filter((l) => l.boardId === id).map((l) => l.id))
        const boards = state.boards
          .filter((b) => b.id !== id)
          .map((b) =>
            b.linkedWorkflows
              ? { ...b, linkedWorkflows: b.linkedWorkflows.filter((link) => link.boardId !== id) }
              : b,
          )
        set({
          boards,
          flows: state.flows.filter((f) => f.boardId !== id),
          lanes: state.lanes.filter((l) => l.boardId !== id),
          placements: state.placements.filter((p) => p.boardId !== id && !laneIds.has(p.laneId)),
          boardId: state.boardId === id ? boards[0].id : state.boardId,
          // A deleted board is not a shortcut any more. Taken out here rather than left for a
          // render to filter, so a re-created id is never resurrected by an old entry.
          favouriteBoardIds: state.favouriteBoardIds.filter((favourite) => favourite !== id),
          recentBoards: state.recentBoards.filter((visit) => visit.boardId !== id),
          // A removed board takes its stream with it: the events are the board's own record.
          boardActivity: (state.boardActivity ?? []).filter((event) => event.boardId !== id),
        })
      },

      archiveBoard: (id) => {
        const state = get()
        const board = state.boards.find((b) => b.id === id)
        if (!board || board.archived) return
        set({
          boards: state.boards.map((b) => (b.id === id ? { ...b, archived: true, archivedAt: Date.now() } : b)),
        })
        recordBoardChange(id, 'archived the board')
      },
      unarchiveBoard: (id) => {
        set({
          // Drop the flags rather than setting false, so persisted state stays clean.
          boards: get().boards.map((b) => {
            if (b.id !== id) return b
            const { archived: _a, archivedAt: _at, ...rest } = b
            return rest
          }),
        })
        recordBoardChange(id, 'restored the board from the archive')
      },

      duplicateBoard: (boardId, name) => {
        const state = get()
        const board = state.boards.find((b) => b.id === boardId)
        if (!board) return
        const copy = copyBoardDesign(board, state.lanes, state.flows, uid, name)
        const creatorRole = useAuth.getState().user?.role
        set({
          boards: [...state.boards, copy.board],
          flows: [...state.flows, ...copy.flows],
          lanes: [...state.lanes, ...copy.lanes],
          ...(creatorRole === 'editor' ? { boardRoles: { ...state.boardRoles, [copy.board.id]: 'admin' as BoardRole } } : {}),
        })
      },

      importBoard: (plan) => {
        const state = get()
        const boardId = uid()
        const cardsFlowId = uid()
        const cardsRootId = uid()
        const laneIdOf = new Map(plan.lanes.map((lane) => [lane.key, uid()]))
        const lanes: Lane[] = [{ id: cardsRootId, boardId, parentId: null, order: 0, name: '', orientation: 'columns', flowId: cardsFlowId }]
        for (const lane of plan.lanes) {
          lanes.push({
            id: laneIdOf.get(lane.key)!,
            boardId,
            parentId: lane.parentKey ? laneIdOf.get(lane.parentKey)! : cardsRootId,
            order: lane.order,
            name: lane.name,
            stage: lane.stage,
            flowId: cardsFlowId,
            ...(lane.orientation ? { orientation: lane.orientation } : {}),
          })
        }

        // A team board always has the initiatives flow, even when the imported board has no
        // outcomes yet: the shape is the board's, and an import does not make a second kind of board.
        const initFlowId = uid()
        const initRootId = uid()
        const initLanes = defaultColumns(boardId, initRootId, initFlowId, uid, 'initiatives')
        const discovery = createDiscoveryFlow(boardId, uid)
        const tagIdOf = new Map(plan.tags.map((tag) => [tag.key, uid()]))
        const tags: Tag[] = plan.tags.map((tag) => ({ id: tagIdOf.get(tag.key)!, name: tag.name, color: '#64748b' }))
        const firstLaneKey = plan.lanes.find((lane) => lane.parentKey !== null)?.key ?? 'stage:committed'
        const board: Board = {
          id: boardId,
          name: plan.boardName,
          band: 'team',
          boardCategoryId: GENERAL_CATEGORY_ID,
          description: `Imported from ${plan.source}.`,
          defaultCardTypeId: plan.defaultTypeId,
          ...(laneIdOf.get(firstLaneKey) ? { defaultDropLaneId: laneIdOf.get(firstLaneKey)! } : {}),
          ...(tags.length > 0 ? { tags } : {}),
        }

        const itemIdOf = new Map<string, string>()
        const items: Item[] = plan.cards.map((card) => {
          const id = uid()
          itemIdOf.set(card.key, id)
          const tagIds = card.tagKeys.map((key) => tagIdOf.get(key)).filter((value): value is string => Boolean(value))
          return createdItem({
            id,
            title: card.title,
            typeId: card.typeId,
            createdAt: card.createdAt,
            ...(card.description ? { description: card.description } : {}),
            ...(card.assigneeIds.length ? { assignees: card.assigneeIds } : {}),
            ...(tagIds.length ? { tagIds } : {}),
            ...(card.resolvedAt === undefined ? {} : { resolvedAt: card.resolvedAt }),
            // A source's "due date" is a promise, not the plan span the dashboard reads — so it
            // arrives as the due date, which is the field that means the same thing here.
            ...(card.dueDate ? { dueDate: card.dueDate } : {}),
            ...(card.checklist.length
              ? { checklist: card.checklist.map((entry) => ({ id: uid(), text: entry.text, done: entry.done })) }
              : {}),
            ...(card.archived ? { archived: true, archivedAt: card.resolvedAt ?? card.createdAt } : {}),
            // The import is the origin of this history: the author is the source, not whoever
            // pressed the button, and the source key is what a reader can look up.
            log: [{ id: uid(), at: card.createdAt, kind: 'created', note: `Imported from ${plan.source} ${card.sourceKey}` }],
          })
        })

        const rankByLane = new Map<string, number>()
        const placements: Placement[] = plan.cards.map((card) => {
          const laneId = laneIdOf.get(card.laneKey) ?? laneIdOf.get(firstLaneKey)!
          const rank = rankByLane.get(laneId) ?? 0
          rankByLane.set(laneId, rank + 1)
          return {
            id: uid(),
            boardId,
            itemId: itemIdOf.get(card.key)!,
            laneId,
            laneEnteredAt: card.resolvedAt ?? card.createdAt,
            rank,
          }
        })
        const edges: Edge[] = []
        for (const card of plan.cards) {
          if (!card.parentKey) continue
          const parent = itemIdOf.get(card.parentKey)
          const child = itemIdOf.get(card.key)
          if (parent && child && parent !== child) edges.push({ id: uid(), kind: 'decomposition', from: parent, to: child })
        }

        const creatorRole = useAuth.getState().user?.role
        set({
          boards: [...state.boards, board],
          flows: [...state.flows, { id: cardsFlowId, boardId, kind: 'cards', name: 'Cards', order: 0 }, { id: initFlowId, boardId, kind: 'initiatives', name: 'Initiatives', order: 0 }, discovery.flow],
          lanes: [...state.lanes, ...lanes, { id: initRootId, boardId, parentId: null, order: 0, name: '', orientation: 'columns', flowId: initFlowId }, ...initLanes, ...discovery.lanes],
          items: [...state.items, ...items],
          placements: [...state.placements, ...placements],
          edges: [...state.edges, ...edges],
          ...(creatorRole === 'editor' ? { boardRoles: { ...state.boardRoles, [boardId]: 'admin' as BoardRole } } : {}),
        })
        // Every imported card is a card made on this board. The source's own history stays on the
        // card; the board stream says one sentence per card, as it would for any other creation.
        for (const item of items) get().appendBoardActivity(activityEvent(boardId, 'card.created', item.id))
        return boardId
      },

      renameBoard: (id, name) => {
        const state = get()
        if (boardLocked(state, id)) return
        const board = state.boards.find((b) => b.id === id)
        set({ boards: state.boards.map((b) => (b.id === id ? { ...b, name } : b)) })
        if (board && board.name !== name) recordBoardChange(id, `renamed the board to “${name}”`)
      },
      setBoardDescription: (id, description) => {
        const state = get()
        if (boardLocked(state, id)) return
        set({ boards: state.boards.map((b) => (b.id === id ? { ...b, description } : b)) })
        recordBoardChange(id, 'changed the board description')
      },
      setBoardBand: () => false,
      setBoardDefaultCardType: (id, defaultCardTypeId) => {
        const state = get()
        if (boardLocked(state, id)) return
        set({ boards: state.boards.map((b) => (b.id === id ? { ...b, defaultCardTypeId } : b)) })
        recordBoardChange(id, 'changed the default card type')
      },

      setBoardDefaultDropLane: (id, defaultDropLaneId) => {
        const state = get()
        if (boardLocked(state, id)) return
        set({ boards: state.boards.map((b) => (b.id === id ? { ...b, defaultDropLaneId } : b)) })
        recordBoardChange(id, 'changed the default drop column')
      },

      setBoardWipEnforcement: (id, wipEnforcement) => {
        const state = get()
        const board = state.boards.find((b) => b.id === id)
        // Only a team board makes the cards flows a WIP policy governs; linked cards bands on a
        // program board follow the owning board's policy, so a stale caller cannot set one there.
        if (!board || board.band !== 'team' || board.archived) return
        set({ boards: get().boards.map((b) => (b.id === id ? { ...b, wipEnforcement } : b)) })
        recordBoardChange(id, `changed the WIP policy to ${wipEnforcement}`)
      },

      addCardsFlow: (name) => {
        const state = get()
        const board = state.boards.find((b) => b.id === state.boardId)
        // A coordination board has no cards flow and cannot be given one: it aggregates work, and
        // the cards it would hold belong to the teams below it.
        if (!board || isAggregating(board) || board.archived) return undefined
        const flowId = uid()
        const label = name?.trim() || nextFlowName(state.flows, board.id)
        // Its own tree, starting where every flow starts: the four typed columns, one cell each.
        const root: Lane = { id: uid(), boardId: board.id, parentId: null, order: 0, name: '', orientation: 'columns', flowId }
        const columns = defaultColumns(board.id, root.id, flowId, uid)
        set({
          flows: [
            ...state.flows,
            { id: flowId, boardId: board.id, kind: 'cards', name: label, order: cardsFlows(state.flows, board.id).length },
          ],
          lanes: [...state.lanes, root, ...columns],
        })
        recordBoardChange(board.id, `added the workflow “${label}”`)
        return flowId
      },

      copyCardsFlow: (flowId) => {
        const state = get()
        const source = state.flows.find((flow) => flow.id === flowId)
        if (!source || boardLocked(state, source.boardId)) return undefined
        const copy = copyCardsFlowOperation(source, state.flows, state.lanes, uid)
        if (!copy) return undefined
        set({ flows: [...state.flows, copy.flow], lanes: [...state.lanes, ...copy.lanes] })
        recordBoardChange(source.boardId, `copied the workflow “${source.name}”`)
        return copy.flow.id
      },

      renameFlow: (flowId, name) => {
        const state = get()
        const label = name.trim()
        // The rule is the domain's, so the control that shows and the action that runs agree.
        if (!label || lockedBoardOfFlow(state, flowId) || !canRenameFlow(state.flows, flowId, state.boards)) return false
        set({ flows: state.flows.map((f) => (f.id === flowId ? { ...f, name: label } : f)) })
        const boardId = state.flows.find((f) => f.id === flowId)?.boardId
        if (boardId) recordBoardChange(boardId, `renamed a workflow to “${label}”`)
        return true
      },

      setFlowDescription: (flowId, description) => {
        const state = get()
        const flow = state.flows.find((f) => f.id === flowId)
        if (!flow || boardLocked(state, flow.boardId)) return
        const text = description.trim().slice(0, FLOW_DESCRIPTION_LIMIT)
        // An unchanged line is not a design change, and saying so twice would make the structure
        // sync send the same document again.
        if ((flow.description ?? '') === text) return
        set({
          flows: state.flows.map((f) => {
            if (f.id !== flowId) return f
            const { description: _old, ...rest } = f
            return text ? { ...rest, description: text } : rest
          }),
        })
        recordBoardChange(flow.boardId, `changed the description of the workflow “${flow.name}”`)
      },

      setFlowColor: (flowId, color) => {
        const state = get()
        const flow = state.flows.find((f) => f.id === flowId)
        if (!flow || boardLocked(state, flow.boardId) || !isFlowColor(color) || flow.color?.toLowerCase() === color.toLowerCase()) return
        set({ flows: state.flows.map((f) => (f.id === flowId ? { ...f, color } : f)) })
        recordBoardChange(flow.boardId, `changed the colour of the workflow “${flow.name}”`)
      },

      setFlowIcon: (flowId, icon) => {
        const state = get()
        const flow = state.flows.find((f) => f.id === flowId)
        if (!flow || boardLocked(state, flow.boardId)) return
        const next = icon && isTypeIconKey(icon) ? icon : undefined
        if ((flow.icon ?? undefined) === next) return
        set({
          flows: state.flows.map((f) => {
            if (f.id !== flowId) return f
            if (next) return { ...f, icon: next }
            const { icon: _old, ...rest } = f
            return rest
          }),
        })
        recordBoardChange(flow.boardId, `changed the icon of the workflow “${flow.name}”`)
      },

      moveFlow: (flowId, delta) => {
        const state = get()
        const flow = state.flows.find((f) => f.id === flowId)
        if (!flow || boardLocked(state, flow.boardId) || !canReorderFlow(state.flows, flowId)) return false
        const siblings = cardsFlows(state.flows, flow.boardId)
        const from = siblings.findIndex((f) => f.id === flowId)
        const to = from + delta
        if (from < 0 || to < 0 || to >= siblings.length) return false
        const reordered = [...siblings]
        const [moved] = reordered.splice(from, 1)
        reordered.splice(to, 0, moved)
        // The order is a clean 0..n-1 among the cards flows: two swaps must not drift it.
        const orderOf = new Map(reordered.map((f, i) => [f.id, i] as const))
        set({ flows: state.flows.map((f) => (orderOf.has(f.id) ? { ...f, order: orderOf.get(f.id)! } : f)) })
        recordBoardChange(flow.boardId, 'reordered the workflows')
        return true
      },

      removeFlow: (flowId) => {
        const state = get()
        if (lockedBoardOfFlow(state, flowId)) return false
        if (!canRemoveFlow(state.flows, flowId, state.lanes, state.placements)) return false
        const flow = state.flows.find((f) => f.id === flowId)!
        set({
          flows: state.flows.filter((f) => f.id !== flowId),
          lanes: state.lanes.filter((l) => l.flowId !== flowId),
          // A board that pointed its new cards at a cell of this flow has to say again: the cell is
          // gone with it, and a default that names nothing is worse than none. Any coordination
          // board that linked this workflow loses the link with the flow.
          boards: state.boards.map((b) => {
            let next = b
            if (
              b.id === flow.boardId &&
              b.defaultDropLaneId &&
              state.lanes.some((l) => l.id === b.defaultDropLaneId && l.flowId === flowId)
            ) {
              const { defaultDropLaneId: _gone, ...rest } = b
              next = rest
            }
            if (next.linkedWorkflows?.some((link) => link.flowId === flowId)) {
              next = { ...next, linkedWorkflows: next.linkedWorkflows.filter((link) => link.flowId !== flowId) }
            }
            return next
          }),
        })
        recordBoardChange(flow.boardId, `removed the workflow “${flow.name}”`)
        return true
      },

      addCard: ({ boardId, typeId, laneId, title, parentId }) => {
        const state = get()
        if (boardLocked(state, boardId) || lockedBoardOfLane(state, laneId)) return
        const id = uid()
        // The parent is judged against a graph that already holds the card, so the domain's own
        // rule answers — and a refused parent creates nothing rather than a fragment.
        if (parentId && isDiscoveryStage(effectiveStage(state.lanes, laneId))) return
        if (parentId) {
          const known = {
            items: [...state.items, { id, title, typeId, createdAt: 0 }],
            edges: state.edges,
            links: state.links,
            placements: state.placements,
            lanes: state.lanes,
          }
          if (!canSetParent(id, parentId, known, state.issueTypes)) return
        }
        const parent = parentId ? state.items.find((item) => item.id === parentId) : undefined
        const item = createdItem(
          {
            id,
            title,
            typeId,
            createdAt: Date.now(),
            ...creator(),
            log: [logEntry('created'), ...(parent ? [logEntry('edited', `Rolls up to ${parent.title}`)] : [])],
          },
          parentId,
        )
        const placement: Placement = {
          id: uid(),
          boardId,
          itemId: item.id,
          laneId,
          laneEnteredAt: Date.now(),
          rank: nextRank(get().placements, laneId),
        }
        set({
          items: [...get().items, item],
          placements: [...get().placements, placement],
          ...(parentId
            ? { edges: [...get().edges, { id: uid(), kind: 'decomposition' as const, from: parentId, to: id }] }
            : {}),
        })
        noteItemArrival(item.id, set, get)
        get().appendBoardActivity(activityEvent(boardId, 'card.created', item.id))
        // A card just made is the card in front: open it and ask its title field for the caret, so
        // the placeholder name can be replaced in one gesture.
        get().openItem(item.id, boardId)
        set({ titleFocusItemId: item.id })
        // The creator watches what they made, the same rule the server applies to a token's create.
        if (currentAuthor()) get().setWatching(item.id, true)
      },

      promoteToInitiative: (itemId) => {
        const state = get()
        if (itemLocked(state, itemId)) return false
        const outcome = promoteCard(
          itemId,
          state.boardId,
          {
            items: state.items,
            boards: state.boards,
            placements: state.placements,
            lanes: state.lanes,
            flows: state.flows,
            issueTypes: state.issueTypes,
          },
          { at: Date.now(), ...(currentAuthor() ? { by: currentAuthor() } : {}), id: uid },
        )
        if (outcome.kind === 'refused') return false

        // The item is one content change (a new revision, and one board event); the placement is
        // arrangement, so it takes the same path a move does and both cells are renumbered cleanly.
        const items = writeItems(state, (entry) => (entry.id === itemId ? outcome.item : entry))
        const replaced = state.placements.map((placement) =>
          placement.id === outcome.placement.id ? outcome.placement : placement,
        )
        const rankById = new Map<string, number>()
        for (const laneId of new Set([outcome.fromLaneId, outcome.toLaneId])) {
          placementsInOrder(replaced.filter((placement) => placement.laneId === laneId), laneId).forEach(
            (placement, index) => rankById.set(placement.id, index),
          )
        }
        set({
          items,
          placements: replaced.map((placement) =>
            rankById.has(placement.id) ? { ...placement, rank: rankById.get(placement.id)! } : placement,
          ),
        })
        announce(`Converted “${outcome.item.title}” to an initiative.`)
        return true
      },


      commitOption: (itemId, boardId, targetFlowId, reason) => {
        const state = get()
        if (boardLocked(state, boardId) || itemLocked(state, itemId)) {
          return { kind: 'refused', refusal: { code: 'no_target', message: 'this board is archived and read-only' } }
        }
        const outcome = commitOptionOperation(
          {
            items: state.items,
            boards: state.boards,
            placements: state.placements,
            lanes: state.lanes,
            flows: state.flows,
            issueTypes: state.issueTypes,
          },
          { itemId, boardId, ...(targetFlowId ? { targetFlowId } : {}), ...(reason === undefined ? {} : { reason }) },
          { at: Date.now(), ...(currentAuthor() ? { by: currentAuthor() } : {}), id: uid },
        )
        if (outcome.kind === 'held') {
          set({
            commitPick: {
              itemId,
              boardId,
              ...(targetFlowId ? { targetFlowId } : {}),
              held: { laneId: outcome.laneId, laneName: outcome.laneName, limit: outcome.limit, message: outcome.message },
            },
          })
          return outcome
        }
        if (outcome.kind !== 'committed') {
          const title = state.items.find((entry) => entry.id === itemId)?.title ?? 'The option'
          announce(`${title} was not committed: ${outcome.refusal.message}`)
          return outcome
        }
        const items = writeItems(state, (entry) => (entry.id === itemId ? outcome.item : entry))
        const replaced = state.placements.map((placement) =>
          placement.id === outcome.placement.id ? outcome.placement : placement,
        )
        const rankById = new Map<string, number>()
        for (const laneId of new Set([outcome.fromLaneId, outcome.toLaneId])) {
          placementsInOrder(replaced.filter((placement) => placement.laneId === laneId), laneId).forEach((placement, index) =>
            rankById.set(placement.id, index),
          )
        }
        const activity = mergeBoardActivity(state.boardActivity ?? [], activityEvent(boardId, 'card.updated', itemId))
        set({
          items,
          placements: replaced.map((placement) =>
            rankById.has(placement.id) ? { ...placement, rank: rankById.get(placement.id)! } : placement,
          ),
          boardActivity: activity.next,
          commitPick: null,
        })
        void postBoardActivity(activity.written)
        void appendHistory(itemId, addedLog(state, { items }, itemId))
        announce(`Committed “${outcome.item.title}” to ${outcome.targetFlow.name}.`)
        return outcome
      },

      commitOptions: (itemIds, boardId, targetFlowId) => {
        const state = get()
        const ids = [...new Set(itemIds)]
        if (ids.length === 0) return { kind: 'refused', itemId: '', message: 'no options selected' }
        if (boardLocked(state, boardId) || ids.some((id) => itemLocked(state, id))) {
          return { kind: 'refused', itemId: ids[0] ?? '', message: 'this board is archived and read-only' }
        }
        let slice = {
          items: state.items,
          boards: state.boards,
          placements: state.placements,
          lanes: state.lanes,
          flows: state.flows,
          issueTypes: state.issueTypes,
        }
        const at = Date.now()
        const author = currentAuthor()
        const committed: Array<Extract<CommitOutcome, { kind: 'committed' }>> = []
        for (const itemId of ids) {
          const outcome = commitOptionOperation(
            slice,
            { itemId, boardId, ...(targetFlowId ? { targetFlowId } : {}) },
            { at, ...(author ? { by: author } : {}), id: uid },
          )
          if (outcome.kind !== 'committed') {
            const title = state.items.find((entry) => entry.id === itemId)?.title ?? 'The option'
            const count = ids.length
            if (outcome.kind === 'held') {
              announce(`Commit held: ${outcome.message} Commit options one at a time to record a reason.`)
              return { kind: 'refused', itemId, message: outcome.message, held: true }
            }
            announce(
              `${count} option${count === 1 ? '' : 's'} ${count === 1 ? 'was' : 'were'} not sent: ${title} — ${outcome.refusal.message}`,
            )
            return { kind: 'refused', itemId, message: outcome.refusal.message }
          }
          committed.push(outcome)
          slice = {
            ...slice,
            items: slice.items.map((entry) => (entry.id === itemId ? outcome.item : entry)),
            placements: slice.placements.map((placement) =>
              placement.id === outcome.placement.id ? outcome.placement : placement,
            ),
          }
        }
        const byItem = new Map(committed.map((outcome) => [outcome.item.id, outcome]))
        const replaced = state.placements.map((placement) => byItem.get(placement.itemId)?.placement.id === placement.id
          ? byItem.get(placement.itemId)!.placement
          : placement)
        const rankById = new Map<string, number>()
        for (const laneId of new Set(committed.flatMap((outcome) => [outcome.fromLaneId, outcome.toLaneId]))) {
          placementsInOrder(replaced.filter((placement) => placement.laneId === laneId), laneId).forEach(
            (placement, index) => rankById.set(placement.id, index),
          )
        }
        const placements = replaced.map((placement) =>
          rankById.has(placement.id) ? { ...placement, rank: rankById.get(placement.id)! } : placement,
        )
        const items = writeItems(state, (entry) => byItem.get(entry.id)?.item ?? entry)
        set({ items, placements, multiSelect: [], commitPick: null })
        for (const outcome of committed) {
          void appendHistory(outcome.item.id, addedLog(state, { items }, outcome.item.id))
        }
        const targetName = committed[0]?.targetFlow.name ?? 'Delivery'
        announce(
          `Committed ${committed.length} option${committed.length === 1 ? '' : 's'} to ${targetName}.`,
        )
        return { kind: 'committed', itemIds: committed.map((outcome) => outcome.item.id), targetFlowName: targetName }
      },

      setInitiativeCategory: (itemId, categoryId) => get().setItemsCategory([itemId], categoryId),

      setItemsCategory: (itemIds, categoryId) => {
        const state = get()
        // An id no board defines is refused: the panel only offers what exists, and the model does
        // not keep labels that cannot be read back.
        if (categoryId !== undefined && !initiativeCategoryById(state.boards, categoryId)) return
        const ids = new Set(itemIds)
        set({
          items: writeItems(state, (i) =>
            // Only an initiative carries a category. Refused per item rather than merely hidden by
            // the callers, because the rule is the model's: a card's label is its `typeId` and
            // nothing else. A mixed selection sets the category on the initiatives in it and
            // leaves the rest.
            ids.has(i.id) && isInitiativeItem(i, state.issueTypes) ? { ...i, initiativeCategoryId: categoryId } : i,
          ),
        })
      },

      addInitiativeCategory: (boardId, name, color, icon) => {
        if (boardLocked(get(), boardId)) return
        const trimmed = name.trim()
        // Nothing may be called None: None is the *absence* of a category, so a category with that
        // name would be a second thing meaning the same, and the picker could not tell them apart.
        if (!trimmed || /^none$/i.test(trimmed)) return
        set({
          boards: get().boards.map((b) =>
            b.id === boardId
              ? {
                  ...b,
                  initiativeCategories: [
                    ...(b.initiativeCategories ?? []),
                    { id: uid(), name: trimmed, color, ...(icon ? { icon } : {}) },
                  ],
                }
              : b,
          ),
        })
        recordBoardChange(boardId, `added the initiative category “${trimmed}”`)
      },

      updateInitiativeCategory: (boardId, id, patch) => {
        if (boardLocked(get(), boardId)) return
        // The same guard as `addInitiativeCategory`: renaming a category to None is refused too.
        const next = patch.name === undefined ? patch : { ...patch, name: patch.name.trim() }
        if (next.name !== undefined && /^none$/i.test(next.name)) return
        set({
          boards: get().boards.map((b) =>
            b.id === boardId
              ? {
                  ...b,
                  initiativeCategories: (b.initiativeCategories ?? []).map((t) =>
                    t.id === id ? { ...t, ...next } : t,
                  ),
                }
              : b,
          ),
        })
        recordBoardChange(boardId, 'changed an initiative category')
      },

      removeInitiativeCategory: (boardId, id) => {
        const state = get()
        if (boardLocked(state, boardId)) return
        // In use: refused, and the settings panel says how many carry it. Nothing is blanked
        // behind anyone's back — the items keep saying what they said.
        if (initiativesCarryingCategory(state.items, id) > 0) return
        set({
          boards: state.boards.map((b) =>
            b.id === boardId
              ? { ...b, initiativeCategories: (b.initiativeCategories ?? []).filter((t) => t.id !== id) }
              : b,
          ),
        })
        recordBoardChange(boardId, 'removed an initiative category')
      },

      toggleItemTag: (boardId, itemId, tagId) => {
        const state = get()
        const item = state.items.find((i) => i.id === itemId)
        if (!item) return
        const carried = item.tagIds ?? []
        if (carried.includes(tagId)) {
          // Always allowed: an item can be cleared whatever happened to the definition.
          set({ items: writeItems(state, (i) => (i.id === itemId ? { ...i, tagIds: carried.filter((t) => t !== tagId) } : i)) })
          return
        }
        // Adding needs the tag to belong to *this* board: the picker offers that board's tags, and
        // the model does not take labels from nowhere.
        if (!boardTags(state.boards.find((b) => b.id === boardId)).some((t) => t.id === tagId)) return
        set({ items: writeItems(state, (i) => (i.id === itemId ? { ...i, tagIds: [...carried, tagId] } : i)) })
      },

      addTag: (boardId, name, color, icon) => {
        if (boardLocked(get(), boardId)) return undefined
        const trimmed = name.trim()
        if (!trimmed) return undefined
        // The id comes back so a caller can apply the tag it just defined — defining and using it
        // is one gesture in the panel, even though it is two facts in the model.
        const tag: Tag = { id: uid(), name: trimmed, color, ...(icon ? { icon } : {}) }
        set({
          boards: get().boards.map((b) => (b.id === boardId ? { ...b, tags: [...(b.tags ?? []), tag] } : b)),
        })
        recordBoardChange(boardId, `added the tag “${trimmed}”`)
        return tag.id
      },

      updateTag: (boardId, id, patch) => {
        if (boardLocked(get(), boardId)) return
        const next = patch.name === undefined ? patch : { ...patch, name: patch.name.trim() }
        if (next.name !== undefined && !next.name) return
        set({
          boards: get().boards.map((b) =>
            b.id === boardId ? { ...b, tags: (b.tags ?? []).map((t) => (t.id === id ? { ...t, ...next } : t)) } : b,
          ),
        })
        recordBoardChange(boardId, 'changed a tag')
      },

      removeTag: (boardId, id) => {
        const state = get()
        if (boardLocked(state, boardId)) return
        const tag = (state.boards.find((b) => b.id === boardId)?.tags ?? []).find((t) => t.id === id)
        if (!tag) return
        // Deleting a tag takes it off every item that wears it, in the same set as the
        // definition goes: there is no moment where a card wears a tag nothing defines. The
        // settings panel warns with the count before it asks; the store simply does the whole
        // act, so no caller can leave half of it undone.
        set({
          boards: state.boards.map((b) => (b.id === boardId ? { ...b, tags: (b.tags ?? []).filter((t) => t.id !== id) } : b)),
          items: writeItems(state, (i) =>
            i.tagIds?.includes(id) ? { ...i, tagIds: i.tagIds.filter((t) => t !== id) } : i,
          ),
        })
        recordBoardChange(boardId, `removed the tag “${tag.name}”`)
      },

      addStressBoard: async (cards) => {
        // The load-test generator is not part of the first download: it is a URL intention for
        // profiling, and a normal workspace never asks for it.
        const { STRESS_PREFIX, stressBoard } = await import('@/domain/stressBoard')
        const state = get()
        const made = stressBoard(cards, state.issueTypes, Date.now())
        const isStress = (id: string) => id.startsWith(STRESS_PREFIX)
        set({
          boards: [...state.boards.filter((b) => !isStress(b.id)), made.board],
          flows: [...state.flows.filter((f) => !isStress(f.id)), ...made.flows],
          lanes: [...state.lanes.filter((l) => !isStress(l.id)), ...made.lanes],
          items: [...state.items.filter((i) => !isStress(i.id)), ...made.items],
          placements: [...state.placements.filter((p) => !isStress(p.itemId)), ...made.placements],
          edges: [...state.edges.filter((e) => !isStress(e.from) && !isStress(e.to)), ...made.edges],
          links: [...state.links.filter((l) => !isStress(l.from) && !isStress(l.to)), ...made.links],
          users: [...state.users.filter((u) => !isStress(u.id)), ...made.users],
          // It opens as the board itself: a load test is for looking at, and whatever view was in
          // front belongs to whatever was being looked at before.
          boardId: made.board.id,
          selectedItemId: null,
          editMode: false,
          draft: null,
          multiSelect: [],
          boundaryId: null,
          filters: NO_FILTERS,
          showDashboard: false,
          showTimeline: false,
          showArchive: false,
          showBoards: false, homeTab: 'boards', showToday: false, showFiles: false, showAdmin: false,
          showMetrics: false,
          showPlanning: false,
          showWorkMap: false, showDiscovery: false, showEndToEnd: false,
          planningCategoryId: null,
        })
      },

      duplicateCard: (itemId, boardId) => {
        const state = get()
        const sourceBoardId = boardId ?? state.boardId
        if (itemLocked(state, itemId)) return undefined
        const src = state.items.find((i) => i.id === itemId)
        const at = placementOn(state.placements, itemId, sourceBoardId)
        // No cell, no copy. A card read inside another board's band, or opened from a surface
        // that has no board behind it, has nowhere here to land — and a record put down
        // somewhere nobody chose is worse than a refusal that can be explained.
        if (!src || !at) return undefined
        // A copy is a card: an initiative's type is what makes it one and its *section* is
        // derived from the work below, so a copied initiative would be placed in a cell it
        // cannot read in. The menu never offers it; the store never mints one.
        if (isInitiativeItem(src, state.issueTypes)) return undefined
        // Design mode is not for making work. A placement made now would be dropped by Cancel
        // while the copy itself survived — a card left with no cell at all.
        if (state.editMode) return undefined
        const item = createdItem({
          id: uid(),
          title: `${src.title} copy`,
          typeId: src.typeId,
          createdAt: Date.now(),
          // A copy is made by whoever makes it, not by whoever made the original.
          ...creator(),
          log: [logEntry('created')],
          // Shape, not state: the description and the steps are what make this record the
          // record it is; the assignees, dates and reasons are judgements about *that* card.
          ...(src.description !== undefined ? { description: src.description } : {}),
          // A copied checklist is a fresh set of steps, never a set already ticked.
          ...(src.checklist?.length
            ? { checklist: src.checklist.map((c) => ({ id: uid(), text: c.text, done: false })) }
            : {}),
        })
        const placement: Placement = {
          id: uid(),
          boardId: sourceBoardId,
          itemId: item.id,
          laneId: at.laneId,
          laneEnteredAt: Date.now(),
          rank: nextRank(state.placements, at.laneId),
        }
        // One write, and the copy exists only where it is also placed. `placeCard` then
        // renumbers the lane and seats it directly below the original. `stampDone: false`
        // because a copy is created rather than moved: like a brand new card, landing in Done
        // does not tick it resolved.
        placeCard(
          set,
          { ...state, items: [...state.items, item], placements: [...state.placements, placement] },
          placement,
          at.laneId,
          (ordered) => ordered.findIndex((p) => p.id === at.id) + 1,
          { stampDone: false, record: false },
        )
        noteItemArrival(item.id, set, get)
        // A copy is made, not moved: the stream says created, once.
        get().appendBoardActivity(activityEvent(sourceBoardId, 'card.created', item.id))
        return item.id
      },

      moveCard: (itemId, boardId, laneId, opts) => {
        const state = get()
        if (lockedBoardOfLane(state, laneId) || itemLocked(state, itemId)) return false
        // The rule is `src/domain/move.ts` — the same one `/api/v1` and an agent's `move_item` ask.
        // What is the store's own is what a person hears and what the prompt holds.
        const outcome = moveCardOperation(
          {
            items: state.items,
            placements: state.placements,
            lanes: state.lanes,
            boards: state.boards,
            flows: state.flows,
            edges: state.edges,
            links: state.links,
          },
          { itemId, boardId, laneId, reason: opts?.reason, ...(opts?.index === undefined ? {} : { index: opts.index }) },
          { at: Date.now(), by: currentAuthor(), id: uid },
        )

        if (outcome.kind === 'refused') {
          // A refusal under `block` or by the cell's exit criteria is said: a drop that just does not
          // happen looks identical to a drop the board did not see. The other refusals (a cell of the
          // other workflow, a lane that is gone) are the pointer being over nothing, and silence is
          // the right answer.
          const item = state.items.find((i) => i.id === itemId)
          const title = item?.title ?? 'The card'
          const refusal = outcome.refusal
          if (refusal.code === 'wip_blocked' || refusal.code === 'exit_criteria_open') {
            announce(`${title} was not moved: ${refusal.message}`)
          }
          if (refusal.code === 'exit_criteria_open') {
            const open = item ? openCriteria(item, state.lanes, refusal.details.laneId, laneId).map((criterion) => criterion.text) : []
            set({
              moveBlocked: {
                id: uid(),
                boardId,
                headline: `${title} was not moved`,
                message: refusal.message,
                criteria: open,
                itemId,
              },
            })
          }
          return false
        }

        if (outcome.kind === 'held') {
          announce(`Move held: ${outcome.laneName} is at its limit of ${outcome.limit}. A reason is needed.`)
          set({
            wipPrompt: {
              itemId,
              boardId,
              laneId,
              laneName: outcome.laneName,
              limit: outcome.limit,
              ...(opts?.index === undefined ? {} : { index: opts.index }),
            },
          })
          return false
        }

        // Already there: nothing moved, nothing to say, and the answer is yes — a caller with a
        // position of its own may still write it.
        if (outcome.positionOnly) {
          if (state.moveBlocked) set({ moveBlocked: null })
          return true
        }

        // A move is also the moment a warning can arrive: committed work over Backlog work is
        // noticed rather than blocked, and somebody who cannot see the card's badge needs to hear it.
        const graphOf = (items: typeof state.items, placements: typeof state.placements) => ({
          items,
          edges: state.edges,
          links: state.links,
          placements,
          lanes: state.lanes,
        })
        const raised = raisedWarning(
          uncommittedBelow(itemId, graphOf(state.items, state.placements)),
          uncommittedBelow(itemId, graphOf(outcome.items, outcome.placements)),
        )

        const activity = mergeBoardActivity(
          state.boardActivity ?? [],
          activityEvent(boardId, 'card.updated', itemId),
        )
        set({
          placements: outcome.placements,
          items: outcome.items,
          boardActivity: activity.next,
          moveBlocked: null,
        })
        void postBoardActivity(activity.written)
        // The entry the move left is a fact about the card, and the design sync does not carry it.
        // It goes to the server without a revision: a drag is arrangement.
        void appendHistory(itemId, addedLog(state, outcome, itemId))
        // Said after the write, so what is announced is what the board now shows.
        announce(`${moveSentence(state, itemId, laneId)}${raised}`)
        return true
      },

      /**
       * A card's position, changed from the keyboard.
       *
       * Reordering is the one arrangement a pointer does better — you see where it is going. From
       * the keyboard there is nothing to see, so it moves one place at a time and says where it
       * landed, and the ends are stated rather than silently ignored.
       */
      reorderCard: (itemId, delta) => {
        const state = get()
        if (itemLocked(state, itemId)) return
        const placement = state.placements.find((p) => p.itemId === itemId && p.boardId === state.boardId)
        if (!placement) return
        const ordered = placementsInOrder(
          state.placements.filter((p) => p.boardId === state.boardId),
          placement.laneId,
        )
        const at = ordered.findIndex((p) => p.itemId === itemId)
        if (at === -1) return

        const title = state.items.find((i) => i.id === itemId)?.title ?? 'The card'
        const where = lanePath(state.lanes, placement.laneId).join(' / ') || 'its lane'
        const step = delta < 0 ? -1 : 1
        const to = at + step
        if (to < 0 || to >= ordered.length) {
          announce(`${title} is already ${step < 0 ? 'first' : 'last'} in ${where}.`)
          return
        }

        get().moveCardToIndex(itemId, state.boardId, placement.laneId, to)
        announce(`${title} is now ${to + 1} of ${ordered.length} in ${where}.`)
      },

      /**
       * Land a card at a position in a lane. The lane is renumbered to a clean 0..n-1 as it
       * is placed, so a lane that predates rank ends up ordered rather than keeping whatever
       * numbers happened to be there.
       *
       * `index` counts the cards that are already there, without the one being placed — the
       * list the card lands in.
       */
      moveCardToIndex: (itemId, boardId, laneId, index) => {
        const state = get()
        if (lockedBoardOfLane(state, laneId) || itemLocked(state, itemId)) return
        const moving = state.placements.find((p) => p.itemId === itemId && p.boardId === boardId)
        if (!moving) return
        // Dropping a card where it already is lands it at a *position*, not in a new cell, so
        // the history says nothing: a log of every drag would be noise, not a journey.
        const entry =
          moving.laneId === laneId ? undefined : moved(state.lanes, boardId, moving.laneId, laneId)
        const items =
          entry
            ? state.items.map((i) => (i.id === itemId ? { ...i, updatedAt: entry.at, log: [...(i.log ?? []), entry] } : i))
            : state.items
        placeCard(set, { ...state, items }, moving, laneId, () => index)
        if (entry) void appendHistory(itemId, [entry])
      },

      moveInitiative: (itemId, boardId, laneId) => {
        const state = get()
        if (lockedBoardOfLane(state, laneId) || itemLocked(state, itemId)) return
        // The same operation the cards workflow uses — one rule, two workflows: the section an
        // initiative's work derives is what a move may never cross.
        const outcome = moveInitiativeOperation(
          {
            items: state.items,
            placements: state.placements,
            lanes: state.lanes,
            boards: state.boards,
            flows: state.flows,
            edges: state.edges,
            links: state.links,
          },
          { itemId, boardId, laneId },
          { at: Date.now(), by: currentAuthor(), id: uid },
        )
        const title = state.items.find((i) => i.id === itemId)?.title ?? 'The initiative'

        if (outcome.kind === 'refused') {
          // A section is derived, and a move can never cross one: said, so a drop that appears to
          // do nothing is understood rather than repeated. A lane from the other workflow is not
          // worth a sentence — the pointer was over nothing.
          if (outcome.refusal.code === 'section_fixed') {
            announce(`${title} was not moved: its section is decided by the work below it.`)
          }
          return
        }
        // A hold is a cards-workflow thing (WIP is the team's own lane policy), so an initiative
        // never sees one; if it ever could, saying nothing would be the wrong answer here.
        if (outcome.kind === 'held') {
          announce(outcome.message)
          return
        }
        if (outcome.positionOnly) return

        set({ placements: outcome.placements, items: outcome.items })
        void appendHistory(itemId, addedLog(state, outcome, itemId))
        announce(`${title} moved to ${lanePath(state.lanes, laneId).join(' / ') || 'another cell'}.`)
      },

      // A rank within a cell, like a card's within a lane: the initiatives of a cell are a
      // list a person orders. The section still bounds the move, and a container is still
      // not a place an initiative can go.
      moveInitiativeToIndex: (itemId, boardId, laneId, index) => {
        const state = get()
        if (lockedBoardOfLane(state, laneId) || itemLocked(state, itemId)) return
        const target = state.lanes.find((l) => l.id === laneId)
        if (!target || kindOf(state.flows, target.flowId) !== 'initiatives') return
        if (!isLeaf(state.lanes, laneId)) return
        const graph = { items: state.items, edges: state.edges, links: state.links, placements: state.placements, lanes: state.lanes }
        if (!canPlaceInSection(itemId, laneId, graph)) return
        const moving = state.placements.find((p) => p.itemId === itemId && p.boardId === boardId)
        if (!moving) return
        // A rank within the same cell is an arrangement, not a move.
        const entry =
          moving.laneId === laneId ? undefined : moved(state.lanes, boardId, moving.laneId, laneId)
        const items =
          entry
            ? state.items.map((i) => (i.id === itemId ? { ...i, updatedAt: entry.at, log: [...(i.log ?? []), entry] } : i))
            : state.items
        placeCard(set, { ...state, items }, moving, laneId, () => index, { stampDone: false })
        if (entry) void appendHistory(itemId, [entry])
      },

      setItemFields: (id, patch) => {
        const state = get()
        const current = state.items.find((item) => item.id === id)
        if (!current || itemLocked(state, id)) return false
        // Dates are doors like every other write: a malformed day is refused, and a target window
        // never runs backwards. A side left empty is open-ended; equal days are a one-day plan.
        for (const key of ['targetStartDate', 'targetEndDate', 'dueDate'] as const) {
          if (!(key in patch)) continue
          const value = patch[key]
          if (value !== undefined && (typeof value !== 'string' || !isIsoDay(value))) return false
        }
        const touchesWindow = 'targetStartDate' in patch || 'targetEndDate' in patch
        const nextStart = 'targetStartDate' in patch ? patch.targetStartDate : current.targetStartDate
        const nextEnd = 'targetEndDate' in patch ? patch.targetEndDate : current.targetEndDate
        if (touchesWindow && targetWindowReversed(nextStart, nextEnd)) return false
        set({
          items: writeItems(state, (i) => {
            if (i.id !== id) return i
            // The panel's type control is hidden for an initiative, but the guard lives
            // here too: the rule is the model's, not the UI's.
            const allowed = !patch.typeId || canRetype(i, patch.typeId, state.issueTypes)
            // The creator records an act that has already happened, so a patch that carries one is
            // ignored rather than obeyed; the type is reserved by the rule above, and only a retype
            // the model allows gets through.
            const { typeId, createdById: _creator, ...rest } = patch
            const next: Item = { ...i, ...rest, ...(allowed && typeId ? { typeId } : {}) }
            // What changed is part of the record — and a change the model refused changed
            // nothing, so it says nothing.
            const entries = fieldEditEntries(i, next, state)
            return entries.length > 0 ? { ...next, log: [...(next.log ?? []), ...entries] } : next
          }),
        })
        return true
      },

      setSchedule: (changes) => {
        const state = get()
        if (changes.length === 0) return false
        const account = useAuth.getState().user
        if (account && !can(account.role, 'item.write')) {
          announce('Your role cannot change dates in this workspace.')
          return false
        }
        const merged = new Map<string, SchedulePatch>()
        for (const change of changes) {
          const patch = pickSchedulePatch(change.patch)
          const previous = merged.get(change.id)
          merged.set(change.id, previous ? { ...previous, ...patch } : patch)
        }
        const locks = usePresence.getState().locks
        const planned = new Map<string, { title: string; next: Item }>()
        for (const [id, raw] of merged) {
          const current = state.items.find((item) => item.id === id)
          if (!current) {
            announce('That item is no longer in the workspace.')
            return false
          }
          if (current.archived) {
            announce(`“${current.title}” is filed away; restore it before changing its dates.`)
            return false
          }
          if (itemLocked(state, id)) {
            announce(`“${current.title}” is on an archived board; unarchive the board before changing its dates.`)
            return false
          }
          const held = heldByOther(locks, id)
          if (held) {
            announce(
              `“${current.title}” is open in another tab${held.holderName ? ` (${held.holderName})` : ''}; its dates cannot be changed here.`,
            )
            return false
          }
          const patch = pickSchedulePatch(raw)
          if (!schedulePatchChanged(current, patch)) continue
          const dates = applySchedulePatch(current, patch)
          const refusal = scheduleValidationError(dates)
          if (refusal) {
            announce(scheduleRefusalMessage(refusal))
            return false
          }
          planned.set(id, {
            title: current.title,
            next: {
              ...current,
              ...(dates.targetStartDate !== undefined ? { targetStartDate: dates.targetStartDate } : { targetStartDate: undefined }),
              ...(dates.targetEndDate !== undefined ? { targetEndDate: dates.targetEndDate } : { targetEndDate: undefined }),
              ...(dates.dueDate !== undefined ? { dueDate: dates.dueDate } : { dueDate: undefined }),
            },
          })
        }
        if (planned.size === 0) return false
        set({
          items: writeItems(state, (item) => {
            const plan = planned.get(item.id)
            if (!plan) return item
            const entries = fieldEditEntries(item, plan.next, state)
            return entries.length > 0 ? { ...plan.next, log: [...(plan.next.log ?? []), ...entries] } : plan.next
          }),
        })
        if (planned.size === 1) {
          const [only] = planned.values()
          announce(`Dates changed for “${only.title}”.`)
        } else {
          announce(`${planned.size} items rescheduled.`)
        }
        return true
      },

      toggleCriterionCheck: (itemId, criterionId) => {
        const state = get()
        const item = state.items.find((i) => i.id === itemId)
        if (!item || item.archived) return
        const ticked = (item.criteriaChecks ?? []).some((check) => check.criterionId === criterionId)
        if (!ticked && !state.lanes.some((l) => l.exitCriteria?.some((c) => c.id === criterionId))) return
        const now = Date.now()
        const toggled = toggleCriterion(item, criterionId, now, currentAuthor())
        if (toggled === item) return
        const name = criterionTextOf(state.lanes, criterionId)
        // Keep the note within the 2,000-character item-log text ceiling even for a maximal criterion.
        const shown = name ? (name.length > 1_950 ? `${name.slice(0, 1_949)}…` : name) : undefined
        const note = `${ticked ? 'Unticked' : 'Ticked'} exit criterion${shown ? ` “${shown}”` : ''}`
        const logged: Item = { ...toggled, log: [...(toggled.log ?? []), logEntry('edited', note)] }
        const cleared = state.moveBlocked?.itemId === itemId ? { moveBlocked: null } : {}
        set({ items: writeItems(state, (i) => (i.id === itemId ? logged : i)), ...cleared })
      },

      addChecklistItem: (itemId, text) => {
        const t = text.trim()
        if (!t) return
        set({
          items: writeItems(get(), (i) =>
            i.id === itemId ? { ...i, checklist: [...(i.checklist ?? []), { id: uid(), text: t, done: false }] } : i,
          ),
        })
      },
      toggleChecklistItem: (itemId, entryId) => {
        const now = Date.now()
        set({ items: writeItems(get(), (i) => (i.id === itemId ? withToggledChecklistEntry(i, entryId, now) : i)) })
      },
      moveChecklistItem: (itemId, entryId, delta) =>
        set({
          items: writeItems(get(), (i) => {
            if (i.id !== itemId) return i
            const list = [...(i.checklist ?? [])]
            const idx = list.findIndex((c) => c.id === entryId)
            const to = idx + delta
            if (idx < 0 || to < 0 || to >= list.length) return i
            ;[list[idx], list[to]] = [list[to], list[idx]]
            return { ...i, checklist: list }
          }),
        }),
      removeChecklistItem: (itemId, entryId) =>
        set({
          items: writeItems(get(), (i) =>
            i.id === itemId ? { ...i, checklist: (i.checklist ?? []).filter((c) => c.id !== entryId) } : i,
          ),
        }),

      /** Split a leaf cell into a container of the given orientation, with N sub-lanes. */
      splitLane: (laneId, orientation, count = 2) => {
        const state = get()
        const lane = state.lanes.find((l) => l.id === laneId)
        if (!lane || boardLocked(state, lane.boardId)) return
        // The kernel carries the rulebook; the board adds only what a Lane carries beyond a node.
        const { nodes, created, firstChildId } = splitLaneNodes(state.lanes, laneId, orientation, uid, count)
        if (created.length === 0) return
        // The kernel only knows nodes; the board's lanes carry a board and a flow too.
        const createdIds = new Set(created.map((c) => c.id))
        const lanes = nodes.map((n) => (createdIds.has(n.id) ? { ...n, boardId: lane.boardId, flowId: lane.flowId } : n))
        const placements = state.placements.map((p) => (p.laneId === laneId ? toLane(state.placements, p, firstChildId) : p))
        // The cards in the split cell change cell because the board was edited, not because a
        // person moved them — so the history records the move and says what made it.
        const movedIds = new Set(state.placements.filter((p) => p.laneId === laneId).map((p) => p.itemId))
        const items = state.items.map((i) =>
          movedIds.has(i.id)
            ? { ...i, log: [...(i.log ?? []), moved(lanes, lane.boardId, laneId, firstChildId, 'lane split')] }
            : i,
        )
        set({ lanes, placements, items })
        recordBoardChange(lane.boardId, `split the lane “${lane.name || 'column'}”`)
      },

      setLaneOrientation: (laneId, orientation) => {
        const state = get()
        const lane = state.lanes.find((l) => l.id === laneId)
        if (lane && boardLocked(state, lane.boardId)) return
        set({ lanes: setLaneOrientationNode(state.lanes, laneId, orientation) })
        if (lane) recordBoardChange(lane.boardId, `changed “${lane.name || 'the lane'}” to ${orientation}`)
      },

      moveLane: (laneId, delta) => {
        const state = get()
        const lane = state.lanes.find((l) => l.id === laneId)
        if (lane && boardLocked(state, lane.boardId)) return
        set({ lanes: moveLaneNode(state.lanes, laneId, delta) })
        if (lane) recordBoardChange(lane.boardId, `moved the lane “${lane.name || 'lane'}”`)
      },

      addLane: (parentId) => {
        const state = get()
        const parent = state.lanes.find((l) => l.id === parentId)
        if (!parent || boardLocked(state, parent.boardId)) return
        const { nodes, created } = addLaneNode(state.lanes, parentId, uid)
        if (!created) return // the board root stays four columns; refine by splitting
        set({
          lanes: nodes.map((n) => (n.id === created.id ? { ...n, boardId: parent.boardId, flowId: parent.flowId } : n)),
        })
        recordBoardChange(parent.boardId, `added the lane “${created.name}” to “${parent.name || 'the board'}”`)
      },

      insertLaneAfter: (laneId) => {
        const state = get()
        const lane = state.lanes.find((l) => l.id === laneId)
        if (!lane || boardLocked(state, lane.boardId)) return
        const { nodes, created } = insertLaneAfterNode(state.lanes, laneId, uid)
        if (!created) return // typed columns are fixed in place; insert only among sub-lanes
        set({
          lanes: nodes.map((n) => (n.id === created.id ? { ...n, boardId: lane.boardId, flowId: lane.flowId } : n)),
        })
        recordBoardChange(lane.boardId, `added the lane “${created.name}” after “${lane.name || 'lane'}”`)
      },

      duplicateLane: (laneId) => {
        const state = get()
        const src = state.lanes.find((l) => l.id === laneId)
        if (!src || boardLocked(state, src.boardId)) return
        // Clones are spread from the original lanes, so they carry the board and
        // flow with them — the kernel only knows nodes.
        const { nodes, created } = duplicateLaneNode(state.lanes, laneId, uid)
        // A copied cell keeps its criteria's texts but not their ids: ticks belong to one cell.
        const copied = new Set(created.map((l) => l.id))
        set({ lanes: nodes.map((l) => (copied.has(l.id) ? withFreshCriterionIds(l, uid) : l)) })
        recordBoardChange(src.boardId, `duplicated the lane “${src.name || 'lane'}”`)
      },

      toggleCollapse: (laneId) =>
        set({ collapsedLanes: { ...get().collapsedLanes, [laneId]: !get().collapsedLanes[laneId] } }),

      removeLane: (laneId) => {
        const state = get()
        const lane = state.lanes.find((l) => l.id === laneId)
        if (!lane || boardLocked(state, lane.boardId)) return false
        const cardsLane = kindOf(state.flows, lane.flowId) !== 'initiatives'
        // A cards column is removed only when it is empty: a design action is not a move, and a
        // card changing cell because a column went is exactly the accident this prevents. A split
        // is not folded over work either — folding lifts the survivor's cards to the parent.
        if (cardsLane && laneHoldsCards(state.lanes, state.placements, laneId)) return false
        const { nodes, vanished, to } = removeLaneNodes(
          state.lanes,
          laneId,
          cardsLane ? (survivingId) => !laneHoldsCards(state.lanes, state.placements, survivingId) : undefined,
        )
        if (vanished.size === 0) return false // top-level columns are fixed; refine, don't delete

        if (cardsLane) {
          // Nothing to rehome: the removed subtree held no card, and the fold only happened over
          // an empty survivor. The design changes; no card does.
          set({ lanes: nodes })
          recordBoardChange(lane.boardId, `removed the lane “${lane.name || 'lane'}”`)
          return true
        }

        // The initiatives flow keeps its own rule: an initiative is arranged in a cell, and a cell
        // can be retired with its initiatives moved beside it — recorded, so the history says why.
        const from = new Map(state.placements.filter((p) => vanished.has(p.laneId)).map((p) => [p.itemId, p.laneId]))
        set({
          lanes: nodes,
          placements: state.placements.map((p) => (vanished.has(p.laneId) ? toLane(state.placements, p, to) : p)),
          items: state.items.map((i) => {
            if (!from.has(i.id)) return i
            const entry = moved(state.lanes, lane.boardId, from.get(i.id), to, 'lane removed')
            return { ...i, updatedAt: entry.at, log: [...(i.log ?? []), entry] }
          }),
        })
        // A retired cell's initiatives were moved beside it; those entries are facts about them.
        const after = get()
        for (const id of from.keys()) void appendHistory(id, addedLog(state, after, id))
        recordBoardChange(lane.boardId, `removed the lane “${lane.name || 'lane'}”`)
        return true
      },


      renameLane: (laneId, name) => {
        const state = get()
        const lane = state.lanes.find((l) => l.id === laneId)
        if (lane && boardLocked(state, lane.boardId)) return
        set({ lanes: state.lanes.map((l) => (l.id === laneId ? { ...l, name } : l)) })
        if (lane && lane.name !== name) recordBoardChange(lane.boardId, `renamed the lane “${lane.name || 'lane'}” to “${name}”`)
      },
      setLaneWip: (laneId, wipLimit) => {
        const state = get()
        const lane = state.lanes.find((l) => l.id === laneId)
        if (lane && boardLocked(state, lane.boardId)) return
        set({ lanes: state.lanes.map((l) => (l.id === laneId ? { ...l, wipLimit } : l)) })
        if (lane) {
          recordBoardChange(
            lane.boardId,
            wipLimit === undefined
              ? `removed the WIP limit from “${lane.name || 'lane'}”`
              : `set the WIP limit of “${lane.name || 'lane'}” to ${wipLimit}`,
          )
        }
      },
      setLaneDescription: (laneId, description) => {
        const state = get()
        const lane = state.lanes.find((l) => l.id === laneId)
        if (lane && boardLocked(state, lane.boardId)) return
        set({ lanes: state.lanes.map((l) => (l.id === laneId ? { ...l, description } : l)) })
        if (lane) recordBoardChange(lane.boardId, `changed the policy of “${lane.name || 'lane'}”`)
      },
      setLaneKind: (laneId, kind) => {
        const state = get()
        const lane = state.lanes.find((l) => l.id === laneId)
        // The mark is a delivery fact: offers and writes agree that initiatives lanes carry none.
        if (!lane || boardLocked(state, lane.boardId) || kindOf(state.flows, lane.flowId) !== 'cards') return
        if (lane.kind === kind) return
        set({ lanes: state.lanes.map((l) => (l.id === laneId ? { ...l, kind } : l)) })
        recordBoardChange(
          lane.boardId,
          `marked “${lane.name || 'lane'}” as ${kind === 'queue' ? 'a queue' : 'active work'}`,
        )
      },

      setLaneExitCriteria: (laneId, criteria) => {
        const state = get()
        const lane = state.lanes.find((l) => l.id === laneId)
        if (!lane || boardLocked(state, lane.boardId)) return
        const seen = new Set<string>()
        const kept = criteria
          .filter((c) => c.id && c.text.trim() && !seen.has(c.id) && seen.add(c.id))
          .slice(0, MAX_EXIT_CRITERIA)
          .map((c) => ({ id: c.id, text: c.text.slice(0, MAX_CRITERION_TEXT) }))
        // Leaving the field without a change is no change: nothing written, nothing in the board's log.
        const before = lane.exitCriteria ?? []
        if (kept.length === before.length && kept.every((c, i) => c.id === before[i]!.id && c.text === before[i]!.text)) return
        set({
          lanes: get().lanes.map((l) => {
            if (l.id !== laneId) return l
            const { exitCriteria: _criteria, ...rest } = l
            return kept.length > 0 ? { ...rest, exitCriteria: kept } : rest
          }),
        })
        recordBoardChange(lane.boardId, `changed the exit criteria of “${lane.name || 'lane'}”`)
      },

      setParent: (childId, parentId) => {
        const state = get()
        if (itemLocked(state, childId) || (parentId ? itemLocked(state, parentId) : false)) {
          announce('Archived boards are read-only.')
          return
        }
        const before = decompositionParent(childId, state.edges)
        // A parent is always an initiative, and an item is never its own ancestor — the rule
        // lives in `canSetParent`, where a drop preview reads it too. Refused rather than
        // corrected, and refused *before* the old parent is dropped: asking for something
        // impossible must not quietly detach the item instead.
        const refusal = parentId
          ? parentRefusal(childId, parentId, state, state.issueTypes)
          : inDiscovery(childId, state)
            ? 'discovery'
            : undefined
        const after = parentId && !refusal ? parentId : undefined
        const child = state.items.find((i) => i.id === childId)?.title ?? 'The item'
        const target = state.items.find((i) => i.id === parentId)?.title ?? 'that item'
        // Discovery options stay organized by type and tags: they have no parent while in
        // discovery, and removing one from a legacy decomposition is refused the same way.
        if (refusal === 'discovery') {
          announce(`${child} is a discovery option: it has no parent until it is committed.`)
          return
        }
        // A mapped initiative is a root by rule: its leaves are the objective's work, and giving it
        // a parent would count the same work under another outcome — and leave the initiative's own
        // rollup and the objective's percentage disagreeing. Refused rather than corrected: clear it
        // first if the work really belongs to the other outcome.
        if (refusal === 'serves_objective') {
          const serves = state.edges.find((e) => e.kind === 'attribution' && e.to === childId)
          const objective = state.objectives.find((o) => o.id === serves?.from)?.title ?? 'an objective'
          announce(`${child} serves ${objective}: clear that objective before rolling it up to ${target}.`)
          return
        }
        if (parentId && refusal) {
          announce(`${child} cannot roll up to ${target}: a parent must be another initiative, and nothing can be its own ancestor.`)
          return
        }
        // Nothing changed, nothing to say: the log records decisions, not gestures.
        if ((before ?? undefined) === after) return
        const title = (id: string | undefined) => state.items.find((i) => i.id === id)?.title ?? id
        const edges = state.edges.filter((e) => !(e.kind === 'decomposition' && e.to === childId))
        set({
          edges: after ? [...edges, { id: uid(), kind: 'decomposition', from: after, to: childId }] : edges,
          items: writeItems(
            state,
            (i) =>
              i.id === childId
                ? {
                    ...i,
                    log: [
                      ...(i.log ?? []),
                      logEntry('edited', after ? `Rolls up to ${title(after)}` : `No longer rolls up to ${title(before)}`),
                    ],
                  }
                : i,
            new Map([[childId, after ?? null]]),
          ),
        })
        announce(after ? `${child} now rolls up to ${title(after)}.` : `${child} no longer rolls up to anything.`)
      },

      setParents: (itemIds, parentId) => {
        const state = get()
        if (itemIds.length === 0) return false
        if (itemLocked(state, parentId) || itemIds.some((id) => itemLocked(state, id))) return false
        // One rule, judged for the whole selection *before* anything is written: a gesture that
        // half-applies is worse than one that refuses. The list the user chose from excludes what
        // this would refuse, so a refusal here means the hierarchy moved under them.
        if (!itemIds.every((id) => canSetParent(id, parentId, state, state.issueTypes))) return false
        const ids = new Set(itemIds)
        const parent = state.items.find((i) => i.id === parentId)
        set({
          edges: [
            // The old parent goes with the new one in a single write: an item has one at most.
            ...state.edges.filter((e) => !(e.kind === 'decomposition' && ids.has(e.to))),
            ...itemIds.map((id) => ({ id: uid(), kind: 'decomposition' as const, from: parentId, to: id })),
          ],
          items: writeItems(
            state,
            (i) =>
              // Only what changed is recorded: the log is decisions, not gestures.
              ids.has(i.id) && decompositionParent(i.id, state.edges) !== parentId
                ? { ...i, log: [...(i.log ?? []), logEntry('edited', `Rolls up to ${parent?.title ?? parentId}`)] }
                : i,
            new Map(itemIds.map((id) => [id, parentId] as const)),
          ),
        })
        return true
      },

      addChecklistEntry: (itemId, text) => {
        const value = text.trim()
        if (!value) return
        set({ items: writeItems(get(), (i) => (i.id === itemId ? withChecklistEntry(i, { id: uid(), text: value, done: false }) : i)) })
      },

      setChecklistEntryText: (itemId, entryId, text) => {
        set({ items: writeItems(get(), (i) => (i.id === itemId ? withChecklistEntryText(i, entryId, text) : i)) })
      },

      toggleChecklistEntry: (itemId, entryId) => {
        const now = Date.now()
        set({ items: writeItems(get(), (i) => (i.id === itemId ? withToggledChecklistEntry(i, entryId, now) : i)) })
      },

      setChecklistEntryAssignee: (itemId, entryId, personId) => {
        set({ items: writeItems(get(), (i) => (i.id === itemId ? withChecklistEntryAssignee(i, entryId, personId) : i)) })
      },

      setChecklistEntryDue: (itemId, entryId, day) => {
        set({ items: writeItems(get(), (i) => (i.id === itemId ? withChecklistEntryDue(i, entryId, day) : i)) })
      },

      removeChecklistEntry: (itemId, entryId) => {
        set({ items: writeItems(get(), (i) => (i.id === itemId ? withoutChecklistEntry(i, entryId) : i)) })
      },

      linkTeamInitiative: (parentId, boardId, title) => {
        const state = get()
        if (boardLocked(state, boardId) || itemLocked(state, parentId)) return
        const flow = initiativesFlow(state.flows, boardId)
        const lane = flow ? leafLanes(state.lanes, flow.id)[0] : undefined
        const typeId = state.issueTypes.find((t) => t.name === 'Initiative')?.id ?? state.issueTypes[0]?.id
        if (!lane || !typeId) return
        const item = createdItem({ id: uid(), title, typeId, createdAt: Date.now(), ...creator(), log: [logEntry('created')] })
        set({
          items: [...state.items, item],
          placements: [...state.placements, { id: uid(), boardId, itemId: item.id, laneId: lane.id, laneEnteredAt: Date.now() }],
          edges: [...state.edges, { id: uid(), kind: 'decomposition', from: parentId, to: item.id }],
        })
        noteItemArrival(item.id, set, get)
        get().appendBoardActivity(activityEvent(boardId, 'card.created', item.id))
      },

      addDependency: (dependencyId, dependentId, reason) => {
        const state = get()
        if (itemLocked(state, dependencyId) || itemLocked(state, dependentId)) return false
        if (state.links.some((l) => l.from === dependencyId && l.to === dependentId)) return false
        const graph = { items: state.items, edges: state.edges, links: state.links, placements: state.placements, lanes: state.lanes }
        if (!canDepend(dependentId, dependencyId, graph)) return false
        const waitsOn = state.items.find((i) => i.id === dependencyId)?.title ?? 'something'
        set({
          links: [...state.links, { id: uid(), from: dependencyId, to: dependentId, reason }],
          // The relationship belongs in the dependent's history: it is the card whose plans
          // changed. The other end keeps its own story when someone looks at it.
          items: writeItems(state, (i) =>
            i.id === dependentId ? { ...i, log: [...(i.log ?? []), logEntry('linked', `waits on ${waitsOn}`)] } : i,
          ),
        })
        return true
      },

      removeDependency: (dependencyId, dependentId) => {
        const state = get()
        if (itemLocked(state, dependencyId) || itemLocked(state, dependentId)) return
        if (!state.links.some((l) => l.from === dependencyId && l.to === dependentId)) return
        const waited = state.items.find((i) => i.id === dependencyId)?.title ?? 'something'
        set({
          links: state.links.filter((l) => !(l.from === dependencyId && l.to === dependentId)),
          items: writeItems(state, (i) =>
            i.id === dependentId ? { ...i, log: [...(i.log ?? []), logEntry('unlinked', `no longer waits on ${waited}`)] } : i,
          ),
        })
      },

      setAttribution: (itemId, objectiveId, on) => {
        const state = get()
        if (itemLocked(state, itemId)) return
        // Only a root initiative can serve an objective: its subtree is then the objective's work,
        // and roots never overlap. A nested initiative inherits its parent's objective through the
        // decomposition, and a card is never mapped at all.
        if (on && !canServeObjective(state.items.find((i) => i.id === itemId), state, state.issueTypes)) return
        const serves = state.edges.filter((e) => e.kind === 'attribution' && e.to === itemId)
        if (!on) {
          const removed = state.edges.filter(
            (e) => e.kind === 'attribution' && e.from === objectiveId && e.to === itemId,
          )
          if (removed.length === 0) return
          set({ edges: state.edges.filter((e) => !removed.includes(e)) })
          // The board and the account answer together: a refusal puts the edge back and says why.
          void saveAttribution(itemId, objectiveId, false).then((message) => {
            if (!message) return
            const current = get()
            if (current.edges.some((e) => e.kind === 'attribution' && e.to === itemId)) return
            set({ edges: [...current.edges, ...removed] })
            announce(message)
          })
          return
        }
        // An initiative serves **one** objective, so mapping it to a second *moves* it — the same
        // shape as `setParent`, where at most one and choosing again is how you change your mind.
        // Nothing accumulates, and nothing is refused: the choice replaces the choice.
        if (serves.some((e) => e.from === objectiveId)) return
        const edge = { id: uid(), kind: 'attribution' as const, from: objectiveId, to: itemId }
        set({
          edges: [...state.edges.filter((e) => !(e.kind === 'attribution' && e.to === itemId)), edge],
        })
        void saveAttribution(itemId, objectiveId, true).then((message) => {
          if (!message) return
          const current = get()
          // Another choice landed while this one was in flight; the newer choice stands.
          if (!current.edges.some((e) => e.id === edge.id)) return
          set({
            edges: [
              ...current.edges.filter((e) => !(e.kind === 'attribution' && e.to === itemId)),
              ...serves.filter((e) => e.from !== objectiveId),
            ],
          })
          announce(message)
        })
      },

      blockItem: (itemId, reason) => {
        const note = reason?.trim() || undefined
        set({
          items: writeItems(get(), (i) =>
            i.id === itemId
              ? { ...i, blocked: true, blockedReason: note, log: [...(i.log ?? []), logEntry('blocked', note)] }
              : i,
          ),
        })
      },

      unblockItem: (itemId, note) => {
        const text = note?.trim() || undefined
        set({
          items: writeItems(get(), (i) =>
            i.id === itemId
              ? { ...i, blocked: false, blockedReason: undefined, log: [...(i.log ?? []), logEntry('unblocked', text)] }
              : i,
          ),
        })
      },

      addLogNote: (itemId, note, mentions) => {
        set({
          items: writeItems(get(), (i) =>
            i.id === itemId ? { ...i, log: [...(i.log ?? []), logEntry('noted', note, mentions)] } : i,
          ),
        })
        // A note is a person speaking on the card, so it subscribes them to what happens next.
        get().setWatching(itemId, true)
      },

      recordHistory: (itemId, entries) =>
        set((state) => {
          const index = state.items.findIndex((item) => item.id === itemId)
          if (index < 0 || itemLocked(state, itemId)) return state
          const item = state.items[index]
          const log = mergeLog(item.log, entries)
          // History is append-only, so an unchanged length is an unchanged log.
          if (log.length === (item.log ?? []).length) return state
          const items = [...state.items]
          items[index] = { ...item, log }
          return { items }
        }),

      logTextEdit: (itemId, field, before) => {
        const state = get()
        const item = state.items.find((i) => i.id === itemId)
        if (!item) return
        const now = field === 'title' ? item.title : item.description ?? ''
        if (now.trim() === before.trim()) return
        const note = field === 'title' ? `title: "${clip(before.trim())}" → "${clip(now.trim())}"` : 'description edited'
        const entry = field === 'description' ? descriptionEditEntry(before, now, note) : logEntry('edited', note)
        set({
          items: writeItems(state, (i) => (i.id === itemId ? { ...i, log: [...(i.log ?? []), entry] } : i)),
        })
      },

      archiveItem: (itemId, note) => {
        const state = get()
        const ids = new Set([itemId, ...descendants(itemId, state)])
        set({ items: fileAway(state, ids, Date.now(), note, new Set([itemId])) })
      },

      unarchiveItem: (itemId) => {
        const state = get()
        if (itemLocked(state, itemId)) return
        // A live item may not have an archived ancestor. Restoring a child of a filed-away parent
        // would create exactly that broken tree, so refuse and name the door that is still closed.
        let ancestorId = decompositionParent(itemId, state.edges)
        const seen = new Set<string>()
        while (ancestorId && !seen.has(ancestorId)) {
          seen.add(ancestorId)
          const ancestor = state.items.find((i) => i.id === ancestorId)
          if (ancestor?.archived) {
            const child = state.items.find((i) => i.id === itemId)?.title ?? 'This item'
            announce(`${child} cannot be restored: its parent ${ancestor.title} is still filed away. Restore that first.`)
            return
          }
          ancestorId = decompositionParent(ancestorId, state.edges)
        }
        const ids = new Set([itemId, ...descendants(itemId, state)])
        // If the cell an archived item sat in was redesigned away, restore it to the first cell
        // of the stage its last move names (or the board's discovery Ideas cell).
        const placements = state.placements.map((placement) => {
          if (!ids.has(placement.itemId)) return placement
          if (state.lanes.some((lane) => lane.id === placement.laneId)) return placement
          const item = state.items.find((entry) => entry.id === placement.itemId)
          const lastStage = [...(item?.log ?? [])].reverse().find((entry) => entry.toStage)?.toStage
          const boardFlows = state.flows.filter((flow) => flow.boardId === placement.boardId)
          const preferred = [
            ...boardFlows.filter((flow) => flow.kind === 'discovery'),
            ...boardFlows.filter((flow) => flow.kind !== 'discovery'),
          ]
          for (const flow of preferred) {
            const leaf = leafLanes(state.lanes, flow.id).find(
              (lane) => !lastStage || effectiveStage(state.lanes, lane.id) === lastStage,
            )
            if (leaf) return { ...placement, laneId: leaf.id, laneEnteredAt: Date.now() }
          }
          const fallbackFlow = preferred[0]
          const fallback = fallbackFlow ? leafLanes(state.lanes, fallbackFlow.id)[0] : undefined
          return fallback ? { ...placement, laneId: fallback.id } : placement
        })
        set({
          placements,
          items: writeItems(state, (i) =>
            ids.has(i.id) && i.archived
              ? {
                  ...i,
                  archived: false,
                  archivedAt: undefined,
                  // The verdict belongs to the filing, not to the item: restored work is back in
                  // play, and filing it again asks the question again.
                  discarded: undefined,
                  log: [...(i.log ?? []), logEntry('unarchived')],
                }
              : i,
          ),
        })
      },

      runAutoArchive: () => {
        const state = get()
        // The demo is a fixed snapshot: every date in it is relative to the demo's own "today",
        // not to the wall clock (`SEED_TODAY`). A rule that reads the clock would file the example
        // the product hands out before anybody had looked at it — so the untouched demo is exempt.
        // Any edit makes it the person's workspace, and from then on the week applies to it too.
        if (isDemoWorkspace(state)) return
        // One week, always: finished work is filed once it has been done that long. Not a setting —
        // see `AUTO_ARCHIVE_DAYS` — so there is no stored value here to be unset or out of date.
        const cutoff = Date.now() - AUTO_ARCHIVE_DAYS * 86_400_000
        const candidates = state.items.filter(
          (i) => !i.archived && statusOf(i.id, state).resolved && (i.resolvedAt ?? i.createdAt) <= cutoff,
        )
        const ids = subtreeRoots(candidates.map((i) => i.id), state)
        if (ids.size === 0) return
        set({ items: fileAway(state, ids, Date.now()) })
      },

      deleteItem: (itemId) => {
        const state = get()
        if (itemLocked(state, itemId)) return
        set({
          items: state.items.filter((i) => i.id !== itemId),
          placements: state.placements.filter((p) => p.itemId !== itemId),
          // Drop the card's parent edge AND its children's edges (children lose their parent);
          // plus any attribution to the card. Links in either direction are removed too.
          edges: state.edges.filter(
            (e) =>
              !(e.kind === 'decomposition' && (e.from === itemId || e.to === itemId)) &&
              !(e.kind === 'attribution' && e.to === itemId),
          ),
          links: state.links.filter((l) => l.from !== itemId && l.to !== itemId),
          selectedItemId: state.selectedItemId === itemId ? null : state.selectedItemId,
        })
        recordDeletedItems(state, new Set([itemId]))
      },
    }),
    {
      name: PERSIST_KEY,
      version: PERSIST_VERSION,
      // Where the workspace lives is the adapter's business, not the store's: `chooseRepository`
      // answers with the browser's own storage today, and with the server's once the write path
      // exists (task 118.3). Everything below is unchanged either way.
      storage: gatedStorage,
      // Reshaped board model; older state is reseeded (see migratePersisted).
      migrate: (persisted, version) => migratePersisted(persisted, version) as Store,
      // While editing, persist the pre-edit (draft) design so a reload reverts to it.
      partialize: persistedSlice,
    },
  ),
)

// The helpers outside this file read the store through one bound handle, and the identity a log
// entry is stamped with is kept in step by a subscription — a copy set at every entry could fall out
// of step, and a wrong author is worse than none.
bindStore(useStore)
setCurrentAuthor(useStore.getState().meUserId)
useStore.subscribe((state) => setCurrentAuthor(state.meUserId))

// What was held before this page loaded is still held, and the toolbar says so from the first draw.
useSync.setState({ waiting: queue.size() })

if (typeof window !== 'undefined') {
  // A connection that comes back is the moment a queue can move; the person does not reload.
  window.addEventListener('online', () => {
    useSync.getState().reachable()
    void flushQueue()
  })
}

// Signing in is what makes a held change sendable at all, and what makes a change elsewhere visible.
useAuth.subscribe((state, previous) => {
  // Only the person signing in or out changes which workspace this is; a rename or another auth
  // reading (the workspace name in the shell) must not re-read and re-import the workspace.
  if (state.user === previous.user) return
  if (state.user) {
    const userId = state.user.id
    // What the account holds, once the queue has moved: adopting before the flush would write over
    // work that was accepted here and has not been sent yet.
    void flushQueue().then(() => reflectAccount(userId))
    startLive()
  } else {
    stopLive()
  }
})

/**
 * A card that changed elsewhere.
 *
 * Adopted only when the revision is greater, which is what makes an echo a no-op: the tab that
 * wrote already holds that revision, so it has nothing to do and writes nothing back.
 */
onFeedExpired(() => {
  // The cursor fell behind retention. A full read is the only answer that cannot leave a gap.
  const user = useAuth.getState().user
  if (user) void reflectAccount(user.id)
})

onLiveItem((item) => {
  useStore.setState((state) => {
    const index = state.items.findIndex((local) => local.id === item.id)
    // Nothing to do when this tab already has it — which is what an echo is, and why answering one
    // would be writing back what you were just told.
    if (index < 0 || (item.rev ?? 0) <= (state.items[index].rev ?? 0)) return state

    const items = [...state.items]
    const local = state.items[index]
    // The feed carries the card, not its history: adopting it must not take away a log this
    // browser has already read or written.
    items[index] = { ...item, ...(local.log?.length ? { log: mergeLog(local.log, item.log) } : {}) }
    return { items }
  })
})

if (typeof document !== 'undefined') {
  // A tab that is looked at again catches up before it is read.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) startLive()
  })
}
