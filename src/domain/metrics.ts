import type { FlowWindow } from './flowWindow'
import { isDeliveryStage } from './lanes'
import type { Item, ItemLogEntry, LaneKind, Stage } from './types'

/**
 * Flow metrics — lead time, cycle time, throughput and a cumulative flow diagram — derived from
 * what the cards themselves recorded.
 *
 * Nothing here is stored and nothing is maintained by hand: a card's history is the `moved`
 * entries in its own log (task 74), each of which carries the **stage** it landed in. That is
 * the point of recording stages rather than lane ids: a team is free to rename, split and
 * rearrange its columns, and the four stages stay fixed, so a board redesigned on Tuesday still
 * reports its own past correctly on Wednesday.
 *
 * The history starts the day the app began recording moves, which is honest and worth saying
 * out loud wherever these numbers are shown.
 */

const DAY_MS = 86_400_000
/** Below this many delivered cards a percentile is a hint, not a number to plan on. */
export const MIN_SAMPLE = 5
export const WEEK_MS = 7 * DAY_MS
/** The most weekly buckets an all-history reading draws: two years, so the chart stays readable. */
export const MAX_ALL_WEEKS = 104

/**
 * A move as flow reads it: the stage it landed in, and when. `kind` is the lane kind it landed
 * in, stamped at move time — absent on moves recorded before lanes could be marked, which read
 * as Active, the default every unmarked lane reads as.
 */
export interface StageMove {
  at: number
  to: Stage
  from?: Stage
  kind?: LaneKind
}

/** One blocked interval of a card's life; `to` absent while the block is still open. */
export interface BlockedSpan {
  from: number
  to?: number
}

/**
 * The blocked intervals in a card's entries, paired in order: the first block opens (a second
 * block while one is open is the same block, not a new one), the next unblock closes it, and a
 * block never opened from creation is clamped there. Entries after the last unblock stay open.
 */
export function blockedSpans(
  entries: readonly { at: number; id?: string; kind: string }[],
  createdAt?: number,
): BlockedSpan[] {
  const relevant = entries
    .filter((e) => e.kind === 'blocked' || e.kind === 'unblocked')
    .sort((a, b) => a.at - b.at || (a.id ?? '').localeCompare(b.id ?? ''))
  const spans: BlockedSpan[] = []
  let open: number | undefined
  for (const entry of relevant) {
    if (entry.kind === 'blocked') {
      open ??= createdAt === undefined ? entry.at : Math.max(createdAt, entry.at)
    } else if (open !== undefined) {
      spans.push({ from: open, to: entry.at })
      open = undefined
    }
  }
  if (open !== undefined) spans.push({ from: open })
  return spans
}

/** One card's history in the terms flow is read in — all of it derived from the card's log. */
export interface FlowRecord {
  id: string
  title: string
  createdAt: number
  resolvedAt?: number
  archivedAt?: number
  /** The stage it was in before its first recorded move: where the history starts. */
  startedIn: Stage
  moves: StageMove[]
  /**
   * The intervals it spent blocked, where the reader has them. Absent when the history a
   * record was built from carries no block entries — flow efficiency then reads lane kinds
   * alone, rather than guessing at blocks it cannot see.
   */
  blocked?: BlockedSpan[]
}

/**
 * Read one card's history. `currentStage` is the stage the card sits in now, which is what tells
 * a card that has never moved where it started; a card that has moved knows from its first entry.
 */
export function flowRecord(item: Item, currentStage: Stage | undefined): FlowRecord {
  const moves = (item.log ?? [])
    .filter((e) => e.kind === 'moved' && e.toStage)
    .sort((a, b) => a.at - b.at)
    .map((e) => ({
      at: e.at,
      to: e.toStage as Stage,
      ...(e.fromStage ? { from: e.fromStage } : {}),
      ...(e.toLaneKind === 'queue' || e.toLaneKind === 'active' ? { kind: e.toLaneKind } : {}),
    }))
  return flowRecordFromMoves(item, currentStage, moves, blockedSpans(item.log ?? [], item.createdAt))
}

/**
 * The same record, from moves read elsewhere.
 *
 * The board's moves arrive from the server now, so the card no longer carries its history. The
 * reading is the same — first stage, then every stage it landed in — and a card with no moves
 * still starts where it sits, which is what makes a card created into Done read as delivered.
 */
export function flowRecordFromMoves(
  item: Item,
  currentStage: Stage | undefined,
  moves: StageMove[],
  blocked?: BlockedSpan[],
): FlowRecord {
  const ordered = [...moves].sort((a, b) => a.at - b.at)
  return {
    id: item.id,
    title: item.title,
    createdAt: item.createdAt,
    ...(item.resolvedAt ? { resolvedAt: item.resolvedAt } : {}),
    ...(item.archivedAt ? { archivedAt: item.archivedAt } : {}),
    startedIn: ordered[0]?.from ?? currentStage ?? 'backlog',
    moves: ordered,
    ...(blocked && blocked.length > 0 ? { blocked } : {}),
  }
}

/** The stage a card was in at a moment: the last move at or before it, else where it started. */
export function stageAt(record: FlowRecord, at: number): Stage {
  let stage = record.startedIn
  for (const m of record.moves) {
    if (m.at > at) break
    stage = m.to
  }
  return stage
}

/**
 * When the work was committed — the first time it was not Backlog. A card created straight into
 * a committed column was committed the day it was created; one that has never left Backlog never
 * was, which is why a cycle time is missing rather than zero.
 */
export function committedAt(record: FlowRecord): number | undefined {
  if (isLegacyRecord(record)) {
    if (record.startedIn !== 'backlog') return record.createdAt
    return record.moves.find((m) => m.to !== 'backlog')?.at
  }
  if (isDeliveryStage(record.startedIn)) return record.createdAt
  return record.moves.find((m) => isDeliveryStage(m.to))?.at
}

/**
 * When the work started being worked — the first entry to In Progress. A card made straight
 * into an In Progress column started then; one that has never entered In Progress has not
 * started, however long it was committed, which is why a cycle time can be missing on work
 * that has a lead time.
 */
export function inProgressAt(record: FlowRecord): number | undefined {
  if (record.startedIn === 'inProgress') return record.createdAt
  return record.moves.find((m) => m.to === 'inProgress')?.at
}

/** One stage's share of a card's recorded life. */
export interface FlowStageSpan {
  stage: Stage
  ms: number
  share: number
  current: boolean
}

