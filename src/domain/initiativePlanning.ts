/**
 * Initiative planning: historical delivery of outcomes, and what that history says about the
 * next quarter.
 *
 * Initiatives are slower than cards, so this reading is deliberately lighter than Flow. It uses
 * the same recorded moves and the same fixed stages — no new field, snapshot or estimate — and
 * only two clocks:
 *
 * - **Commitment** is the first time any leaf below the initiative leaves Backlog. An initiative
 *   with nothing below it is its own leaf, so it is committed when its own cell leaves Backlog.
 * - **Delivery** is when the last leaf below it reaches Done. An archived completed initiative is
 *   still a delivery, and its work stays in the sample; a discarded initiative is not.
 *
 * Its forecasts are Monte Carlo over how many initiatives the board delivered in each four-week
 * period. A slower cadence needs a coarser grain and a smaller minimum sample than a card flow:
 * four periods and three delivered initiatives is enough to answer, and anything thinner says so.
 */

import {
  decompositionChildren,
  isDiscarded,
  rollupOf,
  stageOf,
  type Graph,
} from './derive'
import { effectiveStage, isDeliveryWorkStage } from './lanes'
import {
  committedAt,
  flowRecordFromMoves,
  mulberry32,
  sampleStats,
  WEEK_MS,
  type Range,
  type SampleStats,
  type StageMove,
} from './metrics'
import type { PlanningWindow } from './planningWindow'
import type { IssueType, Item, Stage } from './types'

const DAY_MS = 86_400_000

/** The grain of the Planning view: four weeks, matching the cadence of initiative delivery. */
export const PLANNING_PERIOD_MS = 4 * WEEK_MS
export const PLANNING_PERIOD_WEEKS = 4
/** The longest all-history axis: two years of four-week periods. */
export const MAX_ALL_PLANNING_PERIODS = 26
/** The least history a forecast is allowed to stand on. */
export const MIN_PLANNING_PERIODS = 4
export const MIN_PLANNING_DELIVERED = 3
/** Fixed so the same board and window give the same answer twice. */
export const PLANNING_TRIALS = 5_000

/** One top-level initiative the board can read — live or archived — as planning counts it. */
export interface InitiativePlanRecord {
  id: string
  title: string
  /** The initiative's category, when it carries one — kept so a reading can group or filter by it. */
  categoryId?: string
  createdAt: number
  committedAt?: number
  /** False while the move history has not arrived; true once it can be read or is absent. */
  commitmentKnown: boolean
  completedAt?: number
  delivered: boolean
  archived?: boolean
  archivedAt?: number
  /** The derived section now: a live initiative's stage, or Done for a delivered one. */
  stage: Stage
  percent: number
  leaves: number
  done: number
}

/**
 * The board's top-level initiatives, archived ones included.
 *
 * A board's own initiatives flow carries the population. Only the roots within that population
 * count as delivery units: an initiative nested below another on the same board is part of its
 * parent's outcome, while an initiative whose parent sits on another board is this board's own
 * unit. Archived completed initiatives remain in the population so history survives filing.
 */
export function planningInitiatives(graph: Graph, boardId: string, issueTypes: IssueType[]): Item[] {
  const initiativeTypeId = issueTypes.find((type) => type.name === 'Initiative')?.id
  const placed: Item[] = []
  const seen = new Set<string>()
  for (const placement of graph.placements) {
    if (placement.boardId !== boardId || seen.has(placement.itemId)) continue
    if (!isDeliveryWorkStage(effectiveStage(graph.lanes, placement.laneId))) continue
    const item = graph.items.find((candidate) => candidate.id === placement.itemId)
    if (!item) continue
    const isInitiative = initiativeTypeId
      ? item.typeId === initiativeTypeId
      : decompositionChildren(item.id, graph.edges).length > 0
    if (!isInitiative) continue
    seen.add(item.id)
    placed.push(item)
  }
  const population = new Set(placed.map((item) => item.id))
  const parentOf = new Map<string, string>()
  for (const edge of graph.edges) {
    if (edge.kind === 'decomposition') parentOf.set(edge.to, edge.from)
  }
  return placed.filter((item) => {
    const parent = parentOf.get(item.id)
    return parent === undefined || !population.has(parent)
  })
}

