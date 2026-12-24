import { describe, expect, it } from 'vitest'
import {
  BOARD_SEARCH_DAY_BUCKETS,
  BOARD_SEARCH_PAGE_SIZE,
  pageOf,
  searchBoard,
  searchFacetCounts,
  type BoardSearchInput,
  type BoardSearchNote,
} from './boardSearch'
import { NO_FILTERS, type CardFilters } from './filters'
import type { Edge, Item, ItemLink, IssueType, Lane, Placement } from './types'

const T = Date.UTC(2026, 9, 15, 9, 0, 0)

const types: IssueType[] = [
  { id: 't-card', name: 'Card', color: '#3b82f6' },
  { id: 't-bug', name: 'Bug', color: '#ef4444' },
  { id: 't-initiative', name: 'Initiative', color: '#8b5cf6' },
]

const lanes: Lane[] = [
  { id: 'l-backlog', boardId: 'b-1', parentId: null, order: 0, name: 'Backlog', flowId: 'f-1', stage: 'backlog' },
  { id: 'l-dev', boardId: 'b-1', parentId: null, order: 1, name: 'Dev', flowId: 'f-1', stage: 'inProgress' },
  { id: 'l-done', boardId: 'b-1', parentId: null, order: 2, name: 'Done', flowId: 'f-1', stage: 'done' },
  { id: 'l-other', boardId: 'b-2', parentId: null, order: 0, name: 'Backlog', flowId: 'f-2', stage: 'backlog' },
]

const card = (id: string, title: string, over: Partial<Item> = {}): Item => ({
  id,
  title,
  typeId: 't-card',
  createdAt: T,
  ...over,
})

const items: Item[] = [
  card('i-title', 'Gateway rewrite', { createdAt: T + 3 }),
  card('i-description', 'Another card', { createdAt: T + 2, description: 'Move the gateway to the edge' }),
  card('i-link', 'Fourth card', { createdAt: T + 1, externalLabel: 'ATLAS-431 gateway' }),
  card('i-note', 'Fifth card', {
    createdAt: T,
    log: [{ id: 'n-1', at: T, kind: 'noted', note: 'The gateway retry budget' }],
  }),
  card('i-blocked', 'Blocked gateway', { blocked: true, priority: 'urgent', assignees: ['u-ada'], typeId: 't-bug' }),
  card('i-other-board', 'Gateway elsewhere', {}),
  card('i-archived', 'Archived gateway', { archived: true }),
]

const placements: Placement[] = [
  { id: 'p-1', boardId: 'b-1', itemId: 'i-title', laneId: 'l-backlog', rank: 0 },
  { id: 'p-2', boardId: 'b-1', itemId: 'i-description', laneId: 'l-dev', rank: 1 },
  { id: 'p-3', boardId: 'b-1', itemId: 'i-link', laneId: 'l-dev', rank: 2 },
  { id: 'p-4', boardId: 'b-1', itemId: 'i-note', laneId: 'l-done', rank: 3 },
  { id: 'p-5', boardId: 'b-1', itemId: 'i-blocked', laneId: 'l-backlog', rank: 4 },
  { id: 'p-6', boardId: 'b-2', itemId: 'i-other-board', laneId: 'l-other', rank: 0 },
  { id: 'p-7', boardId: 'b-1', itemId: 'i-archived', laneId: 'l-done', rank: 5 },
]

const edges: Edge[] = []
const links: ItemLink[] = []

const input = (over: Partial<BoardSearchInput> = {}): BoardSearchInput => ({
  boardId: 'b-1',
  query: 'gateway',
  items,
  placements,
  lanes,
  edges,
  links,
  issueTypes: types,
  filters: NO_FILTERS,
  now: T,
  ...over,
})

const ids = (hits: { item: Item }[]) => hits.map((hit) => hit.item.id)

