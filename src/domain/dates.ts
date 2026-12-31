/**
 * The calendar primitives a due date is read through.
 *
 * Dependency-free on purpose: both the board filters and the due-date derivations need these,
 * and neither should import the other's higher-level rules to find out what "today" or "within a
 * week" means. A type-only import is erased; there is no runtime dependency here.
 */

import type { Item, Placement } from './types'

/** The supported planning range. Dates outside it are not schedulable days. */
export const MIN_SUPPORTED_DAY = '1900-01-01'
export const MAX_SUPPORTED_DAY = '2100-12-31'

/** Parse an ISO 'YYYY-MM-DD' as a local date so it doesn't shift a day. */
export function parseDay(iso?: string): Date | undefined {
  return isIsoDay(iso) ? new Date(`${iso}T00:00:00`) : undefined
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

/**
 * Whether a value is a real, supported calendar day written as `YYYY-MM-DD`. Extremes such as a
 * year 9999 plan would make the timeline Axis span millions of days, so they are refused like any
 * other impossible date.
 */
export function isIsoDay(value: string | undefined): value is string {
  if (!value || !ISO_DAY.test(value)) return false
  if (value < MIN_SUPPORTED_DAY || value > MAX_SUPPORTED_DAY) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

/**
 * Whether a planned window runs backwards — a target start after its target end.
 *
 * A missing side leaves the window open-ended (a single planned start or finish is valid), while
 * both dates on the same day are a one-day plan. Only two real days can be reversed.
 */
export function targetWindowReversed(start: string | undefined, end: string | undefined): boolean {
  return Boolean(start && end && isIsoDay(start) && isIsoDay(end) && start > end)
}

/**
 * How long a card has sat in the lane it is in, in whole days — or undefined when the
 * placement predates the stamp, since an unknown age is not the same as no age.
 */
export function ageDays(placement: Placement | undefined, now = Date.now()): number | undefined {
  if (!placement?.laneEnteredAt) return undefined
  return Math.floor((now - placement.laneEnteredAt) / 86_400_000)
}

/** How many whole days ago a card was created — or undefined when it carries no usable stamp. */
export function createdAgeDays(item: Pick<Item, 'createdAt'>, now = Date.now()): number | undefined {
  if (!Number.isFinite(item.createdAt)) return undefined
  return Math.floor((now - item.createdAt) / 86_400_000)
}

type UpdateStamps = Pick<Item, 'updatedAt' | 'createdAt' | 'log' | 'resolvedAt' | 'archivedAt'>

/**
 * When an item last changed. The stored stamp wins when present; a card written before the record
 * existed reads its newest history entry, resolution, filing or creation day — never a guess.
 */
export function lastUpdatedAt(item: UpdateStamps): number | undefined {
  if (item.updatedAt !== undefined) return Number.isFinite(item.updatedAt) ? item.updatedAt : undefined
  let latest: number | undefined
  const consider = (at: unknown) => {
    if (typeof at === 'number' && Number.isFinite(at)) latest = latest === undefined ? at : Math.max(latest, at)
  }
  consider(item.createdAt)
  for (const entry of item.log ?? []) consider(entry.at)
  consider(item.resolvedAt)
  consider(item.archivedAt)
  return latest
}

/** How many whole days ago a card was last changed — or undefined when no stamp is usable. */
export function updatedAgeDays(item: UpdateStamps, now = Date.now()): number | undefined {
  const at = lastUpdatedAt(item)
  if (at === undefined) return undefined
  return Math.floor((now - at) / 86_400_000)
}

/**
 * A card is overdue when the day it is due is in the past and it isn't resolved.
 *
 * The due date, not the target window: the window is the plan a management surface reads, and the
 * due date is the promise a reader is held to. A card with no promise has not broken one, however
 * long its target window has been over.
 */
export function isOverdue(item: Item, resolved: boolean, now = Date.now()): boolean {
  if (resolved) return false
  const t = parseDay(item.dueDate)
  return Boolean(t && t.getTime() < now)
}

/** How far ahead "due soon" reaches, counted in days including today: a week. */
export const DUE_SOON_DAYS = 7

/**
 * The staleness threshold, in days — the point where a card stops staying quiet about how
 * long it has sat still. One constant for the card's aging cue and the dashboard's oldest
 * numbers, so every surface speaks at the same moment. Fourteen days gives a card one sprint
 * to move lanes before the board calls it stale.
 */
export const STALE_AFTER_DAYS = 14

/** A card is due soon when the day it is due falls within the next week and it isn't resolved. */
export function isDueSoon(item: Item, resolved: boolean, now = Date.now()): boolean {
  if (resolved) return false
  const t = parseDay(item.dueDate)
  if (!t) return false
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  const start = today.getTime()
  // Counting today itself: a due date today+DUE_SOON_DAYS-1 is in, and even today+
  // DUE_SOON_DAYS is not — the window is the next seven days, not one past them.
  return t.getTime() >= start && t.getTime() < start + DUE_SOON_DAYS * 86_400_000
}
