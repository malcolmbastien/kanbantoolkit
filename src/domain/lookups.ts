/**
 * Indexed lookups for the two lists every board surface reads by id.
 *
 * `array.find` in a render path is linear in the number of types or boards, and the card face asks
 * for a type once per card — so a board of a thousand cards did a thousand scans of a list that
 * never changed during the render. These build a `Map` once; a caller that already memoizes its
 * lists gets one index per data revision.
 */

import type { Board, IssueType } from './types'

/** The type to draw when an id names nothing on this instance. */
export function unknownIssueType(id: string): IssueType {
  return { id, name: 'Item', color: '#64748b' }
}

/** The type to draw in a view that says an item has no type at all. */
export function noIssueType(id: string): IssueType {
  return { id, name: 'No type', color: '#64748b' }
}

export function indexIssueTypes(types: readonly IssueType[]): ReadonlyMap<string, IssueType> {
  return new Map(types.map((type) => [type.id, type] as const))
}

export function indexBoards(boards: readonly Board[]): ReadonlyMap<string, Board> {
  return new Map(boards.map((board) => [board.id, board] as const))
}