/** A card's recorded life up to `now` or its delivery. */
export interface FlowStats {
  start: number
  stop: number
  total: number
  currentStage: Stage
  segments: FlowStageSpan[]
  /** Backlog and Not Started: time before the work was under way. */
  waitingMs: number
  /** In Progress. */
  workingMs: number
  /** Done. */
  finishedMs: number
  /**
   * The share of committed time spent in Active lanes and not blocked: that time over the time
   * since commitment (first exit from Backlog). Blocked intervals count as waiting — they stay
   * in the denominator and leave the numerator, in Active lanes exactly as in Queue ones.
   * Absent while the card is uncommitted or its window is empty.
   */
  flowEfficiency?: number
}

const FLOW_STAGES: Stage[] = ['backlog', 'notStarted', 'inProgress', 'done']
const DELIVERY_FLOW_STAGES: Stage[] = ['committed', 'inProgress', 'done']

const isLegacyStage = (stage: Stage | undefined): boolean => stage === 'backlog' || stage === 'notStarted'
const isDiscoveryStage = (stage: Stage | undefined): boolean => stage === 'ideas' || stage === 'explore' || stage === 'readyToCommit'
const isLegacyRecord = (record: FlowRecord): boolean =>
  isLegacyStage(record.startedIn) || record.moves.some((move) => isLegacyStage(move.to) || isLegacyStage(move.from))

/**
 * A card's life, split by stage.
 *
 * The clock starts at creation, not at the first recorded move: a card created into a committed
 * column has been there since it was made. It stops at `resolvedAt` or `archivedAt`, or at `now`
 * for work still in flight, so Done and the archive do not keep accruing time. The stages are the
 * durable grain; a cell may be renamed or removed after the move that entered it.
 */
export function flowStats(record: FlowRecord, now: number, stopAt?: number): FlowStats {
  const naturalStop = Math.min(
    now,
    record.resolvedAt ?? Number.POSITIVE_INFINITY,
    record.archivedAt ?? Number.POSITIVE_INFINITY,
  )
  const stop = Math.max(record.createdAt, Math.min(stopAt ?? naturalStop, naturalStop, now))
  if (!isLegacyRecord(record)) {
    // Delivery readings start at commitment: discovery time is outside every delivery clock.
    const committed = committedAt(record)
    const start = Math.max(record.createdAt, committed ?? record.createdAt)
    const ordered = record.moves
      .filter((move) => move.at > start && move.at <= stop && isDeliveryStage(move.to))
      .sort((a, b) => a.at - b.at)
    const ms = new Map<Stage, number>(DELIVERY_FLOW_STAGES.map((stage) => [stage, 0]))
    let stage: Stage = isDeliveryStage(record.startedIn) ? record.startedIn : 'committed'
    // If a delivery move landed exactly at commitment, start there.
    for (const move of record.moves) {
      if (move.at <= start && isDeliveryStage(move.to)) stage = move.to
    }
    let at = start
    let kind: LaneKind = 'active'
    let activeMs = 0
    const mergedBlockedForNew: BlockedSpan[] = []
    for (const span of [...(record.blocked ?? [])].sort((a, b) => a.from - b.from)) {
      const last = mergedBlockedForNew[mergedBlockedForNew.length - 1]
      const to = span.to ?? Number.POSITIVE_INFINITY
      if (last && span.from <= (last.to ?? Number.POSITIVE_INFINITY)) {
        if (to > (last.to ?? Number.POSITIVE_INFINITY)) last.to = span.to
      } else mergedBlockedForNew.push({ from: span.from, to: span.to })
    }
    const creditActive = (from: number, to: number) => {
      if (kind !== 'active' || committed === undefined) return
      const lo = Math.max(from, committed)
      const hi = Math.min(to, stop)
      if (hi <= lo) return
      let blockedMs = 0
      for (const span of mergedBlockedForNew) {
        blockedMs += Math.max(0, Math.min(span.to ?? stop, hi) - Math.max(span.from, lo))
      }
      activeMs += Math.max(0, hi - lo - blockedMs)
    }
    for (const move of ordered) {
      if (move.at > at) ms.set(stage, (ms.get(stage) ?? 0) + move.at - at)
      creditActive(at, move.at)
      stage = move.to
      kind = move.kind === 'queue' ? 'queue' : 'active'
      at = Math.max(at, move.at)
    }
    if (stop > at) ms.set(stage, (ms.get(stage) ?? 0) + stop - at)
    creditActive(at, stop)
    const total = Math.max(0, stop - start)
    const segments = DELIVERY_FLOW_STAGES.map((entry) => ({
      stage: entry,
      ms: ms.get(entry) ?? 0,
      share: total > 0 ? (ms.get(entry) ?? 0) / total : 0,
      current: entry === stage,
    }))
    return {
      start,
      stop,
      total,
      currentStage: stage,
      segments,
      waitingMs: ms.get('committed') ?? 0,
      workingMs: ms.get('inProgress') ?? 0,
      finishedMs: ms.get('done') ?? 0,
      ...(committed !== undefined && stop > committed
        ? { flowEfficiency: activeMs / (stop - committed) }
        : {}),
    }
  }
  const moves = record.moves
    .filter((move) => move.at > record.createdAt && move.at <= stop)
    .sort((a, b) => a.at - b.at)
  const ms = new Map<Stage, number>(FLOW_STAGES.map((stage) => [stage, 0]))
  const committed = committedAt(record)
  let stage = record.startedIn
  let at = record.createdAt
  // Active time inside the committed window, credited interval by interval as the moves stamp
  // them: the interval after a move sits in that move's kind, and the creation interval — in
  // whatever lane the card was made — reads Active, the default.
  let kind: LaneKind = 'active'
  let activeMs = 0
  // Blocked spans merged once, so overlapping reports of the same block cannot be subtracted
  // twice; an open block runs to the stop.
  const mergedBlocked: BlockedSpan[] = []
  for (const span of [...(record.blocked ?? [])].sort((a, b) => a.from - b.from)) {
    const last = mergedBlocked[mergedBlocked.length - 1]
    const to = span.to ?? Number.POSITIVE_INFINITY
    if (last && span.from <= (last.to ?? Number.POSITIVE_INFINITY)) {
      if (to > (last.to ?? Number.POSITIVE_INFINITY)) last.to = span.to
    } else {
      mergedBlocked.push({ from: span.from, to: span.to })
    }
  }
  const creditActive = (from: number, to: number) => {
    if (kind !== 'active' || committed === undefined) return
    const lo = Math.max(from, committed)
    const hi = Math.min(to, stop)
    if (hi <= lo) return
    // Blocked time inside this active interval is waiting, not work: it leaves the numerator
    // and stays in the denominator (the whole committed window).
    let blockedMs = 0
    for (const span of mergedBlocked) {
      blockedMs += Math.max(0, Math.min(span.to ?? stop, hi) - Math.max(span.from, lo))
    }
    activeMs += Math.max(0, hi - lo - blockedMs)
  }
  for (const move of moves) {
    if (move.at > at) ms.set(stage, (ms.get(stage) ?? 0) + move.at - at)
    creditActive(at, move.at)
    stage = move.to
    kind = move.kind === 'queue' ? 'queue' : 'active'
    at = Math.max(at, move.at)
  }
  if (stop > at) ms.set(stage, (ms.get(stage) ?? 0) + stop - at)
  creditActive(at, stop)
  const total = Math.max(0, stop - record.createdAt)
  const segments = FLOW_STAGES.map((entry) => ({
    stage: entry,
    ms: ms.get(entry) ?? 0,
    share: total > 0 ? (ms.get(entry) ?? 0) / total : 0,
    current: entry === stage,
  }))
  const workingMs = ms.get('inProgress') ?? 0
  return {
    start: record.createdAt,
    stop,
    total,
    currentStage: stage,
    segments,
    waitingMs: (ms.get('backlog') ?? 0) + (ms.get('notStarted') ?? 0),
    workingMs,
    finishedMs: ms.get('done') ?? 0,
    ...(committed !== undefined && stop > committed
      ? { flowEfficiency: activeMs / (stop - committed) }
      : {}),
  }
}

