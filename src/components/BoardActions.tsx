import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Lightbulb, Pencil, Plus, Settings, StickyNote, X, type LucideIcon } from 'lucide-react'
import { canAddInitiative, canDesignBoard, isAggregating } from '@/domain/board'
import { useMay } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'

/**
 * A create action's icon: the thing being made with a small plus badge showing it is being added.
 * The badge cuts out of the glyph with the button's own ground, so it stays legible on both the
 * filled Card button and the outlined Initiative button without widening the icon by much.
 */
function CreateActionIcon({
  glyph: Glyph,
  kind,
  tone,
}: {
  glyph: LucideIcon
  kind: 'card' | 'initiative'
  tone: 'primary' | 'secondary'
}) {
  return (
    <span
      aria-hidden
      data-create-icon={kind}
      className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center"
    >
      <Glyph size={12} strokeWidth={2} />
      <span
        data-create-plus
        className={cn(
          'absolute right-0 top-0 grid h-2.5 w-2.5 place-items-center rounded-full',
          tone === 'primary' ? 'bg-solid-indigo-600 group-hover:bg-solid-indigo-500' : 'bg-surface group-hover:bg-indigo-50',
        )}
      >
        <Plus size={7} strokeWidth={3.25} />
      </span>
    </span>
  )
}

/**
 * Creating work on this board: a card in the chosen cards workflow, and an initiative where the
 * board owns its initiatives. These live in the board's secondary bar, beside the rest of what
 * commands the surface — not the top bar, where the views and the global tools already share one
 * row. The buttons keep their words here; the result is the one place a board adds work.
 */
