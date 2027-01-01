import { describe, expect, it } from 'vitest'
import {
  MAX_ALL_WEEKS,
  aging,
  blockedSpans,
  bucketsFor,
  cardFlowReading,
  committedAt,
  cumulativeFlow,
  cycleByWeek,
  dailyBuckets,
  cycleTimes,
  deliveredSince,
  flowEfficiencyOf,
  flowRecord,
  flowRecordFromMoves,
  firstRecordedMove,
  flowStats,
  flowSummary,
  forecastBy,
  forecastWhen,
  histogram,
  inFlightAt,
  leadTimes,
  moveCoverage,
  openScope,
  median,
  percentile,
  sampleStats,
  scatterPoints,
  serviceLevel,
  serviceLevelOf,
  shareWithinDays,
  stageAging,
  stageAt,
  stageTimeSummaries,
  startedCounts,
  throughput,
  throughputStability,
  weeklyBuckets,
  windowStart,
  wipAgeSeries,
  wipAgesAt,
  type FlowRecord,
  type StageMove,
} from './metrics'
import type { Item, ItemLogEntry, Stage } from './types'

const DAY = 86_400_000
/** A fixed "now" — Sat 17 Oct 2026, the demo's today. */
const T = Date.UTC(2026, 9, 17, 12)

const move = (at: number, to: Stage, from?: Stage, kind?: StageMove['kind']): StageMove => ({
  at,
  to,
  ...(from ? { from } : {}),
  ...(kind ? { kind } : {}),
})
const rec = (over: Partial<FlowRecord> = {}): FlowRecord => ({
  id: 'r1',
  title: 'Card',
  createdAt: T - 30 * DAY,
  startedIn: 'backlog',
  moves: [],
  ...over,
})

