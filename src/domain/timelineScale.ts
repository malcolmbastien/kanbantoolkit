import type { TimelineDay, TimelineLayout } from './timelineLayout'

/**
 * The Timeline's semantic time scale.
 *
 * A scale is more than a pixel width for a day: it decides which calendar unit the axis names
 * (days, weeks, months, quarters or years) and how dense the grid is. `dayPx` is only the
 * resulting width that makes that unit legible; fit-to-work may scale the same unit to the
 * reader's window without changing what the axis counts.
 */
export const TIMELINE_SCALES = ['day', 'week', 'month', 'quarter', 'year'] as const

export type TimelineScale = (typeof TIMELINE_SCALES)[number]

export const DEFAULT_TIMELINE_SCALE: TimelineScale = 'day'

export const TIMELINE_SCALE_LABELS: Record<TimelineScale, string> = {
  day: 'Day',
  week: 'Week',
  month: 'Month',
  quarter: 'Quarter',
  year: 'Year',
}

/** The width one day gets at each scale, chosen so that scale's tick label fits. */
export const TIMELINE_SCALE_DAY_PX: Record<TimelineScale, number> = {
  day: 28,
  week: 14,
  month: 5,
  quarter: 2,
  year: 1,
}

/** The narrowest a day may be drawn at when Fit squeezes a very long plan. */
export const TIMELINE_MIN_DAY_PX = 0.5
/** The widest Fit may make a day; a short plan still has a sane maximum. */
export const TIMELINE_MAX_DAY_PX = 56

export function isTimelineScale(value: unknown): value is TimelineScale {
  return typeof value === 'string' && (TIMELINE_SCALES as readonly string[]).includes(value)
}

export const timelineScaleParam = (scale: TimelineScale): string => scale

export function zoomInScale(scale: TimelineScale): TimelineScale {
  const index = TIMELINE_SCALES.indexOf(scale)
  return TIMELINE_SCALES[Math.min(index + 1, TIMELINE_SCALES.length - 1)]
}

export function zoomOutScale(scale: TimelineScale): TimelineScale {
  const index = TIMELINE_SCALES.indexOf(scale)
  return TIMELINE_SCALES[Math.max(index - 1, 0)]
}

/** Fit the whole axis into `viewportPx`, bounded so a single day never disappears or explodes. */
/** The scale to suggest when fitting a plan of this many days. */
export function fitScaleFor(totalDays: number): TimelineScale {
  if (totalDays <= 45) return 'day'
  if (totalDays <= 180) return 'week'
  if (totalDays <= 540) return 'month'
  if (totalDays <= 1100) return 'quarter'
  return 'year'
}

export function fitDayPx(totalDays: number, viewportPx: number): number {
  if (totalDays <= 0 || viewportPx <= 0) return TIMELINE_SCALE_DAY_PX.day
  const fitted = viewportPx / totalDays
  return Math.min(TIMELINE_MAX_DAY_PX, Math.max(TIMELINE_MIN_DAY_PX, Math.round(fitted * 100) / 100))
}

export type TimelineGridLine = 'day' | 'week' | 'month' | 'quarter' | 'year'

const monthOf = (iso: string): number => Number(iso.slice(5, 7))

/**
 * The strongest boundary a day begins at for this scale: null when this scale draws no line at
 * that day. The surface draws one line per returned day, never a border on every cell.
 */
export function timelineGridLine(day: TimelineDay, scale: TimelineScale): TimelineGridLine | null {
  const month = monthOf(day.dateIso)
  if (scale === 'day') return day.monthStart ? 'month' : day.weekStart ? 'week' : 'day'
  if (scale === 'week') return day.monthStart ? 'month' : day.weekStart ? 'week' : null
  if (scale === 'month') return day.monthStart ? (month === 1 ? 'year' : 'month') : null
  if (scale === 'quarter') return day.monthStart && (month - 1) % 3 === 0 ? (month === 1 ? 'year' : 'quarter') : null
  return day.monthStart && (month - 1) % 3 === 0 ? (month === 1 ? 'year' : 'quarter') : null
}

export interface TimelineAxisBand {
  key: string
  label: string
  title: string
  /** Day offset of the first day in this band. */
  offset: number
  /** Number of visible days in the band. */
  days: number
  /** Present on the day band, so the day cell still carries its date. */
  dateIso?: string
  monthStart?: boolean
  weekend?: boolean
  today?: boolean
}

