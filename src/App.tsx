import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ElementType } from 'react'
import { BoardView } from './components/BoardView'
import { StorageBanner } from './components/StorageBanner'
import { QuarantineBanner } from './components/QuarantineBanner'
import { StaleTabBanner } from './components/StaleTabBanner'
import { Announcer } from './components/Announcer'
import { MoveBlockedNotice } from './components/MoveBlockedNotice'
import { ErrorBoundary } from './components/ErrorBoundary'

import { Overlays } from './components/Overlays'
import { TopBar } from './components/TopBar'
import { ViewBar } from './components/ViewBar'
import { boardViews, viewBarSplit } from './components/boardViews'
import { boardCardTypeId, canAddInitiative, initiativeTypeId, isAggregating, isPortfolio } from './domain/board'
import { cardsFlows, initiativesFlow } from './domain/flows'
import { leafLanes } from './domain/lanes'
import { useUrl } from './lib/useUrl'
import { useSignedInPerson } from './lib/identity'
import { useStructureSync } from './lib/structure'
import { useVocabularySync } from './lib/vocabularySync'
import { draftChanged, isBoardSurface, useStore } from './store'
import { viewOf } from './lib/url'
import { headingFor } from './lib/title'
import { cn } from './lib/utils'
import { HANDHELD_QUERY, matches, useHandheld, usePhone } from './lib/viewport'
import {
  loadFilesView,
  loadTodayView,
  loadedFilesView,
  loadedTodayView,
} from './lib/workspacePreload'

/**
 * The board is the app's own path, so it is downloaded with the app. The workspace home — the
 * default screen — and every other screen are fetched the first time they are drawn.
 *
 * The placeholder is full height on purpose. It is what the screen will occupy, so a slow
 * connection shows a gap that is about to fill rather than a page that jumps when it does.
 */
/** Render a preloaded workspace screen on the first pass; a cold screen still uses its lazy shell. */
function preloaded<T>(loaded: () => T | undefined, fallback: ElementType, pick: (module: T) => ElementType) {
  return function Screen() {
    const module = loaded()
    const Component = module ? pick(module) : fallback
    return <Component />
  }
}

const BoardWorkspace = lazy(() => import('./components/BoardWorkspace').then((m) => ({ default: m.BoardWorkspace })))
const TodayScreen = preloaded(loadedTodayView, lazy(() => loadTodayView().then((m) => ({ default: m.TodayView }))), (m) => m.TodayView)
const FilesScreen = preloaded(loadedFilesView, lazy(() => loadFilesView().then((m) => ({ default: m.FilesView }))), (m) => m.FilesView)
const AdminView = lazy(() => import('./components/AdminView').then((m) => ({ default: m.AdminView })))
const ArchiveView = lazy(() => import('./components/ArchiveView').then((m) => ({ default: m.ArchiveView })))
const MyWorkView = lazy(() => import('./components/MyWorkView').then((m) => ({ default: m.MyWorkView })))
const ManagementDashboard = lazy(() => import('./components/ManagementDashboard').then((m) => ({ default: m.ManagementDashboard })))
const MetricsView = lazy(() => import('./components/MetricsView').then((m) => ({ default: m.MetricsView })))
const PlanningView = lazy(() => import('./components/PlanningView').then((m) => ({ default: m.PlanningView })))
const WorkMapView = lazy(() => import('./components/WorkMapView').then((m) => ({ default: m.WorkMapView })))
const DiscoveryView = lazy(() => import('./components/DiscoveryView').then((m) => ({ default: m.DiscoveryView })))
const EndToEndView = lazy(() => import('./components/EndToEndView').then((m) => ({ default: m.EndToEndView })))
const TimelineView = lazy(() => import('./components/TimelineView').then((m) => ({ default: m.TimelineView })))