describe('flow metrics', () => {
  it('reads a card\'s log into stages, ignoring everything that is not a move', () => {
    const item: Item = {
      id: 'c1',
      title: 'Card',
      typeId: 't-story',
      createdAt: T - 30 * DAY,
      resolvedAt: T - 5 * DAY,
      log: [
        { id: 'l1', at: T - 30 * DAY, kind: 'created' },
        { id: 'l2', at: T - 20 * DAY, kind: 'moved', toStage: 'inProgress', fromStage: 'backlog' },
        { id: 'l3', at: T - 18 * DAY, kind: 'blocked', note: 'waiting' },
        { id: 'l4', at: T - 5 * DAY, kind: 'moved', toStage: 'done' },
        // An entry with no stage at all (written before stages were recorded) is not a move here.
        { id: 'l5', at: T - 4 * DAY, kind: 'moved' },
      ],
    }
    const r = flowRecord(item, 'done')
    expect(r.moves.map((m) => [m.at, m.to])).toEqual([
      [T - 20 * DAY, 'inProgress'],
      [T - 5 * DAY, 'done'],
    ])
    expect(r.startedIn).toBe('backlog')
    expect(r.resolvedAt).toBe(T - 5 * DAY)
  })

  it('reads the same record from moves that arrived without the card', () => {
    const item: Item = { id: 'c1', title: 'Card', typeId: 't-story', createdAt: T - 30 * DAY, resolvedAt: T - 5 * DAY }
    const moves: StageMove[] = [move(T - 5 * DAY, 'done', 'inProgress'), move(T - 20 * DAY, 'inProgress', 'backlog')]
    const fromMoves = flowRecordFromMoves(item, 'done', moves)
    expect(fromMoves).toEqual(flowRecord({ ...item, log: [
      { id: 'a', at: T - 20 * DAY, kind: 'moved', toStage: 'inProgress', fromStage: 'backlog' },
      { id: 'b', at: T - 5 * DAY, kind: 'moved', toStage: 'done', fromStage: 'inProgress' },
    ] }, 'done'))
    // Input order is not the reading's order: the first move names where the card started.
    expect(fromMoves.moves.map((m) => m.to)).toEqual(['inProgress', 'done'])
    expect(fromMoves.startedIn).toBe('backlog')

    // A card with no moves still starts where it sits.
    expect(flowRecordFromMoves(item, 'notStarted', []).startedIn).toBe('notStarted')
  })

  it('a card that has never moved started where it sits; one that has knows from its first entry', () => {
    expect(flowRecord({ id: 'a', title: 'A', typeId: 't-story', createdAt: T }, 'inProgress').startedIn).toBe('inProgress')
    expect(flowRecord({ id: 'b', title: 'B', typeId: 't-story', createdAt: T }, undefined).startedIn).toBe('backlog')
    const moved = rec({ moves: [move(T - 10 * DAY, 'notStarted', 'backlog')], startedIn: 'notStarted' })
    expect(moved.startedIn).toBe('notStarted')
  })

  it('stageAt reads the last move at or before the moment', () => {
    const r = rec({
      createdAt: T - 30 * DAY,
      moves: [move(T - 20 * DAY, 'notStarted', 'backlog'), move(T - 10 * DAY, 'inProgress', 'notStarted'), move(T - 2 * DAY, 'done', 'inProgress')],
    })
    expect(stageAt(r, T - 25 * DAY)).toBe('backlog')
    expect(stageAt(r, T - 20 * DAY)).toBe('notStarted') // inclusive: the moment it landed
    expect(stageAt(r, T - 9 * DAY)).toBe('inProgress')
    expect(stageAt(r, T)).toBe('done')
  })

  it('lead time is committed to resolved; cycle time is first In Progress to resolved', () => {
    const resolved = rec({
      createdAt: T - 30 * DAY,
      resolvedAt: T - 5 * DAY,
      startedIn: 'notStarted', // created straight into a committed column
    })
    expect(committedAt(resolved)).toBe(T - 30 * DAY)
    expect(leadTimes([resolved])).toEqual([25])
    // Never entered In Progress: a lead time but no cycle time.
    expect(cycleTimes([resolved])).toEqual([])

    // Committed later: the lead starts at commitment, not creation, so the backlog wait is in neither.
    const waited = rec({ createdAt: T - 30 * DAY, resolvedAt: T - 5 * DAY, moves: [move(T - 20 * DAY, 'notStarted', 'backlog')] })
    expect(leadTimes([waited])).toEqual([15])
    expect(cycleTimes([waited])).toEqual([])

    // Committed, then worked: cycle runs from the first entry to In Progress.
    const worked = rec({
      createdAt: T - 30 * DAY,
      resolvedAt: T - 5 * DAY,
      moves: [move(T - 20 * DAY, 'notStarted', 'backlog'), move(T - 10 * DAY, 'inProgress', 'notStarted')],
    })
    expect(leadTimes([worked])).toEqual([15])
    expect(cycleTimes([worked])).toEqual([5])

    // Never resolved: no lead and no cycle — a missing number, not a zero.
    const open = rec({ createdAt: T - 30 * DAY, moves: [move(T - 20 * DAY, 'inProgress', 'backlog')] })
    expect(leadTimes([open])).toEqual([])
    expect(cycleTimes([open])).toEqual([])

    // Straight from Backlog to Done: commitment and delivery are the same move, so the lead is
    // that short rather than missing — and there is still no cycle, having never been worked.
    const jumped = rec({ createdAt: T - 30 * DAY, resolvedAt: T - 5 * DAY, moves: [move(T - 6 * DAY, 'done', 'backlog')] })
    expect(committedAt(jumped)).toBe(T - 6 * DAY)
    expect(leadTimes([jumped])).toEqual([1])
    expect(cycleTimes([jumped])).toEqual([])
  })

  it('a card that moved back and forth is timed from its first commit to its last resolve', () => {
    const r = rec({
      createdAt: T - 40 * DAY,
      resolvedAt: T - 2 * DAY,
      moves: [
        move(T - 35 * DAY, 'inProgress', 'backlog'),
        move(T - 20 * DAY, 'done', 'inProgress'),
        move(T - 12 * DAY, 'inProgress', 'done'), // rejected after review
        move(T - 2 * DAY, 'done', 'inProgress'),
      ],
    })
    expect(cycleTimes([r])).toEqual([33]) // first commit → the delivery that stuck
    expect(stageAt(r, T - 15 * DAY)).toBe('done')
    expect(stageAt(r, T - 5 * DAY)).toBe('inProgress') // rejected after review, and it shows
    expect(stageAt(r, T)).toBe('done')
  })

  it('throughput counts resolutions in each week of the window, and only in it', () => {
    const buckets = weeklyBuckets(T, 3)
    expect(buckets).toEqual([T - 14 * DAY, T - 7 * DAY, T])
    const records = [
      rec({ id: 'a', resolvedAt: T - 1 * DAY }),
      rec({ id: 'b', resolvedAt: T - 3 * DAY }),
      rec({ id: 'c', resolvedAt: T - 8 * DAY }),
      rec({ id: 'd', resolvedAt: T - 30 * DAY }), // before the window
      rec({ id: 'e' }), // never resolved
    ]
    expect(throughput(records, buckets)).toEqual([0, 1, 2])
  })

  it('reads starts, completions and predictability from the same weeks', () => {
    const buckets = weeklyBuckets(T, 3) // T-14, T-7, T
    const records = [
      rec({ id: 'early', createdAt: T - 20 * DAY, moves: [move(T - 15 * DAY, 'inProgress', 'backlog')], resolvedAt: T - 10 * DAY }),
      rec({ id: 'mid', createdAt: T - 20 * DAY, moves: [move(T - 8 * DAY, 'inProgress', 'backlog')], resolvedAt: T - 3 * DAY }),
      rec({ id: 'late', createdAt: T - 2 * DAY, startedIn: 'notStarted', resolvedAt: T - 1 * DAY }),
      rec({ id: 'waiting', createdAt: T - 30 * DAY }),
      rec({ id: 'before', createdAt: T - 40 * DAY, moves: [move(T - 30 * DAY, 'inProgress', 'backlog')] }),
    ]
    expect(startedCounts(records, buckets)).toEqual([1, 1, 1])
    expect(throughput(records, buckets)).toEqual([0, 1, 2])
    const stability = throughputStability(records, buckets)
    expect(stability.started).toEqual([1, 1, 1])
    expect(stability.completed).toEqual([0, 1, 2])
    expect(stability.net).toEqual([-1, 0, 1])
    // The first week started work without finishing it; the other two finished at least as much.
    expect(stability.weeksWithMovement).toBe(3)
    expect(stability.completedAtLeastStarted).toBe(2)
    expect(stability).toMatchObject({ mean: 1, median: 1, min: 0, p85: 2, max: 2 })
  })

  it('leaves a quiet week out of the predictability sample', () => {
    const buckets = weeklyBuckets(T, 3)
    const records = [rec({ id: 'only', createdAt: T - 2 * DAY, startedIn: 'inProgress' })]
    const stability = throughputStability(records, buckets)
    expect(stability.weeksWithMovement).toBe(1)
    expect(stability.completedAtLeastStarted).toBe(0)
    expect(throughputStability([], buckets).weeksWithMovement).toBe(0)
  })

  it('reads each week’s cycle shape, and leaves a week with no deliveries empty', () => {
    const buckets = weeklyBuckets(T, 3) // T-14, T-7, T
    const make = (id: string, cycle: number, resolvedAt: number) =>
      rec({
        id,
        createdAt: resolvedAt - cycle * DAY - DAY,
        resolvedAt,
        moves: [move(resolvedAt - cycle * DAY, 'inProgress', 'backlog'), move(resolvedAt, 'done', 'inProgress')],
      })
    const records = [
      make('a', 2, T - 16 * DAY),
      make('b', 4, T - 15 * DAY),
      make('c', 6, T - 20 * DAY),
      make('d', 8, T - 10 * DAY),
      make('e', 10, T - 9 * DAY),
    ]
    const weeks = cycleByWeek(records, buckets)
    expect(weeks[0]).toMatchObject({ n: 3, min: 2, p25: 2, p50: 4, p75: 6, max: 6 })
    expect(weeks[1]).toMatchObject({ n: 2, min: 8, p25: 8, p50: 9, p75: 10, max: 10 })
    expect(weeks[2]).toEqual({ at: T, n: 0 })
  })

  it('the cumulative flow diagram counts where the work is at each boundary', () => {
    const buckets = weeklyBuckets(T, 3) // T-14, T-7, T
    const records = [
      // Skipped a stage: Backlog straight to In Progress.
      rec({ id: 'skip', createdAt: T - 20 * DAY, moves: [move(T - 13 * DAY, 'inProgress', 'backlog')] }),
      // Moved backwards: delivered, then back to In Progress.
      rec({ id: 'back', createdAt: T - 25 * DAY, moves: [move(T - 20 * DAY, 'done', 'backlog'), move(T - 6 * DAY, 'inProgress', 'done')] }),
      // Filed away mid-flight: it left the flow, so it stops being counted.
      rec({ id: 'dropped', createdAt: T - 25 * DAY, archivedAt: T - 8 * DAY, moves: [move(T - 20 * DAY, 'inProgress', 'backlog')] }),
      // Filed away from Done: delivered is a fact the diagram keeps.
      rec({ id: 'filed', createdAt: T - 30 * DAY, resolvedAt: T - 10 * DAY, archivedAt: T - 9 * DAY, moves: [move(T - 10 * DAY, 'done', 'backlog')] }),
      // Not created yet at the first boundary.
      rec({ id: 'later', createdAt: T - 5 * DAY, startedIn: 'notStarted' }),
    ]
    expect(cumulativeFlow(records, buckets)).toEqual([
      // skip has not moved yet, dropped is in flight, filed is still queued, back is delivered
      { backlog: 2, notStarted: 0, inProgress: 1, done: 1 },
      // skip started, dropped left the flow, filed was delivered, back is still delivered
      { backlog: 0, notStarted: 0, inProgress: 1, done: 2 },
      // back was rejected into progress, later arrived — and nothing is smoothed away
      { backlog: 0, notStarted: 1, inProgress: 2, done: 1 },
    ])
  })

  it('in flight is neither delivered nor filed away', () => {
    expect(inFlightAt(rec({ moves: [move(T - 1 * DAY, 'inProgress', 'backlog')] }), T)).toBe(true)
    expect(inFlightAt(rec({ resolvedAt: T - 1 * DAY, moves: [move(T - 1 * DAY, 'done', 'backlog')] }), T)).toBe(false)
    expect(inFlightAt(rec({ archivedAt: T - 1 * DAY, moves: [move(T - 5 * DAY, 'inProgress', 'backlog')] }), T)).toBe(false)
  })

  it('the summary leads with the middle and the tail, and says how many cards it saw', () => {
    const records = [
      rec({ id: 'a', createdAt: T - 20 * DAY, resolvedAt: T - 10 * DAY, startedIn: 'notStarted', moves: [move(T - 15 * DAY, 'inProgress', 'notStarted'), move(T - 10 * DAY, 'done', 'inProgress')] }), // lead 10, cycle 5
      rec({ id: 'b', createdAt: T - 30 * DAY, resolvedAt: T - 10 * DAY, startedIn: 'notStarted', moves: [move(T - 20 * DAY, 'inProgress', 'notStarted'), move(T - 10 * DAY, 'done', 'inProgress')] }), // lead 20, cycle 10
      rec({ id: 'c', createdAt: T - 40 * DAY, resolvedAt: T - 10 * DAY, startedIn: 'notStarted', moves: [move(T - 25 * DAY, 'inProgress', 'notStarted'), move(T - 10 * DAY, 'done', 'inProgress')] }), // lead 30, cycle 15
      rec({ id: 'open', createdAt: T - 5 * DAY, moves: [move(T - 3 * DAY, 'inProgress', 'backlog')] }),
      rec({ id: 'done', createdAt: T - 60 * DAY, resolvedAt: T - 50 * DAY, startedIn: 'notStarted', moves: [move(T - 55 * DAY, 'inProgress', 'notStarted'), move(T - 50 * DAY, 'done', 'inProgress')] }), // lead 10, cycle 5
    ]
    const s = flowSummary(records, T)
    expect(s.inFlight).toBe(1)
    expect(s.delivered).toBe(4)
    expect(s.lead).toEqual({ n: 4, p50: 15, p85: 30, p95: 30 })
    // Cycle times 5, 10, 15, 5: the middle two average to 7.5, the tail is 15.
    expect(s.cycle).toEqual({ n: 4, p50: 7.5, p85: 15, p95: 15 })
    // Even counts average the middle two: 10, 20, 30, 40 → 25.
    expect(median([10, 40, 20, 30])).toBe(25)
    expect(percentile([10, 20, 30, 40], 50)).toBe(20)
    expect(median([])).toBeUndefined()
    expect(percentile([], 85)).toBeUndefined()
    expect(sampleStats([])).toEqual({ n: 0, p50: undefined, p85: undefined, p95: undefined })
    expect(sampleStats([10, 20, 30, 40])).toEqual({ n: 4, p50: 25, p85: 40, p95: 40 })
  })
})


