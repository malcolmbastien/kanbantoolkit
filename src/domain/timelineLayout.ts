import type { RollupBucket } from './derive'
import { parseDay } from './filters'

/**
 * Laying a board's initiatives out over time, as pure arithmetic.
 *
 * This module places, it does not decide: the set of initiatives is the caller's (the same
 * board-local top-level set the dashboard and the initiatives workflow compute), and the colour
 * of a bar is carried in as a derived bucket — a fact from the work beneath, never a setting.
 * What it owns is the geometry: the visible day domain, the day offsets, one row per scheduled
 * initiative, and the month structure of the axis.
 *
 * An initiative with neither date is never placed at an invented day — it comes back in an
 * unscheduled tray. A single date marks one day. Two equal dates are a point, not a one-day
 * bar. Two dates backwards are shown as the span they evidently meant.
 *
 * A **grouped** layout adds swimlanes: a Program board's top-level initiatives head a row, and
 * their dated descendants sit on indented rows beneath. The axis is still the data's own span;
 * grouping changes rows, never days.
 */

/** One initiative, already scoped to the board, carrying its derived stage. */
export interface TimelineEntry {
  id: string
  title: string
  targetStartDate?: string
  targetEndDate?: string
  /** Derived from the work beneath via `rollupOf` — the only colour a bar may claim. */
  bucket: RollupBucket
  /** Grouped timeline: how far below the top-level initiative this entry sits; 0 for the root. */
  depth?: number
  /** Grouped timeline: a card is work, an initiative is an outcome. */
  itemKind?: 'initiative' | 'card'
  /** Grouped timeline: the board that carries the item, when it has one. */
  boardName?: string
}

export interface TimelineBar {
  id: string
  title: string
  /** A `span` covers a range of days; a `milestone` marks a single day. */
  kind: 'span' | 'milestone'
  /** A milestone's single date: a start alone, an end alone, or both on the same day. */
  from?: 'start' | 'end' | 'both'
  /** The day a milestone marks, or a span's first day — ISO, as laid out: a backwards span is
   * labelled in the order it renders, not the order it was typed. */
  dateIso: string
  /** A span's last day (inclusive), ISO. A milestone has none. */
  endIso?: string
  /** Row index — packed so overlapping shapes never share a row. */
  row: number
  /** Day offset from the domain start (local midnight to local midnight, DST-safe). */
  start: number
  /** Exclusive end offset. A span covers its end date, so this is one past it; a milestone is zero-width. */
  end: number
  bucket: RollupBucket
  /** Grouped timeline: the swimlane this bar belongs to. */
  groupId?: string
  /** Grouped timeline: 0 for the top-level initiative, 1+ below it. */
  depth?: number
  /** Grouped timeline: a card is work, an initiative is an outcome. */
  itemKind?: 'initiative' | 'card'
  /** Grouped timeline: the board that carries the item, when it has one. */
  boardName?: string
}

/** One swimlane: the top-level initiative and the descendants to draw beneath it. */
export interface TimelineGroupInput {
  /** The top-level initiative: its row heads the swimlane. */
  root: TimelineEntry
  /** The descendants, already in depth-first order. */
  children: TimelineEntry[]
}

/** One row of a grouped timeline — a swimlane header or a dated descendant. */
export interface TimelineRow {
  row: number
  groupId: string
  depth: number
  /** True for the top-level initiative's own row. */
  header: boolean
  entry: TimelineEntry
  /** The bar this row draws; absent when a top-level initiative has no target dates. */
  bar?: TimelineBar
  /** On a collapsed header: how many dated descendants are hidden. */
  hidden?: number
}

/** The swimlane's own reading, for its label and collapse control. */
export interface TimelineGroupLayout {
  id: string
  title: string
  bucket: RollupBucket
  /** Row of the swimlane's header. */
  row: number
  collapsed: boolean
  /** Dated descendants drawn below the header. */
  shown: number
  /** Descendants with no target dates. */
  undated: number
  /** Dated descendants hidden by collapsing. */
  hidden: number
}

