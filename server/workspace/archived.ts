import type { Database } from '../db'

/** The refusal every write to an archived board's work shares. */
export const ARCHIVED_BOARD_MESSAGE = 'This board is archived, so it is read-only. Unarchive it to make changes.'
export const ARCHIVED_BOARD_CODE = 'board_archived'

/** Whether this board is archived in the workspace. */
export async function boardIsArchived(db: Database, workspaceId: string, boardId: string): Promise<boolean> {
  const row = await db.get<{ archived: number | null }>(
    'SELECT archived FROM boards WHERE id = ?1 AND workspace_id = ?2',
    [boardId, workspaceId],
  )
  return row?.archived === 1
}

/** Whether any placement of the item sits on an archived board. */
export async function itemOnArchivedBoard(db: Database, workspaceId: string, itemId: string): Promise<boolean> {
  const row = await db.get<{ here: number }>(
    `SELECT 1 AS here
       FROM placements p JOIN boards b ON b.id = p.board_id AND b.workspace_id = p.workspace_id
      WHERE p.workspace_id = ?1 AND p.item_id = ?2 AND b.archived = 1
      LIMIT 1`,
    [workspaceId, itemId],
  )
  return Boolean(row)
}

/** Whether any of the named items is on an archived board. */
export async function anyItemOnArchivedBoard(
  db: Database,
  workspaceId: string,
  itemIds: readonly string[],
): Promise<boolean> {
  for (const itemId of itemIds) {
    if (await itemOnArchivedBoard(db, workspaceId, itemId)) return true
  }
  return false
}
