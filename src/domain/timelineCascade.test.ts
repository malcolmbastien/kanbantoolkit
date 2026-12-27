import { describe, expect, it } from 'vitest'
import { cascadeTimelineSchedule, type CascadeTask } from './timelineCascade'

const task = (id: string, bucket: CascadeTask['bucket'], start?: string, end?: string): CascadeTask => ({
  id,
  bucket,
  targetStartDate: start,
  targetEndDate: end,
})

describe('timeline dependency cascade', () => {
  it('shifts unstarted dependents forward by the blocker slip, preserving their duration', () => {
    const result = cascadeTimelineSchedule(
      [
        task('a', 'inProgress', '2026-11-02', '2026-11-04'),
        task('b', 'notStarted', '2026-11-05', '2026-11-07'),
        task('c', 'backlog', '2026-11-09', '2026-11-10'),
      ],
      [
        { id: 'ab', from: 'a', to: 'b' },
        { id: 'bc', from: 'b', to: 'c' },
      ],
      [{ id: 'a', patch: { targetStartDate: '2026-11-04', targetEndDate: '2026-11-06' } }],
    )
    expect(result.cycle).toBe(false)
    expect(result.conflicts).toEqual([])
    expect(result.changes).toEqual([
      { id: 'a', patch: { targetStartDate: '2026-11-04', targetEndDate: '2026-11-06' }, reason: 'moved' },
      { id: 'b', patch: { targetStartDate: '2026-11-07', targetEndDate: '2026-11-09' }, reason: 'dependent' },
      { id: 'c', patch: { targetStartDate: '2026-11-10', targetEndDate: '2026-11-11' }, reason: 'dependent' },
    ])
  })

  it('leaves started and done dependents fixed and reports the conflict', () => {
    const result = cascadeTimelineSchedule(
      [
        task('a', 'inProgress', '2026-11-02', '2026-11-04'),
        task('b', 'inProgress', '2026-11-05', '2026-11-07'),
        task('c', 'notStarted', '2026-11-08', '2026-11-09'),
      ],
      [
        { id: 'ab', from: 'a', to: 'b' },
        { id: 'bc', from: 'b', to: 'c' },
      ],
      [{ id: 'a', patch: { targetStartDate: '2026-11-05', targetEndDate: '2026-11-07' } }],
    )
    expect(result.fixedIds).toEqual(['b'])
    expect(result.conflicts).toEqual([
      {
        linkId: 'ab',
        blockerId: 'a',
        dependentId: 'b',
        blockerEnd: '2026-11-07',
        dependentStart: '2026-11-05',
      },
    ])
    expect(result.changes).toEqual([
      { id: 'a', patch: { targetStartDate: '2026-11-05', targetEndDate: '2026-11-07' }, reason: 'moved' },
    ])
  })

  it('uses the furthest blocker when several push the same dependent', () => {
    const result = cascadeTimelineSchedule(
      [
        task('left', 'inProgress', '2026-11-02', '2026-11-05'),
        task('right', 'inProgress', '2026-11-02', '2026-11-08'),
        task('join', 'backlog', '2026-11-03', '2026-11-04'),
      ],
      [
        { id: 'left-join', from: 'left', to: 'join' },
        { id: 'right-join', from: 'right', to: 'join' },
      ],
      [
        { id: 'left', patch: { targetEndDate: '2026-11-06' } },
        { id: 'right', patch: { targetEndDate: '2026-11-09' } },
      ],
    )
    expect(result.changes.find((change) => change.id === 'join')).toEqual({
      id: 'join',
      patch: { targetStartDate: '2026-11-10', targetEndDate: '2026-11-11' },
      reason: 'dependent',
    })
  })

  it('shifts a single-date dependent without inventing an end date, and ignores missing dates', () => {
    const result = cascadeTimelineSchedule(
      [
        task('a', 'inProgress', '2026-11-02', '2026-11-04'),
        task('single', 'notStarted', '2026-11-05'),
        task('undated', 'notStarted'),
      ],
      [
        { id: 'as', from: 'a', to: 'single' },
        { id: 'au', from: 'a', to: 'undated' },
      ],
      [{ id: 'a', patch: { targetStartDate: '2026-11-04', targetEndDate: '2026-11-06' } }],
    )
    expect(result.missingIds).toEqual(['undated'])
    expect(result.changes.find((change) => change.id === 'single')).toEqual({
      id: 'single',
      patch: { targetStartDate: '2026-11-07' },
      reason: 'dependent',
    })
    expect(result.changes.some((change) => change.id === 'undated')).toBe(false)
  })

  it('refuses to propagate around a cycle', () => {
    const result = cascadeTimelineSchedule(
      [
        task('a', 'notStarted', '2026-11-02', '2026-11-03'),
        task('b', 'notStarted', '2026-11-04', '2026-11-05'),
      ],
      [
        { id: 'ab', from: 'a', to: 'b' },
        { id: 'ba', from: 'b', to: 'a' },
      ],
      [{ id: 'a', patch: { targetStartDate: '2026-11-03', targetEndDate: '2026-11-04' } }],
    )
    expect(result.cycle).toBe(true)
    expect(result.changes).toEqual([
      { id: 'a', patch: { targetStartDate: '2026-11-03', targetEndDate: '2026-11-04' }, reason: 'moved' },
    ])
  })
})

describe('timeline cascade working days', () => {
  it('shifts an unstarted dependent past the weekend to the next working day', () => {
    const result = cascadeTimelineSchedule(
      [
        task('a', 'inProgress', '2026-11-02', '2026-11-06'),
        task('b', 'notStarted', '2026-11-06', '2026-11-06'),
      ],
      [{ id: 'ab', from: 'a', to: 'b' }],
      [{ id: 'a', patch: { targetEndDate: '2026-11-06' } }],
      'weekdays',
    )
    expect(result.changes).toEqual([
      { id: 'b', patch: { targetStartDate: '2026-11-09', targetEndDate: '2026-11-09' }, reason: 'dependent' },
    ])
  })
})
