import { describe, expect, it } from 'vitest'
import { createFixture } from './fixture'
import { createSeed } from './seed'
import { moveCard, type MoveContext, type MoveSlice } from './move'
import { isComplete, rollupOf, statusOf, uncommittedBelow, type Graph } from './derive'
import {
  aging,
  cumulativeFlow,
  flowRecord,
  flowStats,
  flowSummary,
  throughput,
  wipAgesAt,
} from './metrics'
import { childWindowsOf } from './timelineWindows'
import { programTimelineGroups } from './programTimeline'
import { buildWorkMap } from './workMap'
import { boardAttention } from './attention'
import { initiativeHealth } from './health'
import { planningInitiatives, planningLeaves, planningRecord, planningRecords } from './initiativePlanning'
import { buildBoardModel } from './boardModel'
import { initiativeTypeId } from './board'
import type { Board, BoardFlow, Item, Lane, Placement, User } from './types'

const DAY = 86_400_000
const T = Date.UTC(2026, 9, 15, 9, 0, 0)

function moveSlice(): MoveSlice {
  const board: Board = { id: 'b', name: 'Board', band: 'team', description: '' }
  const flows: BoardFlow[] = [
    { id: 'f-disc', boardId: 'b', kind: 'discovery', name: 'Discovery', order: -1 },
    { id: 'f-cards', boardId: 'b', kind: 'cards', name: 'Cards', order: 0 },
    { id: 'f-init', boardId: 'b', kind: 'initiatives', name: 'Initiatives', order: 0 },
  ]
  const lanes: Lane[] = [
    { id: 'd-root', boardId: 'b', parentId: null, order: 0, name: '', orientation: 'columns', flowId: 'f-disc' },
    { id: 'ideas', boardId: 'b', parentId: 'd-root', order: 0, name: 'Ideas', stage: 'ideas', flowId: 'f-disc' },
    { id: 'explore', boardId: 'b', parentId: 'd-root', order: 1, name: 'Explore', stage: 'explore', flowId: 'f-disc' },
    { id: 'ready', boardId: 'b', parentId: 'd-root', order: 2, name: 'Ready to commit', stage: 'readyToCommit', flowId: 'f-disc' },
    { id: 'c-root', boardId: 'b', parentId: null, order: 0, name: '', orientation: 'columns', flowId: 'f-cards' },
    { id: 'committed', boardId: 'b', parentId: 'c-root', order: 0, name: 'Committed', stage: 'committed', flowId: 'f-cards' },
    { id: 'done', boardId: 'b', parentId: 'c-root', order: 1, name: 'Done', stage: 'done', flowId: 'f-cards' },
    { id: 'i-root', boardId: 'b', parentId: null, order: 0, name: '', orientation: 'columns', flowId: 'f-init' },
    { id: 'i-committed', boardId: 'b', parentId: 'i-root', order: 0, name: 'Committed', stage: 'committed', flowId: 'f-init' },
  ]
  const items: Item[] = [
    { id: 'card', title: 'Card', typeId: 't-story', createdAt: 1 },
    { id: 'option', title: 'Option', typeId: 't-story', createdAt: 1 },
    { id: 'initiative', title: 'Initiative', typeId: 't-initiative', createdAt: 1 },
  ]
  const placements: Placement[] = [
    { id: 'p-card', boardId: 'b', itemId: 'card', laneId: 'committed', rank: 0 },
    { id: 'p-option', boardId: 'b', itemId: 'option', laneId: 'ideas', rank: 0 },
    { id: 'p-initiative', boardId: 'b', itemId: 'initiative', laneId: 'i-committed', rank: 0 },
  ]
  return { items, placements, lanes, boards: [board], flows, edges: [], links: [] }
}

const context: MoveContext = { at: 5_000, by: 'u-ada', id: (() => { let n = 0; return () => `e-${++n}` })() }

