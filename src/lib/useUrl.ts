import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { decodeViewSnapshot, filtersFromParam } from '@/domain/filters'
import { useStore } from '@/store'
import { DEFAULT_FLOW_WINDOW } from '@/domain/flowWindow'
import { DEFAULT_FLOW_SECTION } from '@/domain/flowSection'
import { DEFAULT_PLANNING_WINDOW } from '@/domain/planningWindow'
import { DEFAULT_PLANNING_SECTION } from '@/domain/planningSection'
import { DEFAULT_TIMELINE_SCALE } from '@/domain/timelineScale'
import { DEFAULT_TIMELINE_COLUMNS, EMPTY_TIMELINE_FILTERS } from '@/domain/timelineViewConfig'
import { DEFAULT_SERVICE_BASIS, DEFAULT_SERVICE_SHARE, placeFromQuery, urlQuery, viewOf, type Place } from './url'
import { titleFor } from './title'
import { useAuth } from './auth'

/**
 * The URL, read and written.
 *
 * One owner for both directions, because they are one fact — where the app is. On the way in it
 * applies what a link asked for: the place (board, view, open card) and the intentions the app
 * also understands (`?q=`, `?filters=`, `?collapse=`, `?select=`, `?boundary=`,
 * `?stress=`, `?edit=`). On the way out it keeps the query in step with the place, so anywhere the
 * app can be is a link somebody can send.
 *
 * Reading and writing are the same effect on purpose, and the first write comes after the read: a
 * write from the default state would erase the very parameters being read. For the same reason the
 * write reads the store at the moment it fires rather than through its own closure — the closure
 * belongs to the render that scheduled it, and the first of those is the pre-boot one.
 */
