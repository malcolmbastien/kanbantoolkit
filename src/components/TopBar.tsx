import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Keyboard, MoreHorizontal } from 'lucide-react'
import { GlobalSearch } from './GlobalSearch'
import { InboxBell } from './InboxBell'
import { AccountMenu } from './AccountMenu'
import { SyncNotice } from './SyncNotice'
import { ImportNotice } from './ImportNotice'
import { BoardPicker } from './BoardPicker'
import { ThemeToggle } from './ThemeToggle'
import { cn } from '@/lib/utils'
import { openShortcuts } from '@/lib/shortcutDialog'
import { isBoardSurface } from '@/store'
import { usePhone } from '@/lib/viewport'
import { PhoneTopBar } from './PhoneTopBar'
import { BrandMark } from './BrandMark'
import type { BoardViewEntry, BoardViewId } from './boardViews'
import type { Board } from '@/domain/types'

export interface TopBarProps {
  boards: Board[]
  boardId: string
  editMode: boolean
  /** Whether the open design differs from the board it was drafted from — Save's whole reason. */
  editChanged: boolean
  showDashboard: boolean
  showTimeline: boolean
  showArchive: boolean
  /** The board's own search view. */
  showSearch: boolean
  /** Flow readings are the board's own view — cards on a team board, linked workflows on a program. */
  showMetrics: boolean
  /** Initiative planning is the board's own view — derived delivery history and forecasts. */
  showPlanning: boolean
  /** The team board's read-only Work map — who is working on which initiatives. */
  showWorkMap: boolean
  showDiscovery: boolean
  showEndToEnd: boolean
  showBoards: boolean
  showToday: boolean
  showFiles: boolean
  /** The workspace's own administration: copies and storage. */
  showAdmin: boolean
  onSelectBoard: (id: string) => void
  /** The board's views, from `boardViews` — the same list the phone's view bar reads. */
  views: BoardViewEntry[]
  /** The logo: leave the board section for the board workspace. */
  onGoToBoards: () => void
  onEditBoard: () => void
  onSaveEdit: () => void
  onCancelEdit: () => void
  onOpenBoardSettings: () => void
  /** The cards workflows a new card can be made in, in board order. */
  cardFlows: Array<{ id: string; name: string }>
  /** Make a card in the named flow, or the first one when no flow is named. */
  onAddCard: (flowId?: string) => void
  onAddInitiative: () => void
}

/**
 * A control's word.
 *
 * The bar is one row at every width, so a control gives up its **word** before it gives up its
 * **place** — but only once the row has no room for it. The word is always in the accessible name,
 * and `data-bar-words` is what draws it once the bar has measured that it fits. See `index.css`.
 */
function BarLabel({ children }: { children: ReactNode }) {
  return (
    <span data-bar-label className="sr-only">
      {children}
    </span>
  )
}

type BarWords = 'none' | 'views' | 'all'

/**
 * How much of the bar's words the row has room for.
 *
 * The question is not "how wide is the window" but "do the words still fit beside the controls
 * that never give way" — and the answer depends on the board's name, the account menu, edit mode
 * and the notices, not only on the viewport. A `ResizeObserver` asks it against the real row and
 * re-asks whenever anything changes width, so words come back the moment a resize makes them fit
 * and are given up only when they genuinely do not. `views` turns the navigation's words on while
 * the actions stay icons; `all` turns on every word. The measurement applies the same CSS the
 * bar draws with (`data-force-words`), so it cannot promise room the row does not have.
 */
