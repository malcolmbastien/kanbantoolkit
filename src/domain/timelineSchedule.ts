import { isIsoDay, targetWindowReversed } from './dates'

/**
 * The timeline's scheduling arithmetic, pure and day-granular.
 *
 * A drag or a date field names a whole number of days, and this module turns that into a patch of
 * the item's existing date fields. It never invents a stored field, never aliases the due promise
 * to the target window, and never lets a target window run backwards: resizing through the
 * opposite edge clamps that edge to the other day, which makes a single-day (milestone) target.
 */

export interface ScheduleDates {
  targetStartDate?: string
  targetEndDate?: string
  dueDate?: string
}

export type SchedulePatch = Partial<ScheduleDates>

export type ScheduleDragMode = 'move' | 'resize-start' | 'resize-end'

export interface ScheduleDrag {
  mode: ScheduleDragMode
  /** A span moves both target dates; a milestone moves only the date it marks. */
  kind: 'span' | 'milestone'
  from?: 'start' | 'end' | 'both' | 'due'
  /** Whole days, positive towards the future. */
  days: number
}

export type ScheduleRefusal = 'invalid-date' | 'reversed'

const isoOf = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

/** A local calendar day, or undefined when the string is not a real `YYYY-MM-DD`. */
export function parseScheduleDay(iso: string | undefined): Date | undefined {
  if (!iso || !isIsoDay(iso)) return undefined
  return new Date(`${iso}T00:00:00`)
}

/** The day `days` away from an ISO day, read in local calendar days. */
export function addScheduleDays(iso: string, days: number): string | undefined {
  const date = parseScheduleDay(iso)
  if (!date) return undefined
  date.setDate(date.getDate() + days)
  return isoOf(date)
}

/** The ISO day at a layout day offset from an origin date. */
export function isoDayAt(origin: Date, offset: number): string {
  const date = new Date(origin.getFullYear(), origin.getMonth(), origin.getDate() + offset)
  return isoOf(date)
}

/** Keep only real date keys from a patch, so a scheduling seam cannot smuggle other fields. */
export function pickSchedulePatch(patch: SchedulePatch): SchedulePatch {
  const out: SchedulePatch = {}
  if ('targetStartDate' in patch) out.targetStartDate = patch.targetStartDate
  if ('targetEndDate' in patch) out.targetEndDate = patch.targetEndDate
  if ('dueDate' in patch) out.dueDate = patch.dueDate
  return out
}

export function applySchedulePatch(current: ScheduleDates, patch: SchedulePatch): ScheduleDates {
  const clean = pickSchedulePatch(patch)
  return {
    targetStartDate: 'targetStartDate' in clean ? clean.targetStartDate : current.targetStartDate,
    targetEndDate: 'targetEndDate' in clean ? clean.targetEndDate : current.targetEndDate,
    dueDate: 'dueDate' in clean ? clean.dueDate : current.dueDate,
  }
}

export function schedulePatchChanged(current: ScheduleDates, patch: SchedulePatch): boolean {
  const clean = pickSchedulePatch(patch)
  return (['targetStartDate', 'targetEndDate', 'dueDate'] as const).some(
    (key) => key in clean && (current[key] ?? undefined) !== (clean[key] ?? undefined),
  )
}

/** The validation a scheduling write checks before touching the item. */
export function scheduleValidationError(dates: ScheduleDates): ScheduleRefusal | null {
  for (const key of ['targetStartDate', 'targetEndDate', 'dueDate'] as const) {
    const value = dates[key]
    if (value !== undefined && !isIsoDay(value)) return 'invalid-date'
  }
  if (targetWindowReversed(dates.targetStartDate, dates.targetEndDate)) return 'reversed'
  return null
}

export function scheduleRefusalMessage(refusal: ScheduleRefusal): string {
  return refusal === 'reversed'
    ? 'Target start cannot be after target end.'
    : 'Enter a real calendar day between 1900 and 2100.'
}

const shift = (value: string | undefined, days: number): string | undefined =>
  value ? addScheduleDays(value, days) : undefined

const changedOnly = (current: ScheduleDates, next: ScheduleDates): SchedulePatch => {
  const patch: SchedulePatch = {}
  if (next.targetStartDate !== current.targetStartDate) patch.targetStartDate = next.targetStartDate
  if (next.targetEndDate !== current.targetEndDate) patch.targetEndDate = next.targetEndDate
  if (next.dueDate !== current.dueDate) patch.dueDate = next.dueDate
  return patch
}

/** The date patch a drag produces from the item's current dates. */
export function scheduleDragPatch(current: ScheduleDates, drag: ScheduleDrag): SchedulePatch {
  const { days } = drag
  if (days === 0) return {}
  if (drag.mode === 'move') {
    if (drag.kind === 'milestone' && drag.from === 'due') {
      const dueDate = shift(current.dueDate, days)
      return dueDate ? changedOnly(current, { ...current, dueDate }) : {}
    }
    if (drag.kind === 'milestone' && drag.from === 'start') {
      const targetStartDate = shift(current.targetStartDate, days)
      return targetStartDate ? changedOnly(current, { ...current, targetStartDate }) : {}
    }
    if (drag.kind === 'milestone' && drag.from === 'end') {
      const targetEndDate = shift(current.targetEndDate, days)
      return targetEndDate ? changedOnly(current, { ...current, targetEndDate }) : {}
    }
    // A span body, or a milestone whose start and end are the same day, shifts its target window.
    const targetStartDate = shift(current.targetStartDate, days)
    const targetEndDate = shift(current.targetEndDate, days)
    return changedOnly(current, {
      ...current,
      targetStartDate: targetStartDate ?? current.targetStartDate,
      targetEndDate: targetEndDate ?? current.targetEndDate,
    })
  }
  if (drag.mode === 'resize-start') {
    const base = current.targetStartDate ?? current.targetEndDate
    if (!base) return {}
    let next = addScheduleDays(base, days)
    if (!next) return {}
    // Resizing through the other edge clamps to that edge instead of reversing the window.
    if (current.targetEndDate && next > current.targetEndDate) next = current.targetEndDate
    return changedOnly(current, { ...current, targetStartDate: next })
  }
  const base = current.targetEndDate ?? current.targetStartDate
  if (!base) return {}
  let next = addScheduleDays(base, days)
  if (!next) return {}
  if (current.targetStartDate && next < current.targetStartDate) next = current.targetStartDate
  return changedOnly(current, { ...current, targetEndDate: next })
}

/** Collapse a target window to a single day — the milestone convention, with no new field. */
export function milestoneSchedulePatch(current: ScheduleDates, fallbackDay: string): SchedulePatch {
  const day = current.targetStartDate ?? current.targetEndDate ?? (isIsoDay(fallbackDay) ? fallbackDay : undefined)
  if (!day || !isIsoDay(day)) return {}
  return changedOnly(current, { ...current, targetStartDate: day, targetEndDate: day })
}

/** Drop an unscheduled item onto a day: it becomes a one-day target (a milestone). */
export function dropSchedulePatch(day: string): SchedulePatch {
  return isIsoDay(day) ? { targetStartDate: day, targetEndDate: day } : {}
}

/** Clear the target window and the due promise — an explicit action, never a drag. */
export function clearSchedulePatch(current: ScheduleDates): SchedulePatch {
  return changedOnly(current, { targetStartDate: undefined, targetEndDate: undefined, dueDate: undefined })
}
