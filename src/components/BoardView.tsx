import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Activity, ChevronDown, ChevronUp, CopyPlus, MoreHorizontal, Plus, SlidersHorizontal, Trash2, X } from 'lucide-react'
import { ArchivedBoardChip } from './ArchivedBoardChip'
import { BoardCanvas } from './BoardCanvas'
import { ActiveFilterNotice } from './ActiveFilterNotice'
import { DetailButton, DetailDial } from './DetailDial'
import { ConnectionsLegend, ConnectionsSheetItem, ConnectionsToggle } from './ConnectionsToggle'
import { Sheet, SheetItem } from './Sheet'
// The connection strings are an overlay for a lens, not part of the first board: load them the
// first time someone opens the lens or selects a boundary dependency.
const ConnectionsLinks = lazy(() =>
  import('./ConnectionsLinks').then((module) => ({ default: module.ConnectionsLinks })),
)
import { InlineEdit } from './InlineEdit'
import { BoardSummary } from './BoardSummary'
import { BoundaryWorkflow } from './BoundaryWorkflow'
import { StripScope } from './board/ColumnStrip'
// A coordination surface is for a programme or portfolio board; a team board should not download
// it to draw a column of cards. Boundary work stays static: it is a section of the board on first
// paint, and a placeholder that changes height after it loads moves the bottom of the board under
// the reader.
const ManagementBoard = lazy(() =>
  import('./ManagementBoard').then((module) => ({ default: module.ManagementBoard })),
)
import { NotFilteredBadge, WorkflowHeader } from './WorkflowHeader'
import { FlowAppearancePicker } from './FlowAppearance'
import { isAggregating, isInitiativeItem } from '@/domain/board'
import { hasActiveFilters } from '@/domain/filters'
import { canRemoveFlow, canRenameFlow, cardsFlows, FLOW_DEFAULT_COLORS, FLOW_DESCRIPTION_LIMIT, flowColor, flowTitle, initiativesFlow } from '@/domain/flows'
import { stillScrolling, useStillScroll } from '@/lib/useStillScroll'
import { useRevealSelection } from '@/lib/useRevealSelection'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { usePanScroll } from '@/lib/usePanScroll'
import { useMay } from '@/lib/permissions'
import { useAuth } from '@/lib/auth'
import { useHandheld, usePhone } from '@/lib/viewport'
import { useBoardBarMode } from '@/lib/useBoardBarMode'
import { BoardCreateActions, BoardDesignActions } from './BoardActions'
import type { BoardFlow, Item } from '@/domain/types'

interface Props {
  /**
   * Ask for a card to change lane. It answers whether the card is now there — false when a WIP
   * policy refused or held the move — and takes the place a drop offered, which a held move keeps.
   */
  requestMove: (itemId: string, boardId: string, laneId: string, index?: number) => boolean
  /** The cards workflows a new card can be made in, in board order. */
  cardFlows: Array<{ id: string; name: string }>
  onAddCard: (flowId?: string) => void
  onAddInitiative: () => void
  editChanged: boolean
  onEditBoard: () => void
  onSaveEdit: () => void
  onCancelEdit: () => void
  onOpenBoardSettings: () => void
}