describe("the Flow view's window", () => {
  it('a fixed window starts that many weeks back; all history has no start', () => {
    expect(windowStart(4, T)).toBe(T - 4 * 7 * DAY)
    expect(windowStart(12, T)).toBe(T - 12 * 7 * DAY)
    expect(windowStart('all', T)).toBeUndefined()
  })

  it('draws one bucket per week, and starts all history at the oldest card', () => {
    const fixed = bucketsFor(4, [], T)
    expect(fixed).toHaveLength(4)
    expect(fixed[fixed.length - 1]).toBe(T)
    expect(fixed[0]).toBe(T - 3 * 7 * DAY)

    // The oldest card is 30 days back: five weekly boundaries, the last one now.
    const all = bucketsFor('all', [rec({ createdAt: T - 30 * DAY }), rec({ createdAt: T - 2 * DAY })], T)
    expect(all).toHaveLength(5)
    expect(all[all.length - 1]).toBe(T)

    // A decade of history is still two years of buckets, and no more.
    const capped = bucketsFor('all', [rec({ createdAt: T - 900 * DAY })], T)
    expect(capped).toHaveLength(MAX_ALL_WEEKS)
  })

  it("the window narrows the delivery sample, not the board's state now", () => {
    const records = [
      rec({ id: 'inside', createdAt: T - 20 * DAY, resolvedAt: T - 2 * DAY, moves: [move(T - 2 * DAY, 'done', 'notStarted')] }),
      rec({ id: 'before', createdAt: T - 60 * DAY, resolvedAt: T - 40 * DAY, moves: [move(T - 40 * DAY, 'done', 'notStarted')] }),
      rec({ id: 'open', createdAt: T - 5 * DAY, moves: [move(T - 3 * DAY, 'inProgress', 'backlog')] }),
    ]
    const all = flowSummary(records, T)
    expect(all.lead.n).toBe(2)
    expect(all.inFlight).toBe(1)
    expect(all.delivered).toBe(2)
    // Neither delivered card was ever committed before its delivery move, so neither has a
    // committed window to be efficient in — no figure, rather than a false zero.
    expect(all.flowEfficiency).toEqual({ n: 0, median: undefined })
    // The lead clock starts at commitment: the inside card committed as it delivered.
    expect(all.lead.p50).toBe(0)

    const windowed = flowSummary(records, T, windowStart(4, T))
    expect(windowed.lead.n).toBe(1)
    expect(windowed.flowEfficiency.n).toBe(0)
    expect(windowed.lead.p50).toBe(0)
    // Still a fact about the board now, however narrow the delivery sample is.
    expect(windowed.inFlight).toBe(1)
    expect(windowed.delivered).toBe(2)
  })

  it('the summary efficiency is the median share across the delivered sample', () => {
    const records = [
      rec({
        id: 'a',
        createdAt: T - 4 * DAY,
        resolvedAt: T,
        moves: [move(T - 1 * DAY, 'inProgress', 'backlog'), move(T, 'done', 'inProgress')],
      }), // committed T-1, active the whole window → 1
      rec({
        id: 'b',
        createdAt: T - 10 * DAY,
        resolvedAt: T - 5 * DAY,
        moves: [
          move(T - 9 * DAY, 'notStarted', 'backlog', 'queue'),
          move(T - 7 * DAY, 'inProgress', 'notStarted', 'active'),
          move(T - 5 * DAY, 'done', 'inProgress', 'active'),
        ],
      }), // committed T-9: 2 days queued, 2 active → 0.5
      rec({ id: 'open', createdAt: T - 5 * DAY, moves: [move(T - 3 * DAY, 'inProgress', 'backlog')] }),
    ]
    const s = flowSummary(records, T)
    expect(s.flowEfficiency.n).toBe(2)
    expect(s.flowEfficiency.median).toBeCloseTo(0.75)
    // The window follows the same delivered sample as lead and cycle.
    expect(flowSummary(records, T, T - 4 * DAY).flowEfficiency).toEqual({ n: 1, median: 1 })
  })

  it('reads backlog health apart from delivery: count and ages of what still waits', () => {
    const records = [
      rec({ id: 'old', title: 'Oldest wait', createdAt: T - 30 * DAY }),
      rec({ id: 'mid', title: 'Mid wait', createdAt: T - 10 * DAY }),
      rec({ id: 'fresh', title: 'Fresh wait', createdAt: T - 2 * DAY }),
      rec({ id: 'worked', createdAt: T - 40 * DAY, moves: [move(T - 4 * DAY, 'inProgress', 'backlog')] }),
      rec({ id: 'done', createdAt: T - 40 * DAY, resolvedAt: T - 1 * DAY, moves: [move(T - 1 * DAY, 'done', 'backlog')] }),
    ]
    const s = flowSummary(records, T)
    expect(s.backlog.n).toBe(3)
    expect(s.backlog.medianDays).toBe(10)
    expect(s.backlog.oldest).toEqual({ title: 'Oldest wait', days: 30 })
    // None of the backlog is in the delivery figures: the one delivered card is the whole sample.
    expect(s.delivered).toBe(1)
    expect(s.lead.n).toBe(1)
  })

  it('deliveredSince keeps exactly the cards resolved after the start', () => {
    const records = [
      rec({ id: 'in', resolvedAt: T - 1 * DAY }),
      rec({ id: 'out', resolvedAt: T - 30 * DAY }),
      rec({ id: 'open' }),
    ]
    expect(deliveredSince(records, T - 7 * DAY).map((r) => r.id)).toEqual(['in'])
    expect(deliveredSince(records).map((r) => r.id)).toEqual(['in', 'out'])
  })
})

