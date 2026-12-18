import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { noteMatch, searchHits, type SearchHit } from '@/domain/search'
import { effectiveStage } from '@/domain/lanes'
import { fetchNoteHits, type NoteEntry } from '@/lib/history'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { useDialogFocus } from '@/lib/useDialogFocus'
import { DueChip } from './DueChip'

/** What the second line is telling the reader: where the word was found. */
const SEARCH_FIELD_LABEL: Record<SearchHit['match']['field'], string> = {
  title: 'Title',
  description: 'Description',
  link: 'Link',
  note: 'Comment',
}

/**
 * The search over every board, apart from how it is drawn: the words, the matches grouped by the
 * board each item sits on, and what choosing one does. The bar's inline field and the phone's layer
 * are two ways to draw the same search.
 */
function useSearchAllBoards(onDone: () => void) {
  const items = useStore((s) => s.items)
  const boards = useStore((s) => s.boards)
  const placements = useStore((s) => s.placements)
  const search = useStore((s) => s.search)
  const setSearch = useStore((s) => s.setSearch)
  const selectBoard = useStore((s) => s.selectBoard)
  const openItem = useStore((s) => s.openItem)
  const openBoardSearch = useStore((s) => s.openBoardSearch)
  const boardId = useStore((s) => s.boardId)
  const showBoards = useStore((s) => s.showBoards)
  const showToday = useStore((s) => s.showToday)
  const showFiles = useStore((s) => s.showFiles)
  const showAdmin = useStore((s) => s.showAdmin)
  const onBoard = !showBoards && !showToday && !showFiles && !showAdmin

  const [active, setActive] = useState(0)
  // Notes the server holds that this browser's cards may not: the workspace document no longer
  // carries history, so a note search asks for the matching notes instead of walking every card.
  // A deployment with no server answers nothing and the local cards remain the whole search.
  const [remoteNotes, setRemoteNotes] = useState<NoteEntry[]>([])

  useEffect(() => {
    const q = search.trim()
    if (q.length < 2) {
      setRemoteNotes([])
      return
    }
    let live = true
    const timer = setTimeout(() => {
      void fetchNoteHits(q).then((notes) => {
        if (live) setRemoteNotes(notes ?? [])
      })
    }, 180)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [search])

  // Group matches by the board the item sits on (first placement).
  const groups = useMemo(() => {
    const local = searchHits(items, search)
    const matched = new Set(local.map((hit) => hit.item.id))
    const byId = new Map(items.map((item) => [item.id, item]))
    const fromNotes: SearchHit[] = []
    for (const note of remoteNotes) {
      if (matched.has(note.itemId)) continue
      const item = byId.get(note.itemId)
      const match = item ? noteMatch(note.entry, search) : undefined
      if (item && match) {
        fromNotes.push({ item, match })
        matched.add(item.id)
      }
    }
    const matches = [...local, ...fromNotes]
    const byBoard = new Map<string, { boardId: string; name: string; items: SearchHit[] }>()
    for (const hit of matches) {
      const boardId = placements.find((p) => p.itemId === hit.item.id)?.boardId ?? '__none__'
      if (!byBoard.has(boardId)) {
        byBoard.set(boardId, { boardId, name: boards.find((b) => b.id === boardId)?.name ?? 'Not on a board', items: [] })
      }
      byBoard.get(boardId)!.items.push(hit)
    }
    return [...byBoard.values()]
  }, [search, items, placements, boards, remoteNotes])

  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups])

  useEffect(() => setActive(0), [search])

  const choose = (id: string) => {
    const boardId = placements.find((p) => p.itemId === id)?.boardId
    if (boardId && boards.some((b) => b.id === boardId)) selectBoard(boardId)
    openItem(id)
    setSearch('')
    onDone()
  }

  /** Carry the typed words into the board's own review table. */
  const searchThisBoard = () => {
    const words = search.trim()
    if (!words || !boardId) return
    openBoardSearch(words)
    setSearch('')
    onDone()
  }

  /** ↑/↓ move, Enter opens. Escape is the caller's: it means something different in each. */
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, Math.max(0, flat.length - 1)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (flat[active]) choose(flat[active].item.id)
    }
  }

  return { search, setSearch, groups, flat, active, setActive, choose, searchThisBoard, onBoard, onKeyDown }
}

type SearchAllBoards = ReturnType<typeof useSearchAllBoards>

/**
 * The matches, grouped by board, and the bridge into the board's own search. `roomy` is the
 * layer's reading: rows a finger can hit and the body step for the titles.
 */
