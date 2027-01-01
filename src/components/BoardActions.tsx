import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, Check, ChevronDown, MoreHorizontal, Pencil, Plus, Settings, X } from 'lucide-react'
import { canAddInitiative, canDesignBoard, isAggregating } from '@/domain/board'
import { useMay } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'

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

  if (!mayWrite || board?.archived) return null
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
          data-board-add="card"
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
              'tap flex h-6 shrink-0 items-center justify-center gap-1 bg-solid-indigo-600 px-2.5 text-meta font-medium text-white hover:bg-solid-indigo-500 disabled:pointer-events-none disabled:opacity-40',
              cardFlows.length > 1 ? 'rounded-l-md' : 'rounded-md',
            )}
          >
            <Plus size={14} strokeWidth={2.5} aria-hidden data-create-plus /> Card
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
              className="motion-menu absolute left-0 top-full z-50 mt-1 w-56 rounded-md border border-slate-200 bg-surface py-1 text-slate-800 shadow-xl"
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
          data-board-add="initiative"
          onClick={onAddInitiative}
          disabled={editMode}
          title="Initiative — a new initiative on this board"
          className="tap flex h-6 shrink-0 items-center justify-center gap-1 rounded-md border border-indigo-300 bg-surface px-2.5 text-meta font-medium text-indigo-700 hover:bg-indigo-50 disabled:pointer-events-none disabled:opacity-40"
        >
          {/* The plus is the add cue for both create actions; the word names what is added. */}
          <Plus size={14} strokeWidth={2.5} aria-hidden data-create-plus /> Initiative
        </button>
      )}
    </>
  )
}

/**
 * The shared Save / Cancel pair shown while a board design or portfolio objectives are being
 * edited. Both modes use the same emerald Save and rose Cancel actions in the secondary bar.
 */
export function SaveCancelActions({
  changed,
  saveTitle,
  cancelTitle,
  onSave,
  onCancel,
  showLabels = true,
}: {
  changed: boolean
  saveTitle: string
  cancelTitle: string
  onSave: () => void
  onCancel: () => void
  showLabels?: boolean
}) {
  return (
    <>
      <button
        type="button"
        onClick={onSave}
        disabled={!changed}
        title={changed ? saveTitle : 'No changes to save'}
        aria-label="Save"
        className="tap flex h-6 shrink-0 items-center justify-center gap-1 rounded-md bg-solid-emerald-600 px-2.5 text-meta font-semibold text-white transition hover:bg-solid-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-solid-emerald-600"
      >
        <Check size={13} aria-hidden /> {showLabels && <span>Save</span>}
      </button>
      <button
        type="button"
        onClick={onCancel}
        title={cancelTitle}
        aria-label="Cancel"
        className="tap flex h-6 shrink-0 items-center justify-center gap-1 rounded-md bg-solid-rose-600 px-2.5 text-meta font-semibold text-white transition hover:bg-solid-rose-500"
      >
        <X size={13} aria-hidden /> {showLabels && <span>Cancel</span>}
      </button>
    </>
  )
}

/**
 * The portfolio's Periods window control: periods are managed in their own dialog from the
 * secondary bar rather than by crowding the board with inline create, edit and delete controls.
 */
export function PeriodsAction({
  onOpen,
  showLabels = true,
}: {
  onOpen: () => void
  showLabels?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      title="Periods — add, edit and delete periods"
      aria-label="Periods"
      className="tap group flex h-6 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-surface px-2 text-meta font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
    >
      <CalendarDays size={13} aria-hidden className="mr-1" /> {showLabels && <span>Periods</span>}
    </button>
  )
}

/**
 * The portfolio objectives editor's controls: **Edit objectives** while reading, replaced in the
 * secondary bar by the same Save / Cancel pair Edit layout uses while the draft is open.
 */
