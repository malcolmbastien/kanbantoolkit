import type { RollupBucket } from './derive'
import { dueBeforeTarget as promiseBeforeTarget } from './due'
import { parseDay } from './filters'
import type { Item } from './types'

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
  /** Grouped timeline: a card's type name, when the workspace defines one. */
  typeName?: string
  /** A card's issue type, for the type filter. */
  typeId?: string
  /** An initiative's category, for the category filter; absent means None. */
  categoryId?: string
  /** An initiative's category name, for the label column. */
  categoryName?: string
  /** The item's tags, for the tag filter. */
  tagIds?: string[]
  /** A promise day, marked on the row in addition to any target window. */
  dueDate?: string
  /** Optional reading metadata used by the timeline's filters (never geometry). */
  description?: string
  assignees?: string[]
  priority?: Item['priority']
  /** Number of health warnings carried by the item, computed by the caller for the warnings lens. */
  warningCount?: number
  /** The highest warning tone carried by the item, for the health colour lens. */
  warningTone?: 'risk' | 'watch'
  /** A synthetic heading row for a grouped timeline (owner, board, stage or priority). */
  isGroup?: boolean
  /** The earliest and latest days the dated work below covers; derived, never stored. */
  rollupStartDate?: string
  rollupEndDate?: string
}

export interface TimelineBar {
  id: string
  title: string
  /** A `span` covers a range of days; a `milestone` marks a single day. */
  kind: 'span' | 'milestone'
  /** A milestone's single date: a start alone, an end alone, both on one day, or a due date. */
  from?: 'start' | 'end' | 'both' | 'due'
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
  /** The due date's day offset, when the item carries a promise. */
  due?: number
  /** The due date itself, ISO. */
  dueIso?: string
  /** True when the promise falls before the item's target end (or its only target date). */
  dueBeforeTarget?: boolean
  /** The child-derived span, as day offsets; the roll-up rail is drawn from these. */
  rollupStart?: number
  rollupEnd?: number
  /** The child-derived span, ISO, for the row's words. */
  rollupStartIso?: string
  rollupEndIso?: string
  /** True when the bar itself is the child-derived span, because the item has no own dates. */
  derived?: boolean
  /** Grouped timeline: the swimlane this bar belongs to. */
  groupId?: string
  /** Grouped timeline: 0 for the top-level initiative, 1+ below it. */
  depth?: number
  /** Grouped timeline: a card is work, an initiative is an outcome. */
  itemKind?: 'initiative' | 'card'
  /** Grouped timeline: the board that carries the item, when it has one. */
  boardName?: string
  /** Grouped timeline: a card's type name, when the workspace defines one. */
  typeName?: string
  /** The item's people, for the owner colour lens. */
  assignees?: string[]
  /** Number of health warnings carried by the item, for the health colour lens. */
  warningCount?: number
  /** The highest warning tone carried by the item, for the health colour lens. */
  warningTone?: 'risk' | 'watch'
}

/** One swimlane: the top-level initiative and the descendants to draw beneath it. */
export interface TimelineGroupInput {
  /** The top-level initiative: its row heads the swimlane. */
  root: TimelineEntry
  /** The descendants, already in depth-first order. */
  children: TimelineEntry[]
  /** Archived descendants left out of the swimlane, counted so its omission reads clearly. */
  archived?: number
}

/**
 * Every item below the chart with no target or due date: the wholly undated swimlane roots in
 * `layout.unscheduled`, plus the undated descendants a dated swimlane counts but never places.
 * The tray offers the one Schedule control for both, so undated work can be dated directly.
 */
export function timelineUndatedEntries(
  groups: readonly TimelineGroupInput[],
  layout: TimelineLayout,
): TimelineEntry[] {
  const seen = new Set<string>()
  const out: TimelineEntry[] = []
  const add = (entry: TimelineEntry) => {
    if (entry.isGroup || seen.has(entry.id)) return
    seen.add(entry.id)
    out.push(entry)
  }
  for (const entry of layout.unscheduled) add(entry)
  for (const group of groups) {
    for (const child of group.children) {
      if (!child.targetStartDate && !child.targetEndDate && !child.dueDate) add(child)
    }
  }
  return out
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
  /** Every non-archived descendant, dated or not. */
  below: number
  /** Descendants with no target dates. */
  undated: number
  /** Archived descendants left out of the swimlane. */
  archived: number
  /** Dated descendants hidden by collapsing. */
  hidden: number
}

