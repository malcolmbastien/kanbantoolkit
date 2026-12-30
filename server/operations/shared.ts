/**
 * The acts, once.
 *
 * A tool table, an HTTP route and the app are three doors to the same operations; this is the room
 * behind them. Everything here takes a caller resolved from a credential and a plain input, and
 * answers either a value or a refusal with the domain's own sentence. No `Context`, no status codes,
 * no headers — the transport decides how a refusal looks on the wire.
 *
 * The rules are not restated here. A move asks `src/domain/move.ts`, a retype asks `canRetype`, a
 * parent asks `canSetParent`, an objective's completeness asks `objectiveRollup`. What this module
 * adds is the part that needs a database: reading the workspace, writing in one transaction, and
 * recording the trail with the token that acted.
 */

import { statement } from '../audit'
import type { Database, Statement } from '../db'
import { randomToken } from '../auth/oauth'
import type { AuthUser } from '../auth/session'
import { heldByOther } from '../workspace/locks'
import { boardActivityInsertStatement } from '../workspace/activity'
import type { Role } from '../../src/domain/roles'
import type { Scope } from '../../src/domain/scopes'
import type { Board, BoardFlow, Item, ItemLogEntry, Lane, Placement } from '../../src/domain/types'
import { GENERAL_CATEGORY_ID } from '../../src/domain/boardOrganization'

/** Who is acting: resolved from a bearer token, never from a request body. */
export interface OpCaller {
  db: Database
  user: AuthUser
  /** The token that acted — named in the trail, and the unit a rate limit counts. */
  tokenId: string
  /** The token's own name, so a card's history can say "via CI bot" beside the person. */
  tokenName?: string
  scopes: Scope[]
  workspaceId: string
  role: Role
}

export interface ApiFailure {
  status: 400 | 401 | 403 | 404 | 409 | 413 | 422 | 423 | 429 | 503
  code: string
  message: string
  details?: Record<string, unknown>
}

export type Op<T> = { ok: true; value: T } | { ok: false; error: ApiFailure }

export const ok = <T>(value: T): Op<T> => ({ ok: true, value })
export const no = (status: ApiFailure['status'], code: string, message: string, details?: Record<string, unknown>): Op<never> => ({
  ok: false,
  error: { status, code, message, ...(details ? { details } : {}) },
})

/* ---- The shapes a client sees ------------------------------------------------------------- */

export const compactItem = (item: Item, placement?: Placement) => ({
  id: item.id,
  title: item.title,
  typeId: item.typeId,
  ...(item.createdById ? { createdById: item.createdById } : {}),
  ...(item.initiativeCategoryId ? { initiativeCategoryId: item.initiativeCategoryId } : {}),
  ...(item.priority ? { priority: item.priority } : {}),
  ...(item.assignees?.length ? { assignees: item.assignees } : {}),
  ...(item.tagIds?.length ? { tagIds: item.tagIds } : {}),
  ...(item.targetStartDate ? { targetStartDate: item.targetStartDate } : {}),
  ...(item.targetEndDate ? { targetEndDate: item.targetEndDate } : {}),
  ...(item.dueDate ? { dueDate: item.dueDate } : {}),
  ...(item.externalLabel ? { externalLabel: item.externalLabel } : {}),
  ...(item.externalUrl ? { externalUrl: item.externalUrl } : {}),
  ...(placement ? { boardId: placement.boardId, laneId: placement.laneId, rank: placement.rank ?? 0 } : {}),
  rev: item.rev ?? 0,
  createdAt: item.createdAt,
  ...(item.updatedAt !== undefined ? { updatedAt: item.updatedAt } : {}),
  ...(item.resolvedAt !== undefined ? { resolvedAt: item.resolvedAt } : {}),
  ...(item.archived ? { archived: true } : {}),
  // A filed-away item says whether its work was done; absence is the completed case.
  ...(item.discarded ? { discarded: true } : {}),
  ...(item.blocked ? { blocked: true } : {}),
  ...(item.blockedReason ? { blockedReason: item.blockedReason } : {}),
})

export const boardView = (board: Board) => ({
  id: board.id,
  name: board.name,
  band: board.band,
  description: board.description ?? '',
  boardCategoryId: board.boardCategoryId ?? GENERAL_CATEGORY_ID,
  ...(board.labelIds?.length ? { labelIds: board.labelIds } : {}),
  ...(board.archived ? { archived: true } : {}),
  ...(board.linkedWorkflows?.length ? { linkedWorkflows: board.linkedWorkflows } : {}),
  wipEnforcement: board.wipEnforcement ?? 'visualize',
})

export interface LaneNode {
  id: string
  name: string
  workflow: string
  stage?: string
  parentId: string | null
  order: number
  wipLimit?: number
  orientation?: string
  children?: LaneNode[]
}

const laneNode = (lane: Lane, flow: BoardFlow, children: LaneNode[]): LaneNode => ({
  id: lane.id,
  name: lane.name,
  // `workflow` stays the *kind* on the wire: `/api/v1` promised it, and a script branches on
  // "cards" or "initiatives" rather than on which of several cards flows a lane sits in.
  workflow: flow.kind,
  ...(lane.stage ? { stage: lane.stage } : {}),
  parentId: lane.parentId,
  order: lane.order,
  ...(lane.wipLimit !== undefined ? { wipLimit: lane.wipLimit } : {}),
  ...(lane.orientation ? { orientation: lane.orientation } : {}),
  ...(children.length ? { children } : {}),
})