describe('the cycle time scatter', () => {
  it('draws delivered cards in the window, oldest completion first', () => {
    const records = [
      rec({
        id: 'later',
        title: 'Later',
        createdAt: T - 20 * DAY,
        resolvedAt: T - 2 * DAY,
        moves: [move(T - 12 * DAY, 'inProgress', 'backlog'), move(T - 2 * DAY, 'done', 'inProgress')],
      }),
      rec({
        id: 'earlier',
        title: 'Earlier',
        createdAt: T - 30 * DAY,
        resolvedAt: T - 10 * DAY,
        moves: [move(T - 20 * DAY, 'inProgress', 'backlog'), move(T - 10 * DAY, 'done', 'inProgress')],
      }),
      rec({ id: 'before', resolvedAt: T - 40 * DAY, moves: [move(T - 40 * DAY, 'done', 'backlog')] }),
      rec({ id: 'open', createdAt: T - 5 * DAY }),
    ]

    const points = scatterPoints(records, T - 14 * DAY)
    expect(points.map((p) => p.id)).toEqual(['earlier', 'later'])
    // Lead runs from commitment (the In Progress move out of Backlog here), cycle from In Progress.
    expect(points[0]).toMatchObject({ lead: 10, cycle: 10 })
    expect(points[1]).toMatchObject({ lead: 10, cycle: 10 })
    // All history still cannot plot 'before': delivered straight from Backlog, it has no cycle.
    expect(scatterPoints(records).map((p) => p.id)).toEqual(['earlier', 'later'])
  })

  it('skips a resolved card whose history never left Backlog: it has no cycle to plot', () => {
    const inconsistent = rec({ id: 'no-commit', resolvedAt: T - 2 * DAY, moves: [] })
    expect(scatterPoints([inconsistent])).toEqual([])
  })
})

describe('aging work', () => {
  it('ages open cards from the placement stamp, then the last move, then creation', () => {
    const stamped = rec({ id: 'stamped', createdAt: T - 30 * DAY, moves: [move(T - 10 * DAY, 'inProgress', 'backlog')] })
    const moved = rec({ id: 'moved', createdAt: T - 30 * DAY, moves: [move(T - 6 * DAY, 'inProgress', 'backlog')] })
    const fresh = rec({ id: 'fresh', createdAt: T - 4 * DAY, moves: [] })
    const entries = aging([stamped, moved, fresh], T, (record) => (record.id === 'stamped' ? T - 2 * DAY : undefined))

    const byId = new Map(entries.map((entry) => [entry.id, entry]))
    expect(byId.get('stamped')?.daysInColumn).toBe(2)
    expect(byId.get('stamped')?.daysSinceCommit).toBe(10)
    expect(byId.get('moved')?.daysInColumn).toBe(6)
    expect(byId.get('fresh')?.daysInColumn).toBe(4)
    // Never left Backlog: open, but not committed, so there is no cycle clock.
    expect(byId.get('fresh')?.daysSinceCommit).toBeUndefined()
  })

  it('leaves out done work and work filed away', () => {
    const done = rec({ id: 'done', resolvedAt: T - DAY, moves: [move(T - DAY, 'done', 'inProgress')] })
    const filed = rec({ id: 'filed', archivedAt: T - 2 * DAY, moves: [move(T - 20 * DAY, 'inProgress', 'backlog')] })
    const still = rec({ id: 'still', createdAt: T - 20 * DAY, moves: [move(T - 20 * DAY, 'inProgress', 'backlog')] })
    const entries = aging([done, filed, still], T)
    expect(entries.map((entry) => entry.id)).toEqual(['still'])
  })

  it('orders the oldest commitment first', () => {
    const young = rec({ id: 'young', createdAt: T - 5 * DAY, moves: [move(T - 3 * DAY, 'inProgress', 'backlog')] })
    const old = rec({ id: 'old', createdAt: T - 40 * DAY, moves: [move(T - 35 * DAY, 'inProgress', 'backlog')] })
    const waiting = rec({ id: 'waiting', createdAt: T - 60 * DAY, moves: [] })
    expect(aging([young, old, waiting], T).map((entry) => entry.id)).toEqual(['old', 'young', 'waiting'])
  })
})