export function BoardCreateActions({
  cardFlows,
  onAddCard,
  onAddInitiative,
  editMode,
}: {
  /** The cards workflows a new card can be made in, in board order. */
  cardFlows: Array<{ id: string; name: string }>
  onAddCard: (flowId?: string) => void
  onAddInitiative: () => void
  editMode: boolean
}) {
  const may = useMay()
  const mayWrite = may('item.write')
  const boardId = useStore((s) => s.boardId)
  const board = useStore((s) => s.boards.find((b) => b.id === s.boardId))
  // The flow the main button adds to. Choosing a flow from the arrow both remembers it for the
  // next press and makes the card now, so a second flow is one gesture, not a setting to hunt for.
  const [targetFlowId, setTargetFlowId] = useState<string | null>(null)
  const [flowMenuOpen, setFlowMenuOpen] = useState(false)
  const flowMenuRef = useRef<HTMLDivElement>(null)
  const targetFlow = cardFlows.find((flow) => flow.id === targetFlowId) ?? cardFlows[0]

  useEffect(() => {
    // A flow belongs to one board; moving boards starts the choice again.
    setTargetFlowId(null)
    setFlowMenuOpen(false)
  }, [boardId])

  useEffect(() => {
    if (!flowMenuOpen) return
    const onDown = (event: MouseEvent) => {
      if (flowMenuRef.current && !flowMenuRef.current.contains(event.target as Node)) setFlowMenuOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [flowMenuOpen])

  if (!mayWrite) return null
  const makesCards = !isAggregating(board)
  const addsInitiatives = canAddInitiative(board)
  if (!makesCards && !addsInitiatives) return null

  const addCardTo = (flowId: string) => {
    setTargetFlowId(flowId)
    setFlowMenuOpen(false)
    onAddCard(flowId)
  }

  return (
    <>
      {makesCards && (
        <div
          ref={flowMenuRef}
          className="relative flex items-stretch"
          onKeyDown={(event) => {
            if (event.key === 'Escape') setFlowMenuOpen(false)
          }}
        >
          <button
            type="button"
            onClick={() => onAddCard(targetFlow?.id)}
            disabled={editMode}
            title={targetFlow ? `Add a card to ${targetFlow.name}` : 'Add a card'}
            className={cn(
              'group tap flex h-6 shrink-0 items-center justify-center gap-1 bg-solid-indigo-600 px-2.5 text-meta font-medium text-white hover:bg-solid-indigo-500 disabled:pointer-events-none disabled:opacity-40',
              cardFlows.length > 1 ? 'rounded-l-md' : 'rounded-md',
            )}
          >
            <CreateActionIcon glyph={StickyNote} kind="card" tone="primary" /> Card
          </button>
          {cardFlows.length > 1 && (
            <button
              type="button"
              onClick={() => setFlowMenuOpen((open) => !open)}
              disabled={editMode}
              aria-haspopup="menu"
              aria-expanded={flowMenuOpen}
              aria-label="Choose a workflow for the new card"
              title="Choose a workflow for the new card"
              className="tap flex h-6 shrink-0 items-center justify-center rounded-r-md border-l border-indigo-400/60 bg-solid-indigo-600 px-1.5 text-white transition hover:bg-solid-indigo-500 disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronDown size={13} aria-hidden className={cn('transition', flowMenuOpen && 'rotate-180')} />
            </button>
          )}
          {flowMenuOpen && (
            <div
              role="menu"
              aria-label="Add a card to"
              className="absolute left-0 top-full z-50 mt-1 w-56 rounded-md border border-slate-200 bg-surface py-1 text-slate-800 shadow-xl"
            >
              <p className="px-2.5 py-1 text-micro font-semibold uppercase tracking-wide text-slate-500">
                Add a card to
              </p>
              {cardFlows.map((flow) => (
                <button
                  key={flow.id}
                  type="button"
                  role="menuitem"
                  onClick={() => addCardTo(flow.id)}
                  className="tap flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta transition hover:bg-slate-100"
                >
                  <span className="min-w-0 flex-1 truncate">{flow.name}</span>
                  {flow.id === targetFlow?.id && <Check size={12} aria-hidden className="shrink-0 text-indigo-600" />}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {addsInitiatives && (
        <button
          type="button"
          onClick={onAddInitiative}
          disabled={editMode}
          title="Initiative — a new initiative on this board"
          className="group tap flex h-6 shrink-0 items-center justify-center gap-1 rounded-md border border-indigo-300 bg-surface px-2.5 text-meta font-medium text-indigo-700 hover:bg-indigo-50 disabled:pointer-events-none disabled:opacity-40"
        >
          {/* Both create actions pair the plus with what is made: a card note for Card and a
              lightbulb for Initiative, so each says what is being added as well as that it is new. */}
          <CreateActionIcon glyph={Lightbulb} kind="initiative" tone="secondary" /> Initiative
        </button>
      )}
    </>
  )
}

/**
 * Changing the board itself: **Edit layout**, **Board settings**, and while a design is being
 * edited the **Save** / **Cancel** pair that replaces them. Kept in the board's secondary bar
 * with the create actions, so the top bar belongs to navigation and the app's global tools.
 */
export function BoardDesignActions({
  editMode,
  editChanged,
  onEditBoard,
  onSaveEdit,
  onCancelEdit,
  onOpenBoardSettings,
  showLabels = true,
}: {
  editMode: boolean
  /** Whether the open design differs from the board it was drafted from. */
  editChanged: boolean
  onEditBoard: () => void
  onSaveEdit: () => void
  onCancelEdit: () => void
  onOpenBoardSettings: () => void
  /** Keep the visible words; the tight bar shows the icons alone with their accessible names. */
  showLabels?: boolean
}) {
  const may = useMay()
  const mayDesign = may('board.design')
  const maySettings = may('board.settings')
  const board = useStore((s) => s.boards.find((b) => b.id === s.boardId))
  const inEditMode = editMode && mayDesign
  const mayDesignThisBoard = mayDesign && canDesignBoard(board)
  if (!inEditMode && !mayDesignThisBoard && !maySettings) return null

  const quiet =
    'tap flex h-6 shrink-0 items-center justify-center gap-1 rounded-md border border-slate-200 bg-surface px-2 text-meta font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900'

  return (
    <>
      <span aria-hidden className="h-4 w-px bg-slate-200" />
      {inEditMode ? (
        <>
          <button
            type="button"
            onClick={onSaveEdit}
            disabled={!editChanged}
            title={editChanged ? 'Save the layout' : 'No changes to save'}
            aria-label="Save"
            className="tap flex h-6 shrink-0 items-center justify-center gap-1 rounded-md bg-solid-emerald-600 px-2.5 text-meta font-semibold text-white transition hover:bg-solid-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-solid-emerald-600"
          >
            <Check size={13} aria-hidden /> {showLabels && <span>Save</span>}
          </button>
          <button
            type="button"
            onClick={onCancelEdit}
            title="Discard the changes"
            aria-label="Cancel"
            className="tap flex h-6 shrink-0 items-center justify-center gap-1 rounded-md bg-solid-rose-600 px-2.5 text-meta font-semibold text-white transition hover:bg-solid-rose-500"
          >
            <X size={13} aria-hidden /> {showLabels && <span>Cancel</span>}
          </button>
        </>
      ) : (
        <>
          {mayDesignThisBoard && (
            <button
              type="button"
              onClick={onEditBoard}
              title="Edit layout — split, add and rename lanes"
              aria-label="Edit layout"
              className={quiet}
            >
              <Pencil size={13} aria-hidden /> {showLabels && <span>Edit layout</span>}
            </button>
          )}
          {maySettings && (
            <button
              type="button"
              onClick={onOpenBoardSettings}
              title="Board settings — title, card types, initiative kinds, tags, WIP"
              aria-label="Board settings"
              className={quiet}
            >
              <Settings size={13} aria-hidden /> {showLabels && <span>Board settings</span>}
            </button>
          )}
        </>
      )}
    </>
  )
}
