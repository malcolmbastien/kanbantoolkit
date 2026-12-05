import { describe, expect, it } from 'vitest'
import { layoutProgramTimeline, layoutTimeline, type TimelineEntry, type TimelineGroupInput } from './timelineLayout'

const entry = (id: string, patch: Partial<TimelineEntry> = {}): TimelineEntry => ({
  id,
  title: id,
  bucket: 'notStarted',
  ...patch,
})

const child = (id: string, depth: number, patch: Partial<TimelineEntry> = {}): TimelineEntry =>
  entry(id, { depth, itemKind: 'card', ...patch })

const group = (
  id: string,
  root: Partial<TimelineEntry> = {},
  children: TimelineEntry[] = [],
): TimelineGroupInput => ({
  root: entry(id, { depth: 0, itemKind: 'initiative', ...root }),
  children,
})

const TODAY = new Date('2026-12-15T00:00:00')

describe('timeline layout', () => {
  it('maps dates to day offsets from the first of the earliest month', () => {
    const l = layoutTimeline(
      [
        entry('a', { targetStartDate: '2026-11-01', targetEndDate: '2026-11-10' }),
        entry('b', { targetStartDate: '2027-01-05', targetEndDate: '2027-01-06' }),
      ],
      { today: TODAY },
    )
    expect(l.start.getFullYear()).toBe(2026)
    expect(l.start.getMonth()).toBe(10)
    expect(l.start.getDate()).toBe(1)
    const a = l.bars.find((b) => b.id === 'a')!
    expect(a.kind).toBe('span')
    expect(a.start).toBe(0)
    expect(a.end).toBe(10) // inclusive of the end date
    expect(a.dateIso).toBe('2026-11-01')
    expect(a.endIso).toBe('2026-11-10')
    const b = l.bars.find((x) => x.id === 'b')!
    expect(b.start).toBe(65) // 30 (Nov) + 31 (Dec) + 4
    expect(b.end).toBe(67)
    expect(b.dateIso).toBe('2027-01-05')
    expect(l.totalDays).toBe(92)
  })

  it('crosses a year boundary in its month headers', () => {
    const l = layoutTimeline(
      [
        entry('a', { targetStartDate: '2026-11-01', targetEndDate: '2026-11-10' }),
        entry('b', { targetStartDate: '2027-01-05', targetEndDate: '2027-01-06' }),
      ],
      { today: TODAY },
    )
    expect(l.months).toEqual([
      { year: 2026, month: 10, start: 0, days: 30 },
      { year: 2026, month: 11, start: 30, days: 31 },
      { year: 2027, month: 0, start: 61, days: 31 },
    ])
  })

  it('gives every scheduled initiative its own row, in chronological order', () => {
    const l = layoutTimeline(
      [
        entry('b', { targetStartDate: '2026-11-06', targetEndDate: '2026-11-15' }),
        entry('c', { targetStartDate: '2026-11-16', targetEndDate: '2026-11-20' }),
        entry('a', { targetStartDate: '2026-11-01', targetEndDate: '2026-11-10' }),
      ],
      { today: TODAY },
    )
    // Chronological, whatever order the caller listed them in: the earliest work tops the chart.
    expect(l.bars.map((b) => b.id)).toEqual(['a', 'b', 'c'])
    expect(l.bars.map((b) => b.row)).toEqual([0, 1, 2])
    expect(l.rowCount).toBe(3)
  })

  it('puts an initiative with neither date in the unscheduled tray, never at an invented day', () => {
    const l = layoutTimeline(
      [entry('x'), entry('a', { targetStartDate: '2026-11-01', targetEndDate: '2026-11-10' })],
      { today: TODAY },
    )
    expect(l.unscheduled.map((u) => u.id)).toEqual(['x'])
    expect(l.bars.every((b) => b.id !== 'x')).toBe(true)
    // The tray does not stretch the domain: it is still November's 30 days.
    expect(l.totalDays).toBe(30)
  })

  it('lays out a tray of only unscheduled work on the current month with no bars', () => {
    const l = layoutTimeline([entry('x'), entry('y')], { today: TODAY })
    expect(l.bars).toEqual([])
    expect(l.rowCount).toBe(0)
    expect(l.unscheduled).toHaveLength(2)
    expect(l.months).toEqual([{ year: 2026, month: 11, start: 0, days: 31 }])
    expect(l.totalDays).toBe(31)
  })

  it('lays out an empty board the same way', () => {
    const l = layoutTimeline([], { today: TODAY })
    expect(l.bars).toEqual([])
    expect(l.unscheduled).toEqual([])
    expect(l.rowCount).toBe(0)
    expect(l.totalDays).toBe(31)
    expect(l.today).toBe(14)
  })

  it('marks a single-date initiative as a milestone, whichever date it has', () => {
    const l = layoutTimeline(
      [entry('end-only', { targetEndDate: '2026-11-15' }), entry('start-only', { targetStartDate: '2026-11-03' })],
      { today: TODAY },
    )
    const e = l.bars.find((b) => b.id === 'end-only')!
    expect(e.kind).toBe('milestone')
    expect(e.from).toBe('end')
    expect(e.dateIso).toBe('2026-11-15')
    expect(e.endIso).toBeUndefined()
    expect(e.start).toBe(14)
    expect(e.end).toBe(14) // zero width
    const s = l.bars.find((b) => b.id === 'start-only')!
    expect(s.kind).toBe('milestone')
    expect(s.from).toBe('start')
    expect(s.dateIso).toBe('2026-11-03')
    expect(s.start).toBe(2)
  })

  it('renders a zero-width span as a milestone rather than a one-day bar', () => {
    const l = layoutTimeline([entry('a', { targetStartDate: '2026-11-05', targetEndDate: '2026-11-05' })], {
      today: TODAY,
    })
    expect(l.bars).toHaveLength(1)
    expect(l.bars[0].kind).toBe('milestone')
    expect(l.bars[0].from).toBe('both') // a start and an end on the same day
    expect(l.bars[0].dateIso).toBe('2026-11-05')
    expect(l.bars[0].start).toBe(4)
    expect(l.bars[0].end).toBe(4)
  })

  it('shows backwards dates as the span they evidently meant', () => {
    const l = layoutTimeline([entry('a', { targetStartDate: '2026-11-10', targetEndDate: '2026-11-02' })], {
      today: TODAY,
    })
    expect(l.bars[0].kind).toBe('span')
    expect(l.bars[0].start).toBe(1)
    expect(l.bars[0].end).toBe(10)
    // Labelled as rendered: the meant order, not the typed one.
    expect(l.bars[0].dateIso).toBe('2026-11-02')
    expect(l.bars[0].endIso).toBe('2026-11-10')
  })

  it('draws the today marker only when today lies inside the domain', () => {
    const nov = [entry('a', { targetStartDate: '2026-11-01', targetEndDate: '2026-11-10' })]
    expect(layoutTimeline(nov, { today: new Date('2026-11-15T00:00:00') }).today).toBe(14)
    expect(layoutTimeline(nov, { today: TODAY }).today).toBeNull() // after the domain
    expect(layoutTimeline(nov, { today: new Date('2026-09-01T00:00:00') }).today).toBeNull() // before it
  })

  it('does not mutate its input and orders bars by row then start', () => {
    const input = [
      entry('c', { targetStartDate: '2026-11-16', targetEndDate: '2026-11-20' }),
      entry('b', { targetStartDate: '2026-11-06', targetEndDate: '2026-11-15' }),
      entry('a', { targetStartDate: '2026-11-01', targetEndDate: '2026-11-10' }),
    ]
    const l = layoutTimeline(input, { today: TODAY })
    expect(input.map((e) => e.id)).toEqual(['c', 'b', 'a'])
    expect(l.bars.map((b) => b.id)).toEqual(['a', 'b', 'c'])
  })

  it('carries the axis day by day — every tick a day the domain actually holds', () => {
    const l = layoutTimeline([entry('a', { targetStartDate: '2026-11-28', targetEndDate: '2026-12-02' })], {
      today: TODAY,
    })
    expect(l.days).toHaveLength(l.totalDays) // November and December, whole months
    // 1 Nov 2026 is a Sunday, and it is where the axis restates the month.
    expect(l.days[0]).toEqual({ offset: 0, dateIso: '2026-11-01', day: 1, monthStart: true, weekend: true, weekStart: false })
    expect(l.days[31]).toEqual({ offset: 31, dateIso: '2026-12-02', day: 2, monthStart: false, weekend: false, weekStart: false })
    expect(l.days.filter((d) => d.monthStart).map((d) => d.dateIso)).toEqual(['2026-11-01', '2026-12-01'])
    // The weekends are the calendar's own: Sat 5 Dec is one, Fri 4 Dec is not.
    expect(l.days.filter((d) => d.weekend).map((d) => d.dateIso)).toContain('2026-12-05')
    expect(l.days.find((d) => d.dateIso === '2026-12-04')!.weekend).toBe(false)
    // A week starts on Monday: 30 Nov 2026 is one, and the Sunday before it is not.
    expect(l.days.filter((d) => d.weekStart).map((d) => d.dateIso)).toEqual([
      '2026-11-02',
      '2026-11-09',
      '2026-11-16',
      '2026-11-23',
      '2026-11-30',
      '2026-12-07',
      '2026-12-14',
      '2026-12-21',
      '2026-12-28',
    ])
    expect(l.days.find((d) => d.dateIso === '2026-11-29')!.weekStart).toBe(false)
    // A month's first day can be a week start as well; the grid draws the stronger line.
    expect(l.days.find((d) => d.dateIso === '2026-11-30')!.monthStart).toBe(false)
    // The offsets are the ones the bars are placed with, so a tick cannot drift off its column.
    expect(l.days.map((d) => d.offset)).toEqual(l.days.map((_, i) => i))
  })

  it('numbers an empty board’s axis too, so the tick row is never blank', () => {
    const l = layoutTimeline([], { today: TODAY })
    expect(l.days).toHaveLength(31) // December 2026
    expect(l.days[0]).toEqual({ offset: 0, dateIso: '2026-12-01', day: 1, monthStart: true, weekend: false, weekStart: false })
    expect(l.days[30].day).toBe(31)
  })

  it('carries the derived bucket through — colour is a fact, not a setting', () => {
    const l = layoutTimeline(
      [
        entry('a', { targetStartDate: '2026-11-01', targetEndDate: '2026-11-10', bucket: 'inProgress' }),
        entry('b', { targetEndDate: '2026-11-12', bucket: 'done' }),
        entry('x', { bucket: 'backlog' }),
      ],
      { today: TODAY },
    )
    expect(l.bars.find((b) => b.id === 'a')!.bucket).toBe('inProgress')
    expect(l.bars.find((b) => b.id === 'b')!.bucket).toBe('done')
    expect(l.unscheduled[0].bucket).toBe('backlog')
  })
})

