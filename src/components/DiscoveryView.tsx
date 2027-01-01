import { lazy, Suspense, useRef, useState } from 'react'
import { Activity, Lightbulb, MoreHorizontal, Plus, SlidersHorizontal, X } from 'lucide-react'
import { BoardCanvas } from './BoardCanvas'
import { BoardDesignActions } from './BoardActions'
import { ArchivedBoardChip } from './ArchivedBoardChip'
import { ActiveFilterNotice } from './ActiveFilterNotice'
import { DetailButton, DetailDial } from './DetailDial'
import { ConnectionsLegend, ConnectionsSheetItem, ConnectionsToggle } from './ConnectionsToggle'
import { Sheet, SheetItem } from './Sheet'
import { discoveryFlow } from '@/domain/flows'
import { leafLanes } from '@/domain/lanes'
import { NONE_TYPE_ID } from '@/domain/board'
import { boardDensityFor } from '@/domain/boardView'
import { hasActiveFilters } from '@/domain/filters'
import { useMay } from '@/lib/permissions'
import { useBoardBarMode } from '@/lib/useBoardBarMode'
import { cn } from '@/lib/utils'
import { useHandheld, usePhone } from '@/lib/viewport'
import { useStore } from '@/store'

// The hierarchy and dependency strings are an overlay, loaded only when the lens is asked for.
const ConnectionsLinks = lazy(() =>
  import('./ConnectionsLinks').then((module) => ({ default: module.ConnectionsLinks })),
)

/**
 * The board's Discovery working view: only its own discovery flow (Ideas, Explore, Ready to
 * commit), with no delivery flow tabs. It reuses the board canvas so cells, splits, WIP, exit
 * criteria and drags behave like every other lane tree, and offers the same board reading
 * controls as Delivery.
 */
