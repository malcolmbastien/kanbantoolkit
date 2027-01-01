import { objectiveInitiatives } from './board'
import { buildBoardModel, type BoardModel } from './boardModel'
import { okrCoverage, type Graph } from './derive'
import { cardsFlows } from './flows'
import type { HealthLevel } from './health'
import { childrenOf, effectiveLaneKind, effectiveStage, isLeaf } from './lanes'
import { portfolioHeatmap, objectiveInitiativeRows, type PortfolioFlag, type PortfolioRisk } from './portfolio'
import type { Board, BoardFlow, Item, ItemLink, IssueType, KeyResult, Lane, Objective, Period, Placement, Stage } from './types'

/**
 * Lean ritual readings, derived once for agents and scripts.
 *
 * These are not new rules: they read the same items, lanes, WIP limits, dependencies and
 * rollups the board and dashboard read. Their job is to shape the answer a standup, a queue
 * review or an OKR check asks for, so an agent does not re-derive days-in-stage or percentages.
 */

const DAY_MS = 86_400_000
const days = (from: number, now: number) => Math.max(0, Math.floor((now - from) / DAY_MS))

export interface RitualCard {
  itemId: string
  title: string
  typeId: string
  boardId: string
  boardName: string
  flowId: string
  flowName: string
  laneId: string
  laneName: string
  stage: Stage
  ageDays: number
  enteredAt: number
  assignees: string[]
  blocked: boolean
  blockedReason?: string
  priority?: Item['priority']
  dueDate?: string
  waitingOn: Array<{ id: string; title: string }>
}

export interface RitualWipLimit {
  boardId: string
  boardName: string
  flowId: string
  flowName: string
  laneId: string
  laneName: string
  limit: number
  count: number
  overLimit: boolean
  atLimit: boolean
}

export interface RitualWipColumn {
  laneId: string
  laneName: string
  stage: Stage
  count: number
  cards: RitualCard[]
}

export interface RitualWipFlow {
  flowId: string
  flowName: string
  columns: RitualWipColumn[]
}

export interface RitualWipBoard {
  boardId: string
  boardName: string
  flows: RitualWipFlow[]
}

export interface WipStandupReading {
  generatedAt: number
  now: number
  scope: { boardId: string | null }
  totals: {
    inFlight: number
    blocked: number
    unowned: number
    waiting: number
    overLimitColumns: number
    oldestAgeDays: number
  }
  limits: RitualWipLimit[]
  boards: RitualWipBoard[]
}

export interface RitualQueueCard extends RitualCard {
  inCellDays: number
}

export interface RitualQueue {
  boardId: string
  boardName: string
  flowId: string
  flowName: string
  laneId: string
  laneName: string
  stage: Stage
  count: number
  oldestAgeDays: number
  averageAgeDays: number
  blocked: number
  waiting: number
  unowned: number
  cards: RitualQueueCard[]
  wipLimit?: number
  limitLaneId?: string
  limitLaneName?: string
  limitCount?: number
  atLimit?: boolean
  overLimit?: boolean
}

export interface RitualQueueStack {
  programId: string
  programName: string
  linkedBoards: Array<{
    boardId: string
    boardName: string
    queueCards: number
    oldestAgeDays: number
    overLimitQueues: number
  }>
  queueCards: number
  oldestAgeDays: number
  overLimitQueues: number
}

export interface QueueBottlenecksReading {
  generatedAt: number
  now: number
  scope: { boardId: string | null }
  totals: {
    queues: number
    queuedCards: number
    overLimitQueues: number
    blockedInQueues: number
    waitingInQueues: number
    unownedInQueues: number
    oldestAgeDays: number
  }
  boards: Array<{ boardId: string; boardName: string; queues: RitualQueue[] }>
  stacks: RitualQueueStack[]
}

export interface OkrInitiativeSummary {
  id: string
  title: string
  stage: string
  percent: number
  completed: boolean
  warningCount: number
  state: string
  tone: string
}

export interface OkrObjectiveSummary {
  objectiveId: string
  title: string
  description?: string
  periodId: string
  completeness: { percent: number; total: number; done: number; inProgress: number; committed: number } | null
  health: { level: HealthLevel | 'none'; risk: number; watch: number; flags: PortfolioFlag[] }
  risk: PortfolioRisk
  coverageGap: boolean
  keyResults: Array<{ id: string; title: string }>
  initiatives: OkrInitiativeSummary[]
}