describe('searching one board’s live work', () => {
  it('finds the title, description, link and note, and never another board’s card', () => {
    const hits = searchBoard(input())
    expect(ids(hits)).toEqual(['i-title', 'i-blocked', 'i-description', 'i-link', 'i-note'])
    expect(hits.find((hit) => hit.item.id === 'i-description')?.match?.field).toBe('description')
    expect(hits.find((hit) => hit.item.id === 'i-link')?.match?.field).toBe('link')
    expect(hits.find((hit) => hit.item.id === 'i-note')?.match?.field).toBe('note')
    // Archived work is the Archive's, and another board's work is not this board's.
    expect(ids(hits)).not.toContain('i-other-board')
    expect(ids(hits)).not.toContain('i-archived')
  })

  it('reads a note the server answered with, only for a card on this board', () => {
    const remoteItem = card('i-remote', 'A card whose note matters')
    const notes: BoardSearchNote[] = [
      { itemId: 'i-remote', entry: { id: 'remote-1', at: T, kind: 'noted', note: 'gateway retry budget' } },
      { itemId: 'i-other-board', entry: { id: 'remote-2', at: T, kind: 'noted', note: 'gateway elsewhere' } },
    ]
    const hits = searchBoard(
      input({
        notes,
        items: [...items, remoteItem],
        placements: [...placements, { id: 'p-remote', boardId: 'b-1', itemId: 'i-remote', laneId: 'l-dev', rank: 8 }],
      }),
    )
    expect(hits.find((hit) => hit.item.id === 'i-remote')?.match?.field).toBe('note')
    expect(ids(hits)).not.toContain('i-other-board')
  })

  it('narrows by the board’s filters, and by the search-only stage', () => {
    const bugOnly: CardFilters = { ...NO_FILTERS, typeIds: ['t-bug'] }
    expect(ids(searchBoard(input({ filters: bugOnly })))).toEqual(['i-blocked'])

    const urgent: CardFilters = { ...NO_FILTERS, priorities: ['urgent'] }
    expect(ids(searchBoard(input({ filters: urgent })))).toEqual(['i-blocked'])

    const assigned: CardFilters = { ...NO_FILTERS, assigneeIds: ['u-ada'] }
    expect(ids(searchBoard(input({ filters: assigned })))).toEqual(['i-blocked'])

    expect(ids(searchBoard(input({ stage: 'done' })))).toEqual(['i-note'])
    expect(ids(searchBoard(input({ stage: 'inProgress' })))).toEqual(['i-description', 'i-link'])
  })

  it('reads the title first, then the body, the link and the note', () => {
    expect(searchBoard(input()).map((hit) => hit.match?.field)).toEqual([
      'title',
      'title',
      'description',
      'link',
      'note',
    ])
  })

  it('breaks relevance ties by the board order, with no sort preference', () => {
    const hits = searchBoard(input())
    expect(ids(hits)).toEqual(['i-title', 'i-blocked', 'i-description', 'i-link', 'i-note'])
    expect(hits[0].boardIndex).toBeLessThan(hits[1].boardIndex)
  })

  it('pages a result set, clamping a page beyond the end', () => {
    const hits = searchBoard(input())
    const first = pageOf(hits, 0, 2)
    expect(ids(first.rows)).toEqual(['i-title', 'i-blocked'])
    expect(first).toMatchObject({ page: 1, pages: 3, total: 5 })
    const last = pageOf(hits, 2, 2)
    expect(ids(last.rows)).toEqual(['i-note'])
    expect(pageOf(hits, 99, 2).page).toBe(3)
    expect(pageOf([], 4).pages).toBe(1)
    expect(BOARD_SEARCH_PAGE_SIZE).toBe(50)
  })

  it('lists the board’s live items in board order when there is no query, still narrowed by filters', () => {
    const blank = searchBoard(input({ query: '   ' }))
    expect(ids(blank)).toEqual(['i-title', 'i-description', 'i-link', 'i-note', 'i-blocked'])
    expect(blank.every((hit) => hit.match === undefined)).toBe(true)
    expect(ids(searchBoard(input({ query: '', filters: { ...NO_FILTERS, typeIds: ['t-bug'] } })))).toEqual(['i-blocked'])
    expect(ids(searchBoard(input({ query: '', stage: 'done' })))).toEqual(['i-note'])
    expect(searchBoard(input({ query: 'nothing here' }))).toEqual([])
    expect(searchBoard(input({ boardId: 'b-empty', query: '' }))).toEqual([])
  })

  it('reads an initiative’s derived section rather than a lane', () => {
    const initiative = card('i-initiative', 'Gateway programme', { typeId: 't-initiative' })
    const child = card('i-child', 'Gateway card')
    const withInitiative: Item[] = [...items, initiative, child]
    const withPlacements: Placement[] = [
      ...placements,
      { id: 'p-i', boardId: 'b-1', itemId: 'i-initiative', laneId: 'l-dev', rank: 6 },
      { id: 'p-c', boardId: 'b-1', itemId: 'i-child', laneId: 'l-dev', rank: 7 },
    ]
    const hits = searchBoard(
      input({ items: withInitiative, placements: withPlacements, query: 'Gateway programme' }),
    )
    expect(hits[0]).toMatchObject({ status: 'In Progress', stage: 'inProgress' })
  })

  it('omits Sub-task items from search and facet counts', () => {
    const subtype: IssueType = { id: 't-subtask', name: 'Sub-task', color: '#94a3b8' }
    const withSubtask = [...items, card('i-subtask', 'Gateway sub-task', { typeId: 't-subtask' })]
    const withSubtaskPlacements = [
      ...placements,
      { id: 'p-sub', boardId: 'b-1', itemId: 'i-subtask', laneId: 'l-dev', rank: 9 },
    ]
    const allTypes = [...types, subtype]
    const hits = searchBoard(input({ items: withSubtask, placements: withSubtaskPlacements, issueTypes: allTypes }))
    expect(ids(hits)).not.toContain('i-subtask')
    const facets = searchFacetCounts(
      input({ items: withSubtask, placements: withSubtaskPlacements, issueTypes: allTypes }),
    )
    expect(facets.type.all).toBe(5)
    expect(facets.type.byId).toEqual({ 't-card': 4, 't-bug': 1 })
  })

  it('counts each filter choice under the other filters, ignoring its own criterion', () => {
    const all = searchFacetCounts(input())
    expect(all.type.all).toBe(5)
    expect(all.type.byId).toEqual({ 't-card': 4, 't-bug': 1 })
    expect(all.priority.all).toBe(5)
    expect(all.priority.byId).toEqual({ urgent: 1 })
    expect(all.person.all).toBe(5)
    expect(all.person.byId).toEqual({ 'u-ada': 1 })
    expect(all.person.unassigned).toBe(4)

    const typed = searchFacetCounts(input({ filters: { ...NO_FILTERS, typeIds: ['t-bug'] } }))
    // Type ignores its own filter; every other group respects it.
    expect(typed.type.all).toBe(5)
    expect(typed.type.byId).toEqual({ 't-card': 4, 't-bug': 1 })
    expect(typed.priority.all).toBe(1)
    expect(typed.priority.byId).toEqual({ urgent: 1 })
    expect(typed.person.all).toBe(1)

    const prioritized = searchFacetCounts(input({ filters: { ...NO_FILTERS, priorities: ['urgent'] } }))
    expect(prioritized.priority.all).toBe(5)
    expect(prioritized.priority.byId).toEqual({ urgent: 1 })
    expect(prioritized.type.all).toBe(1)
    expect(prioritized.type.byId).toEqual({ 't-bug': 1 })

    const assigned = searchFacetCounts(input({ filters: { ...NO_FILTERS, assigneeIds: ['u-ada'] } }))
    expect(assigned.person.all).toBe(5)
    expect(assigned.person.byId).toEqual({ 'u-ada': 1 })
    expect(assigned.person.unassigned).toBe(4)
    expect(assigned.type.all).toBe(1)

    const done = searchFacetCounts(input({ stage: 'done' }))
    expect(done.type.all).toBe(1)
  })

  it('counts tags, initiative subtrees and age and created day thresholds', () => {
    const DAY = 86_400_000
    const ago = (days: number) => T - days * DAY
    const tagged = [
      card('i-one', 'Gateway one', { createdAt: ago(10), updatedAt: ago(2), tagIds: ['tag-a', 'tag-b'], assignees: ['u-ada'] }),
      card('i-two', 'Gateway two', { typeId: 't-bug', createdAt: ago(20), updatedAt: ago(10), tagIds: ['tag-a'] }),
      card('i-three', 'Gateway three', { createdAt: ago(40), updatedAt: ago(35) }),
      card('i-root', 'Gateway programme', { typeId: 't-initiative', createdAt: ago(2) }),
      card('i-child', 'Gateway child', { createdAt: ago(2) }),
    ]
    const agedPlacements: Placement[] = [
      { id: 'ap-1', boardId: 'b-1', itemId: 'i-one', laneId: 'l-dev', rank: 0, laneEnteredAt: ago(8) },
      { id: 'ap-2', boardId: 'b-1', itemId: 'i-two', laneId: 'l-dev', rank: 1, laneEnteredAt: ago(15) },
      { id: 'ap-3', boardId: 'b-1', itemId: 'i-three', laneId: 'l-dev', rank: 2, laneEnteredAt: ago(31) },
      { id: 'ap-4', boardId: 'b-1', itemId: 'i-root', laneId: 'l-dev', rank: 3 },
      { id: 'ap-5', boardId: 'b-1', itemId: 'i-child', laneId: 'l-dev', rank: 4, laneEnteredAt: ago(1) },
    ]
    const decomposition: Edge[] = [{ id: 'e-root-child', kind: 'decomposition', from: 'i-root', to: 'i-child' }]
    const facetsOf = (patch: Partial<BoardSearchInput> = {}) =>
      searchFacetCounts(
        input({ query: 'gateway', items: tagged, placements: agedPlacements, edges: decomposition, ...patch }),
      )

    const facets = facetsOf()
    expect(facets.tag.all).toBe(5)
    expect(facets.tag.byId).toEqual({ 'tag-a': 2, 'tag-b': 1 })
    expect(facets.initiative.all).toBe(5)
    expect(facets.initiative.byId).toEqual({ 'i-root': 2 })
    expect(facets.age.all).toBe(5)
    expect(BOARD_SEARCH_DAY_BUCKETS.map((days) => facets.age.byDays[days])).toEqual([3, 2, 1])
    expect(facets.created.all).toBe(5)
    expect(BOARD_SEARCH_DAY_BUCKETS.map((days) => facets.created.byDays[days])).toEqual([3, 2, 1])
    expect(facets.updated.all).toBe(5)
    expect(BOARD_SEARCH_DAY_BUCKETS.map((days) => facets.updated.byDays[days])).toEqual([2, 1, 1])

    const taggedOnly = facetsOf({ filters: { ...NO_FILTERS, tagIds: ['tag-b'] } })
    expect(taggedOnly.tag.all).toBe(5)
    expect(taggedOnly.tag.byId).toEqual({ 'tag-a': 2, 'tag-b': 1 })
    expect(taggedOnly.type.all).toBe(1)

    const scoped = facetsOf({ filters: { ...NO_FILTERS, initiativeId: 'i-root' } })
    expect(scoped.initiative.all).toBe(5)
    expect(scoped.initiative.byId).toEqual({ 'i-root': 2 })
    expect(scoped.type.all).toBe(2)

    const old = facetsOf({ filters: { ...NO_FILTERS, minAgeDays: 14 } })
    expect(old.age.all).toBe(5)
    expect(BOARD_SEARCH_DAY_BUCKETS.map((days) => old.age.byDays[days])).toEqual([3, 2, 1])
    expect(old.type.all).toBe(2)

    const recentlyCreated = facetsOf({ filters: { ...NO_FILTERS, minCreatedDays: 14 } })
    expect(recentlyCreated.created.all).toBe(5)
    expect(recentlyCreated.type.all).toBe(2)

    const recentlyUpdated = facetsOf({ filters: { ...NO_FILTERS, minUpdatedDays: 14 } })
    expect(recentlyUpdated.updated.all).toBe(5)
    expect(BOARD_SEARCH_DAY_BUCKETS.map((days) => recentlyUpdated.updated.byDays[days])).toEqual([2, 1, 1])
    expect(recentlyUpdated.type.all).toBe(1)
  })
})