function SearchResults({ found, roomy = false }: { found: SearchAllBoards; roomy?: boolean }) {
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const { search, groups, flat, active, setActive, choose, searchThisBoard, onBoard } = found
  return (
    <>
      {flat.length === 0 && <div className={cn('px-3 py-2 text-meta text-slate-600', roomy && 'px-4 py-4 text-body')}>No matches.</div>}
      {groups.map((g) => (
        <div key={g.boardId}>
          <div
            className={cn(
              'sticky top-0 bg-surface/95 px-3 py-1 text-micro font-bold uppercase tracking-wide text-slate-600',
              roomy && 'px-4 py-1.5',
            )}
          >
            {g.name}
          </div>
          {g.items.map((hit) => {
            const idx = flat.indexOf(hit)
            // The same reading a card gets: a hit that is already in Done keeps its date and
            // stops speaking in rose, so a search cannot call finished work late.
            const placement = placements.find((p) => p.itemId === hit.item.id)
            const complete = placement ? effectiveStage(lanes, placement.laneId) === 'done' : false
            return (
              <button
                key={hit.item.id}
                data-search-hit
                onMouseEnter={() => setActive(idx)}
                onClick={() => choose(hit.item.id)}
                className={cn(
                  'tap flex w-full flex-col items-start justify-center gap-0.5 px-3 py-1.5 text-left transition',
                  roomy && 'min-h-12 justify-center px-4 py-2',
                  idx === active ? 'bg-indigo-50' : 'hover:bg-slate-50',
                )}
              >
                <span className="flex w-full min-w-0 items-center gap-1.5">
                  <span className={cn('min-w-0 flex-1 truncate text-meta text-slate-800', roomy && 'text-body')}>{hit.item.title}</span>
                  <DueChip item={hit.item} complete={complete} />
                </span>
                {hit.match.field !== 'title' && (
                  <span data-search-match className="line-clamp-2 text-micro leading-snug text-slate-600">
                    <span className="font-semibold uppercase tracking-wide text-slate-500">
                      {SEARCH_FIELD_LABEL[hit.match.field]}
                    </span>{' '}
                    {hit.match.before}
                    <mark className="rounded-sm bg-amber-100 px-px font-semibold text-slate-900">{hit.match.matched}</mark>
                    {hit.match.after}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      ))}
      {onBoard && search.trim() && (
        <button
          type="button"
          data-board-search-bridge
          onClick={searchThisBoard}
          className={cn(
            'tap flex w-full items-center gap-1.5 border-t border-slate-200 px-3 py-2 text-left text-meta font-medium text-indigo-700 transition hover:bg-indigo-50',
            roomy && 'min-h-12 px-4 text-body',
          )}
          title="Open the board's search view with these words"
        >
          <Search size={12} className="shrink-0" />
          <span className="min-w-0 truncate">Search this board for “{search.trim()}”</span>
        </button>
      )}
    </>
  )
}

/**
 * Global search across every board. Typing shows matches grouped by board;
 * choosing one opens that board and the item panel. Keyboard: ↑/↓ to move,
 * Enter to open, Esc to dismiss.
 */
export function GlobalSearch() {
  const [open, setOpen] = useState(true)
  const boxRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const found = useSearchAllBoards(() => setOpen(false))
  const { search, setSearch } = found

  // "/" focuses the box, for anyone who does not know ⌘K yet. It never steals a keystroke
  // from a field — typing a slash into a title stays typing a slash into a title.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      // On the board Search view that field owns the shortcut; two listeners focusing two inputs
      // would leave the caret in whichever ran last.
      if (useStore.getState().showSearch) return
      const el = document.activeElement as HTMLElement | null
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return
      e.preventDefault()
      inputRef.current?.focus()
      setOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(false)
    else found.onKeyDown(e)
  }

  const showResults = open && search.trim().length > 0

  return (
    <div className="relative" ref={boxRef}>
      <Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        ref={inputRef}
        value={search}
        onChange={(e) => { setSearch(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="Search the workspace…"
        aria-label="Search the workspace"
        title="Search boards and cards across the workspace. Ctrl+K opens the command palette."
        className={cn(
          'pointer-coarse:min-h-11 w-32 min-w-0 rounded-md border border-slate-200 bg-surface py-1 pl-7 text-meta text-slate-800 placeholder:text-slate-600 outline-none focus:ring-2 focus:ring-indigo-400 sm:w-44 md:w-56 lg:w-56',
          search ? 'pr-2' : 'pr-2 md:pr-12',
        )}
      />
      {/* The palette's shortcut, worn on the box: Ctrl+K is how this search's sibling opens,
          and a shortcut nobody is shown is a shortcut nobody finds. It steps aside while
          words are being typed, and never takes the click itself. */}
      {!search && (
        <span
          aria-hidden
          className="pointer-events-none absolute right-1.5 top-1/2 hidden -translate-y-1/2 items-center gap-0.5 md:flex"
        >
          <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-px text-micro font-medium leading-none text-slate-500">
            Ctrl
          </kbd>
          <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-px text-micro font-medium leading-none text-slate-500">
            K
          </kbd>
        </span>
      )}
      {showResults && (
        <div className="absolute right-0 z-50 mt-1 max-h-[70vh] w-80 overflow-y-auto rounded-md border border-slate-200 bg-surface py-1 shadow-xl">
          <SearchResults found={found} />
        </div>
      )}
    </div>
  )
}

/**
 * The same search as a layer that covers the screen: a phone has no room in its bar for a field,
 * and a list of matches wants the whole width. The field takes the caret, Close and Escape leave,
 * and choosing a match leaves too — on the card it opened.
 */
export function GlobalSearchLayer({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const found = useSearchAllBoards(onClose)
  const { search, setSearch } = found
  useDialogFocus(ref, onClose, true, 'input')

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label="Search the workspace"
      data-search-layer
      className="fixed inset-0 z-[60] flex flex-col bg-surface pb-[var(--safe-bottom)] pl-[var(--safe-left)] pr-[var(--safe-right)] pt-[var(--safe-top)]"
    >
      <div className="flex shrink-0 items-center gap-1 border-b border-slate-300 bg-slate-100 py-1.5 pl-2 pr-1">
        <div className="relative min-w-0 flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={found.onKeyDown}
            placeholder="Search the workspace…"
            aria-label="Search the workspace"
            enterKeyHint="search"
            className="h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-surface pl-9 pr-3 text-body text-slate-800 placeholder:text-slate-600 outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="tap flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
        >
          <X size={20} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {search.trim() ? (
          <SearchResults found={found} roomy />
        ) : (
          <p className="px-4 py-6 text-body text-slate-600">Type a word from a card’s title, its description, a link or a comment.</p>
        )}
      </div>
    </div>
  )
}