/** One whole calendar month of the axis, positioned. */
export interface TimelineMonth {
  year: number
  /** 0-based, the `Date` convention. */
  month: number
  /** Day offset of the month's first day from the domain start. */
  start: number
  /** Calendar length in days. */
  days: number
}

/**
 * One day of the axis — the tick row, and the calendar facts that make it readable.
 *
 * The day numbers are the axis's own, so they are the layout's to answer: the surface must not
 * construct a date to label a column, or a boundary could be marked on a day the domain does
 * not contain. `monthStart` is where the axis restates the month; `weekend` lets a target read
 * against the working week.
 */
export interface TimelineDay {
  /** Day offset from the domain start. */
  offset: number
  /** The day itself, ISO — the surface prints it, it does not build it. */
  dateIso: string
  /** Day of the month, 1–31: the number the tick prints. */
  day: number
  /** The first of a calendar month. */
  monthStart: boolean
  /** Saturday or Sunday. */
  weekend: boolean
  /**
   * The first day of a week — Monday — so the grid can group the axis into the weeks a person
   * reads. A month's first day is often a week start too; the stronger of the two lines wins.
   */
  weekStart: boolean
}

export interface TimelineLayout {
  /** Day offsets are measured from this date. */
  start: Date
  totalDays: number
  bars: TimelineBar[]
  rowCount: number
  /** Initiatives with neither date. A tray, not a position. */
  unscheduled: TimelineEntry[]
  months: TimelineMonth[]
  /** Every day of the axis, in order. */
  days: TimelineDay[]
  /** Day offset of today, or null when today lies outside the domain. */
  today: number | null
  /** Grouped timelines only: one row per swimlane header or drawn descendant. */
  rows?: TimelineRow[]
  /** Grouped timelines only: every swimlane on the axis, in row order. */
  groups?: TimelineGroupLayout[]
}

export interface TimelineOptions {
  /** The day the today marker is drawn for; defaults to now. Tests inject a fixed day. */
  today?: Date
}

export interface ProgramTimelineOptions extends TimelineOptions {
  /** Swimlanes the reader has closed. A closed lane hides its descendant rows. */
  collapsed?: ReadonlySet<string>
}

const DAY = 86_400_000

/** Local-midnight day difference — rounding absorbs the 23h and 25h days DST makes. */
const daysBetween = (a: Date, b: Date): number => Math.round((a.getTime() - b.getTime()) / DAY)

const monthLength = (year: number, month: number): number => new Date(year, month + 1, 0).getDate()

/** An ISO 'YYYY-MM-DD' for a local date — read back by `parseDay`, never through UTC. */
const isoOf = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** One entry with dates, normalised to the shape every layout needs. */
interface Placed {
  entry: TimelineEntry
  index: number
  kind: 'span' | 'milestone'
  from?: 'start' | 'end' | 'both'
  dateIso: string
  endIso?: string
  start: Date
  end: Date
}

/** Parse one entry into a placed shape, or `undefined` when it has no dates to place. */
function placeEntry(entry: TimelineEntry, index: number): Placed | undefined {
  const s = parseDay(entry.targetStartDate)
  const e = parseDay(entry.targetEndDate)
  if (!s && !e) return undefined
  if (s && e) {
    if (s.getTime() === e.getTime())
      return { entry, index, kind: 'milestone', from: 'both', dateIso: entry.targetStartDate!, start: s, end: s }
    if (s < e)
      return { entry, index, kind: 'span', dateIso: entry.targetStartDate!, endIso: entry.targetEndDate, start: s, end: e }
    return { entry, index, kind: 'span', dateIso: entry.targetEndDate!, endIso: entry.targetStartDate, start: e, end: s }
  }
  const day = (s ?? e)!
  return {
    entry,
    index,
    kind: 'milestone',
    from: s ? 'start' : 'end',
    dateIso: (s ? entry.targetStartDate : entry.targetEndDate)!,
    start: day,
    end: day,
  }
}

