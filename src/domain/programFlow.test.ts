import { describe, expect, it } from 'vitest'
import {
  cardsFlowRecords,
  cardsFlowSummary,
  initiativesFlowSummary,
  programLinkedWorkflows,
} from './programFlow'
import type { Graph } from './derive'
import type { Board, BoardFlow, Edge, IssueType, Item, Lane, Placement, Stage } from './types'
import type { StageMove } from './metrics'

const DAY = 86_400_000
const T = Date.UTC(2026, 9, 15, 9)

const issueTypes: IssueType[] = [
  { id: 't-initiative', name: 'Initiative', color: '#6366f1' },
  { id: 't-story', name: 'User Story', color: '#0ea5e9' },
  { id: 't-bug', name: 'Bug', color: '#f43f5e' },
]

const flow = (id: string, boardId: string, kind: BoardFlow['kind'], order = 0): BoardFlow => ({
  id,
  boardId,
  kind,
  name: id,
  order,
})

const lane = (id: string, boardId: string, flowId: string, name: string, stage?: Stage, parentId: string | null = null): Lane => ({
  id,
  boardId,
  flowId,
  name,
  stage,
  parentId,
  order: 0,
})

const placement = (id: string, boardId: string, itemId: string, laneId: string): Placement => ({
  id,
  boardId,
  itemId,
  laneId,
})

const item = (id: string, over: Partial<Item> = {}): Item => ({
  id,
  title: id,
  typeId: 't-story',
  createdAt: T - 20 * DAY,
  ...over,
})

const move = (at: number, to: Stage, from?: Stage): StageMove => ({
  at,
  to,
  ...(from ? { from } : {}),
})

describe('program linked workflows', () => {
  it('reads active linked workflows in link order and skips retired or missing ones', () => {
    const boards: Board[] = [
      {
        id: 'b-program',
        name: 'Program',
        band: 'program',
        description: '',
        linkedWorkflows: [
          { boardId: 'b-team', flowId: 'f-support' },
          { boardId: 'b-gone', flowId: 'f-gone' },
          { boardId: 'b-team', flowId: 'f-init' },
          { boardId: 'b-retired', flowId: 'f-retired' },
        ],
      },
      { id: 'b-team', name: 'Team', band: 'team', description: '' },
      { id: 'b-retired', name: 'Retired', band: 'team', description: '', archived: true },
    ]
    const flows = [
      flow('f-support', 'b-team', 'cards', 1),
      flow('f-init', 'b-team', 'initiatives'),
      flow('f-retired', 'b-retired', 'cards'),
    ]
    expect(programLinkedWorkflows(boards, flows, 'b-program').map(({ flow }) => flow.id)).toEqual([
      'f-support',
      'f-init',
    ])
    expect(programLinkedWorkflows(boards, flows, 'b-team')).toEqual([])
  })
})

describe('linked cards flow summary', () => {
  const flows = [flow('f-cards', 'b-team', 'cards'), flow('f-support', 'b-team', 'cards', 1)]
  const lanes = [
    lane('l-backlog', 'b-team', 'f-cards', 'Backlog', 'backlog'),
    lane('l-progress', 'b-team', 'f-cards', 'In Progress', 'inProgress'),
    lane('l-done', 'b-team', 'f-cards', 'Done', 'done'),
    lane('l-support', 'b-team', 'f-support', 'Support', 'backlog'),
    lane('l-other', 'b-other', 'f-other', 'Done', 'done'),
  ]
  const items = [
    item('c-done', {
      resolvedAt: T - 4 * DAY,
      archived: true,
      archivedAt: T - 3 * DAY,
    }),
    item('c-flight'),
    item('c-backlog'),
    item('c-support'),
    item('c-other'),
    item('init', { typeId: 't-initiative' }),
  ]
  const placements = [
    placement('p1', 'b-team', 'c-done', 'l-done'),
    placement('p2', 'b-team', 'c-flight', 'l-progress'),
    placement('p3', 'b-team', 'c-backlog', 'l-backlog'),
    placement('p4', 'b-team', 'c-support', 'l-support'),
    placement('p5', 'b-other', 'c-other', 'l-other'),
    placement('p6', 'b-team', 'init', 'l-done'),
  ]
  const graph: Graph = { items, edges: [], links: [], placements, lanes }
  const moves = new Map<string, StageMove[]>([
    ['c-done', [move(T - 15 * DAY, 'inProgress', 'backlog'), move(T - 4 * DAY, 'done', 'inProgress')]],
    ['c-flight', [move(T - 10 * DAY, 'inProgress', 'backlog')]],
  ])
  const blocked = new Map([['c-done', [{ id: 'b1', at: T - 12 * DAY, kind: 'blocked' }, { id: 'b2', at: T - 11 * DAY, kind: 'unblocked' }]]])

  it('keeps to one cards flow on its own board, includes filed deliveries and excludes initiatives', () => {
    const records = cardsFlowRecords(flows[0], graph, issueTypes, moves, blocked)
    expect(records.map((record) => record.id).sort()).toEqual(['c-backlog', 'c-done', 'c-flight'])
    expect(records.find((record) => record.id === 'c-done')?.blocked).toHaveLength(1)
  })

  it('summarises high-level cards readings over the window', () => {
    const records = cardsFlowRecords(flows[0], graph, issueTypes, moves, blocked)
    const summary = cardsFlowSummary(records, T, T - 12 * DAY)
    // Backlog, In Progress and archived Done are in flight until delivered.
    expect(summary.cards).toBe(3)
    expect(summary.inFlight).toBe(2)
    expect(summary.delivered).toBe(1)
    // Committed 15 days before T (first exit from Backlog), delivered 4 days before T.
    expect(summary.lead).toMatchObject({ n: 1, p50: 11 })
    expect(summary.cycle.n).toBe(1)
    expect(summary.flowEfficiency.n).toBe(1)
    expect(summary.flowEfficiency.median).toBeCloseTo(10 / 11)
    // Outside the window the delivery is not part of the time sample.
    expect(cardsFlowSummary(records, T, T - 2 * DAY).delivered).toBe(0)
  })
})

