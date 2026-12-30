import { describe, expect, it } from 'vitest'
import { boardCategoryIdOf, boardCategoryName, boardLabelIdsOf, filterHomeBoards, pruneBoardLabelIds, UNFILED_CATEGORY } from './boardOrganization'
import type { Board, BoardCategory, BoardLabel } from './types'

const categories: BoardCategory[] = [
  { id: 'cat-eng', name: 'Engineering' },
  { id: 'cat-product', name: 'Product' },
]
const labels: BoardLabel[] = [
  { id: 'lbl-customer', name: 'Customer-facing', color: '#0ea5e9' },
  { id: 'lbl-planning', name: 'Q4 planning', color: '#f59e0b' },
]
const board = (id: string, extra: Partial<Board> = {}): Board => ({
  id,
  name: id,
  band: 'team',
  description: '',
  ...extra,
})

describe('board organization', () => {
  it('resolves missing and stale categories to Unfiled and prunes labels', () => {
    const board1 = board('A', { boardCategoryId: 'gone', labelIds: ['lbl-customer', 'gone', 'lbl-customer'] })
    expect(boardCategoryIdOf(board1, categories)).toBe(UNFILED_CATEGORY)
    expect(boardCategoryName(UNFILED_CATEGORY, categories)).toBe('Uncategorized')
    expect(boardLabelIdsOf(board1, labels)).toEqual(['lbl-customer'])
    expect(pruneBoardLabelIds(['lbl-customer', 'gone', 'lbl-planning'], labels)).toEqual(['lbl-customer', 'lbl-planning'])
  })

  it('filters by category, labels, band and archived visibility', () => {
    const boards = [
      board('Atlas', { name: 'Atlas', boardCategoryId: 'cat-eng', labelIds: ['lbl-customer', 'lbl-planning'] }),
      board('Nova', { name: 'Nova', boardCategoryId: 'cat-eng', labelIds: ['lbl-customer'] }),
      board('Strategy', { name: 'Strategy', band: 'portfolio', boardCategoryId: 'cat-product' }),
      board('Old', { name: 'Old', archived: true }),
    ]
    expect(filterHomeBoards(boards, categories, labels).map((b) => b.name)).toEqual(['Atlas', 'Nova', 'Strategy'])
    expect(filterHomeBoards(boards, categories, labels, { categoryId: 'cat-eng', labelIds: ['lbl-customer'] }).map((b) => b.name)).toEqual([
      'Atlas',
      'Nova',
    ])
    expect(
      filterHomeBoards(boards, categories, labels, {
        categoryId: 'cat-eng',
        labelIds: ['lbl-customer', 'lbl-planning'],
      }).map((b) => b.name),
    ).toEqual(['Atlas'])
    expect(filterHomeBoards(boards, categories, labels, { categoryId: UNFILED_CATEGORY }).map((b) => b.name)).toEqual([])
    expect(filterHomeBoards(boards, categories, labels, { band: 'portfolio' }).map((b) => b.name)).toEqual(['Strategy'])
    expect(filterHomeBoards(boards, categories, labels, { showArchived: true }).map((b) => b.name)).toEqual([
      'Atlas',
      'Nova',
      'Old',
      'Strategy',
    ])
  })
})
