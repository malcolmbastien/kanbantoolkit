import { describe, expect, it } from 'vitest'
import {
  forecastInitiativeCapacity,
  forecastInitiativesWhen,
  initiativeTargetRisk,
  likelyInitiativeFinish,
  MAX_ALL_PLANNING_MONTHS,
  nextQuarterEnd,
  planningBuckets,
  planningBucketsForCount,
  planningCommitments,
  planningDelivered,
  planningDeliveryByMonth,
  planningDeliveryStats,
  planningDeliveryTimes,
  planningForecastFinishCounts,
  planningFutureMonths,
  planningMonthDelivered,
  planningOpenSeries,
  planningTargetDate,
  planningTargetDemand,
  planningInitiatives,
  planningLeaves,
  planningRecord,
  planningThroughput,
  planningWindowStart,
  type InitiativePlanRecord,
} from './initiativePlanning'
import { isPlanningWindow } from './planningWindow'
import type { Graph } from './derive'
import type { Edge, IssueType, Item, Lane, Placement, Stage } from './types'
import type { StageMove } from './metrics'

const DAY = 86_400_000
const T = new Date(2026, 9, 15, 12).getTime()
const monthEnd = (year: number, month: number) => new Date(year, month + 1, 0, 23, 59, 59, 999).getTime()
const monthStart = (year: number, month: number) => new Date(year, month, 1, 0, 0, 0, 0).getTime()

const initiativeType = 't-initiative'
const types: IssueType[] = [
  { id: initiativeType, name: 'Initiative', color: '#6366f1' },
  { id: 't-story', name: 'User Story', color: '#0ea5e9' },
]

const lane = (id: string, stage: Stage, boardId = 'b-1'): Lane => ({
  id,
  boardId,
  parentId: null,
  order: 0,
  name: stage,
  flowId: stage === 'backlog' ? 'f-init' : 'f-init',
  stage,
})

const item = (id: string, over: Partial<Item> = {}): Item => ({
  id,
  title: id,
  typeId: 't-story',
  createdAt: T - 100 * DAY,
  ...over,
})

const placement = (itemId: string, laneId: string, boardId = 'b-1', laneEnteredAt = T - 10 * DAY): Placement => ({
  id: `p-${itemId}-${boardId}`,
  boardId,
  itemId,
  laneId,
  laneEnteredAt,
})

const edge = (from: string, to: string): Edge => ({ id: `e-${from}-${to}`, kind: 'decomposition', from, to })

const move = (at: number, to: Stage, from?: Stage): StageMove => ({
  at,
  to,
  ...(from ? { from } : {}),
})

const lanes = [
  lane('l-c-backlog', 'backlog'),
  lane('l-c-ns', 'notStarted'),
  lane('l-c-ip', 'inProgress'),
  lane('l-c-done', 'done'),
  lane('l-i-backlog', 'backlog'),
  lane('l-i-done', 'done'),
]

function graphOf(items: Item[], edges: Edge[], placements: Placement[] = []): Graph {
  return { items, edges, links: [], placements, lanes }
}

