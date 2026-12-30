/**
 * Reading the whole workspace.
 *
 * One query per table, assembled in memory, returned in the shape `persistedSlice` already writes.
 * That is deliberate for a first version: it proves the schema and the shape before any of the
 * harder questions — a change with a revision, a queue, a lease — are answered on top of it.
 *
 * Order is part of the answer. Boards, lanes and lists come back in the order they were written, not
 * in whatever order the database happened to return, so two reads of the same workspace agree and a
 * test can compare them.
 */

import type { SavedFilter } from '../../src/domain/filters'
import type {
  Board,
  BoardBand,
  BoardCategory,
  BoardFlow,
  BoardLabel,
  BoardTemplate,
  BoardWorkflowLink,
  ChecklistEntry,
  CriterionCheck,
  Edge,
  EdgeKind,
  ExitCriterion,
  Item,
  ItemLink,
  ItemLogEntry,
  ItemLogKind,
  IssueType,
  KeyResult,
  Lane,
  LaneKind,
  Objective,
  Period,
  Placement,
  SplitOrientation,
  Stage,
  User,
} from '../../src/domain/types'
import type { Database } from '../db'
import type { Workspace } from './types'
import { WORKSPACE_ROW } from './types'
import type { Graph } from '../../src/domain/derive'
import { isFlowColor } from '../../src/domain/flows'
import { isTypeIconKey } from '../../src/domain/typeIcons'
import { ensureGeneralCategory, GENERAL_CATEGORY_ID } from '../../src/domain/boardOrganization'

type Row = Record<string, unknown>

const text = (value: unknown): string => (typeof value === 'string' ? value : '')
const maybeText = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined)
const count = (value: unknown): number => (typeof value === 'number' ? value : 0)
const maybeCount = (value: unknown): number | undefined => (typeof value === 'number' ? value : undefined)
const maybeFlag = (value: unknown): boolean | undefined =>
  value === null || value === undefined ? undefined : value === 1
const parse = <T>(value: unknown): T | undefined => (typeof value === 'string' ? (JSON.parse(value) as T) : undefined)

