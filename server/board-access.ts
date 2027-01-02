/**
 * Who may read and change one board.
 *
 * Account role sets the baseline: an Admin is a board Administrator everywhere, a Board Creator is
 * a User on workspace-visible boards (and may hold any board role on a particular board), and a
 * Board Reader is a Reader on workspace-visible boards (and may only ever be a Reader). A private
 * board is an allow-list: only explicit board members and account admins may see it.
 *
 * Every helper reads `boards.access_mode` and `board_members` at request time; nothing is cached in
 * the session. A board-specific action is judged here, never by the row `workspace_members` alone.
 */

import {
  boardRoleFor,
  canBoard,
  canOnBoard,
  isBoardAction,
  isBoardRoleGrant,
  type Action,
  type BoardAccessMode,
  type BoardRole,
  type BoardRoleGrant,
  type Role,
} from '../src/domain/roles'
import type { Database } from './db'
import { readWorkspace, type ReadOptions } from './workspace/read'
import type { Workspace } from './workspace/types'
import { defaultBoardRole } from '../src/domain/roles'

export interface BoardActor {
  db: Database
  workspaceId: string
  userId: string
  accountRole: Role
}

export function actorFromCaller(caller: {
  db: Database
  workspaceId: string
  user?: { id: string }
  role?: Role
  workspaceRole?: Role
}): BoardActor {
  return {
    db: caller.db,
    workspaceId: caller.workspaceId,
    userId: caller.user?.id ?? '',
    // Direct operation callers in tests may omit a user; a real request always carries one and a
    // role. With no account at all treat it as full account authority rather than leaking nothing.
    accountRole: caller.role ?? caller.workspaceRole ?? (caller.user ? 'viewer' : 'admin'),
  }
}

interface BoardAccessRow {
  id: string
  access_mode: string | null
}

interface MemberRow {
  board_id: string
  role: string
}

/** Every board the caller can see, with the board role that applies there. */
export async function boardRolesFor(
  db: Database,
  workspaceId: string,
  userId: string,
  accountRole: Role,
): Promise<Map<string, BoardRole>> {
  const [boards, overrides] = await Promise.all([
    db.all<BoardAccessRow>('SELECT id, access_mode FROM boards WHERE workspace_id = ?1 ORDER BY position, id', [workspaceId]),
    db.all<MemberRow>('SELECT board_id, role FROM board_members WHERE workspace_id = ?1 AND user_id = ?2', [
      workspaceId,
      userId,
    ]),
  ])
  const granted = new Map<string, BoardRoleGrant>()
  for (const row of overrides) {
    if (isBoardRoleGrant(row.role)) granted.set(row.board_id, row.role)
  }
  const roles = new Map<string, BoardRole>()
  for (const board of boards) {
    const mode: BoardAccessMode = board.access_mode === 'private' ? 'private' : 'workspace'
    const role = boardRoleFor(accountRole, mode, granted.get(board.id))
    if (role) roles.set(board.id, role)
  }
  return roles
}

export async function boardRoleForActor(actor: BoardActor, boardId: string): Promise<BoardRole | undefined> {
  const roles = await boardRolesFor(actor.db, actor.workspaceId, actor.userId, actor.accountRole)
  return roles.get(boardId)
}

export async function canBoardActor(actor: BoardActor, boardId: string, action: Action): Promise<boolean> {
  if (!isBoardAction(action)) return canOnBoard(actor.accountRole, undefined, action)
  const role = await boardRoleForActor(actor, boardId)
  return canOnBoard(actor.accountRole, role, action)
}

/** The boards a person may see, for filtering reads and SQL listings. */
export async function accessibleBoardIds(actor: BoardActor): Promise<string[]> {
  return [...(await boardRolesFor(actor.db, actor.workspaceId, actor.userId, actor.accountRole)).keys()]
}

/** The ids of items that appear on at least one board the person can see (or on no board yet). */
export async function visibleItemIds(actor: BoardActor, boardIds?: string[]): Promise<Set<string>> {
  const boards = boardIds ?? (await accessibleBoardIds(actor))
  const visible = new Set<string>()
  if (boards.length > 0) {
    const marks = boards.map((_, index) => `?${index + 2}`).join(', ')
    const rows = await actor.db.all<{ id: string }>(
      `SELECT DISTINCT item_id AS id FROM placements WHERE workspace_id = ?1 AND board_id IN (${marks})`,
      [actor.workspaceId, ...boards],
    )
    for (const row of rows) visible.add(row.id)
  }
  // An unplaced item is not on any private board; keep it visible to those who may read the workspace.
  const unplaced = await actor.db.all<{ id: string }>(
    `SELECT i.id FROM items i WHERE i.workspace_id = ?1
        AND NOT EXISTS (
          SELECT 1 FROM placements p WHERE p.workspace_id = i.workspace_id AND p.item_id = i.id
        )`,
    [actor.workspaceId],
  )
  for (const row of unplaced) visible.add(row.id)
  return visible
}

