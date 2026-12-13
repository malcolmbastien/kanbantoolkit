/**
 * The attention reading behind a dashboard's band and its rows.
 *
 * Part of the operations contract in `./shared.ts`; `../operations.ts` re-exports it.
 */

import { ATTENTION_TILES, boardAttention, orderRows, type AttentionCounts, type AttentionRow } from '../../src/domain/attention'
import type { Graph } from '../../src/domain/derive'
import { readWorkspace } from '../workspace/read'
import { boundedLimit, compactItem, decodeCursor, encodeCursor, no, ok, type OpCaller } from './shared'

export interface AttentionFilters {
  /** One board, or every board on the instance. */
  boardId?: string
  /** A person's id, or `me`. */
  assignee?: string
  /** One signal: blocked, waiting, overdue, dueSoon, lateSubtask, lateStart, stale, unassigned. */
  signal?: string
  limit?: unknown
  cursor?: string
}

const SIGNAL_KEYS = ATTENTION_TILES.map((tile) => tile.key)

const emptyCounts = (): AttentionCounts => ({
  blocked: 0,
  waiting: 0,
  overdue: 0,
  dueSoon: 0,
  lateSubtask: 0,
  lateStart: 0,
  stale: 0,
  unassigned: 0 })

export async function listAttention(caller: OpCaller, filters: AttentionFilters = {}) {
  // Signals are derived from state and structure; a card's prose and history do not feed them.
  const state = await readWorkspace(caller.db, caller.workspaceId, { history: false })
  const now = Date.now()

  let boardId: string | undefined
  let boardName: string | undefined
  let scopeBoards = state.boards.filter((board) => !board.archived)
  if (filters.boardId !== undefined && filters.boardId !== '') {
    const asked = state.boards.find((board) => board.id === filters.boardId)
    if (!asked) return no(404, 'not_found', 'no such board')
    boardId = asked.id
    boardName = asked.name
    scopeBoards = [asked]
  }

  if (filters.assignee !== undefined && filters.assignee !== 'me' && !filters.assignee.trim()) {
    return no(422, 'invalid', '`assignee` must be a person id, or `me`', { field: 'assignee' })
  }
  const assignee = filters.assignee === 'me' ? caller.user.id : filters.assignee

  if (filters.signal !== undefined && filters.signal !== '' && !SIGNAL_KEYS.includes(filters.signal as never)) {
    return no(422, 'invalid', `\`signal\` takes ${SIGNAL_KEYS.join(', ')}`, { field: 'signal' })
  }

  const graph: Graph = {
    items: state.items,
    edges: state.edges,
    links: state.links,
    placements: state.placements,
    lanes: state.lanes,
  }

  // One row per item, with every signal the boards it sits on raise.
  const found = new Map<string, AttentionRow & { boardId: string; boardName: string }>()
  for (const board of scopeBoards) {
    const reading = boardAttention(graph, board.id, state.issueTypes, state.flows, { boards: state.boards, now })
    for (const row of reading.rows) {
      if (row.signals.length === 0) continue
      const existing = found.get(row.item.id)
      if (!existing) {
        found.set(row.item.id, { ...row, boardId: board.id, boardName: board.name })
        continue
      }
      for (const signal of row.signals) {
        if (!existing.signals.some((kept) => kept.key === signal.key)) existing.signals.push(signal)
      }
    }
  }

  const scoped = assignee
    ? [...found.values()].filter((row) => (row.item.assignees ?? []).includes(assignee))
    : [...found.values()]

  // The counts describe the scope, not the tile a caller is looking through: a board's Blocked
  // count is the same number whether the rows are narrowed to Blocked or not.
  const counts = emptyCounts()
  for (const row of scoped) for (const signal of row.signals) counts[signal.key] += 1

  const rows = filters.signal ? scoped.filter((row) => row.signals.some((signal) => signal.key === filters.signal)) : scoped
  // `orderRows` answers the dashboard's order; the board a row was read from travels with it.
  const ordered = orderRows(rows) as Array<AttentionRow & { boardId: string; boardName: string }>

  const limit = boundedLimit(filters.limit)
  const at = Number(decodeCursor(filters.cursor) ?? 0)
  const offset = Number.isInteger(at) && at > 0 ? at : 0
  const page = ordered.slice(offset, offset + limit)

  return ok({
    scope: {
      boardId: boardId ?? null,
      ...(boardName ? { boardName } : {}),
      assignee: assignee ?? null,
      boards: scopeBoards.length,
    },
    counts,
    total: ordered.length,
    data: page.map((row) => ({
      item: compactItem(
        row.item,
        state.placements.find((placement) => placement.itemId === row.item.id && placement.boardId === row.boardId),
      ),
      boardId: row.boardId,
      boardName: row.boardName,
      status: row.status,
      ...(row.stage ? { stage: row.stage } : {}),
      ...(row.ageDays !== undefined ? { ageDays: row.ageDays } : {}),
      signals: row.signals,
    })),
    nextCursor: offset + limit < ordered.length ? encodeCursor(String(offset + limit)) : null,
  })
}