/** A card's flow efficiency: its working share, or nothing while no time is recorded. */
export function flowEfficiencyOf(record: FlowRecord, now: number): number | undefined {
  return flowStats(record, now).flowEfficiency
}

export interface CardFlowReading extends FlowStats {
  /** Wall-clock age since creation; the label changes to lead once the card stops. */
  openMs: number
  /** Commitment to stop: the lead time so far, or the final lead time. Absent while uncommitted. */
  leadMs?: number
  /** First entry to In Progress to stop, or absent while the card has never entered it. */
  cycleMs?: number
  committedAt?: number
  /** When the current position was reached — the last move into it, or creation. */
  currentSince: number
  /** Time in the current position; the stage's own clock is `segments`. */
  currentMs: number
  blockedMs: number
  /** The current block's age, when the card is blocked at the stop time. */
  currentBlockMs?: number
  backwardMoves: number
  lastMoveAt?: number
}

/**
 * The drawer's card reading: stage time plus the facts a single stage table does not answer —
 * cycle time, blocked intervals, rework and the last recorded move.
 *
 * `entries` is the card's log, not only its moves, so a block can be timed from the two entries
 * that bracket it. Pass the board the drawer is open on; a block from another board is not this
 * reading's block.
 */
export function cardFlowReading(
  record: FlowRecord,
  entries: readonly ItemLogEntry[],
  now: number,
  boardId?: string,
): CardFlowReading {
  const stats = flowStats(record, now)
  const committed = committedAt(record)
  const leadMs =
    committed !== undefined && committed <= stats.stop ? Math.max(0, stats.stop - committed) : undefined
  const started = inProgressAt(record)
  const cycleMs =
    started !== undefined && started <= stats.stop ? Math.max(0, stats.stop - started) : undefined
  const relevant = entries.filter(
    (entry) => boardId === undefined || entry.boardId === undefined || entry.boardId === boardId,
  )
  let blockedMs = 0
  let currentBlockMs: number | undefined
  for (const span of blockedSpans(relevant, record.createdAt)) {
    if (span.from > stats.stop) break
    const to = Math.min(span.to ?? stats.stop, stats.stop)
    blockedMs += Math.max(0, to - span.from)
    // A span still open at the stop — unclosed, or closing only after it — is the current block.
    if (span.to === undefined || span.to > stats.stop) {
      currentBlockMs = Math.max(0, stats.stop - span.from)
    }
  }

  const order = new Map((isLegacyRecord(record) ? FLOW_STAGES : DELIVERY_FLOW_STAGES).map((stage, index) => [stage, index]))
  const backwardMoves = record.moves.filter((move) => {
    if (move.at > stats.stop || move.from === undefined) return false
    return (order.get(move.to) ?? 0) < (order.get(move.from) ?? 0)
  }).length
  const lastMoveAt = record.moves
    .filter((move) => move.at <= stats.stop)
    .reduce<number | undefined>((latest, move) => (latest === undefined || move.at > latest ? move.at : latest), undefined)
  const currentSince = Math.max(record.createdAt, lastMoveAt ?? record.createdAt)

  return {
    ...stats,
    openMs: Math.max(0, now - record.createdAt),
    ...(leadMs === undefined ? {} : { leadMs }),
    ...(cycleMs === undefined ? {} : { cycleMs }),
    ...(committed === undefined ? {} : { committedAt: committed }),
    currentSince,
    currentMs: Math.max(0, stats.stop - currentSince),
    blockedMs,
    ...(currentBlockMs === undefined ? {} : { currentBlockMs }),
    backwardMoves,
    ...(lastMoveAt === undefined ? {} : { lastMoveAt }),
  }
}

/** Whether the card was still delivery work in flight at a moment — delivered or filed away is neither. */
export function inFlightAt(record: FlowRecord, at: number): boolean {
  const stage = stageAt(record, at)
  // A new-family record still in a discovery stage has not been committed: discovery is outside
  // every delivery reading. Legacy records keep their historical Backlog reading.
  if (!isLegacyRecord(record) && !isDeliveryStage(stage)) return false
  if (stage === 'done') return false
  return !(record.archivedAt !== undefined && record.archivedAt <= at)
}

const days = (from: number, to: number) => (to - from) / DAY_MS

/** Lead time per resolved card that was committed, in days: committed to resolved. */
export function leadTimes(records: FlowRecord[]): number[] {
  return records.flatMap((r) => {
    const committed = committedAt(r)
    return r.resolvedAt === undefined || committed === undefined ? [] : [days(committed, r.resolvedAt)]
  })
}

