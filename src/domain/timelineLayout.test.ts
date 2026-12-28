import { describe, expect, it } from 'vitest'
import { layoutProgramTimeline, layoutTimeline, timelineUndatedEntries, type TimelineEntry, type TimelineGroupInput } from './timelineLayout'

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
  it('maps dates to day offsets from the earliest date', () => {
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
    expect(l.totalDays).toBe(67)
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
      { year: 2027, month: 0, start: 61, days: 6 },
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
    // The tray does not stretch the domain: it is still the ten days of dated work.
    expect(l.totalDays).toBe(10)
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
    expect(e.start).toBe(12)
    expect(e.end).toBe(12) // zero width
    const s = l.bars.find((b) => b.id === 'start-only')!
    expect(s.kind).toBe('milestone')
    expect(s.from).toBe('start')
    expect(s.dateIso).toBe('2026-11-03')
    expect(s.start).toBe(0)
  })

  it('renders a zero-width span as a milestone rather than a one-day bar', () => {
    const l = layoutTimeline([entry('a', { targetStartDate: '2026-11-05', targetEndDate: '2026-11-05' })], {
      today: TODAY,
    })
    expect(l.bars).toHaveLength(1)
    expect(l.bars[0].kind).toBe('milestone')
    expect(l.bars[0].from).toBe('both') // a start and an end on the same day
    expect(l.bars[0].dateIso).toBe('2026-11-05')
    expect(l.bars[0].start).toBe(0)
    expect(l.bars[0].end).toBe(0)
  })

  it('shows backwards dates as the span they evidently meant', () => {
    const l = layoutTimeline([entry('a', { targetStartDate: '2026-11-10', targetEndDate: '2026-11-02' })], {
      today: TODAY,
    })
    expect(l.bars[0].kind).toBe('span')
    expect(l.bars[0].start).toBe(0)
    expect(l.bars[0].end).toBe(9)
    // Labelled as rendered: the meant order, not the typed one.
    expect(l.bars[0].dateIso).toBe('2026-11-02')
    expect(l.bars[0].endIso).toBe('2026-11-10')
  })

  it('draws the today marker only when today lies inside the domain', () => {
    const nov = [entry('a', { targetStartDate: '2026-11-01', targetEndDate: '2026-11-10' })]
    expect(layoutTimeline(nov, { today: new Date('2026-11-05T00:00:00') }).today).toBe(4)
    expect(layoutTimeline(nov, { today: new Date('2026-11-15T00:00:00') }).today).toBeNull() // after the domain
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
    expect(l.days).toHaveLength(l.totalDays) // the work's own five days, not whole months
    expect(l.totalDays).toBe(5)
    expect(l.days[0]).toEqual({ offset: 0, dateIso: '2026-11-28', day: 28, monthStart: false, weekend: true, weekStart: false })
    expect(l.days[4]).toEqual({ offset: 4, dateIso: '2026-12-02', day: 2, monthStart: false, weekend: false, weekStart: false })
    // The month boundary inside the span is restated; the first day of the span is not.
    expect(l.days.filter((d) => d.monthStart).map((d) => d.dateIso)).toEqual(['2026-12-01'])
    // The weekends are the calendar's own: Sat 28 and Sun 29 November.
    expect(l.days.filter((d) => d.weekend).map((d) => d.dateIso)).toEqual(['2026-11-28', '2026-11-29'])
    // A week starts on Monday: 30 Nov 2026 is the only one in this short span.
    expect(l.days.filter((d) => d.weekStart).map((d) => d.dateIso)).toEqual(['2026-11-30'])
    expect(l.days.find((d) => d.dateIso === '2026-11-30')!.monthStart).toBe(false)
    expect(l.days.find((d) => d.dateIso === '2026-11-29')!.weekStart).toBe(false)
    // The offsets are the ones the bars are placed with, so a tick cannot drift off its column.
    expect(l.days.map((d) => d.offset)).toEqual([0, 1, 2, 3, 4])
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
      { id: 'a', title: 'a', bucket: 'notStarted', row: 0, collapsed: false, shown: 2, below: 2, undated: 0, archived: 0, hidden: 0 },
      { id: 'b', title: 'b', bucket: 'notStarted', row: 3, collapsed: false, shown: 0, below: 0, undated: 0, archived: 0, hidden: 0 },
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

  it('lists undated descendants beside wholly undated roots for the tray', () => {
    const groups: TimelineGroupInput[] = [
      group('a', { targetStartDate: '2026-11-01' }, [
        child('a1', 1, { targetStartDate: '2026-11-02' }),
        child('a2', 1),
      ]),
      group('b', {}, [child('b1', 1)]),
    ]
    const l = layoutProgramTimeline(groups, { today: TODAY })
    expect(timelineUndatedEntries(groups, l).map((entry) => entry.id)).toEqual(['b', 'a2', 'b1'])
  })

  it('uses one axis for every swimlane and does not mutate its input', () => {
    const groups: TimelineGroupInput[] = [
      group('a', { targetStartDate: '2026-11-01' }, [child('a1', 1, { targetStartDate: '2027-01-10' })]),
      group('b', { targetStartDate: '2026-11-20' }),
    ]
    const l = layoutProgramTimeline(groups, { today: TODAY })
    // November and December 2026, then the first ten days of January 2027.
    expect(l.start.getFullYear()).toBe(2026)
    expect(l.start.getMonth()).toBe(10)
    expect(l.totalDays).toBe(71)
    expect(l.groups!.map((lane) => lane.row)).toEqual([0, 2])
    expect(groups.map((item) => item.root.id)).toEqual(['a', 'b'])
    expect(groups[0].children).toHaveLength(1)
  })
})

