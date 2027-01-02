import { describe, expect, it } from 'vitest'
import type { WorkMap } from './workMap'
import {
  layoutProgramWorkMap,
  layoutWorkMap,
  WORKMAP_DEPENDENCY_MARKER_HEIGHT,
  WORKMAP_DEPENDENCY_MARKER_WIDTH,
  workMapEdgeMarkerPoint,
  workMapEdgePath,
  workMapEdgeShape,
  workMapLayoutMetrics,
} from './workMapLayout'

const map = (initiativeIds: string[], people: Array<[string, string[]]>): WorkMap => {
  const edges = people.flatMap(([personId, workIds]) =>
    workIds.map((workId) => ({
      id: `${personId}|${workId}`,
      workNodeId: `work:${workId}`,
      personNodeId: `person:${personId}`,
    })),
  )
  return {
    boardId: 'b-atlas',
    initiatives: initiativeIds.map((id) => ({
      id: `work:${id}`,
      kind: 'initiative' as const,
      itemId: id,
      title: id,
      stage: 'inProgress' as const,
      personNodeIds: people.filter(([, workIds]) => workIds.includes(id)).map(([personId]) => `person:${personId}`),
    })),
    people: people.map(([id, workIds]) => ({
      id: `person:${id}`,
      personId: id,
      name: id,
      initials: id.slice(0, 2).toUpperCase(),
      gone: false,
      workNodeIds: workIds.map((workId) => `work:${workId}`),
    })),
    edges,
    dependencies: [],
    dependencyEdges: [],
  }
}

function overlaps(a: { x: number; y: number; width: number; height: number }, b: typeof a) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

