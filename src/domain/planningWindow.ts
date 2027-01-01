/**
 * The Planning view's history window in calendar months.
 *
 * Initiative delivery is slow enough that days and weeks make a noisy history; calendar months
 * are readable and familiar without exposing an artificial bucket size. The window is view state
 * — kept in the URL, never in the workspace — so it lives in its own small module without pulling
 * the planning calculations into the first download.
 */

/** The windows the Planning view offers, in calendar months. */
export const PLANNING_WINDOWS = [6, 12, 24] as const

/** A number of calendar months back, or all recorded history. */
export type PlanningWindow = (typeof PLANNING_WINDOWS)[number] | 'all'

/** About a year of history, unless the reader says otherwise. */
export const DEFAULT_PLANNING_WINDOW: PlanningWindow = 12

/** Whether a string from a URL or a control is a window this build understands. */
export function isPlanningWindow(value: unknown): value is PlanningWindow {
  if (value === 'all') return true
  return typeof value === 'number' && (PLANNING_WINDOWS as readonly number[]).includes(value)
}

/** A window as a URL parameter: `12`, `6`, `all`. */
export const planningWindowParam = (window: PlanningWindow): string => String(window)
