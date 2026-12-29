/**
 * Board reads: the list, and one board with its flows, lanes, placements and cards.
 *
 * Part of the operations contract in `./shared.ts`; `../operations.ts` re-exports it.
 */

import { cardsFlows, discoveryFlow, initiativesFlow } from '../../src/domain/flows'
import { boardFromRow, readWorkspace } from '../workspace/read'
import { boardView, boundedLimit, compactItem, decodeCursor, no, ok, pageOf, tree, type Op, type OpCaller } from './shared'

/** Who is acting: resolved from a bearer token, never from a request body. */
export async function listBoards(caller: OpCaller, input: { limit?: unknown; cursor?: string } = {}): Promise<Op<{ data: ReturnType<typeof boardView>[]; nextCursor: string | null }>> {
  const limit = boundedLimit(input.limit)
  const cursor = decodeCursor(input.cursor)
  const params: unknown[] = [caller.workspaceId]
  let where = 'workspace_id = ?1'
  if (cursor) {
    params.push(cursor)
    where += ` AND id > ?${params.length}`
  }
  params.push(limit + 1)
  const rows = await caller.db.all<Record<string, unknown> & { id: string }>(
    // scoped by its workspace_id: the WHERE always starts with it, and the cursor narrows within it.
    `SELECT * FROM boards WHERE ${where} ORDER BY id LIMIT ?${params.length}`,
    params,
  )
  return ok(pageOf(rows.map((row) => boardView(boardFromRow(row))), limit))
}

export async function getBoard(caller: OpCaller, boardId: string) {
  // A board reading is cards and columns: no card's history is part of the answer.
  const state = await readWorkspace(caller.db, caller.workspaceId, { history: false })
  const board = state.boards.find((b) => b.id === boardId)
  if (!board) return no(404, 'not_found', 'no such board')

  const placements = state.placements.filter((p) => p.boardId === board.id)
  const byItem = new Map(placements.map((p) => [p.itemId, p]))
  // `cards` keeps meaning the board's first cards flow: `v1` may add, never remove or retype. A
  // board with more than one cards flow returns the rest in `flows`, which is the additive door.
  const cards = cardsFlows(state.flows, board.id)
  const initiatives = initiativesFlow(state.flows, board.id)
  const discovery = discoveryFlow(state.flows, board.id)
  return ok({
    board: boardView(board),
    workflows: {
      cards: cards[0] ? tree(state.lanes, cards[0]) : [],
      initiatives: initiatives ? tree(state.lanes, initiatives) : [],
    },
    flows: [...cards, ...(initiatives ? [initiatives] : []), ...(discovery ? [discovery] : [])].map((flow) => ({
      id: flow.id,
      name: flow.name,
      kind: flow.kind,
      order: flow.order,
      lanes: tree(state.lanes, flow),
    })),
    placements: placements.map((p) => ({ itemId: p.itemId, laneId: p.laneId, rank: p.rank ?? 0 })),
    items: state.items.filter((item) => byItem.has(item.id) && !item.archived).map((item) => compactItem(item, byItem.get(item.id))),
  })
}

