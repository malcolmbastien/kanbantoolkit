/**
 * The board design: the one part of a workspace that is a document rather than a record.
 *
 * Boards, lanes and placements are a tree — a placement is a position inside a lane, and a lane is
 * a column of a board — so they are written together or not at all. That is the opposite of an item,
 * which is its own record with its own revision: two cards can move at once, but two people
 * redesigning the same board cannot both be right.
 *
 * The revision is what keeps that honest. A sender says which design it started from; if the stored
 * one has moved past it the write is refused with the revision that is there, and the client reads
 * again rather than guessing which board the other person meant. It is the same shape the item
 * write uses, applied to something larger.
 *
 * A placement whose item the server has not met yet is skipped: items arrive one at a time through
 * their own path, and a position is late rather than lost — the next write carries it.
 */

import { FLOW_DESCRIPTION_LIMIT, isFlowColor } from '../../src/domain/flows'
import { isTypeIconKey } from '../../src/domain/typeIcons'
import type { Board, BoardBand, BoardFlow, Lane, Placement } from '../../src/domain/types'
import type { Workspace } from './types'
import { commitGuarded, type Database } from '../db'
import { laneExtras } from './write'
import { readWorkspace } from './read'
import { GENERAL_CATEGORY_ID } from '../../src/domain/boardOrganization'
import { ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE } from './archived'

type Value = string | number | bigint | null | Uint8Array

type Row = Record<string, unknown>

/** Which revision this workspace's design is at. A workspace nobody has designed is at zero. */
export async function readStructureRev(db: Database, workspaceId: string): Promise<number> {
  const row = await db.get<{ rev: number | null }>(
    'SELECT rev FROM workspace_structure WHERE workspace_id = ?1',
    [workspaceId],
  )
  return row?.rev ?? 0
}

/** The bands a stored board may have. Anything else reads as team, as the reader does. */
const bandOf = (value: unknown): BoardBand => (value === 'program' || value === 'portfolio' ? value : 'team')

/** The bands of the boards this workspace already has, by id. */
export async function readBoardBands(db: Database, workspaceId: string): Promise<Map<string, BoardBand>> {
  const rows = await db.all<{ id: string; band: string | null }>(
    'SELECT id, band FROM boards WHERE workspace_id = ?1',
    [workspaceId],
  )
  return new Map(rows.map((row) => [row.id, bandOf(row.band)]))
}

/**
 * A board's type is fixed when it is made.
 *
 * A design may add a board of any band, and may delete one; it may not move a board that already
 * exists from one band to another. The band decides which surfaces the board has and where its
 * initiatives roll up, so a change would not move the work — it would hide a cards flow or a set
 * of bands behind a type the board was never shaped for. Answering the first such change rather
 * than writing the rest is the point: a refused design changes nothing.
 */
export function findBandChange(
  boards: Board[],
  stored: Map<string, BoardBand>,
): { boardId: string; from: BoardBand; to: BoardBand } | undefined {
  for (const board of boards) {
    const before = stored.get(board.id)
    if (before === undefined) continue
    const after = bandOf(board.band)
    if (before !== after) return { boardId: board.id, from: before, to: after }
  }
  return undefined
}

/** The id ceiling the item parser uses, so a design cannot carry an id an item could not. */
const ID = 100

const idOf = (row: unknown): string | undefined => {
  if (!row || typeof row !== 'object') return undefined
  const id = (row as Row).id
  return typeof id === 'string' && id.length > 0 && id.length <= ID ? id : undefined
}

/**
 * What the route will accept as a design.
 *
 * The rows are trusted to be the shapes they claim (the client's own types, and a reader that
 * cannot make sense of them fails loudly); what is checked here is the part a database cannot:
 * every flow is on a board that is in the payload, every lane names a flow of its own board, and
 * every placement is in a lane that is. A lane without a flow is not dropped — dropping it would
 * take its cards with it — the whole document is refused, because a client that cannot say which
 * tree a lane belongs to is a client this server cannot place cards for. Items are checked against
 * the table, because they live outside this document.
 */