/**
 * The leaves that count toward an initiative's delivery, excluding discarded branches.
 *
 * Unlike `progressLeaves` for an archived owner, this keeps the live rule for every initiative:
 * a discarded branch was thrown away and does not sit in the denominator forever. A root with no
 * children has no leaves here — it is its own unit and is read from its placement.
 */
export function planningLeaves(id: string, graph: Graph): Item[] {
  const itemOf = new Map(graph.items.map((item) => [item.id, item] as const))
  const out: Item[] = []
  const walk = (nodeId: string, root: boolean) => {
    const item = itemOf.get(nodeId)
    if (!item) return
    if (!root && isDiscarded(item, graph)) return
    const kids = decompositionChildren(nodeId, graph.edges)
    if (kids.length === 0) {
      if (!root) {
        const stage = stageOf(item.id, graph)
        if (!stage || isDeliveryWorkStage(stage)) out.push(item)
      }
      return
    }
    for (const kid of kids) walk(kid, false)
  }
  walk(id, true)
  return out
}

/** When one leaf finished: a card's Done stamp, or the arrival of a finished no-work initiative. */
function leafFinishedAt(leaf: Item, graph: Graph): number | undefined {
  if (stageOf(leaf.id, graph) !== 'done') return undefined
  if (typeof leaf.resolvedAt === 'number') return leaf.resolvedAt
  const placement = graph.placements.find((entry) => entry.itemId === leaf.id)
  return placement?.laneEnteredAt
}

/** When a leaf was first committed, from its recorded moves. Absent when it never left Backlog. */
function leafCommittedAt(
  item: Item,
  graph: Graph,
  moves: ReadonlyMap<string, readonly StageMove[]>,
  currentStage = stageOf(item.id, graph),
): number | undefined {
  const record = flowRecordFromMoves(item, currentStage, [...(moves.get(item.id) ?? [])])
  return committedAt(record)
}

/**
 * One initiative as planning reads it.
 *
 * `moves` absent means the move history has not been loaded yet: delivery and completion dates
 * still come from the work's own Done stamps, while commitment is marked unknown rather than
 * guessed. A map with no entry for an item is "no recorded moves", which is a real answer.
 */
export function planningRecord(
  root: Item,
  graph: Graph,
  boardId: string,
  moves: ReadonlyMap<string, readonly StageMove[]> | undefined,
): InitiativePlanRecord {
  const hasLeaves = decompositionChildren(root.id, graph.edges).length > 0
  const leaves = hasLeaves ? planningLeaves(root.id, graph) : []
  const roll = hasLeaves ? rollupOf(root.id, graph) : undefined
  const placement =
    graph.placements.find((entry) => entry.itemId === root.id && entry.boardId === boardId) ??
    graph.placements.find((entry) => entry.itemId === root.id)
  const rootStage: Stage = hasLeaves
    ? (roll!.bucket as Stage)
    : ((placement ? effectiveStage(graph.lanes, placement.laneId) : undefined) ??
      stageOf(root.id, graph) ??
      'backlog')
  const archived = root.archived === true
  const delivered = archived ? !isDiscarded(root, graph) : rootStage === 'done'

  let completedAt: number | undefined
  if (delivered) {
    if (hasLeaves) {
      if (leaves.length > 0) {
        const times = leaves.map((leaf) => leafFinishedAt(leaf, graph))
        if (times.every((time): time is number => time !== undefined)) completedAt = Math.max(...times)
      }
    } else {
      completedAt = typeof root.resolvedAt === 'number' ? root.resolvedAt : placement?.laneEnteredAt
    }
  }

  let committedAtValue: number | undefined
  if (moves !== undefined) {
    if (hasLeaves) {
      const times = leaves.flatMap((leaf) => {
        const time = leafCommittedAt(leaf, graph, moves)
        return time === undefined ? [] : [time]
      })
      committedAtValue = times.length > 0 ? Math.min(...times) : undefined
    } else {
      committedAtValue = leafCommittedAt(root, graph, moves, rootStage)
    }
  }

  return {
    id: root.id,
    title: root.title,
    ...(root.initiativeCategoryId ? { categoryId: root.initiativeCategoryId } : {}),
    createdAt: root.createdAt,
    ...(committedAtValue === undefined ? {} : { committedAt: committedAtValue }),
    commitmentKnown: moves !== undefined,
    ...(completedAt === undefined ? {} : { completedAt }),
    delivered,
    ...(root.archived ? { archived: true } : {}),
    ...(root.archivedAt === undefined ? {} : { archivedAt: root.archivedAt }),
    stage: delivered && archived ? 'done' : rootStage,
    percent: hasLeaves ? roll!.percent : rootStage === 'done' ? 100 : 0,
    leaves: hasLeaves ? roll!.total : 0,
    done: hasLeaves ? roll!.done : 0,
  }
}