export interface TimelineAxisBands {
  /** The upper band: months at day/week, years at month/quarter/year. */
  primary: TimelineAxisBand[]
  /** The tick band: days, weeks, months or quarters. */
  ticks: TimelineAxisBand[]
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTH_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/** ISO week number, enough to label a week band; the day stays in the day cell and title. */
function weekNumber(iso: string): number {
  const [year, month, day] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  const weekday = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - weekday)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7)
}

const fullDay = (iso: string): string => {
  const [year, month, day] = iso.split('-').map(Number)
  return `${MONTH_SHORT[month - 1]} ${day}, ${year}`
}

function yearBands(days: TimelineDay[]): TimelineAxisBand[] {
  const out: TimelineAxisBand[] = []
  for (const day of days) {
    const year = day.dateIso.slice(0, 4)
    const last = out[out.length - 1]
    if (last && last.key === `y:${year}`) {
      last.days += 1
    } else {
      out.push({ key: `y:${year}`, label: year, title: year, offset: day.offset, days: 1 })
    }
  }
  return out
}

function quarterBands(days: TimelineDay[]): TimelineAxisBand[] {
  const out: TimelineAxisBand[] = []
  for (const day of days) {
    const year = Number(day.dateIso.slice(0, 4))
    const quarter = Math.floor((monthOf(day.dateIso) - 1) / 3) + 1
    const key = `q:${year}-${quarter}`
    const last = out[out.length - 1]
    if (last && last.key === key) {
      last.days += 1
    } else {
      out.push({
        key,
        label: `Q${quarter}`,
        title: `Q${quarter} ${year}`,
        offset: day.offset,
        days: 1,
      })
    }
  }
  return out
}

function monthBands(days: TimelineDay[]): TimelineAxisBand[] {
  const out: TimelineAxisBand[] = []
  for (const day of days) {
    const year = Number(day.dateIso.slice(0, 4))
    const month = monthOf(day.dateIso)
    const key = `m:${year}-${month}`
    const last = out[out.length - 1]
    if (last && last.key === key) {
      last.days += 1
    } else {
      out.push({
        key,
        label: MONTH_SHORT[month - 1],
        title: `${MONTH_LONG[month - 1]} ${year}`,
        offset: day.offset,
        days: 1,
      })
    }
  }
  return out
}

function weekBands(days: TimelineDay[]): TimelineAxisBand[] {
  const out: TimelineAxisBand[] = []
  for (const day of days) {
    const last = out[out.length - 1]
    if (last && !day.weekStart) {
      last.days += 1
      continue
    }
    out.push({
      key: `w:${day.dateIso}`,
      label: `W${weekNumber(day.dateIso)}`,
      title: `Week of ${fullDay(day.dateIso)}`,
      offset: day.offset,
      days: 1,
    })
  }
  return out
}

/**
 * The two header bands for a scale. It reads the layout's day domain, so the bands never claim a
 * day the axis does not contain; the first and last bands are clipped with the work.
 */
export function timelineAxisBands(
  layout: Pick<TimelineLayout, 'days' | 'months' | 'totalDays'>,
  scale: TimelineScale,
): TimelineAxisBands {
  const year = yearBands(layout.days)
  const monthLong = layout.months.map((month) => ({
    key: `m:${month.year}-${month.month + 1}`,
    label: `${MONTH_LONG[month.month]} ${month.year}`,
    title: `${MONTH_LONG[month.month]} ${month.year}`,
    offset: month.start,
    days: month.days,
  }))
  const primary = scale === 'day' || scale === 'week' ? monthLong : year
  const ticks =
    scale === 'day'
      ? layout.days.map((day) => ({
          key: `d:${day.offset}`,
          label: String(day.day),
          title: fullDay(day.dateIso),
          offset: day.offset,
          days: 1,
          dateIso: day.dateIso,
          monthStart: day.monthStart,
          weekend: day.weekend,
        }))
      : scale === 'week'
        ? weekBands(layout.days)
        : scale === 'month'
          ? monthBands(layout.days)
          : quarterBands(layout.days)
  return { primary, ticks }
}

/** The first day of the axis that starts the unit the two header bands name. */
export function timelineScaleTitle(scale: TimelineScale): string {
  switch (scale) {
    case 'day': return 'Day scale'
    case 'week': return 'Week scale'
    case 'month': return 'Month scale'
    case 'quarter': return 'Quarter scale'
    case 'year': return 'Year scale'
  }
}
