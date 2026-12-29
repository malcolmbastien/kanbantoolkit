/**
 * A board's flows: the lane trees it carries, named and ordered.
 *
 * The model this replaces stored a workflow as a two-value string on every lane, so a board had
 * exactly one cards tree and the identity of a tree was its *kind*. A flow is now a record —
 * id, board, kind, name, place — and a lane names its flow. That is what lets one board carry
 * Delivery and Support as two independent cards flows while still having exactly one
 * initiatives flow.
 *
 * The rules that decide which flows may be renamed, reordered or removed live here too, for the
 * same reason `canSetParent` and `canMoveCard` do: the store and the control that shows must read
 * one answer, so a button that is offered is a button that works.
 */

import { withFreshCriterionIds } from './exitCriteria'
import { defaultColumns } from './lanes'
import type { Board, BoardBand, BoardFlow, FlowKind, Lane, Placement } from './types'

/** How long a workflow's optional sub-header may be: a line, not an essay. */
export const FLOW_DESCRIPTION_LIMIT = 200

/** A board's flows of one kind, in the order the board shows them. */
export function flowsOf(flows: BoardFlow[], boardId: string, kind: FlowKind): BoardFlow[] {
  return flows.filter((f) => f.boardId === boardId && f.kind === kind).sort((a, b) => a.order - b.order)
}

/** The cards flows of a board, in order. A team board has at least one; a coordination board none. */
export function cardsFlows(flows: BoardFlow[], boardId: string): BoardFlow[] {
  return flowsOf(flows, boardId, 'cards')
}

/** The one initiatives flow of a board. */
export function initiativesFlow(flows: BoardFlow[], boardId: string): BoardFlow | undefined {
  return flowsOf(flows, boardId, 'initiatives')[0]
}

/** The one discovery flow of a board. */
export function discoveryFlow(flows: BoardFlow[], boardId: string): BoardFlow | undefined {
  return flowsOf(flows, boardId, 'discovery')[0]
}

/** The delivery flows of a board: its initiatives flow and its cards flows. */
export function deliveryFlows(flows: BoardFlow[], boardId: string): BoardFlow[] {
  const initiatives = initiativesFlow(flows, boardId)
  return [...(initiatives ? [initiatives] : []), ...cardsFlows(flows, boardId)]
}

/** Is this flow a delivery flow (cards or initiatives)? */
export function isDeliveryFlowKind(kind: FlowKind | undefined): boolean {
  return kind === 'cards' || kind === 'initiatives'
}

/** A flow by id — the only way a lane's tree is identified. */
export function flowOf(flows: BoardFlow[], id: string | undefined): BoardFlow | undefined {
  return id ? flows.find((f) => f.id === id) : undefined
}

/**
 * What kind of tree a lane's flow is.
 *
 * `undefined` for a flow that is not there, rather than a guess: a lane whose flow has gone is a
 * lane the board cannot read, and saying "cards" would make a broken tree look like a working one.
 */
export function kindOf(flows: BoardFlow[], flowId: string | undefined): FlowKind | undefined {
  return flowOf(flows, flowId)?.kind
}

/**
 * Every lane id in a flow — what "this card is in this flow" is checked against.
 *
 * Deliberately not in `lanes.ts`: that file is about the shape of a tree and knows nothing about
 * flows; this one is about which trees a board has.
 */
export function flowLaneIds(lanes: Lane[], flowId: string): Set<string> {
  return new Set(lanes.filter((l) => l.flowId === flowId).map((l) => l.id))
}

/**
 * The colours a workflow wears before someone chooses one. They are the vocabulary's own
 * presets, so the default is already a swatch in the picker.
 */
export const FLOW_DEFAULT_COLORS: Record<'cards' | 'discovery' | BoardBand, string> = {
  cards: '#6366f1',
  discovery: '#f59e0b',
  team: '#10b981',
  program: '#0ea5e9',
  portfolio: '#8b5cf6',
}

/** Whether a stored colour is one of the six-digit hex colours the picker writes. */
export function isFlowColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
}

/** A workflow's colour: its own choice, or the default for its kind and board band. */
export function flowColor(flow: Pick<BoardFlow, 'kind' | 'color'>, band: BoardBand = 'team'): string {
  if (isFlowColor(flow.color)) return flow.color
  if (flow.kind === 'cards') return FLOW_DEFAULT_COLORS.cards
  if (flow.kind === 'discovery') return FLOW_DEFAULT_COLORS.discovery
  return FLOW_DEFAULT_COLORS[band]
}

/**
 * The default heading of a board's initiatives flow. Older workspaces store the shorter model
 * name "Initiatives"; it still reads as the standard heading until somebody names it themselves.
 */
export const INITIATIVES_FLOW_LABEL = 'Initiatives workflow'