describe('stage cycle time and aging', () => {
  it('summarises delivered stage time per stage, with independent samples', () => {
    const worked = rec({
      id: 'worked',
      createdAt: T - 10 * DAY,
      resolvedAt: T - 2 * DAY,
      startedIn: 'committed',
      moves: [move(T - 6 * DAY, 'inProgress', 'committed'), move(T - 2 * DAY, 'done', 'inProgress')],
    })
    const skipped = rec({
      id: 'skipped',
      createdAt: T - 9 * DAY,
      resolvedAt: T - 7 * DAY,
      startedIn: 'committed',
      moves: [move(T - 7 * DAY, 'done', 'committed')],
    })
    const open = rec({
      id: 'open',
      createdAt: T - 8 * DAY,
      startedIn: 'committed',
      moves: [move(T - 5 * DAY, 'inProgress', 'committed')],
    })
    const summaries = stageTimeSummaries([worked, skipped, open], T)
    const committed = summaries.find((s) => s.stage === 'committed')!
    const inProgress = summaries.find((s) => s.stage === 'inProgress')!
    expect(committed.n).toBe(2)
    expect(committed.p50).toBeCloseTo(3) // (4 + 2) / 2 days
    expect(inProgress.n).toBe(1)
    expect(inProgress.p50).toBeCloseTo(4)
    expect(inProgress.p85).toBeCloseTo(4)

    // The window narrows the delivered sample, not the open card or older deliveries.
    const recent = stageTimeSummaries([worked, skipped, open], T, T - 4 * DAY)
    expect(recent.find((s) => s.stage === 'committed')?.n).toBe(1)
    expect(recent.find((s) => s.stage === 'inProgress')?.n).toBe(1)
  })

  it('folds legacy Not Started into Committed and excludes the backlog wait', () => {
    const legacy = rec({
      id: 'legacy',
      createdAt: T - 20 * DAY,
      resolvedAt: T - 2 * DAY,
      startedIn: 'backlog',
      moves: [
        move(T - 12 * DAY, 'notStarted', 'backlog'),
        move(T - 8 * DAY, 'inProgress', 'notStarted'),
        move(T - 2 * DAY, 'done', 'inProgress'),
      ],
    })
    const summaries = stageTimeSummaries([legacy], T)
    expect(summaries.find((s) => s.stage === 'committed')).toMatchObject({ n: 1, p50: 4 })
    expect(summaries.find((s) => s.stage === 'inProgress')).toMatchObject({ n: 1, p50: 6 })
  })

  it('ages open cards in their current stage, ignoring same-stage moves', () => {
    const committed = rec({
      id: 'committed',
      createdAt: T - 5 * DAY,
      startedIn: 'committed',
      blocked: [{ from: T - 2 * DAY }],
    })
    const moved = rec({
      id: 'moved',
      createdAt: T - 10 * DAY,
      startedIn: 'committed',
      moves: [
        move(T - 3 * DAY, 'inProgress', 'committed'),
        move(T - 1 * DAY, 'inProgress', 'inProgress'),
      ],
    })
    const back = rec({
      id: 'back',
      createdAt: T - 10 * DAY,
      startedIn: 'committed',
      moves: [move(T - 5 * DAY, 'inProgress', 'committed'), move(T - 1 * DAY, 'committed', 'inProgress')],
    })
    const entries = stageAging([committed, moved, back], T)
    const byId = new Map(entries.map((entry) => [entry.id, entry]))
    expect(byId.get('committed')).toMatchObject({ stage: 'committed', ageDays: 5, blocked: true })
    expect(byId.get('moved')).toMatchObject({ stage: 'inProgress', ageDays: 3 })
    expect(byId.get('moved')?.daysSinceCommit).toBeCloseTo(10)
    expect(byId.get('back')).toMatchObject({ stage: 'committed', ageDays: 1 })
    // Committed work comes before In Progress, oldest first.
    expect(entries.map((entry) => entry.id)).toEqual(['committed', 'back', 'moved'])
  })

  it('leaves done, filed and discovery work out of stage aging', () => {
    const done = rec({
      id: 'done',
      createdAt: T - 8 * DAY,
      resolvedAt: T - 1 * DAY,
      startedIn: 'committed',
      moves: [move(T - 1 * DAY, 'done', 'committed')],
    })
    const filed = rec({
      id: 'filed',
      createdAt: T - 8 * DAY,
      archivedAt: T - 2 * DAY,
      startedIn: 'inProgress',
    })
    const option = rec({ id: 'option', createdAt: T - 8 * DAY, startedIn: 'ideas' })
    expect(stageAging([done, filed, option], T)).toEqual([])
  })
})

describe('WIP by age', () => {
  it('splits work in flight by age since commitment, and leaves Backlog, Done and filed work out', () => {
    const fresh = rec({ id: 'fresh', createdAt: T - 3 * DAY, moves: [move(T - 2 * DAY, 'inProgress', 'backlog')] })
    const week = rec({ id: 'week', createdAt: T - 20 * DAY, moves: [move(T - 6 * DAY, 'notStarted', 'backlog')] })
    const old = rec({ id: 'old', createdAt: T - 30 * DAY, moves: [move(T - 15 * DAY, 'inProgress', 'backlog')] })
    const backlog = rec({ id: 'backlog' })
    const done = rec({
      id: 'done',
      resolvedAt: T - DAY,
      moves: [move(T - 10 * DAY, 'inProgress', 'backlog'), move(T - DAY, 'done', 'inProgress')],
    })
    const archived = rec({ id: 'archived', archivedAt: T - 2 * DAY, moves: [move(T - 20 * DAY, 'inProgress', 'backlog')] })
    expect(wipAgesAt([fresh, week, old, backlog, done, archived], T)).toEqual({ le1: 0, le7: 2, le14: 0, gt14: 1 })
  })

  it('counts a card created into a committed stage from creation, with inclusive day boundaries', () => {
    const one = rec({ id: 'one', createdAt: T - DAY, startedIn: 'inProgress' })
    const two = rec({ id: 'two', createdAt: T - 2 * DAY, startedIn: 'notStarted' })
    const seven = rec({ id: 'seven', createdAt: T - 7 * DAY, startedIn: 'inProgress' })
    const eight = rec({ id: 'eight', createdAt: T - 8 * DAY, startedIn: 'inProgress' })
    const fourteen = rec({ id: 'fourteen', createdAt: T - 14 * DAY, startedIn: 'inProgress' })
    expect(wipAgesAt([one, two, seven, eight, fourteen], T)).toEqual({ le1: 1, le7: 2, le14: 2, gt14: 0 })
  })

  it('draws one point per day, ending at now, with the total on top', () => {
    const boundaries = dailyBuckets(T - 3 * DAY, T)
    expect(boundaries).toHaveLength(3)
    expect(boundaries[boundaries.length - 1]).toBe(T)
    const card = rec({ id: 'a', createdAt: T - 10 * DAY, moves: [move(T - 5 * DAY, 'inProgress', 'backlog')] })
    const series = wipAgeSeries([card], boundaries)
    expect(series).toHaveLength(3)
    expect(series.map((point) => point.total)).toEqual([1, 1, 1])
    expect(series[0].counts).toEqual({ le1: 0, le7: 1, le14: 0, gt14: 0 })
  })
})

