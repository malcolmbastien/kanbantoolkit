import { MAX_CRITERION_TEXT, MAX_EXIT_CRITERIA } from '../../src/domain/exitCriteria.ts'
import { STAGES, defaultColumns, leavesUnder, splitLaneNodes } from '../../src/domain/lanes.ts'
import type { Board, BoardFlow, ExitCriterion, IssueType, Lane, LaneKind, Stage, Tag, User } from '../../src/domain/types.ts'
import { count, warn, type Report } from './report.ts'
import type { KzCard, KzColumn, KzExport, KzStructure, KzWorkflow } from './types.ts'

/**
 * Kanbanize boards, workflows, lanes and columns as the Toolkit's boards, flows and lane trees.
 *
 * Every Kanbanize lane of a card workflow becomes a cards flow of its own, so a column appears once
 * per lane: the cell `kz-col-<column>-<lane>`. A section maps to a typed column; a section with one
 * column keeps the typed column as that column's cell, a section with more is split into its columns,
 * and a column with child columns is split again. Ready to Archive sits under Done, after the Done
 * columns. Ids are the stable `kz-…` ids of the migration, so a second run gives the same structure.
 */

export interface Structure {
  boards: Board[]
  flows: BoardFlow[]
  lanes: Lane[]
  issueTypes: IssueType[]
  users: User[]
  /**
   * The cell a card goes to. A lane that is gone falls back to the workflow's first lane
   * (`substituted: 'lane'`); a column that is gone to the first cell of Done for an archived card and
   * of Backlog otherwise (`substituted: 'column'`, which wins when both are gone). A card of the
   * initiatives workflow goes to the typed column of its section. A card whose workflow is gone or was
   * not converted goes to the board's first cards flow, Done or Backlog as above, `substituted:
   * 'column'`. Every converted board has a cards flow, so `undefined` means only that the card's board
   * was not converted. Counting substitutions is the caller's business.
   */
  cellFor(card: KzCard): { laneId: string; boardId: string; substituted?: 'lane' | 'column' } | undefined
  /** Whether this workflow became its board's initiatives flow. */
  isInitiativeFlow(workflowId: number): boolean
}

const SECTION_STAGE: Record<number, Stage> = { 1: 'backlog', 2: 'notStarted', 3: 'inProgress', 4: 'done', 5: 'done' }
const DEFAULT_COLOR = '#64748b'
const INITIATIVE_TYPE: IssueType = { id: 'kz-type-initiative', name: 'Initiative', color: '#6366f1' }

const boardId = (id: number) => `kz-board-${id}`

/** The ids of one flow's spine. `key` is `<workflow>-<lane>`, `init-<board>` for an empty initiatives flow, `cards-<board>` for an empty cards flow. */
function flowIds(key: string) {
  return {
    flow: `kz-flow-${key}`,
    root: `kz-root-${key}`,
    stage: (stage: Stage) => `kz-stage-${key}-${stage}`,
  }
}

/** A `uid` for the domain's helpers that hands out the stable ids given, in order. */
function idQueue(ids: string[]): () => string {
  let next = 0
  return () => {
    if (next >= ids.length) throw new Error('More lanes asked for than ids planned')
    return ids[next++]!
  }
}

