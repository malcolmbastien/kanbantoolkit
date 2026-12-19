import { ArrowLeftRight } from 'lucide-react'
import { SheetItem } from './Sheet'
import { announce } from '@/lib/announce'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'

/**
 * The Connections lens: every hierarchy and dependency edge on one board, drawn over the work.
 *
 * It is a two-state reading, not a detail level: the board underneath keeps its counts, cards and
 * interactions, and turning the lens off leaves it exactly as it was. The choice is per person and
 * per board, remembered by this browser; the legend names the two line kinds while it is on.
 */
/**
 * The legend that names the two strings while the lens is on.
 *
 * It is a sibling rather than part of the button: the board's right-hand controls are anchored to
 * the bar's right edge, so anything rendered *inside* that group after the legend's slot would
 * shift when it appeared. Placed at the group's far left, it grows into the existing empty space
 * and leaves Detail, Connections and everything to their right exactly where they were.
 */
export function ConnectionsLegend({ boardId }: { boardId: string }) {
  const on = useStore((s) => s.connectionsOn[boardId] === true)
  const scope = useStore((s) => s.connectionScopeId)
  if (!on && !scope) return null
  return (
    <span data-connection-legend className="hidden items-center gap-2 text-micro text-slate-600 xl:inline-flex">
      <span className="inline-flex items-center gap-1">
        <span aria-hidden className="flex items-center">
          <span className="h-1.5 w-1.5 rounded-full border border-blue-600 bg-surface" />
          <span className="w-2.5 border-t-2 border-blue-600" />
        </span>
        Hierarchy
      </span>
      <span className="inline-flex items-center gap-1">
        <span aria-hidden className="flex items-center">
          <span className="h-1.5 w-1.5 rounded-full border border-rose-600 bg-surface" />
          <span className="w-2.5 border-t-2 border-rose-600" />
        </span>
        Dependency
      </span>
    </span>
  )
}

/** The lens's state and its switch: one rule for the toolbar's button and the sheet's row. */
function useConnections(boardId: string): { active: boolean; toggle: () => void } {
  const on = useStore((s) => s.connectionsOn[boardId] === true)
  const setBoardConnections = useStore((s) => s.setBoardConnections)
  const setConnectionScope = useStore((s) => s.setConnectionScope)
  // Only the board lens presses this button. A single card's connections (the drawer's
  // scope) draw their strings through the same layer, but they are one card's edges, not
  // this board-wide reading — pressing here would claim the lens is on when it is not.
  const active = on

  const toggle = () => {
    setConnectionScope(null)
    setBoardConnections(boardId, !active)
    announce(active ? 'Connections hidden.' : 'Connections shown.')
  }
  return { active, toggle }
}

/**
 * The lens as a row of a handheld screen's Board actions sheet. The row says the state it is in —
 * a sheet's row has no pressed look to carry it — and `then` runs the switch once the sheet is gone,
 * so the board is in view when the strings appear.
 */
export function ConnectionsSheetItem({ boardId, then, disabled = false }: { boardId: string; then: (action: () => void) => void; disabled?: boolean }) {
  const { active, toggle } = useConnections(boardId)
  return (
    <SheetItem
      icon={<ArrowLeftRight size={20} aria-hidden className={active ? 'text-rose-600' : 'text-slate-600'} />}
      label="Connections"
      hint={active ? 'On · the hierarchy and dependency strings are drawn' : 'Off · no strings are drawn'}
      disabled={disabled}
      onSelect={() => then(toggle)}
    />
  )
}

export function ConnectionsToggle({
  boardId,
  disabled = false,
  showLabel = true,
}: {
  boardId: string
  disabled?: boolean
  showLabel?: boolean
}) {
  const { active, toggle } = useConnections(boardId)

  return (
    <button
      type="button"
      data-connections-toggle
      aria-label="Connections"
      aria-pressed={active}
      disabled={disabled}
      onClick={toggle}
      title={active ? 'Hide the hierarchy and dependency strings' : 'Show every hierarchy and dependency edge on this board'}
      className={cn(
        'tap flex shrink-0 items-center justify-center gap-1 rounded-md border px-2 py-0.5 text-meta font-medium transition disabled:pointer-events-none disabled:opacity-40',
        active
          ? 'border-rose-300 bg-rose-50 text-rose-700'
          : 'border-slate-200 bg-surface text-slate-600 hover:border-slate-300 hover:text-slate-900',
      )}
    >
      <ArrowLeftRight size={11} aria-hidden /> {showLabel && <span>Connections</span>}
    </button>
  )
}