describe('the discovery boundary in moves', () => {
  it('moves an option between discovery stages and records discovery stages without a lane kind', () => {
    const outcome = moveCard(moveSlice(), { itemId: 'option', boardId: 'b', laneId: 'explore' }, context)
    expect(outcome.kind).toBe('moved')
    if (outcome.kind !== 'moved') return
    expect(outcome.placement.laneId).toBe('explore')
    const entry = outcome.items.find((i) => i.id === 'option')!.log!.at(-1)!
    expect(entry).toMatchObject({ kind: 'moved', fromStage: 'ideas', toStage: 'explore', toLaneId: 'explore' })
    expect(entry.toLaneKind).toBeUndefined()
  })

  it('refuses delivery work dragged back into discovery', () => {
    const outcome = moveCard(moveSlice(), { itemId: 'card', boardId: 'b', laneId: 'ideas' }, context)
    expect(outcome).toMatchObject({ kind: 'refused', refusal: { code: 'wrong_workflow' } })
    if (outcome.kind === 'refused') expect(outcome.refusal.message).toContain('return to discovery')
  })

  it('refuses discovery work dragged straight into delivery — only commitment crosses', () => {
    const outcome = moveCard(moveSlice(), { itemId: 'option', boardId: 'b', laneId: 'committed' }, context)
    expect(outcome).toMatchObject({ kind: 'refused', refusal: { code: 'wrong_workflow' } })
    if (outcome.kind === 'refused') expect(outcome.refusal.message).toContain('commit an option')
  })

  it('refuses an initiative entering discovery', () => {
    const outcome = moveCard(moveSlice(), { itemId: 'initiative', boardId: 'b', laneId: 'ideas' }, context)
    expect(outcome).toMatchObject({ kind: 'refused', refusal: { code: 'wrong_workflow' } })
  })
})

describe('delivery derivations ignore discovery options', () => {
  it('keeps an option out of status, completion and rollup', () => {
    const state = createFixture()
    const graph: Graph = { items: state.items, edges: state.edges, links: state.links, placements: state.placements, lanes: state.lanes }
    const option: Item = { id: 'disc-opt', title: 'Discovery option', typeId: 't-story', createdAt: 1, assignees: ['u-ds'] }
    graph.items.push(option)
    graph.placements.push({ id: 'p-disc-opt', boardId: 'b-atlas', itemId: 'disc-opt', laneId: laneIdNamed(graph, 'b-atlas', 'Ideas'), rank: 0 })
    graph.edges.push({ id: 'e-opt', kind: 'decomposition', from: 'init-signup', to: 'disc-opt' })

    expect(statusOf('disc-opt', graph)).toEqual({ resolved: false, started: false })
    expect(isComplete('disc-opt', graph)).toBe(false)
    const roll = rollupOf('init-signup', graph)
    expect(roll.total).toBe(5) // five delivery children; the discovery option is not a leaf
    expect(roll.bucket).toBe('inProgress')
    expect(uncommittedBelow('init-signup', graph)).toBe(0)
  })

  it('keeps options, their dates, blocks and people out of Flow readings', () => {
    const option: Item = {
      id: 'disc-opt',
      title: 'Discovery option',
      typeId: 't-story',
      createdAt: T - 40 * DAY,
      blocked: true,
      dueDate: '2026-10-01',
      assignees: ['u-ds'],
      log: [
        { id: 'l1', at: T - 40 * DAY, kind: 'created' },
        { id: 'l2', at: T - 30 * DAY, kind: 'moved', fromStage: 'ideas', toStage: 'explore', note: 'Ideas → Explore' },
        { id: 'l3', at: T - 20 * DAY, kind: 'moved', fromStage: 'explore', toStage: 'readyToCommit', note: 'Explore → Ready to commit' },
      ],
    }
    const record = flowRecord(option, 'readyToCommit')
    const summary = flowSummary([record], T)
    expect(summary.inFlight).toBe(0)
    expect(summary.delivered).toBe(0)
    expect(summary.lead.n).toBe(0)
    expect(summary.cycle.n).toBe(0)
    expect(summary.flowEfficiency.n).toBe(0)
    expect(summary.backlog.n).toBe(0)
    expect(throughput([record], [T, T + DAY]).every((n) => n === 0)).toBe(true)
    expect(aging([record], T)).toEqual([])
    expect(cumulativeFlow([record], [T])[0]).toMatchObject({ committed: 0, inProgress: 0, done: 0 })
    expect(Object.values(wipAgesAt([record], T)).every((n) => n === 0)).toBe(true)
    expect(flowStats(record, T).flowEfficiency).toBeUndefined()
  })

  it('measures lead, cycle and flow efficiency from commitment, excluding discovery time', () => {
    const committed = T - DAY
    const item: Item = {
      id: 'delivered',
      title: 'Delivered',
      typeId: 't-story',
      createdAt: T - 30 * DAY,
      resolvedAt: T,
      log: [
        { id: 'a', at: T - 30 * DAY, kind: 'created' },
        { id: 'b', at: T - 25 * DAY, kind: 'moved', fromStage: 'ideas', toStage: 'explore', note: 'Ideas → Explore' },
        { id: 'c', at: T - 15 * DAY, kind: 'moved', fromStage: 'explore', toStage: 'readyToCommit', note: 'Explore → Ready to commit' },
        { id: 'd', at: committed, kind: 'moved', fromStage: 'readyToCommit', toStage: 'committed', toLaneKind: 'queue', note: 'Ready to commit → Committed' },
        { id: 'e', at: committed, kind: 'moved', fromStage: 'committed', toStage: 'inProgress', toLaneKind: 'active', note: 'Committed → In Progress' },
        { id: 'f', at: T, kind: 'moved', fromStage: 'inProgress', toStage: 'done', toLaneKind: 'active', note: 'In Progress → Done' },
      ],
    }
    const record = flowRecord(item, 'done')
    const stats = flowStats(record, T)
    expect(stats.flowEfficiency).toBe(1)
    const summary = flowSummary([record], T)
    expect(summary.delivered).toBe(1)
    expect(summary.lead).toMatchObject({ n: 1, p50: 1 })
    expect(summary.cycle).toMatchObject({ n: 1, p50: 1 })
    expect(summary.flowEfficiency).toMatchObject({ n: 1, median: 1 })
  })
})