/** Cycle time per resolved card that entered In Progress, in days: first In Progress to resolved. */
export function cycleTimes(records: FlowRecord[]): number[] {
  return records.flatMap((r) => {
    const started = inProgressAt(r)
    return r.resolvedAt === undefined || started === undefined ? [] : [days(started, r.resolvedAt)]
  })
}

/** One delivered card, as a scatter of cycle time against completion date. */
export interface ScatterPoint {
  id: string
  title: string
  createdAt: number
  committedAt: number
  resolvedAt: number
  /** Committed to done, in days. */
  lead: number
  /** First In Progress to done, in days. */
  cycle: number
}

/**
 * The delivered cards a window sees, oldest completion first.
 *
 * A card with no commitment, or that never entered In Progress, has no cycle time, so it is
 * not a point: a scatter of cycle times cannot show a card that has no cycle. It is still
 * counted wherever its clocks exist — a straight-to-Done card in lead time and throughput.
 */
export function scatterPoints(records: FlowRecord[], since?: number): ScatterPoint[] {
  return deliveredSince(records, since)
    .flatMap((record) => {
      const committed = committedAt(record)
      const started = inProgressAt(record)
      if (record.resolvedAt === undefined || committed === undefined || started === undefined) return []
      return [
        {
          id: record.id,
          title: record.title,
          createdAt: record.createdAt,
          committedAt: committed,
          resolvedAt: record.resolvedAt,
          lead: days(committed, record.resolvedAt),
          cycle: days(started, record.resolvedAt),
        },
      ]
    })
    .sort((a, b) => a.resolvedAt - b.resolvedAt || a.id.localeCompare(b.id))
}

/** The backlog's own health: how much sits there, and how old it has grown. */
export interface BacklogHealth {
  /** Cards whose stage now is Backlog. */
  n: number
  /** Median age in days of those cards, when there are any. */
  medianDays?: number
  /** The oldest card in Backlog, named, when there is one. */
  oldest?: { title: string; days: number }
}

/**
 * Backlog health, apart from delivery: the cards still uncommitted, aged from creation — the
 * only clock a backlog card has. Deliberately separate from lead, cycle, throughput and
 * efficiency, whose samples never include these cards: an old backlog is inventory health,
 * not the team's speed.
 */
export function backlogHealth(records: FlowRecord[], now: number): BacklogHealth {
  const waiting = records.filter(
    (record) =>
      isLegacyRecord(record) &&
      stageAt(record, now) === 'backlog' &&
      (record.archivedAt === undefined || record.archivedAt > now),
  )
  if (waiting.length === 0) return { n: 0 }
  const ages = waiting.map((record) => days(record.createdAt, now))
  const oldest = waiting.reduce((a, b) => (a.createdAt <= b.createdAt ? a : b))
  return {
    n: waiting.length,
    medianDays: median(ages),
    oldest: { title: oldest.title, days: days(oldest.createdAt, now) },
  }
}

/**
 * One open card, aged: how long it has been where it is, and how long since it was committed.
 *
 * Two clocks, deliberately. `daysInColumn` is time since it arrived in the current column — where a
 * reader looks when asking "what is stuck here". `daysSinceCommit` is time since it left Backlog —
 * the same clock cycle time uses, which is what a percentile line may be compared with. A card still
 * in Backlog has no commitment; it is open, but it is not in flight in the cycle-time sense.
 */
export interface AgingEntry {
  id: string
  title: string
  stage: Stage
  /** When it arrived in the current column, from the placement or the last move. */
  enteredAt: number
  daysInColumn: number
  committedAt?: number
  daysSinceCommit?: number
}

/**
 * Open cards, oldest first.
 *
 * `laneEnteredAt` is the placement's own arrival stamp, which the view has and the record does not:
 * the fallback is the last move into the current stage, then creation. Only cards still in flight
 * are aged — done work and work filed away mid-flight are not waiting for anything.
 */
export function aging(
  records: FlowRecord[],
  now: number,
  laneEnteredAt: (record: FlowRecord) => number | undefined = () => undefined,
): AgingEntry[] {
  return records
    .flatMap((record) => {
      if (!inFlightAt(record, now)) return []
      const stage = stageAt(record, now)
      const moves = record.moves.filter((move) => move.at <= now)
      const enteredAt = laneEnteredAt(record) ?? moves[moves.length - 1]?.at ?? record.createdAt
      const committed = committedAt(record)
      return [
        {
          id: record.id,
          title: record.title,
          stage,
          enteredAt,
          daysInColumn: Math.max(0, days(enteredAt, now)),
          ...(committed !== undefined
            ? { committedAt: committed, daysSinceCommit: Math.max(0, days(committed, now)) }
            : {}),
        },
      ]
    })
    .sort((a, b) => {
      // Committed work first, because the percentile line is about that clock; then the oldest.
      const committed = (entry: AgingEntry) => entry.daysSinceCommit !== undefined
      if (committed(a) !== committed(b)) return committed(a) ? -1 : 1
      const age = (entry: AgingEntry) => entry.daysSinceCommit ?? entry.daysInColumn
      return age(b) - age(a) || a.id.localeCompare(b.id)
    })
}

/** The two delivery stages work spends time in before Done. */
export const STAGE_TIME_STAGES = ['committed', 'inProgress'] as const
export type StageTimeStage = (typeof STAGE_TIME_STAGES)[number]

/** One delivery stage's delivered-card sample, in days. */
export interface StageTimeSummary extends SampleStats {
  stage: StageTimeStage
}

/** The stage key a stage's time lives under for this record's history family. */
function stageSegmentKey(record: FlowRecord, stage: StageTimeStage): Stage {
  return stage === 'committed' && isLegacyRecord(record) ? 'notStarted' : stage
}

/** Whether a delivered card ever sat in a delivery stage — not every card enters In Progress. */
function enteredStage(record: FlowRecord, stage: StageTimeStage): boolean {
  const key = stageSegmentKey(record, stage)
  return record.startedIn === key || record.moves.some((move) => move.to === key)
}

/**
 * Time delivered cards spent in each delivery stage, over the delivered window.
 *
 * A stage's sample is the delivered cards that entered it: a card moved straight from Committed
 * to Done has no In Progress time and does not dilute that sample with a zero. The stage keeps
 * its identity through splits and same-stage moves because `flowStats` already reads the durable
 * stages; discovery and pre-commit waits stay outside the delivery clock.
 */
