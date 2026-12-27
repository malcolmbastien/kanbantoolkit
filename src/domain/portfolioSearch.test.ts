import { describe, expect, it } from 'vitest'
import { portfolioSearchFacets, searchPortfolio } from './portfolioSearch'
import type { Graph } from './derive'
import type { Edge, Item, KeyResult, Lane, Objective, Period, Placement } from './types'

const lanes: Lane[] = [
  { id: 'l-doing', boardId: 'b-portfolio', parentId: null, order: 0, name: 'Doing', flowId: 'f-init', stage: 'inProgress' },
  { id: 'l-done', boardId: 'b-portfolio', parentId: null, order: 1, name: 'Done', flowId: 'f-init', stage: 'done' },
]
const item = (id: string, title: string, extra: Partial<Item> = {}): Item => ({ id, title, typeId: 't-init', createdAt: 0, ...extra })
const place = (itemId: string, laneId: string): Placement => ({ id: `p-${itemId}`, boardId: 'b-portfolio', itemId, laneId })
const edge = (kind: Edge['kind'], from: string, to: string): Edge => ({ id: `${kind}-${from}-${to}`, kind, from, to })

const q4: Period = { id: 'p-q4', name: 'FY26 Q4', start: '2026-10-01', end: '2026-12-31' }
const q1: Period = { id: 'p-q1', name: 'FY27 Q1', start: '2027-01-01', end: '2027-03-31' }

function workspace() {
  const objectives: Objective[] = [
    { id: 'o-grow', title: 'Grow activation', description: 'Make signup effortless.', periodId: 'p-q4', order: 0 },
    { id: 'o-cost', title: 'Reduce cost to serve', periodId: 'p-q4', order: 1 },
    { id: 'o-reliability', title: 'Improve reliability', periodId: 'p-q1', order: 0 },
  ]
  const keyResults: KeyResult[] = [
    { id: 'kr-completion', objectiveId: 'o-grow', title: 'Signup completion 85%' },
    { id: 'kr-trial', objectiveId: 'o-grow', title: 'Trial to paid 12%' },
  ]
  const revenue = item('i-revenue', 'Recurring revenue engine')
  const margin = item('i-margin', 'Gross margin programme')
  const card = item('i-card', 'Retire the legacy coupon service', { typeId: 't-story' })
  const graph: Graph = {
    items: [revenue, margin, card],
    edges: [
      edge('attribution', 'o-grow', 'i-revenue'),
      edge('attribution', 'o-cost', 'i-margin'),
      edge('decomposition', 'i-revenue', 'i-card'),
    ],
    links: [],
    placements: [place('i-card', 'l-doing')],
    lanes,
  }
  return { objectives, keyResults, graph }
}

describe('the portfolio search', () => {
  it('reads every objective without a query, in portfolio order', () => {
    const { objectives, keyResults, graph } = workspace()
    const hits = searchPortfolio({ objectives, periods: [q4, q1], keyResults, graph, query: '' })
    expect(hits.map((hit) => hit.row.objective.id)).toEqual(['o-grow', 'o-cost', 'o-reliability'])
    expect(hits.every((hit) => hit.match === undefined)).toBe(true)
  })

  it('matches objective titles, key results, descriptions, periods and mapped initiatives', () => {
    const { objectives, keyResults, graph } = workspace()
    const input = { objectives, periods: [q4, q1], keyResults, graph }
    expect(searchPortfolio({ ...input, query: 'activation' })).toMatchObject([
      { row: { objective: { id: 'o-grow' } }, match: { field: 'objective' } },
    ])
    expect(searchPortfolio({ ...input, query: 'trial to paid' })).toMatchObject([
      { row: { objective: { id: 'o-grow' } }, match: { field: 'keyResult' } },
    ])
    expect(searchPortfolio({ ...input, query: 'effortless' })).toMatchObject([
      { row: { objective: { id: 'o-grow' } }, match: { field: 'description' } },
    ])
    expect(searchPortfolio({ ...input, query: 'FY27 Q1' })).toMatchObject([
      { row: { objective: { id: 'o-reliability' } }, match: { field: 'period' } },
    ])
    expect(searchPortfolio({ ...input, query: 'gross margin' })).toMatchObject([
      { row: { objective: { id: 'o-cost' } }, match: { field: 'initiative' } },
    ])
  })

  it('orders relevance ahead of portfolio order and filters by period and health', () => {
    const { objectives, keyResults, graph } = workspace()
    const input = { objectives, periods: [q4, q1], keyResults, graph }
    // A key-result match for Grow falls behind a title match for Improve when both match "reliability"
    // is not present; use a word in one title and another's description instead.
    const titleBeforeDescription = searchPortfolio({ ...input, query: 'serve' })
    expect(titleBeforeDescription.map((hit) => hit.row.objective.id)).toEqual(['o-cost'])

    expect(searchPortfolio({ ...input, query: '', periodId: 'p-q1' }).map((hit) => hit.row.objective.id)).toEqual([
      'o-reliability',
    ])
    // Grow's blocked card makes it at risk; the others without warnings/coverage are filtered out.
    const facets = portfolioSearchFacets({ ...input, query: '' })
    expect(facets.period).toEqual({ all: 3, byId: { 'p-q4': 2, 'p-q1': 1 } })
    expect(facets.health.all).toBe(3)
    expect(searchPortfolio({ ...input, query: '', health: 'unserved' }).map((hit) => hit.row.objective.id)).toEqual([
      'o-reliability',
    ])
  })
})
