import { describe, expect, it } from 'vitest'
import { initiativeInvolvement } from './initiativeInvolvement'
import type { Edge, Item } from './types'
import type { Graph } from './derive'

const item = (id: string, title: string, over: Partial<Item> = {}): Item => ({
  id,
  title,
  typeId: 't-card',
  createdAt: 1,
  ...over,
})

const edge = (from: string, to: string): Edge => ({
  id: `e-${from}-${to}`,
  kind: 'decomposition',
  from,
  to,
})

function graphOf(items: Item[], edges: Edge[]): Graph {
  return { items, edges, links: [], placements: [], lanes: [] }
}

describe('initiativeInvolvement', () => {
  const directCard = item('card-direct', 'Direct card', { assignees: ['u-direct'] })
  const sharedCard = item('card-shared', 'Shared card', { assignees: ['u-shared', 'u-extra'] })
  const nestedInitiative = item('nested', 'Nested initiative', {
    typeId: 't-initiative',
    assignees: ['u-nested'],
  })
  const nestedCard = item('card-nested', 'Nested card', { assignees: ['u-extra', 'u-shared'] })
  const unassignedCard = item('card-unassigned', 'Unassigned card')
  const root = item('root', 'Root initiative', {
    typeId: 't-initiative',
    assignees: ['u-direct', 'u-shared'],
  })
  const graph = graphOf(
    [root, directCard, sharedCard, nestedInitiative, nestedCard, unassignedCard],
    [
      edge('root', 'card-direct'),
      edge('root', 'card-shared'),
      edge('root', 'nested'),
      edge('root', 'card-unassigned'),
      edge('nested', 'card-nested'),
    ],
  )

  it('lists direct people first and everyone else once, with their work below', () => {
    const reading = initiativeInvolvement('root', graph)

    // Direct order is the initiative's own assignee order. Indirect people follow in the order the
    // decomposition walk meets their work. A person who is both direct and on cards stays one row.
    expect(reading.people.map((person) => [person.personId, person.direct])).toEqual([
      ['u-direct', true],
      ['u-shared', true],
      ['u-extra', false],
      ['u-nested', false],
    ])
    expect(reading.people[0].items.map((work) => work.id)).toEqual(['card-direct'])
    expect(reading.people[1].items.map((work) => work.id)).toEqual(['card-shared', 'card-nested'])
    expect(reading.people[2].items.map((work) => work.id)).toEqual(['card-shared', 'card-nested'])
    expect(reading.people[3].items.map((work) => work.id)).toEqual(['nested'])
    expect(reading.unassigned.map((work) => work.id)).toEqual(['card-unassigned'])
  })

  it('does not call an unassigned nested initiative unassigned when its work has owners', () => {
    const bare = item('bare-nested', 'Bare nested initiative', { typeId: 't-initiative' })
    const leaf = item('owned-leaf', 'Owned leaf', { assignees: ['u-1'] })
    const emptyLeaf = item('empty-leaf', 'Empty leaf')
    const root = item('root', 'Root', { typeId: 't-initiative' })
    const reading = initiativeInvolvement(
      'root',
      graphOf([root, bare, leaf, emptyLeaf], [
        edge('root', 'bare-nested'),
        edge('bare-nested', 'owned-leaf'),
        edge('root', 'empty-leaf'),
      ]),
    )

    expect(reading.people.map((person) => [person.personId, person.items.map((work) => work.id)])).toEqual([
      ['u-1', ['owned-leaf']],
    ])
    expect(reading.unassigned.map((work) => work.id)).toEqual(['empty-leaf'])
  })

  it('keeps a direct person with no cards, and reports empty work honestly', () => {
    const directOnly = item('root', 'Root', { typeId: 't-initiative', assignees: ['u-direct'] })
    expect(initiativeInvolvement('root', graphOf([directOnly], []))).toEqual({
      people: [{ personId: 'u-direct', direct: true, items: [] }],
      unassigned: [],
    })
    expect(initiativeInvolvement('missing', graphOf([directOnly], []))).toEqual({
      people: [],
      unassigned: [],
    })
  })
})