/** What a workflow's header calls it: a cards flow's own name, or the initiatives flow's title. */
export function flowTitle(flow: BoardFlow): string {
  if (flow.kind === 'discovery') return flow.name || 'Discovery'
  if (flow.kind !== 'initiatives') return flow.name
  return flow.name && flow.name !== 'Initiatives' ? flow.name : INITIATIVES_FLOW_LABEL
}

/**
 * How a linked workflow names itself in a band header, the link picker or Board settings: its
 * own title plus the kind word. The standard initiatives flow keeps its shorter familiar label.
 */
export function flowLabel(flow: BoardFlow): string {
  if (flow.kind === 'discovery') return 'Discovery flow'
  if (flow.kind === 'initiatives' && flowTitle(flow) === INITIATIVES_FLOW_LABEL) return 'Initiatives flow'
  return `${flowTitle(flow)} workflow`
}

/**
 * The cards flows are the team's own, so they are named freely. A team board may name its
 * initiatives flow too; on a coordination board it keeps the standard heading management reads.
 */
export function canRenameFlow(flows: BoardFlow[], flowId: string, boards: Board[] = []): boolean {
  const flow = flowOf(flows, flowId)
  if (!flow) return false
  if (flow.kind === 'cards') return true
  if (flow.kind === 'discovery') return false
  return boards.find((board) => board.id === flow.boardId)?.band === 'team'
}

/** Cards flows are ordered by the team; the initiatives flow sits where it always has. */
export function canReorderFlow(flows: BoardFlow[], flowId: string): boolean {
  return flowOf(flows, flowId)?.kind === 'cards'
}

/**
 * A cards flow can go only if the board keeps one, and only if no card is in it.
 *
 * Removing a flow with work in it would have to either delete the cards or invent a home for
 * them, and both are decisions a person must make explicitly: move or discard the cards first.
 */
export function canRemoveFlow(flows: BoardFlow[], flowId: string, lanes: Lane[], placements: Placement[]): boolean {
  const flow = flowOf(flows, flowId)
  if (!flow || flow.kind !== 'cards') return false
  if (cardsFlows(flows, flow.boardId).length <= 1) return false
  const laneIds = flowLaneIds(lanes, flowId)
  return !placements.some((p) => laneIds.has(p.laneId))
}

/**
 * The name a new cards flow takes: "Cards Workflow 1" on a board whose flows were all named
 * something else, and "Cards Workflow 2", "Cards Workflow 3" after the built-in "Cards" flow.
 */
export function nextFlowName(flows: BoardFlow[], boardId: string): string {
  const taken = new Set(cardsFlows(flows, boardId).map((f) => f.name.trim().toLowerCase()))
  let n = taken.has('cards') ? 2 : 1
  while (taken.has(`cards workflow ${n}`)) n += 1
  return `Cards Workflow ${n}`
}

/**
 * Copy a cards flow: its columns and its description, never its cards.
 *
 * The copy is an empty flow — `placements` are not touched, so the work stays in the source —
 * and every lane gets a fresh id so editing one tree cannot change the other. Its name is the
 * source's with "Copy" appended, then a number if that name is already taken.
 */
export function copyCardsFlow(
  flow: BoardFlow,
  flows: BoardFlow[],
  lanes: Lane[],
  uid: () => string,
): { flow: BoardFlow; lanes: Lane[] } | undefined {
  if (flow.kind !== 'cards') return undefined
  const source = lanes.filter((lane) => lane.flowId === flow.id)
  // A flow without its structural root is not a design this can copy.
  if (!source.some((lane) => lane.parentId === null)) return undefined

  const idOf = new Map(source.map((lane) => [lane.id, uid()] as const))
  const copyId = uid()
  const taken = new Set(cardsFlows(flows, flow.boardId).map((f) => f.name.trim().toLowerCase()))
  let name = `${flow.name} Copy`
  let n = 2
  while (taken.has(name.toLowerCase())) name = `${flow.name} Copy ${n++}`

  return {
    flow: {
      ...flow,
      id: copyId,
      name,
      order: cardsFlows(flows, flow.boardId).length,
    },
    lanes: source.map((lane) =>
      withFreshCriterionIds(
        {
          ...lane,
          id: idOf.get(lane.id)!,
          flowId: copyId,
          parentId: lane.parentId ? idOf.get(lane.parentId) ?? null : null,
        },
        uid,
      ),
    ),
  }
}


/**
 * The standard discovery flow every Team and Program board owns: one root and three fixed
 * stages. Templates never carry it — it is board infrastructure, like the initiatives flow.
 */
export function createDiscoveryFlow(
  boardId: string,
  uid: () => string,
): { flow: BoardFlow; root: Lane; lanes: Lane[] } {
  const flow: BoardFlow = { id: uid(), boardId, kind: 'discovery', name: 'Discovery', order: -1 }
  const root: Lane = { id: uid(), boardId, parentId: null, order: 0, name: '', orientation: 'columns', flowId: flow.id }
  const lanes = defaultColumns(boardId, root.id, flow.id, uid, 'discovery')
  return { flow, root, lanes: [root, ...lanes] }
}