export function readDesign(
  input: unknown,
): { boards: Board[]; flows: BoardFlow[]; lanes: Lane[]; placements: Placement[] } | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const raw = input as Row
  const rows = <T>(value: unknown, limit: number): T[] => {
    if (!Array.isArray(value)) return []
    const seen = new Set<string>()
    const kept: T[] = []
    for (const row of value.slice(0, limit)) {
      const id = idOf(row)
      if (!id || seen.has(id)) continue
      seen.add(id)
      kept.push(row as T)
    }
    return kept
  }

  const boards = rows<Board>(raw.boards, 200).map((board) => {
    const normalized = { ...board }
    // A portfolio links no workflows: drop any stale links from an older client before storing.
    if (normalized.band === 'portfolio') delete normalized.linkedWorkflows
    if (typeof normalized.boardCategoryId !== 'string' || !normalized.boardCategoryId.trim()) delete normalized.boardCategoryId
    if (Array.isArray(normalized.labelIds)) {
      const ids = [...new Set(normalized.labelIds.filter((id): id is string => typeof id === 'string' && id.length > 0))]
      if (ids.length > 0) normalized.labelIds = ids
      else delete normalized.labelIds
    } else {
      delete normalized.labelIds
    }
    return normalized
  })
  const boardIds = new Set(boards.map((board) => board.id))
  const flows = rows<BoardFlow>(raw.flows, 1_000).filter((flow) => boardIds.has(flow.boardId))
  const flowById = new Map(flows.map((flow) => [flow.id, flow]))
  const lanes = rows<Lane>(raw.lanes, 2_000).filter((lane) => boardIds.has(lane.boardId))
  for (const lane of lanes) {
    const flow = flowById.get(lane.flowId)
    if (!flow || flow.boardId !== lane.boardId) return null
    // Only the two marks are a lane's kind; an unknown mark is dropped to the Active default
    // rather than stored, so a newer build's kind cannot wedge an older reader. The mark is a
    // delivery fact, so an initiatives lane carrying one loses it here too.
    if (lane.kind !== 'queue' && lane.kind !== 'active') delete lane.kind
    if (flow.kind === 'initiatives' || flow.kind === 'discovery') delete lane.kind
  }
  const laneIds = new Set(lanes.map((lane) => lane.id))
  const placements = rows<Placement>(raw.placements, 20_000).filter((placement) => laneIds.has(placement.laneId))
  return { boards, flows, lanes, placements }
}

const canonicalLockedBoard = (
  board: Board,
  liveCategories: ReadonlySet<string>,
  liveLabels: ReadonlySet<string>,
) => ({
  id: board.id,
  name: board.name ?? '',
  band: board.band ?? 'team',
  description: board.description ?? '',
  boardCategoryId:
    board.boardCategoryId && liveCategories.has(board.boardCategoryId) ? board.boardCategoryId : GENERAL_CATEGORY_ID,
  labelIds: [...new Set((board.labelIds ?? []).filter((id) => liveLabels.has(id)))],
  initiativeCategories: (board.initiativeCategories ?? []).map((category) => ({
    id: category.id,
    name: category.name,
    color: category.color,
    ...(category.icon ? { icon: category.icon } : {}),
  })),
  tags: (board.tags ?? []).map((tag) => ({
    id: tag.id,
    name: tag.name,
    color: tag.color,
    ...(tag.icon ? { icon: tag.icon } : {}),
  })),
  linkedWorkflows: board.band === 'portfolio' ? [] : (board.linkedWorkflows ?? []),
  defaultCardTypeId: board.defaultCardTypeId ?? null,
  defaultDropLaneId: board.defaultDropLaneId ?? null,
  wipEnforcement: board.wipEnforcement ?? 'visualize',
})

