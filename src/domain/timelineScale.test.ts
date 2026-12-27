import { describe, expect, it } from 'vitest'
import { layoutTimeline } from './timelineLayout'
import {
  DEFAULT_TIMELINE_SCALE,
  fitDayPx,
  fitScaleFor,
  isTimelineScale,
  TIMELINE_SCALES,
  TIMELINE_SCALE_DAY_PX,
  TIMELINE_SCALE_LABELS,
  timelineAxisBands,
  timelineGridLine,
  timelineScaleParam,
  zoomInScale,
  zoomOutScale,
} from './timelineScale'

describe('timeline scales', () => {
  it('offers semantic scales in order with a label each', () => {
    expect(TIMELINE_SCALES).toEqual(['day', 'week', 'month', 'quarter', 'year'])
    expect(TIMELINE_SCALES.map((scale) => TIMELINE_SCALE_LABELS[scale])).toEqual([
      'Day',
      'Week',
      'Month',
      'Quarter',
      'Year',
    ])
    expect(DEFAULT_TIMELINE_SCALE).toBe('day')
  })

  it('gives each finer scale fewer pixels per day', () => {
    const widths = TIMELINE_SCALES.map((scale) => TIMELINE_SCALE_DAY_PX[scale])
    expect(widths).toEqual([...widths].sort((a, b) => b - a))
    expect(new Set(widths).size).toBe(widths.length)
  })

  it('steps in and out without leaving the range', () => {
    expect(zoomInScale('day')).toBe('week')
    expect(zoomInScale('week')).toBe('month')
    expect(zoomInScale('year')).toBe('year')
    expect(zoomOutScale('day')).toBe('day')
    expect(zoomOutScale('quarter')).toBe('month')
  })

  it('recognises only its own values', () => {
    for (const scale of TIMELINE_SCALES) {
      expect(isTimelineScale(scale)).toBe(true)
      expect(timelineScaleParam(scale)).toBe(scale)
    }
    expect(isTimelineScale('normal')).toBe(false)
    expect(isTimelineScale('')).toBe(false)
  })

  it('fits an axis into a viewport within sane bounds', () => {
    expect(fitScaleFor(10)).toBe('day')
    expect(fitScaleFor(90)).toBe('week')
    expect(fitScaleFor(300)).toBe('month')
    expect(fitScaleFor(800)).toBe('quarter')
    expect(fitScaleFor(2000)).toBe('year')
    expect(fitDayPx(365, 3650)).toBe(10)
    expect(fitDayPx(365, 1)).toBe(0.5)
    expect(fitDayPx(1, 1000)).toBe(56)
    expect(fitDayPx(0, 1000)).toBe(28)
  })

  it('adapts header and tick bands to the scale while clipping to the work span', () => {
    const l = layoutTimeline(
      [
        { id: 'a', title: 'a', bucket: 'notStarted', targetStartDate: '2026-11-28', targetEndDate: '2027-01-05' },
      ],
      { today: new Date('2026-12-15T00:00:00') },
    )
    expect(timelineAxisBands(l, 'day').primary.map((band) => band.label)).toEqual(['November 2026', 'December 2026', 'January 2027'])
    expect(timelineAxisBands(l, 'day').ticks[0]).toMatchObject({ label: '28', dateIso: '2026-11-28' })
    expect(timelineAxisBands(l, 'week').primary.map((band) => band.label)).toEqual(['November 2026', 'December 2026', 'January 2027'])
    expect(timelineAxisBands(l, 'week').ticks.some((band) => band.label.startsWith('W'))).toBe(true)
    expect(timelineAxisBands(l, 'month').primary.map((band) => band.label)).toEqual(['2026', '2027'])
    expect(timelineAxisBands(l, 'month').ticks.map((band) => band.label)).toEqual(['Nov', 'Dec', 'Jan'])
    expect(timelineAxisBands(l, 'quarter').ticks.map((band) => band.label)).toEqual(['Q4', 'Q1'])
    expect(timelineAxisBands(l, 'year').primary.map((band) => band.label)).toEqual(['2026', '2027'])
    expect(timelineAxisBands(l, 'year').ticks.map((band) => band.label)).toEqual(['Q4', 'Q1'])
  })

  it('draws stronger grid lines only where the scale names a boundary', () => {
    const l = layoutTimeline(
      [{ id: 'a', title: 'a', bucket: 'notStarted', targetStartDate: '2026-11-28', targetEndDate: '2026-12-05' }],
      { today: new Date('2026-12-01T00:00:00') },
    )
    const days = l.days
    expect(days.filter((day) => timelineGridLine(day, 'day') !== null).length).toBe(days.length)
    expect(days.filter((day) => timelineGridLine(day, 'week') !== null).every((day) => day.weekStart || day.monthStart)).toBe(true)
    expect(days.filter((day) => timelineGridLine(day, 'month') !== null).map((day) => day.dateIso)).toEqual(['2026-12-01'])
    expect(days.filter((day) => timelineGridLine(day, 'quarter') !== null)).toEqual([])
  })
})
