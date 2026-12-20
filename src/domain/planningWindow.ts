/**
 * The Planning view's window.
 *
 * Planning reads initiative delivery, which moves in four-week periods rather than days, so its
 * window is a count of those periods (or all recorded history), never weeks. Like the Flow
 * window it is view state — kept in the URL, never in the workspace — and lives in its own small
 * module so the store and URL can know its type without pulling the planning calculation into
 * the first download.
 */

/** The windows the Planning view offers, in four-week periods. */
export const PLANNING_WINDOWS = [6, 12, 24] as const

/** A number of four-week periods back, or every period the board has recorded. */
export type PlanningWindow = (typeof PLANNING_WINDOWS)[number] | 'all'

/** About a year of four-week periods, unless the reader says otherwise. */
export const DEFAULT_PLANNING_WINDOW: PlanningWindow = 12

/** Whether a string from a URL or a control is a window this build understands. */
export function isPlanningWindow(value: unknown): value is PlanningWindow {
  if (value === 'all') return true
  return typeof value === 'number' && (PLANNING_WINDOWS as readonly number[]).includes(value)
}

/** A window as a URL parameter: `6`, `12`, `24`, `all`. */
export const planningWindowParam = (window: PlanningWindow): string => String(window)
