import { describe, expect, it } from 'vitest'
import {
  arrangeCards,
  boardDensityFor,
  cardGroupingFor,
  cardSortFor,
  compareCards,
  DEFAULT_BOARD_DENSITY,
  DEFAULT_CARD_GROUPING,
  DEFAULT_CARD_SORT,
} from './boardView'
import { detailFor } from './boardDetail'
import type { Item, IssueType } from './types'

const card = (over: Partial<Item> = {}): Item => ({
  id: 'c',
  title: 'Card',
  typeId: 't-story',
  createdAt: 100,
  ...over,
})

const types: IssueType[] = [
  { id: 't-card', name: 'Card', color: '#64748b' },
  { id: 't-bug', name: 'Bug', color: '#f43f5e' },
  { id: 't-story', name: 'Story', color: '#0ea5e9' },
]

describe('board view choices', () => {
  it('defaults missing or unknown maps to Full, manual, none and comfortable', () => {
    expect(detailFor(undefined, 'b')).toBe('full')
    expect(cardSortFor(undefined, 'b')).toBe(DEFAULT_CARD_SORT)
    expect(cardGroupingFor(undefined, 'b')).toBe(DEFAULT_CARD_GROUPING)
    expect(boardDensityFor(undefined, 'b')).toBe(DEFAULT_BOARD_DENSITY)
    expect(cardSortFor({ b: 'nonsense' as never }, 'b')).toBe(DEFAULT_CARD_SORT)
    expect(cardGroupingFor({ b: 'nonsense' as never }, 'b')).toBe(DEFAULT_CARD_GROUPING)
    expect(boardDensityFor({ b: 'nonsense' as never }, 'b')).toBe(DEFAULT_BOARD_DENSITY)
    expect(cardSortFor({ b: 'priority' }, 'b')).toBe('priority')
    expect(cardGroupingFor({ b: 'type' }, 'b')).toBe('type')
    expect(boardDensityFor({ b: 'compact' }, 'b')).toBe('compact')
  })
})

describe('card order', () => {
  it('orders by priority with unprioritised cards last', () => {
    const items = [
      card({ id: 'none', priority: undefined }),
      card({ id: 'low', priority: 'low' }),
      card({ id: 'urgent', priority: 'urgent' }),
      card({ id: 'medium', priority: 'medium' }),
      card({ id: 'high', priority: 'high' }),
    ]
    const ordered = arrangeCards(items, { sort: 'priority', grouping: 'none' }).map(({ card }) => card.id)
    expect(ordered).toEqual(['urgent', 'high', 'medium', 'low', 'none'])
  })

  it('orders by due date, with cards carrying no due date last', () => {
    const items = [
      card({ id: 'none' }),
      card({ id: 'later', dueDate: '2026-12-20' }),
      card({ id: 'soon', dueDate: '2026-12-01' }),
    ]
    expect(arrangeCards(items, { sort: 'due', grouping: 'none' }).map(({ card }) => card.id)).toEqual([
      'soon',
      'later',
      'none',
    ])
  })

  it('orders by recent change, newest creation and title', () => {
    const updated = [
      card({ id: 'old', updatedAt: 10, createdAt: 0 }),
      card({ id: 'never', createdAt: 0 }),
      card({ id: 'recent', updatedAt: 50, createdAt: 0 }),
    ]
    expect(arrangeCards(updated, { sort: 'updated', grouping: 'none' }).map(({ card }) => card.id)).toEqual([
      'recent',
      'old',
      'never',
    ])
    const created = [card({ id: 'a', createdAt: 1 }), card({ id: 'b', createdAt: 9 }), card({ id: 'c', createdAt: 5 })]
    expect(arrangeCards(created, { sort: 'created', grouping: 'none' }).map(({ card }) => card.id)).toEqual([
      'b',
      'c',
      'a',
    ])
    const titles = [
      card({ id: 'one', title: 'beta' }),
      card({ id: 'two', title: 'Alpha' }),
      card({ id: 'three', title: 'alpha' }),
    ]
    expect(arrangeCards(titles, { sort: 'title', grouping: 'none' }).map(({ card }) => card.id)).toEqual([
      'two',
      'three',
      'one',
    ])
    expect(compareCards(itemsA(), itemsB(), 'manual')).toBe(0)
  })

  it('keeps the lane rank order on ties', () => {
    const items = [card({ id: 'first', priority: 'high' }), card({ id: 'second', priority: 'high' })]
    expect(arrangeCards(items, { sort: 'manual', grouping: 'none' }).map(({ card }) => card.id)).toEqual([
      'first',
      'second',
    ])
    expect(arrangeCards([...items].reverse(), { sort: 'manual', grouping: 'none' }).map(({ card }) => card.id)).toEqual([
      'second',
      'first',
    ])
  })
})

describe('grouping cards inside a lane', () => {
  it('groups by priority in Urgent, High, Medium, Low, No priority order', () => {
    const items = [
      card({ id: 'none' }),
      card({ id: 'low', priority: 'low' }),
      card({ id: 'high', priority: 'high' }),
      card({ id: 'urgent', priority: 'urgent' }),
      card({ id: 'medium', priority: 'medium' }),
    ]
    const arranged = arrangeCards(items, { sort: 'title', grouping: 'priority' })
    expect(arranged.map(({ card, group }) => [card.id, group?.label])).toEqual([
      ['urgent', 'Urgent'],
      ['high', 'High'],
      ['medium', 'Medium'],
      ['low', 'Low'],
      ['none', 'No priority'],
    ])
  })

  it('groups by type in the workspace vocabulary order, sorting inside each section', () => {
    const items = [
      card({ id: 'story-b', typeId: 't-story', title: 'Beta' }),
      card({ id: 'bug-b', typeId: 't-bug', title: 'Beta bug' }),
      card({ id: 'story-a', typeId: 't-story', title: 'Alpha' }),
      card({ id: 'gone', typeId: 't-gone', title: 'Gone' }),
      card({ id: 'card-a', typeId: 't-card', title: 'A card' }),
      card({ id: 'bug-a', typeId: 't-bug', title: 'Alpha bug' }),
    ]
    const arranged = arrangeCards(items, { sort: 'title', grouping: 'type', issueTypes: types })
    expect(arranged.map(({ card, group }) => [card.id, group?.key, group?.label])).toEqual([
      ['card-a', 't-card', 'Card'],
      ['bug-a', 't-bug', 'Bug'],
      ['bug-b', 't-bug', 'Bug'],
      ['story-a', 't-story', 'Story'],
      ['story-b', 't-story', 'Story'],
      ['gone', 't-gone', 'Unknown type'],
    ])
    // With no sort change (manual), a section keeps the rank order it arrived in.
    expect(
      arrangeCards([card({ id: 'second', typeId: 't-bug' }), card({ id: 'first', typeId: 't-bug' })], {
        sort: 'manual',
        grouping: 'type',
        issueTypes: types,
      }).map(({ card }) => card.id),
    ).toEqual(['second', 'first'])
  })

  it('returns every card and no group marker when grouping is off', () => {
    const items = [card({ id: 'b', title: 'B' }), card({ id: 'a', title: 'A' })]
    const arranged = arrangeCards(items, { sort: 'title', grouping: 'none' })
    expect(arranged.map(({ card }) => card.id)).toEqual(['a', 'b'])
    expect(arranged.every((entry) => entry.group === undefined)).toBe(true)
  })
})

function itemsA(): Item {
  return card()
}
function itemsB(): Item {
  return card()
}