describe('initiative planning records', () => {
  it('keeps top-level initiatives in the board scope, archived ones included', () => {
    // A root, a child nested under it on the same board, and a child whose parent is on another board.
    const g = graphOf(
      [
        item('root', { typeId: initiativeType }),
        item('nested', { typeId: initiativeType }),
        item('elsewhere-parent', { typeId: initiativeType }),
        item('team-child', { typeId: initiativeType }),
        item('archived-done', { typeId: initiativeType, archived: true, archivedAt: T - 5 * DAY }),
        item('card', { typeId: 't-story' }),
      ],
      [edge('root', 'nested'), edge('elsewhere-parent', 'team-child')],
      [
        placement('root', 'l-i-done', 'b-1'),
        placement('nested', 'l-i-done', 'b-1'),
        placement('elsewhere-parent', 'l-i-done', 'b-2'),
        placement('team-child', 'l-i-done', 'b-1'),
        placement('archived-done', 'l-i-done', 'b-1'),
        placement('card', 'l-c-done', 'b-1'),
      ],
    )
    expect(planningInitiatives(g, 'b-1', types).map((i) => i.id)).toEqual([
      'root',
      'team-child',
      'archived-done',
    ])
    // Another board's placement of the same parent does not change what this board plans.
    expect(planningInitiatives(g, 'b-2', types).map((i) => i.id)).toEqual(['elsewhere-parent'])
  })

  it('reads leaves past discarded branches and keeps a root with no work out of the leaf list', () => {
    const g = graphOf(
      [
        item('init', { typeId: initiativeType }),
        item('branch', { archived: true, discarded: true, archivedAt: T - 10 * DAY }),
        item('lost', { archived: true, discarded: true, archivedAt: T - 10 * DAY }),
        item('kept', {}),
        item('empty', { typeId: initiativeType }),
      ],
      [edge('init', 'branch'), edge('branch', 'lost'), edge('init', 'kept')],
      [],
    )
    expect(planningLeaves('init', g).map((i) => i.id)).toEqual(['kept'])
    expect(planningLeaves('empty', g)).toEqual([])
  })

  it('reads commitment and delivery from the leaves’ moves and Done stamps', () => {
    const root = item('init', { typeId: initiativeType, title: 'Outcome' })
    const first = item('a', { resolvedAt: T - 20 * DAY })
    const second = item('b', { resolvedAt: T - 10 * DAY })
    const g = graphOf(
      [root, first, second],
      [edge('init', 'a'), edge('init', 'b')],
      [
        placement('init', 'l-i-done', 'b-1', T - 10 * DAY),
        placement('a', 'l-c-done', 'b-1', T - 20 * DAY),
        placement('b', 'l-c-done', 'b-1', T - 10 * DAY),
      ],
    )
    const moves = new Map<string, StageMove[]>([
      ['a', [move(T - 70 * DAY, 'notStarted', 'backlog'), move(T - 20 * DAY, 'done', 'inProgress')]],
      ['b', [move(T - 55 * DAY, 'notStarted', 'backlog'), move(T - 10 * DAY, 'done', 'inProgress')]],
    ])
    const record = planningRecord(root, g, 'b-1', moves)
    expect(record).toMatchObject({
      delivered: true,
      stage: 'done',
      percent: 100,
      leaves: 2,
      done: 2,
      commitmentKnown: true,
      committedAt: T - 70 * DAY,
      completedAt: T - 10 * DAY,
    })
    // Without loaded history, delivery is still known but commitment is not guessed.
    const waiting = planningRecord(root, g, 'b-1', undefined)
    expect(waiting.delivered).toBe(true)
    expect(waiting.committedAt).toBeUndefined()
    expect(waiting.commitmentKnown).toBe(false)
  })

  it('counts an archived completed initiative and excludes a discarded one', () => {
    const archived = item('archived', { typeId: initiativeType, archived: true, archivedAt: T - 5 * DAY })
    const thrown = item('thrown', { typeId: initiativeType, archived: true, discarded: true, archivedAt: T - 5 * DAY })
    const leaf = item('leaf', { resolvedAt: T - 10 * DAY, archived: true, archivedAt: T - 9 * DAY })
    const g = graphOf(
      [archived, thrown, leaf],
      [edge('archived', 'leaf'), edge('thrown', 'leaf')],
      [
        placement('archived', 'l-i-done', 'b-1', T - 10 * DAY),
        placement('thrown', 'l-i-done', 'b-1', T - 10 * DAY),
        placement('leaf', 'l-c-done', 'b-1', T - 10 * DAY),
      ],
    )
    const moves = new Map<string, StageMove[]>([
      ['leaf', [move(T - 40 * DAY, 'inProgress', 'backlog'), move(T - 10 * DAY, 'done', 'inProgress')]],
    ])
    expect(planningRecord(archived, g, 'b-1', moves)).toMatchObject({
      delivered: true,
      completedAt: T - 10 * DAY,
      committedAt: T - 40 * DAY,
    })
    expect(planningRecord(thrown, g, 'b-1', moves).delivered).toBe(false)
  })

  it('reads a no-work initiative from its own placement and moves', () => {
    const root = item('solo', { typeId: initiativeType, createdAt: T - 30 * DAY })
    const g = graphOf([root], [], [placement('solo', 'l-i-done', 'b-1', T - 5 * DAY)])
    const moves = new Map<string, StageMove[]>([
      ['solo', [move(T - 20 * DAY, 'notStarted', 'backlog'), move(T - 5 * DAY, 'done', 'notStarted')]],
    ])
    const record = planningRecord(root, g, 'b-1', moves)
    expect(record).toMatchObject({
      delivered: true,
      commitmentKnown: true,
      committedAt: T - 20 * DAY,
      completedAt: T - 5 * DAY,
      leaves: 0,
      stage: 'done',
    })
  })
})