describe('linked initiatives flow summary', () => {
  const lanes = [
    lane('l-c-done', 'b-team', 'f-cards', 'Done', 'done'),
    lane('l-i-backlog', 'b-team', 'f-init', 'Backlog', 'backlog'),
    lane('l-i-progress', 'b-team', 'f-init', 'In Progress', 'inProgress'),
    lane('l-i-done', 'b-team', 'f-init', 'Done', 'done'),
  ]
  const edges: Edge[] = [
    { id: 'e1', kind: 'decomposition', from: 'init-open', to: 'leaf-open' },
    { id: 'e2', kind: 'decomposition', from: 'init-hist', to: 'leaf-hist' },
  ]
  const items = [
    item('init-open', { typeId: 't-initiative', createdAt: T - 40 * DAY }),
    item('leaf-open'),
    item('init-backlog', { typeId: 't-initiative', createdAt: T - 8 * DAY }),
    item('init-hist', { typeId: 't-initiative', archived: true, archivedAt: T - 4 * DAY, createdAt: T - 60 * DAY }),
    item('leaf-hist', { resolvedAt: T - 5 * DAY, archived: true, archivedAt: T - 4 * DAY }),
  ]
  const placements = [
    placement('p1', 'b-team', 'init-open', 'l-i-progress'),
    placement('p2', 'b-team', 'leaf-open', 'l-i-progress'),
    placement('p3', 'b-team', 'init-backlog', 'l-i-backlog'),
    placement('p4', 'b-team', 'init-hist', 'l-i-done'),
    placement('p5', 'b-team', 'leaf-hist', 'l-c-done'),
  ]
  const graph: Graph = { items, edges, links: [], placements, lanes }
  const moves = new Map<string, StageMove[]>([
    ['leaf-open', [move(T - 30 * DAY, 'inProgress', 'backlog')]],
    ['leaf-hist', [move(T - 50 * DAY, 'inProgress', 'backlog'), move(T - 5 * DAY, 'done', 'inProgress')]],
  ])

  it('reads open, backlog, archived deliveries and delivery time with the Planning clocks', () => {
    const summary = initiativesFlowSummary(graph, 'b-team', issueTypes, moves, T, T - 30 * DAY)
    expect(summary.initiatives).toBe(3)
    expect(summary.open).toBe(1)
    expect(summary.inBacklog).toBe(1)
    expect(summary.delivered).toBe(1)
    expect(summary.deliveryTime).toMatchObject({ n: 1, p50: 45 })
    expect(summary.oldestOpen?.title).toBe('init-open')
    expect(summary.historyReady).toBe(true)
  })

  it('says history is not ready instead of guessing commitment without moves', () => {
    const summary = initiativesFlowSummary(graph, 'b-team', issueTypes, undefined, T, undefined)
    expect(summary.historyReady).toBe(false)
    expect(summary.delivered).toBe(1)
    expect(summary.deliveryTime.n).toBe(0)
  })
})
