import { describe, expect, it } from 'vitest'
import { todayReading } from './today'
import type { IssueType, Item } from './types'

const issueTypes: IssueType[] = [
  { id: 't-story', name: 'Story', color: '#64748b' },
  { id: 't-initiative', name: 'Initiative', color: '#6366f1' },
]
const item = (id: string, over: Partial<Item> = {}): Item => ({
  id,
  title: id,
  typeId: 't-story',
  createdAt: 0,
  ...over,
})

const entry = (it: Item, flags: Partial<{ isOverdue: boolean; isDueSoon: boolean; isResolved: boolean }> = {}) => ({
  item: it,
  isOverdue: false,
  isDueSoon: false,
  isResolved: false,
  ...flags,
})

describe('today reading', () => {
  it('pulses the assigned My work list, excluding done work from the counts', () => {
    const reading = todayReading(
      [
        entry(item('blocked', { blocked: true }), { isDueSoon: true }),
        entry(item('late'), { isOverdue: true }),
        entry(item('later'), { isDueSoon: true }),
        entry(item('initiative', { typeId: 't-initiative' }), { isDueSoon: true }),
        entry(item('done', { blocked: true }), { isResolved: true, isOverdue: true, isDueSoon: true }),
      ],
      issueTypes,
    )
    // Open cards: blocked, late, later (the initiative is not a card; done is excluded)
    expect(reading.stats).toEqual({ openCards: 3, dueThisWeek: 3, overdue: 1, blocked: 1 })
  })

  it('is zero when there is no assigned My work', () => {
    expect(todayReading([], issueTypes).stats).toEqual({ openCards: 0, dueThisWeek: 0, overdue: 0, blocked: 0 })
  })
})