export interface OkrPeriodSummary {
  id: string
  name: string
  start?: string
  end?: string
  counts: { objectives: number; unserved: number; atRisk: number; watch: number; onTrack: number }
  objectives: OkrObjectiveSummary[]
}

export interface OkrSummaryReading {
  generatedAt: number
  now: number
  scope: { periodId: string | null }
  periods: OkrPeriodSummary[]
  gaps: {
    unservedObjectives: Array<{ id: string; title: string; periodId: string }>
    unmappedInitiatives: Array<{ id: string; title: string; boardId?: string; boardName?: string }>
  }
}

export interface RitualWorkspace {
  boards: Board[]
  flows: BoardFlow[]
  lanes: Lane[]
  items: Item[]
  placements: Placement[]
  links: ItemLink[]
  edges: Graph['edges']
  issueTypes: IssueType[]
  objectives: Objective[]
  periods: Period[]
  keyResults: KeyResult[]
}

const live = (items: Item[]) => {
  const archived = new Set(items.filter((item) => item.archived).map((item) => item.id))
  return (id: string) => !archived.has(id)
}

function stageEnteredAt(item: Item, stage: Stage, fallback: number): number {
  let entered = fallback
  let latest: number | undefined
  for (const entry of item.log ?? []) {
    if (entry.kind !== 'moved' || entry.toStage !== stage) continue
    if (latest === undefined || entry.at > latest) latest = entry.at
  }
  if (latest !== undefined) entered = latest
  return Math.min(entered, item.resolvedAt ?? entered)
}

function waitingOnOf(itemId: string, model: BoardModel): Array<{ id: string; title: string }> {
  return [...(model.openDependencies.get(itemId) ?? [])].map((id) => ({
    id,
    title: model.itemsById.get(id)?.title ?? id,
  }))
}

function cardSummary(input: {
  item: Item
  placement: Placement
  board: Board
  flow: BoardFlow
  lanes: Lane[]
  model: BoardModel
  ageDays: number
  enteredAt: number
}): RitualCard {
  const { item, placement, board, flow, lanes, model, ageDays, enteredAt } = input
  const lane = lanes.find((candidate) => candidate.id === placement.laneId)
  const stage = effectiveStage(lanes, placement.laneId) ?? 'committed'
  const waitingOn = waitingOnOf(item.id, model)
  return {
    itemId: item.id,
    title: item.title,
    typeId: item.typeId,
    boardId: board.id,
    boardName: board.name,
    flowId: flow.id,
    flowName: flow.name,
    laneId: placement.laneId,
    laneName: lane?.name || stage,
    stage,
    ageDays,
    enteredAt,
    assignees: item.assignees ?? [],
    blocked: item.blocked === true,
    ...(item.blockedReason ? { blockedReason: item.blockedReason } : {}),
    ...(item.priority ? { priority: item.priority } : {}),
    ...(item.dueDate ? { dueDate: item.dueDate } : {}),
    waitingOn,
  }
}

function graphOf(workspace: RitualWorkspace): Graph {
  return {
    items: workspace.items,
    edges: workspace.edges,
    links: workspace.links,
    placements: workspace.placements,
    lanes: workspace.lanes,
  }
}

function inSubtree(lanes: Lane[], rootId: string): Set<string> {
  const ids = new Set<string>([rootId])
  const walk = (id: string) => {
    for (const child of childrenOf(lanes, id)) {
      ids.add(child.id)
      walk(child.id)
    }
  }
  walk(rootId)
  return ids
}

