/**
 * Commitment: the one board-local crossing from a discovery option to a delivery flow.
 *
 * The rule is pure so the drawer, the drag-free commit action and the workspace API ask the same
 * question and write the same answer. One option keeps its identity and its placement; only the
 * placement's lane (and, for an Initiatives destination, the reserved Initiative type) changes.
 */

import { initiativeTypeId, isInitiativeItem } from './board'
import { exitCriteriaBlock } from './exitCriteria'
import { deliveryFlows, initiativesFlow, kindOf } from './flows'
import { childrenOf, effectiveStage, leafLanes, nextRank, rootLane, movesBackward } from './lanes'
import { movedEntry, wipBreach } from './move'
import type { Board, BoardFlow, IssueType, Item, ItemLogEntry, Lane, Placement } from './types'

export interface CommitSlice {
  items: Item[]
  boards: Board[]
  placements: Placement[]
  lanes: Lane[]
  flows: BoardFlow[]
  issueTypes: IssueType[]
}

export interface CommitContext {
  at: number
  by?: string
  via?: string
  id: () => string
}

export interface CommitInput {
  itemId: string
  boardId: string
  /** The delivery flow of the same board to enter. Optional only when the board has one target. */
  targetFlowId?: string
  /** The reason a justify-policy destination asked for. */
  reason?: string
}

export type CommitRefusal =
  | { code: 'not_found'; message: string }
  | { code: 'not_ready'; message: string }
  | { code: 'wrong_workflow'; message: string }
  | { code: 'no_target'; message: string }
  | { code: 'exit_criteria_open'; message: string; details: { laneId: string; laneName: string; remaining: number } }
  | { code: 'wip_blocked'; message: string; details: { laneId: string; laneName: string; limit: number } }

export type CommitOutcome =
  | {
      kind: 'committed'
      item: Item
      placement: Placement
      fromLaneId: string
      toLaneId: string
      targetFlow: BoardFlow
      oldTypeName?: string
      justified: boolean
    }
  | { kind: 'held'; code: 'wip_justify'; message: string; laneId: string; laneName: string; limit: number }
  | { kind: 'refused'; refusal: CommitRefusal }

/** The delivery flows an option on this board may commit to. Program boards have one route. */
export function commitTargets(flows: BoardFlow[], board: Board | undefined): BoardFlow[] {
  if (!board) return []
  if (board.band === 'program') {
    const initiatives = initiativesFlow(flows, board.id)
    return initiatives ? [initiatives] : []
  }
  if (board.band !== 'team') return []
  return deliveryFlows(flows, board.id)
}

function committedCell(flow: BoardFlow, lanes: Lane[]): Lane | undefined {
  const root = rootLane(lanes, flow.id)
  if (!root) return undefined
  const column = childrenOf(lanes, root.id).find((lane) => lane.stage === 'committed')
  if (!column) return undefined
  const leaves = leafLanes(lanes, flow.id).filter((lane) => {
    let cur: Lane | undefined = lane
    let hops = 0
    while (cur && cur.parentId && hops < 20) {
      if (cur.stage === 'committed') return true
      cur = lanes.find((entry) => entry.id === cur!.parentId)
      hops += 1
    }
    return cur?.stage === 'committed'
  })
  return leaves[0]
}

export function canCommitOption(slice: CommitSlice, itemId: string, boardId: string, targetFlowId?: string): boolean {
  return planCommit(slice, { itemId, boardId, targetFlowId }).kind !== 'refused'
}

type Plan = {
  item: Item
  placement: Placement
  fromLane: Lane
  toLane: Lane
  targetFlow: BoardFlow
  oldTypeName?: string
}

type Planned = { kind: 'planned'; plan: Plan } | { kind: 'refused'; refusal: CommitRefusal } | { kind: 'held'; result: Extract<CommitOutcome, { kind: 'held' }> }