const ItemPanel = lazy(() => import('./components/ItemPanel').then((m) => ({ default: m.ItemPanel })))
const CommandPalette = lazy(() => import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette })))
const BoardSettings = lazy(() => import('./components/BoardSettings').then((m) => ({ default: m.BoardSettings })))
const BulkActions = lazy(() => import('./components/BulkActions').then((m) => ({ default: m.BulkActions })))
const FilterPanel = lazy(() => import('./components/FilterPanel').then((m) => ({ default: m.FilterPanel })))
const BoardActivityPanel = lazy(() => import('./components/BoardActivityPanel').then((m) => ({ default: m.BoardActivityPanel })))
const BoardSearchView = lazy(() => import('./components/BoardSearchView').then((m) => ({ default: m.BoardSearchView })))
const ConfirmDialog = lazy(() => import('./components/ConfirmDialog').then((m) => ({ default: m.ConfirmDialog })))
const ReasonDialog = lazy(() => import('./components/ReasonDialog').then((m) => ({ default: m.ReasonDialog })))

function ViewLoading({ view }: { view: string }) {
  if (!['boards', 'today', 'files', 'admin'].includes(view)) return <div aria-busy="true" className="h-full w-full" />
  return (
    <div aria-busy="true" data-view-loading={view} className="view-loading">
      <div className="view-loading-rail">
        {[0, 1, 2, 3, 4].map((n) => (
          <div key={n} className="view-loading-bar h-7 rounded-md" />
        ))}
      </div>
      <div className="view-loading-main">
        <div className="view-loading-title" />
        <div className="view-loading-panel h-10" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="view-loading-card" />
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * A side panel's placeholder while its code arrives: the panel's own place — a column beside the
 * board, or the whole of a handheld screen — so nothing flashes at the column's width first.
 */
const PANEL_LOADING =
  'h-full w-[460px] shrink-0 border-l border-slate-300 handheld:fixed handheld:inset-0 handheld:z-[46] handheld:h-auto handheld:w-auto handheld:border-0'

export default function App() {
  const boards = useStore((s) => s.boards)
  const boardId = useStore((s) => s.boardId)
  const saveEdit = useStore((s) => s.saveEdit)
  const cancelEdit = useStore((s) => s.cancelEdit)
  const selectedItemId = useStore((s) => s.selectedItemId)
  const editMode = useStore((s) => s.editMode)
  const showMetrics = useStore((s) => s.showMetrics)
  const showPlanning = useStore((s) => s.showPlanning)
  const showWorkMap = useStore((s) => s.showWorkMap)
  const showDiscovery = useStore((s) => s.showDiscovery)
  const showEndToEnd = useStore((s) => s.showEndToEnd)
  const showDashboard = useStore((s) => s.showDashboard)
  const showArchive = useStore((s) => s.showArchive)
  const showSearch = useStore((s) => s.showSearch)
  const showTimeline = useStore((s) => s.showTimeline)
  const showBoards = useStore((s) => s.showBoards)
  const showToday = useStore((s) => s.showToday)
  const showFiles = useStore((s) => s.showFiles)
  const showAdmin = useStore((s) => s.showAdmin)
  const showMyWork = useStore((s) => s.showMyWork)
  const multiSelect = useStore((s) => s.multiSelect)
  const confirm = useStore((s) => s.confirm)
  const wipPrompt = useStore((s) => s.wipPrompt)
  // The tabs go through the same door the URL does, so a tab and a link mean the same thing.
  const setView = useStore((s) => s.setView)
  const showFilters = useStore((s) => s.showFilters)
  const showBoardActivity = useStore((s) => s.showBoardActivity)
  const view = useStore(viewOf)
  const heading = headingFor({ view, board: boards.find((board) => board.id === boardId)?.name })
  // Discovery sits to the left of Delivery: moving between the two sweeps the entering board
  // in from the side it lives on, while a fade keeps the shared cards feeling like one board.
  // Other view changes arrive without motion; the stylesheet's reduced-motion rule makes this
  // instant when the system asks for less movement.
  const [viewSwap, setViewSwap] = useState<'forward' | 'back' | null>(null)
  const priorView = useRef(view)
  useLayoutEffect(() => {
    const previous = priorView.current
    priorView.current = view
    if (previous === 'discovery' && view === 'board') setViewSwap('forward')
    else if (previous === 'board' && view === 'discovery') setViewSwap('back')
    else setViewSwap(null)
  }, [view])
  const viewSwapLabel =
    viewSwap === 'forward'
      ? 'discovery-to-delivery'
      : viewSwap === 'back'
        ? 'delivery-to-discovery'
        : undefined
  // The filter panel belongs to the board surface: it narrows one board, so it does not trail
  // into the dashboard, timeline, archive, objectives, the workspace or My work. Leaving for a
  // view keeps the choice — coming back shows it again.
  const boardSurface = useStore(isBoardSurface)
  const showBoardSettings = useStore((s) => s.showBoardSettings)
  const runAutoArchive = useStore((s) => s.runAutoArchive)
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  // Whether the open design differs from the board it was drafted from — the bar's Save reads
  // it, so it is compared only when a design slice is replaced, not on every render. Selecting
  // the answer itself keeps a card move (a placements change with no draft open) from redrawing
  // the whole app around the board.
  const editChanged = useStore((s) =>
    s.draft
      ? draftChanged(s.draft, {
          boards: s.boards,
          flows: s.flows,
          lanes: s.lanes,
          placements: s.placements,
          boardId: s.boardId,
        })
      : false,
  )
  const issueTypes = useStore((s) => s.issueTypes)

  const selectBoard = useStore((s) => s.selectBoard)
  const toggleBoardSettings = useStore((s) => s.toggleBoardSettings)
  const beginEdit = useStore((s) => s.beginEdit)
  const moveCard = useStore((s) => s.moveCard)
  const addCard = useStore((s) => s.addCard)

  // The URL: read once for what the link asked for, then kept in step with where the app is —
  // and followed when the back button moves. See `lib/useUrl`.
  useUrl()

  // Who this browser is, when an account says so: the workspace's own person, kept in step with
  // the session so "My work" and the author of a change read the account that is signed in.
  useSignedInPerson()

  // The board design — boards, lanes, placements — is one document on the server, written when it
  // changes. Items have their own path; this is the half that has no item to hang on.
  useStructureSync()

  // The workspace's words — types, templates, objectives and key results — are a second document,
  // with a revision of its own. Nothing in one write can rename what the other is arranging.
  useVocabularySync()

  // Auto-archive: finished work is filed a week after it is done. A product constant, not a
  // setting, so this runs when the workspace opens rather than when somebody changes a number.
  useEffect(() => {
    runAutoArchive()
  }, [runAutoArchive])

  // Escape, or a click on any empty part of the screen, dismisses the topmost
  // layer: a confirm dialog or card menu handles its own; otherwise the current
  // selection or a wide board's side drawer — card, filters or activity. Clicks on
  // a card or an item row (to toggle/open it), the bulk bar, or a panel are left alone.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const s = useStore.getState()
      if (s.confirm) return // the confirm dialog handles Escape
      if (s.cardMenu) {
        s.closeCardMenu()
        return
      }
      if (s.parentPickId) {
        s.cancelParentPick()
        return
      }
      if (s.childPickId) {
        s.cancelChildPick()
        return
      }
      if (s.objectiveDraft) {
        s.cancelObjectiveEdit()
        return
      }
      if (s.multiSelect.length > 0) s.clearMultiSelect()
      else if (s.selectedItemId) s.openItem(null)
    }
    // What pressed last. The rule below listens to `mousedown`, which a finger sends only for a tap
    // (a swipe sends none), so it is the pointer event before it that says whether it was a mouse.
    let pointer = 'mouse'
    const onPointer = (e: PointerEvent) => {
      pointer = e.pointerType
    }
    const onDown = (e: MouseEvent) => {
      const s = useStore.getState()
      if (s.multiSelect.length === 0 && !s.selectedItemId && !s.showFilters && !s.showBoardActivity) return
      const target = e.target as HTMLElement | null
      if (
        target?.closest('[data-card-id]') ||
        target?.closest('[data-timeline-label-id]') ||
        target?.closest('[data-boundary-card]') ||
        target?.closest('[data-today-item]') ||
        target?.closest('[data-item-row]') ||
        target?.closest('[data-bulk-actions]') ||
        target?.closest('[data-bulk-menu]') ||
        target?.closest('[data-item-panel]') ||
        target?.closest('[data-filters-panel]') ||
        target?.closest('[data-board-activity]') ||
        target?.closest('[data-item-picker]') ||
        target?.closest('[data-parent-picker-panel]') ||
        target?.closest('[data-confirm-dialog]') ||
        target?.closest('[data-lane-settings]') ||
        target?.closest('[data-layout-menu]') ||
        target?.closest('[data-board-settings]') ||
        target?.closest('[data-reason-dialog]') ||
        target?.closest('[data-card-menu]') ||
        target?.closest('[data-filters-toggle]') ||
        target?.closest('[data-filter-notice]') ||
        target?.closest('[data-board-activity-toggle]') ||
        target?.closest('[data-board-search]') ||
        target?.closest('[data-detail-dial]') ||
        target?.closest('[data-detail-menu]') ||
        target?.closest('[data-connections-toggle]') ||
        // The Work map completes its own click actions — switching or toggling the drawer for open
        // actions, or dismissing it alongside a map selection or empty-canvas click — so a press
        // never closes one panel before the map's click can close or change the other.
        target?.closest('[data-workmap]') ||
        target?.closest('[data-board-actions]') ||
        // Embedded board create actions add work (and open the new item's drawer) on click;
        // pressing one must not dismiss the open side drawer on the way down.
        target?.closest('[data-board-add]') ||
        target?.closest('[data-timeline-controls]') ||
        // How a finger reaches another column — the strip, a column's header, the flow's — so a
        // selection made in one column can take in a card from the next. The strip is only on a
        // handheld screen; a header is everywhere, and for a mouse it stays empty board.
        target?.closest('[data-column-strip]') ||
        (pointer !== 'mouse' && (target?.closest('[data-flow-header]') || target?.closest('[data-lane-header]'))) ||
        // A sheet, its veil and the search layer are the shell's own layers over the board: a press
        // there answers them, and leaves the open card and the selection as they were.
        target?.closest('[data-sheet]') ||
        target?.closest('[data-sheet-scrim]') ||
        target?.closest('[data-search-layer]')
      ) {
        return
      }
      if (s.multiSelect.length > 0) {
        s.clearMultiSelect()
      } else if (!matches(HANDHELD_QUERY)) {
        // A handheld screen's panel covers the screen and closes from its own Close: a press
        // outside it is a press on a dialog above it, never on the board it hides.
        if (s.showFilters) s.toggleFilters()
        else if (s.showBoardActivity) s.setShowBoardActivity(false)
        else s.openItem(null)
      }
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer, true)
    document.addEventListener('mousedown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer, true)
      document.removeEventListener('mousedown', onDown)
    }
  }, [])

  // A portfolio is read for its objectives and outcomes; it keeps no card side drawer of its own.
  const portfolioBoard = isPortfolio(boards.find((b) => b.id === boardId))
  // A card belongs to a board that renders a cards workflow; a coordination board does not.
  const makesCards = !isAggregating(boards.find((b) => b.id === boardId))
  // A portfolio connects the initiatives that already exist rather than making new ones,
  // so neither the palette nor the toolbar offers a way to make one there.
  const addsInitiatives = canAddInitiative(boards.find((b) => b.id === boardId))

  // The board's views, said once for the wide bar and for the phone's view bar at the foot.
  const phone = usePhone()

  /**
   * What covers a handheld screen. On a wide window the card, filters and activity share one column
   * beside the board and My work a second one; on a handheld screen each is the whole screen, so
   * the shell, the banners, the view and the view bar behind are inert until it closes. A card,
   * the filters or the activity cover My work, which comes back when they close.
   */
  const handheld = useHandheld()
  const cardPanelOpen = Boolean(selectedItemId) && !portfolioBoard
  const boardPanelSurface = boardSurface || showDiscovery
  const drawer = showFilters && boardPanelSurface ? 'filters' : showBoardActivity && boardPanelSurface ? 'activity' : cardPanelOpen ? 'card' : null
  const covered = handheld && (drawer !== null || showMyWork)
  const views = boardViews({
    board: boards.find((b) => b.id === boardId),
    showDashboard,
    showTimeline,
    showArchive,
    showSearch,
    showMetrics,
    showPlanning,
    showWorkMap,
    showDiscovery,
    showEndToEnd,
    showBoards,
    showToday,
    showFiles,
    showAdmin,
    onShowBoard: () => setView('board'),
    onShowDashboard: () => setView('dashboard'),
    onShowTimeline: () => setView('timeline'),
    onShowPlanning: () => setView('planning'),
    onShowWorkMap: () => setView('workmap'),
    onShowDiscovery: () => setView('discovery'),
    onShowEndToEnd: () => setView('end-to-end'),
    onShowMetrics: () => setView('flow'),
    onShowArchive: () => setView('archive'),
    onShowSearch: () => setView('search'),
  })
  // Home and Admin belong to the organisation, not to a board, so they have no board's views.
  const viewBar = phone && !showBoards && !showToday && !showFiles && !showAdmin ? viewBarSplit(views).bar : []

  /**
   * The seam a board's WIP policy intercepts. The place a drop offered travels with it, because
   * a drop is a move *and* a position: a `justify` board holds the move until a reason arrives,
   * and the card must land where it was dropped when the answer comes.
   */
  const requestMove = (itemId: string, bId: string, laneId: string, index?: number) =>
    moveCard(itemId, bId, laneId, { index })

  const onAddCard = (laneId: string) => {
    const current = boards.find((b) => b.id === boardId)
    if (current?.archived) return
    const typeId = boardCardTypeId(current, issueTypes)
    if (!typeId) return
    addCard({ boardId, typeId, laneId, title: 'New card' })
  }

  /**
   * A new card, in a cards workflow the toolbar named — or the first one when it has not.
   *
   * The card lands in that flow's first cell: the backlog is where work is made, and the other
   * columns are downstream. The toolbar's chooser is the only place a flow is chosen for this
   * button; the board's own footer sits in the Backlog cell it would add to.
   */
  const cardFlows = cardsFlows(flows, boardId).filter((flow) => leafLanes(lanes, flow.id).length > 0)
  const quickAdd = (flowId?: string) => {
    const flow = cardFlows.find((f) => f.id === flowId) ?? cardFlows[0]
    const lane = flow ? leafLanes(lanes, flow.id)[0] : undefined
    if (lane) onAddCard(lane.id)
  }

  /**
   * A new initiative, in the first cell of the board's initiatives workflow.
   *
   * The mirror of `quickAdd`, and it has to be: an initiative is not a card with a different
   * label — it lives in the other lane tree, in a cell of a section, and the Initiative type is
   * the one type a person never chooses. Which is exactly why the button matters, since until
   * now the only way to make one was to link it from another board.
   *
   * Not on a portfolio, which has no initiative of its own to make: it is read for the ones that
   * already exist, connected to an objective in the strategy map. Refused here, the one door the
   * toolbar's button and the palette's verb both come through.
   */
  const quickAddInitiative = () => {
    if (!addsInitiatives || boards.find((b) => b.id === boardId)?.archived) return
    const typeId = initiativeTypeId(issueTypes)
    const flow = initiativesFlow(flows, boardId)
    const firstLeaf = flow ? leafLanes(lanes, flow.id)[0] : undefined
    if (!typeId || !firstLeaf) return
    addCard({ boardId, typeId, laneId: firstLeaf.id, title: 'New initiative' })
  }

  /**
   * The workspace places are ways out of the board, and an open board design is an unsaved draft.
   * Leaving while it is open must say that, and the confirmation is the only thing that ends the
   * draft: cancelling the dialog leaves the reader exactly where they were.
   */
  const goToWorkspace = (view: 'boards' | 'today' | 'files', apply?: () => void) => {
    const state = useStore.getState()
    if (!state.editMode) {
      apply?.()
      setView(view)
      return
    }
    state.askConfirm({
      title: 'Leave design?',
      body: 'Unsaved changes lost.',
      confirmLabel: 'Discard',
      danger: true,
      onConfirm: () => {
        const after = useStore.getState()
        after.cancelEdit()
        apply?.()
        after.setView(view)
      },
    })
  }
  const goToBoards = () => goToWorkspace('boards')
  const goToWorkspaceHome = () =>
    goToWorkspace('boards', () => {
      const state = useStore.getState()
      state.setHomeTab('boards')
      state.clearHomeFilters()
    })
  const goToCategory = (categoryId: string) =>
    goToWorkspace('boards', () => {
      const state = useStore.getState()
      state.setHomeTab('boards')
      state.clearHomeFilters()
      state.setHomeCategory(categoryId)
    })
  const goToLabel = (labelId: string) =>
    goToWorkspace('boards', () => {
      const state = useStore.getState()
      state.setHomeTab('boards')
      state.clearHomeFilters()
      state.setHomeLabelIds([labelId])
    })
  const inBoard = view !== 'boards' && view !== 'today' && view !== 'files' && view !== 'admin'


  return (
    <div className="flex h-full flex-col">
      {/* One host for the menu and the pick chips, so every surface has them — an aggregating
          board renders no BoardCanvas, and used to get neither. */}
      <ErrorBoundary label="The overlays">
        <Overlays />
      </ErrorBoundary>
      {/* What a sighted person sees, said out loud: a drag that landed, a drop the board
          refused, a warning that arrived. One region for the whole app. */}
      <Announcer />
      {/* One palette for the whole app: boards, cards and the app's own verbs. It answers to the
          same rules the toolbar's buttons do — a board that renders no cards workflow does not make
          cards, and a portfolio connects initiatives rather than making them — so the two ways in
          cannot disagree. */}
      <ErrorBoundary label="The command palette">
        <Suspense fallback={null}>
          <CommandPalette
            onNewCard={quickAdd}
            onNewInitiative={quickAddInitiative}
            onGoToWorkspaceHome={goToWorkspaceHome}
            onGoToToday={() => goToWorkspace('today')}
            onGoToFiles={() => goToWorkspace('files')}
            onGoToCategory={goToCategory}
            onGoToLabel={goToLabel}
            views={views}
            inBoard={inBoard}
            makesCards={makesCards}
            addsInitiatives={addsInitiatives}
          />
        </Suspense>
      </ErrorBoundary>
      <div className="contents" inert={covered}>
      <TopBar
        boards={boards}
        boardId={boardId}
        editMode={editMode}
        editChanged={editChanged}
        showDashboard={showDashboard}
        showTimeline={showTimeline}
        showArchive={showArchive}
        showSearch={showSearch}
        showMetrics={showMetrics}
        showPlanning={showPlanning}
        showWorkMap={showWorkMap}
        showDiscovery={showDiscovery}
        showEndToEnd={showEndToEnd}
        showBoards={showBoards}
        showToday={showToday}
        showFiles={showFiles}
        showAdmin={showAdmin}
        onSelectBoard={selectBoard}
        views={views}
        onGoToBoards={goToBoards}
        onEditBoard={beginEdit}
        onSaveEdit={saveEdit}
        onCancelEdit={cancelEdit}
        onOpenBoardSettings={toggleBoardSettings}
        cardFlows={cardFlows.map(({ id, name }) => ({ id, name }))}
        onAddCard={quickAdd}
        onAddInitiative={quickAddInitiative}
      />

      <StorageBanner />
      <QuarantineBanner />
      <StaleTabBanner />
      </div>

      {/* The view and the panels beside it keep clear of the screen's sides — a phone on its side
          has its notch there — and of its foot where no view bar stands between them and it. */}
      <div
        className={cn(
          'flex min-h-0 flex-1 pl-[var(--safe-left)] pr-[var(--safe-right)]',
          viewBar.length === 0 && 'pb-[var(--safe-bottom)]',
        )}
      >
        <main aria-label={heading} inert={covered} className="min-w-0 flex-1">
          {view !== 'boards' && view !== 'today' && view !== 'files' && view !== 'admin' && (
            <h1 className="sr-only">
              {heading}
            </h1>
          )}
          <ErrorBoundary key={view} label={heading}>
            <Suspense fallback={<ViewLoading view={view} />}>
              <div className="h-full min-h-0 overflow-x-clip">
                <div
                  key={view}
                  data-view-transition={viewSwapLabel}
                  className={cn(
                    'h-full min-h-0',
                    viewSwap === 'forward' && 'view-swap-forward',
                    viewSwap === 'back' && 'view-swap-back',
                  )}
                >
              {showToday ? (
                <TodayScreen />
              ) : showFiles ? (
                <FilesScreen />
              ) : showBoards ? (
                <BoardWorkspace />
              ) : showArchive ? (
                <ArchiveView />
              ) : showDashboard ? (
                <ManagementDashboard boardId={boardId} />
              ) : showPlanning ? (
                <PlanningView boardId={boardId} />
              ) : showWorkMap ? (
                <WorkMapView boardId={boardId} />
              ) : showDiscovery ? (
                <DiscoveryView
                  onMove={requestMove}
                  editChanged={editChanged}
                  onEditBoard={beginEdit}
                  onSaveEdit={saveEdit}
                  onCancelEdit={cancelEdit}
                  onOpenBoardSettings={toggleBoardSettings}
                />
              ) : showEndToEnd ? (
                <EndToEndView />
              ) : showMetrics ? (
                <MetricsView boardId={boardId} />
              ) : showTimeline ? (
                <TimelineView boardId={boardId} />
              ) : showSearch ? (
                <BoardSearchView boardId={boardId} />
              ) : showAdmin ? (
                <AdminView />
              ) : (
                <BoardView
                  requestMove={requestMove}
                  cardFlows={cardFlows.map(({ id, name }) => ({ id, name }))}
                  onAddCard={quickAdd}
                  onAddInitiative={quickAddInitiative}
                  editChanged={editChanged}
                  onEditBoard={beginEdit}
                  onSaveEdit={saveEdit}
                  onCancelEdit={cancelEdit}
                  onOpenBoardSettings={toggleBoardSettings}
                />
              )}
                </div>
              </div>
            </Suspense>
          </ErrorBoundary>
        </main>
        {/* The standard side drawer first: a card, filters or activity. My work is a second
            sidebar at the far right, so a card opened from it leaves the list where it was. */}
        {showFilters && boardPanelSurface ? (
          <ErrorBoundary label="The filters">
            <Suspense fallback={<aside aria-busy="true" className={`${PANEL_LOADING} bg-slate-50`} />}>
              <FilterPanel />
            </Suspense>
          </ErrorBoundary>
        ) : showBoardActivity && boardPanelSurface ? (
          <ErrorBoundary label="Board activity">
            <Suspense fallback={<aside aria-busy="true" className={`${PANEL_LOADING} bg-slate-50`} />}>
              <BoardActivityPanel />
            </Suspense>
          </ErrorBoundary>
        ) : cardPanelOpen && selectedItemId ? (
          <ErrorBoundary label="The card panel">
            <Suspense fallback={<aside aria-busy="true" className={`${PANEL_LOADING} bg-surface`} />}>
              <ItemPanel key={selectedItemId} itemId={selectedItemId} />
            </Suspense>
          </ErrorBoundary>
        ) : null}
        {showMyWork ? (
          <div className="contents" inert={handheld && drawer !== null}>
            <ErrorBoundary label="My work">
              <Suspense
                fallback={
                  <aside
                    aria-busy="true"
                    className="h-full w-[420px] shrink-0 border-l-2 border-sky-300 bg-slate-50 handheld:fixed handheld:inset-0 handheld:z-[45] handheld:h-auto handheld:w-auto handheld:border-0"
                  />
                }
              >
                <MyWorkView />
              </Suspense>
            </ErrorBoundary>
          </div>
        ) : null}
      </div>

      {/* In the page's column, not over it: what the board draws ends above it. */}
      {viewBar.length > 0 && (
        <div className="contents" inert={covered}>
          <ViewBar views={viewBar} disabled={editMode} />
        </div>
      )}

      {showBoardSettings && (
        <Suspense fallback={null}>
          <BoardSettings />
        </Suspense>
      )}
      {confirm && (
        <Suspense fallback={null}>
          <ConfirmDialog />
        </Suspense>
      )}
      {wipPrompt && (
        <Suspense fallback={null}>
          <ReasonDialog />
        </Suspense>
      )}
      {multiSelect.length > 0 && !boards.find((b) => b.id === boardId)?.archived && (
        <Suspense fallback={null}>
          <BulkActions />
        </Suspense>
      )}
      <MoveBlockedNotice />
    </div>
  )
}
