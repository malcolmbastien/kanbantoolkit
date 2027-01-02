import { describe, expect, it } from 'vitest'
import { createFixture } from './fixture'
import { createSeed } from './seed'
import { stressBoard } from './stressBoard'
import { buildBoardModel } from './boardModel'
import {
  blockedBelow,
  discardedBelowItems,
  openDependenciesOf,
  openDescendants,
  rollupOf,
  stageOf,
  statusOf,
  type Graph,
} from './derive'

const graphOf = (state: { items: Graph['items']; edges: Graph['edges']; links: Graph['links']; placements: Graph['placements']; lanes: Graph['lanes'] }): Graph => ({
  items: state.items,
  edges: state.edges,
  links: state.links,
  placements: state.placements,
  lanes: state.lanes,
})

describe('the board model', () => {
  it('answers exactly as the per-card functions do on the fixture', () => {
    const graph = graphOf(createFixture())
    const model = buildBoardModel(graph)
    for (const item of graph.items) {
      expect(model.rollup.get(item.id), `${item.id} rollup`).toEqual(rollupOf(item.id, graph))
      expect(model.status.get(item.id), `${item.id} status`).toEqual(statusOf(item.id, graph))
      expect(model.stage.get(item.id), `${item.id} stage`).toBe(stageOf(item.id, graph))
      expect(model.openDescendants.get(item.id), `${item.id} open below`).toBe(openDescendants(item.id, graph).length)
      expect(model.blockedBelow.get(item.id), `${item.id} blocked below`).toBe(blockedBelow(item.id, graph))
      expect(
        [...(model.openDependencies.get(item.id) ?? [])].sort(),
        `${item.id} open dependencies`,
      ).toEqual(openDependenciesOf(item.id, graph).map((dependency) => dependency.dependency.id).sort())
      expect([...(model.openDescendantIds.get(item.id) ?? [])].sort(), `${item.id} open descendants`).toEqual(
        openDescendants(item.id, graph).map((child) => child.id).sort(),
      )
      expect([...(model.discardedDescendantIds.get(item.id) ?? [])].sort(), `${item.id} discarded`).toEqual(
        discardedBelowItems(item.id, graph).map((child) => child.id).sort(),
      )
      const stamps = openDescendants(item.id, graph)
        .map((child) => graph.placements.find((placement) => placement.itemId === child.id)?.laneEnteredAt)
        .filter((stamp): stamp is number => typeof stamp === 'number')
      expect(model.newestArrival.get(item.id), `${item.id} newest arrival`).toBe(
        stamps.length ? Math.max(...stamps) : undefined,
      )
    }
  })

  it('leaves discarded work out of a live rollup, and matches history for an archived one', () => {
    const item = (id: string, over: Partial<Graph['items'][number]> = {}): Graph['items'][number] => ({
      id,
      title: id,
      typeId: 't-story',
      createdAt: 0,
      ...over,
    })
    const edge = (from: string, to: string): Graph['edges'][number] => ({
      id: `${from}-${to}`,
      kind: 'decomposition',
      from,
      to,
    })
    const lane = (id: string, stage: 'done' | 'inProgress' | 'backlog'): Graph['lanes'][number] => ({
      id,
      boardId: 'b',
      parentId: null,
      order: 0,
      name: id,
      stage,
      flowId: 'f-cards',
    })
    const place = (itemId: string, laneId: string): Graph['placements'][number] => ({
      id: `p-${itemId}`,
      boardId: 'b',
      itemId,
      laneId,
    })
    const graph: Graph = {
      items: [
        item('live', { typeId: 't-initiative' }),
        item('archived', { typeId: 't-initiative', archived: true }),
        item('done', { resolvedAt: 1 }),
        item('done-2', { resolvedAt: 1 }),
        item('thrown', { archived: true, discarded: true }),
      ],
      edges: [edge('live', 'done'), edge('live', 'done-2'), edge('live', 'thrown'), edge('archived', 'done'), edge('archived', 'thrown')],
      links: [],
      placements: [place('done', 'done'), place('done-2', 'done'), place('thrown', 'ip')],
      lanes: [lane('done', 'done'), lane('ip', 'inProgress'), lane('backlog', 'backlog')],
    }
    const model = buildBoardModel(graph)
    // Live work: the discarded branch is not a plan that remains unfinished.
    expect(model.rollup.get('live')).toEqual(rollupOf('live', graph))
    // Two done leaves and one thrown away: 100%, not the 67% a discarded leaf would make it.
    expect(model.rollup.get('live')?.total).toBe(2)
    expect(model.rollup.get('live')?.percent).toBe(100)
    // An archived parent's own reading is historical, and keeps every leaf it had.
    expect(model.rollup.get('archived')).toEqual(rollupOf('archived', graph))
    expect(model.rollup.get('archived')?.total).toBe(2)
    expect(model.rollup.get('archived')?.percent).toBe(50)
  })

  it('resolves each item’s non-archived dependency links for the Full card face', () => {
    const item = (id: string, title: string, extra: Partial<Graph['items'][number]> = {}): Graph['items'][number] => ({
      id,
      title,
      typeId: 't-story',
      createdAt: 0,
      ...extra,
    })
    const lane = (id: string, boardId: string, stage: Graph['lanes'][number]['stage']): Graph['lanes'][number] => ({
      id,
      boardId,
      parentId: null,
      order: 0,
      name: id,
      stage,
      flowId: 'f-cards',
    })
    const place = (itemId: string, boardId: string, laneId: string): Graph['placements'][number] => ({
      id: `p-${itemId}-${boardId}`,
      boardId,
      itemId,
      laneId,
    })
    const graph: Graph = {
      items: [
        item('a', 'A'),
        item('b', 'B'),
        item('c', 'C', {
          blocked: true,
          blockedReason: 'Waiting on vendor',
          priority: 'high',
          dueDate: '2031-01-01',
          assignees: ['u-ada'],
          tagIds: ['tag-a'],
          initiativeCategoryId: 'cat-a',
        }),
        item('d', 'D'),
        item('e', 'E', { archived: true }),
        item('f', 'F'),
      ],
      edges: [{ id: 'e-c-d', kind: 'decomposition', from: 'c', to: 'd' }],
      links: [
        { id: 'l-b-a', from: 'b', to: 'a' },
        { id: 'l-c-a', from: 'c', to: 'a' },
        { id: 'l-e-a', from: 'e', to: 'a' },
        { id: 'l-a-f', from: 'a', to: 'f' },
      ],
      placements: [
        place('a', 'b1', 'l1i'),
        place('b', 'b2', 'l2d'),
        place('c', 'b2', 'l2c'),
        place('d', 'b2', 'l2i'),
        place('e', 'b2', 'l2c'),
        place('f', 'b1', 'l1c'),
      ],
      lanes: [
        lane('l1c', 'b1', 'committed'),
        lane('l1i', 'b1', 'inProgress'),
        lane('l2c', 'b2', 'committed'),
        lane('l2d', 'b2', 'done'),
        lane('l2i', 'b2', 'inProgress'),
      ],
    }
    const model = buildBoardModel(graph)

    expect(model.cardLinks.get('a')).toEqual({
      dependencies: [
        {
          id: 'c',
          title: 'C',
          stage: 'inProgress',
          away: true,
          blocked: true,
          blockedReason: 'Waiting on vendor',
          typeId: 't-story',
          priority: 'high',
          dueDate: '2031-01-01',
          assigneeIds: ['u-ada'],
          tagIds: ['tag-a'],
          initiativeCategoryId: 'cat-a',
          boardId: 'b2',
          laneName: 'l2c',
        },
      ],
      dependents: [
        { id: 'f', title: 'F', stage: 'committed', away: false, blocked: false, typeId: 't-story', boardId: 'b1', laneName: 'l1c' },
      ],
    })
    // The same link read from the other endpoint: archived targets are left to the drawer.
    expect(model.cardLinks.get('f')?.dependencies).toEqual([
      { id: 'a', title: 'A', stage: 'inProgress', away: false, blocked: false, typeId: 't-story', boardId: 'b1', laneName: 'l1i' },
    ])
    // A Done blocker resolves its link; the drawer keeps it, the card face does not.
    expect(model.cardLinks.get('b')).toBeUndefined()
    expect(model.cardLinks.get('e')).toBeUndefined()
    expect(model.cardLinks.get('d')).toBeUndefined()
  })

  it('answers exactly as the per-card functions do on a stress board', () => {
    const seed = createSeed()
    const stress = stressBoard(300, seed.issueTypes)
    const graph = graphOf({
      items: [...seed.items, ...stress.items],
      edges: [...seed.edges, ...stress.edges],
      links: [...seed.links, ...stress.links],
      placements: [...seed.placements, ...stress.placements],
      lanes: [...seed.lanes, ...stress.lanes],
    })
    const model = buildBoardModel(graph)
    for (const item of stress.items) {
      expect(model.rollup.get(item.id), `${item.id} rollup`).toEqual(rollupOf(item.id, graph))
      expect(model.openDescendants.get(item.id), `${item.id} open below`).toBe(openDescendants(item.id, graph).length)
      expect(model.blockedBelow.get(item.id), `${item.id} blocked below`).toBe(blockedBelow(item.id, graph))
      expect([...(model.openDescendantIds.get(item.id) ?? [])].sort()).toEqual(
        openDescendants(item.id, graph).map((child) => child.id).sort(),
      )
      expect([...(model.discardedDescendantIds.get(item.id) ?? [])].sort()).toEqual(
        discardedBelowItems(item.id, graph).map((child) => child.id).sort(),
      )
    }
  })
})