function laneIdNamed(graph: Graph, boardId: string, name: string): string {
  return graph.lanes.find((lane) => lane.boardId === boardId && lane.name === name)!.id
}

function fixtureWithOption(): { graph: Graph; state: ReturnType<typeof createFixture>; graphBefore: Graph } {
  const state = createFixture()
  const graph: Graph = {
    items: state.items,
    edges: state.edges,
    links: state.links,
    placements: state.placements,
    lanes: state.lanes,
  }
  return { graph, state, graphBefore: { ...graph, items: [...graph.items], edges: [...graph.edges], placements: [...graph.placements] } }
}

describe('discovery work stays out of delivery management readings', () => {
  it('leaves Timeline rows, counts and child windows to delivery work only', () => {
    const { graph, state } = fixtureWithOption()
    const initiative = graph.items.find((item) => item.id === 'init-signup')!
    const option: Item = {
      id: 'disc-dated',
      title: 'Dated discovery option',
      typeId: 't-story',
      createdAt: T,
      targetStartDate: '2099-01-01',
      targetEndDate: '2099-12-31',
      dueDate: '2099-06-01',
    }
    graph.items.push(option)
    graph.placements.push({ id: 'p-dated', boardId: 'b-atlas', itemId: option.id, laneId: laneIdNamed(graph, 'b-atlas', 'Explore'), rank: 0 })
    graph.edges.push({ id: 'e-dated', kind: 'decomposition', from: initiative.id, to: option.id })
    const archived: Item = { ...option, id: 'disc-archived', title: 'Archived option', archived: true, archivedAt: T }
    graph.items.push(archived)
    graph.placements.push({ id: 'p-archived', boardId: 'b-atlas', itemId: archived.id, laneId: laneIdNamed(graph, 'b-atlas', 'Ideas'), rank: 0 })
    graph.edges.push({ id: 'e-archived', kind: 'decomposition', from: initiative.id, to: archived.id })

    const groups = programTimelineGroups(
      graph,
      state.boards,
      'b-atlas',
      state.issueTypes,
      (id) => buildBoardModel(graph).rollup.get(id)?.bucket ?? 'committed',
    )
    const ids = groups.flatMap((group) => [group.root.id, ...group.children.map((child) => child.id)])
    expect(ids).not.toContain(option.id)
    expect(ids).not.toContain(archived.id)
    expect(groups.find((group) => group.root.id === initiative.id)?.archived ?? 0).toBe(0)
    // The option's far-future window never stretches its parent's delivery window.
    const deliveryChild = graph.items.find((item) => item.id === 'st-email')!
    deliveryChild.targetStartDate = '2026-10-01'
    deliveryChild.targetEndDate = '2026-10-05'
    expect(childWindowsOf(graph).get(initiative.id)).toEqual({ start: '2026-10-01', end: '2026-10-05' })
  })

  it('groups discovery contributors into one Discovery node without making options or delivery nodes', () => {
    const { graph, state } = fixtureWithOption()
    const person: User = { id: 'u-discovery-only', name: 'Discovery Only' }
    const users = [...state.users, person]
    const option: Item = {
      id: 'disc-assigned',
      title: 'Assigned option',
      typeId: 't-story',
      createdAt: T,
      assignees: [person.id],
    }
    graph.items.push(option)
    graph.placements.push({ id: 'p-assigned', boardId: 'b-atlas', itemId: option.id, laneId: laneIdNamed(graph, 'b-atlas', 'Explore'), rank: 0 })
    graph.edges.push({ id: 'e-assigned', kind: 'decomposition', from: 'init-signup', to: option.id })

    const before = buildWorkMap({
      boardId: 'b-atlas',
      items: state.items,
      edges: state.edges,
      placements: state.placements,
      lanes: state.lanes,
      issueTypes: state.issueTypes,
      users,
    })
    const after = buildWorkMap({
      boardId: 'b-atlas',
      items: graph.items,
      edges: graph.edges,
      placements: graph.placements,
      lanes: graph.lanes,
      issueTypes: state.issueTypes,
      users,
    })
    // The option sits below an initiative, but discovery work never attaches people to a delivery
    // initiative; instead the person joins the single Discovery group.
    const work = after.initiatives.find((node) => node.kind === 'initiative' && node.itemId === 'init-signup')!
    expect(work.personNodeIds.some((id) => id.includes(person.id))).toBe(false)
    expect(after.initiatives.some((node) => node.kind === 'initiative' && node.itemId === option.id)).toBe(false)
    const discovery = after.initiatives.find((node) => node.kind === 'discovery')!
    expect(discovery.options.some((entry) => entry.itemId === option.id)).toBe(true)
    expect(discovery.personNodeIds).toContain(`person:${person.id}`)
    expect(after.people.some((node) => node.personId === person.id)).toBe(true)
    expect(before.initiatives.some((node) => node.kind === 'initiative' && node.itemId === option.id)).toBe(false)
  })

  it('leaves initiative health, board attention and planning untouched by a blocked overdue option', () => {
    const { graph, state } = fixtureWithOption()
    const beforeHealth = initiativeHealth('init-signup', graph, T)
    const beforeAttention = boardAttention(graph, 'b-atlas', state.issueTypes, state.flows, {
      boards: state.boards,
      now: T,
    })
    const beforePlanning = planningRecords(
      planningInitiatives(graph, 'b-atlas', state.issueTypes),
      graph,
      'b-atlas',
      new Map(),
    )

    const option: Item = {
      id: 'disc-bad',
      title: 'Blocked option',
      typeId: 't-story',
      createdAt: T - 20 * DAY,
      blocked: true,
      blockedReason: 'Waiting on an experiment',
      dueDate: '2020-01-01',
      targetStartDate: '2020-01-01',
      targetEndDate: '2020-01-02',
      assignees: [],
    }
    graph.items.push(option)
    graph.placements.push({ id: 'p-bad', boardId: 'b-atlas', itemId: option.id, laneId: laneIdNamed(graph, 'b-atlas', 'Explore'), rank: 0 })
    graph.edges.push({ id: 'e-bad', kind: 'decomposition', from: 'init-signup', to: option.id })

    expect(initiativeHealth('init-signup', graph, T)).toEqual(beforeHealth)
    const afterAttention = boardAttention(graph, 'b-atlas', state.issueTypes, state.flows, {
      boards: state.boards,
      now: T,
    })
    expect(afterAttention.counts).toEqual(beforeAttention.counts)
    expect(afterAttention.rows.some((row) => row.item.id === option.id)).toBe(false)
    expect(planningLeaves('init-signup', graph).some((leaf) => leaf.id === option.id)).toBe(false)
    expect(
      planningRecords(planningInitiatives(graph, 'b-atlas', state.issueTypes), graph, 'b-atlas', new Map()),
    ).toEqual(beforePlanning)

    // An Initiative-type item placed in discovery is not a delivery unit either.
    const initiativeType = initiativeTypeId(state.issueTypes)!
    const staleInitiative: Item = {
      id: 'disc-initiative',
      title: 'Stale initiative placed in discovery',
      typeId: initiativeType,
      createdAt: T,
    }
    graph.items.push(staleInitiative)
    graph.placements.push({ id: 'p-stale', boardId: 'b-atlas', itemId: staleInitiative.id, laneId: laneIdNamed(graph, 'b-atlas', 'Ideas'), rank: 0 })
    expect(planningInitiatives(graph, 'b-atlas', state.issueTypes).some((item) => item.id === staleInitiative.id)).toBe(false)
    expect(planningRecord(graph.items.find((item) => item.id === 'init-signup')!, graph, 'b-atlas', new Map()).leaves).toBe(5)
  })

  it('keeps discovery cards out of the seeded demo board’s delivery readings', () => {
    const seed = createSeed()
    const graph: Graph = { items: seed.items, edges: seed.edges, links: seed.links, placements: seed.placements, lanes: seed.lanes }
    // The seeded Nova options are in discovery, but no Nova delivery reading contains them.
    const model = buildBoardModel(graph)
    // Lakehouse has one delivery card and one discovery option: only the delivery card counts.
    expect(model.rollup.get('init-lakehouse')?.total).toBe(1)
    expect(planningLeaves('init-lakehouse', graph).map((item) => item.id)).not.toContain('st-cost-attribution')
    expect(initiativeHealth('init-audit', graph, Date.UTC(2026, 9, 15)).flags.some((flag) => flag.flag === 'blocked')).toBe(false)
  })
})
