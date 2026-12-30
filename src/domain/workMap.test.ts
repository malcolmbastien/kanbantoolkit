import { describe, expect, it } from 'vitest'
import {
  buildWorkMap,
  discoveryWorkNode,
  discoveryWorkNodeId,
  initiativeWorkNodes,
  matchWorkMap,
  peopleOnWork,
  personNodeOf,
  workNodeOf,
  workOfPerson,
} from './workMap'
import type { Edge, IssueType, Item, Lane, Placement, User } from './types'

const issueTypes: IssueType[] = [
  { id: 't-initiative', name: 'Initiative', color: '#64748b' },
  { id: 't-story', name: 'User Story', color: '#0ea5e9' },
  { id: 't-subtask', name: 'Sub-task', color: '#94a3b8' },
]
const users: User[] = [
  { id: 'u-maya', name: 'Maya Blake' },
  { id: 'u-riley', name: 'Riley Kim' },
  { id: 'u-diego', name: 'Diego Santos' },
]
const lanes: Lane[] = [
  { id: 'l-backlog', boardId: 'b-atlas', parentId: null, order: 0, name: 'Backlog', flowId: 'f-cards', stage: 'backlog' },
  { id: 'l-progress', boardId: 'b-atlas', parentId: null, order: 1, name: 'In progress', flowId: 'f-cards', stage: 'inProgress' },
]
const item = (id: string, title: string, typeId: string, over: Partial<Item> = {}): Item => ({
  id,
  title,
  typeId,
  createdAt: 1,
  ...over,
})
const edge = (from: string, to: string): Edge => ({ id: `e-${from}-${to}`, kind: 'decomposition', from, to })
const place = (itemId: string, boardId = 'b-atlas'): Placement => ({
  id: `p-${boardId}-${itemId}`,
  boardId,
  itemId,
  laneId: 'l-progress',
})