/** Ageing work in progress, with the limits that apply and who is blocked, for a standup. */
export function wipStandupReading(
  workspace: RitualWorkspace,
  options: { boardId?: string; now?: number } = {},
): WipStandupReading {
  const now = options.now ?? Date.now()
  const graph = graphOf(workspace)
  const model = buildBoardModel(graph)
  const isLive = live(workspace.items)

  const scopeBoards = workspace.boards.filter(
    (board) =>
      !board.archived &&
      board.band === 'team' &&
      (options.boardId ? board.id === options.boardId : true),
  )

  const limits: RitualWipLimit[] = []
  const boards: RitualWipBoard[] = []
  let inFlight = 0
  let blocked = 0
  let unowned = 0
  let waiting = 0
  let oldest = 0

  for (const board of scopeBoards) {
    const flows: RitualWipFlow[] = []
    for (const flow of cardsFlows(workspace.flows, board.id)) {
      const flowLanes = workspace.lanes.filter((lane) => lane.flowId === flow.id)

      // A limited lane counts its subtree, exactly as the board's WIP reading does.
      for (const lane of flowLanes) {
        if (lane.wipLimit === undefined) continue
        const limitStage = effectiveStage(workspace.lanes, lane.id)
        if (limitStage !== 'inProgress' && limitStage !== 'committed') continue
        const ids = inSubtree(flowLanes, lane.id)
        const count = workspace.placements.filter(
          (placement) =>
            placement.boardId === board.id &&
            ids.has(placement.laneId) &&
            isLive(placement.itemId) &&
            workspace.items.some((item) => item.id === placement.itemId),
        ).length
        limits.push({
          boardId: board.id,
          boardName: board.name,
          flowId: flow.id,
          flowName: flow.name,
          laneId: lane.id,
          laneName: lane.name,
          limit: lane.wipLimit,
          count,
          overLimit: count > lane.wipLimit,
          atLimit: count === lane.wipLimit,
        })
      }

      const columns: RitualWipColumn[] = []
      for (const leaf of flowLanes) {
        if (!isLeaf(flowLanes, leaf.id)) continue
        if (effectiveStage(workspace.lanes, leaf.id) !== 'inProgress') continue
        const cards: RitualCard[] = []
        for (const placement of workspace.placements) {
          if (placement.boardId !== board.id || placement.laneId !== leaf.id) continue
          const item = workspace.items.find((candidate) => candidate.id === placement.itemId)
          if (!item || item.archived) continue
          const stage = effectiveStage(workspace.lanes, leaf.id) ?? 'inProgress'
          const enteredAt = stageEnteredAt(item, stage, placement.laneEnteredAt ?? item.createdAt)
          const ageDays = days(enteredAt, now)
          const card = cardSummary({ item, placement, board, flow, lanes: workspace.lanes, model, ageDays, enteredAt })
          cards.push(card)
          inFlight += 1
          if (card.blocked) blocked += 1
          if (card.assignees.length === 0) unowned += 1
          if (card.waitingOn.length > 0) waiting += 1
          if (ageDays > oldest) oldest = ageDays
        }
        cards.sort((left, right) => right.ageDays - left.ageDays || left.itemId.localeCompare(right.itemId))
        columns.push({
          laneId: leaf.id,
          laneName: leaf.name || 'In Progress',
          stage: effectiveStage(workspace.lanes, leaf.id) ?? 'inProgress',
          count: cards.length,
          cards,
        })
      }
      flows.push({ flowId: flow.id, flowName: flow.name, columns })
    }
    if (flows.length > 0) boards.push({ boardId: board.id, boardName: board.name, flows })
  }

  return {
    generatedAt: now,
    now,
    scope: { boardId: options.boardId ?? null },
    totals: {
      inFlight,
      blocked,
      unowned,
      waiting,
      overLimitColumns: limits.filter((limit) => limit.overLimit).length,
      oldestAgeDays: oldest,
    },
    limits,
    boards,
  }
}