describe('due dates on the timeline', () => {
  it('places a due-only item as a milestone on its promise day', () => {
    const l = layoutTimeline([entry('a', { dueDate: '2026-11-15' })], { today: TODAY })
    expect(l.unscheduled).toEqual([])
    expect(l.bars).toHaveLength(1)
    const bar = l.bars[0]
    expect(bar.kind).toBe('milestone')
    expect(bar.from).toBe('due')
    expect(bar.dateIso).toBe('2026-11-15')
    expect(bar.dueIso).toBe('2026-11-15')
    expect(bar.start).toBe(0)
    expect(bar.end).toBe(0)
    expect(bar.due).toBe(0)
  })

  it('marks a due date beside a target window without folding it into the window', () => {
    const l = layoutTimeline(
      [entry('a', { targetStartDate: '2026-11-01', targetEndDate: '2026-11-10', dueDate: '2026-11-20' })],
      { today: TODAY },
    )
    const bar = l.bars[0]
    expect(bar.kind).toBe('span')
    expect(bar.start).toBe(0)
    expect(bar.end).toBe(10)
    expect(bar.dueIso).toBe('2026-11-20')
    expect(bar.due).toBe(19)
    expect(bar.dueBeforeTarget).toBe(false) // the promise is after the planned finish
  })

  it('flags a promise that falls before the target end', () => {
    const before = layoutTimeline(
      [entry('a', { targetStartDate: '2026-11-01', targetEndDate: '2026-11-10', dueDate: '2026-11-05' })],
      { today: TODAY },
    )
    expect(before.bars[0].dueBeforeTarget).toBe(true)

    const beforeStart = layoutTimeline(
      [entry('a', { targetStartDate: '2026-11-05', targetEndDate: '2026-11-10', dueDate: '2026-11-01' })],
      { today: TODAY },
    )
    expect(beforeStart.bars[0].dueBeforeTarget).toBe(true)

    const onEnd = layoutTimeline(
      [entry('a', { targetStartDate: '2026-11-01', targetEndDate: '2026-11-10', dueDate: '2026-11-10' })],
      { today: TODAY },
    )
    expect(onEnd.bars[0].dueBeforeTarget).toBe(false)

    const startOnly = layoutTimeline(
      [entry('a', { targetStartDate: '2026-11-05', dueDate: '2026-11-01' })],
      { today: TODAY },
    )
    expect(startOnly.bars[0].dueBeforeTarget).toBe(true)

    const dueOnly = layoutTimeline([entry('a', { dueDate: '2026-11-05' })], { today: TODAY })
    expect(dueOnly.bars[0].dueBeforeTarget).toBe(false) // no target to be early against
  })

  it('widens the axis to hold a promise outside the target window', () => {
    const l = layoutTimeline(
      [entry('a', { targetStartDate: '2026-11-01', targetEndDate: '2026-11-10', dueDate: '2027-01-05' })],
      { today: TODAY },
    )
    // November and December 2026, then the first five days of January 2027.
    expect(l.totalDays).toBe(66)
    expect(l.bars[0].due).toBe(65)
  })

  it('counts a due-only descendant as dated in a swimlane', () => {
    const l = layoutProgramTimeline(
      [group('a', { targetStartDate: '2026-11-01' }, [child('a1', 1, { dueDate: '2026-11-20' })])],
      { today: TODAY },
    )
    expect(l.groups![0]).toMatchObject({ shown: 1, below: 1, undated: 0, archived: 0 })
    expect(l.rows!.map((row) => row.entry.id)).toEqual(['a', 'a1'])
    expect(l.rows![1].bar).toMatchObject({ from: 'due', dueIso: '2026-11-20' })
  })

  it('carries the archived count beside dated and undated work', () => {
    const archivedGroup: TimelineGroupInput = {
      ...group('a', { targetStartDate: '2026-11-01' }, [
        child('a1', 1, { targetStartDate: '2026-11-02' }),
        child('a2', 1),
      ]),
      archived: 1,
    }
    const l = layoutProgramTimeline([archivedGroup], { today: TODAY })
    expect(l.groups![0]).toMatchObject({ below: 2, undated: 1, archived: 1 })
  })
})