function group<T>(rows: T[], key: (row: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>()
  for (const row of rows) {
    const id = key(row)
    const bucket = groups.get(id)
    if (bucket) bucket.push(row)
    else groups.set(id, [row])
  }
  return groups
}

async function readBoards(db: Database, workspaceId: string): Promise<Board[]> {
  const [boards, categories, tags] = await Promise.all([
    db.all<Row>('SELECT * FROM boards WHERE workspace_id = ?1 ORDER BY position, id', [workspaceId]),
    db.all<Row>(
      'SELECT k.* FROM board_initiative_categories k JOIN boards b ON b.id = k.board_id WHERE b.workspace_id = ?1 ORDER BY k.board_id, k.position',
      [workspaceId],
    ),
    db.all<Row>(
      'SELECT t.* FROM board_tags t JOIN boards b ON b.id = t.board_id WHERE b.workspace_id = ?1 ORDER BY t.board_id, t.position',
      [workspaceId],
    ),
  ])

  const categoriesByBoard = group(categories, (row) => text(row.board_id))
  const tagsByBoard = group(tags, (row) => text(row.board_id))

  return boards.map((row) => {
    const board = boardFromRow(row)
    const id = board.id

    const boardCategories = categoriesByBoard.get(id) ?? []
    if (boardCategories.length) {
      board.initiativeCategories = boardCategories.map((category) => ({
        id: text(category.id),
        name: text(category.name),
        color: text(category.color),
        ...(isTypeIconKey(category.icon) ? { icon: text(category.icon) } : {}),
      }))
    }

    const boardTags = tagsByBoard.get(id) ?? []
    if (boardTags.length) {
      board.tags = boardTags.map((tag) => {
        const icon = text(tag.icon)
        return { id: text(tag.id), name: text(tag.name), color: text(tag.color), ...(icon ? { icon } : {}) }
      })
    }

    return board
  })
}

/** One board's own columns, without the vocabulary attached (that is `readBoards`' job). */
export function boardFromRow(row: Record<string, unknown>): Board {
  const id = text(row.id)
  const board: Board = {
    id,
    name: text(row.name),
    band: text(row.band) as BoardBand,
    description: text(row.description),
  }
  const archived = maybeFlag(row.archived)
  if (archived !== undefined) board.archived = archived
  const archivedAt = maybeCount(row.archived_at)
  if (archivedAt !== undefined) board.archivedAt = archivedAt
  // A portfolio never links workflows; stale stored links are ignored on read.
  if (board.band !== 'portfolio') {
    const linked = parse<BoardWorkflowLink[]>(row.linked_workflows)
    if (linked !== undefined) board.linkedWorkflows = linked
  }
  const cardType = maybeText(row.default_card_type_id)
  if (cardType !== undefined) board.defaultCardTypeId = cardType
  const dropLane = maybeText(row.default_drop_lane_id)
  if (dropLane !== undefined) board.defaultDropLaneId = dropLane
  const enforcement = maybeText(row.wip_enforcement)
  if (enforcement !== undefined) board.wipEnforcement = enforcement as Board['wipEnforcement']
  const boardCategoryId = maybeText(row.board_category_id)
  if (boardCategoryId !== undefined && boardCategoryId.length > 0) board.boardCategoryId = boardCategoryId
  const labelIds = parse<string[]>(row.label_ids)
  if (Array.isArray(labelIds) && labelIds.length > 0) board.labelIds = [...new Set(labelIds.filter((id) => typeof id === 'string'))]
  return board
}

async function readBoardCategories(db: Database, workspaceId: string): Promise<BoardCategory[]> {
  const rows = await db.all<Row>('SELECT * FROM board_categories WHERE workspace_id = ?1 ORDER BY position, id', [workspaceId])
  return ensureGeneralCategory(rows.map((row) => ({ id: text(row.id), name: text(row.name) })))
}

async function readBoardLabels(db: Database, workspaceId: string): Promise<BoardLabel[]> {
  const rows = await db.all<Row>('SELECT * FROM board_labels WHERE workspace_id = ?1 ORDER BY position, id', [workspaceId])
  return rows.map((row) => ({ id: text(row.id), name: text(row.name), color: text(row.color) || '#64748b' }))
}

async function readFlows(db: Database, workspaceId: string): Promise<BoardFlow[]> {
  const rows = await db.all<Row>(
    'SELECT * FROM board_flows WHERE workspace_id = ?1 ORDER BY board_id, position, id',
    [workspaceId],
  )
  return rows.map((row) => {
    const flow: BoardFlow = {
      id: text(row.id),
      boardId: text(row.board_id),
      kind: text(row.kind) as BoardFlow['kind'],
      name: text(row.name),
      order: count(row.position),
    }
    const description = maybeText(row.description)
    if (description !== undefined) flow.description = description
    if (isFlowColor(row.color)) flow.color = row.color
    if (isTypeIconKey(row.icon)) flow.icon = row.icon
    return flow
  })
}

async function readLanes(db: Database, workspaceId: string): Promise<Lane[]> {
  // A stable order, so two reads of the same workspace agree: by board, then flow, then the lane's
  // own position. The *flow* order is the flows' own read (`readFlows`, by position); this only has
  // to be deterministic, because a lane is always found by id.
  const rows = await db.all<Row>(
    'SELECT * FROM lanes WHERE workspace_id = ?1 ORDER BY board_id, flow_id, position, id',
    [workspaceId],
  )
  return rows.map(laneFrom)
}

function laneFrom(row: Row): Lane {
  const lane: Lane = {
    id: text(row.id),
    boardId: text(row.board_id),
    parentId: typeof row.parent_id === 'string' ? row.parent_id : null,
    order: count(row.position),
    name: text(row.name),
    flowId: text(row.flow_id),
  }
  const orientation = maybeText(row.orientation)
  if (orientation !== undefined) lane.orientation = orientation as SplitOrientation
  const stage = maybeText(row.stage)
  if (stage !== undefined) lane.stage = stage as Stage
  const limit = maybeCount(row.wip_limit)
  if (limit !== undefined) lane.wipLimit = limit
  const description = maybeText(row.description)
  if (description !== undefined) lane.description = description
  // Only the two marks are lanes' kinds; anything else (a newer build's mark) reads as unset,
  // which is Active — the same defensive answer the icon keys get.
  const kind = maybeText(row.kind)
  if (kind === 'queue' || kind === 'active') lane.kind = kind as LaneKind
  const criteria = parse<ExitCriterion[]>(row.exit_criteria)
  if (criteria !== undefined) lane.exitCriteria = criteria
  return lane
}

/**
 * Readers of item history, recorded before it leaves the workspace read:
 *
 * - `server/events.ts` (`movedEntry`) reads only the last `moved` entry of the before and after card.
 * - `src/domain/metrics.ts` (`flowRecord`) reads every `moved` entry for a board's cards, and
 *   `MetricsView` builds those records for the flow view.
 * - `src/components/ItemPanel.tsx` reads every entry for one card's Activity tab.
 * - `src/domain/search.ts` and `src/domain/mentions.ts` read `noted` entries (the text and the
 *   people named); the v1 search endpoint has its own SQL match.
 * - `src/store.ts` appends locally and reads `created` for attribution, and the drawer/archive use
 *   the entries they just wrote.
 *
 * A movement history read serves metrics; a paginated per-card read serves the drawer. Search,
 * mentions and the local-first store need their own plan before the workspace stops carrying logs.
 */
async function readItems(db: Database, workspaceId: string, history: boolean): Promise<Item[]> {
  const [items, checklists, logs] = await Promise.all([
    db.all<Row>('SELECT * FROM items WHERE workspace_id = ?1 ORDER BY created_at, id', [workspaceId]),
    db.all<Row>(
      'SELECT c.* FROM item_checklist c JOIN items i ON i.id = c.item_id WHERE i.workspace_id = ?1 ORDER BY c.item_id, c.position',
      [workspaceId],
    ),
    // The client reads history on demand, so the workspace document does not carry it. Server
    // callers that derive from a card (the v1 operations) still read it.
    history
      ? db.all<Row>('SELECT * FROM item_log WHERE workspace_id = ?1 ORDER BY item_id, at, id', [workspaceId])
      : Promise.resolve([] as Row[]),
  ])

  const checklistByItem = group(checklists, (row) => text(row.item_id))
  const logByItem = group(logs, (row) => text(row.item_id))

  return items.map((row) => {
    const id = text(row.id)
    return itemFrom(row, checklistByItem.get(id) ?? [], logByItem.get(id) ?? [])
  })
}

/**
 * One item, from its row and its two child lists. Extracted so a write can answer with the server's
 * version of a single card rather than reading the whole table to find it.
 */
function itemFrom(row: Row, checklist: Row[], log: Row[]): Item {
  const id = text(row.id)
  const item: Item = {

      id,
      title: text(row.title),
      typeId: text(row.type_id),
      createdAt: count(row.created_at),
    }

    const description = maybeText(row.description)
    if (description !== undefined) item.description = description
    const createdById = maybeText(row.created_by_id)
    if (createdById !== undefined) item.createdById = createdById
    const initiativeCategoryId = maybeText(row.initiative_category_id)
    if (initiativeCategoryId !== undefined) item.initiativeCategoryId = initiativeCategoryId
    const tagIds = parse<string[]>(row.tag_ids)
    if (tagIds !== undefined) item.tagIds = tagIds
    const assignees = parse<string[]>(row.assignees)
    if (assignees !== undefined) item.assignees = assignees
    const priority = maybeText(row.priority)
    if (priority !== undefined) item.priority = priority as Item['priority']
    const start = maybeText(row.target_start_date)
    if (start !== undefined) item.targetStartDate = start
    const end = maybeText(row.target_end_date)
    if (end !== undefined) item.targetEndDate = end
    const due = maybeText(row.due_date)
    if (due !== undefined) item.dueDate = due
    const externalLabel = maybeText(row.external_label)
    if (externalLabel !== undefined) item.externalLabel = externalLabel
    const externalUrl = maybeText(row.external_url)
    if (externalUrl !== undefined) item.externalUrl = externalUrl
    const rev = maybeCount(row.rev)
    if (rev !== undefined) item.rev = rev
    const updatedAt = maybeCount(row.updated_at)
    if (updatedAt !== undefined) item.updatedAt = updatedAt
    if (row.resolved_at !== null) item.resolvedAt = maybeCount(row.resolved_at) ?? null
    const reason = maybeText(row.last_move_reason)
    if (reason !== undefined) item.lastMoveReason = reason
    const blocked = maybeFlag(row.blocked)
    if (blocked !== undefined) item.blocked = blocked
    const blockedReason = maybeText(row.blocked_reason)
    if (blockedReason !== undefined) item.blockedReason = blockedReason
    const archived = maybeFlag(row.archived)
    if (archived !== undefined) item.archived = archived
    const archivedAt = maybeCount(row.archived_at)
    if (archivedAt !== undefined) item.archivedAt = archivedAt
    const discarded = maybeFlag(row.discarded)
    if (discarded !== undefined) item.discarded = discarded
    const checks = parse<CriterionCheck[]>(row.criteria_checks)
    if (checks !== undefined) item.criteriaChecks = checks

    if (checklist.length) {
      item.checklist = checklist.map((entry) => {
        const point: ChecklistEntry = { id: text(entry.id), text: text(entry.text), done: entry.done === 1 }
        const assigneeId = maybeText(entry.assignee_id)
        if (assigneeId !== undefined) point.assigneeId = assigneeId
        const dueDate = maybeText(entry.due_date)
        if (dueDate !== undefined) point.dueDate = dueDate
        const doneAt = maybeCount(entry.done_at)
        if (doneAt !== undefined) point.doneAt = doneAt
        return point
      })
    }

    if (log.length) item.log = log.map(logEntryFrom)

  return item
}

/** One history row as the app reads it. Shared by the workspace read and the history reads. */
export function logEntryFrom(entry: Row): ItemLogEntry {
  const line: ItemLogEntry = {
    id: text(entry.id),
    at: count(entry.at),
    kind: text(entry.kind) as ItemLogKind,
  }
  const by = maybeText(entry.by_user)
  if (by !== undefined) line.by = by
  const via = maybeText(entry.via)
  if (via !== undefined) line.via = via
  const note = maybeText(entry.note)
  if (note !== undefined) line.note = note
  const mentions = parse<string[]>(entry.mentions)
  if (mentions !== undefined) line.mentions = mentions
  const fromLaneId = maybeText(entry.from_lane_id)
  if (fromLaneId !== undefined) line.fromLaneId = fromLaneId
  const toLaneId = maybeText(entry.to_lane_id)
  if (toLaneId !== undefined) line.toLaneId = toLaneId
  const fromStage = maybeText(entry.from_stage)
  if (fromStage !== undefined) line.fromStage = fromStage as Stage
  const toStage = maybeText(entry.to_stage)
  if (toStage !== undefined) line.toStage = toStage as Stage
  const toLaneKind = maybeText(entry.to_lane_kind)
  if (toLaneKind === 'queue' || toLaneKind === 'active') line.toLaneKind = toLaneKind as LaneKind
  const boardId = maybeText(entry.board_id)
  if (boardId !== undefined) line.boardId = boardId
  return line
}

/** One item's own fields, without its checklist or history — what a listing needs. */
export function itemFromRow(row: Record<string, unknown>): Item {
  return itemFrom(row, [], [])
}

/**
 * Several items, by id — what a client that has been away needs in one request.
 *
 * The ids are bounded by the caller (a poll asks for a page, not for everything), because both D1
 * and the file driver have a limit on how many values one statement may carry.
 */
export async function readItemsByIds(
  db: Database,
  ids: string[],
  workspaceId: string = WORKSPACE_ROW,
  options: ReadOptions = {},
): Promise<Item[]> {
  if (!ids.length) return []
  // `?1` is the workspace, so the ids start at two — and the same marks serve the two child
  // queries, which are reached through an item the scope already admitted.
  const marks = ids.map((_, index) => `?${index + 2}`).join(', ')
  const plain = ids.map((_, index) => `?${index + 1}`).join(', ')
  const [items, checklists, logs] = await Promise.all([
    db.all<Row>(`SELECT * FROM items WHERE workspace_id = ?1 AND id IN (${marks})`, [workspaceId, ...ids]),
    db.all<Row>(`SELECT * FROM item_checklist WHERE item_id IN (${plain}) ORDER BY position`, ids),
    // scoped by its item
    options.history === false
      ? Promise.resolve([] as Row[])
      : db.all<Row>(`SELECT * FROM item_log WHERE item_id IN (${plain}) ORDER BY at, id`, ids), // scoped by its item
  ])

  const checklistByItem = group(checklists, (row) => text(row.item_id))
  const logByItem = group(logs, (row) => text(row.item_id))

  return items.map((row) => {
    const id = text(row.id)
    return itemFrom(row, checklistByItem.get(id) ?? [], logByItem.get(id) ?? [])
  })
}

/**
 * Whether this id belongs to a *different* workspace.
 *
 * The one question a scoped read cannot answer by itself: "there is no such item here" and "there
 * is such an item, and it is not yours" are different answers to the same 404, and the write path
 * has to tell them apart before it treats an unknown id as a creation.
 */
export async function itemBelongsElsewhere(db: Database, id: string, workspaceId: string): Promise<boolean> {
  const row = await db.get<{ workspace_id: string }>('SELECT workspace_id FROM items WHERE id = ?1', [id])
  return Boolean(row && row.workspace_id !== workspaceId)
}

/** One item, by id — the version the server holds, which is the one a refusal answers with. */
export async function readItem(db: Database, id: string, workspaceId: string = WORKSPACE_ROW): Promise<Item | undefined> {
  const row = await db.get<Row>('SELECT * FROM items WHERE workspace_id = ?1 AND id = ?2', [workspaceId, id])
  if (!row) return undefined
  const [checklist, log] = await Promise.all([
    db.all<Row>('SELECT * FROM item_checklist WHERE item_id = ?1 ORDER BY position', [id]),
    // scoped by its item
    db.all<Row>('SELECT * FROM item_log WHERE item_id = ?1 ORDER BY at, id', [id]),
  ])
  return itemFrom(row, checklist, log)
}

function edgeFrom(row: Row): Edge {
  return { id: text(row.id), kind: text(row.kind) as EdgeKind, from: text(row.from_id), to: text(row.to_id) }
}

function linkFrom(row: Row): ItemLink {
  const link: ItemLink = { id: text(row.id), from: text(row.from_id), to: text(row.to_id) }
  const reason = maybeText(row.reason)
  if (reason !== undefined) link.reason = reason
  return link
}

function placementFrom(row: Row): Placement {
  const placement: Placement = {
    id: text(row.id),
    boardId: text(row.board_id),
    itemId: text(row.item_id),
    laneId: text(row.lane_id),
  }
  const entered = maybeCount(row.lane_entered_at)
  if (entered !== undefined) placement.laneEnteredAt = entered
  const rank = maybeCount(row.rank)
  if (rank !== undefined) placement.rank = rank
  return placement
}

function issueTypeFrom(row: Row): IssueType {
  const icon = text(row.icon)
  return { id: text(row.id), name: text(row.name), color: text(row.color), ...(icon ? { icon } : {}) }
}

/**
 * The graph a write's health comparison needs, without the workspace around it.
 *
 * A card save needs the items, the relationships, the placements, the lanes and the vocabulary that
 * decides what an initiative is — and none of the settings, templates, objectives, periods or
 * history rows. Reading only those is what keeps a save from multiplying its cost by workspace size.
 * Items come back without their logs and checklists: health reads structure and state, not prose.
 */
export interface WorkspaceGraph extends Graph {
  issueTypes: IssueType[]
}

export async function readGraph(db: Database, workspaceId: string = WORKSPACE_ROW): Promise<WorkspaceGraph> {
  const [items, edges, links, placements, lanes, issueTypes] = await Promise.all([
    db.all<Row>('SELECT * FROM items WHERE workspace_id = ?1 ORDER BY created_at, id', [workspaceId]),
    db.all<Row>('SELECT * FROM edges WHERE workspace_id = ?1 ORDER BY id', [workspaceId]),
    db.all<Row>('SELECT * FROM links WHERE workspace_id = ?1 ORDER BY id', [workspaceId]),
    db.all<Row>('SELECT * FROM placements WHERE workspace_id = ?1 ORDER BY id', [workspaceId]),
    db.all<Row>('SELECT * FROM lanes WHERE workspace_id = ?1 ORDER BY board_id, flow_id, position, id', [workspaceId]),
    db.all<Row>('SELECT * FROM issue_types WHERE workspace_id = ?1 ORDER BY id', [workspaceId]),
  ])
  return {
    items: items.map((row) => itemFrom(row, [], [])),
    edges: edges.map(edgeFrom),
    links: links.map(linkFrom),
    placements: placements.map(placementFrom),
    lanes: lanes.map(laneFrom),
    issueTypes: issueTypes.map(issueTypeFrom),
  }
}


async function readTemplates(db: Database, workspaceId: string): Promise<BoardTemplate[]> {
  const [templates, flows, lanes, categories] = await Promise.all([
    db.all<Row>('SELECT * FROM board_templates WHERE workspace_id = ?1 ORDER BY id', [workspaceId]),
    db.all<Row>(
      `SELECT f.* FROM template_flows f
         JOIN board_templates t ON t.id = f.template_id
        WHERE t.workspace_id = ?1
        ORDER BY f.template_id, f.position, f.key`,
      [workspaceId],
    ),
    db.all<Row>(
      `SELECT l.* FROM template_lanes l
         JOIN board_templates t ON t.id = l.template_id
        WHERE t.workspace_id = ?1
        ORDER BY l.template_id, l.position`,
      [workspaceId],
    ),
    db.all<Row>(
      `SELECT k.* FROM template_initiative_categories k
         JOIN board_templates t ON t.id = k.template_id
        WHERE t.workspace_id = ?1
        ORDER BY k.template_id, k.position`,
      [workspaceId],
    ),
  ])
  const lanesByTemplate = group(lanes, (row) => text(row.template_id))
  const flowsByTemplate = group(flows, (row) => text(row.template_id))
  const categoriesByTemplate = group(categories, (row) => text(row.template_id))

  return templates.map((row) => {
    const id = text(row.id)
    const template: BoardTemplate = {
      id,
      name: text(row.name),
      band: text(row.band) as BoardBand,
      flows: (flowsByTemplate.get(id) ?? []).map((flow) => ({
        key: text(flow.key),
        kind: text(flow.kind) as BoardTemplate['flows'][number]['kind'],
        name: text(flow.name),
        ...(isFlowColor(flow.color) ? { color: flow.color } : {}),
        ...(isTypeIconKey(flow.icon) ? { icon: flow.icon } : {}),
        order: count(flow.position),
      })),
      lanes: (lanesByTemplate.get(id) ?? []).map((lane) => ({
        key: text(lane.key),
        flowKey: text(lane.flow_key),
        parentKey: typeof lane.parent_key === 'string' ? lane.parent_key : null,
        order: count(lane.position),
        name: text(lane.name),
        ...(maybeText(lane.orientation) !== undefined
          ? { orientation: text(lane.orientation) as SplitOrientation }
          : {}),
        ...(maybeText(lane.stage) !== undefined ? { stage: text(lane.stage) as Stage } : {}),
        ...(maybeCount(lane.wip_limit) !== undefined ? { wipLimit: count(lane.wip_limit) } : {}),
        ...(maybeText(lane.description) !== undefined ? { description: text(lane.description) } : {}),
        ...(maybeText(lane.kind) === 'queue' || maybeText(lane.kind) === 'active'
          ? { kind: text(lane.kind) as LaneKind }
          : {}),
      })),
    }
    const templateCategories = categoriesByTemplate.get(id) ?? []
    if (templateCategories.length) {
      template.initiativeCategories = templateCategories.map((category) => ({
        id: text(category.id),
        name: text(category.name),
        color: text(category.color),
        ...(isTypeIconKey(category.icon) ? { icon: text(category.icon) } : {}),
      }))
    }
    const cardType = maybeText(row.default_card_type_id)
    if (cardType !== undefined) template.defaultCardTypeId = cardType
    const enforcement = maybeText(row.wip_enforcement)
    if (enforcement !== undefined) template.wipEnforcement = enforcement as BoardTemplate['wipEnforcement']
    return template
  })
}

/** The revision of the workspace's words — types, templates, objectives and key results. */
export async function readVocabularyRev(db: Database, workspaceId: string): Promise<number> {
  const row = await db.get<{ vocabulary_rev: number | null }>(
    'SELECT vocabulary_rev FROM workspace WHERE id = ?1',
    [workspaceId],
  )
  return row?.vocabulary_rev ?? 0
}

async function readSettings(db: Database, workspaceId: string): Promise<{ boardId: string; savedFilters: SavedFilter[]; collapsedLanes: Record<string, boolean> }> {
  const row = await db.get<Row>('SELECT * FROM workspace WHERE id = ?1', [workspaceId])
  return {
    boardId: row ? text(row.board_id) : '',
    savedFilters: (row ? parse<SavedFilter[]>(row.saved_filters) : undefined) ?? [],
    collapsedLanes: (row ? parse<Record<string, boolean>>(row.collapsed_lanes) : undefined) ?? {},
  }
}

/** The people directory, without the workspace around it. Mention resolution and people lists need no more. */
export async function readUsers(db: Database, workspaceId: string = WORKSPACE_ROW): Promise<User[]> {
  const rows = await db.all<Row>('SELECT * FROM people WHERE workspace_id = ?1 ORDER BY id', [workspaceId])
  return rows.map((row) => {
    const user: User = { id: text(row.id), name: text(row.name) }
    const avatarUrl = maybeText(row.avatar_url)
    if (avatarUrl !== undefined) user.avatarUrl = avatarUrl
    return user
  })
}

/**
 * The notes that carry a query, without reading every note in the workspace.
 *
 * Search needs the note text and the card it belongs to, nothing else: the SQL match narrows to the
 * notes that could be a hit, and the results are grouped by card. Archived cards are left out, so
 * the answer is the same as searching the visible items.
 */
export async function readNotesMatching(
  db: Database,
  workspaceId: string,
  query: string,
): Promise<Map<string, ItemLogEntry[]>> {
  const rows = await db.all<Row>(
    // The log is scoped by its workspace_id, and again through the card it belongs to.
    `SELECT l.* FROM item_log l
       JOIN items i ON i.id = l.item_id
      WHERE l.workspace_id = ?1 AND l.kind = 'noted' AND l.note IS NOT NULL
        AND i.workspace_id = ?1 AND COALESCE(i.archived, 0) = 0
        AND instr(lower(l.note), lower(?2)) > 0
      ORDER BY l.item_id, l.at, l.id`,
    [workspaceId, query],
  )
  const byItem = new Map<string, ItemLogEntry[]>()
  for (const row of rows) {
    const itemId = text(row.item_id)
    const bucket = byItem.get(itemId)
    if (bucket) bucket.push(logEntryFrom(row))
    else byItem.set(itemId, [logEntryFrom(row)])
  }
  return byItem
}

/**
 * How much of a card's history a read carries.
 *
 * The document a browser loads no longer carries history: a card's activity and the board's flow
 * metrics ask for it when they are read (`readItemLog`, `readMovements`). Server-side callers that
 * derive from history — the v1 operations, a webhook's before state — still read it whole, because
 * their answer is about one card, not a whole workspace.
 */
export interface ReadOptions {
  /** Default true: history is part of the workspace unless the caller says otherwise. */
  history?: boolean
}

export async function readWorkspace(
  db: Database,
  workspaceId: string = WORKSPACE_ROW,
  options: ReadOptions = {},
): Promise<Workspace> {
  const [
    settings,
    boards,
    boardCategories,
    boardLabels,
    lanes,
    flows,
    items,
    placements,
    edges,
    links,
    periods,
    objectives,
    keyResults,
    boardTemplates,
    users,
    issueTypes,
  ] = await Promise.all([
    readSettings(db, workspaceId),
    readBoards(db, workspaceId),
    readBoardCategories(db, workspaceId),
    readBoardLabels(db, workspaceId),
    readLanes(db, workspaceId),
    readFlows(db, workspaceId),
    readItems(db, workspaceId, options.history !== false),
    db.all<Row>('SELECT * FROM placements WHERE workspace_id = ?1 ORDER BY id', [workspaceId]),
    db.all<Row>('SELECT * FROM edges WHERE workspace_id = ?1 ORDER BY id', [workspaceId]),
    db.all<Row>('SELECT * FROM links WHERE workspace_id = ?1 ORDER BY id', [workspaceId]),
    db.all<Row>('SELECT * FROM periods WHERE workspace_id = ?1 ORDER BY id', [workspaceId]),
    db.all<Row>('SELECT * FROM objectives WHERE workspace_id = ?1 ORDER BY position, id', [workspaceId]),
    db.all<Row>('SELECT * FROM key_results WHERE workspace_id = ?1 ORDER BY id', [workspaceId]),
    readTemplates(db, workspaceId),
    readUsers(db, workspaceId),
    db.all<Row>('SELECT * FROM issue_types WHERE workspace_id = ?1 ORDER BY id', [workspaceId]),
  ])

  const liveCategories = new Set(boardCategories.map((category) => category.id))
  const liveLabels = new Set(boardLabels.map((label) => label.id))
  const normalBoards = boards.map((board) => {
    const next: Board = { ...board }
    next.boardCategoryId =
      next.boardCategoryId && liveCategories.has(next.boardCategoryId) ? next.boardCategoryId : GENERAL_CATEGORY_ID
    if (next.labelIds) {
      const kept = [...new Set(next.labelIds.filter((id) => liveLabels.has(id)))]
      if (kept.length > 0) next.labelIds = kept
      else delete next.labelIds
    }
    return next
  })

  return {
    ...settings,
    users,
    issueTypes: issueTypes.map(issueTypeFrom),
    boardCategories,
    boardLabels,
    items,
    edges: edges.map(edgeFrom),
    links: links.map(linkFrom),
    objectives: objectives.map((row): Objective => {
      const description = maybeText(row.description)
      const order = typeof row.position === 'number' ? row.position : undefined
      return {
        id: text(row.id),
        title: text(row.title),
        ...(description ? { description } : {}),
        periodId: text(row.period_id),
        ...(order !== undefined ? { order } : {}),
      }
    }),
    periods: periods.map((row): Period => {
      const period: Period = { id: text(row.id), name: text(row.name) }
      const start = maybeText(row.start)
      const end = maybeText(row.end)
      if (start !== undefined) period.start = start
      if (end !== undefined) period.end = end
      return period
    }),
    keyResults: keyResults.map(
      (row): KeyResult => ({ id: text(row.id), objectiveId: text(row.objective_id), title: text(row.title) }),
    ),
    boardTemplates,
    boards: normalBoards,
    flows,
    lanes,
    placements: placements.map(placementFrom),
  }
}