/** The boards an item is placed on. */
export async function itemBoardIds(
  db: Database,
  workspaceId: string,
  itemId: string,
): Promise<string[]> {
  const rows = await db.all<{ board_id: string }>(
    'SELECT DISTINCT board_id FROM placements WHERE workspace_id = ?1 AND item_id = ?2',
    [workspaceId, itemId],
  )
  return rows.map((row) => row.board_id)
}

/**
 * Whether an item may take an action on at least one board it is placed on. An item on no board is
 * not board-gated (creation arrives before its placement); one placed only on hidden boards is
 * hidden from this actor.
 */
export async function canItemActor(actor: BoardActor, itemId: string, action: Action): Promise<{ allowed: boolean; visible: boolean }> {
  const boards = await itemBoardIds(actor.db, actor.workspaceId, itemId)
  if (boards.length === 0) {
    // An unplaced item has no board role to consult; the account's default board role is the ceiling.
    const allowed = canBoard(defaultBoardRole(actor.accountRole), action)
    return { allowed, visible: true }
  }
  const roles = await boardRolesFor(actor.db, actor.workspaceId, actor.userId, actor.accountRole)
  let visible = false
  for (const boardId of boards) {
    const role = roles.get(boardId)
    if (!role) continue
    visible = true
    if (canOnBoard(actor.accountRole, role, action)) return { allowed: true, visible: true }
  }
  return { allowed: false, visible }
}

/**
 * Filter a read workspace document to the boards the caller can see, and attach the caller's
 * effective board roles. The caller's own document never carries a board, placement, item, link or
 * edge from a board they have no access to.
 */
export function scopeWorkspace(state: Workspace, roles: Map<string, BoardRole>): Workspace {
  const boards = state.boards
    .filter((board) => roles.has(board.id))
    .map((board) => ({
      ...board,
      ...(board.linkedWorkflows
        ? { linkedWorkflows: board.linkedWorkflows.filter((link) => roles.has(link.boardId)) }
        : {}),
    }))
  const placements = state.placements.filter((placement) => roles.has(placement.boardId))
  const itemBoardCounts = new Map<string, number>()
  for (const placement of state.placements) {
    itemBoardCounts.set(placement.itemId, (itemBoardCounts.get(placement.itemId) ?? 0) + 1)
  }
  const visibleItemIds = new Set(placements.map((placement) => placement.itemId))
  const items = state.items.filter((item) => {
    const placed = itemBoardCounts.get(item.id) ?? 0
    return placed === 0 || visibleItemIds.has(item.id)
  })
  const liveItems = new Set(items.map((item) => item.id))
  const linked = (id: string) => liveItems.has(id)
  return {
    ...state,
    boardId: roles.has(state.boardId) ? state.boardId : (boards[0]?.id ?? ''),
    boards,
    flows: state.flows.filter((flow) => roles.has(flow.boardId)),
    lanes: state.lanes.filter((lane) => roles.has(lane.boardId)),
    placements,
    items,
    // An attribution edge names an objective (from) and an initiative (to); a decomposition edge
    // names two items. Keep an attribution while its initiative stays visible, and keep shared
    // objectives themselves: they are portfolio vocabulary, not board-owned rows.
    edges: state.edges.filter((edge) =>
      edge.kind === 'attribution' ? linked(edge.to) : linked(edge.from) && linked(edge.to),
    ),
    links: state.links.filter((link) => linked(link.from) && linked(link.to)),
    boardRoles: Object.fromEntries(roles),
  }
}

/** The workspace document as one caller may read it. */
export async function readCallerWorkspace(
  caller: {
    db: Database
    workspaceId: string
    user: { id: string }
    role?: Role
    workspaceRole?: Role
  },
  options: ReadOptions = {},
): Promise<Workspace> {
  const actor = actorFromCaller(caller)
  const [state, roles] = await Promise.all([
    readWorkspace(actor.db, actor.workspaceId, options),
    boardRolesFor(actor.db, actor.workspaceId, actor.userId, actor.accountRole),
  ])
  return scopeWorkspace(state, roles)
}

/** Whether a string is a configured board role (no `none`, for granting). */
export function boardRoleOrUndefined(value: unknown): BoardRole | undefined {
  return value === 'reader' || value === 'user' || value === 'manager' || value === 'admin' ? value : undefined
}

export function boardActionAllowed(boardRole: BoardRole | undefined, action: Action): boolean {
  return canBoard(boardRole ?? '', action)
}
