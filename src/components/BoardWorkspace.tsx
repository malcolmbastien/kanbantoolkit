import { useEffect, useMemo, useRef, useState } from 'react'
import { Archive, ArchiveRestore, ArrowRight, Ban, CalendarCheck, ChartNoAxesGantt, CheckCircle2, CircleAlert, CopyPlus, Database, Eye, Hourglass, Info, LayoutDashboard, LayoutTemplate, ListChecks, MoreVertical, Paperclip, Plus, Ruler, Search, Star, Trash2, TriangleAlert, Users } from 'lucide-react'
import { BAND_STYLES, BOARD_BANDS } from './BandBadge'
import { NewBoardDialog } from './NewBoardDialog'
import { TemplateEditor } from './TemplateEditor'
import { ImportBoardButton } from './ImportBoardButton'
import { boardsByBand, isPortfolio } from '@/domain/board'
import { boardAttention } from '@/domain/attention'
import { buildBoardModel } from '@/domain/boardModel'
import { favouriteBoardList } from '@/domain/boardShortcuts'
import { focusPeriod } from '@/domain/periods'
import { periodPortfolioSummary, portfolioHeatmap } from '@/domain/portfolio'
import { useMay } from '@/lib/permissions'
import { useAuth } from '@/lib/auth'
import { DemoResetButton } from './DemoResetButton'
import { cn } from '@/lib/utils'
import { useTapToggle } from '@/lib/useTapToggle'
import { useStore } from '@/store'
import type { Board, BoardBand, BoardTemplate } from '@/domain/types'

/**
 * The board workspace: every board in the organisation, grouped by type, with a
 * name filter.
 *
 * Each board appears **exactly once** — the aggregation graph is a DAG, so nesting a
 * board under one of its parents would either duplicate it or pick a parent and lie.
 *
 * Browsing is the point; opening a board leaves the workspace. Board admin also stays
 * inside each board: this is another way in, not the only one.
 */