export function ObjectiveEditActions({
  editing,
  changed,
  onEdit,
  onSave,
  onCancel,
  showLabels = true,
}: {
  editing: boolean
  changed: boolean
  onEdit: () => void
  onSave: () => void
  onCancel: () => void
  showLabels?: boolean
}) {
  if (editing) {
    return (
      <SaveCancelActions
        changed={changed}
        saveTitle="Save the objectives"
        cancelTitle="Discard the objective changes"
        onSave={onSave}
        onCancel={onCancel}
        showLabels={showLabels}
      />
    )
  }
  return (
    <button
      type="button"
      onClick={onEdit}
      title="Edit the objectives, key results and their order"
      aria-label="Edit objectives"
      className="tap group flex h-6 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-surface px-2 text-meta font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
    >
      <Pencil size={13} aria-hidden className="mr-1" /> {showLabels && <span>Edit objectives</span>}
    </button>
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
  const archived = Boolean(board?.archived)
  const inEditMode = editMode && mayDesign && !archived
  const mayDesignThisBoard = mayDesign && canDesignBoard(board)
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState<{ left: number; top?: number; bottom?: number; width: number } | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const onScroll = (event: Event) => {
      if (menuRef.current?.contains(event.target as Node)) return
      setOpen(false)
    }
    const onResize = () => setOpen(false)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onResize)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const close = (refocus = false) => {
    setOpen(false)
    if (refocus) buttonRef.current?.focus()
  }

  const openMenu = () => {
    const trigger = buttonRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const width = Math.min(224, window.innerWidth - 16)
    const left = Math.min(Math.max(8, rect.right - width), window.innerWidth - width - 8)
    const room = 144
    const below = window.innerHeight - rect.bottom
    const above = rect.top
    setAt(
      below < room && above > below
        ? { left, width, bottom: window.innerHeight - rect.top + 4 }
        : { left, width, top: rect.bottom + 4 },
    )
    setOpen(true)
  }

  const quiet =
    'tap flex h-6 shrink-0 items-center justify-center gap-1 rounded-md border border-slate-200 bg-surface px-2 text-meta font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900'
  const actions = archived ? [] : [
    ...(mayDesignThisBoard
      ? [
          {
            key: 'edit-layout',
            label: 'Edit layout',
            title: 'Edit layout — split, add and rename lanes',
            icon: Pencil,
            run: onEditBoard,
          },
        ]
      : []),
    ...(maySettings
      ? [
          {
            key: 'board-settings',
            label: 'Board settings',
            title: 'Board settings — title, card types, initiative categories, tags, WIP',
            icon: Settings,
            run: onOpenBoardSettings,
          },
        ]
      : []),
  ]

  if (archived || (!inEditMode && actions.length === 0)) return null

  return (
    <>
      <span aria-hidden className="h-4 w-px bg-slate-200" />
      {inEditMode ? (
        <SaveCancelActions
          changed={editChanged}
          saveTitle="Save the layout"
          cancelTitle="Discard the changes"
          onSave={onSaveEdit}
          onCancel={onCancelEdit}
          showLabels={showLabels}
        />
      ) : (
        <>
          <button
            ref={buttonRef}
            type="button"
            data-board-menu-trigger
            aria-label="Board"
            aria-haspopup="menu"
            aria-expanded={open}
            title="Board — edit layout and board settings"
            onClick={() => (open ? close(true) : openMenu())}
            disabled={editMode}
            className={cn(quiet, open && 'border-slate-300 bg-slate-50 text-slate-900')}
          >
            <MoreHorizontal size={13} aria-hidden />
            {showLabels && <span>Board</span>}
            <ChevronDown size={11} aria-hidden className={cn('text-slate-400 transition', open && 'rotate-180')} />
          </button>
          {open &&
            at &&
            createPortal(
              <div
                ref={menuRef}
                data-board-menu
                role="menu"
                aria-label="Board"
                className="motion-menu fixed z-[60] overflow-hidden rounded-lg border border-slate-200 bg-surface p-1 shadow-xl"
                style={{
                  left: at.left,
                  width: at.width,
                  ...(at.top !== undefined ? { top: at.top } : { bottom: at.bottom }),
                }}
              >
                {actions.map((action) => {
                  const ActionIcon = action.icon
                  return (
                    <button
                      key={action.key}
                      type="button"
                      role="menuitem"
                      title={action.title}
                      onClick={() => {
                        close()
                        buttonRef.current?.focus()
                        action.run()
                      }}
                      className="tap flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-meta font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
                    >
                      <ActionIcon size={13} aria-hidden className="shrink-0 text-slate-500" />
                      {action.label}
                    </button>
                  )
                })}
              </div>,
              document.body,
            )}
        </>
      )}
    </>
  )
}