/** Queue load per delivery board, with queue ages and the stacked-program summary. */
export function queueBottlenecksReading(
  workspace: RitualWorkspace,
  options: { boardId?: string; now?: number } = {},
): QueueBottlenecksReading {
  const now = options.now ?? Date.now()
  const graph = graphOf(workspace)
  const model = buildBoardModel(graph)
  const boardById = new Map(workspace.boards.map((board) => [board.id, board] as const))

  const scopeBoards = workspace.boards.filter(
    (board) =>
      !board.archived &&
      board.band === 'team' &&
      (options.boardId ? board.id === options.boardId : true),
  )

  const boards: Array<{ boardId: string; boardName: string; queues: RitualQueue[] }> = []
  let queuedCards = 0
  let overLimitQueues = 0
  let blockedInQueues = 0
  let waitingInQueues = 0
  let unownedInQueues = 0
  let oldestAny = 0
  let queueCount = 0

  for (const board of scopeBoards) {
    const queues: RitualQueue[] = []
    for (const flow of cardsFlows(workspace.flows, board.id)) {
      const flowLanes = workspace.lanes.filter((lane) => lane.flowId === flow.id)
      for (const leaf of flowLanes) {
        if (!isLeaf(flowLanes, leaf.id)) continue
        if (effectiveStage(workspace.lanes, leaf.id) === 'done') continue
        if (effectiveLaneKind(workspace.lanes, leaf.id) !== 'queue') continue
        const stage = effectiveStage(workspace.lanes, leaf.id) ?? 'committed'
        const cards: RitualQueueCard[] = []
        for (const placement of workspace.placements) {
          if (placement.boardId !== board.id || placement.laneId !== leaf.id) continue
          const item = workspace.items.find((candidate) => candidate.id === placement.itemId)
          if (!item || item.archived) continue
          const inCellAt = placement.laneEnteredAt ?? stageEnteredAt(item, stage, item.createdAt)
          const inCellDays = days(inCellAt, now)
          const stageAt = stageEnteredAt(item, stage, placement.laneEnteredAt ?? item.createdAt)
          const summary = cardSummary({
            item,
            placement,
            board,
            flow,
            lanes: workspace.lanes,
            model,
            ageDays: days(stageAt, now),
            enteredAt: stageAt,
          })
          cards.push({ ...summary, inCellDays })
        }
        cards.sort((left, right) => right.inCellDays - left.inCellDays || left.itemId.localeCompare(right.itemId))

        // The nearest ancestor limit (or the cell's own) governs the queue's subtree count.
        let limitLane: Lane | undefined = leaf
        while (limitLane && limitLane.wipLimit === undefined) {
          limitLane = limitLane.parentId ? flowLanes.find((lane) => lane.id === limitLane!.parentId) : undefined
        }
        let limitCount: number | undefined
        if (limitLane?.wipLimit !== undefined) {
          const ids = inSubtree(flowLanes, limitLane.id)
          limitCount = workspace.placements.filter((placement) => {
            if (placement.boardId !== board.id || !ids.has(placement.laneId)) return false
            const item = workspace.items.find((candidate) => candidate.id === placement.itemId)
            return Boolean(item && !item.archived)
          }).length
        }

        const oldestAgeDays = cards[0]?.inCellDays ?? 0
        const averageAgeDays =
          cards.length === 0 ? 0 : Math.round((cards.reduce((sum, card) => sum + card.inCellDays, 0) / cards.length) * 10) / 10
        const queue: RitualQueue = {
          boardId: board.id,
          boardName: board.name,
          flowId: flow.id,
          flowName: flow.name,
          laneId: leaf.id,
          laneName: leaf.name || stage,
          stage,
          count: cards.length,
          oldestAgeDays,
          averageAgeDays,
          blocked: cards.filter((card) => card.blocked).length,
          waiting: cards.filter((card) => card.waitingOn.length > 0).length,
          unowned: cards.filter((card) => card.assignees.length === 0).length,
          cards,
          ...(limitLane?.wipLimit !== undefined
            ? {
                wipLimit: limitLane.wipLimit,
                limitLaneId: limitLane.id,
                limitLaneName: limitLane.name,
                limitCount,
                atLimit: limitCount !== undefined && limitCount === limitLane.wipLimit,
                overLimit: limitCount !== undefined && limitCount > limitLane.wipLimit,
              }
            : {}),
        }
        queues.push(queue)
        queueCount += 1
        queuedCards += cards.length
        if (queue.overLimit) overLimitQueues += 1
        blockedInQueues += queue.blocked
        waitingInQueues += queue.waiting
        unownedInQueues += queue.unowned
        if (oldestAgeDays > oldestAny) oldestAny = oldestAgeDays
      }
    }
    queues.sort((left, right) => right.count - left.count || right.oldestAgeDays - left.oldestAgeDays || left.laneId.localeCompare(right.laneId))
    if (queues.length > 0) boards.push({ boardId: board.id, boardName: board.name, queues })
  }

  const readingByBoard = new Map(boards.map((entry) => [entry.boardId, entry] as const))
  const stacks: RitualQueueStack[] = []
  for (const program of workspace.boards.filter((board) => !board.archived && board.band === 'program')) {
    const linkedIds = [
      ...new Set(
        (program.linkedWorkflows ?? [])
          .map((link) => link.boardId)
          .filter((id) => {
            const board = boardById.get(id)
            return Boolean(board && !board.archived && board.band === 'team')
          }),
      ),
    ]
    const linkedBoards = linkedIds.map((boardId) => {
      const entry = readingByBoard.get(boardId)
      const queues = entry?.queues ?? []
      return {
        boardId,
        boardName: boardById.get(boardId)?.name ?? boardId,
        queueCards: queues.reduce((sum, queue) => sum + queue.count, 0),
        oldestAgeDays: queues.reduce((max, queue) => Math.max(max, queue.oldestAgeDays), 0),
        overLimitQueues: queues.filter((queue) => queue.overLimit).length,
      }
    })
    if (linkedBoards.length === 0) continue
    stacks.push({
      programId: program.id,
      programName: program.name,
      linkedBoards,
      queueCards: linkedBoards.reduce((sum, board) => sum + board.queueCards, 0),
      oldestAgeDays: linkedBoards.reduce((max, board) => Math.max(max, board.oldestAgeDays), 0),
      overLimitQueues: linkedBoards.reduce((sum, board) => sum + board.overLimitQueues, 0),
    })
  }
  stacks.sort((left, right) => right.queueCards - left.queueCards || left.programId.localeCompare(right.programId))

  return {
    generatedAt: now,
    now,
    scope: { boardId: options.boardId ?? null },
    totals: {
      queues: queueCount,
      queuedCards,
      overLimitQueues,
      blockedInQueues,
      waitingInQueues,
      unownedInQueues,
      oldestAgeDays: oldestAny,
    },
    boards,
    stacks,
  }
}