describe('the histograms', () => {
  it('counts whole days, keeps the empty buckets, and folds the tail into one', () => {
    const buckets = histogram([0, 0.4, 1, 1.9, 2, 60, 61, 100], 1, 60)
    expect(buckets[0]).toEqual({ from: 0, to: 1, count: 2 })
    expect(buckets[1]).toEqual({ from: 1, to: 2, count: 2 })
    expect(buckets[2]).toEqual({ from: 2, to: 3, count: 1 })
    // Days 3–59 are present with nothing in them, because the gap is part of the shape.
    expect(buckets).toHaveLength(61)
    expect(buckets[3]).toEqual({ from: 3, to: 4, count: 0 })
    expect(buckets[60]).toEqual({ from: 60, to: 61, count: 3, tail: true })
  })

  it('groups into wider buckets and answers nothing for an empty sample', () => {
    expect(histogram([0, 1, 2, 3], 2)).toEqual([
      { from: 0, to: 2, count: 2 },
      { from: 2, to: 4, count: 2 },
    ])
    expect(histogram([])).toEqual([])
  })
})

describe('how much history there is', () => {
  it('names the first move and how many cards have any', () => {
    const moved = rec({ id: 'moved', moves: [move(T - 20 * DAY, 'inProgress', 'backlog'), move(T - 5 * DAY, 'done', 'inProgress')] })
    const still = rec({ id: 'still' })
    expect(firstRecordedMove([moved, still])).toBe(T - 20 * DAY)
    expect(firstRecordedMove([still])).toBeUndefined()
    expect(moveCoverage([moved, still])).toEqual({ withMoves: 1, total: 2 })
    expect(moveCoverage([])).toEqual({ withMoves: 0, total: 0 })
  })
})

describe('the service level expectation', () => {
  it('reads the chosen share of the cycle times in the window', () => {
    const make = (id: string, days: number, resolvedAt: number) =>
      rec({
        id,
        createdAt: T - 60 * DAY,
        resolvedAt,
        moves: [move(resolvedAt - days * DAY, 'inProgress', 'backlog'), move(resolvedAt, 'done', 'inProgress')],
      })
    const records = [
      make('a', 2, T - 10 * DAY),
      make('b', 4, T - 9 * DAY),
      make('c', 6, T - 8 * DAY),
      make('d', 8, T - 7 * DAY),
      make('old', 20, T - 60 * DAY),
    ]
    expect(serviceLevel(records, T - 14 * DAY, 50)).toEqual({ share: 50, days: 4, n: 4 })
    expect(serviceLevel(records, T - 14 * DAY, 85)).toEqual({ share: 85, days: 8, n: 4 })
    // All history includes the old card.
    expect(serviceLevel(records, undefined, 85)).toEqual({ share: 85, days: 20, n: 5 })
    expect(serviceLevel([], undefined)).toEqual({ share: 85, days: undefined, n: 0 })
  })

  it('answers the day-first question from the same sample', () => {
    const values = [2, 4, 6, 8]
    expect(serviceLevelOf(values, 50)).toEqual({ share: 50, days: 4, n: 4 })
    expect(serviceLevelOf(values, 87.5)).toEqual({ share: 87.5, days: 8, n: 4 })
    expect(serviceLevelOf([], 90)).toEqual({ share: 90, days: undefined, n: 0 })
    expect(shareWithinDays(values, 5)).toBe(50)
    expect(shareWithinDays(values, 8)).toBe(100)
    expect(shareWithinDays(values, 0)).toBe(0)
    expect(shareWithinDays([], 5)).toBeUndefined()
    expect(shareWithinDays(values, -1)).toBeUndefined()
    expect(shareWithinDays(values, Number.NaN)).toBeUndefined()
  })
})

describe('the forecast', () => {
  const weeks = (n: number) => weeklyBuckets(T, n)

  it('turns a constant throughput into an exact completion week', () => {
    const forecast = forecastWhen(10, [2, 2, 2, 2, 2, 2, 2, 2], T, { trials: 50 })
    expect(forecast.ok).toBe(true)
    if (!forecast.ok) return
    expect(forecast.weeks).toEqual({ p50: 5, p85: 5, p95: 5 })
    expect(forecast.dates.p85).toBe(T + 5 * 7 * DAY)
    expect(forecast.trials).toBe(50)
  })

  it('answers the same way twice, and keeps the percentiles in order', () => {
    const first = forecastWhen(12, [0, 1, 2, 3, 4], T, { trials: 500, seed: 7 })
    const second = forecastWhen(12, [0, 1, 2, 3, 4], T, { trials: 500, seed: 7 })
    expect(first).toEqual(second)
    if (!first.ok) throw new Error('expected a forecast')
    expect(first.weeks.p50).toBeLessThanOrEqual(first.weeks.p85!)
    expect(first.weeks.p85).toBeLessThanOrEqual(first.weeks.p95!)
    expect(first.dates.p50).toBe(T + first.weeks.p50! * 7 * DAY)
  })

  it('refuses with the reason, not with a number', () => {
    expect(forecastWhen(0, [1, 2, 3, 4], T)).toMatchObject({ ok: false, reason: 'no-scope' })
    expect(forecastWhen(5, [0, 0, 0, 0], T)).toMatchObject({ ok: false, reason: 'no-throughput' })
    expect(forecastWhen(5, [1, 1, 1], T)).toMatchObject({ ok: false, reason: 'thin-history' })
    expect(forecastWhen(5, [1, 1, 1, 1, 1], T)).toMatchObject({ ok: false, reason: 'thin-history', delivered: 5 })
  })

  it('counts only committed open cards unless Backlog is asked for', () => {
    const records = [
      rec({ id: 'backlog', createdAt: T - 10 * DAY }),
      rec({ id: 'committed', createdAt: T - 10 * DAY, moves: [move(T - 5 * DAY, 'inProgress', 'backlog')] }),
      rec({ id: 'done', resolvedAt: T - DAY, moves: [move(T - DAY, 'done', 'inProgress')] }),
    ]
    expect(openScope(records, T)).toBe(1)
    expect(openScope(records, T, true)).toBe(2)
    expect(weeks(4)).toHaveLength(4) // the helper used above matches the bucket axis
  })
})

