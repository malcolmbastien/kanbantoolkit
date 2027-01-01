import { lazy, Suspense, useEffect, useState } from 'react'
import { CornerDownRight, X } from 'lucide-react'
import { useStore } from '@/store'
import { useMay } from '@/lib/permissions'
import { SHORTCUTS_EVENT } from '@/lib/shortcutDialog'
import { MANUAL_EVENT } from '@/lib/manualDialog'

/**
 * The consent screen is only ever seen from a link a tool printed, so it is not part of the first
 * download: a board must not carry a dialog about credentials it will not show.
 */
const ApprovalPrompt = lazy(() => import('./ApprovalPrompt').then((m) => ({ default: m.ApprovalPrompt })))
const CardMenu = lazy(() => import('./CardMenu').then((m) => ({ default: m.CardMenu })))
const CommitPicker = lazy(() => import('./CommitPicker').then((m) => ({ default: m.CommitPicker })))
const ShortcutsSheet = lazy(() => import('./ShortcutsSheet').then((m) => ({ default: m.ShortcutsSheet })))
const Manual = lazy(() => import('./Manual').then((m) => ({ default: m.Manual })))

/**
 * The code this page was opened with, read once at module load.
 *
 * Before any effect runs, because the app's own URL state normalises the query as it starts (`useUrl`
 * writes the board and the view it settles on) and a parameter that arrived in a link must survive
 * that. A tool's approval is the one thing on this page that came from outside it.
 */
const APPROVAL_CODE = (() => {
  try {
    return new URLSearchParams(window.location.search).get('approve')
  } catch {
    return null
  }
})()

/**
 * The things that float above whatever board you are looking at: the card menu, and the chip
 * that says what a pick mode is waiting for.
 *
 * They used to be rendered by `BoardCanvas`, which meant an aggregating board had neither — a
 * right-click on a Program board opened nothing at all, because the menu had nowhere to appear.
 * One host, mounted once, so every surface gets them.
 */
export function Overlays() {
  const cardMenu = useStore((s) => s.cardMenu)
  const closeCardMenu = useStore((s) => s.closeCardMenu)
  const commitPick = useStore((s) => s.commitPick)
  const multiSelect = useStore((s) => s.multiSelect)
  const parentPickId = useStore((s) => s.parentPickId)
  const cancelParentPick = useStore((s) => s.cancelParentPick)
  const childPickId = useStore((s) => s.childPickId)
  const cancelChildPick = useStore((s) => s.cancelChildPick)
  const items = useStore((s) => s.items)
  const boards = useStore((s) => s.boards)
  const placements = useStore((s) => s.placements)
  const boardId = useStore((s) => s.boardId)
  const cardMenuBlocked = Boolean(
    cardMenu &&
      boards.some(
        (board) =>
          board.archived &&
          (board.id === (cardMenu.boardId ?? boardId) ||
            placements.some((placement) => placement.itemId === cardMenu.itemId && placement.boardId === board.id)),
      ),
  )
  // Every line in the card menu changes a card, and a Viewer changes none — so the menu does not
  // open. Reading is unaffected: the card, its panel and its history are still there.
  const may = useMay()
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [manualOpen, setManualOpen] = useState(false)
  const [manualPageId, setManualPageId] = useState<string | undefined>(undefined)

  // The sheet is a lazy chunk: the trigger lives here so a board that never asks for it does not
  // carry the reference. The checks are the sheet's own — a field keeps its `?`, and one layer at
  // a time.
  useEffect(() => {
    const showManual = (event: Event) => {
      setManualPageId((event as CustomEvent<string | undefined>).detail)
      setShortcutsOpen(false)
      setManualOpen(true)
    }
    window.addEventListener(MANUAL_EVENT, showManual)
    return () => window.removeEventListener(MANUAL_EVENT, showManual)
  }, [])

  useEffect(() => {
    const show = () => {
      setManualOpen(false)
      setShortcutsOpen(true)
    }
    const onKey = (event: KeyboardEvent) => {
      const question = event.key === '?' || (event.key === '/' && event.shiftKey)
      if (!question || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) return
      const state = useStore.getState()
      if (state.confirm || state.cardMenu || state.showBoardSettings) return
      event.preventDefault()
      setShortcutsOpen(true)
    }
    window.addEventListener(SHORTCUTS_EVENT, show)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener(SHORTCUTS_EVENT, show)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const chip =
    'fixed bottom-[calc(1rem+var(--bottom-chrome))] left-[calc(1rem+var(--safe-left))] z-40 flex max-w-[min(26rem,80vw)] items-center gap-2 rounded-lg border border-indigo-400/60 bg-solid-indigo-600 px-3 py-2 text-meta font-medium text-white shadow-2xl'

  return (
    <>
      {childPickId && (
        <div data-child-pick className={chip}>
          <CornerDownRight size={13} className="-scale-x-100 shrink-0" />
          <span className="min-w-0">
            <span className="text-white/80">
              Connect to {items.find((i) => i.id === childPickId)?.title ?? 'this initiative'}:
            </span>{' '}
            click the card
          </span>
          <button
            onClick={cancelChildPick}
            className="shrink-0 rounded-md p-0.5 text-white/85 transition hover:bg-white/15 hover:text-white"
            title="Cancel"
            aria-label="Cancel choosing a child"
          >
            <X size={12} />
          </button>
        </div>
      )}
      {parentPickId && (
        <div data-parent-pick className={chip}>
          <CornerDownRight size={13} className="shrink-0" />
          <span className="min-w-0">
            <span className="text-white/80">Set parent:</span> click the initiative this card rolls up to
          </span>
          <button
            onClick={cancelParentPick}
            className="shrink-0 rounded-md p-0.5 text-white/85 transition hover:bg-white/15 hover:text-white"
            title="Cancel"
            aria-label="Cancel choosing a parent"
          >
            <X size={12} />
          </button>
        </div>
      )}
      {/* A tool asking to be connected: a question about the person, not about a board, so it is
          above whatever is being looked at. Loaded only when the address says so. */}
      {APPROVAL_CODE && (
        <Suspense fallback={null}>
          <ApprovalPrompt code={APPROVAL_CODE} />
        </Suspense>
      )}
      {cardMenu && may('item.write') && !cardMenuBlocked && (
        <Suspense fallback={null}>
          <CardMenu
            itemIds={multiSelect.includes(cardMenu.itemId) ? multiSelect : [cardMenu.itemId]}
            x={cardMenu.x}
            y={cardMenu.y}
            boardId={cardMenu.boardId}
            onClose={closeCardMenu}
          />
        </Suspense>
      )}
      {commitPick && !boards.find((board) => board.id === boardId)?.archived && (
        <Suspense fallback={null}>
          <CommitPicker />
        </Suspense>
      )}
      {/* The keyboard's reference: mounted here with the other floating surfaces, and opened by
          `?` or by the palette's own verb. It draws nothing until asked. */}
      {shortcutsOpen && (
        <Suspense fallback={null}>
          <ShortcutsSheet onClose={() => setShortcutsOpen(false)} />
        </Suspense>
      )}
      {manualOpen && (
        <Suspense fallback={null}>
          <Manual initialPage={manualPageId} onClose={() => setManualOpen(false)} />
        </Suspense>
      )}
    </>
  )
}