export function stageTimeSummaries(records: FlowRecord[], now: number, since?: number): StageTimeSummary[] {
  const values = new Map<StageTimeStage, number[]>(STAGE_TIME_STAGES.map((stage) => [stage, []]))
  for (const record of deliveredSince(records, since)) {
    const times = cardStageTimes(record, now)
    for (const stage of STAGE_TIME_STAGES) {
      const value = times[stage]
      if (value !== undefined) values.get(stage)!.push(value)
    }
  }
  return STAGE_TIME_STAGES.map((stage) => ({ stage, ...sampleStats(values.get(stage)!) }))
}

/** One card's days in each delivery stage it entered. */
export function cardStageTimes(record: FlowRecord, now: number): Partial<Record<StageTimeStage, number>> {
  if (committedAt(record) === undefined) return {}
  const stats = flowStats(record, now)
  const result: Partial<Record<StageTimeStage, number>> = {}
  for (const stage of STAGE_TIME_STAGES) {
    if (!enteredStage(record, stage)) continue
    const segment = stats.segments.find((entry) => entry.stage === stageSegmentKey(record, stage))
    if (segment) result[stage] = segment.ms / DAY_MS
  }
  return result
}

/** A delivery stage's stable display key, folding legacy Not Started into Committed. */
export function stageTimeKey(stage: Stage | undefined): StageTimeStage | undefined {
  if (stage === 'committed' || stage === 'notStarted') return 'committed'
  if (stage === 'inProgress') return 'inProgress'
  return undefined
}

/** Where an open delivery card entered its current stage, ignoring moves within the stage. */
function stageEntryAt(record: FlowRecord, now: number): { stage: StageTimeStage; enteredAt: number } | undefined {
  const current = stageTimeKey(stageAt(record, now))
  if (!current) return undefined
  let tracked = stageTimeKey(record.startedIn)
  let enteredAt: number | undefined = tracked === current ? record.createdAt : undefined
  for (const move of record.moves) {
    if (move.at > now) break
    const next = stageTimeKey(move.to)
    if (!next || next === tracked) continue
    tracked = next
    if (next === current) enteredAt = move.at
  }
  if (tracked !== current) return undefined
  if (enteredAt === undefined) {
    enteredAt = current === 'inProgress' ? inProgressAt(record) ?? record.createdAt : committedAt(record) ?? record.createdAt
  }
  return { stage: current, enteredAt }
}

export interface StageAgingEntry {
  id: string
  title: string
  stage: StageTimeStage
  /** When it entered its current stage; same-stage moves do not reset this. */
  enteredAt: number
  /** Days in the current stage at `now`. */
  ageDays: number
  committedAt?: number
  /** Days since commitment, when it has been committed. */
  daysSinceCommit?: number
  /** Whether a blocked interval covers `now`. */
  blocked: boolean
}

/**
 * Open delivery cards, aged in the stage they sit in now.
 *
 * Only Committed and In Progress are aging in flight: backlog/inventory and discovery have not
 * started the delivery clock, and Done or filed work has left it. The age is the current stage's
 * clock, not the commitment clock — a card that has just moved from Committed to In Progress is
 * young in Progress even if it was committed a month ago.
 */
export function stageAging(records: FlowRecord[], now: number): StageAgingEntry[] {
  return records
    .flatMap((record) => {
      if (!inFlightAt(record, now)) return []
      const entry = stageEntryAt(record, now)
      if (!entry) return []
      const committed = committedAt(record)
      const blocked = Boolean(
        record.blocked?.some((span) => span.from <= now && (span.to === undefined || span.to > now)),
      )
      return [
        {
          id: record.id,
          title: record.title,
          stage: entry.stage,
          enteredAt: entry.enteredAt,
          ageDays: Math.max(0, days(entry.enteredAt, now)),
          ...(committed !== undefined
            ? { committedAt: committed, daysSinceCommit: Math.max(0, days(committed, now)) }
            : {}),
          blocked,
        },
      ]
    })
    .sort(
      (a, b) =>
        STAGE_TIME_STAGES.indexOf(a.stage) - STAGE_TIME_STAGES.indexOf(b.stage) ||
        b.ageDays - a.ageDays ||
        a.id.localeCompare(b.id),
    )
}

/** The four age bands a day's work in flight is drawn in. */
export type WipAgeBucket = 'le1' | 'le7' | 'le14' | 'gt14'

export interface WipAgePoint {
  at: number
  total: number
  counts: Record<WipAgeBucket, number>
}

/**
 * Work in flight at one moment, split by how long it has been committed.
 *
 * Only Not Started and In Progress are in flight: Backlog is inventory, and Done or an archived
 * card has left the flow. Age runs from the first commitment, the same clock as cycle time, so a
 * card that waited a month in Backlog does not arrive as a month-old card on its first day of work.
 */
export function wipAgesAt(records: FlowRecord[], at: number): Record<WipAgeBucket, number> {
  const counts: Record<WipAgeBucket, number> = { le1: 0, le7: 0, le14: 0, gt14: 0 }
  for (const record of records) {
    if (record.createdAt > at) continue
    const stage = stageAt(record, at)
    if (isLegacyRecord(record)) {
      if (stage !== 'notStarted' && stage !== 'inProgress') continue
    } else if (stage !== 'committed' && stage !== 'inProgress') continue
    if (record.resolvedAt !== undefined && record.resolvedAt <= at) continue
    if (record.archivedAt !== undefined && record.archivedAt <= at) continue
    const committed = committedAt(record)
    if (committed === undefined || committed > at) continue
    const age = Math.max(0, days(committed, at))
    const bucket: WipAgeBucket = age <= 1 ? 'le1' : age <= 7 ? 'le7' : age <= 14 ? 'le14' : 'gt14'
    counts[bucket] += 1
  }
  return counts
}

/** The same reading at each boundary, with the total the chart draws above the stack. */
export function wipAgeSeries(records: FlowRecord[], boundaries: number[]): WipAgePoint[] {
  return boundaries.map((at) => {
    const counts = wipAgesAt(records, at)
    return {
      at,
      counts,
      total: counts.le1 + counts.le7 + counts.le14 + counts.gt14,
    }
  })
}

/** One bucket of a histogram; `tail` is the last bucket, which holds everything past the cap. */
export interface HistogramBucket {
  from: number
  /** Exclusive end, except on the tail bucket, where it is `to`-less by construction. */
  to: number
  count: number
  tail?: boolean
}