/** Build planning records for the given initiative roots. */
export function planningRecords(
  roots: readonly Item[],
  graph: Graph,
  boardId: string,
  moves: ReadonlyMap<string, readonly StageMove[]> | undefined,
): InitiativePlanRecord[] {
  return roots.map((root) => planningRecord(root, graph, boardId, moves))
}

/** The start of the selected history window, or `undefined` for every recorded period. */
export function planningWindowStart(window: PlanningWindow, now: number): number | undefined {
  return window === 'all' ? undefined : now - window * PLANNING_PERIOD_MS
}

/** Fixed four-week boundaries ending at `now`, oldest first. */
export function planningBucketsForCount(count: number, now: number): number[] {
  const periods = Math.max(1, count)
  return Array.from({ length: periods }, (_, index) => now - (periods - 1 - index) * PLANNING_PERIOD_MS)
}

/**
 * The period boundaries a reading draws: the chosen number of periods, or all recorded history
 * capped at two years so a long-lived board stays readable.
 */
export function planningBuckets(
  window: PlanningWindow,
  records: readonly InitiativePlanRecord[],
  now: number,
): number[] {
  if (window !== 'all') return planningBucketsForCount(window, now)
  const earliest = records.reduce(
    (oldest, record) => Math.min(oldest, record.createdAt, record.completedAt ?? Number.POSITIVE_INFINITY),
    now,
  )
  const periods = Math.max(1, Math.min(MAX_ALL_PLANNING_PERIODS, Math.ceil((now - earliest) / PLANNING_PERIOD_MS)))
  return planningBucketsForCount(periods, now)
}

/** Delivered initiatives in the window, with a known completion date. */
export function planningDelivered(
  records: readonly InitiativePlanRecord[],
  since?: number,
): InitiativePlanRecord[] {
  return records.filter(
    (record) =>
      record.delivered && record.completedAt !== undefined && (since === undefined || record.completedAt > since),
  )
}

/** Commitment to delivery in days, for delivered initiatives whose two clocks are known. */
export function planningDeliveryTimes(
  records: readonly InitiativePlanRecord[],
  since?: number,
): number[] {
  return planningDelivered(records, since).flatMap((record) => {
    if (record.committedAt === undefined || record.completedAt === undefined) return []
    const days = (record.completedAt - record.committedAt) / DAY_MS
    return days >= 0 ? [days] : []
  })
}

/** The median, p85 and p95 delivery time of the delivered sample, with its count. */
export function planningDeliveryStats(
  records: readonly InitiativePlanRecord[],
  since?: number,
): SampleStats {
  return sampleStats(planningDeliveryTimes(records, since))
}

/** Delivered initiatives whose delivery falls in each four-week period. */
export function planningThroughput(
  records: readonly InitiativePlanRecord[],
  buckets: readonly number[],
): number[] {
  return buckets.map(
    (boundary) =>
      records.filter(
        (record) =>
          record.delivered &&
          record.completedAt !== undefined &&
          record.completedAt > boundary - PLANNING_PERIOD_MS &&
          record.completedAt <= boundary,
      ).length,
  )
}

