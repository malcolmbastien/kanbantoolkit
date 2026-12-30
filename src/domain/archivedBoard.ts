import type { Board, Placement } from './types'

/**
 * Archived boards are read-only.
 *
 * A board that is archived keeps its lanes, cards and history, and can be read and unarchived —
 * but nothing inside it is a valid target for a write until it is back in play. These helpers are
 * the pure half of that rule: the store, the UI and the server's writes all ask the same question.
 */
export function boardIsReadOnly(board: Board | undefined): boolean {
  return Boolean(board?.archived)
}

/** Whether any placement of the item sits on an archived board. */
export function itemOnArchivedBoard(
  boards: readonly Board[],
  placements: readonly Placement[],
  itemId: string,
): boolean {
  if (!placements.some((placement) => placement.itemId === itemId)) return false
  const archived = new Set(boards.filter((board) => board.archived).map((board) => board.id))
  return placements.some((placement) => placement.itemId === itemId && archived.has(placement.boardId))
}