const canonicalFlow = (flow: BoardFlow) => ({
  id: flow.id,
  boardId: flow.boardId,
  kind: flow.kind,
  name: flow.name ?? '',
  description: (flow.description ?? '').trim(),
  color: isFlowColor(flow.color) ? flow.color : null,
  icon: isTypeIconKey(flow.icon) ? flow.icon : null,
  order: flow.order ?? 0,
})

const canonicalLane = (lane: Lane) => ({
  id: lane.id,
  boardId: lane.boardId,
  parentId: lane.parentId ?? null,
  order: lane.order ?? 0,
  name: lane.name ?? '',
  flowId: lane.flowId,
  orientation: lane.orientation ?? null,
  stage: lane.stage ?? null,
  wipLimit: lane.wipLimit ?? null,
  description: lane.description ?? '',
  kind: lane.kind ?? null,
  exitCriteria: (lane.exitCriteria ?? []).map((criterion) => ({ id: criterion.id, text: criterion.text })),
})

const canonicalPlacement = (placement: Placement) => ({
  id: placement.id,
  boardId: placement.boardId,
  itemId: placement.itemId,
  laneId: placement.laneId,
  laneEnteredAt: placement.laneEnteredAt ?? null,
  rank: placement.rank ?? 0,
})

const stable = (value: unknown) => JSON.stringify(value)
const byId = <T extends { id: string }>(rows: T[]) => [...rows].sort((a, b) => a.id.localeCompare(b.id))

export interface ArchivedDesignRefusal {
  boardId: string
  code: typeof ARCHIVED_BOARD_CODE
  message: string
}

/**
 * Refuse a design document that changes, deletes or adds to an archived board.
 *
 * Unarchiving is the one transition allowed here: it must leave the board's other properties, flows,
 * lanes and placements exactly as they were, so an unarchive cannot smuggle in edits before the
 * board is live again. Editing an archived board is then a separate write after it is unarchived.
 */
export async function archivedDesignRefusal(
  db: Database,
  workspaceId: string,
  design: { boards: Board[]; flows: BoardFlow[]; lanes: Lane[]; placements: Placement[] },
): Promise<ArchivedDesignRefusal | undefined> {
  const archived = await db.all<{ id: string }>(
    'SELECT id FROM boards WHERE workspace_id = ?1 AND archived = 1',
    [workspaceId],
  )
  if (archived.length === 0) return undefined
  const before = await readWorkspace(db, workspaceId, { history: false })
  const [categoryRows, labelRows] = await Promise.all([
    db.all<{ id: string }>('SELECT id FROM board_categories WHERE workspace_id = ?1', [workspaceId]),
    db.all<{ id: string }>('SELECT id FROM board_labels WHERE workspace_id = ?1', [workspaceId]),
  ])
  const liveCategories = new Set(categoryRows.map((row) => row.id))
  liveCategories.add(GENERAL_CATEGORY_ID)
  const liveLabels = new Set(labelRows.map((row) => row.id))
  for (const stored of before.boards) {
    if (!stored.archived) continue
    const refuse = (): ArchivedDesignRefusal => ({
      boardId: stored.id,
      code: ARCHIVED_BOARD_CODE,
      message: ARCHIVED_BOARD_MESSAGE,
    })
    const incoming = design.boards.find((board) => board.id === stored.id)
    if (!incoming) return refuse()
    if (
      stable(canonicalLockedBoard(stored, liveCategories, liveLabels)) !==
      stable(canonicalLockedBoard(incoming, liveCategories, liveLabels))
    ) {
      return refuse()
    }
    const beforeFlows = byId(before.flows.filter((flow) => flow.boardId === stored.id).map(canonicalFlow))
    const incomingFlows = byId(design.flows.filter((flow) => flow.boardId === stored.id).map(canonicalFlow))
    const beforeLanes = byId(before.lanes.filter((lane) => lane.boardId === stored.id).map(canonicalLane))
    const incomingLanes = byId(design.lanes.filter((lane) => lane.boardId === stored.id).map(canonicalLane))
    const beforePlacements = byId(
      before.placements.filter((placement) => placement.boardId === stored.id).map(canonicalPlacement),
    )
    const incomingPlacements = byId(
      design.placements.filter((placement) => placement.boardId === stored.id).map(canonicalPlacement),
    )
    if (
      stable(beforeFlows) !== stable(incomingFlows) ||
      stable(beforeLanes) !== stable(incomingLanes) ||
      stable(beforePlacements) !== stable(incomingPlacements)
    ) {
      return refuse()
    }
  }
  return undefined
}

