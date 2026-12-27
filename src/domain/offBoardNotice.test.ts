import { describe, expect, it } from 'vitest'
import { offBoardContext } from './offBoardNotice'
import type { Graph } from './derive'
import type { Board, BoardFlow, IssueType, Item, ItemLink, Lane, Placement } from './types'

const issueTypes: IssueType[] = [
  { id: 't-card', name: 'Card', color: '#64748b' },
  { id: 't-init', name: 'Initiative', color: '#4f46e5' },
]

const boards: Board[] = [
  { id: 'a', name: 'Team A', band: 'team', description: '' },
  {
    id: 'p',
    name: 'Program',
    band: 'program',
    description: '',
    linkedWorkflows: [
      { boardId: 'a', flowId: 'f-a-cards' },
      { boardId: 'b', flowId: 'f-b-init' },
    ],
  },
  { id: 'b', name: 'Team B', band: 'team', description: '' },
  { id: 'c', name: 'Team C', band: 'team', description: '' },
]

const flows: BoardFlow[] = [
  { id: 'f-a-cards', boardId: 'a', kind: 'cards', name: 'Cards', order: 0 },
  { id: 'f-a-init', boardId: 'a', kind: 'initiatives', name: 'Initiatives', order: 1 },
  { id: 'f-b-init', boardId: 'b', kind: 'initiatives', name: 'Initiatives', order: 0 },
  { id: 'f-b-cards', boardId: 'b', kind: 'cards', name: 'Cards', order: 1 },
  { id: 'f-c-init', boardId: 'c', kind: 'initiatives', name: 'Initiatives', order: 0 },
]

const lane = (id: string, boardId: string, flowId: string, stage: Lane['stage'] = 'backlog'): Lane => ({
  id,
  boardId,
  parentId: null,
  order: 0,
  name: id,
  flowId,
  stage,
})

const lanes: Lane[] = [
  lane('la-cards', 'a', 'f-a-cards'),
  lane('la-init', 'a', 'f-a-init'),
  lane('lb-init', 'b', 'f-b-init'),
  lane('lb-cards', 'b', 'f-b-cards'),
  lane('lc-init', 'c', 'f-c-init'),
]

const item = (id: string, typeId = 't-card', extra: Partial<Item> = {}): Item => ({
  id,
  title: id,
  typeId,
  createdAt: 0,
  ...extra,
})

const place = (itemId: string, laneId: string, boardId: string): Placement => ({
  id: `p-${itemId}`,
  boardId,
  itemId,
  laneId,
  rank: 0,
})

const link = (from: string, to: string): ItemLink => ({ id: `l-${from}-${to}`, from, to })

function graph(over: Partial<Graph> = {}): Graph {
  return {
    items: [
      item('a-card'),
      item('a-init', 't-init'),
      item('b-init', 't-init'),
      item('b-card'),
      item('c-init', 't-init'),
    ],
    edges: [],
    links: [],
    placements: [
      place('a-card', 'la-cards', 'a'),
      place('a-init', 'la-init', 'a'),
      place('b-init', 'lb-init', 'b'),
      place('b-card', 'lb-cards', 'b'),
      place('c-init', 'lc-init', 'c'),
    ],
    lanes,
    ...over,
  }
}

describe('off-board notice context', () => {
  it('is away when the drawer is opened from a non-board view', () => {
    expect(offBoardContext(graph(), boards, flows, issueTypes, 'a', 'b-init', false)).toBe('away')
  })

  it('reads a card shown in a program linked workflow as linked', () => {
    expect(offBoardContext(graph(), boards, flows, issueTypes, 'p', 'a-card', true)).toBe('linked')
    expect(offBoardContext(graph(), boards, flows, issueTypes, 'p', 'b-init', true)).toBe('linked')
  })

  it('does not call a card linked when its flow is not rendered by the current program', () => {
    expect(offBoardContext(graph(), boards, flows, issueTypes, 'p', 'b-card', true)).toBe('not-shown')
    expect(offBoardContext(graph(), boards, flows, issueTypes, 'p', 'c-init', true)).toBe('not-shown')
    expect(offBoardContext(graph(), boards, flows, issueTypes, 'p', 'a-init', true)).toBe('not-shown')
  })

  it('reads a cross-board dependency in the boundary band as boundary', () => {
    const g = graph({ links: [link('c-init', 'a-card')] })
    expect(offBoardContext(g, boards, flows, issueTypes, 'a', 'c-init', true)).toBe('boundary')
    expect(offBoardContext(g, boards, flows, issueTypes, 'a', 'b-init', true)).toBe('not-shown')
  })
})