describe('initiative delivery history', () => {
  const record = (over: Partial<InitiativePlanRecord> = {}): InitiativePlanRecord => ({
    id: 'r',
    title: 'r',
    createdAt: T - 100 * DAY,
    delivered: false,
    stage: 'inProgress',
    percent: 0,
    leaves: 1,
    done: 0,
    commitmentKnown: true,
    ...over,
  })

  it('buckets calendar months ending at now, and windows by month count', () => {
    expect(planningWindowStart(6, T)).toBe(monthStart(2026, 4))
    expect(planningWindowStart('all', T)).toBeUndefined()
    expect(planningBucketsForCount(3, T)).toEqual([
      monthEnd(2026, 7),
      monthEnd(2026, 8),
      T,
    ])
    const twentyMonthsAgo = new Date(2025, 1, 15, 12).getTime()
    expect(planningBuckets('all', [record({ createdAt: twentyMonthsAgo })], T)).toHaveLength(21)
    const longAgo = new Date(2015, 0, 15, 12).getTime()
    expect(planningBuckets('all', [record({ createdAt: longAgo })], T)).toHaveLength(
      MAX_ALL_PLANNING_MONTHS,
    )
  })

  it('counts delivered initiatives in each calendar month, from the window’s completed sample', () => {
    const records = [
      record({ id: 'a', delivered: true, committedAt: T - 80 * DAY, completedAt: T - 3 * DAY }),
      record({ id: 'b', delivered: true, committedAt: T - 90 * DAY, completedAt: new Date(2026, 8, 5, 12).getTime() }),
      record({ id: 'c', delivered: true, committedAt: T - 100 * DAY, completedAt: new Date(2025, 0, 15, 12).getTime() }),
      record({ id: 'open', committedAt: T - 5 * DAY }),
    ]
    const buckets = planningBuckets(6, records, T)
    expect(planningThroughput(records, buckets)).toEqual([0, 0, 0, 0, 1, 1])
    expect(planningMonthDelivered(records, T).map((r) => r.id)).toEqual(['a'])
    expect(planningDelivered(records, planningWindowStart(6, T)).map((r) => r.id)).toEqual(['a', 'b'])
  })

  it('reads delivery times committed to delivered, with missing clocks left out', () => {
    const records = [
      record({ id: 'a', delivered: true, committedAt: T - 40 * DAY, completedAt: T - 10 * DAY }),
      record({ id: 'b', delivered: true, commitmentKnown: false, completedAt: T - 5 * DAY }),
      record({ id: 'c', delivered: true, committedAt: T - 50 * DAY, completedAt: T - 20 * DAY }),
    ]
    expect(planningDeliveryTimes(records)).toEqual([30, 30])
    expect(planningDeliveryStats(records)).toMatchObject({ n: 2, p50: 30 })
    expect(planningDeliveryStats(records, T - 15 * DAY).n).toBe(1)
  })

  it('answers when an open scope is done from lead times, or refuses a thin sample', () => {
    const open = (id: string, over: Partial<InitiativePlanRecord> = {}) =>
      record({ id, committedAt: T - 10 * DAY, stage: 'inProgress', ...over })
    const samples = [30, 40, 50, 60]
    expect(forecastInitiativesWhen([], samples, T)).toMatchObject({ ok: false, reason: 'no-scope' })
    expect(forecastInitiativesWhen([open('a')], [], T)).toMatchObject({ ok: false, reason: 'no-history' })
    expect(forecastInitiativesWhen([open('a')], [30, 40], T)).toMatchObject({
      ok: false,
      reason: 'thin-history',
    })
    expect(
      forecastInitiativesWhen([open('a', { commitmentKnown: false })], samples, T),
    ).toMatchObject({ ok: false, reason: 'unknown-commitment' })

    const records = [open('a'), open('b', { committedAt: T - 5 * DAY })]
    const first = forecastInitiativesWhen(records, samples, T, { seed: 7 })
    const again = forecastInitiativesWhen(records, samples, T, { seed: 7 })
    expect(first).toEqual(again)
    expect(first.ok && again.ok).toBe(true)
    if (first.ok && again.ok) {
      expect(first.trials).toBe(5000)
      expect(first.sampledDeliveries).toBe(4)
      expect(first.remaining).toBe(2)
      expect(first.dates.p50).toBeGreaterThan(T)
      expect(first.dates.p50!).toBeLessThanOrEqual(first.dates.p85!)
      expect(first.dates.p85!).toBeLessThanOrEqual(first.dates.p95!)
      expect(first.outcomes).toHaveLength(2)
      for (const outcome of first.outcomes) {
        expect(outcome.dates.p50).toBeGreaterThan(T)
        expect(outcome.pastHistory).toBe(false)
      }
    }
  })

  it('conditions lead times on elapsed time and gives a target-date chance', () => {
    // Committed 20 days ago; only the 30- and 50-day deliveries survive, leaving 10 or 30 days.
    const aged = record({ id: 'aged', committedAt: T - 20 * DAY, stage: 'inProgress' })
    const forecast = forecastInitiativesWhen([aged], [10, 30, 50], T, { trials: 200, seed: 5 })
    expect(forecast.ok).toBe(true)
    if (forecast.ok) {
      const outcome = forecast.outcomes[0]
      expect(outcome.dates.p50).toBeGreaterThanOrEqual(T + 10 * DAY)
      expect(outcome.dates.p95).toBeLessThanOrEqual(T + 30 * DAY)
    }

    const today = record({
      id: 'today',
      committedAt: T,
      stage: 'inProgress',
      targetEndDate: new Date(T + 60 * DAY).toISOString().slice(0, 10),
    })
    const certain = forecastInitiativesWhen([today], [30, 30, 30], T, { trials: 100, seed: 2 })
    expect(certain.ok).toBe(true)
    if (certain.ok) {
      expect(certain.outcomes[0].chanceByTarget).toBe(1)
    }
    const old = record({
      id: 'old',
      committedAt: T - 40 * DAY,
      stage: 'inProgress',
      targetEndDate: new Date(T + 60 * DAY).toISOString().slice(0, 10),
    })
    const pastSample = forecastInitiativesWhen([old], [30, 30, 30], T, { trials: 100, seed: 2 })
    expect(pastSample.ok && pastSample.outcomes[0].pastHistory).toBe(true)
  })

  it('forecasts how many scope initiatives finish by a date, including the chance of a planned count', () => {
    const open = (id: string, committedAt = T) =>
      record({ id, committedAt, stage: 'inProgress' })
    const records = [open('a'), open('b'), open('c')]
    const samples = [30, 30, 30]
    expect(forecastInitiativeCapacity([], samples, T, T + 40 * DAY)).toMatchObject({
      ok: false,
      reason: 'no-scope',
    })
    expect(forecastInitiativeCapacity(records, samples, T, T - 1)).toMatchObject({
      ok: false,
      reason: 'past-date',
    })
    expect(forecastInitiativeCapacity(records, [], T, T + 40 * DAY)).toMatchObject({
      ok: false,
      reason: 'no-history',
    })
    expect(forecastInitiativeCapacity(records, [30, 40], T, T + 40 * DAY)).toMatchObject({
      ok: false,
      reason: 'thin-history',
    })

    const result = forecastInitiativeCapacity(records, samples, T, T + 40 * DAY, {
      planned: 3,
      seed: 3,
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.atLeastCount).toEqual({ p50: 3, p85: 3, p95: 3 })
      expect(result.share).toBe(1)
      expect(result.mean).toBe(3)
      expect(result.planned).toBe(3)
    }
    const none = forecastInitiativeCapacity(records, samples, T, T + 20 * DAY, { planned: 2, seed: 3 })
    expect(none.ok && none.share).toBe(0)
  })

  it('reads a likely finish only when the sample and commitment can carry it', () => {
    const base = record({
      committedAt: T - 20 * DAY,
      stage: 'inProgress',
    })
    const sample = { n: 9, p50: 30, p85: 60, p95: 80 }
    expect(likelyInitiativeFinish(base, sample, T)).toEqual({
      state: 'expected',
      p50: T + 10 * DAY,
      p85: T + 40 * DAY,
    })
    // Past the median mark, then past the 85% tail, it says so rather than inventing a future.
    expect(likelyInitiativeFinish(base, sample, T + 15 * DAY).state).toBe('past-p50')
    expect(likelyInitiativeFinish(base, sample, T + 45 * DAY).state).toBe('past-p85')
    expect(likelyInitiativeFinish(record({ committedAt: undefined }), sample, T).state).toBe('uncommitted')
    expect(
      likelyInitiativeFinish(record({ committedAt: T - DAY, commitmentKnown: false }), sample, T).state,
    ).toBe('unknown')
    expect(likelyInitiativeFinish(base, { n: 0 }, T).state).toBe('no-history')
  })

  it('defaults a plan date to the end of the next calendar quarter', () => {
    expect(nextQuarterEnd(new Date(2026, 9, 15, 12).getTime())).toBe('2027-03-31')
    expect(nextQuarterEnd(new Date(2026, 11, 19, 12).getTime())).toBe('2027-03-31')
    expect(nextQuarterEnd(new Date(2027, 0, 10, 12).getTime())).toBe('2027-06-30')
  })
})

