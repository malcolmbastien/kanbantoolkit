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
 * Its forecasts are lead-time Monte Carlo: each open initiative draws a remaining delivery time
 * from the board's delivered-initiative duration sample, conditioned on the time it has already
 * spent since commitment. There are no throughput-period buckets; three delivered initiatives are
 * enough of a duration sample to answer, and anything thinner says so.
 */

import {
  decompositionChildren,
  isDiscarded,
  rollupOf,
  stageOf,
  type Graph,
} from './derive'
import { isIsoDay, parseDay } from './dates'
import { effectiveStage, isDeliveryWorkStage } from './lanes'
import {
  committedAt,
  flowRecordFromMoves,
  median,
  mulberry32,
  percentile,
  sampleStats,
  type Range,
  type SampleStats,
  type StageMove,
} from './metrics'
import type { PlanningWindow } from './planningWindow'
import type { IssueType, Item, Stage } from './types'

const DAY_MS = 86_400_000

/** The longest all-history chart axis: two years of calendar months. */
export const MAX_ALL_PLANNING_MONTHS = 24
/** The least delivered-sample size a forecast is allowed to stand on. */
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
  /** The dates a planner set on the initiative itself; planning reads them as the target. */
  targetStartDate?: string
  targetEndDate?: string
  dueDate?: string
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
    ...(root.targetStartDate ? { targetStartDate: root.targetStartDate } : {}),
    ...(root.targetEndDate ? { targetEndDate: root.targetEndDate } : {}),
    ...(root.dueDate ? { dueDate: root.dueDate } : {}),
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

function startOfMonth(at: number, offset = 0): number {
  const date = new Date(at)
  date.setDate(1)
  date.setHours(0, 0, 0, 0)
  date.setMonth(date.getMonth() + offset)
  return date.getTime()
}

function endOfMonth(at: number, offset = 0): number {
  return startOfMonth(at, offset + 1) - 1
}

/** The start of the selected history window in calendar months, or all history. */
export function planningWindowStart(window: PlanningWindow, now: number): number | undefined {
  return window === 'all' ? undefined : startOfMonth(now, -(window - 1))
}

/**
 * Calendar-month boundaries ending at `now`, oldest first. Previous months end at month end; the
 * current month is the partial boundary `now`. A bucket spans its own calendar month up to that
 * boundary.
 */
export function planningBucketsForCount(count: number, now: number): number[] {
  const months = Math.max(1, count)
  return Array.from({ length: months }, (_, index) => {
    const monthsAgo = months - 1 - index
    return monthsAgo === 0 ? now : endOfMonth(now, -monthsAgo)
  })
}

/**
 * The month boundaries a reading draws: the chosen number of calendar months, or all recorded
 * history capped at two years of months so a long-lived board stays readable.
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
  const earliestDate = new Date(earliest)
  const nowDate = new Date(now)
  const months =
    (nowDate.getFullYear() - earliestDate.getFullYear()) * 12 +
    (nowDate.getMonth() - earliestDate.getMonth()) +
    1
  return planningBucketsForCount(Math.max(1, Math.min(MAX_ALL_PLANNING_MONTHS, months)), now)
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

/** Delivered initiatives whose delivery falls in each calendar-month bucket. */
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
          record.completedAt > startOfMonth(boundary) &&
          record.completedAt <= boundary,
      ).length,
  )
}

/** Delivered initiatives in a single calendar-month bucket, for the chart's kind segments. */
export function planningMonthDelivered(
  records: readonly InitiativePlanRecord[],
  boundary: number,
): InitiativePlanRecord[] {
  return records.filter(
    (record) =>
      record.delivered &&
      record.completedAt !== undefined &&
      record.completedAt > startOfMonth(boundary) &&
      record.completedAt <= boundary,
  )
}

export type PlanningRefusalReason =
  | 'no-scope'
  | 'no-history'
  | 'thin-history'
  | 'unknown-commitment'

