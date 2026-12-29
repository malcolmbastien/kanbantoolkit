/**
 * The Program board's Flow overview: one high-level reading per linked workflow.
 *
 * A Program board does not carry a cards flow of its own. It links workflows from the boards
 * beneath it — a team's cards or initiatives flow, or another coordination board's initiatives
 * flow — and Flow answers how those workflows are running without copying the team board's
 * detailed charts. Each linked workflow is read separately from its own work and its own moves:
 * nothing is summed across workflows, because two teams' throughput is not one team's.
 *
 * Cards workflows use the same readings as a team board's Flow header. Initiatives workflows use
 * the delivery clocks the Planning view reads — commitment when the first leaf leaves Backlog,
 * delivery when the last leaf reaches Done — so an archived completed initiative keeps its place
 * in history. Both are derived from recorded moves and existing placements; nothing is stored.
 */

import { isInitiativeItem } from './board'
import type { Graph } from './derive'
import { effectiveStage } from './lanes'
import {
  blockedSpans,
  deliveredSince,
  flowRecordFromMoves,
  flowSummary,
  type FlowRecord,
  type SampleStats,
  type StageMove,
} from './metrics'
import {
  planningDelivered,
  planningDeliveryStats,
  planningInitiatives,
  planningRecords,
} from './initiativePlanning'
import type { Board, BoardFlow, IssueType } from './types'

const DAY_MS = 86_400_000

/** One workflow a Program board links, with the board that owns it. */
export interface ProgramLinkedWorkflow {
  board: Board
  flow: BoardFlow
}

/** A linked workflow in link order, ignoring retired owners and links whose workflow is gone. */
export function programLinkedWorkflows(
  boards: Board[],
  flows: BoardFlow[],
  boardId: string,
): ProgramLinkedWorkflow[] {
  const parent = boards.find((board) => board.id === boardId)
  if (!parent || parent.band !== 'program') return []
  return (parent.linkedWorkflows ?? []).flatMap((link) => {
    const board = boards.find((candidate) => candidate.id === link.boardId)
    const flow = flows.find((candidate) => candidate.id === link.flowId && candidate.boardId === link.boardId)
    if (!board || board.archived || !flow || flow.kind === 'discovery') return []
    return [{ board, flow }]
  })
}

/** One blocked/unblocked log fact, as flow efficiency reads it. */
export interface BlockFact {
  id: string
  at: number
  kind: string
}

/**
 * The cards records a cards workflow reads: cards placed on its owner's board in its lanes,
 * archived cards included so a delivered card filed away stays in the sample. Initiatives never
 * belong to a cards workflow, and another flow's cards stay out even on the same board.
 */
export function cardsFlowRecords(
  flow: BoardFlow,
  graph: Graph,
  issueTypes: IssueType[],
  movesByItem: ReadonlyMap<string, readonly StageMove[]>,
  blockedByItem: ReadonlyMap<string, readonly BlockFact[]>,
): FlowRecord[] {
  if (flow.kind !== 'cards') return []
  const flowLanes = new Set(graph.lanes.filter((lane) => lane.flowId === flow.id).map((lane) => lane.id))
  const itemById = new Map(graph.items.map((item) => [item.id, item]))
  const seen = new Set<string>()
  const out: FlowRecord[] = []
  for (const placement of graph.placements) {
    if (placement.boardId !== flow.boardId || !flowLanes.has(placement.laneId) || seen.has(placement.itemId)) continue
    const item = itemById.get(placement.itemId)
    if (!item || isInitiativeItem(item, issueTypes)) continue
    seen.add(placement.itemId)
    const moves = movesByItem.get(item.id) ?? []
    const blocked = blockedSpans(blockedByItem.get(item.id) ?? [], item.createdAt)
    out.push(
      flowRecordFromMoves(
        item,
        effectiveStage(graph.lanes, placement.laneId),
        [...moves],
        blocked,
      ),
    )
  }
  return out
}

/** The five readings a linked cards workflow shows in the Program Flow overview. */
export interface ProgramCardsFlowSummary {
  cards: number
  inFlight: number
  /** Cards delivered inside the selected window. */
  delivered: number
  lead: SampleStats
  cycle: SampleStats
  flowEfficiency: { n: number; median?: number }
}

/** Cards delivered in the window carry the time samples; in flight and card count are as of now. */
export function cardsFlowSummary(
  records: FlowRecord[],
  now: number,
  since: number | undefined,
): ProgramCardsFlowSummary {
  const summary = flowSummary(records, now, since)
  return {
    cards: records.length,
    inFlight: summary.inFlight,
    delivered: deliveredSince(records, since).length,
    lead: summary.lead,
    cycle: summary.cycle,
    flowEfficiency: summary.flowEfficiency,
  }
}

/** The five readings a linked initiatives workflow shows in the Program Flow overview. */
export interface ProgramInitiativesFlowSummary {
  initiatives: number
  open: number
  inBacklog: number
  delivered: number
  deliveryTime: SampleStats
  oldestOpen?: { title: string; days: number }
  /** False until move history is available, so commitment can be read honestly. */
  historyReady: boolean
}

/**
 * An initiatives workflow's delivery over the same window, read with the Planning rules.
 *
 * The roots are the ones placed on the owning board, archived completed ones included and nested
 * initiatives folded into their parent, so one outcome is not counted twice. A live open
 * initiative is counted in Open once committed, or In Backlog while uncommitted. Delivery time is
 * commitment to the last leaf reaching Done; a discarded branch never counts.
 */
export function initiativesFlowSummary(
  graph: Graph,
  boardId: string,
  issueTypes: IssueType[],
  movesByItem: ReadonlyMap<string, readonly StageMove[]> | undefined,
  now: number,
  since: number | undefined,
): ProgramInitiativesFlowSummary {
  const roots = planningInitiatives(graph, boardId, issueTypes)
  const records = planningRecords(roots, graph, boardId, movesByItem)
  const delivered = planningDelivered(records, since)
  const deliveryTime = planningDeliveryStats(records, since)
  const openRecords = records.filter((record) => !record.archived && record.stage !== 'done')
  const committedOpen = openRecords.filter((record) => record.stage !== 'backlog')
  const backlogOpen = openRecords.filter((record) => record.stage === 'backlog')
  const oldest = committedOpen.reduce<{ title: string; days: number } | undefined>((found, record) => {
    const days = Math.max(0, (now - record.createdAt) / DAY_MS)
    return !found || days > found.days ? { title: record.title, days } : found
  }, undefined)
  return {
    initiatives: roots.length,
    open: committedOpen.length,
    inBacklog: backlogOpen.length,
    delivered: delivered.length,
    deliveryTime,
    ...(oldest ? { oldestOpen: oldest } : {}),
    historyReady: movesByItem !== undefined,
  }
}