/** Delivered initiatives in a single period, for the chart's kind segments. */
export function planningPeriodDelivered(
  records: readonly InitiativePlanRecord[],
  boundary: number,
): InitiativePlanRecord[] {
  return records.filter(
    (record) =>
      record.delivered &&
      record.completedAt !== undefined &&
      record.completedAt > boundary - PLANNING_PERIOD_MS &&
      record.completedAt <= boundary,
  )
}

export type PlanningRefusalReason = 'no-scope' | 'no-throughput' | 'thin-history'

/**
 * When every initiative in the open scope is likely to be done.
 *
 * Each trial draws a four-week period's historical delivery count with replacement and consumes
 * the open scope until it reaches zero. Exactly the scope-based model Flow uses, with the grain
 * and minimums initiative delivery can support.
 */
export type InitiativeWhenForecast =
  | {
      ok: true
      remaining: number
      trials: number
      sampledPeriods: number
      delivered: number
      periods: Range
      dates: Range
    }
  | {
      ok: false
      reason: PlanningRefusalReason
      remaining: number
      delivered: number
      periods: number
    }

export function forecastInitiativesWhen(
  remaining: number,
  periodThroughput: readonly number[],
  now: number,
  options: { trials?: number; seed?: number } = {},
): InitiativeWhenForecast {
  const sampledPeriods = periodThroughput.length
  const delivered = periodThroughput.reduce((sum, count) => sum + count, 0)
  const refusal = (reason: PlanningRefusalReason): InitiativeWhenForecast => ({
    ok: false,
    reason,
    remaining,
    delivered,
    periods: sampledPeriods,
  })
  if (remaining <= 0) return refusal('no-scope')
  if (sampledPeriods === 0 || delivered === 0) return refusal('no-throughput')
  if (sampledPeriods < MIN_PLANNING_PERIODS || delivered < MIN_PLANNING_DELIVERED) return refusal('thin-history')

  const trials = options.trials ?? PLANNING_TRIALS
  const random = mulberry32(options.seed ?? 1)
  const outcomes: number[] = []
  for (let trial = 0; trial < trials; trial += 1) {
    let left = remaining
    let periods = 0
    while (left > 0 && periods < 520) {
      left -= periodThroughput[Math.floor(random() * sampledPeriods)]
      periods += 1
    }
    outcomes.push(periods)
  }
  const stats = sampleStats(outcomes)
  const periods: Range = { p50: stats.p50, p85: stats.p85, p95: stats.p95 }
  const dates: Range = {
    p50: stats.p50 !== undefined ? now + stats.p50 * PLANNING_PERIOD_MS : undefined,
    p85: stats.p85 !== undefined ? now + stats.p85 * PLANNING_PERIOD_MS : undefined,
    p95: stats.p95 !== undefined ? now + stats.p95 * PLANNING_PERIOD_MS : undefined,
  }
  return { ok: true, remaining, trials, sampledPeriods, delivered, periods, dates }
}

/** The count reached with at least `share` confidence in a sorted distribution of counts. */
function atLeastWithConfidence(sorted: readonly number[], share: number): number {
  if (sorted.length === 0) return 0
  const index = Math.min(sorted.length - 1, Math.max(0, Math.floor((1 - share) * sorted.length)))
  return sorted[index]
}

/**
 * How many initiatives the board can deliver by a date, at 50%, 85% and 95% confidence.
 *
 * Each trial adds one sampled delivery count per full four-week period until the date. A partial
 * final period is drawn as a whole sampled period with probability equal to its share of a period,
 * so the expected answer tracks the time available without pretending deliveries land daily.
 * The same trials also answer the chance of delivering at least a planned number.
 */
export type InitiativeCapacityForecast =
  | {
      ok: true
      planned: number
      share: number
      trials: number
      sampledPeriods: number
      delivered: number
      horizonPeriods: number
      mean: number
      atLeastCount: { p50: number; p85: number; p95: number }
    }
  | {
      ok: false
      reason: PlanningRefusalReason | 'past-date'
      delivered: number
      periods: number
    }