/**
 * Count values in fixed-width buckets, with every empty bucket between the ends kept.
 *
 * Gaps are the shape: "nothing finished in 3 days, then nine cards in 4" is a different story from
 * a smooth spread, and a histogram that skipped the empty buckets would hide it. A `cap` puts every
 * value at or beyond it into one final bucket, so one very long card cannot make a hundred slivers.
 */
export function histogram(values: number[], size = 1, cap?: number): HistogramBucket[] {
  if (values.length === 0) return []
  const width = Math.max(1, size)
  const capIndex = cap === undefined ? undefined : Math.max(0, Math.floor(cap / width))
  const indices = values.map((value) => Math.max(0, Math.floor(value / width)))
  // The cap only becomes a bucket when something reaches it; otherwise the last day with a card
  // is the last bucket, and a board whose work finishes in a week does not draw sixty empty days.
  const capped = capIndex !== undefined && indices.some((index) => index >= capIndex)
  const last = capped ? capIndex! : Math.max(...indices)
  const buckets: HistogramBucket[] = []
  for (let index = 0; index <= last; index += 1) {
    const from = index * width
    const tail = capped && index === capIndex
    buckets.push({
      from,
      to: from + width,
      count: values.filter((value) => {
        const bucket = Math.max(0, Math.floor(value / width))
        return tail ? bucket >= capIndex : bucket === index
      }).length,
      ...(tail ? { tail: true } : {}),
    })
  }
  return buckets
}

/** The earliest move the sample records, or `undefined` when nothing has moved. */
export function firstRecordedMove(records: FlowRecord[]): number | undefined {
  const moves = records.flatMap((record) => record.moves.map((move) => move.at))
  return moves.length === 0 ? undefined : Math.min(...moves)
}

/** How much of the sample carries move history — the denominator behind every stage reading. */
export function moveCoverage(records: FlowRecord[]): { withMoves: number; total: number } {
  return {
    withMoves: records.filter((record) => record.moves.length > 0).length,
    total: records.length,
  }
}

/** Weekly boundaries ending at `now`, oldest first — the axis a flow chart is read on. */
export function weeklyBuckets(now: number, weeks: number): number[] {
  return Array.from({ length: weeks }, (_, i) => now - (weeks - 1 - i) * WEEK_MS)
}

/**
 * The day-end boundaries between `since` and `now`, for a daily reading. The last boundary is
 * `now`, so the final column is the current day and not one that ended yesterday.
 */
export function dailyBuckets(since: number, now: number): number[] {
  const count = Math.max(1, Math.ceil((now - since) / DAY_MS))
  return Array.from({ length: count }, (_, i) => Math.min(now, since + (i + 1) * DAY_MS))
}

/**
 * The start of a window, or `undefined` for all recorded history.
 *
 * A week is elapsed time, not a calendar week: two readings made a minute apart see different
 * boundaries, which is honest and keeps the implementation free of timezones.
 */
export function windowStart(window: FlowWindow, now = Date.now()): number | undefined {
  return window === 'all' ? undefined : now - window * WEEK_MS
}

/**
 * The weekly boundaries a reading draws.
 *
 * A fixed window is that many weeks back from now. All history starts at the oldest card the board
 * has, capped at two years: a board with a decade of moves should not draw a thousand slivers, and
 * the cap is stated on screen rather than silently changing the sample.
 */
export function bucketsFor(window: FlowWindow, records: FlowRecord[], now = Date.now()): number[] {
  if (window !== 'all') return weeklyBuckets(now, window)
  const earliest = records.reduce((oldest, record) => Math.min(oldest, record.createdAt), now)
  const weeks = Math.max(1, Math.min(MAX_ALL_WEEKS, Math.ceil((now - earliest) / WEEK_MS)))
  return weeklyBuckets(now, weeks)
}

/**
 * The delivered cards a window sees: resolved inside it, oldest first is the caller's business.
 *
 * A card created before the window but delivered inside it belongs to the window; one delivered
 * before it does not, however long its lead time was.
 */
export function deliveredSince(records: FlowRecord[], since?: number): FlowRecord[] {
  return records.filter(
    (record) =>
      record.resolvedAt !== undefined &&
      (isLegacyRecord(record) || committedAt(record) !== undefined) &&
      (since === undefined || record.resolvedAt > since),
  )
}

/** Items resolved in each bucket's own week: the week ending at that boundary, and not before. */
export function throughput(records: FlowRecord[], buckets: number[]): number[] {
  return buckets.map(
    (b) =>
      records.filter(
        (r) =>
          r.resolvedAt !== undefined &&
          (isLegacyRecord(r) || committedAt(r) !== undefined) &&
          r.resolvedAt > b - WEEK_MS &&
          r.resolvedAt <= b,
      ).length,
  )
}

/** Items whose first commitment fell in each bucket's week: work the team took on. */
export function startedCounts(records: FlowRecord[], buckets: number[]): number[] {
  return buckets.map((b) =>
    records.filter((record) => {
      const started = committedAt(record)
      return started !== undefined && started > b - WEEK_MS && started <= b
    }).length,
  )
}

export interface ThroughputStability {
  /** Work taken on in each week. */
  started: number[]
  /** Work delivered in each week. */
  completed: number[]
  /** Completed minus started, per week: positive is clearing the queue. */
  net: number[]
  /** Weeks with at least one start or completion; a quiet week is not evidence of predictability. */
  weeksWithMovement: number
  /** Of those, the weeks that finished at least as much as they started. */
  completedAtLeastStarted: number
  mean: number
  median?: number
  min?: number
  p85?: number
  max?: number
}

/** One week's cycle-time shape: the whisker, the middle half, the median and the sample. */
export interface CycleWeek {
  at: number
  n: number
  min?: number
  p25?: number
  p50?: number
  p75?: number
  max?: number
}

/**
 * Cycle times read week by week, in the same buckets the throughput uses.
 *
 * The scatter shows every delivery; this is the shape of each week, so a team can see whether the
 * middle and the tail are moving together. A week with no deliveries is a gap, not a zero.
 */
export function cycleByWeek(records: FlowRecord[], buckets: number[]): CycleWeek[] {
  return buckets.map((at) => {
    const values = cycleTimes(
      records.filter(
        (record) => record.resolvedAt !== undefined && record.resolvedAt > at - WEEK_MS && record.resolvedAt <= at,
      ),
    )
    if (values.length === 0) return { at, n: 0 }
    return {
      at,
      n: values.length,
      min: Math.min(...values),
      p25: percentile(values, 25),
      p50: median(values),
      p75: percentile(values, 75),
      max: Math.max(...values),
    }
  })
}

