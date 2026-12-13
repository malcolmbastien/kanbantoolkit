import type { ExitCriterion, Item, Lane, LaneKind } from './types'

/** The ceilings the store and the server both keep. */
export const MAX_CRITERIA_CHECKS = 500
export const MAX_EXIT_CRITERIA = 50
export const MAX_CRITERION_TEXT = 2_000

/** The two kinds a cell can be, and nothing else. */
export const LANE_KINDS: readonly LaneKind[] = ['queue', 'activity']

/**
 * A copy of a cell with criteria of its own: same texts, new ids. A tick points at a criterion id and
 * belongs to one cell, so a copied cell must not share ids with its source. Returns the lane as it
 * is when it lists none.
 */
export function withFreshCriterionIds<T extends { exitCriteria?: ExitCriterion[] }>(lane: T, uid: () => string): T {
  if (!lane.exitCriteria) return lane
  return { ...lane, exitCriteria: lane.exitCriteria.map((criterion) => ({ ...criterion, id: uid() })) }
}

/** What a cell asks of a card before it leaves: the cell's own list, empty when it has none. */
export function criteriaOf(lane: Lane | undefined): ExitCriterion[] {
  return lane?.exitCriteria ?? []
}

/**
 * The criteria of this cell the card has not ticked yet. A tick belongs to the card and stays when
 * it leaves, so a tick for a criterion of another cell is simply not asked about here.
 */
export function openCriteria(item: Item, lane: Lane | undefined): ExitCriterion[] {
  const ticked = new Set((item.criteriaChecks ?? []).map((check) => check.criterionId))
  return criteriaOf(lane).filter((criterion) => !ticked.has(criterion.id))
}

/**
 * Ticks a criterion, or unticks it when it is ticked already. One check per criterion; the last
 * untick leaves the card without the field rather than with an empty list.
 */
export function toggleCriterion(item: Item, criterionId: string, at: number, by?: string): Item {
  const checks = item.criteriaChecks ?? []
  if (checks.some((check) => check.criterionId === criterionId)) {
    const rest = checks.filter((check) => check.criterionId !== criterionId)
    const { criteriaChecks: _gone, ...bare } = item
    return rest.length > 0 ? { ...item, criteriaChecks: rest } : bare
  }
  if (checks.length >= MAX_CRITERIA_CHECKS) return item
  return { ...item, criteriaChecks: [...checks, by === undefined ? { criterionId, at } : { criterionId, at, by }] }
}