describe('child roll-ups on the timeline', () => {
  it('places an undated initiative on its child window and marks the bar derived', () => {
    const l = layoutTimeline(
      [entry('ini', { rollupStartDate: '2026-11-01', rollupEndDate: '2026-11-10' })],
      { today: TODAY },
    )
    expect(l.bars).toHaveLength(1)
    expect(l.bars[0]).toMatchObject({
      id: 'ini',
      kind: 'span',
      dateIso: '2026-11-01',
      endIso: '2026-11-10',
      start: 0,
      end: 10,
      derived: true,
    })
    expect(l.unscheduled).toEqual([])
  })

  it('keeps the initiative’s own bar and carries the child window beside it', () => {
    const l = layoutTimeline(
      [
        entry('ini', {
          targetStartDate: '2026-11-05',
          targetEndDate: '2026-11-20',
          rollupStartDate: '2026-10-01',
          rollupEndDate: '2026-12-01',
        }),
      ],
      { today: TODAY },
    )
    const bar = l.bars[0]
    expect(bar.derived).toBeUndefined()
    expect(bar.dateIso).toBe('2026-11-05')
    expect(bar.endIso).toBe('2026-11-20')
    expect(bar.rollupStart).toBe(0) // October 1 is the axis start
    expect(bar.rollupEnd).toBe(62) // exclusive, through December 1
    expect(bar.rollupStartIso).toBe('2026-10-01')
    expect(bar.rollupEndIso).toBe('2026-12-01')
  })

  it('draws a same-day child window as a derived milestone', () => {
    const l = layoutTimeline(
      [entry('ini', { rollupStartDate: '2026-11-05', rollupEndDate: '2026-11-05' })],
      { today: TODAY },
    )
    expect(l.bars[0]).toMatchObject({ kind: 'milestone', from: 'both', dateIso: '2026-11-05', derived: true })
  })

  it('leaves an initiative with neither its own dates nor a child window unscheduled', () => {
    const l = layoutTimeline([entry('ini')], { today: TODAY })
    expect(l.bars).toEqual([])
    expect(l.unscheduled.map((item) => item.id)).toEqual(['ini'])
  })
})
