import { describe, expect, it } from 'vitest'
import { createSeed } from './seed'
import { boardDiscoverySummary } from './discoverySummary'
import type { BoardFlow, IssueType, Item, Lane, Placement } from './types'

const issueTypes: IssueType[] = [
  { id: 't-story', name: 'User Story', color: '#0ea5e9' },
  { id: 't-subtask', name: 'Sub-task', color: '#94a3b8' },
]

const flow: BoardFlow = { id: 'f-disc', boardId: 'b', kind: 'discovery', name: 'Discovery', order: -1 }
const other: BoardFlow = { id: 'f-disc-other', boardId: 'b-other', kind: 'discovery', name: 'Discovery', order: -1 }
const lanes: Lane[] = [
  { id: 'd-root', boardId: 'b', parentId: null, order: 0, name: '', flowId: 'f-disc' },
  { id: 'ideas', boardId: 'b', parentId: 'd-root', order: 0, name: 'Ideas', stage: 'ideas', flowId: 'f-disc' },
  { id: 'explore', boardId: 'b', parentId: 'd-root', order: 1, name: 'Explore', stage: 'explore', flowId: 'f-disc' },
  { id: 'ready', boardId: 'b', parentId: 'd-root', order: 2, name: 'Ready to commit', stage: 'readyToCommit', flowId: 'f-disc' },
  { id: 'c-root', boardId: 'b', parentId: null, order: 0, name: '', flowId: 'f-cards' },
  { id: 'committed', boardId: 'b', parentId: 'c-root', order: 0, name: 'Committed', stage: 'committed', flowId: 'f-cards' },
]
const item = (id: string, over: Partial<Item> = {}): Item => ({ id, title: id, typeId: 't-story', createdAt: 1, ...over })
const place = (itemId: string, laneId: string, boardId = 'b', id = `p-${boardId}-${itemId}`): Placement => ({
  id,
  boardId,
  itemId,
  laneId,
})

describe('boardDiscoverySummary', () => {
  it('counts live non-archived non-subtask options in the board’s discovery flow by stage', () => {
    const items = [
      item('idea'),
      item('explore'),
      item('ready'),
      item('archived', { archived: true }),
      item('subtask', { typeId: 't-subtask' }),
      item('card'),
      item('other-board'),
    ]
    const placements = [
      place('idea', 'ideas'),
      place('explore', 'explore'),
      place('ready', 'ready'),
      place('archived', 'ideas'),
      place('subtask', 'explore'),
      place('card', 'committed'),
      place('other-board', 'ideas', 'b-other'),
    ]
    const graph = { items, edges: [], links: [], placements, lanes }
    expect(boardDiscoverySummary(graph, 'b', issueTypes, [flow, other])).toEqual({
      total: 3,
      stages: { ideas: 1, explore: 1, readyToCommit: 1 },
    })
  })

  it('returns zero for a board with no discovery flow and for the seeded boards', () => {
    const empty = { items: [item('idea')], edges: [], links: [], placements: [place('idea', 'ideas')], lanes }
    expect(boardDiscoverySummary(empty, 'b', issueTypes, [])).toEqual({
      total: 0,
      stages: { ideas: 0, explore: 0, readyToCommit: 0 },
    })

    const s = createSeed()
    const graph = { items: s.items, edges: s.edges, links: s.links, placements: s.placements, lanes: s.lanes }
    expect(boardDiscoverySummary(graph, 'b-atlas', s.issueTypes, s.flows)).toEqual({
      total: 3,
      stages: { ideas: 3, explore: 0, readyToCommit: 0 },
    })
    expect(boardDiscoverySummary(graph, 'b-nova', s.issueTypes, s.flows)).toEqual({
      total: 5,
      stages: { ideas: 3, explore: 1, readyToCommit: 1 },
    })
    expect(boardDiscoverySummary(graph, 'b-delivery', s.issueTypes, s.flows).total).toBe(0)
    expect(boardDiscoverySummary(graph, 'b-strategy', s.issueTypes, s.flows).total).toBe(0)
  })
})