function useBarWords(barRef: RefObject<HTMLElement | null>, navRef: RefObject<HTMLElement | null>): BarWords {
  const [words, setWords] = useState<BarWords>('none')
  useLayoutEffect(() => {
    const bar = barRef.current
    if (!bar) return
    const fits = (mode: Exclude<BarWords, 'none'>) => {
      bar.dataset.forceWords = mode
      const nav = navRef.current
      const navFits = !nav || nav.offsetParent === null || nav.scrollWidth <= nav.clientWidth + 1
      const barFits = bar.scrollWidth <= bar.clientWidth + 1
      delete bar.dataset.forceWords
      return navFits && barFits
    }
    const measure = () => setWords(fits('all') ? 'all' : fits('views') ? 'views' : 'none')
    measure()
    // The first measurement can beat the webfonts: fallback faces are not always the same width, so
    // a row that will have room a moment later can read as tight. Ask again once the fonts used by
    // the words are the fonts they will be drawn in.
    let cancelled = false
    if (document.fonts) {
      void document.fonts.ready.then(() => {
        if (!cancelled) measure()
      })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(bar)
    if (navRef.current) observer.observe(navRef.current)
    // The actions are what the navigation shares the row with: a new button, a different role, an
    // account menu signing in — each changes the room left for words without resizing the bar.
    const actions = bar.querySelector('[data-bar-actions]')
    if (actions) observer.observe(actions)
    return () => {
      cancelled = true
      observer.disconnect()
    }
  }, [barRef, navRef])
  return words
}

/**
 * How each view is drawn in the wide bar: its tooltip and the colour it is lit in. Which views a
 * board has, their order and which is current come from `boardViews`.
 */
const WIDE_VIEW: Record<BoardViewId, { title: string; lit: string }> = {
  board: { title: 'Delivery — this board’s delivery flows', lit: 'border-indigo-300 bg-indigo-50 text-indigo-700' },
  discovery: { title: 'Discovery — this board’s discovery flow', lit: 'border-amber-300 bg-amber-50 text-amber-800' },
  'end-to-end': { title: 'End-to-end — this board’s discovery and delivery, read-only', lit: 'border-emerald-300 bg-emerald-50 text-emerald-700' },
  dashboard: { title: "Dashboard — this board's initiatives at a glance", lit: 'border-violet-300 bg-violet-50 text-violet-700' },
  timeline: { title: "Timeline — this board's initiatives over time", lit: 'border-teal-300 bg-teal-50 text-teal-700' },
  planning: { title: "Planning — initiative delivery history and forecasts", lit: 'border-fuchsia-300 bg-fuchsia-50 text-fuchsia-700' },
  flow: { title: 'Flow — delivery readings from recorded history', lit: 'border-sky-300 bg-sky-50 text-sky-700' },
  workmap: { title: "Work map — who's working on what across this team", lit: 'border-cyan-300 bg-cyan-50 text-cyan-700' },
  archive: { title: 'Archive — filed-away items, still searchable', lit: 'border-amber-300 bg-amber-50 text-amber-700' },
  search: { title: "Search — this board's live work", lit: 'border-indigo-300 bg-indigo-50 text-indigo-700' },
}

/**
 * The bar across the top of every screen. A narrow window has its own (`PhoneTopBar`): one row
 * that names the board, with the views moved to the foot of the screen and the menus as sheets.
 */
export function TopBar(props: TopBarProps) {
  const phone = usePhone()
  return phone ? <PhoneTopBar {...props} /> : <WideTopBar {...props} />
}

function WideTopBar(props: TopBarProps) {
  // A Viewer reads and comments; the controls that write are not offered, because the server would
  // refuse them and a button that answers 403 is a lie about what the product does.
  const { boards, boardId, editMode, showDashboard, showTimeline, showArchive, showSearch, showMetrics, showPlanning, showWorkMap, showDiscovery, showEndToEnd, showBoards, showToday, showFiles, showAdmin, onSelectBoard, views, onGoToBoards } = props

  // The appearance and shortcuts live under More on a narrow bar, so the views keep their room.
  const [moreOpen, setMoreOpen] = useState(false)
  const moreRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLElement>(null)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!moreOpen) return
    const onDown = (event: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) setMoreOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [moreOpen])

  useEffect(() => {
    // A menu belongs to one board's controls; moving boards closes it.
    setMoreOpen(false)
  }, [boardId])

  // The Board tab is the board itself, so it is lit when no view sits over it — and not while
  // the organisation workspace is open, because that is not a board either. One definition of
  // "the board is the surface", shared with the panels that read it.
  const boardActive = isBoardSurface({ showDashboard, showTimeline, showArchive, showBoards, showToday, showFiles, showMetrics, showPlanning, showWorkMap, showDiscovery, showEndToEnd, showSearch, showAdmin })
  const words = useBarWords(barRef, navRef)

  // When the views scroll, the view that is lit is the one to show: on a very narrow bar the
  // active tab can otherwise sit beyond the right edge, and the reader sees no current place.
  useEffect(() => {
    const nav = navRef.current
    if (!nav) return
    // The Board view sits beside the board picker at the head of the scroller; keeping it there
    // leaves the picker visible even when the row is too narrow to hold every view.
    if (boardActive) {
      nav.scrollTo({ left: 0 })
      return
    }
    nav.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [boardActive, showDashboard, showTimeline, showArchive, showSearch, showMetrics, showPlanning, showWorkMap, showDiscovery, showEndToEnd])

  // Every control of the bar is `tap`: on a coarse pointer — a tablet, a phone on its side — it is a
  // finger's size and the bar grows to hold it; a mouse gets the bar it always had.
  const viewButton = 'tap flex shrink-0 items-center justify-center gap-1 rounded-md border px-2 py-1 text-meta font-medium transition disabled:pointer-events-none disabled:opacity-40'
  // Discovery and Delivery are the board's two main working surfaces, so they share one segmented
  // toggle instead of reading as unrelated tabs. Every other view stays a single button.
  const primaryViews = views.filter((view) => view.id === 'discovery' || view.id === 'board')
  const secondaryViews = views.filter((view) => view.id !== 'discovery' && view.id !== 'board')
  const viewButtonFor = (view: BoardViewEntry, inToggle = false) => {
    const Icon = view.icon
    const style = WIDE_VIEW[view.id]
    return (
      <button
        key={view.id}
        type="button"
        onClick={view.onSelect}
        aria-pressed={view.active}
        disabled={editMode}
        className={cn(
          viewButton,
          inToggle && 'py-0.5',
          inToggle
            ? view.active
              ? cn(style.lit, 'shadow-sm')
              : 'border-transparent bg-transparent text-slate-600 hover:bg-surface/70 hover:text-slate-900'
            : view.active
              ? style.lit
              : 'border-slate-200 bg-surface text-slate-600 hover:text-slate-900',
        )}
        title={style.title}
      >
        <Icon size={12} /> <BarLabel>{view.label}</BarLabel>
      </button>
    )
  }

  return (
    // One row, always. The bar never wraps into a second line: the words are shown only while the
    // measured row has room for them (`useBarWords`), the views scroll when even icons cannot fit,
    // and height is never the thing that gives.
    <header
      ref={barRef}
      data-top-bar
      data-bar-words={words}
      // 40px: the tallest control is 30, and the bar is the frame around the board, not the board.
      className="flex min-h-10 flex-nowrap items-center gap-2 border-b border-slate-300 bg-slate-100 pb-1 pl-[calc(0.75rem+var(--safe-left))] pr-[calc(0.75rem+var(--safe-right))] pt-[calc(0.25rem+var(--safe-top))] text-slate-700 shadow-sm"
    >
      <button
        onClick={onGoToBoards}
        aria-label="Kanban Toolkit"
        className={cn(
          'tap flex shrink-0 items-center justify-center gap-2 rounded-md px-1.5 py-0.5 transition',
          showBoards ? 'bg-surface' : 'hover:bg-surface',
        )}
        title="Workspace home"
      >
        <BrandMark className="h-6 w-6" />
        <span className="hidden text-title font-semibold tracking-tight text-slate-900 lg:inline">Kanban Toolkit</span>
      </button>

      {/* The navigation is always here on a board: where you can go does not depend on where you
          are. The workspace places are organisation-level rather than surfaces of a board, so
          they do not show a board's navigation. What does depend on the place is further right — a
          control that acts on the board shows only when the board is the surface, because a view
          that *reports* on work (dashboard, timeline, flow, archive, objectives) is not the place
          to make it. */}
      {!showBoards && !showToday && !showFiles && !showAdmin && (
        <nav
          ref={navRef}
          aria-label="Board navigation"
          data-board-nav
          className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div className="flex max-w-full shrink-0 items-center gap-1.5 text-meta font-medium text-slate-600">
            <BoardPicker boards={boards} boardId={boardId} onSelect={onSelectBoard} disabled={editMode} />
          </div>

          {views[0]?.id === 'board' && <div className="h-5 w-px shrink-0 bg-slate-200" />}

          {/* Which views a board has is `boardViews`'s to say: a portfolio has Search alone, and a
              board with no cards flow has no Flow. */}
          {primaryViews.length > 1 ? (
            <div
              role="group"
              aria-label="Primary board views"
              data-board-mode-toggle
              className="flex shrink-0 items-center gap-0.5 rounded-lg border border-slate-300 bg-ground p-0.5"
            >
              {primaryViews.map((view) => viewButtonFor(view, true))}
            </div>
          ) : (
            primaryViews.map((view) => viewButtonFor(view))
          )}
          {secondaryViews.map((view) => viewButtonFor(view))}
        </nav>
      )}

      <div data-bar-actions className="ml-auto flex shrink-0 items-center gap-1.5">
        <InboxBell />

        <GlobalSearch />

        {/* The keyboard's page, for anyone who would rather click than learn a key. It sits with
            the search because that is where a person looks for "how do I…" in this app. Below `lg`
            it and the appearance step into the More menu, so the views keep their room. The
            board's own actions live in the secondary bar beneath this one. */}
        <button
          type="button"
          onClick={openShortcuts}
          data-shortcuts-trigger
          aria-label="Keyboard shortcuts"
          aria-keyshortcuts="?"
          title="Keyboard shortcuts (?)"
          className="tap hidden h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-surface text-slate-600 transition hover:border-slate-300 hover:text-slate-900 lg:flex"
        >
          <Keyboard size={14} />
        </button>

        <ThemeToggle className="hidden lg:flex" />

        <div
          ref={moreRef}
          className="relative lg:hidden"
          onKeyDown={(event) => {
            if (event.key === 'Escape') setMoreOpen(false)
          }}
        >
          <button
            type="button"
            onClick={() => setMoreOpen((open) => !open)}
            aria-label="More actions"
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            title="More actions"
            className="tap flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-surface text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
          >
            <MoreHorizontal size={15} />
          </button>
          {moreOpen && (
            <div
              role="menu"
              aria-label="More actions"
              className="absolute right-0 top-full z-50 mt-1 w-52 rounded-md border border-slate-200 bg-surface py-1 text-slate-800 shadow-xl"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMoreOpen(false)
                  openShortcuts()
                }}
                className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta transition hover:bg-slate-100"
              >
                <Keyboard size={13} className="shrink-0 text-slate-500" /> Keyboard shortcuts
              </button>
              <ThemeToggle variant="menu" />
            </div>
          )}
        </div>

        {/* The one moment a workspace can move to the server, and a change that did not land. */}
        <ImportNotice />
        <SyncNotice />

        {/* Who you are, when the instance offers a way to be someone. */}
        <AccountMenu />
      </div>
    </header>
  )
}