export interface DesignChanges {
  added: Set<string>
  removed: Set<string>
  changed: Set<string>
}

/**
 * What a design write would change, by board id. Used to judge board-level design permission: a
 * person may write a design that leaves other boards exactly as they were, and may create a board
 * only when their account role allows `board.create`.
 */
export function designBoardChanges(
  before: Workspace,
  design: { boards: Board[]; flows: BoardFlow[]; lanes: Lane[]; placements: Placement[] },
): DesignChanges {
  const liveCategories = new Set((before.boardCategories ?? []).map((category) => category.id))
  liveCategories.add(GENERAL_CATEGORY_ID)
  const liveLabels = new Set((before.boardLabels ?? []).map((label) => label.id))
  const oldBoards = new Map(before.boards.map((board) => [board.id, board]))
  const nextBoards = new Map(design.boards.map((board) => [board.id, board]))
  const added = new Set<string>()
  const removed = new Set<string>()
  const changed = new Set<string>()
  for (const id of new Set([...oldBoards.keys(), ...nextBoards.keys()])) {
    const oldBoard = oldBoards.get(id)
    const nextBoard = nextBoards.get(id)
    if (!oldBoard) {
      added.add(id)
      continue
    }
    if (!nextBoard) {
      removed.add(id)
      continue
    }
    const sameBoard =
      stable(canonicalLockedBoard(oldBoard, liveCategories, liveLabels)) ===
      stable(canonicalLockedBoard(nextBoard, liveCategories, liveLabels))
    const sameFlows =
      stable(byId(before.flows.filter((flow) => flow.boardId === id).map(canonicalFlow))) ===
      stable(byId(design.flows.filter((flow) => flow.boardId === id).map(canonicalFlow)))
    const sameLanes =
      stable(byId(before.lanes.filter((lane) => lane.boardId === id).map(canonicalLane))) ===
      stable(byId(design.lanes.filter((lane) => lane.boardId === id).map(canonicalLane)))
    const samePlacements =
      stable(byId(before.placements.filter((placement) => placement.boardId === id).map(canonicalPlacement))) ===
      stable(byId(design.placements.filter((placement) => placement.boardId === id).map(canonicalPlacement)))
    if (!sameBoard || !sameFlows || !sameLanes || !samePlacements) changed.add(id)
  }
  return { added, removed, changed }
}

export interface DesignWrite {
  boards: Board[]
  flows: BoardFlow[]
  lanes: Lane[]
  placements: Placement[]
  /** What was written, so a caller can say what happened. */
  placed: number
  skipped: number
}

/**
 * Replace the design, in one transaction, and keep every item's own position honest.
 *
 * `placements` is the whole truth about where cards sit: a row that is not in the payload is gone
 * from the design, which is what a deleted card or a retired board looks like by the time it gets
 * here. The items themselves are not touched — this writes where they are, not what they are.
 */