/** Weekly OKR roll-up: objective completeness and health, mapped work, and the two coverage gaps. */
export function okrSummaryReading(
  workspace: RitualWorkspace,
  options: { periodId?: string; now?: number } = {},
): OkrSummaryReading {
  const now = options.now ?? Date.now()
  const graph = graphOf(workspace)
  const model = buildBoardModel(graph)
  const heatmap = portfolioHeatmap(
    workspace.objectives,
    workspace.periods,
    graph,
    now,
    workspace.keyResults,
    model,
  )
  const rows = options.periodId
    ? heatmap.rows.filter((row) => row.objective.periodId === options.periodId)
    : heatmap.rows
  const periods = heatmap.periods
    .filter((period) => !options.periodId || period.id === options.periodId)
    .map((period) => {
      const own = rows.filter((row) => row.objective.periodId === period.id)
      const objectives: OkrObjectiveSummary[] = own.map((row) => {
        const mapped = row.serving
        const initiativeRows = objectiveInitiativeRows(mapped, graph, now, model)
        return {
          objectiveId: row.objective.id,
          title: row.objective.title,
          ...(row.objective.description ? { description: row.objective.description } : {}),
          periodId: row.objective.periodId,
          completeness: row.rollup
            ? {
                percent: row.rollup.percent,
                total: row.rollup.total,
                done: row.rollup.done,
                inProgress: row.rollup.inProgress,
                committed: row.rollup.committed,
              }
            : null,
          health: { level: row.health.level, risk: row.health.risk, watch: row.health.watch, flags: row.health.flags },
          risk: row.risk,
          coverageGap: row.coverageGap,
          keyResults: row.keyResults.map((keyResult) => ({ id: keyResult.id, title: keyResult.title })),
          initiatives: initiativeRows.map((initiative) => ({
            id: initiative.item.id,
            title: initiative.item.title,
            stage: initiative.stage,
            percent: initiative.rollup.percent,
            completed: initiative.stage === 'done',
            warningCount: initiative.warningCount,
            state: initiative.state,
            tone: initiative.tone,
          })),
        }
      })
      return {
        id: period.id,
        name: period.name,
        ...(period.start ? { start: period.start } : {}),
        ...(period.end ? { end: period.end } : {}),
        counts: {
          objectives: own.length,
          unserved: own.filter((row) => row.risk === 'unserved').length,
          atRisk: own.filter((row) => row.risk === 'atRisk').length,
          watch: own.filter((row) => row.risk === 'watch').length,
          onTrack: own.filter((row) => row.risk === 'onTrack').length,
        },
        objectives,
      }
    })

  const covered = okrCoverage(
    objectiveInitiatives(graph, workspace.issueTypes),
    workspace.objectives,
    workspace.edges,
  )
  const boardByItem = new Map(workspace.placements.map((placement) => [placement.itemId, placement.boardId] as const))
  const boardName = new Map(workspace.boards.map((board) => [board.id, board.name] as const))
  const scopedUnserved = covered.unserved.filter((objective) => !options.periodId || objective.periodId === options.periodId)
  const unmapped = covered.unmapped.map((item) => {
    const boardId = boardByItem.get(item.id)
    return {
      id: item.id,
      title: item.title,
      ...(boardId ? { boardId } : {}),
      ...(boardId && boardName.has(boardId) ? { boardName: boardName.get(boardId) } : {}),
    }
  })

  return {
    generatedAt: now,
    now,
    scope: { periodId: options.periodId ?? null },
    periods,
    gaps: {
      unservedObjectives: scopedUnserved.map((objective) => ({
        id: objective.id,
        title: objective.title,
        periodId: objective.periodId,
      })),
      unmappedInitiatives: unmapped,
    },
  }
}