function planCommit(slice: CommitSlice, input: CommitInput): Planned {
  const item = slice.items.find((entry) => entry.id === input.itemId)
  if (!item) return { kind: 'refused', refusal: { code: 'not_found', message: 'no such item' } }
  if (item.archived) return { kind: 'refused', refusal: { code: 'wrong_workflow', message: 'a filed item cannot be committed; restore it first' } }
  const board = slice.boards.find((entry) => entry.id === input.boardId)
  if (!board) return { kind: 'refused', refusal: { code: 'not_found', message: 'no such board' } }
  const placement = slice.placements.find((entry) => entry.itemId === input.itemId && entry.boardId === input.boardId)
  if (!placement) return { kind: 'refused', refusal: { code: 'not_found', message: 'this option is not on this board' } }
  const fromLane = slice.lanes.find((entry) => entry.id === placement.laneId)
  if (!fromLane) return { kind: 'refused', refusal: { code: 'not_found', message: 'this option’s cell is not on this board' } }
  if (kindOf(slice.flows, fromLane.flowId) !== 'discovery') {
    return { kind: 'refused', refusal: { code: 'wrong_workflow', message: 'only a discovery option can be committed' } }
  }
  if (effectiveStage(slice.lanes, fromLane.id) !== 'readyToCommit') {
    return { kind: 'refused', refusal: { code: 'not_ready', message: 'move the option to Ready to commit before committing it' } }
  }

  const targets = commitTargets(slice.flows, board)
  const targetFlow = input.targetFlowId
    ? targets.find((flow) => flow.id === input.targetFlowId)
    : targets.length === 1
      ? targets[0]
      : undefined
  if (!targetFlow) {
    return {
      kind: 'refused',
      refusal: {
        code: 'no_target',
        message: input.targetFlowId ? 'that flow is not a delivery destination on this board' : 'choose a delivery flow to commit into',
      },
    }
  }
  const targetKind = targetFlow.kind
  if (targetKind !== 'cards' && targetKind !== 'initiatives') {
    return { kind: 'refused', refusal: { code: 'wrong_workflow', message: 'commit into a delivery flow' } }
  }
  if (targetKind === 'initiatives' && isInitiativeItem(item, slice.issueTypes)) {
    return { kind: 'refused', refusal: { code: 'wrong_workflow', message: 'this option is already an initiative' } }
  }
  if (targetKind === 'initiatives' && !initiativeTypeId(slice.issueTypes)) {
    return { kind: 'refused', refusal: { code: 'not_found', message: 'this workspace has no Initiative type' } }
  }

  const toLane = committedCell(targetFlow, slice.lanes)
  if (!toLane) return { kind: 'refused', refusal: { code: 'wrong_workflow', message: 'the chosen delivery flow has no Committed cell' } }

  if (!movesBackward(slice.lanes, fromLane.id, toLane.id)) {
    const blocked = exitCriteriaBlock(item, slice.lanes, fromLane.id, toLane.id)
    if (blocked) {
      return {
        kind: 'refused',
        refusal: {
          code: 'exit_criteria_open',
          message: blocked.message,
          details: { laneId: blocked.laneId, laneName: blocked.laneName, remaining: blocked.remaining },
        },
      }
    }
  }

  // The board's WIP policy governs cards flows; an initiatives section remains warning-only.
  if (targetKind === 'cards') {
    const mode = board.wipEnforcement ?? 'visualize'
    if (mode !== 'visualize') {
      const breached = wipBreach(slice.lanes, slice.placements, board.id, toLane.id, fromLane.id)
      if (breached) {
        const laneName = breached.name || 'that lane'
        const limit = breached.wipLimit ?? 0
        if (mode === 'block') {
          return {
            kind: 'refused',
            refusal: {
              code: 'wip_blocked',
              message: `${laneName} is at its limit of ${limit}.`,
              details: { laneId: breached.id, laneName, limit },
            },
          }
        }
        if (input.reason === undefined) {
          return {
            kind: 'held',
            result: {
              kind: 'held',
              code: 'wip_justify',
              message: `${laneName} is at its limit of ${limit}, so a reason is needed to commit into it.`,
              laneId: breached.id,
              laneName,
              limit,
            },
          }
        }
      }
    }
  }

  const oldTypeName =
    targetKind === 'initiatives'
      ? slice.issueTypes.find((type) => type.id === item.typeId)?.name ?? 'None'
      : undefined
  return { kind: 'planned', plan: { item, placement, fromLane, toLane, targetFlow, oldTypeName } }
}

export function commitOption(slice: CommitSlice, input: CommitInput, context: CommitContext): CommitOutcome {
  const planned = planCommit(slice, input)
  if (planned.kind === 'refused') return planned
  if (planned.kind === 'held') return planned.result
  const { plan } = planned
  const { item, placement, fromLane, toLane, targetFlow, oldTypeName } = plan

  const placements = slice.placements.map((entry) =>
    entry.id === placement.id
      ? { ...entry, laneId: toLane.id, laneEnteredAt: context.at, rank: nextRank(slice.placements, toLane.id) }
      : entry,
  )
  const moved = movedEntry(slice.lanes, input.boardId, fromLane.id, toLane.id, context, slice.flows)
  const log: ItemLogEntry[] = [...(item.log ?? [])]
  if (input.reason) {
    log.push({ id: context.id(), at: context.at, kind: 'limit', note: input.reason, ...(context.by ? { by: context.by } : {}) })
  }
  let next: Item = { ...item, updatedAt: context.at, ...(input.reason ? { lastMoveReason: input.reason } : {}) }
  if (targetFlow.kind === 'initiatives') {
    const initiativeType = initiativeTypeId(slice.issueTypes)!
    log.push({
      id: context.id(),
      at: context.at,
      kind: 'edited',
      note: `Converted from a card (was ${oldTypeName})`,
      ...(context.by ? { by: context.by } : {}),
      ...(context.via ? { via: context.via } : {}),
    })
    next = { ...next, typeId: initiativeType, initiativeCategoryId: undefined }
  }
  log.push(moved)
  next = { ...next, log }
  return {
    kind: 'committed',
    item: next,
    placement: placements.find((entry) => entry.id === placement.id)!,
    fromLaneId: fromLane.id,
    toLaneId: toLane.id,
    targetFlow,
    ...(oldTypeName ? { oldTypeName } : {}),
    justified: Boolean(input.reason),
  }
}
