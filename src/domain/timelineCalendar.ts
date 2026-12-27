/**
 * Working-day arithmetic for the timeline's optional weekend-excluding scheduling.
 *
 * Day numbers are absolute calendar-day ordinals (see `timelineScheduling.dayNumber`). The epoch
 * day 0 (1970-01-01) was a Thursday, so `(day + 4) mod 7` is the JS weekday (0 Sunday … 6 Saturday).
 */
export type TimelineCalendar = 'calendar' | 'weekdays'

export function isWeekendDay(day: number): boolean {
  const weekday = (((day + 4) % 7) + 7) % 7
  return weekday === 0 || weekday === 6
}

export function nextWorkingDay(day: number, calendar: TimelineCalendar): number {
  if (calendar === 'calendar') return day
  let current = day
  while (isWeekendDay(current)) current += 1
  return current
}

export function addWorkingDays(day: number, amount: number, calendar: TimelineCalendar): number {
  if (calendar === 'calendar') return day + amount
  if (amount === 0) return day
  const step = amount > 0 ? 1 : -1
  let remaining = Math.abs(amount)
  let current = day
  while (remaining > 0) {
    current += step
    if (!isWeekendDay(current)) remaining -= 1
  }
  return current
}

/** Inclusive working days in a calendar-day window; at least one day is never negative. */
export function workingDaysInWindow(start: number, end: number, calendar: TimelineCalendar): number {
  if (calendar === 'calendar') return end - start + 1
  let count = 0
  for (let day = start; day <= end; day += 1) if (!isWeekendDay(day)) count += 1
  return count
}

/** Working days after `from` through `to`, counted forward (0 when equal). */
export function workingDayDistance(from: number, to: number, calendar: TimelineCalendar): number {
  if (calendar === 'calendar') return to - from
  if (to <= from) return 0
  let count = 0
  for (let day = from + 1; day <= to; day += 1) if (!isWeekendDay(day)) count += 1
  return count
}