/**
 * Started versus completed, week by week, with the stability reading that follows from it.
 *
 * A quiet week (nothing started, nothing finished) is not counted as a predictable one: it says
 * nothing about the team's pace. The summary is descriptive; it is not a target and carries no
 * grade.
 */
export function throughputStability(records: FlowRecord[], buckets: number[]): ThroughputStability {
  const started = startedCounts(records, buckets)
  const completed = throughput(records, buckets)
  const net = completed.map((count, index) => count - started[index])
  const moving = buckets.flatMap((_, index) =>
    started[index] > 0 || completed[index] > 0 ? [index] : [],
  )
  const finishedAtLeastAsMuch = moving.filter((index) => completed[index] >= started[index]).length
  const sample = sampleStats(completed)
  return {
    started,
    completed,
    net,
    weeksWithMovement: moving.length,
    completedAtLeastStarted: finishedAtLeastAsMuch,
    mean: completed.length === 0 ? 0 : completed.reduce((sum, count) => sum + count, 0) / completed.length,
    median: sample.p50,
    min: completed.length === 0 ? undefined : Math.min(...completed),
    p85: sample.p85,
    max: completed.length === 0 ? undefined : Math.max(...completed),
  }
}

/**
 * Items per stage at each bucket boundary — the cumulative flow diagram.
 *
 * A card that did not exist yet is not in a column. A card filed away mid-flight left the flow
 * and is no longer counted; one filed away from Done was *delivered*, and delivery is a fact the
 * diagram keeps. Nothing is smoothed: a card that moves backwards moves backwards here too, which
 * is the whole reason to draw the diagram rather than a number.
 */
export function cumulativeFlow(records: FlowRecord[], buckets: number[]): Record<Stage, number>[] {
  const legacy = records.some(isLegacyRecord)
  return buckets.map((b) => {
    const counts = (legacy
      ? { backlog: 0, notStarted: 0, inProgress: 0, done: 0 }
      : { committed: 0, inProgress: 0, done: 0 }) as unknown as Record<Stage, number>
    for (const r of records) {
      if (r.createdAt > b) continue
      const committed = committedAt(r)
      if (!legacy && (committed === undefined || committed > b)) continue
      const stage = stageAt(r, b)
      if (!legacy && isDiscoveryStage(stage)) continue
      if (r.archivedAt !== undefined && r.archivedAt <= b && stage !== 'done') continue
      if (legacy) counts[stage] += 1
      else if (stage === 'committed' || stage === 'inProgress' || stage === 'done') counts[stage] += 1
    }
    return counts
  })
}

/** The cycle time at a chosen share of delivered cards. */
export interface ServiceLevel {
  /** The share asked for, e.g. 85. */
  share: number
  /** Cycle days at or below which that share of the sample falls, or absent with no sample. */
  days?: number
  n: number
}

/** Which clock a service level is read from: the whole life, or the work after commitment. */
export type ServiceBasis = 'cycle' | 'lead'

/**
 * A service level expectation read from a set of times, in days.
 *
 * The same reading is used for lead and cycle time: the share is a statement about the sample,
 * and the day is the smallest whole day at or below which that share falls.
 */
export function serviceLevelOf(values: number[], share = 85): ServiceLevel {
  return { share, days: percentile(values, share), n: values.length }
}

/** The share of a sample that finished within `days`, as a percentage, or absent with no sample. */
export function shareWithinDays(values: number[], days: number): number | undefined {
  if (values.length === 0 || !Number.isFinite(days) || days < 0) return undefined
  return (values.filter((value) => value <= days).length / values.length) * 100
}

/**
 * A service level expectation read from the cycle-time distribution.
 *
 * It describes the past, not a promise: "85% of the cards we delivered in this window finished in
 * 12 days or less" is a fact about the sample. Planning with it assumes the future resembles that
 * sample, which is why the screen always shows the window and the count.
 */
export function serviceLevel(records: FlowRecord[], since: number | undefined, share = 85): ServiceLevel {
  const cycle = cycleTimes(deliveredSince(records, since))
  return serviceLevelOf(cycle, share)
}

/** The least history a forecast is allowed to stand on. */
export const MIN_FORECAST_WEEKS = 4
export const MIN_FORECAST_DELIVERED = 8
/** Fixed so the answer is reproducible; a different seed is a different run of the same model. */
export const FORECAST_TRIALS = 5_000

/** A percentile range without the sample count, for answers that are ranges in time. */
export interface Range {
  p50?: number
  p85?: number
  p95?: number
}

/** Small, fast, seeded PRNG: the forecast must answer the same way twice for a test to trust it. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296
  }
}

/** Open cards in the scope: in flight, and committed unless Backlog is asked for. */
export function openScope(records: FlowRecord[], now: number, includeBacklog = false): number {
  return records.filter((record) => {
    if (!inFlightAt(record, now)) return false
    const stage = stageAt(record, now)
    if (isLegacyRecord(record)) return includeBacklog || stage !== 'backlog'
    return isDeliveryStage(stage)
  }).length
}

export type ForecastResult =
  | {
      ok: true
      remaining: number
      trials: number
      sampledWeeks: number
      weeks: Range
      dates: Range
    }
  | {
      ok: false
      reason: 'no-scope' | 'no-throughput' | 'thin-history'
      remaining: number
      delivered: number
      weeks: number
    }

/**
 * When the open scope is likely to be done, as a range.
 *
 * A Monte Carlo over the weekly throughput in the window: each trial draws a week with replacement,
 * consumes that many cards, and repeats until the scope is empty; the percentiles of how many weeks
 * that took are the answer. It is deliberately scope-based, not per-card: the board has no size, so
 * a per-card forecast would need a field that does not exist.
 *
 * The model assumes the scope stays as it is and the next weeks resemble the sampled ones. It says
 * so on screen, and it refuses to answer below four weeks and eight deliveries: a forecast from less
 * is a number with no evidence behind it.
 */