describe('layoutWorkMap', () => {
  it('places every node deterministically inside bounded coordinates without overlaps', () => {
    const graph = map(['one', 'two', 'three'], [
      ['maya', ['one', 'two']],
      ['riley', ['two', 'three']],
      ['diego', ['three']],
    ])
    const first = layoutWorkMap(graph)
    expect(layoutWorkMap(graph)).toEqual(first)
    expect(Object.keys(first.nodes).sort()).toEqual([
      'person:diego',
      'person:maya',
      'person:riley',
      'work:one',
      'work:three',
      'work:two',
    ])
    const nodes = Object.values(first.nodes)
    for (const node of nodes) {
      expect(Number.isFinite(node.x) && Number.isFinite(node.y)).toBe(true)
      expect(node.x).toBeGreaterThanOrEqual(0)
      expect(node.y).toBeGreaterThanOrEqual(0)
      expect(node.x + node.width).toBeLessThanOrEqual(first.width)
      expect(node.y + node.height).toBeLessThanOrEqual(first.height)
    }
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) expect(overlaps(nodes[i], nodes[j])).toBe(false)
    }
    expect(workMapLayoutMetrics(first, graph.edges)).toEqual({
      nodeOverlaps: 0,
      edgeCrossings: 0,
      blockedEdges: 0,
    })
  })

  it('lays out the Discovery group as a larger group node without overlaps', () => {
    const base = map(['one'], [['maya', ['one']]])
    const discoveryId = 'discovery:b-atlas'
    const graph: WorkMap = {
      ...base,
      initiatives: [
        ...base.initiatives,
        {
          id: discoveryId,
          kind: 'discovery',
          title: 'Discovery',
          options: [
            { itemId: 'opt-a', title: 'Option A', stage: 'ideas', personNodeIds: ['person:maya'] },
          ],
          personNodeIds: ['person:maya'],
        },
      ],
      people: base.people.map((person) => ({
        ...person,
        workNodeIds: [...person.workNodeIds, discoveryId],
      })),
      edges: [
        ...base.edges,
        { id: `${discoveryId}|person:maya`, workNodeId: discoveryId, personNodeId: 'person:maya' },
      ],
    }
    const laid = layoutWorkMap(graph)
    expect(laid.nodes[discoveryId].kind).toBe('discovery')
    expect(workMapLayoutMetrics(laid, graph.edges)).toEqual({
      nodeOverlaps: 0,
      edgeCrossings: 0,
      blockedEdges: 0,
    })
    expect(layoutWorkMap(graph)).toEqual(laid)
  })

  it('stays bounded for an empty graph and still lays out initiatives with no people', () => {
    const empty = layoutWorkMap(map([], []))
    expect(Object.keys(empty.nodes)).toEqual([])
    expect(empty.width).toBeGreaterThan(0)
    expect(empty.height).toBeGreaterThan(0)
    const unassigned = layoutWorkMap(map(['one', 'two'], []))
    expect(Object.keys(unassigned.nodes)).toHaveLength(2)
    expect([unassigned.nodes['work:one'].x, unassigned.nodes['work:one'].y]).not.toEqual([
      unassigned.nodes['work:two'].x,
      unassigned.nodes['work:two'].y,
    ])
  })

  it('lays out disconnected components deterministically, bounded and without overlaps', () => {
    const graph = map(['alpha', 'beta'], [['one', ['alpha']], ['two', ['beta']]])
    const first = layoutWorkMap(graph)
    expect(layoutWorkMap(graph)).toEqual(first)
    const nodes = Object.values(first.nodes)
    for (const node of nodes) {
      expect(node.x).toBeGreaterThanOrEqual(0)
      expect(node.y).toBeGreaterThanOrEqual(0)
      expect(node.x + node.width).toBeLessThanOrEqual(first.width)
      expect(node.y + node.height).toBeLessThanOrEqual(first.height)
    }
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) expect(overlaps(nodes[i], nodes[j])).toBe(false)
    }
  })

  it('keeps a chain of shared work clear of unrelated cards', () => {
    const graph = map(
      ['identity', 'audit', 'lakehouse', 'observability', 'data-quality'],
      [
        ['jt', ['identity', 'audit']],
        ['ds', ['identity', 'lakehouse']],
        ['lm', ['audit', 'data-quality']],
        ['rk', ['observability']],
      ],
    )
    const laid = layoutWorkMap(graph)
    expect(workMapLayoutMetrics(laid, graph.edges)).toEqual({
      nodeOverlaps: 0,
      edgeCrossings: 0,
      blockedEdges: 0,
    })
    const path = workMapEdgePath(laid, {
      id: 'ds|identity',
      workNodeId: 'work:identity',
      personNodeId: 'person:ds',
    })
    expect(path).not.toBe('')
  })

  it('keeps disconnected clusters compact instead of stretching the canvas', () => {
    // Team Nova after discovery options are excluded: three disconnected clusters (one pair, one
    // four-node component, one three-node component). Clearing a crossing must not push them far
    // apart into a tall empty canvas.
    const graph = map(
      ['identity', 'audit', 'lakehouse', 'observability', 'data-quality'],
      [
        ['jt', ['identity']],
        ['ds', ['identity', 'lakehouse']],
        ['lm', ['audit', 'data-quality']],
        ['rk', ['observability']],
      ],
    )
    const laid = layoutWorkMap(graph)
    expect(workMapLayoutMetrics(laid, graph.edges)).toEqual({
      nodeOverlaps: 0,
      edgeCrossings: 0,
      blockedEdges: 0,
    })
    expect(laid.width).toBeLessThan(1000)
    expect(laid.height).toBeLessThan(1000)
  })

  it('clears the crossing when an unassigned initiative joins Team Nova’s clusters', () => {
    // Team Nova with an empty "New initiative" is four disconnected components. The crossing
    // between Lena–Audit and Diego–Identity cannot be cleared by moving one card: the whole
    // Audit/Lena/Data-quality cluster has to move clear of the Identity cluster.
    const graph = map(
      ['identity', 'audit', 'lakehouse', 'observability', 'data-quality', 'new'],
      [
        ['jt', ['identity']],
        ['ds', ['identity', 'lakehouse']],
        ['lm', ['audit', 'data-quality']],
        ['rk', ['observability']],
      ],
    )
    const laid = layoutWorkMap(graph)
    expect(workMapLayoutMetrics(laid, graph.edges)).toEqual({
      nodeOverlaps: 0,
      edgeCrossings: 0,
      blockedEdges: 0,
    })
    expect(laid.width).toBeLessThan(1000)
    expect(laid.height).toBeLessThan(1000)
    expect(layoutWorkMap(graph)).toEqual(laid)
  })

  it('escapes a local trap to move a lightly connected card clear of another edge', () => {
    // Identity platform is connected only to Jonah and Diego, while Jonah also sits on Audit &
    // compliance. The first local optimum leaves Identity over the Jonah–Audit edge; the ring
    // relocation pass slides Identity down-right into the open pocket instead.
    const graph = map(
      ['identity', 'audit', 'lakehouse', 'observability', 'data-quality'],
      [
        ['jt', ['identity', 'audit', 'data-quality', 'observability']],
        ['ds', ['identity', 'lakehouse']],
        ['lm', ['audit', 'data-quality']],
        ['rk', ['data-quality', 'observability', 'lakehouse']],
      ],
    )
    const laid = layoutWorkMap(graph)
    expect(workMapLayoutMetrics(laid, graph.edges)).toEqual({
      nodeOverlaps: 0,
      edgeCrossings: 0,
      blockedEdges: 0,
    })
    expect(layoutWorkMap(graph)).toEqual(laid)
  })

  it('routes an edge around a card that sits between its two nodes', () => {
    const layout = {
      width: 600,
      height: 500,
      nodes: {
        'work:w': { id: 'work:w', x: 200, y: 0, width: 248, height: 78, kind: 'work' as const },
        'person:p': { id: 'person:p', x: 250, y: 300, width: 124, height: 78, kind: 'person' as const },
        'work:blocker': { id: 'work:blocker', x: 196, y: 130, width: 248, height: 78, kind: 'work' as const },
      },
    }
    const edge = { id: 'blocked', workNodeId: 'work:w', personNodeId: 'person:p' }
    expect(workMapLayoutMetrics(layout, [edge])).toEqual({
      nodeOverlaps: 0,
      edgeCrossings: 0,
      blockedEdges: 0,
    })
    expect(workMapEdgePath(layout, edge)).toMatch(/^M -?[\d.]+ -?[\d.]+ /)
  })

  it('draws a curve between the two nodes', () => {
    const graph = map(['one'], [['maya', ['one']]])
    const laid = layoutWorkMap(graph)
    const path = workMapEdgePath(laid, {
      id: 'edge',
      workNodeId: 'work:one',
      personNodeId: 'person:maya',
    })
    expect(path).toMatch(/^M -?[\d.]+ -?[\d.]+ Q /)
    expect(workMapEdgePath(laid, { id: 'missing', workNodeId: 'work:nope', personNodeId: 'person:maya' })).toBe('')
  })

  it('derives deterministic chevron arrowheads at both route ends', () => {
    const layout = {
      width: 600,
      height: 200,
      nodes: {
        a: { id: 'a', x: 0, y: 50, width: 100, height: 60, kind: 'work' as const },
        b: { id: 'b', x: 300, y: 50, width: 100, height: 60, kind: 'work' as const },
      },
    }
    const edge = { id: 'e', from: 'a', to: 'b' }
    const shape = workMapEdgeShape(layout, edge)
    expect(workMapEdgeShape(layout, edge)).toEqual(shape)
    expect(shape.d).toBe('M 100.00 80.00 Q 200.00 80.00 300.00 80.00')
    const numbers = (d: string) => (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)
    const end = numbers(shape.endArrow!)
    expect(end).toHaveLength(6)
    // The end chevron points right into node b, with its tip just outside b's edge.
    expect(end[2]).toBeCloseTo(298.5, 1)
    expect(end[3]).toBeCloseTo(80, 1)
    expect(end[0]).toBeLessThan(end[2])
    expect(end[4]).toBeLessThan(end[2])
    expect(Math.abs(end[1] - end[5])).toBeGreaterThan(5)
    const start = numbers(shape.startArrow!)
    // The source arrow points left out toward node a for a reverse-direction cue.
    expect(start[2]).toBeCloseTo(101.5, 1)
    expect(start[0]).toBeGreaterThan(start[2])
    expect(start[4]).toBeGreaterThan(start[2])
    expect(workMapEdgeShape(layout, { id: 'missing', from: 'nope', to: 'b' })).toEqual({ d: '' })
  })
})

