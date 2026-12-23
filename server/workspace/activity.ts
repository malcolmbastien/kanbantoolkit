/**
 * A board's activity stream.
 *
 * It is a board-scoped event log, not an item history: a card event carries only the item id, a
 * deletion carries no card at all, and a design change is one board-level sentence. The stream is
 * written by the client where the change is accepted, with the server as the authority for the
 * actor and the clock. That keeps this table out of the workspace document and out of `item_log`:
 * a card's log is deleted with the card, while the board stream must still remember that a card
 * was deleted without remembering which one.
 */

import type { Database, Statement } from '../db'
import { commitGuarded } from '../db'
import type { BoardActivityEvent, BoardActivityKind } from '../../src/domain/types'

export const BOARD_ACTIVITY_PAGE = 50
export const BOARD_ACTIVITY_MAX = 100
const SUMMARY_MAX = 300
const ID_MAX = 100

export const BOARD_ACTIVITY_KINDS = new Set<BoardActivityKind>([
  'card.created',
  'card.updated',
  'card.deleted',
  'board.updated',
])

const CARD_KINDS = new Set<BoardActivityKind>(['card.created', 'card.updated', 'card.deleted'])

export interface BoardActivityPage {
  events: BoardActivityEvent[]
  nextCursor: string | null
  total: number
}

type Row = Record<string, unknown>

const text = (value: unknown): string => (typeof value === 'string' ? value : '')
const maybeText = (value: unknown): string | undefined => (typeof value === 'string' && value ? value : undefined)

/** Whether the board is one this workspace can read. */
export async function boardExists(db: Database, boardId: string, workspaceId: string): Promise<boolean> {
  return Boolean(await db.get('SELECT 1 AS seen FROM boards WHERE id = ?1 AND workspace_id = ?2', [boardId, workspaceId]))
}

/**
 * Whether a board id belongs to another workspace.
 *
 * A card may be moved before the design write that creates its new board has landed, so an id
 * that is not here yet is allowed to wait in its history row. An id owned elsewhere is refused.
 */
export async function boardBelongsElsewhere(db: Database, boardId: string, workspaceId: string): Promise<boolean> {
  return Boolean(
    await db.get('SELECT 1 AS seen FROM boards WHERE id = ?1 AND workspace_id <> ?2', [boardId, workspaceId]),
  )
}

function eventFrom(row: Row): BoardActivityEvent {
  const actorId = maybeText(row.actor_id)
  const via = maybeText(row.via)
  const itemId = maybeText(row.item_id)
  const summary = maybeText(row.summary)
  return {
    id: text(row.id),
    boardId: text(row.board_id),
    at: typeof row.at === 'number' ? row.at : Number(row.at ?? 0),
    ...(actorId ? { actorId } : {}),
    ...(via ? { via } : {}),
    kind: text(row.kind) as BoardActivityKind,
    ...(itemId ? { itemId } : {}),
    ...(summary ? { summary } : {}),
  }
}

/** One page, newest first, with a cursor made of the last row's sort pair. */
export async function readBoardActivity(
  db: Database,
  boardId: string,
  workspaceId: string,
  options: { cursor?: string; limit?: string } = {},
): Promise<BoardActivityPage> {
  const requested = Number(options.limit)
  const limit = Number.isFinite(requested) && requested > 0
    ? Math.min(BOARD_ACTIVITY_MAX, Math.floor(requested))
    : BOARD_ACTIVITY_PAGE
  let cursorAt: number | undefined
  let cursorId: string | undefined
  if (options.cursor) {
    const [at, id] = options.cursor.split('|')
    const parsed = Number(at)
    if (Number.isFinite(parsed) && id) {
      cursorAt = parsed
      cursorId = id
    }
  }

  const cutoff = cursorAt !== undefined && cursorId !== undefined
    ? 'AND (at < ?3 OR (at = ?3 AND id < ?4))'
    : ''
  const params: unknown[] = cursorAt !== undefined && cursorId !== undefined
    ? [workspaceId, boardId, cursorAt, cursorId, limit + 1]
    : [workspaceId, boardId, limit + 1]
  const rows = await db.all<Row>(
    `SELECT id, board_id, at, actor_id, via, kind, item_id, summary
       FROM board_activity
      WHERE workspace_id = ?1 AND board_id = ?2 ${cutoff}
      ORDER BY at DESC, id DESC
      LIMIT ?${params.length}`,
    params,
  )
  const page = rows.slice(0, limit)
  const last = page[page.length - 1]
  const total = await db.get<{ n: number }>(
    'SELECT COUNT(*) AS n FROM board_activity WHERE workspace_id = ?1 AND board_id = ?2',
    [workspaceId, boardId],
  )
  return {
    events: page.map(eventFrom),
    nextCursor: rows.length > limit && last ? `${last.at}|${last.id}` : null,
    total: Number(total?.n ?? 0),
  }
}

export interface BoardActivityInsert {
  id: string
  workspaceId: string
  boardId: string
  at: number
  actorId: string
  via?: string
  kind: BoardActivityKind
  itemId?: string
  summary?: string
}

/**
 * The one insert shape for a board event. `ignoreDuplicates` is the guarded claim's form: a chosen
 * id that already exists changes no row, and the caller's unit rolls back rather than rewriting the
 * original event. Server-derived rows use a plain insert so a collision fails the whole write.
 */