describe('program timeline layout', () => {
  it('heads a swimlane with a header row and indents its dated descendants', () => {
    const l = layoutProgramTimeline(
      [
        group(
          'a',
          { targetStartDate: '2026-11-01', targetEndDate: '2026-11-10' },
          [
            child('a1', 1, { targetStartDate: '2026-11-02', targetEndDate: '2026-11-03' }),
            child('a2', 2, { targetStartDate: '2026-11-04', targetEndDate: '2026-11-05' }),
          ],
        ),
        group('b', { targetStartDate: '2026-11-20', targetEndDate: '2026-11-21' }),
      ],
      { today: TODAY },
    )

    expect(l.rows!.map((row) => [row.entry.id, row.row, row.header, row.depth])).toEqual([
      ['a', 0, true, 0],
      ['a1', 1, false, 1],
      ['a2', 2, false, 2],
      ['b', 3, true, 0],
    ])
    expect(l.groups).toEqual([
      { id: 'a', title: 'a', bucket: 'notStarted', row: 0, collapsed: false, shown: 2, undated: 0, hidden: 0 },
      { id: 'b', title: 'b', bucket: 'notStarted', row: 3, collapsed: false, shown: 0, undated: 0, hidden: 0 },
    ])
    expect(l.bars.map((bar) => [bar.id, bar.row, bar.groupId, bar.depth, bar.itemKind])).toEqual([
      ['a', 0, 'a', 0, 'initiative'],
      ['a1', 1, 'a', 1, 'card'],
      ['a2', 2, 'a', 2, 'card'],
      ['b', 3, 'b', 0, 'initiative'],
    ])
    expect(l.rowCount).toBe(4)
  })

  it('collapses a swimlane without moving the rows beneath it', () => {
    const l = layoutProgramTimeline(
      [
        group(
          'a',
          { targetStartDate: '2026-11-01', targetEndDate: '2026-11-10' },
          [
            child('a1', 1, { targetStartDate: '2026-11-02' }),
            child('a2', 2, { targetStartDate: '2026-11-03' }),
          ],
        ),
        group('b', { targetStartDate: '2026-11-20', targetEndDate: '2026-11-21' }),
      ],
      { today: TODAY, collapsed: new Set(['a']) },
    )
    expect(l.rows!.map((row) => row.entry.id)).toEqual(['a', 'b'])
    expect(l.rows![0].hidden).toBe(2)
    expect(l.groups![0]).toMatchObject({ collapsed: true, shown: 0, hidden: 2 })
    expect(l.groups![1].row).toBe(1)
    expect(l.bars.map((bar) => bar.id)).toEqual(['a', 'b'])
  })

  it('keeps the header row when the top-level initiative has no dates, and places its dated child', () => {
    const l = layoutProgramTimeline(
      [group('a', {}, [child('a1', 1, { targetStartDate: '2026-11-02', targetEndDate: '2026-11-04' })])],
      { today: TODAY },
    )
    expect(l.rows!.map((row) => row.entry.id)).toEqual(['a', 'a1'])
    expect(l.rows![0].bar).toBeUndefined()
    expect(l.rows![1].bar!.id).toBe('a1')
    expect(l.bars.map((bar) => bar.id)).toEqual(['a1'])
    expect(l.groups![0]).toMatchObject({ row: 0, shown: 1, undated: 0 })
  })

  it('counts undated descendants instead of placing them', () => {
    const l = layoutProgramTimeline(
      [
        group('a', { targetStartDate: '2026-11-01' }, [
          child('a1', 1, { targetStartDate: '2026-11-02' }),
          child('a2', 2),
        ]),
      ],
      { today: TODAY },
    )
    expect(l.rows!.map((row) => row.entry.id)).toEqual(['a', 'a1'])
    expect(l.groups![0].undated).toBe(1)
  })

  it('sends a swimlane with no dated work to the unscheduled tray', () => {
    const l = layoutProgramTimeline([group('a', {}, [child('a1', 1), child('a2', 2)])], { today: TODAY })
    expect(l.rows).toEqual([])
    expect(l.rowCount).toBe(0)
    expect(l.groups).toEqual([])
    expect(l.unscheduled.map((entry) => entry.id)).toEqual(['a'])
  })

  it('orders swimlanes by their own target window, with an undated heading falling back to its work', () => {
    const l = layoutProgramTimeline(
      [
        group('a', { targetStartDate: '2026-12-01' }, [child('a1', 1, { targetStartDate: '2026-11-01' })]),
        group('b', { targetStartDate: '2026-11-15' }),
      ],
      { today: TODAY },
    )
    expect(l.rows!.map((row) => row.entry.id)).toEqual(['b', 'a', 'a1'])

    const undatedRoot = layoutProgramTimeline(
      [
        group('a', {}, [child('a1', 1, { targetStartDate: '2026-11-01' })]),
        group('b', { targetStartDate: '2026-11-15' }),
      ],
      { today: TODAY },
    )
    expect(undatedRoot.rows!.map((row) => row.entry.id)).toEqual(['a', 'a1', 'b'])
  })

  it('uses one axis for every swimlane and does not mutate its input', () => {
    const groups: TimelineGroupInput[] = [
      group('a', { targetStartDate: '2026-11-01' }, [child('a1', 1, { targetStartDate: '2027-01-10' })]),
      group('b', { targetStartDate: '2026-11-20' }),
    ]
    const l = layoutProgramTimeline(groups, { today: TODAY })
    // November and December 2026, January 2027.
    expect(l.start.getFullYear()).toBe(2026)
    expect(l.start.getMonth()).toBe(10)
    expect(l.totalDays).toBe(92)
    expect(l.groups!.map((lane) => lane.row)).toEqual([0, 2])
    expect(groups.map((item) => item.root.id)).toEqual(['a', 'b'])
    expect(groups[0].children).toHaveLength(1)
  })
})