export function BoardWorkspace() {
  const boards = useStore((s) => s.boards)
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  const issueTypes = useStore((s) => s.issueTypes)
  const objectives = useStore((s) => s.objectives)
  const periods = useStore((s) => s.periods)
  const keyResults = useStore((s) => s.keyResults)
  const selectBoard = useStore((s) => s.selectBoard)
  const favouriteBoardIds = useStore((s) => s.favouriteBoardIds)
  const toggleFavouriteBoard = useStore((s) => s.toggleFavouriteBoard)
  const removeBoard = useStore((s) => s.removeBoard)
  const addBoard = useStore((s) => s.addBoard)
  const archiveBoard = useStore((s) => s.archiveBoard)
  const unarchiveBoard = useStore((s) => s.unarchiveBoard)
  const duplicateBoard = useStore((s) => s.duplicateBoard)
  const setDashboard = useStore((s) => s.setDashboard)
  const setTimeline = useStore((s) => s.setTimeline)
  const newBoardTemplate = useStore((s) => s.newBoardTemplate)
  const askConfirm = useStore((s) => s.askConfirm)
  const setView = useStore((s) => s.setView)
  // The role's half of the matrix: this screen is the way into every board, so a Viewer must not
  // be offered a New board, a duplicate or a template that would answer 403.
  const may = useMay()
  const signedIn = useAuth((state) => Boolean(state.user))
  const canCreate = may('board.create')
  const canManage = may('board.settings')
  const canDelete = may('board.delete')
  const canTemplates = may('template.manage')
  const [q, setQ] = useState('')
  const [showNewBoard, setShowNewBoard] = useState(false)
  /** The design a board is being made from; null means the standard columns. */
  const [startingTemplate, setStartingTemplate] = useState<BoardTemplate | null>(null)
  const [showArchived, setShowArchived] = useState(false)
  // The browser's primary cut is the board type, so it is a filter rather than a
  // section header you scroll past.
  const [bandFilter, setBandFilter] = useState<BoardBand | 'all'>('all')
  // Which card's kebab menu is open. Board admin lives behind it, so the card face is
  // about the board rather than about what you can do to it.
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const boardTemplates = useStore((s) => s.boardTemplates)
  const [newTemplateId, setNewTemplateId] = useState<string | null>(null)
  const [previewId, setPreviewId] = useState<string | null>(null)
  // The home is two sections: the boards, and the designs boards are made from. A workspace with
  // many boards should not bury its templates under the list.
  const homeTab = useStore((s) => s.homeTab)
  const setHomeTab = useStore((s) => s.setHomeTab)
  const activeTab = homeTab === 'templates' && canTemplates ? 'templates' : 'boards'

  // Favourites are the first row of the boards tab, above the band filter, so the boards a person
  // actually uses are reachable before the full list. Recent boards now live on Today.
  const favourites = favouriteBoardList(boards, favouriteBoardIds)
  const favouriteSet = new Set(favouriteBoardIds)
  // A search is a question about the whole list, not about a person's history: the shortcuts make
  // way for it. The Templates tab is a different list entirely, so they are not there either.
  const showShortcuts = activeTab === 'boards' && q.trim() === '' && favourites.length > 0

  const allGroups = boardsByBand(boards, q, showArchived)
  const groups = bandFilter === 'all' ? allGroups : allGroups.filter((g) => g.band === bandFilter)
  const bandCount = (b: BoardBand) => allGroups.find((g) => g.band === b)?.boards.length ?? 0
  // The All filter's count is the whole list it would show, not the band currently selected:
  // choosing Team must not make All claim there are only two boards in the workspace.
  const allCount = allGroups.reduce((n, g) => n + g.boards.length, 0)
  const archivedCount = boards.filter((b) => b.archived).length
  const lastBoard = boards.length <= 1

  /**
   * One reading per board. A work board reads the dashboard's attention rules; a portfolio instead
   * reads the objectives of the period the board opens on, from the same health rows its summary
   * and rail draw. The graph is indexed once per change to the work; the home stores none of these
   * counts. The card turns them into a quiet summary strip: the population first, then the
   * warnings or health readings it actually carries.
   */
  const readings = useMemo(() => {
    const graph = { items, edges, links, placements, lanes }
    const model = buildBoardModel(graph)
    const now = Date.now()
    const found = new Map<
      string,
      | { kind: 'work'; open: number; blocked: number; waiting: number }
      | { kind: 'portfolio'; objectives: number; onTrack: number; watch: number; atRisk: number; unserved: number }
    >()
    for (const board of boards) {
      if (isPortfolio(board)) {
        const heatmap = portfolioHeatmap(objectives, periods, graph, now, keyResults, model)
        const focused = focusPeriod(periods, now)
        const summary = focused ? periodPortfolioSummary(heatmap.rows, focused.period.id) : heatmap.counts
        found.set(board.id, {
          kind: 'portfolio',
          objectives: summary.objectives,
          onTrack: summary.onTrack,
          watch: summary.watch,
          atRisk: summary.atRisk,
          unserved: summary.unserved,
        })
        continue
      }
      const attention = boardAttention(graph, board.id, issueTypes, flows, { boards, model })
      found.set(board.id, {
        kind: 'work',
        open: attention.rows.length,
        blocked: attention.counts.blocked,
        waiting: attention.counts.waiting,
      })
    }
    return found
  }, [items, edges, links, placements, lanes, boards, issueTypes, flows, objectives, periods, keyResults])

  // The home's kebab is a menu: Escape closes it before the app's own dismissal sees the key.
  useEffect(() => {
    if (!menuFor) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      setMenuFor(null)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [menuFor])

  const createBoard = (name: string, band: BoardBand) => {
    // Creating a board is the end of browsing: it opens immediately through the normal navigation,
    // rather than landing in the list for a second visit.
    const boardId = addBoard(name, band, false, startingTemplate?.id)
    selectBoard(boardId)
    setShowNewBoard(false)
    setStartingTemplate(null)
    setQ('')
  }

  /** New board with nothing chosen yet; the template route is a separate act, below. */
  const openNewBoard = () => {
    setStartingTemplate(null)
    setShowNewBoard(true)
  }

  /** A board from a template: the design is already the answer, so the dialog only asks its name. */
  const useTemplate = (template: BoardTemplate) => {
    setPreviewId(null)
    setNewTemplateId(null)
    setStartingTemplate(template)
    setShowNewBoard(true)
  }

  /** A name nobody has used, so two untouched templates are not both “Untitled template”. */
  const untitledTemplateName = () => {
    const base = 'Untitled template'
    if (!boardTemplates.some((template) => template.name === base)) return base
    let n = 2
    while (boardTemplates.some((template) => template.name === `${base} ${n}`)) n += 1
    return `${base} ${n}`
  }

  /**
   * New template opens the template editor itself, on a template that begins as the standard
   * columns. The editor is the one place its name, type, flow and card types are set; Cancel there
   * takes the just-made template back out.
   */
  const createTemplate = () => {
    const id = newBoardTemplate(untitledTemplateName(), 'team')
    if (!id) return
    setNewTemplateId(id)
    setPreviewId(id)
  }

  const preview = boardTemplates.find((t) => t.id === previewId)
  const templateQuery = q.trim().toLowerCase()
  const filteredTemplates = boardTemplates.filter(
    (template) => !templateQuery || template.name.toLowerCase().includes(templateQuery),
  )
  const homeTabs = [
    { id: 'boards' as const, label: 'Boards' },
    ...(canTemplates ? [{ id: 'templates' as const, label: 'Templates' }] : []),
  ]
  const moveHomeTab = (event: React.KeyboardEvent<HTMLElement>, index: number) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? homeTabs.length - 1
          : (index + (event.key === 'ArrowRight' ? 1 : -1) + homeTabs.length) % homeTabs.length
    setHomeTab(homeTabs[next].id)
    document.getElementById(`home-tab-${homeTabs[next].id}`)?.focus()
  }

  const remove = (board: Board) =>
    askConfirm({
      title: `Delete “${board.name}”?`,
      body: 'Its lanes, cards and placements go with it, and any board that links it is unlinked.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => removeBoard(board.id),
    })

  return (
    <div className="flex h-full min-h-0 flex-col overflow-auto bg-ground p-4">
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-3 rounded-lg border border-slate-300 bg-surface">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-2 px-4 py-3">
          <div>
            <h1 className="text-heading font-semibold text-slate-800">Workspace Home</h1>
            <p className="mt-0.5 text-meta text-slate-600">Every board in the organisation.</p>
          </div>
          <div data-home-actions className="ml-auto flex flex-wrap items-center gap-2 phone:ml-0 phone:w-full">
            {!signedIn && <DemoResetButton />}
            {activeTab === 'boards' && canCreate && (
              <>
                <ImportBoardButton />
                <button
                  onClick={openNewBoard}
                  className="tap flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-solid-indigo-600 px-3 py-1.5 text-meta font-semibold text-white shadow-sm transition hover:bg-solid-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
                  title="Create a board"
                >
                  <Plus size={14} /> New board
                </button>
              </>
            )}
            <div className="relative phone:order-first phone:basis-full">
              <Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={activeTab === 'templates' ? 'Search templates…' : 'Search boards…'}
                aria-label={activeTab === 'templates' ? 'Search templates' : 'Search boards'}
                className="tap w-56 rounded-md border border-slate-300 py-1 pl-7 pr-2 text-meta outline-none focus:ring-2 focus:ring-indigo-300 phone:w-full"
              />
            </div>
            {activeTab === 'boards' && archivedCount > 0 && (
              <button
                onClick={() => setShowArchived((v) => !v)}
                className={cn(
                  'tap flex items-center justify-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-1 text-meta font-medium transition',
                  showArchived
                    ? 'border-slate-400 bg-slate-200 text-slate-700'
                    : 'border-slate-300 bg-surface text-slate-600 hover:text-slate-700',
                )}
                title={showArchived ? 'Hide retired boards' : 'Show retired boards'}
              >
                <Archive size={13} /> {showArchived ? 'Hide archived' : `Show archived (${archivedCount})`}
              </button>
            )}
            {!signedIn && (
              <>
                {/* The demo has no account behind it: its data screen is about this browser's copy,
                    not about administering people. The reset lives out here, where it is seen. */}
                <button
                  onClick={() => setView('admin')}
                  className="tap flex items-center justify-center gap-1 whitespace-nowrap rounded-md border border-slate-300 bg-surface px-2.5 py-1 text-meta font-medium text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700"
                  title="Export, import and the copies this browser keeps"
                >
                  <Database size={13} /> Workspace data
                </button>
              </>
            )}
            {/* The way into Admin, and the only one, on an instance: it belongs to the organisation,
                not to a board, so a board's toolbar does not offer it. */}
            {signedIn && (
              <button
                onClick={() => setView('admin')}
                className="tap flex items-center justify-center gap-1 whitespace-nowrap rounded-md border border-slate-300 bg-surface px-2.5 py-1 text-meta font-medium text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700"
                title="This instance's people, its data and its health"
              >
                <Database size={13} /> Admin
              </button>
            )}
          </div>
          </div>
          <nav role="tablist" aria-label="Workspace home sections" className="flex gap-1 border-t border-slate-100 px-3">
            {[
              { id: 'boards' as const, label: 'Boards', count: boards.length },
              ...(canTemplates ? [{ id: 'templates' as const, label: 'Templates', count: boardTemplates.length }] : []),
            ].map((entry, index) => (
              <button
                key={entry.id}
                id={`home-tab-${entry.id}`}
                role="tab"
                aria-selected={activeTab === entry.id}
                aria-controls={`home-panel-${entry.id}`}
                tabIndex={activeTab === entry.id ? 0 : -1}
                onClick={() => setHomeTab(entry.id)}
                onKeyDown={(event) => moveHomeTab(event, index)}
                className={cn(
                  'tap -mb-px border-b-2 px-2.5 py-1.5 text-meta font-medium',
                  activeTab === entry.id
                    ? 'border-indigo-600 text-indigo-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900',
                )}
              >
                {entry.label}
                <span className="ml-1 rounded-full bg-slate-100 px-1.5 py-px text-micro font-bold tabular-nums text-slate-600">
                  {entry.count}
                </span>
              </button>
            ))}
          </nav>
        </div>

        {/* Workspace-level views sit in their own section, apart from the board actions above. */}
        <section aria-labelledby="workspace-views-heading" data-workspace-views className="mb-3">
          <h2 id="workspace-views-heading" className="mb-1.5 px-1 text-micro font-bold uppercase tracking-wide text-slate-600">
            Workspace views
          </h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              data-workspace-view="today"
              onClick={() => setView('today')}
              title="Today — what needs attention across the workspace"
              className="tap group flex items-center gap-3 rounded-xl border border-slate-300 bg-surface px-4 py-3 text-left shadow-sm transition hover:border-indigo-300 hover:shadow-md"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200">
                <CalendarCheck size={17} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-body font-semibold text-slate-800 transition group-hover:text-indigo-700">Today</span>
                <span className="block truncate text-meta text-slate-600">Your assigned and watched work across boards</span>
              </span>
              <ArrowRight size={14} aria-hidden className="shrink-0 text-slate-400 transition group-hover:text-indigo-600" />
            </button>
            <button
              type="button"
              data-workspace-view="files"
              onClick={() => setView('files')}
              title="Files — every attachment in the workspace"
              className="tap group flex items-center gap-3 rounded-xl border border-slate-300 bg-surface px-4 py-3 text-left shadow-sm transition hover:border-indigo-300 hover:shadow-md"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sky-50 text-sky-700 ring-1 ring-sky-200">
                <Paperclip size={17} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-body font-semibold text-slate-800 transition group-hover:text-indigo-700">Files</span>
                <span className="block truncate text-meta text-slate-600">Every attachment uploaded to a card, read-only</span>
              </span>
              <ArrowRight size={14} aria-hidden className="shrink-0 text-slate-400 transition group-hover:text-indigo-600" />
            </button>
          </div>
        </section>

        {activeTab === 'boards' && (
          <div id="home-panel-boards" role="tabpanel" aria-labelledby="home-tab-boards">
        {boards.length > 0 && (
          <>
            {showShortcuts && (
              <div className="mb-2 rounded-xl border border-slate-300 bg-surface p-3">
                {favourites.length > 0 && (
                  <section data-favourites aria-labelledby="home-favourites">
                    <h2 id="home-favourites" className="flex items-center gap-1.5 text-micro font-bold uppercase tracking-wide text-slate-600">
                      <Star size={11} className="fill-current text-amber-500" />
                      Favourites
                      <span className="tabular-nums text-slate-500">{favourites.length}</span>
                    </h2>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {favourites.map((board) => (
                        <BoardShortcutChip
                          key={board.id}
                          board={board}
                          onOpen={() => selectBoard(board.id)}
                          onRemove={() => toggleFavouriteBoard(board.id)}
                        />
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
            <div className="mb-2 flex flex-wrap items-center gap-1" role="group" aria-label="Filter boards by type">
              {(['all', ...BOARD_BANDS] as (BoardBand | 'all')[]).map((b) => {
                const on = bandFilter === b
                const count = b === 'all' ? allCount : bandCount(b)
                const style = b === 'all' ? undefined : BAND_STYLES[b] ?? BAND_STYLES.team
                const Icon = style?.icon
                return (
                  <button
                    key={b}
                    aria-pressed={on}
                    onClick={() => setBandFilter(b)}
                    className={cn(
                      'tap flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1 text-meta font-medium transition',
                      on ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-surface text-slate-600 hover:border-slate-300 hover:text-slate-900',
                    )}
                  >
                    {Icon && (
                      <Icon
                        size={13}
                        aria-hidden
                        data-band-filter-icon={b}
                        className={cn('shrink-0', style?.iconClass)}
                      />
                    )}
                    {b === 'all' ? 'All' : style?.label}
                    <span className={cn('tabular-nums', on ? 'text-indigo-500' : 'text-slate-600')}>{count}</span>
                  </button>
                )
              })}
            </div>
          </>
        )}
        {boards.length === 0 ? (
          <div className="rounded-xl border border-slate-300 bg-surface px-6 py-10 text-center">
            <p className="text-title font-semibold text-slate-900">This workspace is empty</p>
            <p className="mx-auto mt-1 max-w-md text-meta text-slate-600">
              A board is where the work lives: its stages, its columns and the cards in them. Make the
              first one, then bring people in — the board is no use to a team of one.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {canCreate && (
                <button
                  onClick={openNewBoard}
                  className="flex items-center gap-1.5 rounded-md bg-solid-indigo-600 px-3 py-1.5 text-meta font-semibold text-white transition hover:bg-solid-indigo-500"
                >
                  <Plus size={13} /> New board
                </button>
              )}
              {canManage && (
                <button
                  onClick={() => setView('admin')}
                  className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-surface px-3 py-1.5 text-meta font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                >
                  <Users size={13} /> Invite people
                </button>
              )}
            </div>
            <p className="mt-3 text-micro text-slate-500">
              An empty workspace is a real one: nothing is seeded behind your back.
            </p>
          </div>
        ) : groups.length === 0 ? (
          <div
            data-no-board-match
            className="rounded-lg border border-dashed border-slate-300 bg-slate-100 p-8 text-center text-meta text-slate-600"
          >
            <p>{q.trim() ? `No board matches “${q.trim()}”.` : 'No board is in this type.'}</p>
            <button
              type="button"
              data-clear-search
              onClick={() => {
                setQ('')
                setBandFilter('all')
              }}
              className="tap mt-2 rounded-md border border-slate-300 bg-surface px-2.5 py-1 text-meta font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
            >
              Clear search and filters
            </button>
          </div>
        ) : null}

        <div className="space-y-3">
          {/* A card per board. The type is a chip on the card and a filter above,
              so the list is flat — grouping by band as well would say it twice. */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {groups.flatMap(({ band, boards: inBand }) =>
              inBand.map((b) => {
                const style = BAND_STYLES[band] ?? BAND_STYLES.team
                const BandIcon = style.icon
                return (
                  <div
                    key={b.id}
                    data-board-card={b.id}
                    className={cn(
                      'relative flex flex-col gap-2.5 rounded-xl border border-slate-300 bg-surface p-3 shadow-sm transition',
                      b.archived ? 'opacity-60' : 'hover:border-indigo-300 hover:shadow-md',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg', style.chip)}>
                        <BandIcon size={17} />
                      </span>
                      <span
                        className={cn('flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-micro font-bold uppercase tracking-wide', style.chip)}
                      >
                        {style.label}
                      </span>
                    </div>

                    <div className="flex min-w-0 items-center gap-1.5">
                      <button
                        onClick={() => selectBoard(b.id)}
                        className="tap min-w-0 truncate text-left text-title font-semibold text-slate-800 transition hover:text-indigo-600"
                        title={`Open ${b.name}`}
                      >
                        {b.name}
                      </button>
                      {b.description?.trim() && <BoardDescription board={b} />}
                      {b.archived && (
                        <span className="shrink-0 rounded-md bg-slate-200 px-1 py-px text-micro font-semibold uppercase tracking-wide text-slate-600">
                          archived
                        </span>
                      )}
                    </div>

                    {(() => {
                      const reading = readings.get(b.id)
                      if (!reading) return null
                      return (
                        <div
                          data-board-reading={b.id}
                          className="flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-lg border border-slate-200/80 bg-slate-50/80 px-2 py-1.5 text-micro leading-none"
                        >
                          {reading.kind === 'portfolio' ? (
                            reading.objectives === 0 ? (
                              <span data-board-reading-stat="objectives" className="inline-flex items-center gap-1 text-slate-500">
                                <ListChecks size={11} aria-hidden className="shrink-0 text-slate-400" />
                                No objectives
                              </span>
                            ) : (
                              <>
                                <span
                                  data-board-reading-stat="objectives"
                                  className="inline-flex items-center gap-1 text-slate-600"
                                  title={`${reading.objectives} objective${reading.objectives === 1 ? '' : 's'} on this portfolio`}
                                >
                                  <ListChecks size={11} aria-hidden className="shrink-0 text-slate-400" />
                                  <span>
                                    <span className="font-semibold tabular-nums text-slate-800">{reading.objectives}</span>{' '}
                                    objective{reading.objectives === 1 ? '' : 's'}
                                  </span>
                                </span>
                                {reading.onTrack > 0 && (
                                  <span
                                    data-board-reading-stat="onTrack"
                                    className="inline-flex items-center gap-1 text-emerald-700"
                                    title={`${reading.onTrack} on track`}
                                  >
                                    <CheckCircle2 size={11} aria-hidden className="shrink-0" />
                                    <span>
                                      <span className="font-semibold tabular-nums">{reading.onTrack}</span> on track
                                    </span>
                                  </span>
                                )}
                                {reading.watch > 0 && (
                                  <span
                                    data-board-reading-stat="watch"
                                    className="inline-flex items-center gap-1 text-amber-800"
                                    title={`${reading.watch} on watch`}
                                  >
                                    <Eye size={11} aria-hidden className="shrink-0" />
                                    <span>
                                      <span className="font-semibold tabular-nums">{reading.watch}</span> watch
                                    </span>
                                  </span>
                                )}
                                {reading.atRisk > 0 && (
                                  <span
                                    data-board-reading-stat="atRisk"
                                    className="inline-flex items-center gap-1 text-rose-700"
                                    title={`${reading.atRisk} at risk`}
                                  >
                                    <TriangleAlert size={10} aria-hidden className="shrink-0" />
                                    <span>
                                      <span className="font-semibold tabular-nums">{reading.atRisk}</span> at risk
                                    </span>
                                  </span>
                                )}
                                {reading.unserved > 0 && (
                                  <span
                                    data-board-reading-stat="unserved"
                                    className="inline-flex items-center gap-1 text-amber-800"
                                    title={`${reading.unserved} with no coverage`}
                                  >
                                    <CircleAlert size={10} aria-hidden className="shrink-0" />
                                    <span>
                                      <span className="font-semibold tabular-nums">{reading.unserved}</span> no coverage
                                    </span>
                                  </span>
                                )}
                              </>
                            )
                          ) : reading.open === 0 ? (
                            <span data-board-reading-stat="open" className="inline-flex items-center gap-1 text-slate-500">
                              <CheckCircle2 size={11} aria-hidden className="shrink-0 text-emerald-600" />
                              Nothing open
                            </span>
                          ) : (
                            <>
                              <span
                                data-board-reading-stat="open"
                                className="inline-flex items-center gap-1 text-slate-600"
                                title={`${reading.open} open on this board`}
                              >
                                <ListChecks size={11} aria-hidden className="shrink-0 text-slate-400" />
                                <span>
                                  <span className="font-semibold tabular-nums text-slate-800">{reading.open}</span> open
                                </span>
                              </span>
                              {reading.blocked > 0 && (
                                <span
                                  data-board-reading-stat="blocked"
                                  className="inline-flex items-center gap-1 text-rose-700"
                                  title={`${reading.blocked} blocked on this board`}
                                >
                                  <Ban size={10} aria-hidden className="shrink-0" />
                                  <span>
                                    <span className="font-semibold tabular-nums">{reading.blocked}</span> blocked
                                  </span>
                                </span>
                              )}
                              {reading.waiting > 0 && (
                                <span
                                  data-board-reading-stat="waiting"
                                  className="inline-flex items-center gap-1 text-amber-800"
                                  title={`${reading.waiting} waiting on this board`}
                                >
                                  <Hourglass size={10} aria-hidden className="shrink-0" />
                                  <span>
                                    <span className="font-semibold tabular-nums">{reading.waiting}</span> waiting
                                  </span>
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      )
                    })()}
                    <div className="mt-auto flex items-center gap-1 border-t border-slate-100 pt-2">
                      <button
                        onClick={() => selectBoard(b.id)}
                        className="tap flex shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-meta font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        Open board <ArrowRight size={12} />
                      </button>

                      <span className="ml-auto flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          data-board-star={b.id}
                          aria-pressed={favouriteSet.has(b.id)}
                          aria-label={
                            favouriteSet.has(b.id)
                              ? `Remove ${b.name} from favourites`
                              : `Add ${b.name} to favourites`
                          }
                          title={
                            favouriteSet.has(b.id)
                              ? `Remove ${b.name} from favourites`
                              : `Add ${b.name} to favourites`
                          }
                          onClick={() => toggleFavouriteBoard(b.id)}
                          className={cn(
                            'tap grid h-6 w-6 shrink-0 place-items-center rounded-md transition',
                            favouriteSet.has(b.id)
                              ? 'text-amber-500 hover:bg-amber-50'
                              : 'text-slate-400 hover:bg-slate-100 hover:text-amber-500',
                          )}
                        >
                          <Star size={13} className={favouriteSet.has(b.id) ? 'fill-current' : undefined} />
                        </button>
                        {/* A real link — the URL carries the board and the view, so it can be
                            copied or opened in a new tab; the click itself stays in-app. */}
                        {/* A portfolio has one reading — its objectives — so it has no
                            dashboard or timeline link to offer here. */}
                        {!isPortfolio(b) && (
                          <>
                            <a
                              href={`?board=${b.id}&view=dashboard`}
                              onClick={(e) => {
                                e.preventDefault()
                                selectBoard(b.id)
                                setDashboard(true)
                              }}
                              className="tap grid place-items-center rounded-md p-1 text-slate-600 transition hover:text-slate-700"
                              title={`Open ${b.name}'s dashboard`}
                              aria-label={`Open ${b.name}'s dashboard`}
                            >
                              <LayoutDashboard size={13} />
                            </a>

                            <a
                              href={`?board=${b.id}&view=timeline`}
                              onClick={(e) => {
                                e.preventDefault()
                                selectBoard(b.id)
                                setTimeline(true)
                              }}
                              className="tap grid place-items-center rounded-md p-1 text-slate-600 transition hover:text-slate-700"
                              title={`Open ${b.name}'s timeline`}
                              aria-label={`Open ${b.name}'s timeline`}
                            >
                              <ChartNoAxesGantt size={13} />
                            </a>
                          </>
                        )}

                        {(canCreate || canManage || canDelete) && (
                          <div className="relative">
                            <button
                              onClick={() => setMenuFor(menuFor === b.id ? null : b.id)}
                              className={cn(
                                'tap grid h-6 w-6 place-items-center rounded-md transition',
                                menuFor === b.id ? 'bg-slate-100 text-slate-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-700',
                              )}
                              title={`More for ${b.name}`}
                              aria-label={`More for ${b.name}`}
                            >
                              <MoreVertical size={14} />
                            </button>

                            {menuFor === b.id && (
                              <>
                                <div className="fixed inset-0 z-20" onClick={() => setMenuFor(null)} />
                                <div className="absolute right-0 z-30 mt-1 w-48 overflow-hidden rounded-lg border border-slate-200 bg-surface py-0.5 shadow-xl">
                                  {canCreate && (
                                    <MenuRow
                                      icon={<CopyPlus size={13} />}
                                      label="Duplicate"
                                      hint="columns and settings, not its cards"
                                      onClick={() => { duplicateBoard(b.id); setMenuFor(null) }}
                                    />
                                  )}
                                  {canManage && (
                                    <MenuRow
                                      icon={b.archived ? <ArchiveRestore size={13} /> : <Archive size={13} />}
                                      label={b.archived ? 'Restore' : 'Archive'}
                                      hint={b.archived ? 'back in play' : 'keeps its links'}
                                      onClick={() => {
                                        if (b.archived) unarchiveBoard(b.id)
                                        else archiveBoard(b.id)
                                        setMenuFor(null)
                                      }}
                                    />
                                  )}
                                  {canDelete && (
                                    <MenuRow
                                      icon={<Trash2 size={13} />}
                                      label="Delete"
                                      hint={lastBoard ? 'the last board cannot be deleted' : 'permanent'}
                                      danger
                                      disabled={lastBoard}
                                      onClick={() => { setMenuFor(null); remove(b) }}
                                    />
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </span>
                    </div>
                  </div>
                )
              }),
            )}
          </div>
        </div>

          </div>
        )}

        {/* Templates — board designs, reusable when creating boards. A design is the
            administrator's, so a role that may not manage one is not shown the list. */}
        {activeTab === 'templates' && canTemplates && (
          <div id="home-panel-templates" role="tabpanel" aria-labelledby="home-tab-templates">
          <section>
            <div className="mb-1 flex items-center gap-2 px-1">
              <LayoutTemplate size={12} className="text-slate-400" />
              <span className="text-micro font-bold uppercase tracking-wide text-slate-600">Templates</span>
              <span className="text-micro font-semibold tabular-nums text-slate-600">{filteredTemplates.length}</span>
              <button
                onClick={createTemplate}
                className="tap ml-auto flex items-center justify-center gap-1 whitespace-nowrap rounded-md border border-slate-300 bg-surface px-2.5 py-1 text-meta font-medium text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700"
                title="Create a template"
              >
                <Plus size={13} /> New template
              </button>
            </div>

            {filteredTemplates.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-100 p-6 text-center text-meta text-slate-600">
                {templateQuery ? `No template matches “${q.trim()}”.` : 'No templates yet. Make one here, or save a board as a template from its settings.'}
                {templateQuery && (
                  <button
                    type="button"
                    onClick={() => setQ('')}
                    className="tap mt-2 rounded-md border border-slate-300 bg-surface px-2.5 py-1 text-meta font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                  >
                    Clear search
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {filteredTemplates.map((t) => (
                  <div
                    key={t.id}
                    data-template-card={t.id}
                    className="group flex flex-col overflow-hidden rounded-xl border border-dashed border-sky-300 bg-surface shadow-sm transition hover:border-sky-400 hover:shadow-md"
                  >
                    <button
                      onClick={() => setPreviewId(t.id)}
                      className="flex flex-1 flex-col p-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                      title="Open this template’s design"
                    >
                      <span className="flex items-center justify-between">
                        <span className="grid h-9 w-9 place-items-center rounded-lg bg-sky-100 text-sky-700">
                          <Ruler size={16} />
                        </span>
                        <span className="rounded-md bg-surface/70 px-1.5 py-px text-micro font-semibold uppercase tracking-wide text-sky-700 ring-1 ring-sky-200">
                          {BAND_STYLES[t.band].label}
                        </span>
                      </span>

                      <span className="mt-3 truncate text-title font-semibold text-slate-800">{t.name}</span>
                      <span className="mt-0.5 text-meta text-slate-600">
                        {t.lanes.length} lane{t.lanes.length === 1 ? '' : 's'}
                      </span>
                      <span className="mt-2 flex items-center gap-1 text-micro font-medium text-sky-700">
                        Open design <ArrowRight size={11} />
                      </span>
                    </button>
                    <div className="flex items-center gap-2 border-t border-sky-100 px-3 py-2">
                      <span className="min-w-0 flex-1 truncate text-micro text-slate-600">
                        {t.flows.length} flow{t.flows.length === 1 ? '' : 's'}
                      </span>
                      {canCreate && (
                        <button
                          onClick={() => useTemplate(t)}
                          className="tap shrink-0 rounded-md bg-solid-indigo-600 px-2 py-1 text-micro font-semibold text-white transition hover:bg-solid-indigo-500"
                          title={`Create a board from ${t.name}`}
                        >
                          Use template
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
          </div>
        )}


      </div>

      {showNewBoard && (
        <NewBoardDialog
          template={startingTemplate ?? undefined}
          onCreate={createBoard}
          onBrowseTemplates={
            boardTemplates.length > 0
              ? () => {
                  setShowNewBoard(false)
                  setStartingTemplate(null)
                  setHomeTab('templates')
                }
              : undefined
          }
          onClose={() => {
            setShowNewBoard(false)
            setStartingTemplate(null)
          }}
        />
      )}

      {preview && (
        <TemplateEditor
          template={preview}
          isNew={newTemplateId === preview.id}
          startEditing={newTemplateId === preview.id}
          onUse={() => useTemplate(preview)}
          onClose={() => {
            setPreviewId(null)
            setNewTemplateId(null)
          }}
        />
      )}
    </div>
  )
}

/**
 * A board's description, behind an info mark beside its name: a mouse hovers it, a keyboard focuses
 * it, a finger taps it — and taps it again, or anywhere else, to put it away. In a narrow window the
 * note spans the card under the name rather than hanging off the mark, which may sit near the edge.
 */
function BoardDescription({ board }: { board: Board }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const tap = useTapToggle(ref, open, (next) => {
    setOpen(next)
    // A tap leaves the mark focused, and focus shows the note too: closing it lets go of both.
    if (!next) ref.current?.blur()
  })
  return (
    <span className="group/desc relative inline-flex shrink-0 phone:static">
      <span
        ref={ref}
        tabIndex={0}
        role="img"
        data-board-description={board.id}
        aria-label={`Description of ${board.name}: ${board.description}`}
        onPointerEnter={tap.onPointerEnter}
        onPointerDown={tap.onPointerDown}
        onClick={tap.onClick}
        className="grid h-5 w-5 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400 pointer-coarse:h-11 pointer-coarse:w-11"
      >
        <Info size={12} />
      </span>
      <span
        role="note"
        className={cn(
          'pointer-events-none invisible absolute left-0 top-6 z-30 w-64 rounded-lg border border-slate-200 bg-surface p-2 text-meta font-normal leading-snug text-slate-600 opacity-0 shadow-xl transition group-hover/desc:visible group-hover/desc:opacity-100 group-focus-within/desc:visible group-focus-within/desc:opacity-100',
          'phone:left-3 phone:right-3 phone:top-auto phone:mt-12 phone:w-auto',
          open && 'visible opacity-100',
        )}
      >
        {board.description}
      </span>
    </span>
  )
}

function MenuRow({
  icon,
  label,
  hint,
  onClick,
  danger,
  disabled,
}: {
  icon: React.ReactNode
  label: string
  hint: string
  onClick: () => void
  danger?: boolean
  disabled?: boolean
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={hint}
      className={cn(
        'tap flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta transition disabled:cursor-not-allowed disabled:opacity-40',
        danger ? 'text-rose-600 hover:bg-rose-50' : 'text-slate-700 hover:bg-slate-50',
      )}
    >
      <span className={cn('shrink-0', danger ? 'text-rose-500' : 'text-slate-600')}>{icon}</span>
      <span className="flex-1">{label}</span>
    </button>
  )
}

/**
 * A board in one of the home's shortcut rows.
 *
 * The open button and the star are siblings, never nested: a button inside a button is invalid and
 * makes a screen reader announce one control where there are two. A favourite carries a star that
 * takes it off the list; a recent board is just a way back to where the person was.
 */
function BoardShortcutChip({
  board,
  onOpen,
  onRemove,
}: {
  board: Board
  onOpen: () => void
  onRemove?: () => void
}) {
  const style = BAND_STYLES[board.band] ?? BAND_STYLES.team
  return (
    <span
      data-board-shortcut={board.id}
      className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 transition hover:border-indigo-300 hover:bg-indigo-50"
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${board.name}`}
        title={`Open ${board.name}`}
        className="tap flex items-center gap-1.5 rounded-l-lg px-2 py-1 text-meta font-medium text-slate-700 transition hover:text-indigo-700"
      >
        <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', style.chip.split(' ')[0])} />
        {board.name}
      </button>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-pressed="true"
          aria-label={`Remove ${board.name} from favourites`}
          title={`Remove ${board.name} from favourites`}
          className="tap mr-0.5 grid h-6 w-6 place-items-center rounded-md text-amber-500 transition hover:bg-amber-100"
        >
          <Star size={12} className="fill-current" />
        </button>
      )}
    </span>
  )
}
