import { describe, expect, it } from 'vitest'
import { itemOnArchivedBoard } from './archivedBoard'
import type { Board, Placement } from './types'

const board = (id: string, archived = false): Board => ({
  id,
  name: id,
  band: 'team',
  description: '',
  ...(archived ? { archived: true } : {}),
})

describe('archived board locking', () => {
  it('treats an item as read-only when any of its placements is on an archived board', () => {
    const boards = [board('live'), board('old', true)]
    const placements: Placement[] = [
      { id: 'p1', boardId: 'live', itemId: 'i-live', laneId: 'l1' },
      { id: 'p2', boardId: 'old', itemId: 'i-old', laneId: 'l2' },
      { id: 'p3', boardId: 'old', itemId: 'i-both', laneId: 'l2' },
      { id: 'p4', boardId: 'live', itemId: 'i-both', laneId: 'l1' },
    ]
    expect(itemOnArchivedBoard(boards, placements, 'i-live')).toBe(false)
    expect(itemOnArchivedBoard(boards, placements, 'i-old')).toBe(true)
    expect(itemOnArchivedBoard(boards, placements, 'i-both')).toBe(true)
    expect(itemOnArchivedBoard(boards, placements, 'i-none')).toBe(false)
  })
})