export function DiscoveryView({
  onMove,
  editChanged,
  onEditBoard,
  onSaveEdit,
  onCancelEdit,
  onOpenBoardSettings,
}: {
  onMove: (itemId: string, boardId: string, laneId: string, index?: number) => boolean
  editChanged: boolean
  onEditBoard: () => void
  onSaveEdit: () => void
  onCancelEdit: () => void
  onOpenBoardSettings: () => void
}) {
  const boardId = useStore((s) => s.boardId)
  const boards = useStore((s) => s.boards)
  const flows = useStore((s) => s.flows)
  const lanes = useStore((s) => s.lanes)
  const editMode = useStore((s) => s.editMode)
  const addCard = useStore((s) => s.addCard)
  const showFilters = useStore((s) => s.showFilters)
  const showBoardActivity = useStore((s) => s.showBoardActivity)
  const toggleBoardActivity = useStore((s) => s.toggleBoardActivity)
  const toggleFilters = useStore((s) => s.toggleFilters)
  const clearFilters = useStore((s) => s.clearFilters)
  const filters = useStore((s) => s.filters)
  const boardDensity = useStore((s) => s.boardDensity)
  const connectionsActive = useStore(
    (s) => s.connectionsOn[boardId] === true || Boolean(s.connectionScopeId) || Boolean(s.boundaryId),
  )
  const may = useMay()
  const phone = usePhone()
  const handheld = useHandheld()
  const rootRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const barMode = useBoardBarMode(rootRef, boardId)
  const [actionsOpen, setActionsOpen] = useState(false)
  const board = boards.find((candidate) => candidate.id === boardId)
  const editable = may('item.write') && !board?.archived
  const flow = discoveryFlow(flows, boardId)
  const firstLane = flow ? leafLanes(lanes, flow.id)[0] : undefined
  const density = boardDensityFor(boardDensity, boardId)
  const filtersActive = hasActiveFilters(filters)

  if (!board || !flow) {
    return (
      <div className="flex h-full items-center justify-center bg-ground p-6 text-meta text-slate-600">
        This board has no discovery flow.
      </div>
    )
  }

  const newOption = () => {
    if (!firstLane) return
    addCard({ boardId, typeId: NONE_TYPE_ID, laneId: firstLane.id, title: 'New option' })
  }
  const then = (action: () => void) => {
    setActionsOpen(false)
    window.setTimeout(action, 0)
  }

  const toolbarTone =
    'border-b border-discovery-bar-border bg-discovery-bar text-meta text-discovery-bar-ink shadow-[inset_0_-2px_0_var(--color-discovery-bar-stripe)]'
  const modeLabel = (
    <div data-discovery-mode className="flex min-w-0 shrink items-center gap-1.5">
      <span className="inline-flex min-w-0 items-center gap-1 rounded-md bg-discovery-bar-pill px-1.5 py-0.5 text-discovery-bar-pill-ink">
        <Lightbulb size={13} className="shrink-0 text-discovery-bar-ink" aria-hidden />
        <span className="min-w-0 truncate font-bold uppercase tracking-wide">Discovery Mode</span>
      </span>
    </div>
  )
  const optionButton = editable && !phone ? (
    <button
      type="button"
      data-board-add="option"
      onClick={newOption}
      disabled={editMode}
      title="Add an option to Ideas"
      className="tap flex h-6 shrink-0 items-center justify-center gap-1 rounded-md bg-discovery-bar-active px-2.5 text-meta font-medium text-discovery-bar-active-ink transition hover:opacity-90 disabled:pointer-events-none disabled:opacity-40"
    >
      <Plus size={14} strokeWidth={2.5} aria-hidden /> Option
    </button>
  ) : null
  const editModeBadge = editMode ? (
    <span
      data-edit-mode-badge
      className="shrink-0 whitespace-nowrap rounded-md bg-amber-100 px-1.5 py-px font-semibold text-amber-800 ring-1 ring-amber-300"
    >
      edit mode
    </span>
  ) : null
  // Activity and Filters read as the same quiet controls as Detail, Connections and the design
  // actions beside them; the warm Discovery fill belongs to the bar and its Option action.
  const controlTone =
    'border-slate-200 bg-surface text-slate-600 hover:border-slate-300 hover:text-slate-900'
  const controlActive = 'border-indigo-300 bg-indigo-50 text-indigo-700'
  const filtersClasses = cn(
    'tap flex h-6 shrink-0 items-center justify-center gap-1 rounded-md border px-2 font-medium transition disabled:pointer-events-none disabled:opacity-40',
    showFilters ? controlActive : controlTone,
  )
  const activityClasses = cn(
    'tap flex h-6 shrink-0 items-center justify-center gap-1 rounded-md border px-2 font-medium transition disabled:pointer-events-none disabled:opacity-40',
    showBoardActivity ? controlActive : controlTone,
  )

  return (
    <div
      ref={rootRef}
      data-board-density={density}
      className="discovery-canvas flex h-full min-h-0 flex-col"
      data-discovery-view
      data-discovery-canvas
    >
      {handheld ? (
        <div
          data-board-toolbar
          data-discovery-toolbar
          className={cn('relative z-40 flex min-h-8 items-center gap-1 pb-1 pl-2 pr-1 pt-0.5', toolbarTone)}
        >
          <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
            {modeLabel}
            {board.archived && <ArchivedBoardChip />}
            {editModeBadge}
          </div>
          {!phone && (
            <>
              {optionButton}
              <BoardDesignActions
                editMode={editMode}
                editChanged={editChanged}
                onEditBoard={onEditBoard}
                onSaveEdit={onSaveEdit}
                onCancelEdit={onCancelEdit}
                onOpenBoardSettings={onOpenBoardSettings}
              />
            </>
          )}
          <DetailButton boardId={boardId} editMode={editMode} />
          <button
            type="button"
            onClick={toggleFilters}
            data-filters-toggle
            disabled={editMode}
            aria-expanded={showFilters}
            title="Narrow the options on this board"
            className="tap group flex shrink-0 items-center justify-center disabled:pointer-events-none disabled:opacity-40"
          >
            <span
              className={cn(
                'flex h-6 items-center gap-1 rounded-md border px-2 font-medium transition',
                showFilters
                  ? controlActive
                  : 'border-slate-200 bg-surface text-slate-600 group-hover:border-slate-300 group-hover:text-slate-900',
              )}
            >
              <SlidersHorizontal size={14} aria-hidden /> Filters
            </span>
          </button>
          <button
            type="button"
            data-board-actions
            aria-label="Board actions"
            title="Board actions"
            aria-haspopup="dialog"
            aria-expanded={actionsOpen}
            onClick={() => setActionsOpen(true)}
            className="tap flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-discovery-bar-ink transition hover:bg-discovery-bar-pill hover:text-discovery-bar-pill-ink"
          >
            <MoreHorizontal size={18} aria-hidden />
          </button>
          <Sheet open={actionsOpen} onClose={() => setActionsOpen(false)} title="Board actions" menu>
            <ConnectionsSheetItem boardId={boardId} then={then} disabled={editMode} />
            <SheetItem
              icon={<Activity size={20} aria-hidden className="text-slate-600" />}
              label="Activity"
              hint="What has changed on this board"
              disabled={editMode}
              onSelect={() => then(toggleBoardActivity)}
            />
            {filtersActive && !editMode && (
              <SheetItem
                icon={<X size={20} aria-hidden className="text-slate-600" />}
                label="Clear filters"
                onSelect={() => then(clearFilters)}
              />
            )}
          </Sheet>
        </div>
      ) : (
        <div
          data-board-toolbar
          data-discovery-toolbar
          className={cn('relative z-40 flex min-h-8 min-w-0 flex-nowrap items-center gap-x-2 px-3 pb-1 pt-0.5', toolbarTone)}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {modeLabel}
            {board.archived && <ArchivedBoardChip />}
            {optionButton}
            {barMode === 'full' && (
              <span data-discovery-mode-note className="hidden min-w-0 truncate text-meta text-discovery-bar-pill-ink lg:inline">
                — shape and validate ideas before committing to Delivery
              </span>
            )}
          </div>
          <div data-edit-mode-slot className="flex min-w-0 items-center justify-center px-1">
            {editModeBadge}
          </div>
          <div
            data-board-bar-tools
            className="ml-auto flex min-w-0 flex-nowrap items-center justify-end gap-x-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {barMode === 'full' && <ConnectionsLegend boardId={boardId} />}
            {barMode === 'full' ? (
              <DetailDial boardId={boardId} editMode={editMode} />
            ) : (
              <span className="inline-flex shrink-0">
                <DetailButton boardId={boardId} editMode={editMode} labelClassName={barMode === 'icons' ? 'hidden' : undefined} />
              </span>
            )}
            <ConnectionsToggle boardId={boardId} disabled={editMode} showLabel={barMode !== 'icons'} />
            <span aria-hidden className="h-4 w-px bg-discovery-bar-border" />
            <button
              type="button"
              onClick={toggleBoardActivity}
              data-board-activity-toggle
              aria-label="Activity"
              disabled={editMode}
              aria-pressed={showBoardActivity}
              className={activityClasses}
              title="Read what has changed on this board"
            >
              <Activity size={12} aria-hidden /> {barMode !== 'icons' && <span>Activity</span>}
            </button>
            <button
              type="button"
              onClick={toggleFilters}
              data-filters-toggle
              aria-label="Filters"
              disabled={editMode}
              aria-expanded={showFilters}
              className={filtersClasses}
              title="Narrow the options on this board"
            >
              <SlidersHorizontal size={12} aria-hidden /> {barMode !== 'icons' && <span>Filters</span>}
            </button>
            <BoardDesignActions
              editMode={editMode}
              editChanged={editChanged}
              onEditBoard={onEditBoard}
              onSaveEdit={onSaveEdit}
              onCancelEdit={onCancelEdit}
              onOpenBoardSettings={onOpenBoardSettings}
              showLabels={barMode !== 'icons'}
            />
          </div>
        </div>
      )}
      <div className="relative flex min-h-0 flex-1">
        <div className="relative min-h-0 min-w-0 flex-1 overflow-auto" data-flow-scroll={flow.id}>
          <div ref={contentRef} className="relative">
            {connectionsActive && (
              <Suspense fallback={null}>
                <ConnectionsLinks contentRef={contentRef} boardId={boardId} />
              </Suspense>
            )}
            <section className="space-y-0.5" aria-label="Discovery flow" data-flow-band={flow.id} data-flow-name="Discovery">
              <BoardCanvas boardId={boardId} flowId={flow.id} interactive={editable} onMove={onMove} />
            </section>
          </div>
        </div>
        <ActiveFilterNotice />
      </div>
    </div>
  )
}
