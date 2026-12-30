import { describe, expect, it } from 'vitest'
import { todayReading } from './today'
import type { Item } from './types'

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
    const reading = todayReading([
      entry(item('blocked', { blocked: true, priority: 'high' }), { isDueSoon: true }),
      entry(item('late', { priority: 'urgent' }), { isOverdue: true }),
      entry(item('later'), { isDueSoon: true }),
      entry(item('initiative', { typeId: 't-initiative', priority: 'high' }), { isDueSoon: true }),
      entry(item('medium', { priority: 'medium' })),
      entry(item('done', { blocked: true, priority: 'urgent' }), { isResolved: true, isOverdue: true, isDueSoon: true }),
    ])
    // High Priority counts urgent and high open work (both cards and initiatives), excluding done work.
    expect(reading.stats).toEqual({ highPriority: 3, dueThisWeek: 3, overdue: 1, blocked: 1 })
  })

  it('is zero when there is no assigned My work', () => {
    expect(todayReading([]).stats).toEqual({ highPriority: 0, dueThisWeek: 0, overdue: 0, blocked: 0 })
  })
})