export function useUrl() {
  const ready = useRef(false)
  const first = useRef(true)
  // The place as last written, so the effect can tell a journey — another board or view, which is
  // a step in history — from an open card, which is not.
  const last = useRef<Place | null>(null)
  // Subscribed so the write effect has something to fire on; the values themselves are read fresh.
  const boardId = useStore((s) => s.boardId)
  const selectedItemId = useStore((s) => s.selectedItemId)
  const view = useStore(viewOf)
  const homeTab = useStore((s) => s.homeTab)
  const homeBand = useStore((s) => s.homeBand)
  const homeCategoryId = useStore((s) => s.homeCategoryId)
  const homeLabelIds = useStore((s) => s.homeLabelIds)
  // The Flow view's reading: which window, cards flow and card type. Subscribed because a change
  // to any of them is a change to the place, and the URL has to follow it.
  const flowWindow = useStore((s) => s.flowWindow)
  const metricsFlowId = useStore((s) => s.metricsFlowId)
  const metricsTypeId = useStore((s) => s.metricsTypeId)
  const metricsServiceBasis = useStore((s) => s.metricsServiceBasis)
  const metricsServiceShare = useStore((s) => s.metricsServiceShare)
  const metricsSection = useStore((s) => s.metricsSection)
  // The Planning view's reading: the four-week window and the initiative category.
  const planningWindow = useStore((s) => s.planningWindow)
  const planningCategoryId = useStore((s) => s.planningCategoryId)
  const planningSection = useStore((s) => s.planningSection)
  // The Timeline's reading, subscribed for the same reason: a change to it changes the place.
  const timelineScale = useStore((s) => s.timelineScale)
  const timelineFilters = useStore((s) => s.timelineFilters)
  const timelineGrouping = useStore((s) => s.timelineGrouping)
  const timelineSort = useStore((s) => s.timelineSort)
  const timelineShowDependencies = useStore((s) => s.timelineShowDependencies)
  const timelineConflictsOnly = useStore((s) => s.timelineConflictsOnly)
  const timelineCriticalPath = useStore((s) => s.timelineCriticalPath)
  const timelineWeekdays = useStore((s) => s.timelineWeekdays)
  const timelineColourBy = useStore((s) => s.timelineColourBy)
  const timelineColumns = useStore((s) => s.timelineColumns)
  const timelineGroupState = useStore((s) => s.timelineGroupState)
  const timelineManualOrder = useStore((s) => s.timelineManualOrder)
  // The board search's query is part of the Search place: typing changes the URL, and a link
  // that names words opens on them.
  const boardSearch = useStore((s) => s.boardSearch)
  // The document's name, derived the same way the URL is: the board and the view. The open card
  // is deliberately not read here — opening a drawer must not rename the page.
  const workspaceName = useAuth((s) => s.workspaceName)
  const title = useStore((s) =>
    titleFor(
      {
        view: viewOf(s),
        board: s.boards.find((b) => b.id === s.boardId)?.name,
      },
      workspaceName,
    ),
  )

  useEffect(() => {
    document.title = title
  }, [title])

  /**
   * Apply the Flow view's reading from a place.
   *
   * A flow id that is not one of this board's cards flows is not a reading this link can give, so
   * it falls back to every flow rather than lighting a control with no effect. The window falls
   * back to the default; the URL is then normalised to the place actually shown.
   */
  const applyFlowReading = useCallback((place: Partial<Place>) => {
    if (place.view !== 'flow') return
    const s = useStore.getState()
    s.setFlowWindow(place.range ?? DEFAULT_FLOW_WINDOW)
    const flowId = place.flowId
    const known = Boolean(flowId) && s.flows.some((f) => f.id === flowId && f.boardId === s.boardId && f.kind === 'cards')
    s.setMetricsFlow(known ? flowId! : null)
    // A type this board carries is a reading; a type from another board, or one no card wears, is
    // not, so it falls back to every type rather than lighting a control with no effect.
    const typeId = place.typeId
    const onBoard = Boolean(typeId) && s.items.some(
      (item) => item.typeId === typeId && s.placements.some((p) => p.itemId === item.id && p.boardId === s.boardId),
    )
    s.setMetricsType(onBoard ? typeId! : null)
    // The service-level clock and confidence are part of the reading too; a link without them
    // opens the default 85% cycle-time reading, not whatever the last person left behind.
    s.setMetricsServiceBasis(place.serviceBasis ?? DEFAULT_SERVICE_BASIS)
    s.setMetricsServiceShare(place.serviceShare ?? DEFAULT_SERVICE_SHARE)
    s.setMetricsSection(place.flowSection ?? DEFAULT_FLOW_SECTION)
  }, [])

  /**
   * Apply the Planning view's window and category from a place. A category the board does not
   * define is not a reading this link can give, so it falls back to every category and the URL
   * normalises.
   */
  const applyPlanningReading = useCallback((place: Partial<Place>) => {
    if (place.view !== 'planning') return
    const s = useStore.getState()
    s.setPlanningWindow(place.planningWindow ?? DEFAULT_PLANNING_WINDOW)
    const categoryId = place.planningCategoryId
    const board = s.boards.find((candidate) => candidate.id === s.boardId)
    const known = Boolean(categoryId) && Boolean(board?.initiativeCategories?.some((c) => c.id === categoryId))
    s.setPlanningCategory(known ? categoryId! : null)
    s.setPlanningSection(place.planningSection ?? DEFAULT_PLANNING_SECTION)
  }, [])

  /**
   * Apply the Timeline's reading from a place: the scale it asked for, or the default. A scale this
   * build does not know never arrives here (the query reader drops it), and a place that is not the
   * Timeline keeps the scale it had.
   */
  const applyTimelineReading = useCallback((place: Partial<Place>) => {
    if (place.view !== 'timeline') return
    const state = useStore.getState()
    state.setTimelineScale(place.scale ?? DEFAULT_TIMELINE_SCALE)
    state.setTimelineGrouping(place.timelineGrouping ?? 'hierarchy')
    state.setTimelineSort(place.timelineSort ?? 'start')
    state.setTimelineShowDependencies(place.timelineShowDependencies ?? true)
    state.setTimelineConflictsOnly(place.timelineConflictsOnly ?? false)
    state.setTimelineCriticalPath(place.timelineCriticalPath ?? false)
    state.setTimelineWeekdays(place.timelineWeekdays ?? false)
    state.setTimelineColourBy(place.timelineColourBy ?? 'stage')
    state.setTimelineColumns(place.timelineColumns ?? DEFAULT_TIMELINE_COLUMNS)
    state.setTimelineGroupState(place.timelineGroupState ?? {})
    state.setTimelineManualOrder(place.timelineManualOrder ?? [])
    state.setTimelineFilters({
      ...EMPTY_TIMELINE_FILTERS,
      ...(place.timelineQuery ? { query: place.timelineQuery } : {}),
      ...(place.timelineOwnerId ? { ownerId: place.timelineOwnerId } : {}),
      ...(place.timelineBoard ? { boardName: place.timelineBoard } : {}),
      ...(place.timelineStage ? { stage: place.timelineStage } : {}),
      ...(place.timelinePriority ? { priority: place.timelinePriority } : {}),
      ...(place.timelineTypeId ? { typeId: place.timelineTypeId } : {}),
      ...(place.timelineCategoryId ? { categoryId: place.timelineCategoryId } : {}),
      ...(place.timelineTagId ? { tagId: place.timelineTagId } : {}),
      ...(place.timelineWarningsOnly ? { warningsOnly: true } : {}),
      ...(place.timelineHideDone ? { hideDone: true } : {}),
    })
  }, [])

  /**
   * Apply a self-contained shared view snapshot, then let the URL normalise away the intention.
   * The snapshot carries filters and the board's layout choices, so a link works in a browser
   * that has never saved the view.
   */
  const applyViewState = useCallback(() => {
    const params = new URLSearchParams(window.location.search)
    const snapshot = decodeViewSnapshot(params.get('viewState'))
    if (!snapshot) return
    useStore.getState().applyViewSnapshot(snapshot)
  }, [])

  // ---- On the way in: what the link asked for ----
  // A layout effect, so the place is applied before the first paint. The app's home and a board are
  // different screens, and a link to one must not flash the other — or download it — on the way in.
  useLayoutEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const place = placeFromQuery(window.location.search)
    const s = () => useStore.getState()
    const known = (id: string | null | undefined, has: { id: string }[]) => Boolean(id && has.some((x) => x.id === id))

    // A board or a card that is not here is not a place. A link from another dataset — or to
    // something somebody has since deleted — lands on what is there, rather than on a blank
    // surface under a URL claiming otherwise.
    if (known(place.boardId, s().boards)) s().selectBoard(place.boardId!)
    if (params.get('edit')) s().beginEdit()
    if (place.view) s().setView(place.view)
    if (place.view === 'boards') {
      s().setHomeTab(place.tab ?? 'boards')
      s().setHomeBand(place.homeBand ?? 'all')
      s().setHomeCategory(place.homeCategoryId ?? null)
      s().setHomeLabelIds(place.homeLabelIds ?? [])
    }
    applyFlowReading(place)
    applyPlanningReading(place)
    applyTimelineReading(place)
    // My work is a drawer, not a view: a link that names it opens the drawer over the place it
    // would otherwise have landed on. (The first write normalises the URL back to that place.)
    if (params.get('view') === 'mywork') s().setMyWork(true)
    // The open card is applied before the intentions below: it is the place's most specific fact,
    // and a view on its way in (the workspace, notably) clears a selection.
    if (known(place.itemId, s().items)) s().openItem(place.itemId!)

    const boundary = params.get('boundary')
    if (boundary && s().boundaryId !== boundary) s().toggleBoundary(boundary)
    // ?select=id1,id2 pre-selects cards in the multi-select group.
    const select = params.get('select')
    if (select) {
      for (const id of select.split(',').map((t) => t.trim()).filter(Boolean)) {
        if (!s().multiSelect.includes(id)) s().toggleMultiSelect(id)
      }
    }
    const q = params.get('q')
    if (place.view === 'search') {
      s().setBoardSearch(place.q ?? '')
    } else if (q) {
      s().setSearch(q)
      // A deep-linked ?q= meant a narrowed board, and the top-bar search no longer filters the
      // columns — narrowing by text is the filter panel's criterion now. Both get the query: the
      // finder keeps its results, the board keeps its narrowing.
      s().setFilters({ text: q })
    }
    // ?filters=1 opens the panel; ?filters=blocked,overdue also applies those filters.
    const filtersParam = params.get('filters')
    if (filtersParam) {
      if (!s().showFilters) s().toggleFilters()
      const parsed = filtersFromParam(filtersParam)
      if (parsed) s().setFilters(parsed)
    }
    // A shared view link carries the whole snapshot in one URL-safe token.
    applyViewState()
    // Idempotent: StrictMode double-invokes this effect, and toggleCollapse would flip twice.
    for (const id of params.getAll('collapse')) {
      if (!s().collapsedLanes[id]) s().toggleCollapse(id)
    }
    // A load-test board, built on request: `?stress=300` (and `?stress` alone is 300). Asking
    // again replaces the one it built before, so the size is changed by asking, not by cleaning up.
    const stress = params.get('stress')
    if (stress !== null) void s().addStressBoard(Math.max(1, Math.min(2000, Number(stress) || 300)))

    ready.current = true
  }, [applyFlowReading, applyPlanningReading, applyTimelineReading, applyViewState])

  // ---- On the way out: the place, as a query ----
  useEffect(() => {
    if (!ready.current) return
    const wasFirst = first.current
    first.current = false
    const s = useStore.getState()
    const currentView = viewOf(s)
    const flow = currentView === 'flow'
    const place: Place = {
      boardId: s.boardId,
      view: currentView,
      itemId: s.selectedItemId,
      ...(flow ? { range: s.flowWindow, flowId: s.metricsFlowId, typeId: s.metricsTypeId, serviceBasis: s.metricsServiceBasis, serviceShare: s.metricsServiceShare, flowSection: s.metricsSection } : {}),
      ...(currentView === 'planning' ? { planningWindow: s.planningWindow, planningCategoryId: s.planningCategoryId, planningSection: s.planningSection } : {}),
      ...(currentView === 'timeline'
        ? {
            scale: s.timelineScale,
            timelineGrouping: s.timelineGrouping,
            timelineSort: s.timelineSort,
            timelineQuery: s.timelineFilters.query,
            ...(s.timelineFilters.ownerId ? { timelineOwnerId: s.timelineFilters.ownerId } : {}),
            ...(s.timelineFilters.boardName ? { timelineBoard: s.timelineFilters.boardName } : {}),
            ...(s.timelineFilters.stage ? { timelineStage: s.timelineFilters.stage } : {}),
            ...(s.timelineFilters.priority ? { timelinePriority: s.timelineFilters.priority } : {}),
            ...(s.timelineFilters.typeId ? { timelineTypeId: s.timelineFilters.typeId } : {}),
            ...(s.timelineFilters.categoryId ? { timelineCategoryId: s.timelineFilters.categoryId } : {}),
            ...(s.timelineFilters.tagId ? { timelineTagId: s.timelineFilters.tagId } : {}),
            ...(s.timelineFilters.warningsOnly ? { timelineWarningsOnly: true } : {}),
            ...(s.timelineFilters.hideDone ? { timelineHideDone: true } : {}),
            timelineShowDependencies: s.timelineShowDependencies,
            timelineConflictsOnly: s.timelineConflictsOnly,
            timelineCriticalPath: s.timelineCriticalPath,
            timelineWeekdays: s.timelineWeekdays,
            timelineColourBy: s.timelineColourBy,
            timelineColumns: s.timelineColumns,
            timelineGroupState: s.timelineGroupState,
            timelineManualOrder: s.timelineManualOrder,
          }
        : {}),
      ...(currentView === 'search' ? { q: s.boardSearch } : {}),
      ...(currentView === 'boards'
        ? {
            ...(s.homeTab === 'templates' ? { tab: 'templates' as const } : {}),
            ...(s.homeBand !== 'all' ? { homeBand: s.homeBand } : {}),
            homeCategoryId: s.homeCategoryId,
            homeLabelIds: s.homeLabelIds,
          }
        : {}),
    }
    const before = last.current
    last.current = place
    const query = urlQuery(place)
    if (query === window.location.search) return
    // A board and a view are journeys: each is a step the back button can undo. An open card is
    // not — it is the same place with something drawn over it — so it rewrites the step it is on.
    // Otherwise every dismissal would leave a duplicate behind, and back would look broken once
    // before it worked. The first write normalises whatever link arrived (dropping `?q=` and the
    // rest, and filling in the board chosen for us) and is not a step either.
    const samePlace = before !== null && before.boardId === place.boardId && before.view === place.view
    // An empty query resolves to the current URL, which would keep a stale `?view=boards`; write
    // the pathname explicitly so a plain workspace home is `/app` itself.
    const target = `${window.location.pathname}${query}`
    if (wasFirst || samePlace) window.history.replaceState(null, '', target)
    else window.history.pushState(null, '', target)
  }, [boardId, view, homeTab, homeBand, homeCategoryId, homeLabelIds, selectedItemId, flowWindow, metricsFlowId, metricsTypeId, metricsServiceBasis, metricsServiceShare, metricsSection, planningWindow, planningCategoryId, planningSection, timelineScale, timelineFilters, timelineGrouping, timelineSort, timelineShowDependencies, timelineConflictsOnly, timelineCriticalPath, timelineWeekdays, timelineColourBy, timelineColumns, timelineGroupState, timelineManualOrder, boardSearch])

  // ---- And back: the places the app has been ----
  useEffect(() => {
    const onPop = () => {
      const s = useStore.getState()
      const place = placeFromQuery(window.location.search)
      if (place.boardId && place.boardId !== s.boardId && s.boards.some((b) => b.id === place.boardId)) s.selectBoard(place.boardId)
      // Always applied, including when the URL says nothing: an absent view means the board's own
      // flow, so going back from the Timeline returns to the board rather than leaving the URL and
      // the screen disagreeing.
      if (place.view) s.setView(place.view)
      if (place.view === 'boards') {
        s.setHomeTab(place.tab ?? 'boards')
        s.setHomeBand(place.homeBand ?? 'all')
        s.setHomeCategory(place.homeCategoryId ?? null)
        s.setHomeLabelIds(place.homeLabelIds ?? [])
      }
      applyFlowReading(place)
      applyPlanningReading(place)
      applyTimelineReading(place)
      if (place.view === 'search') s.setBoardSearch(place.q ?? '')
      applyViewState()
      // Whatever the URL says about the open card is the truth, including saying nothing.
      const open = useStore.getState().selectedItemId
      if (place.itemId && place.itemId !== open && s.items.some((i) => i.id === place.itemId)) s.openItem(place.itemId)
      else if (!place.itemId && open) useStore.getState().openItem(null)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [applyFlowReading, applyPlanningReading, applyTimelineReading, applyViewState])
}