/** One flow's lanes as the tree they are, roots first. */
export function tree(lanes: Lane[], flow: BoardFlow): LaneNode[] {
  const mine = lanes.filter((lane) => lane.flowId === flow.id)
  const build = (parentId: string | null): LaneNode[] =>
    mine
      .filter((lane) => lane.parentId === parentId)
      .sort((a, b) => a.order - b.order)
      .map((lane) => laneNode(lane, flow, build(lane.id)))
  return build(null)
}

/* ---- Cursors and pages (shared, so both doors bound identically) --------------------------- */

export const DEFAULT_LIMIT = 50
export const MAX_LIMIT = 200

export function boundedLimit(raw: unknown): number {
  const value = Number(raw ?? DEFAULT_LIMIT)
  return Math.min(MAX_LIMIT, Math.max(1, Number.isFinite(value) ? Math.floor(value) : DEFAULT_LIMIT))
}

/** A cursor is opaque to a client: base64url of the last id it saw. Both runtimes have `btoa`. */
export const encodeCursor = (value: string) => btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const decodeCursor = (value: string | undefined): string | undefined => {
  if (!value) return undefined
  try {
    return atob(value.replace(/-/g, '+').replace(/_/g, '/'))
  } catch {
    return undefined
  }
}

export function pageOf<T extends { id: string }>(rows: T[], limit: number) {
  const slice = rows.slice(0, limit)
  return {
    data: slice,
    nextCursor: rows.length > limit ? encodeCursor(slice[slice.length - 1].id) : null,
  }
}


/* ---- The trail ---------------------------------------------------------------------------- */

/**
 * One write, one trail entry: the token's **owner** as the actor, the operation, the item, and the
 * token. A script cannot write as somebody else, and cannot write without a record.
 */
export const auditWrite = (caller: OpCaller, operation: string, target: string, extra: Record<string, unknown> = {}): Statement =>
  statement({
    actorId: caller.user.id,
    action: 'api.write',
    targetType: 'item',
    targetId: target,
    data: {
      operation,
      token: caller.tokenId,
      ...(caller.tokenName ? { tokenName: caller.tokenName } : {}),
      scopes: caller.scopes,
      ...extra,
    },
  })

export const newId = (prefix = 'i') => `${prefix}_${randomToken(9)}`

/**
 * Record one board-activity row for a write made through a token.
 *
 * The app feeds the stream from the browser as each change is accepted; an agent has no browser,
 * so its operations write the same rows at the server seam. The actor is the token's owner and the
 * token's name travels as `via`, which is what turns "Malcolm updated a card" into "Malcolm via
 * OpenCode updated a card" in the board's Activity drawer.
 */
export function boardActivityWrites(
  caller: OpCaller,
  kind: 'card.created' | 'card.updated' | 'card.deleted',
  itemId: string | undefined,
  boardIds: Iterable<string>,
): Statement[] {
  const at = Date.now()
  return [...new Set(boardIds)]
    .filter(Boolean)
    .map((boardId) =>
      boardActivityInsertStatement({
        id: newId('ba'),
        workspaceId: caller.workspaceId,
        boardId,
        at,
        actorId: caller.user.id,
        ...(caller.tokenName ? { via: caller.tokenName } : {}),
        kind,
        ...(itemId ? { itemId } : {}),
      }),
    )
}

export async function recordBoardActivity(
  caller: OpCaller,
  kind: 'card.created' | 'card.updated' | 'card.deleted',
  itemId: string | undefined,
  boardIds: Iterable<string>,
): Promise<void> {
  const statements = boardActivityWrites(caller, kind, itemId, boardIds)
  if (statements.length) await caller.db.batch(statements)
}

/** The boards an item is placed on, for a board-activity row after a content change. */
export async function itemBoardIds(caller: OpCaller, itemId: string): Promise<string[]> {
  const rows = await caller.db.all<{ board_id: string }>(
    'SELECT DISTINCT board_id FROM placements WHERE workspace_id = ?1 AND item_id = ?2',
    [caller.workspaceId, itemId],
  )
  return rows.map((row) => row.board_id)
}

export const editedEntry = (context: { id: () => string; at: number; by: string }, what: string): ItemLogEntry => ({
  id: context.id(),
  at: context.at,
  kind: 'edited',
  note: what,
  by: context.by,
})

/**
 * A card somebody has open in the app.
 *
 * The lease is the app's, and a token has no tab of its own to hold one with, so any live lease is
 * somebody else's pen. Content and relationships are refused while it stands; arrangement is not,
 * which is why the move operation does not ask this.
 */
export async function heldFromAgent(caller: OpCaller, itemId: string, holder?: string) {
  const held = await heldByOther(caller.db, itemId, holder ?? `token:${caller.tokenId}`)
  if (!held) return undefined
  return no(423, 'locked', `${held.holderName} has this card open, so this change was not saved`, {
    holder: { name: held.holderName, userId: held.userId, sessionId: held.sessionId, expiresAt: held.expiresAt },
  })
}

/* ---- Reads -------------------------------------------------------------------------------- */

/**
 * Boards, in the database, one cursor page at a time.
 *
 * Every board in the workspace is listed, archived ones included (they carry `archived`). Order is
 * id; the cursor is the base64url of the last id returned, and the limit is bounded to 1..200 with
 * 50 as the default — the same contract the in-memory listing had.
 */