/** One whole calendar month of the axis, positioned. */
export interface TimelineMonth {
  year: number
  /** 0-based, the `Date` convention. */
  month: number
  /** Day offset of the band's first visible day from the domain start. */
  start: number
  /** Visible calendar days in this band; the first and last month are clipped to the work. */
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
  /** Keep the caller's group order (grouped timelines) rather than sorting by earliest date. */
  keepGroupOrder?: boolean
}

const DAY = 86_400_000

/** Local-midnight day difference — rounding absorbs the 23h and 25h days DST makes. */
const daysBetween = (a: Date, b: Date): number => Math.round((a.getTime() - b.getTime()) / DAY)

/** An ISO 'YYYY-MM-DD' for a local date — read back by `parseDay`, never through UTC. */
const isoOf = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** One entry with dates, normalised to the shape every layout needs. */
interface Placed {
  entry: TimelineEntry
  index: number
  kind: 'span' | 'milestone'
  from?: 'start' | 'end' | 'both' | 'due'
  dateIso: string
  endIso?: string
  start: Date
  end: Date
  /** The promise day, when it is not the target window that placed the item. */
  due?: Date
  dueIso?: string
  /** The child-derived span, when the item has dated descendants. */
  rollupStart?: Date
  rollupEnd?: Date
  /** True when the item's own dates are absent and this span is what places it. */
  derived?: boolean
}

/** Parse one entry into a placed shape, or `undefined` when it has no dates to place. */
function placeEntry(entry: TimelineEntry, index: number): Placed | undefined {
  const s = parseDay(entry.targetStartDate)
  const e = parseDay(entry.targetEndDate)
  const due = parseDay(entry.dueDate)
  const rollupStart = parseDay(entry.rollupStartDate)
  const rollupEnd = parseDay(entry.rollupEndDate)
  const rollup =
    rollupStart && rollupEnd
      ? rollupStart <= rollupEnd
        ? { start: rollupStart, end: rollupEnd }
        : { start: rollupEnd, end: rollupStart }
      : undefined

  /** Add the promise and the child span to a target-window placement. */
  const extras = (placed: Omit<Placed, 'due' | 'dueIso' | 'rollupStart' | 'rollupEnd'>): Placed => ({
    ...placed,
    ...(due ? { due, dueIso: entry.dueDate } : {}),
    ...(rollup ? { rollupStart: rollup.start, rollupEnd: rollup.end } : {}),
  })

  if (!s && !e && !due) {
    // An initiative whose own dates are unset still has a plan if its work below does. The bar is
    // drawn as derived, so it cannot be mistaken for a window somebody typed on the initiative.
    if (!rollup) return undefined
    if (rollup.start.getTime() === rollup.end.getTime())
      return extras({
        entry,
        index,
        kind: 'milestone',
        from: 'both',
        dateIso: isoOf(rollup.start),
        start: rollup.start,
        end: rollup.end,
        derived: true,
      })
    return extras({
      entry,
      index,
      kind: 'span',
      dateIso: isoOf(rollup.start),
      endIso: isoOf(rollup.end),
      start: rollup.start,
      end: rollup.end,
      derived: true,
    })
  }

  if (!s && !e) {
    // A promise is a key date of its own: a card whose plan has not been written still has a day
    // somebody is holding it to, so it is placed as a due milestone rather than left in the tray.
    return extras({
      entry,
      index,
      kind: 'milestone',
      from: 'due',
      dateIso: entry.dueDate!,
      start: due!,
      end: due!,
    })
  }

  if (s && e) {
    if (s.getTime() === e.getTime())
      return extras({ entry, index, kind: 'milestone', from: 'both', dateIso: entry.targetStartDate!, start: s, end: s })
    if (s < e)
      return extras({ entry, index, kind: 'span', dateIso: entry.targetStartDate!, endIso: entry.targetEndDate, start: s, end: e })
    return extras({ entry, index, kind: 'span', dateIso: entry.targetEndDate!, endIso: entry.targetStartDate, start: e, end: s })
  }
  const day = (s ?? e)!
  return extras({
    entry,
    index,
    kind: 'milestone',
    from: s ? 'start' : 'end',
    dateIso: (s ? entry.targetStartDate : entry.targetEndDate)!,
    start: day,
    end: day,
  })
}

