import { movesBackward } from './lanes'
import type { ExitCriterion, Item, Lane, Placement } from './types'

/** The ceilings the store and the server both keep. */
export const MAX_CRITERIA_CHECKS = 500
export const MAX_EXIT_CRITERIA = 50
export const MAX_CRITERION_TEXT = 2_000

/**
 * A copy of a cell with criteria of its own: same texts, new ids. A tick points at a criterion id and
 * belongs to one cell, so a copied cell must not share ids with its source. Returns the lane as it
 * is when it lists none.
 */
export function withFreshCriterionIds<T extends { exitCriteria?: ExitCriterion[] }>(lane: T, uid: () => string): T {
  if (!lane.exitCriteria) return lane
  return { ...lane, exitCriteria: lane.exitCriteria.map((criterion) => ({ ...criterion, id: uid() })) }
}

/**
 * The criteria a cell asks of a card before it leaves: the cell's own list plus every ancestor's,
 * root first, with duplicate ids read once. A parent lane's criteria therefore reach each child
 * cell without being copied into it. A lane with no ancestors or criteria is empty.
 */
export function criteriaOf(lanes: readonly Lane[], laneId: string | undefined): ExitCriterion[] {
  if (!laneId) return []
  const chain: Lane[] = []
  let cur = lanes.find((lane) => lane.id === laneId)
  let hops = 0
  while (cur && hops < 20) {
    chain.unshift(cur)
    cur = cur.parentId ? lanes.find((lane) => lane.id === cur!.parentId) : undefined
    hops += 1
  }
  const seen = new Set<string>()
  const out: ExitCriterion[] = []
  for (const lane of chain) {
    for (const criterion of lane.exitCriteria ?? []) {
      if (seen.has(criterion.id)) continue
      seen.add(criterion.id)
      out.push(criterion)
    }
  }
  return out
}

/**
 * The criteria of this cell the card has not ticked yet. A tick belongs to the card and stays when
 * it leaves, so a tick for a criterion of another cell is simply not asked about here.
 */
export function openCriteria(item: Item, lanes: readonly Lane[], laneId: string | undefined): ExitCriterion[] {
  const ticked = new Set((item.criteriaChecks ?? []).map((check) => check.criterionId))
  return criteriaOf(lanes, laneId).filter((criterion) => !ticked.has(criterion.id))
}

/** One criterion of the cell as a card currently reads it: its words and whether it is ticked. */
export interface CriterionState {
  id: string
  text: string
  done: boolean
}

/** A cell's effective criteria in order, each with this card's tick state. */
export function criteriaStates(item: Item, lanes: readonly Lane[], laneId: string | undefined): CriterionState[] {
  const ticked = new Set((item.criteriaChecks ?? []).map((check) => check.criterionId))
  return criteriaOf(lanes, laneId).map((criterion) => ({ ...criterion, done: ticked.has(criterion.id) }))
}

/** How many of a cell's criteria the card has ticked, out of how many the cell lists. */
export interface CriteriaProgress {
  done: number
  total: number
}

/** A card's progress through the effective exit criteria of the cell it sits in. None is 0/0. */
export function criteriaProgress(item: Item, lanes: readonly Lane[], laneId: string | undefined): CriteriaProgress {
  const states = criteriaStates(item, lanes, laneId)
  return { done: states.filter((criterion) => criterion.done).length, total: states.length }
}

/** The words of a criterion any lane still lists — a history note names it, never its id. */
export function criterionTextOf(lanes: readonly Lane[], criterionId: string): string | undefined {
  for (const lane of lanes) {
    const found = lane.exitCriteria?.find((criterion) => criterion.id === criterionId)
    if (found) return found.text
  }
  return undefined
}

/** Why a card may not move forward out of a cell yet: the cell, the unticked count, and the sentence. */
export interface ExitCriteriaBlock {
  laneId: string
  laneName: string
  remaining: number
  message: string
}

/**
 * The gate a card meets on its way forward out of a cell: its current cell's criteria, every one
 * ticked. A cell with no criteria, a card with all of them ticked, and a card with no cell all pass.
 */
export function exitCriteriaBlock(
  item: Item,
  lanes: readonly Lane[],
  laneId: string | undefined,
): ExitCriteriaBlock | undefined {
  if (!laneId) return undefined
  const lane = lanes.find((entry) => entry.id === laneId)
  if (!lane) return undefined
  const open = openCriteria(item, lanes, laneId)
  if (open.length === 0) return undefined
  const laneName = lane.name || 'that cell'
  return {
    laneId: lane.id,
    laneName,
    remaining: open.length,
    message: `${laneName} has ${open.length} unticked exit criteri${open.length === 1 ? 'on' : 'a'}.`,
  }
}

/**
 * The drag-time reading of the same gate `moveCard` applies: the first carried card that would
 * move forward out of its cell while a criterion is unticked. Repositioning a card within its own
 * cell and moving it backwards are no refusal, and a group is judged whole — one blocked card
 * blocks the drop.
 */
export function exitCriteriaMoveBlock(
  items: readonly Item[],
  placements: readonly Placement[],
  lanes: readonly Lane[],
  boardId: string,
  itemIds: readonly string[],
  targetLaneId: string,
): ExitCriteriaBlock | undefined {
  for (const id of itemIds) {
    const placement = placements.find((p) => p.itemId === id && p.boardId === boardId)
    if (!placement || placement.laneId === targetLaneId) continue
    if (movesBackward(lanes, placement.laneId, targetLaneId)) continue
    const item = items.find((i) => i.id === id)
    if (!item) continue
    const blocked = exitCriteriaBlock(item, lanes, placement.laneId)
    if (blocked) return blocked
  }
  return undefined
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
