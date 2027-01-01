import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ExternalLink, Link2, MoreHorizontal, X } from 'lucide-react'
import { ArchivedBoardChip } from './ArchivedBoardChip'
import { BoardCanvas } from './BoardCanvas'
import { BandBadge } from './BandBadge'
import { BoardSummary } from './BoardSummary'
import { WorkflowHeader } from './WorkflowHeader'
import { FlowAppearancePicker } from './FlowAppearance'
import { flowIconKey } from '@/domain/typeIcons'
import { StripScope } from './board/ColumnStrip'
import { DetailButton, DetailDial } from './DetailDial'
import { ConnectionsLegend, ConnectionsSheetItem, ConnectionsToggle } from './ConnectionsToggle'
import { Sheet } from './Sheet'
import { ConnectionsLinks } from './ConnectionsLinks'
import { StrategyMap } from './StrategyMap'
import { BAND_ACCENT } from '@/lib/colors'
import { linkableWorkflows } from '@/domain/board'
import { FLOW_DEFAULT_COLORS, flowColor, flowLabel as linkedFlowLabel, initiativesFlow } from '@/domain/flows'
import { cn } from '@/lib/utils'
import { objectiveDraftChanged, useStore } from '@/store'
import { useMay } from '@/lib/permissions'
import { usePanScroll } from '@/lib/usePanScroll'
import { useRevealSelection } from '@/lib/useRevealSelection'
import { useHandheld, usePhone } from '@/lib/viewport'
import { useBoardBarMode } from '@/lib/useBoardBarMode'
import { BoardCreateActions, BoardDesignActions, ObjectiveEditActions, PeriodsAction } from './BoardActions'

// A board is linked only in Edit layout, so the picker is not part of the first download.
const LinkBoardDialog = lazy(() =>
  import('./LinkBoardDialog').then((module) => ({ default: module.LinkBoardDialog })),
)
// Period management lives in its own window, loaded only when a writer opens it.
const PeriodsDialog = lazy(() =>
  import('./PeriodsDialog').then((module) => ({ default: module.PeriodsDialog })),
)

/**
 * An aggregating board (coordination or strategic), Kanbanize-style:
 *  - an "Initiatives workflow" of its own initiatives (wide summary cards with a
 *    progress bar and linked-initiative symbols)
 *  - "Linked workflows": the summary or cards flow of each workflow it aggregates — a team's
 *    initiatives or cards flow, or another coordination board's initiatives flow.
 */
