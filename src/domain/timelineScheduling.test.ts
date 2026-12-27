import { describe, expect, it } from 'vitest'
import { dayNumber, timelineScheduling } from './timelineScheduling'

const task = (id: string, targetStartDate?: string, targetEndDate?: string) => ({ id, targetStartDate, targetEndDate })

describe('timeline scheduling', () => {
  it('computes earliest/latest dates, float and the critical chain for a linear chain', () => {
    const result = timelineScheduling(
      [
        task('a', '2026-11-02', '2026-11-04'),
        task('b', '2026-11-05', '2026-11-07'),
        task('c', '2026-11-08', '2026-11-09'),
      ],
      [
        { id: 'l1', from: 'a', to: 'b' },
        { id: 'l2', from: 'b', to: 'c' },
      ],
    )
    expect(result.status).toBe('ok')
    expect(result.criticalIds).toEqual(['a', 'b', 'c'])
    expect(result.criticalLinks).toEqual(['l1', 'l2'])
    const byId = Object.fromEntries(result.tasks.map((entry) => [entry.id, entry]))
    expect(byId.a.earliestStart).toBe('2026-11-02')
    expect(byId.a.earliestEnd).toBe('2026-11-04')
    expect(byId.a.totalFloat).toBe(0)
    expect(byId.c.earliestStart).toBe('2026-11-08')
    expect(byId.c.latestStart).toBe('2026-11-08')
  })

  it('gives parallel work float and marks only the longest chain critical', () => {
    const result = timelineScheduling(
      [
        task('start', '2026-11-02', '2026-11-02'),
        task('long', '2026-11-03', '2026-11-10'),
        task('short', '2026-11-03', '2026-11-05'),
        task('end', '2026-11-11', '2026-11-11'),
      ],
      [
        { id: 's-long', from: 'start', to: 'long' },
        { id: 's-short', from: 'start', to: 'short' },
        { id: 'long-end', from: 'long', to: 'end' },
        { id: 'short-end', from: 'short', to: 'end' },
      ],
    )
    const byId = Object.fromEntries(result.tasks.map((entry) => [entry.id, entry]))
    expect(byId.long.critical).toBe(true)
    expect(byId.short.critical).toBe(false)
    expect(byId.short.totalFloat).toBeGreaterThan(0)
    expect(byId.short.freeFloat).toBeGreaterThan(0)
    expect(result.criticalIds).toEqual(['start', 'long', 'end'])
    expect(result.criticalLinks).toEqual(['s-long', 'long-end'])
  })

  it('treats a single-day target as a one-day point and uses the next-day boundary', () => {
    const result = timelineScheduling(
      [task('milestone', '2026-11-10', '2026-11-10'), task('after', '2026-11-12', '2026-11-12')],
      [{ id: 'l', from: 'milestone', to: 'after' }],
    )
    const byId = Object.fromEntries(result.tasks.map((entry) => [entry.id, entry]))
    expect(byId.milestone.durationDays).toBe(1)
    expect(byId.milestone.earliestEnd).toBe('2026-11-10')
    expect(byId.after.earliestStart).toBe('2026-11-12')
    // One day earlier than the next-day boundary would push 'after' forward.
    const pushed = timelineScheduling(
      [task('milestone', '2026-11-10', '2026-11-10'), task('same', '2026-11-10', '2026-11-10')],
      [{ id: 'l', from: 'milestone', to: 'same' }],
    )
    expect(pushed.tasks.find((entry) => entry.id === 'same')?.earliestStart).toBe('2026-11-11')
  })

  it('reports missing dates and incomplete links without inventing them', () => {
    const result = timelineScheduling(
      [task('dated', '2026-11-02', '2026-11-03'), task('undated')],
      [
        { id: 'half', from: 'dated', to: 'undated' },
        { id: 'other', from: 'dated', to: 'ghost' },
      ],
    )
    expect(result.missingIds).toEqual(['undated'])
    expect(result.incompleteLinks.map((link) => link.id)).toEqual(['half', 'other'])
    expect(result.tasks.map((entry) => entry.id)).toEqual(['dated'])
  })

  it('refuses a cycle instead of looping', () => {
    const result = timelineScheduling(
      [task('a', '2026-11-02', '2026-11-03'), task('b', '2026-11-04', '2026-11-05')],
      [
        { id: 'ab', from: 'a', to: 'b' },
        { id: 'ba', from: 'b', to: 'a' },
      ],
    )
    expect(result.status).toBe('cycle')
    expect(result.tasks).toEqual([])
  })

  it('normalises a backwards stored window the way the timeline lays it out', () => {
    const window = dayNumber('2026-11-05')
    expect(window).toBe(dayNumber('2026-11-05'))
    const result = timelineScheduling([task('reversed', '2026-11-05', '2026-11-02')], [])
    expect(result.tasks[0].plannedStart).toBe('2026-11-02')
    expect(result.tasks[0].plannedEnd).toBe('2026-11-05')
    expect(result.tasks[0].durationDays).toBe(4)
  })
})

describe('timeline working-day scheduling', () => {
  it('skips weekends in forward/backward dates and counts working-day float', () => {
    const result = timelineScheduling(
      [
        task('a', '2026-11-06', '2026-11-06'), // Friday
        task('b', '2026-11-09', '2026-11-10'), // Monday–Tuesday
        task('parallel', '2026-11-06', '2026-11-06'),
      ],
      [{ id: 'ab', from: 'a', to: 'b' }],
      'weekdays',
    )
    const byId = Object.fromEntries(result.tasks.map((entry) => [entry.id, entry]))
    expect(byId.a.earliestEnd).toBe('2026-11-06')
    expect(byId.b.earliestStart).toBe('2026-11-09')
    expect(byId.b.earliestEnd).toBe('2026-11-10')
    expect(byId.parallel.durationDays).toBe(1)
    expect(byId.a.critical).toBe(true)
    expect(byId.b.critical).toBe(true)
  })

  it('normalises a weekend start to the next working day', () => {
    const result = timelineScheduling([task('weekend', '2026-11-07', '2026-11-08')], [], 'weekdays')
    expect(result.tasks[0].plannedStart).toBe('2026-11-07')
    expect(result.tasks[0].earliestStart).toBe('2026-11-09')
    expect(result.tasks[0].earliestEnd).toBe('2026-11-09')
    expect(result.tasks[0].durationDays).toBe(1)
  })
})
