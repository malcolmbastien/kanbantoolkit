import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronRight, Link2, Plus, Search, X } from 'lucide-react'
import { BandBadge, BAND_STYLES } from './BandBadge'
import { FlowMark } from './FlowAppearance'
import { flowIconKey } from '@/domain/typeIcons'
import { flowColor, flowTitle } from '@/domain/flows'
import { cn } from '@/lib/utils'
import { useDialogFocus } from '@/lib/useDialogFocus'
import type { Board, BoardBand, BoardFlow } from '@/domain/types'

/** Team first, then the coordination boards — the work a programme is usually built over. */
const BAND_ORDER: BoardBand[] = ['team', 'program', 'portfolio']

export interface LinkableWorkflow {
  board: Board
  flow: BoardFlow
}

interface Props {
  /** The workflows that may be linked: acyclic, active and not already here. */
  candidates: LinkableWorkflow[]
  /** The board being linked into, so the dialog can say what the link will do. */
  hostName: string
  onLink: (boardId: string, flowId: string) => void
  onClose: () => void
}

/**
 * The way a programme board gains a linked workflow.
 *
 * A link is a design decision, so the control lives in Edit layout with the other design actions,
 * at the foot of the board where a team adds a cards flow. Choosing one is two steps: first the
 * board whose workflow to read, then the workflow itself — so a team with several cards flows is
 * not flattened into one long mixed list. Each step is searchable and names the board's type and
 * the workflow's own mark.
 */