function hex(color: string): string {
  const bare = color.replace(/^#/, '')
  return /^[0-9a-f]{6}$/i.test(bare) ? `#${bare.toLowerCase()}` : DEFAULT_COLOR
}

/** What one flow needs to answer `cellFor`. */
interface FlowInfo {
  flowId: string
  stageIds: Record<Stage, string>
  /** The first leaf under each typed column. */
  firstLeaf: Record<Stage, string>
}

/** What `cellFor` needs about one converted workflow. */
interface WorkflowInfo {
  board: string
  laneIds: number[]
  columns: Map<number, KzColumn>
  /** For a cards workflow, keyed by Kanbanize lane id. */
  flows: Map<number, FlowInfo>
  /** Set for the initiatives workflow. */
  initiatives?: FlowInfo
}

/** The planned content of one column's lane, the same for every Kanbanize lane except the ids. */
interface ColumnPlan {
  fields: Partial<Lane>
  criteria: { itemId: number; text: string }[]
}

// ---- workflows -----------------------------------------------------------------------------------

/**
 * A workflow's lanes in display order: `top_lanes` first, then any lane of the workflow the list does
 * not name, in the reader's order, so a lane is never lost for want of a mention.
 */
function lanesOf(structure: KzStructure, workflow: KzWorkflow): number[] {
  const listed = [...new Set(workflow.topLaneIds)]
  const rest = structure.lanes.filter((l) => l.workflowId === workflow.id && !listed.includes(l.id)).map((l) => l.id)
  return [...listed, ...rest]
}

/**
 * The initiatives workflow: of the type 1 workflows, an enabled one before a disabled one; within
 * that, the one with the most cards that have a child, the smallest position on a tie, then the first
 * in board order (the sort is stable).
 */
function chooseInitiatives(candidates: KzWorkflow[], cards: KzCard[]): KzWorkflow | undefined {
  const parents = (w: KzWorkflow) => cards.filter((c) => c.workflowId === w.id && c.linkedCards.some((l) => l.type === 'child')).length
  return candidates
    .filter((w) => w.type === 1)
    .map((w) => ({ w, n: parents(w) }))
    .sort((a, b) => Number(b.w.isEnabled) - Number(a.w.isEnabled) || b.n - a.n || a.w.position - b.w.position)[0]?.w
}

// ---- columns of one cards workflow ---------------------------------------------------------------

function kindOfFlowType(flowType: number): LaneKind | undefined {
  return flowType === 1 ? 'activity' : flowType === 2 ? 'queue' : undefined
}

/** Name, description, limit, kind and criteria of each column, worked out once per workflow. */
function planColumns(structure: KzStructure, columns: KzColumn[], laneCount: number, report: Report): Map<number, ColumnPlan> {
  const items = new Map(structure.checklistItems.map((i) => [i.id, i]))
  const plans = new Map<number, ColumnPlan>()
  for (const column of columns) {
    const notes = column.description ? [column.description] : []
    const fields: Partial<Lane> = { name: column.name }
    if (column.limit !== null) {
      // A Kanbanize column limit counts the cards of every lane, so it is a cell's own only when there is one lane.
      if (laneCount === 1) fields.wipLimit = column.limit
      else {
        notes.push(`Limit in Kanbanize: ${column.limit} über alle Lanes`)
        count(report, 'limit_ueber_lanes')
      }
    }
    if (notes.length > 0) fields.description = notes.join('\n\n')
    const kind = kindOfFlowType(column.flowType)
    if (kind) fields.kind = kind

    const criteria: { itemId: number; text: string }[] = []
    for (const itemId of column.checklistItemIds) {
      const item = items.get(itemId)
      if (!item) {
        warn(report, 'kriterium_fehlt', String(itemId), `Spalte ${column.id}`)
        continue
      }
      if (item.text.length > MAX_CRITERION_TEXT) warn(report, 'kriterium_gekuerzt', String(itemId))
      criteria.push({ itemId, text: item.text.slice(0, MAX_CRITERION_TEXT) })
    }
    if (criteria.length > MAX_EXIT_CRITERIA) {
      warn(report, 'kriterien_ueber_grenze', String(column.id), String(criteria.length))
      criteria.length = MAX_EXIT_CRITERIA
    }
    plans.set(column.id, { fields, criteria })
  }
  return plans
}

/** A column's fields in one Kanbanize lane: the plan, with the criterion ids of that lane. */
function fieldsIn(plan: ColumnPlan, laneId: number): Partial<Lane> {
  if (plan.criteria.length === 0) return plan.fields
  const exitCriteria: ExitCriterion[] = plan.criteria.map((c) => ({ id: `kz-crit-${c.itemId}-${laneId}`, text: c.text }))
  return { ...plan.fields, exitCriteria }
}

/**
 * The column tree of a workflow: top-level columns per typed column, and each column's children, in
 * display order. `columns` come from the reader already in that order (by section, then
 * `section_columns`); children follow `child_columns` of their parent, and a child the list does not
 * name comes after the named ones, in the reader's order. Nothing here sorts by id.
 */
function columnTree(columns: KzColumn[], childColumnIds: Record<number, number[]>, report: Report) {
  const ids = new Set(columns.map((c) => c.id))
  const children = new Map<number, KzColumn[]>()
  for (const column of columns) {
    if (column.parentColumnId === null || !ids.has(column.parentColumnId)) continue
    children.set(column.parentColumnId, [...(children.get(column.parentColumnId) ?? []), column])
  }
  for (const [parent, kids] of children) {
    const order = childColumnIds[parent] ?? []
    const rank = (c: KzColumn) => (order.includes(c.id) ? order.indexOf(c.id) : Number.MAX_SAFE_INTEGER)
    children.set(parent, kids.sort((a, b) => rank(a) - rank(b))) // stable: unnamed ones keep the reader's order
  }

  const tops = new Map<Stage, KzColumn[]>(STAGES.map((s) => [s, []]))
  // Sections first (the reader's order already is), so Ready to Archive (5) follows the Done columns (4).
  const topLevel = columns.filter((c) => c.parentColumnId === null || !ids.has(c.parentColumnId)).sort((a, b) => a.section - b.section)
  for (const column of topLevel) {
    const stage = SECTION_STAGE[column.section]
    if (!stage) {
      warn(report, 'spalte_ohne_abschnitt', String(column.id), String(column.section))
      continue
    }
    tops.get(stage)!.push(column)
  }
  const descendants = (column: KzColumn): number =>
    (children.get(column.id) ?? []).reduce((n, kid) => n + 1 + descendants(kid), 0)
  return { tops, children: (column: KzColumn) => children.get(column.id) ?? [], descendants }
}

/** Root and four typed columns, built by the domain's own helper with the stable ids. */
function spine(board: string, key: string): Lane[] {
  const ids = flowIds(key)
  const root: Lane = { id: ids.root, boardId: board, parentId: null, order: 0, name: '', orientation: 'columns', flowId: ids.flow }
  return [root, ...defaultColumns(board, ids.root, ids.flow, idQueue(STAGES.map(ids.stage)))]
}

function flowInfo(lanes: Lane[], key: string): FlowInfo {
  const ids = flowIds(key)
  const stageIds = Object.fromEntries(STAGES.map((s) => [s, ids.stage(s)])) as Record<Stage, string>
  const firstLeaf = Object.fromEntries(STAGES.map((s) => [s, leavesUnder(lanes, ids.stage(s))[0]!.id])) as Record<Stage, string>
  return { flowId: ids.flow, stageIds, firstLeaf }
}

/**
 * The lane tree of one cards flow (a workflow crossed with one of its lanes). Splits go through
 * `splitLaneNodes`, as when the app splits a column, so the cells sit side by side in board order.
 */
function cardsFlowLanes(
  board: string,
  workflow: KzWorkflow,
  laneId: number,
  tree: ReturnType<typeof columnTree>,
  plans: Map<number, ColumnPlan>,
  cellOf: Map<string, string>,
): Lane[] {
  const key = `${workflow.id}-${laneId}`
  const ids = flowIds(key)
  const cellId = (column: KzColumn) => `kz-col-${column.id}-${laneId}`
  const cells = new Map<number, string>() // column id → the lane that stands for it in this flow
  let lanes = spine(board, key)

  const split = (parentId: string, columns: KzColumn[]) => {
    const { nodes, created } = splitLaneNodes(lanes, parentId, 'columns', idQueue(columns.map(cellId)), columns.length)
    const byId = new Map(columns.map((c) => [cellId(c), c]))
    const createdIds = new Set(created.map((c) => c.id))
    lanes = nodes.map((n) => (createdIds.has(n.id) ? { ...n, boardId: board, flowId: ids.flow, ...fieldsIn(plans.get(byId.get(n.id)!.id)!, laneId) } : n))
    for (const column of columns) {
      cells.set(column.id, cellId(column))
      const kids = tree.children(column)
      if (kids.length > 0) split(cellId(column), kids)
    }
  }

  for (const stage of STAGES) {
    const tops = tree.tops.get(stage)!
    const total = tops.reduce((n, c) => n + 1 + tree.descendants(c), 0)
    if (total === 0) continue
    if (total === 1) {
      // One column in the section: the typed column is its cell.
      const fields = fieldsIn(plans.get(tops[0]!.id)!, laneId)
      lanes = lanes.map((l) => (l.id === ids.stage(stage) ? { ...l, ...fields } : l))
      cells.set(tops[0]!.id, ids.stage(stage))
    } else split(ids.stage(stage), tops)
  }

  // A card sits in a leaf; one listed in a parent column goes to the parent's first leaf.
  for (const [columnId, id] of cells) cellOf.set(`${columnId}:${laneId}`, leavesUnder(lanes, id)[0]!.id)
  return lanes
}

// ---- vocabulary ----------------------------------------------------------------------------------

function issueTypes(exp: KzExport, report: Report): IssueType[] {
  const types = exp.cardTypes.map((t): IssueType => {
    // The name Initiative is what makes an item an initiative; a card type of that name would make it one.
    const reserved = t.name === INITIATIVE_TYPE.name
    if (reserved) warn(report, 'kartentyp_name_reserviert', String(t.id))
    return { id: `kz-type-${t.id}`, name: reserved ? `${t.name} (Kanbanize)` : t.name, color: hex(t.color) }
  })
  return [...types, INITIATIVE_TYPE]
}

function boardTags(exp: KzExport, kzBoardId: number): Tag[] {
  const tags = exp.tags.map((t): Tag => ({ id: `kz-tag-${kzBoardId}-${t.id}`, name: t.label, color: hex(t.color) }))
  // The sticker catalogue is not in the export: a sticker is known only by the cards that carry it.
  const stickers = [...new Set(exp.cards.filter((c) => c.boardId === kzBoardId).flatMap((c) => c.stickers.map((s) => s.stickerId)))]
    .sort((a, b) => a - b)
    .map((id): Tag => ({ id: `kz-sticker-${kzBoardId}-${id}`, name: `Sticker ${id}`, color: DEFAULT_COLOR }))
  return [...tags, ...stickers]
}

function users(exp: KzExport): User[] {
  return exp.users.map((u) => ({ id: `kz-user-${u.id}`, name: u.realName || u.username }))
}

// ---- entry point ---------------------------------------------------------------------------------

/** The structure of the boards `boardIds`, in that order. Counts what it cannot carry in `report`. */
export function convertStructure(exp: KzExport, boardIds: number[], report: Report): Structure {
  const boards: Board[] = []
  const flows: BoardFlow[] = []
  const lanes: Lane[] = []
  const workflows = new Map<number, WorkflowInfo>()
  const initiativeWorkflows = new Set<number>()
  const cellOf = new Map<string, string>()
  const converted = new Set<number>()
  /** The first cards flow of each converted board, in display order: where a card with no workflow of its own goes. */
  const firstCardsFlow = new Map<number, FlowInfo>()

  for (const kzBoardId of new Set(boardIds)) {
    const structure = exp.structures.get(kzBoardId)
    if (!structure) {
      warn(report, 'board_fehlt', String(kzBoardId))
      continue
    }
    converted.add(kzBoardId)
    const board = boardId(kzBoardId)
    const kzBoard = exp.boards.find((b) => b.id === kzBoardId)
    boards.push({
      id: board,
      name: kzBoard?.name ?? structure.name,
      band: 'team',
      description: kzBoard?.description ?? structure.description,
      wipEnforcement: structure.allowExceeding ? 'visualize' : 'block',
      tags: boardTags(exp, kzBoardId),
    })
    if (structure.cellLimits.length > 0) count(report, 'nicht_uebernommen_zellenlimits', structure.cellLimits.length)
    if (structure.laneSectionLimitCount > 0) count(report, 'nicht_uebernommen_lane_abschnittslimits', structure.laneSectionLimitCount)
    if (structure.mergedAreas.length > 0) count(report, 'nicht_uebernommen_zusammengelegte_bereiche', structure.mergedAreas.length)

    // A disabled workflow is carried only for the cards in it.
    // Workflows come from the reader in board order (`workflow_order`, then the ones it does not name).
    const kept = structure.workflows.filter((w) => {
      if (w.isEnabled || exp.cards.some((c) => c.workflowId === w.id)) return true
      count(report, 'workflows_deaktiviert_leer')
      return false
    })
    const initiatives = chooseInitiatives(kept, exp.cards)
    let order = 0
    for (const workflow of kept) {
      if (workflow === initiatives) continue // built below, after the cards flows
      const laneIds = lanesOf(structure, workflow)
      const columns = structure.columns.filter((c) => c.workflowId === workflow.id)
      const info: WorkflowInfo = { board, laneIds, columns: new Map(columns.map((c) => [c.id, c])), flows: new Map() }
      if (laneIds.length === 0) {
        warn(report, 'workflow_ohne_lane', String(workflow.id))
        continue
      }
      const tree = columnTree(columns, structure.childColumnIds, report)
      const plans = planColumns(structure, columns, laneIds.length, report)
      for (const laneId of laneIds) {
        const lane = structure.lanes.find((l) => l.id === laneId)
        const name = laneIds.length > 1 ? `${workflow.name} · ${lane?.name ?? laneId}` : workflow.name
        const key = `${workflow.id}-${laneId}`
        const flowLanes = cardsFlowLanes(board, workflow, laneId, tree, plans, cellOf)
        flows.push({ id: flowIds(key).flow, boardId: board, kind: 'cards', name: workflow.isEnabled ? name : `${name} (deaktiviert)`, order: order++ })
        lanes.push(...flowLanes)
        info.flows.set(laneId, flowInfo(flowLanes, key))
        if (!firstCardsFlow.has(kzBoardId)) firstCardsFlow.set(kzBoardId, info.flows.get(laneId)!)
      }
      workflows.set(workflow.id, info)
    }

    // A board needs a cards flow; one whose workflows gave none gets an empty one, as the app names it.
    if (!firstCardsFlow.has(kzBoardId)) {
      const key = `cards-${kzBoardId}`
      const emptyLanes = spine(board, key)
      flows.push({ id: flowIds(key).flow, boardId: board, kind: 'cards', name: 'Cards', order: 0 })
      lanes.push(...emptyLanes)
      firstCardsFlow.set(kzBoardId, flowInfo(emptyLanes, key))
      count(report, 'board_ohne_kartenablauf')
      warn(report, 'board_ohne_kartenablauf', String(kzBoardId))
    }

    // The initiatives flow keeps only the four typed columns; a board without one gets an empty one.
    const initLanes = initiatives ? lanesOf(structure, initiatives) : []
    if (initiatives && initLanes.length > 1) warn(report, 'initiativen_mehrere_lanes', String(initiatives.id), String(initLanes.length))
    const key = initiatives && initLanes.length > 0 ? `${initiatives.id}-${initLanes[0]}` : `init-${kzBoardId}`
    const initFlowLanes = spine(board, key)
    flows.push({ id: flowIds(key).flow, boardId: board, kind: 'initiatives', name: 'Initiatives', order: 0 })
    lanes.push(...initFlowLanes)
    if (initiatives) {
      initiativeWorkflows.add(initiatives.id)
      const columns = structure.columns.filter((c) => c.workflowId === initiatives.id)
      workflows.set(initiatives.id, {
        board,
        laneIds: initLanes,
        columns: new Map(columns.map((c) => [c.id, c])),
        flows: new Map(),
        initiatives: flowInfo(initFlowLanes, key),
      })
    }
  }

  // The server keeps at most 2,000 lanes of a design and drops the rest without a word.
  if (lanes.length > 2_000) warn(report, 'zellen_ueber_grenze', 'gesamt', String(lanes.length))

  const cellFor: Structure['cellFor'] = (card) => {
    if (!converted.has(card.boardId)) return undefined
    const fallback: Stage = card.state === 'archived' ? 'done' : 'backlog'
    const workflow = workflows.get(card.workflowId)
    if (!workflow) {
      // The workflow is gone or was not converted: the board's first cards flow, like a lost column.
      const first = firstCardsFlow.get(card.boardId)
      return first ? { laneId: first.firstLeaf[fallback], boardId: boardId(card.boardId), substituted: 'column' } : undefined
    }
    const laneKnown = workflow.laneIds.includes(card.laneId)
    const column = workflow.columns.get(card.columnId)
    let laneId: string | undefined
    let flow: FlowInfo | undefined
    if (workflow.initiatives) {
      flow = workflow.initiatives
      const stage = column ? SECTION_STAGE[column.section] : undefined
      laneId = stage ? flow.stageIds[stage] : undefined
    } else {
      const kzLane = laneKnown ? card.laneId : workflow.laneIds[0]!
      flow = workflow.flows.get(kzLane)
      laneId = column ? cellOf.get(`${column.id}:${kzLane}`) : undefined
    }
    if (!flow) return undefined
    if (laneId === undefined) return { laneId: flow.firstLeaf[fallback], boardId: workflow.board, substituted: 'column' }
    return laneKnown ? { laneId, boardId: workflow.board } : { laneId, boardId: workflow.board, substituted: 'lane' }
  }

  return {
    boards,
    flows,
    lanes,
    issueTypes: issueTypes(exp, report),
    users: users(exp),
    cellFor,
    isInitiativeFlow: (workflowId) => initiativeWorkflows.has(workflowId),
  }
}
