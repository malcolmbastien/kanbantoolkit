/**
 * The Planning view's sections.
 *
 * Planning answers three connected questions: what to commit to and whether it fits (Plan), which
 * open initiative needs attention (Open initiatives), and what the board has actually delivered
 * (History). The chosen section is view state and part of the URL, like the window and category.
 */

export const PLANNING_SECTIONS = ['plan', 'open', 'history'] as const
export type PlanningSection = (typeof PLANNING_SECTIONS)[number]
export const DEFAULT_PLANNING_SECTION: PlanningSection = 'plan'

export function isPlanningSection(value: unknown): value is PlanningSection {
  return typeof value === 'string' && (PLANNING_SECTIONS as readonly string[]).includes(value)
}