describe('how many by a date', () => {
  it('counts the deliveries the same model makes by the date', () => {
    const horizon = 5 * 7 * DAY
    const byDate = forecastBy(10, [2, 2, 2, 2, 2, 2, 2, 2], T, T + horizon, { trials: 50 })
    expect(byDate.ok).toBe(true)
    if (!byDate.ok) return
    expect(byDate.counts).toEqual({ p50: 10, p85: 10, p95: 10 })
    expect(byDate.share).toBe(1)

    const sooner = forecastBy(10, [2, 2, 2, 2, 2, 2, 2, 2], T, T + 2 * 7 * DAY, { trials: 50 })
    if (!sooner.ok) throw new Error('expected an answer')
    expect(sooner.counts).toEqual({ p50: 4, p85: 4, p95: 4 })
    expect(sooner.share).toBe(0)
    expect(forecastBy(10, [2, 2, 2, 2, 2, 2, 2, 2], T, T + 2 * 7 * DAY, { atLeast: 4 }).ok).toBe(true)
  })

  it('refuses a date that has passed and the same thin histories as the when-forecast', () => {
    expect(forecastBy(5, [1, 2, 3, 4], T, T - DAY)).toMatchObject({ ok: false, reason: 'past-date' })
    expect(forecastBy(0, [1, 2, 3, 4], T, T + DAY)).toMatchObject({ ok: false, reason: 'no-scope' })
    expect(forecastBy(5, [0, 0, 0, 0], T, T + DAY)).toMatchObject({ ok: false, reason: 'no-throughput' })
    expect(forecastBy(5, [1, 1, 1], T, T + DAY)).toMatchObject({ ok: false, reason: 'thin-history' })
  })
})

describe('a card’s recorded life, stage by stage', () => {
  it('starts at creation, not at the first move, and stops when the card is filed', () => {
    const record = rec({ createdAt: T - 30 * DAY, resolvedAt: T - 5 * DAY })
    const stats = flowStats(record, T)
    expect(stats.start).toBe(T - 30 * DAY)
    expect(stats.stop).toBe(T - 5 * DAY)
    expect(stats.total).toBe(25 * DAY)
    expect(stats.segments.find((s) => s.stage === 'backlog')?.ms).toBe(25 * DAY)
    expect(stats.segments.find((s) => s.stage === 'backlog')?.share).toBe(1)
  })

  it('splits a card between the stages it sat in', () => {
    const record = rec({
      createdAt: T - 30 * DAY,
      moves: [move(T - 20 * DAY, 'inProgress', 'backlog'), move(T - 8 * DAY, 'done', 'inProgress')],
    })
    const stats = flowStats(record, T)
    expect(stats.total).toBe(30 * DAY)
    expect(stats.segments.map((s) => [s.stage, s.ms / DAY])).toEqual([
      ['backlog', 10],
      ['notStarted', 0],
      ['inProgress', 12],
      ['done', 8],
    ])
    expect(stats.waitingMs / DAY).toBe(10)
    expect(stats.workingMs / DAY).toBe(12)
    expect(stats.finishedMs / DAY).toBe(8)
  })

  it('stops at the archive when the card was filed before it was done', () => {
    const record = rec({
      createdAt: T - 30 * DAY,
      archivedAt: T - 10 * DAY,
      moves: [move(T - 20 * DAY, 'inProgress', 'backlog')],
    })
    const stats = flowStats(record, T)
    expect(stats.stop).toBe(T - 10 * DAY)
    expect(stats.currentStage).toBe('inProgress')
    expect(stats.total / DAY).toBe(20)
  })

  it('ignores a move after the stop, a duplicate stage and a negative interval', () => {
    const record = rec({
      createdAt: T - 30 * DAY,
      resolvedAt: T - 5 * DAY,
      startedIn: 'backlog',
      moves: [
        move(T - 20 * DAY, 'backlog', 'backlog'),
        move(T - 4 * DAY, 'done', 'backlog'),
        move(T - 2 * DAY, 'inProgress', 'done'),
      ],
    })
    const stats = flowStats(record, T)
    expect(stats.stop).toBe(T - 5 * DAY)
    expect(stats.segments.find((s) => s.stage === 'backlog')?.ms).toBe(25 * DAY)
    expect(stats.segments.find((s) => s.stage === 'inProgress')?.ms).toBe(0)
    expect(stats.currentStage).toBe('backlog')
  })

  it('names the active share since commitment flow efficiency, and says nothing outside it', () => {
    const record = rec({
      createdAt: T - 6 * DAY,
      resolvedAt: T,
      moves: [
        move(T - 3 * DAY, 'notStarted', 'backlog', 'queue'),
        move(T - 1 * DAY, 'inProgress', 'notStarted', 'active'),
        move(T, 'done', 'inProgress', 'active'),
      ],
    })
    // 3 days in Backlog (outside the window), then committed: 2 days queued, 1 day active.
    expect(flowStats(record, T).flowEfficiency).toBeCloseTo(1 / 3)
    expect(flowEfficiencyOf(record, T)).toBeCloseTo(1 / 3)
    // Still in Backlog: no commitment, no window, no figure. And no recorded time at all likewise.
    expect(flowEfficiencyOf(rec({ createdAt: T - 4 * DAY }), T)).toBeUndefined()
    expect(flowEfficiencyOf(rec({ createdAt: T }), T)).toBeUndefined()
  })

  it('counts blocked time in an Active lane as waiting, not work', () => {
    const base = {
      createdAt: T - 6 * DAY,
      resolvedAt: T,
      moves: [
        move(T - 4 * DAY, 'notStarted', 'backlog', 'active'),
        move(T, 'done', 'notStarted', 'active'),
      ],
    }
    // Committed at T-4, two days blocked inside the Active lane, two days working: half.
    const blocked = rec({ ...base, blocked: [{ from: T - 4 * DAY, to: T - 2 * DAY }] })
    expect(flowStats(blocked, T).flowEfficiency).toBeCloseTo(0.5)
    // The same block reported twice (a local and a remote copy) is subtracted once.
    const doubled = rec({ ...base, blocked: [{ from: T - 4 * DAY, to: T - 2 * DAY }, { from: T - 4 * DAY, to: T - 2 * DAY }] })
    expect(flowStats(doubled, T).flowEfficiency).toBeCloseTo(0.5)
    // Blocked time in a Queue lane was never active: it changes nothing.
    const queued = rec({
      createdAt: T - 6 * DAY,
      resolvedAt: T,
      moves: [
        move(T - 4 * DAY, 'notStarted', 'backlog', 'queue'),
        move(T - 2 * DAY, 'inProgress', 'notStarted', 'active'),
        move(T, 'done', 'inProgress', 'active'),
      ],
      blocked: [{ from: T - 4 * DAY, to: T - 2 * DAY }],
    })
    expect(flowStats(queued, T).flowEfficiency).toBeCloseTo(0.5)
    // An open block runs to the stop: blocked from commitment to delivery reads zero.
    const stillBlocked = rec({ ...base, blocked: [{ from: T - 4 * DAY }] })
    expect(flowStats(stillBlocked, T).flowEfficiency).toBeCloseTo(0)
    // No blocked history on the record: the lane reading alone, as before.
    expect(flowStats(rec(base), T).flowEfficiency).toBeCloseTo(1)
  })

  it('pairs blocked entries into spans, first block wins and an open block stays open', () => {
    const entries = [
      { id: 'b2', at: T - 2 * DAY, kind: 'blocked' },
      { id: 'b1', at: T - 5 * DAY, kind: 'blocked' },
      { id: 'u1', at: T - 3 * DAY, kind: 'unblocked' },
      { id: 'u0', at: T - 9 * DAY, kind: 'unblocked' },
      { id: 'b3', at: T - 1 * DAY, kind: 'blocked' },
    ]
    expect(blockedSpans(entries, T - 10 * DAY)).toEqual([
      { from: T - 5 * DAY, to: T - 3 * DAY },
      { from: T - 2 * DAY },
    ])
    // A block logged before creation is clamped to it, as the drawer reading has always done.
    expect(blockedSpans([{ id: 'b0', at: T - 20 * DAY, kind: 'blocked' }], T - 10 * DAY)).toEqual([{ from: T - 10 * DAY }])
  })

  it('reads a card with no moves as its current stage since creation', () => {
    const record = rec({ createdAt: T - 4 * DAY, startedIn: 'inProgress' })
    const stats = flowStats(record, T)
    expect(stats.total).toBe(4 * DAY)
    expect(stats.currentStage).toBe('inProgress')
    expect(stats.workingMs).toBe(4 * DAY)
  })
})

