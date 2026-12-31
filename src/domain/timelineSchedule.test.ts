import { describe, expect, it } from 'vitest'
import {
  addScheduleDays,
  applySchedulePatch,
  clearSchedulePatch,
  dropSchedulePatch,
  isoDayAt,
  milestoneSchedulePatch,
  scheduleDragPatch,
  schedulePatchChanged,
  scheduleRefusalMessage,
  scheduleValidationError,
} from './timelineSchedule'

const dates = { targetStartDate: '2026-11-10', targetEndDate: '2026-11-14', dueDate: '2026-11-20' }

describe('timeline scheduling arithmetic', () => {
  it('adds whole calendar days across months and DST boundaries', () => {
    expect(addScheduleDays('2026-11-28', 4)).toBe('2026-12-02')
    expect(addScheduleDays('2026-03-28', 2)).toBe('2026-03-30')
    expect(addScheduleDays('2026-02-28', 1)).toBe('2026-03-01')
    expect(addScheduleDays('2026-02-30', 1)).toBeUndefined()
    expect(isoDayAt(new Date(2026, 9, 30), 3)).toBe('2026-11-02')
  })

  it('moves a span body while leaving its due promise alone', () => {
    expect(scheduleDragPatch(dates, { mode: 'move', kind: 'span', days: 3 })).toEqual({
      targetStartDate: '2026-11-13',
      targetEndDate: '2026-11-17',
    })
    expect(scheduleDragPatch(dates, { mode: 'move', kind: 'span', days: -2 })).toEqual({
      targetStartDate: '2026-11-08',
      targetEndDate: '2026-11-12',
    })
    expect(scheduleDragPatch(dates, { mode: 'move', kind: 'span', days: 0 })).toEqual({})
  })

  it('moves only the date a milestone marks', () => {
    const dueOnly = { dueDate: '2026-11-20' }
    expect(scheduleDragPatch(dueOnly, { mode: 'move', kind: 'milestone', from: 'due', days: 2 })).toEqual({
      dueDate: '2026-11-22',
    })
    expect(scheduleDragPatch({ targetStartDate: '2026-11-10' }, { mode: 'move', kind: 'milestone', from: 'start', days: 1 })).toEqual({
      targetStartDate: '2026-11-11',
    })
    expect(scheduleDragPatch({ targetEndDate: '2026-11-10' }, { mode: 'move', kind: 'milestone', from: 'end', days: -1 })).toEqual({
      targetEndDate: '2026-11-09',
    })
    expect(
      scheduleDragPatch(
        { targetStartDate: '2026-11-10', targetEndDate: '2026-11-10' },
        { mode: 'move', kind: 'milestone', from: 'both', days: 2 },
      ),
    ).toEqual({ targetStartDate: '2026-11-12', targetEndDate: '2026-11-12' })
  })

  it('resizes an edge and clamps through the opposite edge instead of reversing', () => {
    expect(scheduleDragPatch(dates, { mode: 'resize-start', kind: 'span', days: 2 })).toEqual({
      targetStartDate: '2026-11-12',
    })
    expect(scheduleDragPatch(dates, { mode: 'resize-start', kind: 'span', days: 10 })).toEqual({
      targetStartDate: '2026-11-14',
    })
    expect(scheduleDragPatch(dates, { mode: 'resize-end', kind: 'span', days: -10 })).toEqual({
      targetEndDate: '2026-11-10',
    })
    // Dragging an edge back to where it was is no change at all.
    expect(scheduleDragPatch(dates, { mode: 'resize-end', kind: 'span', days: 0 })).toEqual({})
  })

  it('collapses a window to a milestone day and clears only on an explicit action', () => {
    expect(milestoneSchedulePatch(dates, '2026-12-01')).toEqual({ targetEndDate: '2026-11-10' })
    expect(milestoneSchedulePatch({ dueDate: '2026-11-20' }, '2026-12-01')).toEqual({
      targetStartDate: '2026-12-01',
      targetEndDate: '2026-12-01',
    })
    expect(dropSchedulePatch('2026-12-09')).toEqual({ targetStartDate: '2026-12-09', targetEndDate: '2026-12-09' })
    expect(clearSchedulePatch(dates)).toEqual({
      targetStartDate: undefined,
      targetEndDate: undefined,
      dueDate: undefined,
    })
    const cleared = applySchedulePatch(dates, clearSchedulePatch(dates))
    expect(cleared).toEqual({ targetStartDate: undefined, targetEndDate: undefined, dueDate: undefined })
    expect(schedulePatchChanged(dates, {})).toBe(false)
    expect(schedulePatchChanged(dates, { dueDate: '2026-11-20' })).toBe(false)
  })

  it('validates real days and one ordered target window', () => {
    expect(scheduleValidationError(dates)).toBeNull()
    expect(scheduleValidationError({ targetStartDate: '2026-02-30' })).toBe('invalid-date')
    expect(scheduleValidationError({ targetStartDate: '9999-12-31' })).toBe('invalid-date')
    expect(scheduleValidationError({ dueDate: '1899-12-31' })).toBe('invalid-date')
    expect(scheduleValidationError({ targetStartDate: '2026-11-20', targetEndDate: '2026-11-10' })).toBe('reversed')
    expect(scheduleRefusalMessage('reversed')).toMatch(/Target start/)
  })
})