describe('buildWorkMap', () => {
  const signup = item('init-signup', 'Signup redesign', 't-initiative', { assignees: ['u-maya'] })
  const billing = item('init-billing', 'Billing migration', 't-initiative', { assignees: ['u-diego'] })
  const empty = item('init-empty', 'Empty initiative', 't-initiative')
  const rebuild = item('card-rebuild', 'Rebuild the signup form', 't-story', { assignees: ['u-maya', 'u-riley'] })
  const retry = item('card-retry', 'Payment retries', 't-story', { assignees: ['u-diego', 'u-riley'] })
  const orphan = item('card-orphan', 'Orphan card', 't-story', { assignees: ['u-nobody'] })
  const sub = item('card-sub', 'Sub-task', 't-subtask', { assignees: ['u-nobody'] })
  const archived = item('card-old', 'Old card', 't-story', { assignees: ['u-riley'], archived: true })
  const items = [signup, billing, empty, rebuild, retry, orphan, sub, archived]
  const edges = [edge('init-signup', 'card-rebuild'), edge('init-billing', 'card-retry')]
  const placements = [
    place('init-signup'),
    place('init-billing'),
    place('init-empty'),
    place('card-rebuild'),
    place('card-retry'),
    place('card-orphan'),
    place('card-sub'),
    place('card-old'),
  ]
  const map = buildWorkMap({ boardId: 'b-atlas', items, edges, placements, lanes, issueTypes, users })

  it('shows only live board initiatives and people assigned to them or their cards', () => {
    expect(initiativeWorkNodes(map).map((node) => node.itemId)).toEqual(['init-signup', 'init-billing', 'init-empty'])
    expect(peopleOnWork(map, workNodeOf(map, 'work:init-signup')!.id).map((person) => person.personId)).toEqual([
      'u-maya',
      'u-riley',
    ])
    expect(peopleOnWork(map, 'work:init-billing').map((person) => person.personId)).toEqual(['u-diego', 'u-riley'])
    expect(peopleOnWork(map, 'work:init-empty')).toEqual([])
    // Orphan-card-only people, sub-tasks and archived cards do not appear.
    expect(map.people.map((person) => person.personId)).toEqual(['u-maya', 'u-riley', 'u-diego'])
    expect(map.edges).toHaveLength(4)
    expect(workOfPerson(map, 'person:u-riley').map((node) => (node.kind === 'initiative' ? node.itemId : 'discovery'))).toEqual([
      'init-signup',
      'init-billing',
    ])
    const signup = workNodeOf(map, 'work:init-signup')
    expect(signup?.kind).toBe('initiative')
    if (signup?.kind === 'initiative') expect(signup.stage).toBe('inProgress')
  })

  it('dedupes repeated assignments and rolls people up through nested initiatives on this board', () => {
    const parent = item('init-parent', 'Parent initiative', 't-initiative', { assignees: ['u-maya', 'u-maya'] })
    const child = item('init-child', 'Child initiative', 't-initiative', { assignees: ['u-riley'] })
    const card = item('card-deep', 'Deep card', 't-story', { assignees: ['u-riley', 'u-maya', 'u-riley'] })
    const nested = buildWorkMap({
      boardId: 'b-atlas',
      items: [parent, child, card],
      edges: [edge('init-parent', 'init-child'), edge('init-child', 'card-deep')],
      placements: [place('init-parent'), place('init-child'), place('card-deep')],
      lanes,
      issueTypes,
      users,
    })
    expect(peopleOnWork(nested, 'work:init-parent').map((person) => person.personId)).toEqual(['u-maya', 'u-riley'])
    expect(peopleOnWork(nested, 'work:init-child').map((person) => person.personId)).toEqual([
      'u-riley',
      'u-maya',
    ])
    expect(nested.edges).toHaveLength(4)
  })

  it('keeps removed accounts as Former member and ignores archived or other-board work', () => {
    const active = item('init-active', 'Active', 't-initiative', { assignees: ['u-removed'] })
    const archivedInit = item('init-archived', 'Archived', 't-initiative', { assignees: ['u-maya'], archived: true })
    const other = item('init-other', 'Other board', 't-initiative', { assignees: ['u-riley'] })
    const otherCard = item('card-other', 'Other card', 't-story', { assignees: ['u-diego'] })
    const built = buildWorkMap({
      boardId: 'b-atlas',
      items: [active, archivedInit, other, otherCard],
      edges: [edge('init-other', 'card-other')],
      placements: [place('init-active'), place('init-archived'), place('init-other', 'b-nova'), place('card-other', 'b-nova')],
      lanes,
      issueTypes,
      users,
    })
    expect(initiativeWorkNodes(built).map((node) => node.itemId)).toEqual(['init-active'])
    expect(built.people).toHaveLength(1)
    expect(personNodeOf(built, built.people[0].id)).toMatchObject({
      name: 'Former member',
      initials: 'FM',
      gone: true,
    })
  })

  it('aggregates people on live discovery options into one Discovery group, never option nodes', () => {
    const discoveryLanes: Lane[] = [
      ...lanes,
      { id: 'l-ideas', boardId: 'b-atlas', parentId: null, order: 0, name: 'Ideas', flowId: 'f-discovery', stage: 'ideas' },
      { id: 'l-explore', boardId: 'b-atlas', parentId: null, order: 1, name: 'Explore', flowId: 'f-discovery', stage: 'explore' },
      { id: 'l-ready', boardId: 'b-atlas', parentId: null, order: 2, name: 'Ready to commit', flowId: 'f-discovery', stage: 'readyToCommit' },
    ]
    const initiative = item('init-one', 'One initiative', 't-initiative', { assignees: ['u-maya'] })
    const deliveryCard = item('card-one', 'Delivery card', 't-story', { assignees: ['u-riley'] })
    const optionA = item('opt-a', 'Option A', 't-story', { assignees: ['u-diego'] })
    const optionB = item('opt-b', 'Option B', 't-none', { assignees: ['u-diego', 'u-riley'] })
    const optionC = item('opt-c', 'Option C', 't-story')
    const archivedOption = item('opt-old', 'Archived option', 't-story', { assignees: ['u-nobody'], archived: true })
    const subOption = item('opt-sub', 'Sub option', 't-subtask', { assignees: ['u-nobody'] })
    const otherOption = item('opt-other', 'Other board option', 't-story', { assignees: ['u-nobody'] })
    const placeIn = (itemId: string, laneId: string, boardId = 'b-atlas'): Placement => ({
      ...place(itemId, boardId),
      laneId,
    })
    const built = buildWorkMap({
      boardId: 'b-atlas',
      items: [initiative, deliveryCard, optionA, optionB, optionC, archivedOption, subOption, otherOption],
      edges: [edge('init-one', 'card-one'), edge('init-one', 'opt-a')],
      placements: [
        place('init-one'),
        place('card-one'),
        placeIn('opt-a', 'l-explore'),
        placeIn('opt-b', 'l-ready'),
        placeIn('opt-c', 'l-ideas'),
        placeIn('opt-old', 'l-ideas'),
        placeIn('opt-sub', 'l-ideas'),
        placeIn('opt-other', 'l-ideas', 'b-nova'),
      ],
      lanes: discoveryLanes,
      issueTypes,
      users,
    })
    expect(initiativeWorkNodes(built).map((node) => node.itemId)).toEqual(['init-one'])
    const discovery = discoveryWorkNode(built)!
    expect(discovery.id).toBe(discoveryWorkNodeId('b-atlas'))
    expect(discovery.title).toBe('Discovery')
    expect(discovery.options).toEqual([
      { itemId: 'opt-a', title: 'Option A', stage: 'explore', personNodeIds: ['person:u-diego'] },
      { itemId: 'opt-b', title: 'Option B', stage: 'readyToCommit', personNodeIds: ['person:u-diego', 'person:u-riley'] },
      { itemId: 'opt-c', title: 'Option C', stage: 'ideas', personNodeIds: [] },
    ])
    expect(peopleOnWork(built, discovery.id).map((person) => person.personId)).toEqual(['u-diego', 'u-riley'])
    expect(new Set(discovery.personNodeIds).size).toBe(discovery.personNodeIds.length)
    // A discovery option decomposed under an initiative does not attach its people to the
    // delivery initiative; they connect through the Discovery group only.
    expect(peopleOnWork(built, 'work:init-one').map((person) => person.personId)).toEqual(['u-maya', 'u-riley'])
    expect(workOfPerson(built, 'person:u-diego').map((node) => node.kind)).toEqual(['discovery'])
    expect(workOfPerson(built, 'person:u-riley').map((node) => node.kind)).toEqual(['initiative', 'discovery'])
    expect(built.initiatives.some((node) => node.kind === 'initiative' && ['opt-a', 'opt-b'].includes(node.itemId))).toBe(false)
    const byDiscovery = matchWorkMap(built, 'discovery')!
    expect([...byDiscovery.workNodeIds]).toEqual([discovery.id])
    expect([...byDiscovery.personNodeIds].sort()).toEqual(['person:u-diego', 'person:u-riley'])
  })

  it('has no Discovery group when no live discovery option has an assignee', () => {
    const unassigned = item('opt-empty', 'Unassigned option', 't-story')
    const built = buildWorkMap({
      boardId: 'b-atlas',
      items: [unassigned],
      edges: [],
      placements: [{ ...place('opt-empty'), laneId: 'l-ideas' }],
      lanes: [
        ...lanes,
        { id: 'l-ideas', boardId: 'b-atlas', parentId: null, order: 0, name: 'Ideas', flowId: 'f-discovery', stage: 'ideas' },
      ],
      issueTypes,
      users,
    })
    expect(discoveryWorkNode(built)).toBeUndefined()
    expect(built.initiatives).toEqual([])
    expect(built.people).toEqual([])
  })

  it('is deterministic and empty honestly', () => {
    expect(buildWorkMap({ boardId: 'b-atlas', items, edges, placements, lanes, issueTypes, users })).toEqual(map)
    expect(buildWorkMap({ boardId: 'none', items, edges, placements, lanes, issueTypes, users })).toEqual({
      boardId: 'none',
      initiatives: [],
      people: [],
      edges: [],
    })
  })

  it('matches a person to their initiatives and an initiative to its people', () => {
    const byMaya = matchWorkMap(map, 'maya')!
    expect([...byMaya.personNodeIds]).toEqual(['person:u-maya'])
    expect([...byMaya.workNodeIds]).toEqual(['work:init-signup'])
    const byBilling = matchWorkMap(map, 'billing')!
    expect([...byBilling.workNodeIds]).toEqual(['work:init-billing'])
    expect([...byBilling.personNodeIds]).toEqual(['person:u-diego', 'person:u-riley'])
    expect(matchWorkMap(map, '   ')).toBeNull()
  })
})