/** The visible domain and its calendar, from the work that has dates. */
function axisOf(placed: readonly Placed[], today: Date): Pick<TimelineLayout, 'start' | 'totalDays' | 'months' | 'days' | 'today'> {
  // The domain is the data's own span, widened to whole months so the axis starts and ends
  // on a boundary and every month in it is complete. With nothing scheduled, it is the
  // current month — an empty board still deserves an axis.
  let start: Date
  let endExclusive: Date
  if (placed.length > 0) {
    const earliest = placed.reduce((m, p) => (p.start < m ? p.start : m), placed[0].start)
    const latest = placed.reduce((m, p) => (p.end > m ? p.end : m), placed[0].end)
    start = new Date(earliest.getFullYear(), earliest.getMonth(), 1)
    endExclusive = new Date(latest.getFullYear(), latest.getMonth() + 1, 1)
  } else {
    start = new Date(today.getFullYear(), today.getMonth(), 1)
    endExclusive = new Date(today.getFullYear(), today.getMonth() + 1, 1)
  }
  const totalDays = daysBetween(endExclusive, start)

  const months: TimelineMonth[] = []
  for (let y = start.getFullYear(), m = start.getMonth(); new Date(y, m, 1) < endExclusive; ) {
    months.push({ year: y, month: m, start: daysBetween(new Date(y, m, 1), start), days: monthLength(y, m) })
    m += 1
    if (m > 11) {
      m = 0
      y += 1
    }
  }

  // The axis day by day, from the same start the offsets are measured from — so a tick and the
  // bar beneath it can never disagree about which day they are.
  const days: TimelineDay[] = Array.from({ length: totalDays }, (_, offset) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset)
    const weekday = d.getDay()
    return {
      offset,
      dateIso: isoOf(d),
      day: d.getDate(),
      monthStart: d.getDate() === 1,
      weekend: weekday === 0 || weekday === 6,
      weekStart: weekday === 1,
    }
  })

  const todayOffset = daysBetween(today, start)

  return {
    start,
    totalDays,
    months,
    days,
    today: todayOffset >= 0 && todayOffset < totalDays ? todayOffset : null,
  }
}

/** One placed shape as the bar the surface draws, at the row the caller assigned. */
function barOf(placed: Placed, row: number, origin: Date, groupId?: string): TimelineBar {
  return {
    id: placed.entry.id,
    title: placed.entry.title,
    kind: placed.kind,
    from: placed.from,
    dateIso: placed.dateIso,
    endIso: placed.endIso,
    row,
    start: daysBetween(placed.start, origin),
    end: placed.kind === 'span' ? daysBetween(placed.end, origin) + 1 : daysBetween(placed.start, origin),
    bucket: placed.entry.bucket,
    ...(groupId ? { groupId } : {}),
    ...(placed.entry.depth !== undefined ? { depth: placed.entry.depth } : {}),
    ...(placed.entry.itemKind ? { itemKind: placed.entry.itemKind } : {}),
    ...(placed.entry.boardName ? { boardName: placed.entry.boardName } : {}),
  }
}