describe('the Planning window', () => {
  it('accepts only the four-week windows this build draws', () => {
    expect(isPlanningWindow(6)).toBe(true)
    expect(isPlanningWindow(12)).toBe(true)
    expect(isPlanningWindow(24)).toBe(true)
    expect(isPlanningWindow('all')).toBe(true)
    expect(isPlanningWindow(4)).toBe(false)
    expect(isPlanningWindow('12')).toBe(false)
  })
})

describe('planning targets and horizons', () => {
  const record = (over: Partial<InitiativePlanRecord> = {}): InitiativePlanRecord => ({
    id: 'r1',
    title: 'Initiative',
    createdAt: T - 80 * DAY,
    committedAt: T - 10 * DAY,
    commitmentKnown: true,
    delivered: false,
    stage: 'inProgress',
    percent: 25,
    leaves: 4,
    done: 1,
    ...over,
  })
  const delivery = { n: 10, p50: 30, p85: 60, p95: 80 }

  it('reads target end, falls back to due date, and classifies target risk against delivery p50/p85', () => {
    expect(planningTargetDate(record({ targetEndDate: '2026-12-31', dueDate: '2026-11-01' }))).toBe('2026-12-31')
    expect(planningTargetDate(record({ dueDate: '2026-11-01' }))).toBe('2026-11-01')
    expect(planningTargetDate(record())).toBeUndefined()

    expect(initiativeTargetRisk(record({ targetEndDate: '2026-12-31' }), delivery, T)).toBe('on-track')
    expect(initiativeTargetRisk(record({ targetEndDate: '2026-11-25' }), delivery, T)).toBe('tight')
    expect(initiativeTargetRisk(record({ targetEndDate: '2026-11-01' }), delivery, T)).toBe('at-risk')
    expect(initiativeTargetRisk(record({ targetEndDate: '2026-10-01' }), delivery, T)).toBe('past-target')
    expect(initiativeTargetRisk(record(), delivery, T)).toBe('no-target')
    expect(initiativeTargetRisk(record({ targetEndDate: '2026-12-31' }), { n: 0 }, T)).toBe('unassessed')
  })

  it('buckets targeted demand into the next calendar months, leaving past and unscheduled out', () => {
    const horizon = planningFutureMonths(T, 4)
    expect(horizon).toHaveLength(4)
    expect(horizon[0]).toBe(monthEnd(2026, 9))
    const records = [
      record({ id: 'first', targetEndDate: '2026-10-20' }),
      record({ id: 'second-a', targetEndDate: '2026-11-05' }),
      record({ id: 'second-b', targetEndDate: '2026-11-25' }),
      record({ id: 'past', targetEndDate: '2026-09-20' }),
      record({ id: 'none' }),
    ]
    expect(planningTargetDemand(records, horizon)).toEqual([1, 2, 0, 0])
    expect(
      planningForecastFinishCounts(
        [
          { dates: { p85: new Date(2026, 9, 20, 12).getTime() } },
          { dates: { p85: new Date(2026, 10, 5, 12).getTime() } },
        ],
        horizon,
      ),
    ).toEqual([1, 1, 0, 0])
  })

  it('reads monthly commitments, open WIP over time and delivery-time shapes', () => {
    const months = planningBucketsForCount(3, T)
    const records = [
      record({
        id: 'early',
        committedAt: new Date(2026, 7, 10, 12).getTime(),
        completedAt: new Date(2026, 8, 20, 12).getTime(),
        delivered: true,
        stage: 'done',
      }),
      record({
        id: 'mid',
        committedAt: new Date(2026, 8, 10, 12).getTime(),
        completedAt: new Date(2026, 9, 1, 12).getTime(),
        delivered: true,
        stage: 'done',
      }),
      record({
        id: 'open',
        committedAt: new Date(2026, 9, 5, 12).getTime(),
        stage: 'inProgress',
      }),
    ]
    expect(planningCommitments(records, months)).toEqual([1, 1, 1])
    expect(planningOpenSeries(records, months)).toEqual([1, 1, 1])
    const shapes = planningDeliveryByMonth(records, months)
    expect(shapes[0].n).toBe(0)
    expect(shapes[1].n).toBe(1)
    expect(shapes[1].p50).toBeCloseTo(41)
    expect(shapes[2].n).toBe(1)
    expect(shapes[2].p50).toBeCloseTo(21)
  })
})