const refuseLeadTime = (
  records: readonly InitiativePlanRecord[],
  deliveryTimes: readonly number[],
): PlanningRefusalReason | undefined => {
  if (records.length === 0) return 'no-scope'
  if (records.some((record) => !record.commitmentKnown || record.committedAt === undefined)) {
    return 'unknown-commitment'
  }
  if (deliveryTimes.length === 0) return 'no-history'
  if (deliveryTimes.length < MIN_PLANNING_DELIVERED) return 'thin-history'
  return undefined
}

/**
 * Sample each open initiative's finish from delivered-initiative durations, conditioned on the
 * time it has already spent since commitment. Returns one finish-time array per record.
 */
function simulateLeadTimes(
  records: readonly InitiativePlanRecord[],
  deliveryTimes: readonly number[],
  now: number,
  trials: number,
  seed: number,
): { finishes: number[][]; pastHistory: boolean[] } {
  const sorted = [...deliveryTimes].filter((days) => Number.isFinite(days) && days >= 0).sort((a, b) => a - b)
  const fallback = sampleStats(sorted).p85 ?? Math.max(1, ...sorted)
  const candidatesByRecord = records.map((record) => {
    const elapsedDays = Math.max(0, (now - (record.committedAt ?? now)) / DAY_MS)
    return sorted.filter((days) => days > elapsedDays)
  })
  const random = mulberry32(seed)
  const finishes: number[][] = []
  // Build per-record arrays with their own elapsed-conditioned candidates.
  for (let index = 0; index < records.length; index += 1) {
    const record = records[index]
    const elapsedDays = Math.max(0, (now - (record.committedAt ?? now)) / DAY_MS)
    const candidates = candidatesByRecord[index]
    const array: number[] = []
    for (let trial = 0; trial < trials; trial += 1) {
      const remaining =
        candidates.length > 0
          ? candidates[Math.floor(random() * candidates.length)] - elapsedDays
          : Math.max(1, fallback)
      array.push(now + Math.max(0, remaining) * DAY_MS)
    }
    finishes[index] = array
  }
  return {
    finishes,
    pastHistory: candidatesByRecord.map((candidates) => candidates.length === 0),
  }
}

export interface InitiativeForecastOutcome {
  id: string
  title: string
  targetDate?: string
  /** Forecast finish timestamps for this initiative. */
  dates: Range
  /** Share of trials finishing on or before the planned target day, when it has one. */
  chanceByTarget?: number
  /** True when the initiative is already older than every recorded delivery. */
  pastHistory: boolean
}

/**
 * When every initiative in the open scope is likely to be done.
 *
 * Each trial draws a remaining delivery time for every open initiative from the delivered
 * initiative duration sample, conditioned on elapsed time since commitment, and takes the latest
 * finish as "all done". No throughput buckets are involved; an initiative already older than
 * every recorded delivery uses one p85 of extra tail and is marked `pastHistory`.
 */
export type InitiativeWhenForecast =
  | {
      ok: true
      remaining: number
      trials: number
      sampledDeliveries: number
      dates: Range
      outcomes: InitiativeForecastOutcome[]
    }
  | {
      ok: false
      reason: PlanningRefusalReason
      remaining: number
      sampledDeliveries: number
    }

export function forecastInitiativesWhen(
  records: readonly InitiativePlanRecord[],
  deliveryTimes: readonly number[],
  now: number,
  options: { trials?: number; seed?: number } = {},
): InitiativeWhenForecast {
  const remaining = records.length
  const sampledDeliveries = deliveryTimes.length
  const reason = refuseLeadTime(records, deliveryTimes)
  if (reason) return { ok: false, reason, remaining, sampledDeliveries }
  const trials = options.trials ?? PLANNING_TRIALS
  const { finishes, pastHistory } = simulateLeadTimes(records, deliveryTimes, now, trials, options.seed ?? 1)
  const allDone = Array.from({ length: trials }, (_, trial) => Math.max(...finishes.map((finish) => finish[trial])))
  const allStats = sampleStats(allDone)
  const outcomes = records.map((record, index) => {
    const stats = sampleStats(finishes[index])
    const targetAt = planningTargetAt(record)
    const chanceByTarget =
      targetAt === undefined
        ? undefined
        : finishes[index].filter((finish) => finish <= targetAt).length / trials
    return {
      id: record.id,
      title: record.title,
      ...(planningTargetDate(record) ? { targetDate: planningTargetDate(record) } : {}),
      dates: { p50: stats.p50, p85: stats.p85, p95: stats.p95 },
      ...(chanceByTarget === undefined ? {} : { chanceByTarget }),
      pastHistory: pastHistory[index],
    }
  })
  return {
    ok: true,
    remaining,
    trials,
    sampledDeliveries,
    dates: { p50: allStats.p50, p85: allStats.p85, p95: allStats.p95 },
    outcomes,
  }
}