const midnight = (source?: Date): Date => {
  const d = source ?? new Date()
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

export function layoutTimeline(entries: readonly TimelineEntry[], options: TimelineOptions = {}): TimelineLayout {
  const today = midnight(options.today)

  // Parse once and normalise. `end` is inclusive for a span, equal to `start` for a milestone.
  const placed: Placed[] = []
  const unscheduled: TimelineEntry[] = []

  entries.forEach((entry, index) => {
    const value = placeEntry(entry, index)
    if (value) placed.push(value)
    else unscheduled.push(entry)
  })

  const axis = axisOf(placed, today)

  // One row per scheduled initiative — a list over time, not a packed grid. Overlapping work
  // sharing a row would save space but muddy whose bar is whose, and the row is what makes a
  // glance trustworthy. Chronological, longest first on ties, input order on full ties:
  // deterministic, and the top row is the earliest work.
  const order = placed
    .map((_, i) => i)
    .sort(
      (a, b) =>
        placed[a].start.getTime() - placed[b].start.getTime() ||
        placed[b].end.getTime() - placed[a].end.getTime() ||
        placed[a].index - placed[b].index,
    )
  const bars: TimelineBar[] = order.map((i, row) => barOf(placed[i], row, axis.start))

  return {
    ...axis,
    bars,
    rowCount: bars.length,
    unscheduled,
  }
}

/**
 * Lay a Program board's swimlanes out over the same axis.
 *
 * The header row is always drawn — a top-level initiative with no dates is still the heading of
 * its work — while only dated descendants get a row. A collapsed swimlane keeps its header and
 * closes the gap where its descendants were, so the rows beneath it do not leave a hole.
 *
 * A swimlane with no dated item anywhere in its subtree is not on the axis at all: its top-level
 * initiative returns in the unscheduled tray, exactly as a flat timeline treats an undated
 * initiative.
 */
export function layoutProgramTimeline(
  groups: readonly TimelineGroupInput[],
  options: ProgramTimelineOptions = {},
): TimelineLayout {
  const today = midnight(options.today)

  const normalised = groups.map((group) => {
    const root = placeEntry(group.root, 0)
    const children = group.children
      .map((child, index) => placeEntry(child, index + 1))
      .filter((child): child is Placed => Boolean(child))
    return { group, root, children }
  })

  const placed = normalised.flatMap((g) => [...(g.root ? [g.root] : []), ...g.children])
  const axis = axisOf(placed, today)

  const unscheduled: TimelineEntry[] = []
  const onAxis: typeof normalised = []
  for (const value of normalised) {
    if (value.root || value.children.length > 0) onAxis.push(value)
    else unscheduled.push(value.group.root)
  }

  const earliest = (value: (typeof normalised)[number]): number =>
    [...(value.root ? [value.root] : []), ...value.children].reduce(
      (min, placedValue) => Math.min(min, placedValue.start.getTime()),
      Number.POSITIVE_INFINITY,
    )
  // The heading's own target window orders the lanes; only a top-level initiative with no dates
  // borrows its earliest dated descendant's place. Ordering by a card below the heading would let
  // one early team card reorder the whole program.
  const order = (value: (typeof normalised)[number]): number => (value.root ? value.root.start.getTime() : earliest(value))
  onAxis.sort((a, b) => order(a) - order(b) || a.group.root.title.localeCompare(b.group.root.title))

  const rows: TimelineRow[] = []
  const lanes: TimelineGroupLayout[] = []
  let row = 0

  for (const value of onAxis) {
    const { group, root, children } = value
    const collapsed = options.collapsed?.has(group.root.id) ?? false
    const headerRow = row++
    const header: TimelineRow = {
      row: headerRow,
      groupId: group.root.id,
      depth: 0,
      header: true,
      entry: group.root,
      ...(root ? { bar: barOf(root, headerRow, axis.start, group.root.id) } : {}),
      ...(collapsed && children.length > 0 ? { hidden: children.length } : {}),
    }
    rows.push(header)
    lanes.push({
      id: group.root.id,
      title: group.root.title,
      bucket: group.root.bucket,
      row: headerRow,
      collapsed,
      shown: collapsed ? 0 : children.length,
      undated: group.children.length - children.length,
      hidden: collapsed ? children.length : 0,
    })
    if (collapsed) continue
    for (const child of children) {
      const childRow = row++
      rows.push({
        row: childRow,
        groupId: group.root.id,
        depth: child.entry.depth ?? 1,
        header: false,
        entry: child.entry,
        bar: barOf(child, childRow, axis.start, group.root.id),
      })
    }
  }

  const bars = rows.flatMap((r) => (r.bar ? [r.bar] : []))

  return {
    ...axis,
    bars,
    rowCount: rows.length,
    unscheduled,
    rows,
    groups: lanes,
  }
}
