import { describe, expect, it } from 'vitest'
import {
  boardCategoryIdOf,
  boardCategoryName,
  boardLabelIdsOf,
  ensureGeneralCategory,
  filterHomeBoards,
  GENERAL_CATEGORY_ID,
  GENERAL_CATEGORY_NAME,
  pruneBoardLabelIds,
} from './boardOrganization'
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
  it('resolves missing and stale categories to General, and keeps General first', () => {
    const board1 = board('A', { boardCategoryId: 'gone', labelIds: ['lbl-customer', 'gone', 'lbl-customer'] })
    expect(boardCategoryIdOf(board1, categories)).toBe(GENERAL_CATEGORY_ID)
    expect(boardCategoryName(GENERAL_CATEGORY_ID, categories)).toBe(GENERAL_CATEGORY_NAME)
    expect(boardCategoryName('gone', categories)).toBe(GENERAL_CATEGORY_NAME)
    expect(ensureGeneralCategory(categories).map((category) => category.id)).toEqual([
      GENERAL_CATEGORY_ID,
      'cat-eng',
      'cat-product',
    ])
    expect(
      ensureGeneralCategory([{ id: 'unfiled', name: 'General' }, ...categories]).map((category) => category.id),
    ).toEqual([GENERAL_CATEGORY_ID, 'cat-eng', 'cat-product'])
    expect(boardLabelIdsOf(board1, labels)).toEqual(['lbl-customer'])
    expect(pruneBoardLabelIds(['lbl-customer', 'gone', 'lbl-planning'], labels)).toEqual(['lbl-customer', 'lbl-planning'])
  })

  it('filters live boards and archived boards separately by category, label and band', () => {
    const boards = [
      board('Atlas', { name: 'Atlas', boardCategoryId: 'cat-eng', labelIds: ['lbl-customer', 'lbl-planning'] }),
      board('Nova', { name: 'Nova', boardCategoryId: 'cat-eng', labelIds: ['lbl-customer'] }),
      board('Strategy', { name: 'Strategy', band: 'portfolio', boardCategoryId: 'cat-product' }),
      board('Old', { name: 'Old', archived: true }),
      board('Retired', { name: 'Retired', archived: true, boardCategoryId: 'cat-eng' }),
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
    expect(filterHomeBoards(boards, categories, labels, { categoryId: GENERAL_CATEGORY_ID }).map((b) => b.name)).toEqual([])
    expect(filterHomeBoards(boards, categories, labels, { band: 'portfolio' }).map((b) => b.name)).toEqual(['Strategy'])
    expect(
      filterHomeBoards(boards, categories, labels, { archivedOnly: true }).map((b) => b.name),
    ).toEqual(['Old', 'Retired'])
    expect(
      filterHomeBoards(boards, categories, labels, { archivedOnly: true, categoryId: 'cat-eng' }).map((b) => b.name),
    ).toEqual(['Retired'])
  })
})