export function forecastWhen(
  remaining: number,
  weeklyThroughput: number[],
  now: number,
  options: { trials?: number; seed?: number } = {},
): ForecastResult {
  const sampledWeeks = weeklyThroughput.length
  const delivered = weeklyThroughput.reduce((sum, n) => sum + n, 0)
  const refusal = (reason: 'no-scope' | 'no-throughput' | 'thin-history'): ForecastResult => ({
    ok: false,
    reason,
    remaining,
    delivered,
    weeks: sampledWeeks,
  })
  if (remaining <= 0) return refusal('no-scope')
  if (sampledWeeks === 0 || delivered === 0) return refusal('no-throughput')
  if (sampledWeeks < MIN_FORECAST_WEEKS || delivered < MIN_FORECAST_DELIVERED) return refusal('thin-history')

  const trials = options.trials ?? FORECAST_TRIALS
  const random = mulberry32(options.seed ?? 1)
  const outcomes: number[] = []
  for (let trial = 0; trial < trials; trial += 1) {
    let left = remaining
    let weeks = 0
    while (left > 0 && weeks < 520) {
      left -= weeklyThroughput[Math.floor(random() * sampledWeeks)]
      weeks += 1
    }
    outcomes.push(weeks)
  }

  const stats = sampleStats(outcomes)
  const weeks: Range = { p50: stats.p50, p85: stats.p85, p95: stats.p95 }
  const dates: Range = {
    p50: stats.p50 !== undefined ? now + stats.p50 * WEEK_MS : undefined,
    p85: stats.p85 !== undefined ? now + stats.p85 * WEEK_MS : undefined,
    p95: stats.p95 !== undefined ? now + stats.p95 * WEEK_MS : undefined,
  }
  return { ok: true, remaining, trials, sampledWeeks, weeks, dates }
}

export type ForecastByResult =
  | {
      ok: true
      remaining: number
      trials: number
      sampledWeeks: number
      horizonWeeks: number
      /** Cards delivered by the date, at each confidence. */
      counts: Range
      /** The share of trials that delivered at least `atLeast`. */
      share: number
      atLeast: number
    }
  | {
      ok: false
      reason: 'no-scope' | 'no-throughput' | 'thin-history' | 'past-date'
      remaining: number
      delivered: number
      weeks: number
    }

/**
 * How much of the scope is likely to be done by a date.
 *
 * The same model as the when-forecast, read the other way: draw throughput weeks until the date,
 * count what was delivered, and report the percentile counts. `atLeast` is the question the answer
 * is a probability for; it defaults to the whole scope, which makes the default reading "the chance
 * all of it finishes by then".
 */
export function forecastBy(
  remaining: number,
  weeklyThroughput: number[],
  now: number,
  until: number,
  options: { trials?: number; seed?: number; atLeast?: number } = {},
): ForecastByResult {
  const sampledWeeks = weeklyThroughput.length
  const delivered = weeklyThroughput.reduce((sum, n) => sum + n, 0)
  const horizonWeeks = Number.isFinite(until) ? Math.max(0, Math.ceil((until - now) / WEEK_MS)) : 0
  const refusal = (reason: 'no-scope' | 'no-throughput' | 'thin-history' | 'past-date'): ForecastByResult => ({
    ok: false,
    reason,
    remaining,
    delivered,
    weeks: sampledWeeks,
  })
  if (horizonWeeks <= 0) return refusal('past-date')
  if (remaining <= 0) return refusal('no-scope')
  if (sampledWeeks === 0 || delivered === 0) return refusal('no-throughput')
  if (sampledWeeks < MIN_FORECAST_WEEKS || delivered < MIN_FORECAST_DELIVERED) return refusal('thin-history')

  const trials = options.trials ?? FORECAST_TRIALS
  const random = mulberry32(options.seed ?? 1)
  const atLeast = Math.min(remaining, Math.max(0, options.atLeast ?? remaining))
  const outcomes: number[] = []
  for (let trial = 0; trial < trials; trial += 1) {
    let left = remaining
    let got = 0
    // Ten years is the same hard stop as the when-forecast: a date far enough away is a bug, not a
    // question, and the loop should not become one.
    for (let week = 0; week < Math.min(horizonWeeks, 520) && left > 0; week += 1) {
      const drawn = Math.min(left, weeklyThroughput[Math.floor(random() * sampledWeeks)])
      left -= drawn
      got += drawn
    }
    outcomes.push(got)
  }

  const stats = sampleStats(outcomes)
  return {
    ok: true,
    remaining,
    trials,
    sampledWeeks,
    horizonWeeks,
    counts: { p50: stats.p50, p85: stats.p85, p95: stats.p95 },
    share: outcomes.filter((count) => count >= atLeast).length / trials,
    atLeast,
  }
}

/** The middle of a set of values, or the middle two averaged. Nothing in, nothing out. */
export function median(values: number[]): number | undefined {
  if (values.length === 0) return undefined
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/** The value at a percentile (nearest rank) — the tail a median hides. */
export function percentile(values: number[], p: number): number | undefined {
  if (values.length === 0) return undefined
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))]
}

/** A sample's middle and tail, with the count that makes the numbers readable. */
export interface SampleStats {
  n: number
  p50?: number
  p85?: number
  p95?: number
}

/** The middle and the tail of a set of values, in one place so every panel agrees. */
export function sampleStats(values: number[]): SampleStats {
  return {
    n: values.length,
    p50: median(values),
    p85: percentile(values, 85),
    p95: percentile(values, 95),
  }
}

export interface FlowSummary {
  /** Cards still moving at `now`. */
  inFlight: number
  /** Cards that reached Done, however long ago. */
  delivered: number
  lead: SampleStats
  cycle: SampleStats
  /** The delivered sample's median flow efficiency (a 0–1 share), with its count. */
  flowEfficiency: { n: number; median?: number }
  /** The backlog's own health, read apart from every delivery figure above. */
  backlog: BacklogHealth
}

/**
 * The four numbers a flow view leads with, over the cards it was given.
 *
 * `since` narrows the lead and cycle samples to work delivered inside the window; in flight and
 * delivered are always read at `now`, because they are the state of the board rather than a sample.
 */
export function flowSummary(records: FlowRecord[], now: number, since?: number): FlowSummary {
  const sample = deliveredSince(records, since)
  const lead = leadTimes(sample)
  const cycle = cycleTimes(sample)
  const efficiencies = sample.flatMap((r) => {
    const efficiency = flowEfficiencyOf(r, now)
    return efficiency === undefined ? [] : [efficiency]
  })
  return {
    inFlight: records.filter((r) => inFlightAt(r, now)).length,
    delivered: records.filter((r) => stageAt(r, now) === 'done').length,
    lead: sampleStats(lead),
    cycle: sampleStats(cycle),
    flowEfficiency: { n: efficiencies.length, median: median(efficiencies) },
    backlog: backlogHealth(records, now),
  }
}