export function LinkBoardDialog({ candidates, hostName, onLink, onClose }: Props) {
  const [query, setQuery] = useState('')
  const [selectedBoardId, setSelectedBoardId] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  // The search field takes the caret first, so a long list is narrowed by typing rather than scanned.
  useDialogFocus(dialogRef, onClose, true, 'input')
  // Entering either step focuses its search field: a previous step's input is gone with it.
  useEffect(() => {
    inputRef.current?.focus()
  }, [selectedBoardId])

  const boardsById = new Map<string, Board>()
  for (const { board } of candidates) if (!boardsById.has(board.id)) boardsById.set(board.id, board)
  const boards = [...boardsById.values()].sort(
    (a, b) => BAND_ORDER.indexOf(a.band) - BAND_ORDER.indexOf(b.band) || a.name.localeCompare(b.name),
  )
  const selectedBoard = selectedBoardId ? boards.find((board) => board.id === selectedBoardId) : undefined
  const workflows = selectedBoard
    ? candidates
        .filter(({ board }) => board.id === selectedBoard.id)
        .sort(
          (a, b) =>
            a.flow.order - b.flow.order || a.flow.name.localeCompare(b.flow.name),
        )
    : []
  const needle = query.trim().toLowerCase()
  const boardRows = boards.filter((board) => !needle || board.name.toLowerCase().includes(needle))
  const workflowRows = workflows.filter(({ flow }) => !needle || flowTitle(flow).toLowerCase().includes(needle))
  const step = selectedBoard ? 'workflows' : 'boards'

  const chooseBoard = (boardId: string) => {
    setSelectedBoardId(boardId)
    setQuery('')
  }
  const backToBoards = () => {
    setSelectedBoardId(null)
    setQuery('')
  }

  return (
    <div
      data-link-board-dialog
      className="fixed inset-0 z-50 grid place-items-center bg-scrim/50 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="link-board-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-surface shadow-xl"
      >
        <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4">
          {selectedBoard ? (
            <button
              type="button"
              onClick={backToBoards}
              aria-label="Back to boards"
              title="Back to boards"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sky-100 text-sky-700 transition hover:bg-sky-200"
            >
              <ArrowLeft size={16} />
            </button>
          ) : (
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sky-100 text-sky-700">
              <Link2 size={16} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h2 id="link-board-title" className="text-title font-semibold text-slate-800">
              Link a workflow
            </h2>
            <p className="mt-0.5 text-meta leading-relaxed text-slate-600">
              {selectedBoard ? (
                <>
                  Choose a workflow from{' '}
                  <span className="font-semibold text-slate-700">{selectedBoard.name}</span> to roll
                  up into <span className="font-semibold text-slate-700">{hostName}</span>.
                </>
              ) : (
                <>
                  Choose a board first, then a workflow to roll up into{' '}
                  <span className="font-semibold text-slate-700">{hostName}</span>.
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 rounded p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={16} />
          </button>
        </div>

        <div className="border-b border-slate-100 px-5 py-2.5">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 focus-within:ring-2 focus-within:ring-indigo-300">
            <Search size={13} className="shrink-0 text-slate-400" />
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={step === 'boards' ? 'Find a board…' : 'Find a workflow…'}
              aria-label={step === 'boards' ? 'Find a board' : 'Find a workflow'}
              className="min-w-0 flex-1 bg-transparent text-meta text-slate-700 placeholder:text-slate-400 outline-none"
            />
          </div>
        </div>

        {step === 'boards' ? (
          <div
            role="menu"
            aria-label="Boards you can link"
            data-link-step="boards"
            className="max-h-80 overflow-y-auto p-1.5"
          >
            {boardRows.length === 0 && (
              <p className="px-3 py-4 text-meta text-slate-600">
                {needle
                  ? `No board matches “${query.trim()}”.`
                  : 'Every workflow is already linked, or linking one would make a loop.'}
              </p>
            )}
            {boardRows.map((board) => {
              const style = BAND_STYLES[board.band] ?? BAND_STYLES.team
              const Icon = style.icon
              const available = workflowsAvailable(candidates, board.id)
              return (
                <button
                  key={board.id}
                  type="button"
                  role="menuitem"
                  data-link-board={board.id}
                  onClick={() => chooseBoard(board.id)}
                  className="group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none"
                >
                  <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg', style.chip)}>
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body font-semibold text-slate-900">
                      {board.name}
                    </span>
                    <span className="mt-0.5 block text-meta text-slate-600">
                      {available} workflow{available === 1 ? '' : 's'} available
                    </span>
                  </span>
                  <BandBadge band={board.band} />
                  <ChevronRight
                    size={14}
                    aria-hidden
                    className="shrink-0 text-slate-300 transition group-hover:text-sky-600"
                  />
                </button>
              )
            })}
          </div>
        ) : (
          <div
            role="menu"
            aria-label={`Workflows on ${selectedBoard?.name ?? ''}`}
            data-link-step="workflows"
            className="max-h-80 overflow-y-auto p-1.5"
          >
            {workflowRows.length === 0 && (
              <p className="px-3 py-4 text-meta text-slate-600">
                {needle
                  ? `No workflow matches “${query.trim()}”.`
                  : 'No workflows are left to link on this board.'}
              </p>
            )}
            {workflowRows.map(({ board, flow }) => {
              const kindLabel = flow.kind === 'initiatives' ? 'Initiatives flow' : 'Cards flow'
              const color = flowColor(flow, board.band)
              return (
                <button
                  key={flow.id}
                  type="button"
                  role="menuitem"
                  data-link-workflow={flow.id}
                  onClick={() => onLink(board.id, flow.id)}
                  className="group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none"
                >
                  {/* A workflow's mark on a neutral tile: its own colour stays legible instead
                      of sitting a same-hue dot or glyph on a board's solid band colour. */}
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-slate-50">
                    <FlowMark color={color} icon={flowIconKey(flow)} size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body font-semibold text-slate-900">
                      {flowTitle(flow)}
                    </span>
                    <span className="mt-0.5 block text-meta text-slate-600">{kindLabel}</span>
                  </span>
                  <Plus
                    size={14}
                    aria-hidden
                    className="shrink-0 text-slate-300 transition group-hover:text-sky-600"
                  />
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function workflowsAvailable(candidates: LinkableWorkflow[], boardId: string): number {
  return candidates.filter(({ board }) => board.id === boardId).length
}