export function BoardView({
  requestMove,
  cardFlows,
  onAddCard,
  onAddInitiative,
  editChanged,
  onEditBoard,
  onSaveEdit,
  onCancelEdit,
  onOpenBoardSettings,
}: Props) {
  const items = useStore((s) => s.items)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  const boards = useStore((s) => s.boards)
  const boardId = useStore((s) => s.boardId)
  const editMode = useStore((s) => s.editMode)
  const addCardsFlow = useStore((s) => s.addCardsFlow)
  const renameFlow = useStore((s) => s.renameFlow)
  const moveFlow = useStore((s) => s.moveFlow)
  const copyCardsFlow = useStore((s) => s.copyCardsFlow)
  const removeFlow = useStore((s) => s.removeFlow)
  const askConfirm = useStore((s) => s.askConfirm)
  const showFilters = useStore((s) => s.showFilters)
  const showBoardActivity = useStore((s) => s.showBoardActivity)
  const toggleBoardActivity = useStore((s) => s.toggleBoardActivity)
  const connectionsActive = useStore(
    (s) => s.connectionsOn[boardId] === true || Boolean(s.connectionScopeId) || Boolean(s.boundaryId),
  )
  const filters = useStore((s) => s.filters)
  const toggleFilters = useStore((s) => s.toggleFilters)
  const clearFilters = useStore((s) => s.clearFilters)

  const issueTypes = useStore((s) => s.issueTypes)
  // A handheld screen keeps the toolbar to one row: the detail level as a named button, the filters,
  // and the rest under one Board actions sheet.
  const handheld = useHandheld()
  // On a phone the top bar carries New and the More menu carries the board's design actions, so
  // the one-row secondary bar stays for the reading controls. A short, wide window has the wide
  // top bar and no phone More menu, so the board actions sit here with the rest of the board's.
  const phone = usePhone()
  const rootRef = useRef<HTMLDivElement>(null)
  const barMode = useBoardBarMode(rootRef, boardId)
  const [actionsOpen, setActionsOpen] = useState(false)

  const board = boards.find((b) => b.id === boardId)
  // A Viewer reads a board and comments on it, and is offered nothing that writes to it. The
  // server refuses the writes either way; offering the control would be the lie.
  const may = useMay()
  const editable = may('item.write')
  const signedIn = useAuth((state) => state.user !== null)
  // Drag empty workflow space to move the board. See usePanScroll.
  const pan = usePanScroll<HTMLDivElement>()
  // The board scroller and what is inside it, held still across height changes (a card moving
  // between columns is the usual one). Above the early return below, so the hook order is the same
  // for an aggregating board and a team board.
  const contentRef = useRef<HTMLDivElement>(null)
  useStillScroll(pan.ref, contentRef, undefined, boardId)
  // Selecting a card brings it into view: the drawer takes width and the card may be off-screen.
  useRevealSelection(pan.ref)
  // Which workflow bands are folded away. A band is folded on its own, so a reader can keep the
  // initiatives and the boundary in view while one cards flow takes the room; a board switch starts
  // fresh because the initiatives key carries the board and a flow id belongs to one board. The
  // choice lives in the store rather than here because a card's pip can ask for a band to unfold
  // while navigating to the child (`revealItem`).
  const collapsedWorkflows = useStore((s) => s.collapsedWorkflows)
  const toggleWorkflowInStore = useStore((s) => s.toggleWorkflow)
  const toggleWorkflow = (key: string, from?: HTMLButtonElement) => {
    const expanding = collapsedWorkflows[key] === true
    if (expanding) {
      // An expanding band puts its body back under its header. The scroll keeper is told the view
      // is moving on purpose — otherwise it holds the first card below the band still and pushes
      // the new body above the fold — then the band's header is brought to the top of the board,
      // so the body opens where a reader looks for it.
      stillScrolling()
      from?.closest('section')?.scrollIntoView({ block: 'start', inline: 'nearest' })
    }
    toggleWorkflowInStore(key)
  }

  // Coordination/strategic boards aggregate; operational boards render the flow.
  if (isAggregating(board)) {
    return (
      <Suspense fallback={<div className="min-h-[24rem]" aria-busy="true" />}>
        <ManagementBoard
          boardId={boardId}
          requestMove={requestMove}
          cardFlows={cardFlows}
          onAddCard={onAddCard}
          onAddInitiative={onAddInitiative}
          editChanged={editChanged}
          onEditBoard={onEditBoard}
          onSaveEdit={onSaveEdit}
          onCancelEdit={onCancelEdit}
          onOpenBoardSettings={onOpenBoardSettings}
        />
      </Suspense>
    )
  }

  const initiativesKey = `initiatives:${boardId}`
  const initiativesCollapsed = collapsedWorkflows[initiativesKey] === true

  // The two workflows, as two populations: an initiative is what the board is read for, and a
  // card is how it gets done. Saying each surface's size in its own band is the cheapest way to
  // keep a reader oriented in which one they are looking at — and neither number narrows.
  const onBoard = placements
    .filter((p) => p.boardId === boardId)
    .map((p) => items.find((i) => i.id === p.itemId))
    .filter((i): i is Item => i !== undefined && !i.archived)
  const initiativeCount = onBoard.filter((i) => isInitiativeItem(i, issueTypes)).length

  // The cards flows, in the board's order — each a band of its own, stacked the way the board's
  // flows are. A band's count is the load *its* lanes carry: archived cards are off the board, and
  // an initiative is not a card, so neither inflates it.
  const flowsOnBoard = cardsFlows(flows, boardId)
  const initiativesBand = initiativesFlow(flows, boardId)

  const filtersActive = hasActiveFilters(filters)
  /** Close the sheet, then act: the caret goes back to Board actions before a panel takes it. */
  const then = (action: () => void) => {
    setActionsOpen(false)
    window.setTimeout(action, 0)
  }

  // The board's state, said on the left of either bar while it matters there. Edit layout's
  // amber badge is its own slot in the wide secondary bar, centred between the two control groups.
  const editModeBadge = editMode ? (
    <span
      data-edit-mode-badge
      className="shrink-0 whitespace-nowrap rounded-md bg-amber-100 px-1.5 py-px font-semibold text-amber-800 ring-1 ring-amber-300"
    >
      edit mode
    </span>
  ) : null
  const chips = (
    <>
      {board?.archived && <ArchivedBoardChip />}
      {signedIn && !editable && (
        <span
          className="rounded-md bg-slate-100 px-1.5 py-px font-semibold text-slate-600 ring-1 ring-slate-300"
          title="Your role is Viewer: you can read this board and comment"
        >
          read-only · viewer
        </span>
      )}
    </>
  )

  // The board's secondary bar: board-scoped controls live with the board. On the left,
  // the board's state; Filters sits at the far right, in the corner where its panel opens —
  // a control belongs against the surface it commands.
  return (
    <div ref={rootRef} className="flex h-full min-h-0 flex-col bg-board-ground">
      {handheld ? (
        // One row on a handheld screen: the state takes what is left and ends in an ellipsis, so
        // the three controls are always on screen. A solid ground and no blur: a blurring bar is a
        // containing block for what is fixed inside it, and its sheets must rise from the screen's
        // foot, not from the bar.
        <div
          data-board-toolbar
          className="relative z-40 flex min-h-8 items-center gap-1 border-b border-slate-200/80 bg-surface pl-2 pr-1 text-meta text-slate-600"
        >
          <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden [&>*]:min-w-0 [&>*]:truncate">
            {chips}
            {editModeBadge}
          </div>
          {!phone && (
            <>
              <BoardCreateActions
                cardFlows={cardFlows}
                onAddCard={onAddCard}
                onAddInitiative={onAddInitiative}
                editMode={editMode}
              />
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
            title="Narrow the cards on this board"
            className="tap group flex shrink-0 items-center justify-center disabled:pointer-events-none disabled:opacity-40"
          >
            <span
              className={cn(
                'flex h-6 items-center gap-1 rounded-md border px-2 font-medium transition',
                showFilters ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-surface text-slate-700 group-hover:text-slate-900',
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
            className="tap flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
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
      /* 32px: every control on it is a 24px target, and the bar is no taller than it takes to
          hold them. It still wraps on a narrow window rather than hiding a control. */
      <div data-board-toolbar className="relative z-40 flex min-h-8 flex-nowrap items-center gap-x-2 border-b border-slate-200/80 bg-surface/90 px-3 py-0.5 text-meta text-slate-600 backdrop-blur-sm">
        {chips}
        <BoardCreateActions
          cardFlows={cardFlows}
          onAddCard={onAddCard}
          onAddInitiative={onAddInitiative}
          editMode={editMode}
        />
        <div data-edit-mode-slot className="flex min-w-0 flex-1 justify-center px-1">
          {editModeBadge}
        </div>
        <div data-board-bar-tools className="ml-auto flex min-w-0 flex-nowrap items-center justify-end gap-x-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* The board's own reading: how much of a card it draws. It lives here with the other
              controls that command the surface beneath it, not in the global bar. */}
          {barMode === 'full' && <ConnectionsLegend boardId={boardId} />}
          {barMode === 'full' ? (
            <DetailDial boardId={boardId} editMode={editMode} />
          ) : (
            <span className="inline-flex shrink-0">
              <DetailButton boardId={boardId} editMode={editMode} labelClassName={barMode === 'icons' ? 'hidden' : undefined} />
            </span>
          )}
          <ConnectionsToggle boardId={boardId} disabled={editMode} showLabel={barMode !== 'icons'} />
          <span aria-hidden className="h-4 w-px bg-slate-200" />
          <button
            type="button"
            onClick={toggleBoardActivity}
            data-board-activity-toggle
            aria-label="Activity"
            disabled={editMode}
            aria-pressed={showBoardActivity}
            className={cn(
              'tap flex h-6 shrink-0 items-center justify-center gap-1 rounded-md border px-2 font-medium transition disabled:pointer-events-none disabled:opacity-40',
              showBoardActivity ?'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-surface text-slate-600 hover:text-slate-900',
            )}
            title="Read what has changed on this board"
          >
            <Activity size={12} aria-hidden /> {barMode !== 'icons' && <span>Activity</span>}
          </button>
          <button
            onClick={toggleFilters}
            data-filters-toggle
            aria-label="Filters"
            disabled={editMode}
            className={cn(
              'tap flex h-6 shrink-0 items-center justify-center gap-1 rounded-md border px-2 font-medium transition disabled:pointer-events-none disabled:opacity-40',
              showFilters ?'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-surface text-slate-600 hover:text-slate-900',
            )}
            title="Narrow the cards on this board"
          >
            <SlidersHorizontal size={12} aria-hidden /> {barMode !== 'icons' && <span>Filters</span>}
          </button>
          {filtersActive && !editMode && (
            <button
              onClick={clearFilters}
              data-filter-clear
              aria-label="Clear filters"
              className="tap flex h-6 shrink-0 items-center justify-center gap-1 rounded-md border border-slate-200 bg-surface px-2 text-meta font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
              title="Clear every active filter"
            >
              <X size={11} aria-hidden /> {barMode !== 'icons' && <span>Clear filters</span>}
            </button>
          )}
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
      <div
        ref={pan.ref}
        {...pan.handlers}
        // The board's height is its tallest column, so a card moving between columns changes it
        // while nobody asked the view to move. The browser's own anchoring is turned off here and
        // `useStillScroll` keeps the reader's place instead — one mechanism, the same in every
        // browser, and testable.
        style={{ overflowAnchor: 'none' }}
        data-board-scroll
        className={cn('min-h-0 min-w-0 flex-1 overflow-y-auto px-2 py-1.5', pan.panning ? 'cursor-grabbing select-none' : 'cursor-grab')}
      >
        <div ref={contentRef} className="relative space-y-board-gap">
        {connectionsActive && (
          <Suspense fallback={null}>
            <ConnectionsLinks contentRef={contentRef} boardId={boardId} />
          </Suspense>
        )}
        {/* Initiatives workflow — this team's initiatives, by rollup. The strategic surface:
            a tinted band of its own, so a reader knows which workflow they are looking at
            before reading a single column. */}
        {/* A flow's header sits close over its own columns and further from the flow above: the
            body carries 4px of its own, so the pair reads as one band. */}
        <section className="space-y-0.5">
          <StripScope>
          <WorkflowHeader
            name={initiativesBand ? flowTitle(initiativesBand) : 'Initiatives workflow'}
            collapsed={initiativesCollapsed}
            onToggle={(button) => toggleWorkflow(initiativesKey, button)}
            color={initiativesBand ? flowColor(initiativesBand, board?.band ?? 'team') : FLOW_DEFAULT_COLORS.team}
            icon={initiativesBand?.icon}
            appearanceEditor={
              editMode && editable && initiativesBand ? (
                <FlowAppearancePicker flow={initiativesBand} band={board?.band ?? 'team'} />
              ) : undefined
            }
            title={
              editMode && editable && initiativesBand && canRenameFlow(flows, initiativesBand.id, boards) ? (
                <InlineEdit
                  value={flowTitle(initiativesBand)}
                  onSave={(next) => renameFlow(initiativesBand.id, next)}
                  ariaLabel={`Rename ${flowTitle(initiativesBand)}`}
                  title="Rename this flow"
                  className="rounded-md px-1 text-left transition hover:bg-indigo-100"
                  inputClassName="w-40 rounded-md border border-indigo-300 bg-surface px-1 text-title font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400"
                />
              ) : (
                <span className="px-1">{initiativesBand ? flowTitle(initiativesBand) : 'Initiatives workflow'}</span>
              )
            }
            description={initiativesBand ? <FlowDescription flow={initiativesBand} editable={editMode && editable} /> : undefined}
            right={
              <>
                {filtersActive && <NotFilteredBadge />}
                <span className="hidden shrink-0 text-micro font-semibold text-slate-600 sm:inline">
                  {initiativeCount} {initiativeCount === 1 ? 'initiative' : 'initiatives'}
                </span>
              </>
            }
          />
          {/* `variant` says this surface is the board's *own* initiatives flow — the one that owns
              the board's kinds. Without it a team board's initiatives were read as somebody else's
              band: a kind could be set and stored, and the card never grew the header that says so. */}
          {!initiativesCollapsed && <BoardSummary boardId={boardId} variant="initiatives" interactive={editable} />}
          </StripScope>
        </section>

        {/* Cards flows — the team's own column sets, one band each. Stacked rather than tabbed:
            a card crossing flows is then a drag between two visible trees, and a board with three
            flows reads as three flows rather than as one and two hidden behind a tab. Each band
            names itself, counts its own work, and carries its own design controls in edit mode. */}
        {flowsOnBoard.map((flow, index) => {
          const name = flow.name
          const removable = canRemoveFlow(flows, flow.id, lanes, placements)
          const collapsed = collapsedWorkflows[flow.id] === true
          return (
            <section
              key={flow.id}
              className="space-y-0.5"
              data-flow-band={flow.id}
              data-flow-name={name}
              aria-label={`${name} — cards flow`}
            >
              <StripScope>
              <WorkflowHeader
                name={name}
                collapsed={collapsed}
                onToggle={(button) => toggleWorkflow(flow.id, button)}
                color={flowColor(flow, board?.band ?? 'team')}
                icon={flow.icon}
                appearanceEditor={editMode && editable ? <FlowAppearancePicker flow={flow} band={board?.band ?? 'team'} /> : undefined}
                title={
                  editMode && editable ? (
                    <InlineEdit
                      value={name}
                      onSave={(next) => renameFlow(flow.id, next)}
                      ariaLabel={`Rename ${name}`}
                      title="Rename this flow"
                      // The name as it reads when the board is being worked: the header's own
                      // case and weight, so entering edit mode does not restyle the word.
                      className="rounded-md px-1 text-left transition hover:bg-indigo-100"
                      inputClassName="w-40 rounded-md border border-indigo-300 bg-surface px-1 text-title font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                  ) : (
                    <span className="px-1">{name}</span>
                  )
                }
                description={<FlowDescription flow={flow} editable={editMode && editable} />}
                right={
                  <>
                    {editMode && editable && (
                      <>
                        <button
                          onClick={() => moveFlow(flow.id, -1)}
                          disabled={index <= 0}
                          title="Move this flow up"
                          aria-label={`Move ${name} up`}
                          className="grid h-6 w-6 place-items-center rounded-md text-slate-600 transition hover:bg-indigo-100 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-30"
                        >
                          <ChevronUp size={13} />
                        </button>
                        <button
                          onClick={() => moveFlow(flow.id, 1)}
                          disabled={index >= flowsOnBoard.length - 1}
                          title="Move this flow down"
                          aria-label={`Move ${name} down`}
                          className="grid h-6 w-6 place-items-center rounded-md text-slate-600 transition hover:bg-indigo-100 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-30"
                        >
                          <ChevronDown size={13} />
                        </button>
                        <button
                          onClick={() => copyCardsFlow(flow.id)}
                          title="Copy this flow and its columns"
                          aria-label={`Copy ${name}`}
                          className="grid h-6 w-6 place-items-center rounded-md text-slate-600 transition hover:bg-indigo-100 hover:text-indigo-800"
                        >
                          <CopyPlus size={13} />
                        </button>
                        <button
                          onClick={() =>
                            askConfirm({
                              title: `Remove the “${name}” flow?`,
                              body: 'Its columns go with it.',
                              confirmLabel: 'Remove flow',
                              danger: true,
                              onConfirm: () => removeFlow(flow.id),
                            })
                          }
                          disabled={!removable}
                          // Said separately, because the two refusals are different facts: the last
                          // flow is the board's floor, and an occupied one is a decision to make
                          // elsewhere. Neither is offered as if it might work.
                          title={
                            removable
                              ? 'Remove this flow and its columns'
                              : flowsOnBoard.length <= 1
                                ? 'A board needs at least one cards flow'
                                : 'Move its cards to another flow first'
                          }
                          aria-label={`Remove ${name}`}
                          className="grid h-6 w-6 place-items-center rounded-md text-slate-600 transition hover:bg-rose-50 hover:text-rose-700 disabled:pointer-events-none disabled:opacity-30"
                        >
                          <Trash2 size={12} />
                        </button>
                      </>
                    )}
                  </>
                }
              />
              {!collapsed && (
                <BoardCanvas boardId={boardId} flowId={flow.id} interactive={editable} onMove={requestMove} />
              )}
              </StripScope>
            </section>
          )
        })}

        {flowsOnBoard.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-300 px-3 py-4 text-meta text-slate-600">
            This board has no cards flow. It aggregates other boards' work.
          </p>
        )}

        {/* The one place a second flow comes from. A compact action, not another band: the
            button sits at the end of the stack with its own solid ground and shadow, so it reads
            as something to press rather than the header of an empty workflow. */}
        {editMode && editable && (
          <div className="flex justify-center pt-1">
            <button
              onClick={() => addCardsFlow()}
              title="Another set of columns on this board"
              aria-label="Add a cards flow"
              className="flex w-fit items-center gap-1.5 rounded-full bg-solid-indigo-600 px-4 py-2 text-meta font-semibold text-white shadow-md ring-1 ring-indigo-700/20 transition hover:bg-solid-indigo-500 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2"
            >
              <Plus size={14} strokeWidth={2.5} /> Add a cards flow
            </button>
          </div>
        )}

        {/* Boundary work: the edge of this board, as a workflow of its own — below the cards, in
            the same four stages, and read-only. It renders nothing when nothing crosses the edge. */}
        <BoundaryWorkflow key={boardId} boardId={boardId} />
        </div>
      </div>
      <ActiveFilterNotice />
      </div>
    </div>
  )
}

/**
 * A workflow's optional sub-header: what this workflow is for, in the board's own words.
 *
 * It is part of the board's design, so it is written in Edit layout, in place beside the name. A
 * workflow with no line shows only its name and count; an empty line is a legitimate choice, not a
 * missing one. Enter or a click away saves, Escape reverts, and a clear button removes it.
 */
function FlowDescription({ flow, editable }: { flow: BoardFlow; editable: boolean }) {
  const setFlowDescription = useStore((state) => state.setFlowDescription)
  const saved = flow.description ?? ''
  const [draft, setDraft] = useState(saved)
  const cancelled = useRef(false)

  // A design adopted from another device is the new saved line; a draft that was being typed is
  // not worth keeping over it.
  useEffect(() => setDraft(saved), [saved])

  if (!editable) {
    return saved ? <span className="min-w-0 truncate text-meta text-slate-600">{saved}</span> : null
  }

  return (
    <span className="flex min-w-0 flex-1 items-center gap-1">
      <input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          if (cancelled.current) {
            cancelled.current = false
            return
          }
          setFlowDescription(flow.id, draft)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            event.currentTarget.blur()
          } else if (event.key === 'Escape') {
            event.preventDefault()
            cancelled.current = true
            setDraft(saved)
            event.currentTarget.blur()
          }
        }}
        placeholder="Describe this workflow (optional)"
        aria-label={`${flow.name} description`}
        maxLength={FLOW_DESCRIPTION_LIMIT}
        className="min-w-0 flex-1 rounded-md border border-slate-200 bg-surface/70 px-1 py-0.5 text-meta text-slate-600 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-300 focus:bg-surface"
      />
      {draft.trim() && (
        <button
          type="button"
          // Keep the input's focus: a blur here would commit the line the button is about to clear.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            setDraft('')
            setFlowDescription(flow.id, '')
          }}
          aria-label={`Clear ${flow.name} description`}
          title="Clear this description"
          className="grid h-5 w-5 shrink-0 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X size={11} />
        </button>
      )}
    </span>
  )
}