/** The count reached with at least `share` confidence in a sorted distribution of counts. */
function atLeastWithConfidence(sorted: readonly number[], share: number): number {
  if (sorted.length === 0) return 0
  const index = Math.min(sorted.length - 1, Math.max(0, Math.floor((1 - share) * sorted.length)))
  return sorted[index]
}

/**
 * How many initiatives in the scope can be delivered by a date, at 50%, 85% and 95% confidence.
 *
 * Uses the same lead-time trials as the when forecast: each trial counts the selected open
 * initiatives whose sampled finish falls on or before the date.
 */
export type InitiativeCapacityForecast =
  | {
      ok: true
      planned: number
      share: number
      trials: number
      sampledDeliveries: number
      remaining: number
      horizonDays: number
      mean: number
      atLeastCount: { p50: number; p85: number; p95: number }
    }
  | {
      ok: false
      reason: PlanningRefusalReason | 'past-date'
      remaining: number
      sampledDeliveries: number
    }

export function forecastInitiativeCapacity(
  records: readonly InitiativePlanRecord[],
  deliveryTimes: readonly number[],
  now: number,
  until: number,
  options: { planned?: number; trials?: number; seed?: number } = {},
): InitiativeCapacityForecast {
  const remaining = records.length
  const sampledDeliveries = deliveryTimes.length
  const refusal = (reason: PlanningRefusalReason | 'past-date'): InitiativeCapacityForecast => ({
    ok: false,
    reason,
    remaining,
    sampledDeliveries,
  })
  if (!Number.isFinite(until) || until <= now) return refusal('past-date')
  const reason = refuseLeadTime(records, deliveryTimes)
  if (reason) return refusal(reason)
  const trials = options.trials ?? PLANNING_TRIALS
  const { finishes } = simulateLeadTimes(records, deliveryTimes, now, trials, options.seed ?? 1)
  const counts = Array.from({ length: trials }, (_, trial) =>
    finishes.reduce((sum, finish) => sum + (finish[trial] <= until ? 1 : 0), 0),
  )
  const sorted = [...counts].sort((a, b) => a - b)
  const planned = Math.max(0, Math.floor(options.planned ?? 1))
  return {
    ok: true,
    planned,
    share: planned <= 0 ? 1 : counts.filter((count) => count >= planned).length / trials,
    trials,
    sampledDeliveries,
    remaining,
    horizonDays: (until - now) / DAY_MS,
    mean: counts.reduce((sum, count) => sum + count, 0) / trials,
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

/** The day an initiative is planned for: its target end, else its due date. */
export function planningTargetDate(record: InitiativePlanRecord): string | undefined {
  if (record.targetEndDate && isIsoDay(record.targetEndDate)) return record.targetEndDate
  if (record.dueDate && isIsoDay(record.dueDate)) return record.dueDate
  return undefined
}

/** A planned day as a mid-day instant, so a date on today's calendar is not already past. */
export function planningTargetAt(record: InitiativePlanRecord): number | undefined {
  const date = parseDay(planningTargetDate(record))
  return date ? date.getTime() + DAY_MS / 2 : undefined
}

export type InitiativeTargetRisk =
  | 'on-track'
  | 'tight'
  | 'at-risk'
  | 'past-target'
  | 'no-target'
  | 'unassessed'

/**
 * How an open initiative's planned day compares with its historical finish reference.
 *
 * This is a planning aid, not a promise: a target after p85 is on track, between p50 and p85 is
 * tight, before p50 is at risk, and a planned day already gone is past target. A target with no
 * usable delivery history is not guessed at.
 */
export function initiativeTargetRisk(
  record: InitiativePlanRecord,
  delivery: SampleStats,
  now: number,
): InitiativeTargetRisk {
  const targetAt = planningTargetAt(record)
  if (targetAt === undefined) return 'no-target'
  if (targetAt < now) return 'past-target'
  const finish = likelyInitiativeFinish(record, delivery, now)
  if (finish.state === 'uncommitted' || finish.state === 'unknown' || finish.state === 'no-history') {
    return 'unassessed'
  }
  if (finish.state === 'past-p85' || finish.state === 'past-p50') return 'at-risk'
  if (targetAt < finish.p50) return 'at-risk'
  if (targetAt < finish.p85) return 'tight'
  return 'on-track'
}

/** The next `count` calendar-month ends starting with the current month, oldest first. */
export function planningFutureMonths(now: number, count = 6): number[] {
  return Array.from({ length: count }, (_, index) => endOfMonth(now, index))
}

/** Open initiatives whose planned target day falls in each calendar-month bucket. */
export function planningTargetDemand(
  records: readonly InitiativePlanRecord[],
  buckets: readonly number[],
): number[] {
  return buckets.map((boundary) =>
    records.filter((record) => {
      const at = planningTargetAt(record)
      return at !== undefined && at > startOfMonth(boundary) && at <= boundary
    }).length,
  )
}

/** Forecast finishes that land in each calendar-month bucket. */
export function planningForecastFinishCounts(
  outcomes: readonly { dates: Range }[],
  buckets: readonly number[],
): number[] {
  return buckets.map(
    (boundary) =>
      outcomes.filter((outcome) => {
        const at = outcome.dates.p85 ?? outcome.dates.p50
        return at !== undefined && at > startOfMonth(boundary) && at <= boundary
      }).length,
  )
}

/** Initiatives whose first commitment fell in each calendar month. */
export function planningCommitments(
  records: readonly InitiativePlanRecord[],
  buckets: readonly number[],
): number[] {
  return buckets.map(
    (boundary) =>
      records.filter((record) => {
        const at = record.committedAt
        return at !== undefined && at > startOfMonth(boundary) && at <= boundary
      }).length,
  )
}

/** Initiated and not yet delivered (or filed unfinished) at each month boundary. */
export function planningOpenAt(records: readonly InitiativePlanRecord[], at: number): number {
  return records.filter((record) => {
    if (record.committedAt === undefined || record.committedAt > at) return false
    if (record.completedAt !== undefined && record.completedAt <= at) return false
    if (record.archivedAt !== undefined && record.archivedAt <= at) return false
    return true
  }).length
}

export function planningOpenSeries(
  records: readonly InitiativePlanRecord[],
  buckets: readonly number[],
): number[] {
  return buckets.map((boundary) => planningOpenAt(records, boundary))
}

/** One month's delivered-initiative delivery-time shape, for the history trend chart. */
export interface PlanningMonthDelivery {
  at: number
  n: number
  min?: number
  p25?: number
  p50?: number
  p75?: number
  p85?: number
  max?: number
}

export function planningDeliveryByMonth(
  records: readonly InitiativePlanRecord[],
  buckets: readonly number[],
): PlanningMonthDelivery[] {
  return buckets.map((boundary) => {
    const values = records.filter(
      (record) =>
        record.delivered &&
        record.completedAt !== undefined &&
        record.completedAt > startOfMonth(boundary) &&
        record.completedAt <= boundary &&
        record.committedAt !== undefined &&
        record.completedAt >= record.committedAt,
    ).map((record) => (record.completedAt! - record.committedAt!) / DAY_MS)
    if (values.length === 0) return { at: boundary, n: 0 }
    return {
      at: boundary,
      n: values.length,
      min: Math.min(...values),
      p25: percentile(values, 25),
      p50: median(values),
      p75: percentile(values, 75),
      p85: percentile(values, 85),
      max: Math.max(...values),
    }
  })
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