export function ManagementBoard({
  boardId,
  requestMove,
  cardFlows,
  onAddCard,
  onAddInitiative,
  editChanged,
  onEditBoard,
  onSaveEdit,
  onCancelEdit,
  onOpenBoardSettings,
}: {
  boardId: string
  requestMove: (itemId: string, boardId: string, laneId: string, index?: number) => boolean
  cardFlows: Array<{ id: string; name: string }>
  onAddCard: (flowId?: string) => void
  onAddInitiative: () => void
  editChanged: boolean
  onEditBoard: () => void
  onSaveEdit: () => void
  onCancelEdit: () => void
  onOpenBoardSettings: () => void
}) {
  const boards = useStore((s) => s.boards)
  const flows = useStore((s) => s.flows)
  const addLinkedWorkflow = useStore((s) => s.addLinkedWorkflow)
  const removeLinkedWorkflow = useStore((s) => s.removeLinkedWorkflow)
  const selectBoard = useStore((s) => s.selectBoard)
  const editMode = useStore((s) => s.editMode)
  const may = useMay()
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [linkOpen, setLinkOpen] = useState(false)
  const editingObjectives = useStore((s) => s.objectiveDraft !== null)
  const beginObjectiveEdit = useStore((s) => s.beginObjectiveEdit)
  const saveObjectiveEdit = useStore((s) => s.saveObjectiveEdit)
  const cancelObjectiveEdit = useStore((s) => s.cancelObjectiveEdit)
  const objectiveEditChanged = useStore((s) =>
    objectiveDraftChanged(s.objectiveDraft, {
      periods: s.periods,
      objectives: s.objectives,
      keyResults: s.keyResults,
    }),
  )
  const [objectivePeriodId, setObjectivePeriodId] = useState<string | undefined>(undefined)
  // A handheld screen keeps the bar to one row, as a team board's does.
  const handheld = useHandheld()
  const phone = usePhone()
  const rootRef = useRef<HTMLDivElement>(null)
  const barMode = useBoardBarMode(rootRef, boardId)
  const [actionsOpen, setActionsOpen] = useState(false)
  const [periodsOpen, setPeriodsOpen] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    setPeriodsOpen(false)
    setObjectivePeriodId(undefined)
  }, [boardId])

  const board = boards.find((b) => b.id === boardId)
  if (!board) return null
  const editable = may('item.write') && !board.archived

  const linked = (board.linkedWorkflows ?? [])
    .map((link) => {
      const source = boards.find((b) => b.id === link.boardId)
      const flow = flows.find((f) => f.id === link.flowId && f.boardId === link.boardId)
      if (!source || source.archived || !flow) return null
      return { board: source, flow }
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
  // Any workflow that keeps the aggregation graph acyclic and isn't already linked.
  const candidates = linkableWorkflows(boards, flows, board.id)
  const portfolio = board.band === 'portfolio'
  // The initiatives surface wears the board's band colour (Team = green, Program = blue, Portfolio = violet).
  const accent = BAND_ACCENT[board.band]
  // Drag empty workflow space to move the board. See usePanScroll.
  const pan = usePanScroll<HTMLDivElement>()
  // A card opened from a band is brought into view in this board's own scroller.
  useRevealSelection(pan.ref)
  /**
   * A section wears the same workflow header a team board uses — its mark in the band's colour, a
   * name, a subtitle and the same sticky shelf — so a program or portfolio reads like a team
   * board. Only the colour changes with the board type; the shape is the product's.
   */
  const section = (
    key: string,
    name: string,
    body: React.ReactNode,
    right?: React.ReactNode,
    collapsible = true,
    tone: 'band' | 'slate' = 'slate',
    description?: React.ReactNode,
    appearance?: { color?: string; icon?: string; mark?: React.ReactNode },
    options?: {
      surface?: string
      className?: string
      compact?: boolean
      emphasis?: boolean
      sticky?: boolean
      primary?: boolean
    },
  ) => {
    const isCollapsed = collapsed[key]
    const color = appearance?.color ?? (tone === 'band' ? FLOW_DEFAULT_COLORS[board.band] : '#94a3b8')
    return (
      <section
        key={key}
        data-flow-section={key}
        data-program-primary-workflow={options?.primary ? '' : undefined}
        className={cn('space-y-2', options?.className)}
      >
        <StripScope>
        <WorkflowHeader
          name={name}
          collapsed={collapsible ? isCollapsed : undefined}
          onToggle={collapsible ? () => setCollapsed((c) => ({ ...c, [key]: !c[key] })) : undefined}
          color={color}
          icon={appearance?.icon}
          mark={appearance?.mark}
          title={name}
          description={description}
          right={right}
          surface={options?.surface}
          compact={options?.compact}
          emphasis={options?.emphasis}
          // A band section is a workflow and stays in view; a slate grouping ("Linked workflows")
          // is a label over other bands, so it scrolls away with them.
          sticky={options?.sticky ?? tone === 'band'}
        />
        {!isCollapsed && <div>{body}</div>}
        </StripScope>
      </section>
    )
  }

  const handObjectiveActions = portfolio && may('objective.write') && !board.archived ? (
    <>
      <ObjectiveEditActions
        editing={editingObjectives}
        changed={objectiveEditChanged}
        onEdit={beginObjectiveEdit}
        onSave={saveObjectiveEdit}
        onCancel={cancelObjectiveEdit}
        showLabels
      />
      {!editingObjectives && <PeriodsAction onOpen={() => setPeriodsOpen(true)} showLabels />}
    </>
  ) : null
  const objectiveActions = portfolio && may('objective.write') && !board.archived ? (
    <>
      <ObjectiveEditActions
        editing={editingObjectives}
        changed={objectiveEditChanged}
        onEdit={beginObjectiveEdit}
        onSave={saveObjectiveEdit}
        onCancel={cancelObjectiveEdit}
        showLabels={barMode !== 'icons'}
      />
      {!editingObjectives && (
        <PeriodsAction onOpen={() => setPeriodsOpen(true)} showLabels={barMode !== 'icons'} />
      )}
    </>
  ) : null

  return (
    // The same ground a team board uses. `slate-200` was the same colour an unsplit Backlog
    // column is tinted with, so on a program board that column disappeared into the page and the
    // columns stopped reading as objects — the one thing the ground exists to carry.
    <div ref={rootRef} className="flex h-full min-h-0 flex-col bg-board-ground">
      {/* A coordination board has the same secondary bar as a team board: its state on the left,
          and the reading controls on the right. A retired board says so here too — it has no other
          strip to carry the chip. */}
      <div
        data-board-toolbar
        className={cn(
          'relative z-40 flex items-center border-b border-slate-200 bg-surface text-meta text-slate-600',
          handheld
            ? 'min-h-8 gap-1 pl-2 pr-1'
            : 'flex-nowrap gap-2 overflow-hidden px-3 py-1.5',
        )}
      >
        {handheld ? (
          <div className="flex min-w-0 flex-1 items-center overflow-hidden [&>*]:min-w-0 [&>*]:truncate">
            {board.archived && <ArchivedBoardChip />}
          </div>
        ) : (
          board.archived && <ArchivedBoardChip />
        )}
        {!phone && (
          <BoardCreateActions
            cardFlows={cardFlows}
            onAddCard={onAddCard}
            onAddInitiative={onAddInitiative}
            editMode={editMode}
          />
        )}
        <div
          data-board-bar-tools
          className={cn('flex items-center', handheld ? 'shrink-0 gap-1' : 'ml-auto min-w-0 flex-nowrap gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden')}
        >
          {handheld && handObjectiveActions}
          {handheld && !phone && !(portfolio && editingObjectives) && (
            <BoardDesignActions
              editMode={editMode}
              editChanged={editChanged}
              onEditBoard={onEditBoard}
              onSaveEdit={onSaveEdit}
              onCancelEdit={onCancelEdit}
              onOpenBoardSettings={onOpenBoardSettings}
              showLabels
            />
          )}
          {handheld ? (
            <>
              {!portfolio && <DetailButton boardId={board.id} editMode={editMode} />}
              {!portfolio && (
                <>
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
                    <ConnectionsSheetItem
                      boardId={board.id}
                      then={(action) => {
                        setActionsOpen(false)
                        window.setTimeout(action, 0)
                      }}
                    />
                  </Sheet>
                </>
              )}
            </>
          ) : (
            <>
              {!portfolio && barMode === 'full' && <ConnectionsLegend boardId={board.id} />}
              {!portfolio &&
                (barMode === 'full' ? (
                  <DetailDial boardId={board.id} editMode={editMode} />
                ) : (
                  <span className="inline-flex shrink-0">
                    <DetailButton boardId={board.id} editMode={editMode} labelClassName={barMode === 'icons' ? 'hidden' : undefined} />
                  </span>
                ))}
              {!portfolio && <ConnectionsToggle boardId={board.id} showLabel={barMode !== 'icons'} />}
              {objectiveActions}
              {!(portfolio && editingObjectives) && (
                <BoardDesignActions
                  editMode={editMode}
                  editChanged={editChanged}
                  onEditBoard={onEditBoard}
                  onSaveEdit={onSaveEdit}
                  onCancelEdit={onCancelEdit}
                  onOpenBoardSettings={onOpenBoardSettings}
                  showLabels={barMode !== 'icons'}
                />
              )}
            </>
          )}
        </div>
      </div>

      <div
        ref={pan.ref}
        {...pan.handlers}
        className={cn(
          'min-h-0 flex-1 overflow-y-auto p-3 [scrollbar-gutter:stable]',
          pan.panning && 'cursor-grabbing select-none',
        )}
      >
        <div ref={contentRef} className="relative space-y-3">
        {/* A portfolio leads with strategy: objectives and the initiatives that serve
            them on one page. Other coordination boards show the initiatives workflow. */}
        {portfolio ? (
          <StrategyMap
            boardId={board.id}
            editing={editingObjectives}
            selectedPeriodId={objectivePeriodId}
            onSelectPeriod={setObjectivePeriodId}
          />
        ) : (
          section(
            `${board.id}-initiatives`,
            'Initiatives workflow',
            <BoardSummary boardId={board.id} variant="initiatives" interactive={editable} />,
            undefined,
            true,
            'band',
            'the outcomes this board owns',
            (() => {
              const initiatives = initiativesFlow(flows, board.id)
              if (!initiatives) return undefined
              return {
                color: flowColor(initiatives, board.band),
                icon: flowIconKey(initiatives),
                mark:
                  editMode && may('item.write') ? (
                    <FlowAppearancePicker flow={initiatives} band={board.band} />
                  ) : undefined,
              }
            })(),
            {
              surface: 'border-sky-300 bg-sky-100/80 shadow-xs',
              className: 'rounded-xl border border-sky-300/80 bg-sky-50/50 p-2',
              emphasis: true,
              sticky: true,
              primary: true,
            },
          )
        )}

        {/* Linked workflows — a team's initiatives or cards flow, or another coordination
            board's initiatives flow. A portfolio does not show them: its job is the objectives
            and the initiatives that serve them, and a band of another board's flow is a
            different reading of the same work. The links themselves stay in the model (a
            programme beneath it still rolls up), so this is a decision about one surface and not
            about the data. */}
        {!portfolio && (
          <section data-program-linked-workflows="" className="space-y-2 pt-1">
            <div data-linked-workflows-heading="" className="flex flex-wrap items-baseline gap-x-2 px-1">
              <h2 className="text-micro font-semibold uppercase tracking-wide text-slate-500">
                Linked workflows
              </h2>
              <span className="text-micro text-slate-500">
                {linked.length} workflow{linked.length === 1 ? '' : 's'} roll up here
              </span>
            </div>
            <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2">
              {linked.length === 0 && (
                <div className="rounded-lg border border-dashed border-slate-300 bg-surface p-6 text-center text-meta text-slate-600">
                  Nothing linked yet. Link a team workflow — its initiatives flow or a cards flow — or another coordination board’s initiatives flow to read it here.
                </div>
              )}
              {linked.map(({ board: source, flow }) => {
                const collapsedKey = `linked-${flow.id}`
                const isCollapsed = collapsed[`${collapsedKey}`]
                const flowLabel = linkedFlowLabel(flow)
                return (
                  <div
                    key={`${source.id}:${flow.id}`}
                    data-linked-board={source.id}
                    data-linked-workflow={flow.id}
                    className="space-y-2"
                  >
                    {/* Each band is a flow of its own, with its own strip. */}
                    <StripScope>
                    <WorkflowHeader
                      name={source.name}
                      collapsed={isCollapsed ?? false}
                      onToggle={() => setCollapsed((c) => ({ ...c, [`${collapsedKey}`]: !c[`${collapsedKey}`] }))}
                      color={flowColor(flow, source.band)}
                      icon={flowIconKey(flow)}
                      mark={
                        editMode && editable ? <FlowAppearancePicker flow={flow} band={source.band} /> : undefined
                      }
                      title={
                        <>
                          <BandBadge band={source.band} />
                          <span className="min-w-0 truncate px-1">{source.name}</span>
                          <span aria-hidden className="shrink-0 px-0.5 font-normal text-slate-400">
                            ·
                          </span>
                          <span
                            data-linked-workflow-label
                            className="min-w-0 truncate font-medium text-slate-600"
                            title={
                              flow.kind === 'cards'
                                ? `Viewing ${source.name}’s ${flowLabel.toLowerCase()} from its own board. Cards move, open and edit here; its lanes are designed in Edit layout.`
                                : `Viewing ${source.name}’s ${flowLabel.toLowerCase()} from its own board. Cards open and edit here; open the board to move them.`
                            }
                          >
                            {flowLabel}
                          </span>
                        </>
                      }
                      right={
                        <>
                          <button
                            onClick={() => selectBoard(source.id)}
                            className="tap flex items-center gap-1 rounded-md border border-slate-200/80 bg-surface/80 px-1.5 py-0.5 text-micro font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                            title={`Open ${source.name} in its own board`}
                          >
                            <ExternalLink size={10} /> Open board
                          </button>
                          {/* Unlinking is a change to the board's design, so it belongs with the other
                              design actions in Edit layout — a reader is never offered a control that
                              would silently take a band away. */}
                          {editMode && (
                            <button
                              onClick={() => removeLinkedWorkflow(board.id, source.id, flow.id)}
                              className="tap grid place-items-center rounded-md p-0.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              title="Unlink this workflow"
                            >
                              <X size={12} />
                            </button>
                          )}
                        </>
                      }
                      surface="border-slate-200/70 bg-white/70"
                      compact
                      sticky={false}
                    />
                    {!isCollapsed &&
                      (flow.kind === 'initiatives' ? (
                        <BoardSummary boardId={source.id} viewedBoardId={board.id} variant="initiatives" />
                      ) : (
                        <BoardCanvas
                          boardId={source.id}
                          flowId={flow.id}
                          viewedBoardId={board.id}
                          interactive={editable}
                          onMove={requestMove}
                        />
                      ))}
                    </StripScope>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* A link is part of the board's design, so it is made in Edit layout — at the foot of the
            board, where a team adds a cards flow, rather than in the section header where it
            competed with reading the bands. */}
        {!portfolio && editMode && !board.archived && (
          <button
            onClick={() => setLinkOpen(true)}
            title="Choose a workflow to roll up here"
            aria-label="Link a workflow"
            className={cn(
              'flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed px-3 py-2 text-meta font-medium text-slate-700 transition hover:bg-surface',
              accent.section,
            )}
          >
            <Link2 size={13} /> Link a workflow
          </button>
        )}
        {/* A portfolio focuses on how initiatives roll up to objectives; its work never draws
            hierarchy or dependency strings. */}
        {!portfolio && <ConnectionsLinks contentRef={contentRef} boardId={board.id} />}
        </div>
      </div>

      {editMode && !board.archived && linkOpen && (
        <Suspense fallback={null}>
          <LinkBoardDialog
            candidates={candidates}
            hostName={board.name}
            onLink={(sourceId, flowId) => {
              addLinkedWorkflow(board.id, sourceId, flowId)
              setLinkOpen(false)
            }}
            onClose={() => setLinkOpen(false)}
          />
        </Suspense>
      )}

      {periodsOpen && (
        <Suspense fallback={null}>
          <PeriodsDialog onClose={() => setPeriodsOpen(false)} />
        </Suspense>
      )}
    </div>
  )
}
