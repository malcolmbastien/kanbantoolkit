import { useEffect, useMemo, useState } from 'react'
import {
  AlarmClock,
  Ban,
  CalendarClock,
  CalendarX2,
  CircleAlert,
  Hourglass,
  Inbox,
  ListChecks,
  SquareArrowOutUpRight,
  Target,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import { BAND_STYLES } from './BandBadge'
import { StageProgressBar, stageCountsOf } from './StageProgressBar'
import { PRIORITY_META } from './PriorityBadge'
import { rollupOf, type Graph, type Rollup } from '@/domain/derive'
import { buildBoardModel } from '@/domain/boardModel'
import { indexBoards } from '@/domain/lookups'
import { boardInitiatives, initiativeCategoryById, isAggregating, isPortfolio, linkedBoardIdsOf, portfolioInitiatives } from '@/domain/board'
import { ATTENTION_TILES, boardAttention, linkedBoardAttention, type AttentionKey } from '@/domain/attention'
import { HEALTH_META, initiativeHealth, type HealthFlagInfo } from '@/domain/health'
import { effectiveStage, rootLane, STAGE_LABELS, subtreeIds, topLevelLanes } from '@/domain/lanes'
import { laneAges, medianOf, STALE_AFTER_DAYS } from '@/domain/filters'
import { BAND_ACCENT, FLAG_BADGE, FLAG_BADGE_SHAPE, STAGE_STACK, stageChip } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { usePhone } from '@/lib/viewport'
import { RowList, RowListItem } from './RowList'
import type { BoardFlow, Item, Stage } from '@/domain/types'
import { cardsFlows, discoveryFlow } from '@/domain/flows'
import { dueLabel, dueState, dueWhy } from '@/domain/due'

/** The promise's voice in the Dates column: a passed day is rose, the coming week amber. */
const DUE_TEXT = {
  overdue: 'font-semibold text-rose-700',
  soon: 'text-amber-800',
  later: 'text-slate-700',
} as const

const DUE_DOT = {
  overdue: 'bg-solid-rose-600',
  soon: 'bg-solid-amber-500',
  later: 'bg-slate-300',
} as const

/** Each tile's mark, and the accent it reads in. The hard stops are the loud ones. */
const ATTENTION_ICON: Record<AttentionKey, LucideIcon> = {
  blocked: Ban,
  waiting: Hourglass,
  overdue: CircleAlert,
  dueSoon: CalendarClock,
  lateSubtask: ListChecks,
  lateStart: CalendarX2,
  stale: AlarmClock,
  unassigned: UserRound,
}

const ATTENTION_ACCENT: Record<AttentionKey, string> = {
  blocked: 'text-rose-600',
  waiting: 'text-rose-600',
  overdue: 'text-rose-600',
  dueSoon: 'text-amber-600',
  lateSubtask: 'text-rose-600',
  lateStart: 'text-amber-600',
  stale: 'text-amber-600',
  unassigned: 'text-slate-500',
}

const ATTENTION_HINT: Record<AttentionKey, string> = {
  blocked: 'Someone set a hard stop on it',
  waiting: 'Waits on another item that is not done',
  overdue: 'Past its due date and not done',
  dueSoon: 'Due within the next week and not done',
  lateSubtask: 'An open sub-task is past its due day',
  lateStart: 'Meant to have started, and has not',
  stale: `In its lane more than ${STALE_AFTER_DAYS} days with nothing moving`,
  unassigned: 'No one is assigned',
}

/** Days in a column, quiet: a whole number of days, or one decimal for an in-between median. */
const daysLabel = (n: number | undefined) =>
  n === undefined ? '\u2014' : `${Number.isInteger(n) ? n : n.toFixed(1)}d`

/** Parse an ISO 'YYYY-MM-DD' as a local date so it doesn't shift a day. */
function parseDate(iso?: string): Date | undefined {
  return iso ? new Date(`${iso}T00:00:00`) : undefined
}
function formatDate(iso?: string): string {
  const d = parseDate(iso)
  return d ? d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—'
}

/** A flow group's grid: one cell per column, with no filler cell left showing the gap ground. */
function columnGridClass(columns: number): string {
  if (columns <= 1) return 'grid-cols-1'
  if (columns === 2) return 'grid-cols-2'
  if (columns === 3) return 'grid-cols-1 sm:grid-cols-3'
  return 'grid-cols-2 sm:grid-cols-4'
}

/**
 * A summary dashboard for a board: its initiatives with their rolled-up work progress,
 * target date, computed status, and an indicator of any blocked work down the chain.
 *
 * Read-only by design — projection and richer health signals can be layered on later
 * without changing this shape. It wears the board's band, because the same summary means
 * something different to a team, a programme and a portfolio.
 */
export function ManagementDashboard({ boardId }: { boardId: string }) {
  const phone = usePhone()
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  const issueTypes = useStore((s) => s.issueTypes)
  const boards = useStore((s) => s.boards)
  const openItem = useStore((s) => s.openItem)
  const setView = useStore((s) => s.setView)
  const selectBoard = useStore((s) => s.selectBoard)
  const selectedItemId = useStore((s) => s.selectedItemId)
  // Narrowing the review list is view state: it never touches the board's saved filters, and it
  // belongs to this board, so switching boards starts from "all signals" again.
  const [attentionFilter, setAttentionFilter] = useState<AttentionKey | 'all' | null>(null)
  useEffect(() => setAttentionFilter(null), [boardId])

  const graph: Graph = { items, edges, links, placements, lanes }
  // The board's readings, built once: the model indexes the arrays the per-row scans used to walk.
  const model = useMemo(() => buildBoardModel(graph), [items, edges, links, placements, lanes])
  const boardIndex = useMemo(() => indexBoards(boards), [boards])
  const board = boardIndex.get(boardId)
  // A program or portfolio coordinates work; it does not hold cards. The demo still carries an
  // empty cards flow on those boards, so the presence of a flow is not the answer — the board's
  // type is. A team board's empty columns are a real reading.
  const makesCards = !isAggregating(board)
  // The board's flows, each reading how long its work has sat still — derived from the
  // placements' lane stamps, never stored, never acting on anything. Discovery options are read
  // here as their own shape; the rest of the dashboard stays delivery-only.
  const flowColumns = useMemo(() => {
    if (!makesCards) return []
    const archived = new Set(items.filter((i) => i.archived).map((i) => i.id))
    const boardPlacements = placements.filter((p) => p.boardId === boardId && !archived.has(p.itemId))
    const boardFlows = [discoveryFlow(flows, boardId), ...cardsFlows(flows, boardId)].filter(
      (flow): flow is BoardFlow => Boolean(flow),
    )
    // One group per flow: a flow's columns are its own, and a dashboard that read only one flow
    // would hide the rest of the board's work.
    return boardFlows.map((flow) => {
      const columns = topLevelLanes(lanes, flow.id).map((c) => {
        const ids = new Set(subtreeIds(lanes, c.id))
        const count = boardPlacements.filter((p) => ids.has(p.laneId)).length
        const ages = laneAges(lanes, boardPlacements, c.id)
        return {
          lane: c,
          stage: effectiveStage(lanes, c.id) ?? 'inProgress',
          cards: count,
          oldest: ages.length ? Math.max(...ages) : undefined,
          median: medianOf(ages),
        }
      })
      const root = rootLane(lanes, flow.id)
      const ages = root ? laneAges(lanes, boardPlacements, root.id) : []
      const ready = columns.find((column) => column.stage === 'readyToCommit')?.cards ?? 0
      return {
        flow,
        columns,
        options: flow.kind === 'discovery' ? columns.reduce((sum, column) => sum + column.cards, 0) : 0,
        ready,
        oldest: ages.length ? Math.max(...ages) : undefined,
      }
    })
  }, [boardId, flows, items, lanes, makesCards, placements])
  const band = board?.band ?? 'team'
  // A team dashboard's section headers stand on their own: the explanatory line under Time in
  // column, Needs attention and Initiatives was filler. Coordination boards keep their sentences,
  // which say how linked or portfolio work is read.
  const teamBoard = band === 'team'
  const accent = BAND_ACCENT[band]
  const bandStyle = BAND_STYLES[band] ?? BAND_STYLES.team
  const teamBoardNames = linkedBoardIdsOf(board)
    .map((id) => boardIndex.get(id)?.name)
    .filter((n): n is string => Boolean(n))

  // Board-local top-level initiatives — the same computation the initiatives workflow and the
  // timeline read, so the surfaces cannot disagree about what this board's initiatives are. A
  // portfolio has none of its own: it reads only the outcomes mapped to its objectives,
  // wherever they live.
  const initiativeTypeId = issueTypes.find((t) => t.name === 'Initiative')?.id
  const initiatives = useMemo(
    () =>
      isPortfolio(board)
        ? portfolioInitiatives(graph, issueTypes)
        : boardInitiatives(graph, boardId, issueTypes),
    [board, boards, boardId, edges, issueTypes, items, lanes, links, placements],
  )

  const rows = useMemo(
    () =>
      initiatives.flatMap((item) => {
        const roll = model.rollup.get(item.id)
        if (!roll) return []
        // Two different promises, read as two lines: the target window is the plan, and the due date
        // is the day the work is promised for. They can fall months apart, so neither stands for the
        // other in the Dates column.
        const due = dueState(item.dueDate, roll.bucket === 'done')
        const childInits = (model.childrenOf.get(item.id) ?? []).filter(
          (id) => model.itemsById.get(id)?.typeId === initiativeTypeId,
        ).length
        return [
          {
            item,
            roll,
            blocked: model.blockedBelow.get(item.id) ?? 0,
            due,
            childInits,
            health: initiativeHealth(item.id, graph, Date.now(), model),
          },
        ]
      }),
    [boardId, boards, edges, flows, initiativeTypeId, initiatives, issueTypes, items, links, lanes, model, placements],
  )

  const doneInitiatives = rows.filter((r) => r.roll.bucket === 'done').length
  const atRisk = rows.filter((r) => r.health.level === 'atRisk').length

  // The dashboard's first question — what is at risk of being forgotten — read from the work the
  // board renders. Team boards read their cards; coordination boards read their own initiatives.
  const attention = useMemo(
    () =>
      board?.band === 'program'
        ? linkedBoardAttention(graph, boardId, issueTypes, { boards })
        : boardAttention(graph, boardId, issueTypes, flows, { boards }),
    [board, boardId, boards, edges, flows, issueTypes, items, lanes, links, placements],
  )
  /** The boards a program links, with their initiative counts by derived status. */
  const linkedWork = useMemo(() => {
    if (!board || board.band !== 'program') return []
    return linkedBoardIdsOf(board)
      .map((id) => boardIndex.get(id))
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry && !entry.archived))
      .map((linked) => {
        const population = boardInitiatives(graph, linked.id, issueTypes)
        const counts = {
          total: population.length,
          committed: 0,
          inProgress: 0,
          done: 0,
        }
        for (const item of population) {
          const bucket = rollupOf(item.id, graph).bucket
          if (bucket === 'done') counts.done += 1
          else if (bucket === 'inProgress') counts.inProgress += 1
          else counts.committed += 1
        }
        return { board: linked, counts, open: counts.total - counts.done }
      })
  }, [board, boardIndex, boards, graph, issueTypes])
  const signalRows = useMemo(() => attention.rows.filter((r) => r.signals.length > 0), [attention])
  const attentionTiles = ATTENTION_TILES
  const activeSignal = attentionFilter === 'all' ? null : attentionFilter
  const visibleRows =
    activeSignal === null
      ? signalRows
      : attention.rows.filter((r) => r.signals.some((s) => s.key === activeSignal))
  // On a coordination board the attention population *is* the initiative table. Rather than list
  // the same initiatives twice, the tiles above (or beside) that table filter it; the separate
  // review list is kept for a team board, whose attention population is its cards.
  const filtersInitiatives = attention.population === 'initiatives'
  const linkedAttention = attention.population === 'linked'
  const attentionByItem = useMemo(
    () => new Map(attention.rows.map((row) => [row.item.id, row.signals])),
    [attention],
  )
  const visibleInitiatives = useMemo(() => {
    if (!filtersInitiatives || attentionFilter === null) return rows
    return rows.filter((row) => {
      const signals = attentionByItem.get(row.item.id) ?? []
      return attentionFilter === 'all'
        ? signals.length > 0
        : signals.some((signal) => signal.key === attentionFilter)
    })
  }, [filtersInitiatives, attentionFilter, rows, attentionByItem])
  // The summary is what ties the tiles to the table: it says, in words, what the selection is
  // currently doing — and it is announced when the selection changes.
  const activeTileLabel =
    attentionFilter === 'all'
      ? 'All warnings'
      : ATTENTION_TILES.find((tile) => tile.key === attentionFilter)?.label ?? 'Signal'
  const attentionUnit = linkedAttention ? 'linked initiative' : filtersInitiatives ? 'initiative' : 'item'
  const attentionCount = (n: number) => `${n} ${attentionUnit}${n === 1 ? '' : 's'}`
  const attentionSummary = filtersInitiatives
    ? attentionFilter === null
      ? `Showing all ${attentionCount(rows.length)} · ${signalRows.length} ${signalRows.length === 1 ? 'needs' : 'need'} a look`
      : `${activeTileLabel} · ${visibleInitiatives.length} of ${attentionCount(rows.length)}`
    : attentionFilter === null
      ? `${attentionCount(signalRows.length)} ${signalRows.length === 1 ? 'needs' : 'need'} a look`
      : `${activeTileLabel} · ${visibleRows.length} of ${attentionCount(signalRows.length)}`

  // Needs attention — on a coordination board this is the filter over the Initiatives table;
  // on a team board it is its own review list of cards.
  // A review row opens its item where it lives: on another board, that board; with the board view
  // asked for, the board behind the panel.
  const openAttentionRow = (id: string, rowBoardId: string | undefined, boardView: boolean) => {
    if (rowBoardId && rowBoardId !== boardId) {
      selectBoard(rowBoardId)
      setView('board')
      openItem(id)
    } else if (boardView) {
      setView('board')
      openItem(id)
    } else {
      openItem(id)
    }
  }

  const attentionBlock = (
        <section className="mb-4 mt-4">
          <div className="mb-2 flex flex-wrap items-end gap-x-4 gap-y-1">
            <div>
              <h2 className="text-heading font-semibold text-slate-800">Needs attention</h2>
              {!teamBoard && (
                <p className="text-meta text-slate-600">
                  {linkedAttention
                    ? 'Initiatives from linked boards that need a look. Pick a signal to narrow the list.'
                    : 'Unfinished initiatives on this board. Pick a signal to narrow the table.'}
                </p>
              )}
            </div>
            <span className="ml-auto text-meta text-slate-500">Stale after {STALE_AFTER_DAYS}+ days</span>
          </div>

          {signalRows.length === 0 ? (
            <div className="rounded-lg border border-slate-300 bg-surface px-4 py-3 text-meta text-slate-600 shadow-sm">
              {linkedAttention
                ? 'Nothing needs attention. No linked initiative carries a signal.'
                : filtersInitiatives
                  ? 'Nothing needs attention. No unfinished initiative carries a signal.'
                  : 'Nothing needs attention. No unfinished item carries a signal.'}
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-slate-300 bg-surface shadow-sm">
              {/* Eight signals, plus the default view they are read from. Nine tiles divide by
                  three and nine, so every width is a full row and the gap ground is never
                  left showing as an empty cell. */}
              <div className="grid grid-cols-3 gap-px bg-slate-200 xl:grid-cols-9">
                {/* Not a signal: on a coordination board it is every warning at once; on a team
                    board it is every card with a signal, and the way back from a filter. */}
                <button
                  type="button"
                  data-attention-tile="all"
                  aria-pressed={filtersInitiatives ? attentionFilter === 'all' : attentionFilter === null}
                  title={
                    linkedAttention
                      ? 'Every linked initiative with a signal'
                      : filtersInitiatives
                        ? 'Every initiative with a warning'
                        : 'Every item with a signal'
                  }
                  onClick={() =>
                    setAttentionFilter(filtersInitiatives ? (attentionFilter === 'all' ? null : 'all') : null)
                  }
                  className={cn(
                    'flex flex-col items-start gap-0.5 bg-surface px-4 py-2.5 text-left transition hover:bg-slate-50 xl:px-1.5',
                    (filtersInitiatives ? attentionFilter === 'all' : attentionFilter === null) &&
                      'bg-slate-100 ring-2 ring-inset ring-slate-400',
                  )}
                >
                  <span className="flex items-center gap-1.5 whitespace-nowrap text-meta text-slate-600 xl:gap-0.5">
                    <Inbox size={13} className="text-slate-500" />
                    {linkedAttention ? 'All linked' : filtersInitiatives ? 'All warnings' : 'All issues'}
                  </span>
                  <span className="text-heading font-bold leading-none tabular-nums text-slate-800">
                    {signalRows.length}
                  </span>
                </button>
                {attentionTiles.map((tile) => {
                  const Icon = ATTENTION_ICON[tile.key]
                  const active = attentionFilter === tile.key
                  const count = attention.counts[tile.key]
                  return (
                    <button
                      key={tile.key}
                      type="button"
                      data-attention-tile={tile.key}
                      aria-pressed={active}
                      title={ATTENTION_HINT[tile.key]}
                      onClick={() => setAttentionFilter(active ? null : tile.key)}
                      className={cn(
                        'flex flex-col items-start gap-0.5 bg-surface px-4 py-2.5 text-left transition hover:bg-slate-50 xl:px-1.5',
                        active && 'bg-slate-100 ring-2 ring-inset ring-slate-400',
                      )}
                    >
                      <span className="flex items-center gap-1.5 whitespace-nowrap text-meta text-slate-600 xl:gap-0.5">
                        <Icon size={13} className={ATTENTION_ACCENT[tile.key]} />
                        {tile.label}
                      </span>
                      <span
                        className={cn(
                          'text-heading font-bold leading-none tabular-nums',
                          count === 0 ? 'text-slate-400' : 'text-slate-800',
                        )}
                      >
                        {count}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* The line that makes the relationship explicit: the same card, and a summary
                  that says what the tiles are currently doing to the table beneath them. */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-y border-slate-200 bg-slate-50 px-4 py-2">
                <span className="text-micro font-semibold uppercase tracking-wide text-slate-600">
                  {filtersInitiatives ? 'Initiatives to review' : 'Items to review'}
                </span>
                <span className="text-meta text-slate-600" aria-live="polite" data-attention-summary>
                  {attentionSummary}
                </span>
                {attentionFilter && (
                  <button
                    type="button"
                    onClick={() => setAttentionFilter(null)}
                    className="tap ml-auto rounded-md border border-slate-300 bg-surface px-2 py-0.5 text-micro font-medium text-slate-600 transition hover:border-slate-400 hover:text-slate-900"
                  >
                    Clear filter
                  </button>
                )}
              </div>

              {!filtersInitiatives && phone && (
                <RowList label={linkedAttention ? 'Initiatives to review' : 'Items to review'}>
                  {visibleRows.map(({ item, boardId: rowBoardId, status, stage: rowStage, ageDays: age, signals }) => {
                    const category = initiativeCategoryById(boards, item.initiativeCategoryId)
                    const priority = item.priority ? PRIORITY_META[item.priority] : undefined
                    const rowBoardName = linkedAttention && rowBoardId ? boardIndex.get(rowBoardId)?.name : undefined
                    const where = rowBoardName ?? board?.name ?? 'the board'
                    return (
                      <RowListItem
                        key={item.id}
                        data-item-row={item.id}
                        selected={selectedItemId === item.id}
                        onOpen={() => openAttentionRow(item.id, rowBoardId, false)}
                        title={item.title}
                        meta={
                          <>
                            {rowStage ? (
                              <span
                                data-attention-status={rowStage}
                                className={cn('whitespace-nowrap rounded-md px-1.5 py-0.5 text-micro font-bold', stageChip(rowStage))}
                              >
                                {status}
                              </span>
                            ) : (
                              <span>{status}</span>
                            )}
                            {category && (
                              <span
                                data-attention-category={category.id}
                                className="rounded-md px-1 py-px text-micro font-bold uppercase tracking-wide"
                                style={{ backgroundColor: category.color, color: '#fff' }}
                              >
                                {category.name}
                              </span>
                            )}
                            {priority && <span data-priority={item.priority}>{priority.label} priority</span>}
                            {age !== undefined && <span className="tabular-nums">{age}d in its lane</span>}
                            {rowBoardName && <span data-attention-board>{rowBoardName}</span>}
                            {signals.map((signal) => (
                              <span key={signal.key} title={signal.why} className={cn(FLAG_BADGE_SHAPE, FLAG_BADGE[signal.tone])}>
                                {signal.label}
                              </span>
                            ))}
                          </>
                        }
                        actions={
                          <button
                            type="button"
                            onClick={() => openAttentionRow(item.id, rowBoardId, true)}
                            title={`Open on ${where}`}
                            aria-label={`Open ${item.title} on ${where}`}
                            className="tap grid place-items-center rounded-md p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
                          >
                            <SquareArrowOutUpRight size={15} />
                          </button>
                        }
                      />
                    )
                  })}
                  {visibleRows.length === 0 && (
                    <li className="px-4 py-6 text-center text-meta text-slate-600">
                      {linkedAttention ? 'No linked initiative carries this signal.' : 'No item carries this signal.'}
                    </li>
                  )}
                </RowList>
              )}
              {!filtersInitiatives && !phone && (
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100 text-micro uppercase tracking-wide text-slate-600">
                    <th className="px-4 py-2 font-semibold">{linkedAttention ? 'Initiative' : 'Item'}</th>
                    <th className="w-20 px-4 py-2 font-semibold">Priority</th>
                    <th className="px-4 py-2 font-semibold">Status</th>
                    <th className="px-4 py-2 font-semibold">Age</th>
                    <th className="px-4 py-2 font-semibold">Signals</th>
                    <th className="w-16 px-2 py-2 font-semibold">
                      Open<span className="sr-only"> on board</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map(({ item, boardId: rowBoardId, status, stage: rowStage, ageDays: age, signals }) => {
                    const category = initiativeCategoryById(boards, item.initiativeCategoryId)
                    const priority = item.priority ? PRIORITY_META[item.priority] : undefined
                    const PriorityIcon = priority?.icon
                    const rowBoard = linkedAttention && rowBoardId ? boardIndex.get(rowBoardId) : undefined
                    const rowBoardName = rowBoard?.name
                    const openRow = (boardView: boolean) => openAttentionRow(item.id, rowBoardId, boardView)
                    return (
                      <tr
                        key={item.id}
                        data-item-row={item.id}
                        onClick={() => openRow(false)}
                        className={cn(
                          'cursor-pointer border-b border-slate-100 transition last:border-0 hover:bg-slate-50',
                          selectedItemId === item.id && 'bg-indigo-50',
                        )}
                      >
                        <td className="max-w-[320px] px-4 py-2">
                          {category && (
                            <div className="flex items-center gap-1.5">
                              <span
                                data-attention-category={category.id}
                                className="rounded-md px-1 py-px text-micro font-bold uppercase tracking-wide"
                                style={{ backgroundColor: category.color, color: '#fff' }}
                              >
                                {category.name}
                              </span>
                            </div>
                          )}
                          <div
                            data-attention-title
                            className="truncate text-body font-semibold text-slate-800"
                            title={item.title}
                          >
                            {item.title}
                          </div>
                          {rowBoardName && (
                            <div data-attention-board className="truncate text-micro text-slate-600">
                              {rowBoardName}
                            </div>
                          )}
                        </td>
                        <td className="w-20 px-4 py-2 text-meta">
                          {PriorityIcon && priority ? (
                            <span
                              data-priority={item.priority}
                              title={`Priority: ${priority.label.toLowerCase()}`}
                              className="inline-flex items-center gap-1 font-medium text-slate-700"
                            >
                              <PriorityIcon size={12} className={cn('shrink-0', priority.dot)} aria-hidden />
                              {priority.label}
                            </span>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2 align-top">
                          {rowStage ? (
                            <span
                              data-attention-status={rowStage}
                              className={cn(
                                'inline-flex shrink-0 items-center whitespace-nowrap rounded-md px-1.5 py-0.5 text-micro font-bold',
                                stageChip(rowStage),
                              )}
                            >
                              {status}
                            </span>
                          ) : (
                            <span className="text-meta text-slate-600">{status}</span>
                          )}
                        </td>
                        <td
                          className="px-4 py-2 text-meta tabular-nums text-slate-600"
                          title={
                            age === undefined
                              ? 'Placed before the lane stamp, so the age is unknown'
                              : `${age} days in its current lane`
                          }
                        >
                          {age === undefined ? '—' : `${age}d`}
                        </td>
                        <td className="px-4 py-2">
                          <div className="flex flex-wrap items-center gap-1">
                            {signals.length === 0 ? (
                              <span className="text-meta text-slate-400">—</span>
                            ) : (
                              signals.map((signal) => (
                                <span
                                  key={signal.key}
                                  title={signal.why}
                                  className={cn(FLAG_BADGE_SHAPE, FLAG_BADGE[signal.tone])}
                                >
                                  {signal.label}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="w-16 px-2 py-2 text-center">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              openRow(true)
                            }}
                            title={`Open on ${rowBoardName ?? board?.name ?? 'the board'}`}
                            aria-label={`Open ${item.title} on ${rowBoardName ?? board?.name ?? 'the board'}`}
                            className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
                          >
                            <SquareArrowOutUpRight size={13} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                  {visibleRows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-meta text-slate-600">
                        {linkedAttention ? 'No linked initiative carries this signal.' : 'No item carries this signal.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              )}
            </div>
          )}
        </section>
  )

  return (
    <div className="flex h-full min-h-0 flex-col overflow-auto bg-ground p-4">
      <div className="mx-auto w-full max-w-5xl">
        {/* Header */}
        <div className={cn('mb-3 flex flex-wrap items-end gap-x-6 gap-y-2 rounded-lg border px-4 py-3', accent.section)}>
          <div>
            <div className="flex items-center gap-1.5">
              <span className={cn('rounded-md px-1.5 py-px text-micro font-bold uppercase tracking-wide', bandStyle.chip)}>
                {bandStyle.label}
              </span>
              <span className="flex items-center gap-1 text-meta font-bold uppercase tracking-wide text-slate-600">
                <Target size={12} /> Dashboard
              </span>
            </div>
            <div className="text-heading font-semibold text-slate-800">{board?.name ?? 'Board'}</div>
            {teamBoardNames.length > 0 && (
              <div className="text-meta text-slate-600">Rolls up {teamBoardNames.join(' · ')}</div>
            )}
          </div>
          <div className="ml-auto flex items-center gap-4 text-meta text-slate-600">
            <Stat label="Initiatives" value={rows.length} />
            <Stat label="Done" value={doneInitiatives} tone="emerald" />
            <Stat label="At risk" value={atRisk} tone={atRisk > 0 ? 'rose' : undefined} />
          </div>
        </div>

        {/* Time in column — the board's high-level shape: how many options and cards sit in each
            column, and how long they have been there. Laid out as the board itself: one cell per
            top-level column, filling the row. The count leads; the oldest age still speaks at the
            same staleness threshold the card's own aging cue does. */}
        {makesCards ? (
        <section className="mb-4">
          <div className="mb-2 flex flex-wrap items-end gap-x-4 gap-y-1">
            <div>
              <h2 className="text-heading font-semibold text-slate-800">Time in column</h2>
            </div>
            <span className="ml-auto text-meta text-slate-500">Stale after {STALE_AFTER_DAYS}+ days</span>
          </div>

          {flowColumns.length === 0 ? (
            <div className="rounded-lg border border-slate-300 bg-surface px-4 py-3 text-meta text-slate-600 shadow-sm">
              This board has no flows to read.
            </div>
          ) : (
            flowColumns.map(({ flow, columns, options, ready, oldest: flowOldest }) => {
              const discovery = flow.kind === 'discovery'
              const noun = discovery ? 'option' : 'card'
              const staleFlow = flowOldest !== undefined && flowOldest >= STALE_AFTER_DAYS
              return (
              <div key={flow.id} data-column-flow={flow.id} className="mb-3 last:mb-0">
                <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  <h3 className="text-meta font-bold uppercase tracking-wide text-slate-600">{flow.name}</h3>
                  {discovery && (
                    <span
                      data-discovery-summary
                      className="flex flex-wrap items-baseline gap-x-1.5 text-micro text-slate-600"
                    >
                      <span>
                        <strong className="font-semibold tabular-nums text-slate-800">{options}</strong> open{' '}
                        {options === 1 ? 'option' : 'options'}
                      </span>
                      <span aria-hidden>·</span>
                      <span>
                        <strong
                          className={cn(
                            'font-semibold tabular-nums',
                            ready > 0 ? 'text-amber-800' : 'text-slate-800',
                          )}
                        >
                          {ready}
                        </strong>{' '}
                        ready to commit
                      </span>
                      <span aria-hidden>·</span>
                      <span className={cn(staleFlow && 'font-semibold text-amber-700')}>
                        oldest {daysLabel(flowOldest)}
                      </span>
                    </span>
                  )}
                </div>
                {columns.length === 0 ? (
                  <div className="rounded-lg border border-slate-300 bg-surface px-4 py-3 text-meta text-slate-600 shadow-sm">
                    This flow has no columns yet.
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-slate-300 shadow-sm">
                    <div
                      data-column-grid={flow.id}
                      className={cn('grid gap-px bg-slate-200', columnGridClass(columns.length))}
                    >
                      {columns.map(({ lane, stage, cards, oldest, median }) => {
                        const name = lane.name || STAGE_LABELS[stage]
                        const stale = oldest !== undefined && oldest >= STALE_AFTER_DAYS
                        const unit = cards === 1 ? noun : `${noun}s`
                        return (
                          <div key={lane.id} data-column-cell={`${flow.id}:${stage}`} className="bg-surface px-4 py-2.5">
                            <span className="flex items-center gap-1.5 text-meta text-slate-600">
                              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: STAGE_STACK[stage] }} />
                              <span className="truncate">{name}</span>
                            </span>
                            <div
                              className="mt-0.5 flex items-baseline gap-1.5"
                              title={`${cards} ${unit} in ${name}`}
                            >
                              <span
                                className={cn(
                                  'text-heading font-bold leading-none tabular-nums',
                                  cards === 0 ? 'text-slate-400' : 'text-slate-800',
                                )}
                              >
                                {cards}
                              </span>
                              <span className="text-micro text-slate-500">{noun}s</span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-micro text-slate-600">
                              <span
                                className={cn(stale && 'font-semibold text-amber-700')}
                                title={
                                  stale
                                    ? `A ${noun} has been in this column past the stale threshold`
                                    : undefined
                                }
                              >
                                oldest {daysLabel(oldest)}
                              </span>
                              <span className="text-slate-400">·</span>
                              <span>median {daysLabel(median)}</span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
              )
            })
          )}

        </section>
        ) : linkedAttention && linkedWork.length > 0 ? (
          <section className="mb-4">
            <div className="mb-2 flex flex-wrap items-end gap-x-4 gap-y-1">
              <div>
                <h2 className="text-heading font-semibold text-slate-800">Linked work</h2>
                <p className="text-meta text-slate-600">Initiatives from the boards this program links.</p>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {linkedWork.map(({ board: linked, counts, open }) => (
                <button
                  key={linked.id}
                  type="button"
                  data-linked-work-board={linked.id}
                  onClick={() => selectBoard(linked.id)}
                  title={`Open ${linked.name}`}
                  className="rounded-lg border border-slate-300 bg-surface px-4 py-3 text-left shadow-sm transition hover:border-slate-400 hover:bg-slate-50"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-body font-semibold text-slate-800">{linked.name}</span>
                    <span className="shrink-0 text-micro text-slate-600">{open} open</span>
                  </div>
                  <StageProgressBar counts={counts} className="mt-2" height="h-1.5" />
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-micro text-slate-600">
                    <span>{counts.done} done</span>
                    <span aria-hidden>·</span>
                    <span>{counts.inProgress} active</span>
                    <span aria-hidden>·</span>
                    <span>{counts.committed} committed</span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {filtersInitiatives && attentionBlock}

        {/* Initiatives — the table the dashboard exists for: what this board reads, how far the
            work below each one has got, the plan and the promise, and what its health says. It
            takes the same header shape as the two sections above and below it, so the page reads
            as three answers rather than a board header followed by two unexplained tables. */}
        <section className="mb-4">
          <div className="mb-2 flex flex-wrap items-end gap-x-4 gap-y-1">
            <div>
              <h2 className="text-heading font-semibold text-slate-800">Initiatives</h2>
              {!teamBoard && (
                <p className="text-meta text-slate-600">
                  {board?.band === 'program'
                    ? 'The initiatives this board tracks, with their work rolled up, plan, due date and health.'
                    : 'Every initiative this board reads, with its work rolled up, its plan, its due date and its health.'}
                </p>
              )}
            </div>
            <span className="ml-auto text-meta text-slate-500">Rolled up from the work below</span>
          </div>
          <div className="overflow-hidden rounded-lg border border-slate-300 bg-surface shadow-sm">
          {phone ? (
            <RowList label="Initiatives">
              {visibleInitiatives.map(({ item, roll, due, childInits, health }) => {
                const category = initiativeCategoryById(boards, item.initiativeCategoryId)
                const bucket = roll.bucket as Stage
                return (
                  <RowListItem
                    key={item.id}
                    data-item-row={item.id}
                    selected={selectedItemId === item.id}
                    onOpen={() => openItem(item.id)}
                    title={item.title}
                    meta={
                      <>
                        <span
                          data-status-level={bucket}
                          className={cn('whitespace-nowrap rounded-md px-1.5 py-0.5 text-micro font-bold', stageChip(bucket))}
                        >
                          {STAGE_LABELS[bucket]}
                        </span>
                        <span
                          data-health-level={health.level}
                          className={cn(
                            'rounded-md px-1.5 py-0.5 text-micro font-bold uppercase tracking-wide ring-1',
                            HEALTH_META[health.level].chip,
                          )}
                        >
                          {HEALTH_META[health.level].label}
                        </span>
                        {category && (
                          <span
                            data-initiative-category={category.id}
                            className="rounded-md px-1 py-px text-micro font-bold uppercase tracking-wide"
                            style={{ backgroundColor: category.color, color: '#fff' }}
                          >
                            {category.name}
                          </span>
                        )}
                        {childInits > 0 && <span>{childInitiativesLabel(childInits)}</span>}
                      </>
                    }
                  >
                    {/* The plan and the promise, as the table's Dates column says them. */}
                    <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-meta text-slate-700">
                      {(item.targetStartDate || item.targetEndDate) && (
                        <span data-date="target" title="The target window is the plan." className="inline-flex items-baseline gap-1">
                          <span className="text-micro font-semibold uppercase tracking-wide text-slate-500">Target</span>
                          <TargetWindow item={item} />
                        </span>
                      )}
                      {due && (
                        <span data-date="due" title={dueWhy(due)} className={cn('whitespace-nowrap', DUE_TEXT[due.tone])}>
                          <span className="text-micro font-semibold uppercase tracking-wide text-slate-500">Due</span>{' '}
                          {formatDate(item.dueDate)}
                          {due.tone !== 'later' && <span> · {dueLabel(due)}</span>}
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <StageProgressBar counts={stageCountsOf(roll)} className="min-w-0 flex-1" height="h-1.5" />
                      <span data-initiative-percent className="shrink-0 text-meta font-bold tabular-nums text-slate-700">
                        {roll.percent}%
                      </span>
                    </div>
                    <div className="mt-0.5 text-micro text-slate-600">
                      <RollupCounts roll={roll} />
                    </div>
                    <HealthFlags flags={health.flags} itemsById={model.itemsById} inline className="mt-1" />
                  </RowListItem>
                )
              })}
              {visibleInitiatives.length === 0 && (
                <li className="px-4 py-8 text-center text-meta text-slate-600">
                  {rows.length === 0 ? 'No initiatives on this board yet.' : 'No initiative carries this signal.'}
                </li>
              )}
            </RowList>
          ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-micro uppercase tracking-wide text-slate-600">
                <th className="px-4 py-2 font-semibold">Initiative</th>
                <th className="px-4 py-2 font-semibold">Work progress</th>
                <th className="px-4 py-2 font-semibold">Dates</th>
                <th className="px-4 py-2 font-semibold">Status</th>
                <th className="px-4 py-2 font-semibold">Health</th>
              </tr>
            </thead>
            <tbody>
              {visibleInitiatives.map(({ item, roll, due, childInits, health }) => {
                const category = initiativeCategoryById(boards, item.initiativeCategoryId)
                const bucket = roll.bucket as Stage
                return (
                  <tr
                    key={item.id}
                    data-item-row={item.id}
                    onClick={() => openItem(item.id)}
                    className={cn(
                      'cursor-pointer border-b border-slate-100 transition last:border-0 hover:bg-slate-50',
                      selectedItemId === item.id && 'bg-indigo-50',
                    )}
                  >
                    <td className="max-w-[280px] px-4 py-2.5 align-top">
                      {category && (
                        <div className="flex items-center gap-1.5">
                          <span
                            data-initiative-category={category.id}
                            className="rounded-md px-1 py-px text-micro font-bold uppercase tracking-wide"
                            style={{ backgroundColor: category.color, color: '#fff' }}
                          >
                            {category.name}
                          </span>
                        </div>
                      )}
                      <div className="truncate text-body font-semibold text-slate-800">{item.title}</div>
                      {childInits > 0 && (
                        <div className="mt-0.5 truncate text-micro text-slate-600" title={childInitiativesLabel(childInits)}>
                          {childInitiativesLabel(childInits)}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-2.5 align-top">
                      <div className="flex items-center gap-2">
                        <StageProgressBar counts={stageCountsOf(roll)} className="w-28" height="h-1.5" />
                        <span className="w-9 text-right text-meta font-bold tabular-nums text-slate-600">{roll.percent}%</span>
                      </div>
                      <div className="mt-0.5 text-micro text-slate-600">
                        <RollupCounts roll={roll} />
                      </div>
                    </td>

                    <td className="px-4 py-2.5 align-top">
                      {/* The plan and the promise, labelled. One three-column grid on both rows —
                          label, marker, value — so the dates start at the same edge. Marker slots
                          are the same width on both rows, although one holds a clock and the other
                          a dot, which is what previously pushed the Due value to the left. */}
                      <div
                        className="grid grid-cols-[3.25rem_0.75rem_minmax(0,1fr)] items-start gap-x-1.5"
                        data-date="target"
                        title="The target window is the plan."
                      >
                        <span className="text-micro font-semibold uppercase tracking-wide text-slate-500">
                          Target
                        </span>
                        <span className="flex w-3 justify-center pt-0.5 text-slate-400">
                          <CalendarClock size={12} />
                        </span>
                        <span className="min-w-0 text-meta text-slate-700">
                          <TargetWindow item={item} />
                        </span>
                      </div>
                      <div
                        className="mt-1 grid grid-cols-[3.25rem_0.75rem_minmax(0,1fr)] items-start gap-x-1.5"
                        data-date="due"
                        title={due ? dueWhy(due) : 'No due date is set.'}
                      >
                        <span className="text-micro font-semibold uppercase tracking-wide text-slate-500">
                          Due
                        </span>
                        <span aria-hidden className="flex w-3 justify-center pt-1.5">
                          <span className={cn('h-1.5 w-1.5 rounded-full', due ? DUE_DOT[due.tone] : 'bg-slate-300')} />
                        </span>
                        {/* The whole promise is one reading: a past-due date and its "n days
                            overdue" note must never split across two lines. The suffix alone
                            being unbreakable still let the date break before it. */}
                        <span className={cn('min-w-0 whitespace-nowrap text-meta', due ? DUE_TEXT[due.tone] : 'text-slate-500')}>
                          {due ? (
                            <>
                              {formatDate(item.dueDate)}
                              {due.tone !== 'later' && <span> · {dueLabel(due)}</span>}
                            </>
                          ) : (
                            'Not set'
                          )}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-2.5 align-top">
                      <span
                        data-status-level={bucket}
                        className={cn(
                          'inline-flex shrink-0 items-center whitespace-nowrap rounded-md px-1.5 py-0.5 text-micro font-bold',
                          stageChip(bucket),
                        )}
                      >
                        {STAGE_LABELS[bucket]}
                      </span>
                    </td>

                    {/* Health: the level is the status, and the rules are the reasons behind it.
                        Keeping the reasons as a muted second line — rather than five more pills —
                        makes that distinction visible before a reader parses the words. */}
                    <td className="px-4 py-2.5 align-top">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          data-health-level={health.level}
                          className={cn(
                            'shrink-0 rounded-md px-1.5 py-0.5 text-micro font-bold uppercase tracking-wide ring-1',
                            HEALTH_META[health.level].chip,
                          )}
                        >
                          {HEALTH_META[health.level].label}
                        </span>
                        <HealthFlags flags={health.flags} itemsById={model.itemsById} />
                      </div>
                    </td>
                  </tr>
                )
              })}
              {visibleInitiatives.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-meta text-slate-600">
                    {rows.length === 0 ? 'No initiatives on this board yet.' : 'No initiative carries this signal.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          )}
          </div>
        </section>

        {!filtersInitiatives && attentionBlock}

      </div>
    </div>
  )
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: 'emerald' | 'rose' }) {
  return (
    <div className="text-center">
      <div
        className={cn(
          'text-heading font-bold tabular-nums leading-none',
          tone === 'emerald' ? 'text-emerald-600' : tone === 'rose' ? 'text-rose-600' : 'text-slate-700',
        )}
      >
        {value}
      </div>
      <div className="text-micro uppercase tracking-wide text-slate-600">{label}</div>
    </div>
  )
}

// The cell bodies of the Initiatives table, shared with the phone's list so the two read the same.

/** An initiative's target window — the plan a management surface reads — in the table's words. */
function TargetWindow({ item }: { item: Pick<Item, 'targetStartDate' | 'targetEndDate'> }) {
  if (item.targetStartDate && item.targetEndDate) {
    // Wrap at the arrow, never inside a date: each is one unbreakable piece.
    return (
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-1">
        <span data-date-part="start" className="whitespace-nowrap">{formatDate(item.targetStartDate)}</span>
        <span aria-hidden className="text-slate-400">→</span>
        <span data-date-part="end" className="whitespace-nowrap">{formatDate(item.targetEndDate)}</span>
      </span>
    )
  }
  if (item.targetEndDate) return <span data-date-part="end" className="whitespace-nowrap">{formatDate(item.targetEndDate)}</span>
  if (item.targetStartDate)
    return <span data-date-part="start" className="whitespace-nowrap">From {formatDate(item.targetStartDate)}</span>
  return <span className="text-slate-500">Not set</span>
}

/** "2 of 5 done · 1 active": the counts beside the percentage. */
function RollupCounts({ roll }: { roll: Rollup }) {
  return (
    <>
      {roll.done} of {roll.total} done
      {roll.inProgress > 0 ? ` · ${roll.inProgress} active` : ''}
    </>
  )
}

function childInitiativesLabel(count: number): string {
  return `${count} child initiative${count === 1 ? '' : 's'}`
}

/** The items a health rule found, as the table's title names them: three, then a count. */
function flagNames(flag: HealthFlagInfo, itemsById: ReadonlyMap<string, Item>): string {
  const named = (flag.items ?? [])
    .map((id) => itemsById.get(id)?.title)
    .filter((title): title is string => Boolean(title))
  return named.length ? `${named.slice(0, 3).join(', ')}${named.length > 3 ? ` +${named.length - 3} more` : ''}` : ''
}

/**
 * The health rules behind the level. The table keeps each to one line and names the items in its
 * title; the list has no hover, so it names them in words and wraps.
 */
function HealthFlags({
  flags,
  itemsById,
  inline = false,
  className,
}: {
  flags: HealthFlagInfo[]
  itemsById: ReadonlyMap<string, Item>
  /** Name the items in the text rather than only in the title. */
  inline?: boolean
  className?: string
}) {
  if (flags.length === 0) return null
  return (
    <div data-health-warnings className={cn('flex flex-wrap items-center gap-x-2 gap-y-0.5 text-micro text-slate-600', className)}>
      {flags.map((f) => {
        const names = flagNames(f, itemsById)
        return (
          <span
            key={f.flag}
            data-health-warning={f.flag}
            title={names ? `${f.why} — ${names}` : f.why}
            className={cn('inline-flex gap-1', inline ? 'items-start [overflow-wrap:anywhere]' : 'items-center whitespace-nowrap')}
          >
            <span
              aria-hidden
              // A wrapped warning keeps its dot on the first line, beside the words it marks.
              className={cn('h-1.5 w-1.5 shrink-0 rounded-full', inline && 'mt-[calc(0.5lh-3px)]', f.tone === 'risk' ? 'bg-solid-rose-500' : 'bg-solid-amber-500')}
            />
            <span>
              {f.label}
              {inline && names && <span data-health-warning-items className="text-slate-500"> — {names}</span>}
            </span>
          </span>
        )
      })}
    </div>
  )
}