describe('the drawer’s card reading', () => {
  const logEntry = (at: number, kind: ItemLogEntry['kind'], boardId?: string): ItemLogEntry => ({
    id: `${kind}-${at}`,
    at,
    kind,
    ...(boardId ? { boardId } : {}),
  })

  it('has an open age but no cycle while the card is still in Backlog', () => {
    const reading = cardFlowReading(rec({ createdAt: T - 12 * DAY }), [], T)
    expect(reading.openMs).toBe(12 * DAY)
    expect(reading.cycleMs).toBeUndefined()
    expect(reading.currentMs).toBe(12 * DAY)
  })

  it('counts lead from commitment and cycle from first entering In Progress', () => {
    const reading = cardFlowReading(
      rec({ createdAt: T - 30 * DAY, moves: [move(T - 18 * DAY, 'inProgress', 'backlog')] }),
      [],
      T,
    )
    expect(reading.committedAt).toBe(T - 18 * DAY)
    expect(reading.leadMs).toBe(18 * DAY)
    expect(reading.cycleMs).toBe(18 * DAY)
    expect(reading.currentSince).toBe(T - 18 * DAY)
    expect(reading.currentMs).toBe(18 * DAY)
  })

  it('stops a delivered card’s clocks at resolvedAt and counts its backward moves', () => {
    const reading = cardFlowReading(
      rec({
        createdAt: T - 30 * DAY,
        resolvedAt: T - 4 * DAY,
        moves: [
          move(T - 20 * DAY, 'inProgress', 'backlog'),
          move(T - 12 * DAY, 'notStarted', 'inProgress'),
          move(T - 4 * DAY, 'done', 'notStarted'),
        ],
      }),
      [logEntry(T - 10 * DAY, 'blocked'), logEntry(T - 6 * DAY, 'unblocked')],
      T,
    )
    // Committed and first In Progress at T-20, delivered at T-4: both clocks read 16 days.
    expect(reading.leadMs).toBe(16 * DAY)
    expect(reading.cycleMs).toBe(16 * DAY)
    expect(reading.blockedMs).toBe(4 * DAY)
    expect(reading.currentBlockMs).toBeUndefined()
    expect(reading.backwardMoves).toBe(1)
    expect(reading.lastMoveAt).toBe(T - 4 * DAY)
    expect(reading.currentMs).toBe(0)
  })

  it('adds an open block up to the stop and reads only this board’s blocks', () => {
    const record = rec({ createdAt: T - 20 * DAY })
    const at = (days: number) => T - days * DAY
    const reading = cardFlowReading(
      record,
      [
        logEntry(at(15), 'blocked', 'b-1'),
        logEntry(at(14), 'unblocked', 'b-1'),
        logEntry(at(10), 'blocked', 'b-1'),
        logEntry(at(9), 'blocked', 'b-2'),
        logEntry(at(2), 'unblocked', 'b-2'),
      ],
      T,
      'b-1',
    )
    expect(reading.blockedMs).toBe(11 * DAY)
    expect(reading.currentBlockMs).toBe(10 * DAY)
  })

  it('does not count a move after the stop as the current position', () => {
    const reading = cardFlowReading(
      rec({
        createdAt: T - 30 * DAY,
        archivedAt: T - 10 * DAY,
        moves: [move(T - 20 * DAY, 'inProgress', 'backlog'), move(T - 2 * DAY, 'done', 'inProgress')],
      }),
      [],
      T,
    )
    expect(reading.stop).toBe(T - 10 * DAY)
    expect(reading.currentStage).toBe('inProgress')
    expect(reading.lastMoveAt).toBe(T - 20 * DAY)
    expect(reading.backwardMoves).toBe(0)
  })
})