export function boardActivityInsertStatement(
  input: BoardActivityInsert,
  options: { ignoreDuplicates?: boolean } = {},
): Statement {
  return {
    sql: `${options.ignoreDuplicates ? 'INSERT OR IGNORE' : 'INSERT'} INTO board_activity
            (id, workspace_id, board_id, at, actor_id, via, kind, item_id, summary)
          VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
    params: [
      input.id.slice(0, ID_MAX),
      input.workspaceId,
      input.boardId,
      input.at,
      input.actorId,
      input.via ?? null,
      input.kind,
      input.itemId ?? null,
      input.summary ?? null,
    ],
  }
}

export type BoardActivityWriteResult =
  | { ok: true; event: BoardActivityEvent }
  | { ok: false; reason: 'invalid' | 'conflict' | 'not_found' }

type Ownership = 'missing' | 'owned' | 'elsewhere'

/** Whether an item id is in this workspace, and on this board when it has placements at all. */
async function itemOwnership(db: Database, itemId: string, workspaceId: string, boardId: string): Promise<Ownership> {
  const item = await db.get<{ workspace_id: string }>('SELECT workspace_id FROM items WHERE id = ?1', [itemId])
  if (!item) return 'missing'
  if (item.workspace_id !== workspaceId) return 'elsewhere'
  const placements = await db.all<{ board_id: string }>(
    'SELECT board_id FROM placements WHERE workspace_id = ?1 AND item_id = ?2',
    [workspaceId, itemId],
  )
  if (placements.length === 0) return 'owned'
  return placements.some((placement) => placement.board_id === boardId) ? 'owned' : 'elsewhere'
}

/**
 * Validate and write one event, saying why when it is refused so the route can choose its status.
 *
 * The actor, clock and token name are the caller's arguments — never fields read from the event.
 * A duplicate id is a conflict and changes nothing, including no redaction; the insert and the
 * deletion's reference clearing are one guarded transaction.
 */
export async function writeBoardActivityDetailed(
  db: Database,
  workspaceId: string,
  boardId: string,
  input: { event?: unknown; redactItemId?: unknown },
  actorId: string,
  via?: string,
): Promise<BoardActivityWriteResult> {
  if (!(await boardExists(db, boardId, workspaceId))) return { ok: false, reason: 'not_found' }

  const raw = input.event
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, reason: 'invalid' }
  const event = raw as Record<string, unknown>
  const id = typeof event.id === 'string' ? event.id.slice(0, ID_MAX) : ''
  const kind = typeof event.kind === 'string' ? (event.kind as BoardActivityKind) : undefined
  if (!id || !kind || !BOARD_ACTIVITY_KINDS.has(kind)) return { ok: false, reason: 'invalid' }
  if (event.boardId !== undefined && event.boardId !== boardId) return { ok: false, reason: 'invalid' }

  // The client names the item, never a title or a snapshot. A deleted event may not name one at all.
  let itemId: string | undefined
  if (CARD_KINDS.has(kind) && kind !== 'card.deleted') {
    itemId = typeof event.itemId === 'string' && event.itemId ? event.itemId.slice(0, ID_MAX) : undefined
    if (!itemId) return { ok: false, reason: 'invalid' }
    if ((await itemOwnership(db, itemId, workspaceId, boardId)) === 'elsewhere') return { ok: false, reason: 'not_found' }
  }

  const summary = kind === 'board.updated'
    ? typeof event.summary === 'string'
      ? event.summary.trim().slice(0, SUMMARY_MAX)
      : ''
    : undefined
  if (kind === 'board.updated' && !summary) return { ok: false, reason: 'invalid' }

  const supplied = input.redactItemId
  if (supplied !== undefined && supplied !== null && typeof supplied !== 'string') {
    return { ok: false, reason: 'invalid' }
  }
  const redactItemId = typeof supplied === 'string' && supplied ? supplied.slice(0, ID_MAX) : undefined
  if (redactItemId && kind !== 'card.deleted') return { ok: false, reason: 'invalid' }
  if (redactItemId && (await itemOwnership(db, redactItemId, workspaceId, boardId)) === 'elsewhere') {
    return { ok: false, reason: 'not_found' }
  }

  const at = Date.now()
  const claim = boardActivityInsertStatement(
    {
      id,
      workspaceId,
      boardId,
      at,
      actorId,
      ...(via ? { via } : {}),
      kind,
      ...(itemId ? { itemId } : {}),
      ...(summary ? { summary } : {}),
    },
    { ignoreDuplicates: true },
  )
  const following: Statement[] = []
  if (kind === 'card.deleted' && redactItemId) {
    following.push({
      sql: 'UPDATE board_activity SET item_id = NULL WHERE workspace_id = ?1 AND board_id = ?2 AND item_id = ?3',
      params: [workspaceId, boardId, redactItemId],
    })
  }

  if (!(await commitGuarded(db, claim, following))) return { ok: false, reason: 'conflict' }

  return {
    ok: true,
    event: {
      id,
      boardId,
      at,
      actorId,
      ...(via ? { via } : {}),
      kind,
      ...(itemId ? { itemId } : {}),
      ...(summary ? { summary } : {}),
    },
  }
}

/**
 * Write one event. `redactItemId` is the id of a card that has just been deleted: it is used only
 * to clear the reference from earlier rows, then forgotten. The deletion event itself stores no
 * card id, title or snapshot.
 */
export async function writeBoardActivity(
  db: Database,
  workspaceId: string,
  boardId: string,
  input: { event?: unknown; redactItemId?: unknown },
  actorId: string,
  via?: string,
): Promise<BoardActivityEvent | undefined> {
  const result = await writeBoardActivityDetailed(db, workspaceId, boardId, input, actorId, via)
  return result.ok ? result.event : undefined
}