describe('dependency and Program Work map layout', () => {
  it('lays out external blocker nodes and routes their dashed edges deterministically', () => {
    const base = map(['one'], [['maya', ['one']]])
    const graph: WorkMap = {
      ...base,
      dependencies: [
        {
          id: 'dependency:ext',
          kind: 'dependency',
          itemId: 'ext',
          title: 'External contract',
          stage: 'inProgress',
          teamId: 'b-nova',
          teamName: 'Team Nova',
          teamBand: 'team',
          assignees: [],
          unassigned: true,
        },
      ],
      dependencyEdges: [
        {
          id: 'depends:work:one->dependency:ext',
          kind: 'dependency',
          from: 'work:one',
          to: 'dependency:ext',
          dependentItemIds: ['card'],
        },
      ],
    }
    const first = layoutWorkMap(graph)
    expect(layoutWorkMap(graph)).toEqual(first)
    expect(Object.keys(first.nodes)).toContain('dependency:ext')
    expect(first.nodes['dependency:ext'].kind).toBe('dependency')
    const nodes = Object.values(first.nodes)
    for (const node of nodes) {
      expect(node.x).toBeGreaterThanOrEqual(0)
      expect(node.y).toBeGreaterThanOrEqual(0)
      expect(node.x + node.width).toBeLessThanOrEqual(first.width)
      expect(node.y + node.height).toBeLessThanOrEqual(first.height)
    }
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) expect(overlaps(nodes[i], nodes[j])).toBe(false)
    }
    expect(workMapEdgePath(first, graph.dependencyEdges[0])).toMatch(/^M -?[\d.]+ -?[\d.]+ /)
  })

  it('lays out Program initiative and team nodes without overlaps', () => {
    const program = {
      boardId: 'b-delivery',
      initiatives: [
        {
          id: 'work:init-checkout',
          kind: 'initiative' as const,
          itemId: 'init-checkout',
          title: 'Checkout & billing',
          stage: 'inProgress' as const,
          teamNodeIds: ['team:b-atlas'],
        },
      ],
      teams: [
        {
          id: 'team:b-atlas',
          kind: 'team' as const,
          boardId: 'b-atlas',
          name: 'Team Atlas',
          initiativeNodeIds: ['work:init-checkout'],
        },
      ],
      edges: [
        {
          id: 'contribution:team:b-atlas->work:init-checkout',
          kind: 'contribution' as const,
          from: 'team:b-atlas',
          to: 'work:init-checkout',
          initiativeNodeId: 'work:init-checkout',
          itemIds: ['init-billing'],
        },
      ],
    }
    const laid = layoutProgramWorkMap(program)
    expect(layoutProgramWorkMap(program)).toEqual(laid)
    expect(Object.keys(laid.nodes).sort()).toEqual(['team:b-atlas', 'work:init-checkout'])
    expect(overlaps(laid.nodes['team:b-atlas'], laid.nodes['work:init-checkout'])).toBe(false)
    expect(workMapEdgePath(laid, program.edges[0])).toMatch(/^M -?[\d.]+ -?[\d.]+ /)
  })

  it('keeps a Program dependency marker clear of the team and initiative cards', () => {
    const program = {
      boardId: 'b-delivery',
      initiatives: [
        {
          id: 'work:init-checkout',
          kind: 'initiative' as const,
          itemId: 'init-checkout',
          title: 'Checkout & billing',
          stage: 'inProgress' as const,
          teamNodeIds: ['team:b-atlas'],
        },
        {
          id: 'work:init-data',
          kind: 'initiative' as const,
          itemId: 'init-data',
          title: 'Data platform',
          stage: 'inProgress' as const,
          teamNodeIds: ['team:b-nova'],
        },
      ],
      teams: [
        {
          id: 'team:b-atlas',
          kind: 'team' as const,
          boardId: 'b-atlas',
          name: 'Team Atlas',
          initiativeNodeIds: ['work:init-checkout'],
        },
        {
          id: 'team:b-nova',
          kind: 'team' as const,
          boardId: 'b-nova',
          name: 'Team Nova',
          initiativeNodeIds: ['work:init-data'],
        },
      ],
      edges: [
        {
          id: 'dependency:team:b-atlas->team:b-nova:init-checkout',
          kind: 'dependency' as const,
          from: 'team:b-atlas',
          to: 'team:b-nova',
          initiativeNodeId: 'work:init-checkout',
          itemIds: ['st-payment-retries'],
        },
      ],
    }
    const laid = layoutProgramWorkMap(program)
    const dependency = program.edges[0]
    const point = workMapEdgeMarkerPoint(
      laid,
      dependency,
      WORKMAP_DEPENDENCY_MARKER_WIDTH,
      WORKMAP_DEPENDENCY_MARKER_HEIGHT,
    )
    expect(point).toBeDefined()
    const marker = {
      x: point!.x - WORKMAP_DEPENDENCY_MARKER_WIDTH / 2,
      y: point!.y - WORKMAP_DEPENDENCY_MARKER_HEIGHT / 2,
      width: WORKMAP_DEPENDENCY_MARKER_WIDTH,
      height: WORKMAP_DEPENDENCY_MARKER_HEIGHT,
    }
    for (const node of Object.values(laid.nodes)) {
      expect(overlaps(marker, node)).toBe(false)
    }
  })
})
