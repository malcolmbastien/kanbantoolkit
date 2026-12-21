import { describe, expect, it } from 'vitest'
import { copyCardsFlow } from './flows'
import {
  criteriaOf,
  criteriaOnLeaving,
  criteriaProgress,
  criteriaStates,
  criterionTextOf,
  exitCriteriaBlock,
  exitCriteriaMoveBlock,
  openCriteria,
  toggleCriterion,
} from './exitCriteria'
import type { BoardFlow, Item, Lane, Placement } from './types'

const cell = (extra: Partial<Lane> = {}): Lane => ({
  id: 'c1',
  boardId: 'b',
  parentId: 'r',
  order: 0,
  name: 'Cell',
  flowId: 'f',
  ...extra,
})

const item = (id: string, extra: Partial<Item> = {}): Item => ({ id, title: id, typeId: 't-card', createdAt: 0, ...extra })

describe('exit criteria', () => {
  it('reads no criteria from a cell that has none, or from no cell', () => {
    expect(criteriaOf([cell()], 'c1')).toEqual([])
    expect(criteriaOf([], undefined)).toEqual([])
    expect(criteriaOf([cell()], 'missing')).toEqual([])
  })

  it('lists what is still open for the cell a card sits in', () => {
    const lane = cell({ exitCriteria: [{ id: 'k1', text: 'Rechnung verschickt' }, { id: 'k2', text: 'Zahlung da' }] })
    const card = item('a', { criteriaChecks: [{ criterionId: 'k1', at: 5 }] })
    expect(openCriteria(card, [lane], lane.id).map((c) => c.id)).toEqual(['k2'])
  })

  it('ignores a tick that belongs to another cell', () => {
    const lane = cell({ exitCriteria: [{ id: 'k2', text: 'Zahlung da' }] })
    const card = item('a', { criteriaChecks: [{ criterionId: 'elsewhere', at: 5 }] })
    expect(openCriteria(card, [lane], lane.id).map((c) => c.id)).toEqual(['k2'])
  })

  it('ticks and unticks one criterion', () => {
    const once = toggleCriterion(item('a'), 'k1', 7, 'u1')
    expect(once.criteriaChecks).toEqual([{ criterionId: 'k1', at: 7, by: 'u1' }])
    expect(toggleCriterion(once, 'k1', 9).criteriaChecks).toBeUndefined()
  })

  it('leaves the other ticks alone and omits an unknown author', () => {
    const two = toggleCriterion(toggleCriterion(item('a'), 'k1', 1), 'k2', 2)
    expect(two.criteriaChecks).toEqual([{ criterionId: 'k1', at: 1 }, { criterionId: 'k2', at: 2 }])
    expect(toggleCriterion(two, 'k1', 3).criteriaChecks).toEqual([{ criterionId: 'k2', at: 2 }])
  })

  it('names the cell and counts the criteria still open on the way out', () => {
    const lane = cell({ name: 'Review', exitCriteria: [{ id: 'k1', text: 'Reviewed' }, { id: 'k2', text: 'Paid' }] })
    const lanes = [lane]
    const two = exitCriteriaBlock(item('a'), lanes, lane.id)
    expect(two).toMatchObject({ laneId: 'c1', laneName: 'Review', remaining: 2, message: 'Review has 2 unticked exit criteria.' })
    const one = exitCriteriaBlock(item('a', { criteriaChecks: [{ criterionId: 'k1', at: 1 }] }), lanes, lane.id)
    expect(one).toMatchObject({ remaining: 1, message: 'Review has 1 unticked exit criterion.' })
    // Ticking every criterion, or having no cell or no criteria, is no block at all.
    expect(exitCriteriaBlock(item('a', { criteriaChecks: [{ criterionId: 'k1', at: 1 }, { criterionId: 'k2', at: 2 }] }), lanes, lane.id)).toBeUndefined()
    expect(exitCriteriaBlock(item('a'), [cell()], 'c1')).toBeUndefined()
    expect(exitCriteriaBlock(item('a'), [], undefined)).toBeUndefined()
  })

  it('lists the cell’s criteria with the card’s own ticks', () => {
    const lane = cell({ exitCriteria: [{ id: 'k1', text: 'Reviewed' }, { id: 'k2', text: 'Paid' }] })
    expect(criteriaStates(item('a', { criteriaChecks: [{ criterionId: 'k2', at: 2 }] }), [lane], lane.id)).toEqual([
      { id: 'k1', text: 'Reviewed', done: false, laneId: 'c1', laneName: 'Cell' },
      { id: 'k2', text: 'Paid', done: true, laneId: 'c1', laneName: 'Cell' },
    ])
    expect(criteriaStates(item('a'), [], undefined)).toEqual([])
  })

  it('reads how many of the cell’s criteria the card has ticked', () => {
    const lane = cell({ exitCriteria: [{ id: 'k1', text: 'Reviewed' }, { id: 'k2', text: 'Paid' }] })
    const lanes = [lane]
    expect(criteriaProgress(item('a'), lanes, lane.id)).toEqual({ done: 0, total: 2 })
    expect(criteriaProgress(item('a', { criteriaChecks: [{ criterionId: 'k1', at: 1 }] }), lanes, lane.id)).toEqual({ done: 1, total: 2 })
    expect(criteriaProgress(item('a', { criteriaChecks: [{ criterionId: 'k1', at: 1 }, { criterionId: 'k2', at: 2 }] }), lanes, lane.id)).toEqual({ done: 2, total: 2 })
    expect(criteriaProgress(item('a'), [cell()], 'c1')).toEqual({ done: 0, total: 0 })
    expect(criteriaProgress(item('a'), [], undefined)).toEqual({ done: 0, total: 0 })
  })

  it('inherits an ancestor’s criteria into a child cell, after the child’s own', () => {
    const parent = cell({ id: 'parent', name: 'In Progress', parentId: null, exitCriteria: [{ id: 'kp', text: 'Parent gate' }] })
    const child = cell({ id: 'child', name: 'Dev', parentId: 'parent', exitCriteria: [{ id: 'kc', text: 'Child gate' }] })
    const lanes = [parent, child]
    expect(criteriaOf(lanes, child.id)).toEqual([
      { id: 'kp', text: 'Parent gate' },
      { id: 'kc', text: 'Child gate' },
    ])
    expect(criteriaOf(lanes, parent.id)).toEqual([{ id: 'kp', text: 'Parent gate' }])
    const card = item('a', { criteriaChecks: [{ criterionId: 'kp', at: 1 }] })
    expect(criteriaStates(card, lanes, child.id)).toEqual([
      { id: 'kp', text: 'Parent gate', done: true, laneId: 'parent', laneName: 'In Progress' },
      { id: 'kc', text: 'Child gate', done: false, laneId: 'child', laneName: 'Dev' },
    ])
    expect(openCriteria(card, lanes, child.id).map((c) => c.id)).toEqual(['kc'])
    expect(criteriaProgress(card, lanes, child.id)).toEqual({ done: 1, total: 2 })
    expect(exitCriteriaBlock(item('a'), lanes, child.id)).toMatchObject({
      laneId: 'child',
      laneName: 'Dev',
      remaining: 2,
      message: 'Dev has 2 unticked exit criteria.',
    })
  })

  it('finds a criterion’s words in any lane that still lists it', () => {
    const lanes = [cell({ id: 'c1' }), cell({ id: 'c2', exitCriteria: [{ id: 'k2', text: 'Paid' }] })]
    expect(criterionTextOf(lanes, 'k2')).toBe('Paid')
    expect(criterionTextOf(lanes, 'gone')).toBeUndefined()
  })

  it('predicts the same gate for a single drag or a group, while staying inside the cell passes', () => {
    const lanes = [
      cell({ id: 'c1', name: 'In Progress', stage: 'inProgress', exitCriteria: [{ id: 'k1', text: 'Reviewed' }] }),
      cell({ id: 'c2', name: 'Done', stage: 'done' }),
      cell({ id: 'c0', name: 'Backlog', stage: 'backlog' }),
    ]
    const card = item('a')
    const other = item('b')
    const placements: Placement[] = [
      { id: 'p1', boardId: 'b', itemId: 'a', laneId: 'c1' },
      { id: 'p2', boardId: 'b', itemId: 'b', laneId: 'c2' },
    ]
    expect(exitCriteriaMoveBlock([card, other], placements, lanes, 'b', ['a'], 'c1')).toBeUndefined()
    expect(exitCriteriaMoveBlock([card, other], placements, lanes, 'b', ['a'], 'c2')).toMatchObject({
      laneId: 'c1',
      laneName: 'In Progress',
      remaining: 1,
      message: 'In Progress has 1 unticked exit criterion.',
    })
    // Moving back to an earlier stage is allowed, so the preview stays ordinary.
    expect(exitCriteriaMoveBlock([card, other], placements, lanes, 'b', ['a'], 'c0')).toBeUndefined()
    // A selection is judged whole: the second card outside the criteria cell still cannot land.
    expect(exitCriteriaMoveBlock([card, other], placements, lanes, 'b', ['b', 'a'], 'c2')).toMatchObject({ laneId: 'c1' })
    // Ticking the last criterion releases the drag preview as it does the store's move.
    const done = item('a', { criteriaChecks: [{ criterionId: 'k1', at: 1 }] })
    expect(exitCriteriaMoveBlock([done, other], placements, lanes, 'b', ['a'], 'c2')).toBeUndefined()
    expect(exitCriteriaMoveBlock([card, other], placements, lanes, 'b', ['a'], 'c2')).toBeDefined()
  })

  it('applies only the criteria whose lane the move actually leaves', () => {
    const progress = cell({
      id: 'progress',
      name: 'In Progress',
      parentId: null,
      stage: 'inProgress',
      orientation: 'rows',
      exitCriteria: [{ id: 'kp', text: 'Stage gate' }],
    })
    const dev = cell({
      id: 'dev',
      name: 'Dev',
      parentId: 'progress',
      orientation: 'columns',
      exitCriteria: [{ id: 'kd', text: 'Dev accepted' }],
    })
    const col1 = cell({ id: 'col1', name: 'Column 1', parentId: 'dev' })
    const col2 = cell({ id: 'col2', name: 'Column 2', parentId: 'dev' })
    const test = cell({ id: 'test', name: 'Test', parentId: 'progress' })
    const done = cell({ id: 'done', name: 'Done', parentId: null, stage: 'done' })
    const lanes = [progress, dev, col1, col2, test, done]
    const card = item('a')

    // Sibling subcolumns keep the card inside Dev and In Progress: neither ancestor gate applies.
    expect(criteriaOnLeaving(lanes, 'col1', 'col2')).toEqual([])
    expect(exitCriteriaBlock(card, lanes, 'col1', 'col2')).toBeUndefined()
    const placements: Placement[] = [{ id: 'p1', boardId: 'b', itemId: 'a', laneId: 'col1' }]
    expect(exitCriteriaMoveBlock([card], placements, lanes, 'b', ['a'], 'col2')).toBeUndefined()

    // Leaving Dev for Test leaves Dev (its gate applies) but stays inside In Progress (its gate does not).
    expect(criteriaOnLeaving(lanes, 'col1', 'test').map((c) => c.id)).toEqual(['kd'])
    expect(exitCriteriaBlock(card, lanes, 'col1', 'test')).toMatchObject({
      laneId: 'col1',
      laneName: 'Column 1',
      remaining: 1,
      message: 'Column 1 has 1 unticked exit criterion.',
    })
    expect(exitCriteriaMoveBlock([card], placements, lanes, 'b', ['a'], 'test')).toMatchObject({ remaining: 1 })

    // Leaving In Progress for Done leaves both Dev and the stage, root first.
    expect(criteriaOnLeaving(lanes, 'col1', 'done').map((c) => c.id)).toEqual(['kp', 'kd'])
    expect(exitCriteriaBlock(card, lanes, 'col1', 'done')).toMatchObject({ remaining: 2 })

    // A subcolumn's own gate still applies when moving to its sibling.
    const own = cell({ id: 'col1', name: 'Column 1', parentId: 'dev', exitCriteria: [{ id: 'kc', text: 'Column signed off' }] })
    const withOwn = [progress, dev, own, col2, test, done]
    expect(criteriaOnLeaving(withOwn, 'col1', 'col2').map((c) => c.id)).toEqual(['kc'])
    expect(exitCriteriaBlock(card, withOwn, 'col1', 'col2')).toMatchObject({ remaining: 1 })
  })

  it('gives a copied flow its own criterion ids', () => {
    const flow: BoardFlow = { id: 'f', boardId: 'b', kind: 'cards', name: 'Delivery', order: 0 }
    const lanes = [
      cell({ id: 'r', parentId: null, orientation: 'columns' }),
      cell({ id: 'c1', exitCriteria: [{ id: 'k1', text: 'Rechnung verschickt' }, { id: 'k2', text: 'Zahlung da' }], kind: 'queue' }),
    ]
    let n = 0
    const copy = copyCardsFlow(flow, [flow], lanes, () => `n${++n}`)!
    const copied = copy.lanes.find((lane) => lane.exitCriteria)!
    expect(copied.exitCriteria!.map((c) => c.text)).toEqual(['Rechnung verschickt', 'Zahlung da'])
    expect(copied.exitCriteria!.map((c) => c.id)).not.toContain('k1')
    expect(copied.exitCriteria!.map((c) => c.id)).not.toContain('k2')
    expect(new Set(copied.exitCriteria!.map((c) => c.id)).size).toBe(2)
    expect(copied.kind).toBe('queue')
    // The source keeps its own ids.
    expect(lanes[1].exitCriteria!.map((c) => c.id)).toEqual(['k1', 'k2'])
  })
})