export async function writeDesign(
  db: Database,
  workspaceId: string,
  design: { boards: Board[]; flows: BoardFlow[]; lanes: Lane[]; placements: Placement[] },
  /** The revision the sender worked from; the database still enforces it at commit time. */
  rev: number,
): Promise<DesignWrite | undefined> {
  // Items are their own records; a placement for one the server has never seen is skipped rather
  // than refused, because it is arriving behind its card, not instead of it.
  const [knownRows, categoryRows, accessRows, memberRows] = await Promise.all([
    db.all<{ id: string }>('SELECT id FROM items WHERE workspace_id = ?1', [workspaceId]),
    db.all<{ id: string }>('SELECT id FROM board_categories WHERE workspace_id = ?1', [workspaceId]),
    db.all<{ id: string; access_mode: string | null }>('SELECT id, access_mode FROM boards WHERE workspace_id = ?1', [workspaceId]),
    db.all<{ board_id: string; user_id: string; role: string; created_by: string | null; created_at: string }>(
      'SELECT board_id, user_id, role, created_by, created_at FROM board_members WHERE workspace_id = ?1',
      [workspaceId],
    ),
  ])
  const known = new Set(knownRows.map((row) => row.id))
  const liveCategories = new Set(categoryRows.map((row) => row.id))
  liveCategories.add(GENERAL_CATEGORY_ID)
  const placements = design.placements.filter((placement) => known.has(placement.itemId))

  // A board the design no longer carries is gone, and its activity goes with it. This is done here
  // rather than by a foreign key because the design write replaces every board row on every save:
  // a cascade would erase the stream each time the board was saved, not when it was removed.
  const before = await db.all<{ id: string }>('SELECT id FROM boards WHERE workspace_id = ?1', [workspaceId])
  const kept = new Set(design.boards.map((board) => board.id))
  const removed = before.filter((board) => !kept.has(board.id))
  const accessByBoard = new Map(accessRows.map((row) => [row.id, row.access_mode === 'private' ? 'private' : 'workspace']))
  const membersByBoard = memberRows.filter((row) => kept.has(row.board_id))

  const claim = {
    sql: `INSERT INTO workspace_structure (workspace_id, rev) VALUES (?1, ?2)
          ON CONFLICT (workspace_id) DO UPDATE SET rev = excluded.rev
          WHERE workspace_structure.rev = ?3`,
    params: [workspaceId, rev + 1, rev] as Value[],
  }
  const statements: { sql: string; params: Value[] }[] = [
    { sql: 'DELETE FROM placements WHERE workspace_id = ?1', params: [workspaceId] },
    { sql: 'DELETE FROM lanes WHERE workspace_id = ?1', params: [workspaceId] },
    { sql: 'DELETE FROM board_flows WHERE workspace_id = ?1', params: [workspaceId] },
    { sql: 'DELETE FROM board_members WHERE workspace_id = ?1', params: [workspaceId] },
    // A board's own vocabularies — its categories and its tags — belong to it through a foreign
    // key, so replacing the board takes them with it and they are written back below.
    { sql: 'DELETE FROM boards WHERE workspace_id = ?1', params: [workspaceId] },
    ...removed.map((board) => ({
      sql: 'DELETE FROM board_activity WHERE workspace_id = ?1 AND board_id = ?2',
      params: [workspaceId, board.id] as Value[],
    })),
  ]

  for (const [index, board] of design.boards.entries()) {
    statements.push({
      sql: `INSERT OR REPLACE INTO boards (id, workspace_id, name, band, description, archived, archived_at,
              linked_workflows, default_card_type_id, default_drop_lane_id, wip_enforcement,
              board_category_id, label_ids, position, access_mode)
            VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)`,
      params: [
        board.id,
        workspaceId,
        board.name ?? '',
        board.band ?? 'team',
        board.description ?? '',
        board.archived ? 1 : 0,
        board.archivedAt ?? null,
        board.band === 'portfolio' || board.linkedWorkflows === undefined
          ? null
          : JSON.stringify(board.linkedWorkflows),
        board.defaultCardTypeId ?? null,
        board.defaultDropLaneId ?? null,
        board.wipEnforcement ?? 'visualize',
        board.boardCategoryId && liveCategories.has(board.boardCategoryId) ? board.boardCategoryId : GENERAL_CATEGORY_ID,
        board.labelIds?.length ? JSON.stringify([...new Set(board.labelIds)]) : null,
        index,
        accessByBoard.get(board.id) ?? 'workspace',
      ],
    })
    for (const [position, category] of (board.initiativeCategories ?? []).entries()) {
      statements.push({
        sql: `INSERT OR REPLACE INTO board_initiative_categories (workspace_id, board_id, id, name, color, icon, position)
              VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
        params: [
          workspaceId,
          board.id,
          category.id,
          category.name,
          category.color,
          isTypeIconKey(category.icon) ? category.icon : null,
          position,
        ],
      })
    }
    for (const [position, tag] of (board.tags ?? []).entries()) {
      statements.push({
        // An icon key outside the curated set is dropped to nothing at the write, as the
        // vocabulary parse drops it: a tag must never store a glyph nothing can draw.
        sql: `INSERT OR REPLACE INTO board_tags (workspace_id, board_id, id, name, color, icon, position)
              VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
        params: [workspaceId, board.id, tag.id, tag.name, tag.color, isTypeIconKey(tag.icon) ? tag.icon : null, position],
      })
    }
  }

  for (const member of membersByBoard) {
    statements.push({
      sql: `INSERT OR REPLACE INTO board_members (workspace_id, board_id, user_id, role, created_by, created_at)
            VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
      params: [
        workspaceId,
        member.board_id,
        member.user_id,
        member.role,
        member.created_by ?? null,
        member.created_at,
      ],
    })
  }

  // A flow goes in before the lanes that name it, and a lane goes in with no parent: a child may
  // be listed before its parent, and a foreign key does not wait for the rest of the array. The
  // second pass is what makes the tree.
  for (const flow of design.flows) {
    const description =
      typeof flow.description === 'string' ? flow.description.trim().slice(0, FLOW_DESCRIPTION_LIMIT) : ''
    statements.push({
      sql: `INSERT OR REPLACE INTO board_flows (id, workspace_id, board_id, kind, name, description, color, icon, position)
            VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
      params: [
        flow.id,
        workspaceId,
        flow.boardId,
        flow.kind,
        flow.name ?? '',
        description || null,
        isFlowColor(flow.color) ? flow.color : null,
        isTypeIconKey(flow.icon) ? flow.icon : null,
        flow.order ?? 0,
      ],
    })
  }
  for (const lane of design.lanes) {
    const extras = laneExtras(lane)
    statements.push({
      sql: `INSERT OR REPLACE INTO lanes (id, workspace_id, board_id, parent_id, position, name, flow_id,
              orientation, stage, wip_limit, description, kind, exit_criteria)
            VALUES (?1, ?2, ?3, NULL, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)`,
      params: [
        lane.id,
        workspaceId,
        lane.boardId,
        lane.order ?? 0,
        lane.name ?? '',
        lane.flowId,
        lane.orientation ?? null,
        lane.stage ?? null,
        lane.wipLimit ?? null,
        lane.description ?? '',
        lane.kind ?? null,
        extras.exitCriteria,
      ],
    })
  }
  for (const lane of design.lanes) {
    if (!lane.parentId) continue
    statements.push({
      sql: 'UPDATE lanes SET parent_id = ?1 WHERE id = ?2 AND workspace_id = ?3',
      params: [lane.parentId, lane.id, workspaceId],
    })
  }

  for (const placement of placements) {
    statements.push({
      sql: `INSERT OR REPLACE INTO placements (id, workspace_id, board_id, item_id, lane_id, lane_entered_at, rank)
            VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`,
      params: [
        placement.id,
        workspaceId,
        placement.boardId ?? design.lanes.find((lane) => lane.id === placement.laneId)?.boardId ?? '',
        placement.itemId,
        placement.laneId,
        placement.laneEnteredAt ?? null,
        placement.rank ?? 0,
      ],
    })
  }

  const applied = await commitGuarded(db, claim, statements)
  if (!applied) return undefined
  return {
    boards: design.boards,
    flows: design.flows,
    lanes: design.lanes,
    placements,
    placed: placements.length,
    skipped: design.placements.length - placements.length,
  }
}