export function forecastInitiativeCapacity(
  periodThroughput: readonly number[],
  now: number,
  until: number,
  options: { planned?: number; trials?: number; seed?: number } = {},
): InitiativeCapacityForecast {
  const sampledPeriods = periodThroughput.length
  const delivered = periodThroughput.reduce((sum, count) => sum + count, 0)
  const elapsed = until - now
  const horizon = elapsed / PLANNING_PERIOD_MS
  const refusal = (reason: PlanningRefusalReason | 'past-date'): InitiativeCapacityForecast => ({
    ok: false,
    reason,
    delivered,
    periods: sampledPeriods,
  })
  if (!Number.isFinite(until) || elapsed <= 0) return refusal('past-date')
  if (sampledPeriods === 0 || delivered === 0) return refusal('no-throughput')
  if (sampledPeriods < MIN_PLANNING_PERIODS || delivered < MIN_PLANNING_DELIVERED) return refusal('thin-history')

  const trials = options.trials ?? PLANNING_TRIALS
  const random = mulberry32(options.seed ?? 1)
  const fullPeriods = Math.floor(horizon)
  const partial = horizon - fullPeriods
  const planned = Math.max(0, Math.floor(options.planned ?? 1))
  const outcomes: number[] = []
  for (let trial = 0; trial < trials; trial += 1) {
    let count = 0
    for (let period = 0; period < fullPeriods; period += 1) {
      count += periodThroughput[Math.floor(random() * sampledPeriods)]
    }
    if (partial > 0 && random() < partial) {
      count += periodThroughput[Math.floor(random() * sampledPeriods)]
    }
    outcomes.push(count)
  }
  const sorted = [...outcomes].sort((a, b) => a - b)
  const share = planned <= 0 ? 1 : outcomes.filter((count) => count >= planned).length / trials
  return {
    ok: true,
    planned,
    share,
    trials,
    sampledPeriods,
    delivered,
    horizonPeriods: horizon,
    mean: outcomes.reduce((sum, count) => sum + count, 0) / trials,
    atLeastCount: {
      p50: atLeastWithConfidence(sorted, 0.5),
      p85: atLeastWithConfidence(sorted, 0.85),
      p95: atLeastWithConfidence(sorted, 0.95),
    },
  }
}

export type InitiativeFinish =
  | { state: 'uncommitted' }
  | { state: 'unknown' }
  | { state: 'no-history' }
  | { state: 'past-p85'; p50: number; p85: number }
  | { state: 'past-p50'; p50: number; p85: number }
  | { state: 'expected'; p50: number; p85: number }

/**
 * What the historical sample says about one open initiative's finish.
 *
 * This is a reference, not a per-item simulation: the initiative's first commitment plus the
 * sample's median and p85 delivery times. An initiative already past a mark says so rather than
 * moving a date into the future. An uncommitted initiative has no clock to read.
 */
export function likelyInitiativeFinish(
  record: InitiativePlanRecord,
  delivery: SampleStats,
  now: number,
): InitiativeFinish {
  if (!record.commitmentKnown) return { state: 'unknown' }
  if (record.committedAt === undefined) return { state: 'uncommitted' }
  if (delivery.n === 0 || delivery.p50 === undefined || delivery.p85 === undefined) {
    return { state: 'no-history' }
  }
  const p50 = record.committedAt + delivery.p50 * DAY_MS
  const p85 = record.committedAt + delivery.p85 * DAY_MS
  if (now > p85) return { state: 'past-p85', p50, p85 }
  if (now > p50) return { state: 'past-p50', p50, p85 }
  return { state: 'expected', p50, p85 }
}

/** The last day of the next calendar quarter after `now`, as the ISO day the date input takes. */
export function nextQuarterEnd(now: number): string {
  const date = new Date(now)
  const quarter = Math.floor(date.getMonth() / 3)
  const start = new Date(date.getFullYear(), (quarter + 1) * 3, 1)
  const end = new Date(start.getFullYear(), start.getMonth() + 3, 0)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`
}
