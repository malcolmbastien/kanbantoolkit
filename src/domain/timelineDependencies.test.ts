import { describe, expect, it } from 'vitest'
import { timelineDependencies, timelineDependencyPath } from './timelineDependencies'
import type { TimelineBar } from './timelineLayout'

const bar = (id: string, patch: Partial<TimelineBar> = {}): TimelineBar => ({
  id,
  title: id,
  kind: 'span',
  dateIso: '2026-11-01',
  endIso: '2026-11-10',
  row: 0,
  start: 0,
  end: 10,
  bucket: 'notStarted',
  ...patch,
})

describe('timeline dependencies', () => {
  it('only draws links whose both ends have bars in the layout', () => {
    const edges = timelineDependencies(
      [bar('blocker', { start: 0, end: 5 }), bar('dependent', { start: 5, end: 9 }), bar('other')],
      [
        { id: 'l1', from: 'blocker', to: 'dependent' },
        { id: 'l2', from: 'blocker', to: 'missing' },
        { id: 'l3', from: 'missing', to: 'dependent' },
      ],
    )
    expect(edges).toEqual([{ id: 'l1', fromId: 'blocker', toId: 'dependent', conflict: false }])
  })

  it('flags a dependent starting before its blocker finishes', () => {
    const edges = timelineDependencies(
      [
        bar('blocker', { start: 0, end: 10 }),
        bar('after', { start: 10, end: 14 }),
        bar('overlap', { start: 9, end: 14 }),
        bar('milestone-blocker', { kind: 'milestone', from: 'both', start: 20, end: 20 }),
        bar('after-milestone', { start: 21, end: 23 }),
        bar('same-day', { start: 20, end: 22 }),
      ],
      [
        { id: 'clean', from: 'blocker', to: 'after' },
        { id: 'bad', from: 'blocker', to: 'overlap' },
        { id: 'ms-clean', from: 'milestone-blocker', to: 'after-milestone' },
        { id: 'ms-bad', from: 'milestone-blocker', to: 'same-day' },
      ],
    )
    expect(edges.map((edge) => [edge.id, edge.conflict])).toEqual([
      ['clean', false],
      ['bad', true],
      ['ms-clean', false],
      ['ms-bad', true],
    ])
  })

  it('draws from the blocker finish to the dependent start', () => {
    const blocker = bar('b', { row: 1, start: 10, end: 20 })
    const dependent = bar('d', { row: 3, start: 22, end: 26 })
    const path = timelineDependencyPath(blocker, dependent, 10, 56)
    expect(path.tx).toBeGreaterThan(path.sx)
    expect(path.sy).toBe(1 * 56 + 28)
    expect(path.ty).toBe(3 * 56 + 28)
    expect(path.d).toContain('C')
    // A violated dependency keeps its own curve rather than collapsing to a point.
    const conflict = timelineDependencyPath(blocker, bar('x', { row: 0, start: 2, end: 4 }), 10, 56)
    expect(conflict.tx).toBeLessThan(conflict.sx)
    expect(conflict.d).toContain('C')
  })
})