/** The visible domain and its calendar, from the work that has dates. */
function axisOf(placed: readonly Placed[], today: Date): Pick<TimelineLayout, 'start' | 'totalDays' | 'months' | 'days' | 'today'> {
  // The domain is the data's own span, not the calendar's: an axis that begins on the first of
  // the month spends days before the work exists, and at a wide zoom that can be a whole screen
  // with nothing on it. Whole months still shape the headers below, clipped to this span.
  let start: Date
  let endExclusive: Date
  if (placed.length > 0) {
    const earliest = placed.reduce((m, p) => {
      let day = p.start
      if (p.due && p.due < day) day = p.due
      if (p.rollupStart && p.rollupStart < day) day = p.rollupStart
      return day < m ? day : m
    }, placed[0].start)
    const latest = placed.reduce((m, p) => {
      let day = p.end
      if (p.due && p.due > day) day = p.due
      if (p.rollupEnd && p.rollupEnd > day) day = p.rollupEnd
      return day > m ? day : m
    }, placed[0].end)
    start = new Date(earliest.getFullYear(), earliest.getMonth(), earliest.getDate())
    // The last day is inclusive, and the exclusive end is the next local midnight.
    endExclusive = new Date(latest.getFullYear(), latest.getMonth(), latest.getDate() + 1)
  } else {
    start = new Date(today.getFullYear(), today.getMonth(), 1)
    endExclusive = new Date(today.getFullYear(), today.getMonth() + 1, 1)
  }
  const totalDays = daysBetween(endExclusive, start)

  const months: TimelineMonth[] = []
  for (let y = start.getFullYear(), m = start.getMonth(); new Date(y, m, 1) < endExclusive; ) {
    const monthStart = new Date(y, m, 1)
    const monthEnd = new Date(y, m + 1, 1)
    // The first and last band are clipped to the work's own span; a partial month is drawn only
    // for the days it actually contributes.
    const bandStart = monthStart < start ? start : monthStart
    const bandEnd = monthEnd < endExclusive ? monthEnd : endExclusive
    months.push({
      year: y,
      month: m,
      start: daysBetween(bandStart, start),
      days: daysBetween(bandEnd, bandStart),
    })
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
  // The placed span is the plan as drawn — the item's own target window, its only target date,
  // or the child window behind a derived bar. `dueBeforeTarget` is the one reading the drawer's
  // warning shares, so the timeline and the drawer cannot disagree about an early promise.
  const dueBeforeTarget = Boolean(
    promiseBeforeTarget(placed.entry.dueDate, placed.dateIso, placed.endIso),
  )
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
    ...(placed.entry.typeName ? { typeName: placed.entry.typeName } : {}),
    ...(placed.entry.assignees?.length ? { assignees: placed.entry.assignees } : {}),
    ...(placed.entry.warningCount ? { warningCount: placed.entry.warningCount } : {}),
    ...(placed.entry.warningTone ? { warningTone: placed.entry.warningTone } : {}),
    ...(placed.dueIso ? { dueIso: placed.dueIso, due: daysBetween(placed.due!, origin), dueBeforeTarget } : {}),
    ...(placed.rollupStart && placed.rollupEnd
      ? {
          rollupStart: daysBetween(placed.rollupStart, origin),
          rollupEnd: daysBetween(placed.rollupEnd, origin) + 1,
          rollupStartIso: isoOf(placed.rollupStart),
          rollupEndIso: isoOf(placed.rollupEnd),
        }
      : {}),
    ...(placed.derived ? { derived: true } : {}),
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
    else if (value.group.root.isGroup) unscheduled.push(...value.group.children)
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
  if (!options.keepGroupOrder) {
    onAxis.sort((a, b) => order(a) - order(b) || a.group.root.title.localeCompare(b.group.root.title))
  }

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
      below: group.children.length,
      undated: group.children.length - children.length,
      archived: group.archived ?? 0,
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
