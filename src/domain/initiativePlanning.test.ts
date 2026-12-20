import { describe, expect, it } from 'vitest'
import {
  forecastInitiativeCapacity,
  forecastInitiativesWhen,
  likelyInitiativeFinish,
  MAX_ALL_PLANNING_PERIODS,
  MIN_PLANNING_DELIVERED,
  MIN_PLANNING_PERIODS,
  nextQuarterEnd,
  planningBuckets,
  planningBucketsForCount,
  planningDelivered,
  planningDeliveryStats,
  planningDeliveryTimes,
  planningInitiatives,
  planningLeaves,
  planningPeriodDelivered,
  planningRecord,
  planningThroughput,
  planningWindowStart,
  PLANNING_PERIOD_MS,
  type InitiativePlanRecord,
} from './initiativePlanning'
import { isPlanningWindow } from './planningWindow'
import type { Graph } from './derive'
import type { Edge, IssueType, Item, Lane, Placement, Stage } from './types'
import type { StageMove } from './metrics'

const DAY = 86_400_000
const PERIOD = PLANNING_PERIOD_MS
const T = Date.UTC(2026, 9, 15, 9)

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
        item('root', { typeId: initiativeType, initiativeTypeId: 'k-bet' }),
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

  it('buckets four-week periods ending at now, and windows by period count', () => {
    expect(planningWindowStart(6, T)).toBe(T - 6 * PERIOD)
    expect(planningWindowStart('all', T)).toBeUndefined()
    expect(planningBucketsForCount(3, T)).toEqual([T - 2 * PERIOD, T - PERIOD, T])
    const records = [record({ createdAt: T - 20 * PERIOD })]
    expect(planningBuckets('all', records, T)).toHaveLength(20)
    expect(planningBuckets('all', [record({ createdAt: T - 100 * PERIOD })], T)).toHaveLength(
      MAX_ALL_PLANNING_PERIODS,
    )
  })

  it('counts delivered initiatives in each period, from the window’s completed sample', () => {
    const records = [
      record({ id: 'a', delivered: true, committedAt: T - 80 * DAY, completedAt: T - 3 * DAY }),
      record({ id: 'b', delivered: true, committedAt: T - 90 * DAY, completedAt: T - 2 * PERIOD - 5 * DAY }),
      record({ id: 'c', delivered: true, committedAt: T - 100 * DAY, completedAt: T - 9 * PERIOD }),
      record({ id: 'open', committedAt: T - 5 * DAY }),
    ]
    const buckets = planningBuckets(6, records, T)
    expect(planningThroughput(records, buckets)).toEqual([0, 0, 0, 1, 0, 1])
    expect(planningPeriodDelivered(records, T).map((r) => r.id)).toEqual(['a'])
    expect(planningDelivered(records, T - 6 * PERIOD).map((r) => r.id)).toEqual(['a', 'b'])
    expect(planningDelivered(records, T - 2 * PERIOD).map((r) => r.id)).toEqual(['a'])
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

  it('answers when an open scope is done, or refuses a thin sample', () => {
    const flat = (n: number, value: number) => Array.from({ length: n }, () => value)
    expect(forecastInitiativesWhen(0, flat(4, 1), T)).toMatchObject({ ok: false, reason: 'no-scope' })
    expect(forecastInitiativesWhen(2, [], T)).toMatchObject({ ok: false, reason: 'no-throughput' })
    expect(forecastInitiativesWhen(2, flat(MIN_PLANNING_PERIODS - 1, 2), T)).toMatchObject({
      ok: false,
      reason: 'thin-history',
    })
    expect(forecastInitiativesWhen(2, Array.from({ length: MIN_PLANNING_PERIODS }, (_, i) => (i < MIN_PLANNING_DELIVERED - 1 ? 1 : 0)), T)).toMatchObject({
      ok: false,
      reason: 'thin-history',
    })

    const first = forecastInitiativesWhen(4, flat(6, 1), T, { seed: 7 })
    const again = forecastInitiativesWhen(4, flat(6, 1), T, { seed: 7 })
    expect(first).toEqual(again)
    expect(first.ok && again.ok).toBe(true)
    if (first.ok && again.ok) {
      expect(first.periods.p50).toBe(4)
      expect(first.periods.p50!).toBeLessThanOrEqual(first.periods.p85!)
      expect(first.periods.p85!).toBeLessThanOrEqual(first.periods.p95!)
      expect(first.dates.p50).toBe(T + 4 * PERIOD)
      expect(first.trials).toBe(5000)
      expect(first.sampledPeriods).toBe(6)
      expect(first.delivered).toBe(6)
    }
  })

  it('forecasts capacity by a date, including the chance of the planned count', () => {
    const flat = (n: number) => Array.from({ length: n }, () => 1)
    expect(forecastInitiativeCapacity(flat(4), T, T - 1)).toMatchObject({ ok: false, reason: 'past-date' })
    expect(forecastInitiativeCapacity([], T, T + PERIOD)).toMatchObject({ ok: false, reason: 'no-throughput' })
    expect(forecastInitiativeCapacity(flat(MIN_PLANNING_PERIODS - 1), T, T + 2 * PERIOD)).toMatchObject({
      ok: false,
      reason: 'thin-history',
    })

    const result = forecastInitiativeCapacity(flat(6), T, T + 3 * PERIOD, { planned: 3, seed: 3 })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.atLeastCount).toEqual({ p50: 3, p85: 3, p95: 3 })
      expect(result.share).toBe(1)
      expect(result.mean).toBe(3)
      expect(result.horizonPeriods).toBe(3)
      expect(result.planned).toBe(3)
    }
    // A planned count beyond the capacity history has no chance.
    const tooMany = forecastInitiativeCapacity(flat(6), T, T + 2 * PERIOD, { planned: 9, seed: 3 })
    expect(tooMany.ok && tooMany.share).toBe(0)
    // Confidence lowers the guaranteed count as the confidence rises.
    const mixed = forecastInitiativeCapacity([0, 0, 1, 1, 2, 1, 0, 2], T, T + 4 * PERIOD, {
      planned: 2,
      seed: 11,
    })
    if (mixed.ok) {
      expect(mixed.atLeastCount.p95).toBeLessThanOrEqual(mixed.atLeastCount.p85)
      expect(mixed.atLeastCount.p85).toBeLessThanOrEqual(mixed.atLeastCount.p50)
    } else {
      throw new Error('expected a capacity answer')
    }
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
