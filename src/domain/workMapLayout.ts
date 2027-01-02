import type { WorkMap, WorkMapEdge } from './workMap'
import type { ProgramWorkMap } from './programWorkMap'

/**
 * A deterministic, bounded layout for the Work map.
 *
 * A plain two-column list shows who exists but hides the shape of the team. Here every node is
 * placed by a small deterministic force simulation and then refined by a local search that
 * explicitly penalises what makes a graph hard to read: overlapping cards, edges that cross one
 * another, edges that pass behind an unrelated card, and edges that leave the same node at nearly
 * the same angle. Edge paths choose a bend that avoids the cards in their way, and fall back to a
 * deterministic obstacle-avoiding route when no simple curve clears every card.
 *
 * No clock, external randomness or DOM measurement enters this module: the same graph always
 * produces the same coordinates and paths, which keeps the reading stable between renders and
 * testable in isolation.
 */

export type WorkMapLayoutKind = 'work' | 'discovery' | 'person' | 'dependency' | 'team'

/** A node accepted by the shared layout, independent of which Work map reading produced it. */
export interface WorkMapLayoutInputNode {
  id: string
  kind: WorkMapLayoutKind
}

export interface WorkMapLayoutEdgeInput {
  id: string
  from: string
  to: string
  /** Room reserved on the edge for a clickable marker, so nearby nodes leave it clear. */
  marker?: { width: number; height: number }
}

export interface WorkMapLayoutInput {
  nodes: WorkMapLayoutInputNode[]
  edges: WorkMapLayoutEdgeInput[]
}

type LayoutEdge = WorkMapEdge | WorkMapLayoutEdgeInput
const edgeEnds = (edge: LayoutEdge): [string, string] =>
  'from' in edge ? [edge.from, edge.to] : [edge.workNodeId, edge.personNodeId]

export interface WorkMapLayoutNode {
  id: string
  x: number
  y: number
  width: number
  height: number
  kind: WorkMapLayoutKind
}

export interface WorkMapLayout {
  width: number
  height: number
  nodes: Record<string, WorkMapLayoutNode>
}

export interface WorkMapLayoutMetrics {
  /** Pairs of node cards that overlap. */
  nodeOverlaps: number
  /** Pairs of edges with no shared endpoint whose drawn routes cross. */
  edgeCrossings: number
  /** Edges whose drawn route passes behind a node they do not connect. */
  blockedEdges: number
}

export const WORKMAP_PADDING = 36
export const WORKMAP_WORK_WIDTH = 248
export const WORKMAP_WORK_HEIGHT = 78
export const WORKMAP_DISCOVERY_WIDTH = 288
export const WORKMAP_DISCOVERY_HEIGHT = 86
export const WORKMAP_PERSON_WIDTH = 124
export const WORKMAP_PERSON_HEIGHT = 78
export const WORKMAP_DEPENDENCY_WIDTH = 272
export const WORKMAP_DEPENDENCY_HEIGHT = 96
export const WORKMAP_TEAM_WIDTH = 168
export const WORKMAP_TEAM_HEIGHT = 78
/** Reserved footprint for a Program dependency pill on a team-to-team connection. */
export const WORKMAP_DEPENDENCY_MARKER_WIDTH = 132
export const WORKMAP_DEPENDENCY_MARKER_HEIGHT = 28
const NODE_GAP = 18
const WORK_CHARGE = 26000
const PERSON_CHARGE = 9000
const SPRING = 0.016
const SPRING_REST = 142
const GRAVITY = 0.0065
const ITERATIONS = 220
const EDGE_NODE_MARGIN = 8
const EDGE_ROUTE_MARGIN = 4

interface Point {
  id: string
  x: number
  y: number
  vx: number
  vy: number
  kind: WorkMapLayoutKind
  width: number
  height: number
}

interface EdgeLink {
  id: string
  a: Point
  b: Point
  marker?: { width: number; height: number }
}

const sizeOf = (kind: WorkMapLayoutKind) =>
  kind === 'person'
    ? { width: WORKMAP_PERSON_WIDTH, height: WORKMAP_PERSON_HEIGHT }
    : kind === 'discovery'
      ? { width: WORKMAP_DISCOVERY_WIDTH, height: WORKMAP_DISCOVERY_HEIGHT }
      : kind === 'dependency'
        ? { width: WORKMAP_DEPENDENCY_WIDTH, height: WORKMAP_DEPENDENCY_HEIGHT }
        : kind === 'team'
          ? { width: WORKMAP_TEAM_WIDTH, height: WORKMAP_TEAM_HEIGHT }
          : { width: WORKMAP_WORK_WIDTH, height: WORKMAP_WORK_HEIGHT }

const chargeOf = (kind: WorkMapLayoutKind) =>
  kind === 'person'
    ? PERSON_CHARGE
    : kind === 'discovery'
      ? WORK_CHARGE * 1.15
      : kind === 'dependency'
        ? WORK_CHARGE * 1.05
        : kind === 'team'
          ? WORK_CHARGE * 0.8
          : WORK_CHARGE

const lengthOf = (x: number, y: number) => Math.hypot(x, y)

function rectOf(point: Point) {
  return {
    x: point.x - point.width / 2,
    y: point.y - point.height / 2,
    width: point.width,
    height: point.height,
  }
}

function rectsOverlap(a: { x: number; y: number; width: number; height: number }, b: typeof a, pad = 0) {
  return (
    a.x - pad < b.x + b.width &&
    b.x - pad < a.x + a.width &&
    a.y - pad < b.y + b.height &&
    b.y - pad < a.y + a.height
  )
}

/** Whether the segment from (x1,y1) to (x2,y2) crosses the padded rectangle. */
function segmentHitsRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rect: { x: number; y: number; width: number; height: number },
  pad = 0,
) {
  const minX = rect.x - pad
  const maxX = rect.x + rect.width + pad
  const minY = rect.y - pad
  const maxY = rect.y + rect.height + pad
  const dx = x2 - x1
  const dy = y2 - y1
  let low = 0
  let high = 1
  const edges: Array<[number, number]> = [
    [-dx, x1 - minX],
    [dx, maxX - x1],
    [-dy, y1 - minY],
    [dy, maxY - y1],
  ]
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return false
      continue
    }
    const ratio = q / p
    if (p < 0) {
      if (ratio > high) return false
      if (ratio > low) low = ratio
    } else {
      if (ratio < low) return false
      if (ratio < high) high = ratio
    }
  }
  return low <= high
}

function orientations(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
) {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
}

/** Whether two segments cross properly (touching at an interior point counts as crossing). */
function segmentsCross(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
) {
  const o1 = orientations(ax, ay, bx, by, cx, cy)
  const o2 = orientations(ax, ay, bx, by, dx, dy)
  const o3 = orientations(cx, cy, dx, dy, ax, ay)
  const o4 = orientations(cx, cy, dx, dy, bx, by)
  if (o1 === 0 && o2 === 0 && o3 === 0 && o4 === 0) {
    // Collinear: count only when the two segments actually overlap.
    const minAx = Math.min(ax, bx)
    const maxAx = Math.max(ax, bx)
    const minAy = Math.min(ay, by)
    const maxAy = Math.max(ay, by)
    const minCx = Math.min(cx, dx)
    const maxCx = Math.max(cx, dx)
    const minCy = Math.min(cy, dy)
    const maxCy = Math.max(cy, dy)
    return minAx <= maxCx && minCx <= maxAx && minAy <= maxCy && minCy <= maxAy
  }
  return o1 * o2 < 0 && o3 * o4 < 0
}

function edgeIntersections(edges: EdgeLink[], nodes: Point[]) {
  let edgeCrossings = 0
  let blockedEdges = 0
  let overlappingIncident = 0
  for (let i = 0; i < edges.length; i++) {
    const first = edges[i]
    for (let j = i + 1; j < edges.length; j++) {
      const second = edges[j]
      const shared = first.a === second.a || first.a === second.b || first.b === second.a || first.b === second.b
      if (shared) {
        const sharedPoint = first.a === second.a || first.a === second.b ? first.a : first.b
        const firstOther = sharedPoint === first.a ? first.b : first.a
        const secondOther = sharedPoint === second.a ? second.b : second.a
        const d1x = firstOther.x - sharedPoint.x
        const d1y = firstOther.y - sharedPoint.y
        const d2x = secondOther.x - sharedPoint.x
        const d2y = secondOther.y - sharedPoint.y
        const n1 = lengthOf(d1x, d1y) || 1
        const n2 = lengthOf(d2x, d2y) || 1
        const cosine = (d1x * d2x + d1y * d2y) / (n1 * n2)
        if (cosine > 0.94) overlappingIncident++
      } else if (
        segmentsCross(
          first.a.x,
          first.a.y,
          first.b.x,
          first.b.y,
          second.a.x,
          second.a.y,
          second.b.x,
          second.b.y,
        )
      ) {
        edgeCrossings++
      }
    }
  }
  for (const edge of edges) {
    for (const node of nodes) {
      if (node === edge.a || node === edge.b) continue
      if (segmentHitsRect(edge.a.x, edge.a.y, edge.b.x, edge.b.y, rectOf(node), EDGE_NODE_MARGIN)) {
        blockedEdges++
        break
      }
    }
  }
  return { edgeCrossings, blockedEdges, overlappingIncident }
}

function countNodeOverlaps(nodes: Point[]) {
  let overlaps = 0
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (rectsOverlap(rectOf(nodes[i]), rectOf(nodes[j]), NODE_GAP / 2)) overlaps++
    }
  }
  return overlaps
}

/** Resolve any remaining rectangle overlaps by pushing the two cards apart. */
function resolveOverlaps(nodes: Point[]) {
  const pad = NODE_GAP / 2
  for (let pass = 0; pass < 200; pass++) {
    let moved = false
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i]
        const b = nodes[j]
        const overlapX = (a.width + b.width) / 2 + pad - Math.abs(b.x - a.x)
        const overlapY = (a.height + b.height) / 2 + pad - Math.abs(b.y - a.y)
        if (overlapX <= 0 || overlapY <= 0) continue
        moved = true
        if (overlapX < overlapY) {
          const direction = b.x === a.x ? (i % 2 === 0 ? 1 : -1) : Math.sign(b.x - a.x)
          const shift = (overlapX / 2) * direction
          a.x -= shift
          b.x += shift
        } else {
          const direction = b.y === a.y ? (i % 2 === 0 ? 1 : -1) : Math.sign(b.y - a.y)
          const shift = (overlapY / 2) * direction
          a.y -= shift
          b.y += shift
        }
      }
    }
    if (!moved) break
  }
}

/** Markers reserved on edges must not sit on top of any node card. */
function countMarkerOverlaps(nodes: Point[], edges: EdgeLink[]) {
  let overlaps = 0
  for (const edge of edges) {
    if (!edge.marker) continue
    const center = { x: (edge.a.x + edge.b.x) / 2, y: (edge.a.y + edge.b.y) / 2 }
    const box = {
      x: center.x - edge.marker.width / 2,
      y: center.y - edge.marker.height / 2,
      width: edge.marker.width,
      height: edge.marker.height,
    }
    for (const node of nodes) {
      if (rectsOverlap(box, rectOf(node), 6)) {
        overlaps++
        break
      }
    }
  }
  return overlaps
}

/**
 * Refine the force layout with a deterministic local search over the things that make a graph
 * readable. Each pass tries small moves for each node and keeps only improvements, so edges
 * grow shorter, cross less, and move out from behind unrelated cards without losing clusters.
 * A ring-relocation pass then rescues a card boxed in by a crossing: it tries larger jumps around
 * the problem nodes and prefers the nearest pocket that reduces the score.
 */
function optimizeLayout(nodes: Point[], edges: EdgeLink[]) {
  const cost = () => {
    let total = 0
    total += countNodeOverlaps(nodes) * 10000
    total += countMarkerOverlaps(nodes, edges) * 6000
    const intersections = edgeIntersections(edges, nodes)
    total += intersections.edgeCrossings * 1400
    total += intersections.blockedEdges * 2000
    total += intersections.overlappingIncident * 300
    for (const edge of edges) total += lengthOf(edge.b.x - edge.a.x, edge.b.y - edge.a.y) * 1.2
    const minX = Math.min(...nodes.map((node) => node.x - node.width / 2))
    const maxX = Math.max(...nodes.map((node) => node.x + node.width / 2))
    const minY = Math.min(...nodes.map((node) => node.y - node.height / 2))
    const maxY = Math.max(...nodes.map((node) => node.y + node.height / 2))
    const width = maxX - minX
    const height = maxY - minY
    // Span and area keep the whole graph compact. Without the area term, clearing one crossing
    // between disconnected clusters can pay for pushing them hundreds of pixels apart, leaving a
    // tall empty canvas that the fit view shrinks to nothing.
    total += (width + height) * 0.7
    total += width * height * 0.0025
    return total
  }

  const directions: Array<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [Math.SQRT1_2, Math.SQRT1_2],
    [Math.SQRT1_2, -Math.SQRT1_2],
    [-Math.SQRT1_2, Math.SQRT1_2],
    [-Math.SQRT1_2, -Math.SQRT1_2],
  ]
  const count = nodes.length
  const full = count <= 20
  const medium = count <= 40
  const directionsUsed = full ? directions : directions.slice(0, 4)
  const localSearch = () => {
    let best = cost()
    const sweeps = full ? 16 : medium ? 4 : 2
    const radii = full ? [1.8, 1, 0.45] : medium ? [1.8, 0.8] : [1.4]
    for (let sweep = 0; sweep < sweeps; sweep++) {
      const radius = 54 * (1 - (0.55 * sweep) / sweeps)
      let improved = false
      for (const node of nodes) {
        const base = { x: node.x, y: node.y }
        let bestX = base.x
        let bestY = base.y
        for (const [dx, dy] of directionsUsed) {
          for (const ratio of radii) {
            const step = radius * ratio
            node.x = base.x + dx * step
            node.y = base.y + dy * step
            const candidate = cost()
            if (candidate < best - 0.01) {
              best = candidate
              bestX = node.x
              bestY = node.y
              improved = true
            }
          }
        }
        node.x = bestX
        node.y = bestY
      }
      if (!improved) break
    }
    return cost()
  }
  localSearch()

  // A crossing or a card sitting in the middle of an edge can be a local trap: the only route
  // to a clear pocket passes through an overlap with a neighbouring card, so every small step
  // looks worse. Try larger ring-shaped relocations for just the nodes involved, then polish
  // again with the local search. This is deterministic — the ring angles and radii are fixed.
  const problematicNodes = () => {
    const set = new Set<Point>()
    for (let i = 0; i < edges.length; i++) {
      const first = edges[i]
      for (let j = i + 1; j < edges.length; j++) {
        const second = edges[j]
        const shared = first.a === second.a || first.a === second.b || first.b === second.a || first.b === second.b
        if (
          !shared &&
          segmentsCross(
            first.a.x,
            first.a.y,
            first.b.x,
            first.b.y,
            second.a.x,
            second.a.y,
            second.b.x,
            second.b.y,
          )
        ) {
          set.add(first.a)
          set.add(first.b)
          set.add(second.a)
          set.add(second.b)
        }
      }
      for (const node of nodes) {
        if (node === first.a || node === first.b) continue
        if (segmentHitsRect(first.a.x, first.a.y, first.b.x, first.b.y, rectOf(node), EDGE_NODE_MARGIN)) {
          set.add(first.a)
          set.add(first.b)
          set.add(node)
        }
      }
    }
    return set
  }
  const relocateProblemNodes = () => {
    const problem = problematicNodes()
    if (problem.size === 0) return false
    const rings = full ? [60, 120, 180, 240, 300, 360] : medium ? [100, 220, 340] : [160, 320]
    const angles = full ? 24 : medium ? 12 : 8
    for (const node of nodes) {
      if (!problem.has(node)) continue
      const base = { x: node.x, y: node.y }
      const baseCost = cost()
      let best = baseCost
      let bestX = base.x
      let bestY = base.y
      for (const radius of rings) {
        for (let index = 0; index < angles; index++) {
          const angle = (2 * Math.PI * index) / angles
          const dx = Math.cos(angle) * radius
          const dy = Math.sin(angle) * radius
          node.x = base.x + dx
          node.y = base.y + dy
          // Prefer the nearest pocket that clears the problem: a huge jump to a marginally lower
          // geometric score would needlessly rearrange a layout the reader already recognises.
          const candidate = cost() + radius * 0.5
          if (candidate < best - 0.01) {
            best = candidate
            bestX = node.x
            bestY = node.y
          }
        }
      }
      node.x = bestX
      node.y = bestY
      if (bestX !== base.x || bestY !== base.y) return true
    }
    return false
  }

  // Translating a whole connected component clears a crossing between two clusters that no
  // single-card move can fix without passing through an overlap with its own neighbours. Each
  // move is accepted only when the cost improves, so the compactness terms still keep the
  // canvas small; local search then settles the translated nodes against their own cluster.
  const components = () => {
    const adjacency = new Map<Point, Set<Point>>()
    for (const node of nodes) adjacency.set(node, new Set())
    for (const edge of edges) {
      adjacency.get(edge.a)?.add(edge.b)
      adjacency.get(edge.b)?.add(edge.a)
    }
    const seen = new Set<Point>()
    const groups: Point[][] = []
    for (const node of nodes) {
      if (seen.has(node)) continue
      const group: Point[] = []
      const stack = [node]
      seen.add(node)
      while (stack.length > 0) {
        const current = stack.pop()!
        group.push(current)
        for (const next of adjacency.get(current) ?? []) {
          if (seen.has(next)) continue
          seen.add(next)
          stack.push(next)
        }
      }
      groups.push(group)
    }
    return groups
  }
  const geometryIssues = () => {
    const intersections = edgeIntersections(edges, nodes)
    return intersections.edgeCrossings + intersections.blockedEdges
  }
  const translateComponents = () => {
    if (!full && !medium) return false
    const groups = components()
    if (groups.length <= 1) return false
    const before = geometryIssues()
    const rings = full ? [60, 120, 180, 240, 300, 360] : medium ? [120, 240, 360] : [180]
    const angles = full ? 24 : medium ? 12 : 8
    const baseCost = cost()
    let bestCost = baseCost
    let bestGroup = -1
    let bestX = 0
    let bestY = 0
    for (let index = 0; index < groups.length; index++) {
      const group = groups[index]
      const base = group.map((node) => ({ node, x: node.x, y: node.y }))
      for (const radius of rings) {
        for (let step = 0; step < angles; step++) {
          const angle = (2 * Math.PI * step) / angles
          const offsetX = Math.cos(angle) * radius
          const offsetY = Math.sin(angle) * radius
          for (const { node, x, y } of base) {
            node.x = x + offsetX
            node.y = y + offsetY
          }
          if (geometryIssues() < before) {
            const candidate = cost() + radius * 0.2
            if (candidate < bestCost - 0.01) {
              bestCost = candidate
              bestGroup = index
              bestX = offsetX
              bestY = offsetY
            }
          }
        }
      }
      for (const { node, x, y } of base) {
        node.x = x
        node.y = y
      }
    }
    if (bestGroup < 0) return false
    for (const node of groups[bestGroup]) {
      node.x += bestX
      node.y += bestY
    }
    return true
  }

  if (full) {
    // Deterministic annealing over larger jumps escapes local minima where one card is boxed in
    // by its neighbours. A fixed LCG makes the schedule reproducible.
    let seed = 0x9e3779b9
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }
    let current = cost()
    let bestCost = current
    let bestState = nodes.map((node) => ({ x: node.x, y: node.y }))
    const steps = 1600
    for (let step = 0; step < steps; step++) {
      const progress = step / steps
      const temperature = 700 * (1 - progress) ** 2 + 1
      const index = Math.floor(rand() * nodes.length)
      const node = nodes[index]
      const previous = { x: node.x, y: node.y }
      const angle = rand() * Math.PI * 2
      const radius = (18 + 300 * (1 - progress) ** 2) * (rand() < 0.08 ? 2.2 : 1)
      node.x += Math.cos(angle) * radius
      node.y += Math.sin(angle) * radius
      const next = cost()
      const delta = next - current
      if (delta < 0 || rand() < Math.exp(-delta / temperature)) {
        current = next
        if (next < bestCost) {
          bestCost = next
          bestState = nodes.map((entry) => ({ x: entry.x, y: entry.y }))
        }
      } else {
        node.x = previous.x
        node.y = previous.y
      }
    }
    nodes.forEach((node, index) => {
      node.x = bestState[index].x
      node.y = bestState[index].y
    })
    localSearch()
  }

  for (let pass = 0; pass < 6; pass++) {
    if (!relocateProblemNodes()) break
  }
  for (let pass = 0; pass < 6 && geometryIssues() > 0; pass++) {
    if (!translateComponents()) break
    localSearch()
  }
}

export function layoutWorkMapGraph(input: WorkMapLayoutInput): WorkMapLayout {
  if (input.nodes.length === 0) {
    return { width: 560, height: 280, nodes: {} }
  }

  const primary = input.nodes.filter((node) => node.kind === 'work' || node.kind === 'discovery')
  const satellites = input.nodes.filter((node) => node.kind !== 'work' && node.kind !== 'discovery')
  const points = new Map<string, Point>()
  const neighbors = new Map<string, string[]>()
  for (const node of input.nodes) neighbors.set(node.id, [])
  for (const edge of input.edges) {
    neighbors.get(edge.from)?.push(edge.to)
    neighbors.get(edge.to)?.push(edge.from)
  }

  const primaryCount = Math.max(1, primary.length)
  const primaryRadius = Math.max(135, 86 * Math.sqrt(primaryCount))
  primary.forEach((entry, index) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / primaryCount
    const size = sizeOf(entry.kind)
    points.set(entry.id, {
      id: entry.id,
      x: Math.cos(angle) * primaryRadius,
      y: Math.sin(angle) * primaryRadius,
      vx: 0,
      vy: 0,
      kind: entry.kind,
      ...size,
    })
  })

  satellites.forEach((entry, index) => {
    const connected = (neighbors.get(entry.id) ?? [])
      .map((id) => points.get(id))
      .filter((point): point is Point => Boolean(point))
    const average =
      connected.length > 0
        ? {
            x: connected.reduce((sum, point) => sum + point.x, 0) / connected.length,
            y: connected.reduce((sum, point) => sum + point.y, 0) / connected.length,
          }
        : { x: 0, y: 0 }
    const distance = lengthOf(average.x, average.y)
    const direction =
      distance > 4
        ? { x: average.x / distance, y: average.y / distance }
        : {
            x: Math.cos((2 * Math.PI * index) / Math.max(1, satellites.length)),
            y: Math.sin((2 * Math.PI * index) / Math.max(1, satellites.length)),
          }
    const orbital = entry.kind === 'dependency' ? 112 : entry.kind === 'team' ? 96 : 72
    const size = sizeOf(entry.kind)
    points.set(entry.id, {
      id: entry.id,
      x: average.x + direction.x * orbital,
      y: average.y + direction.y * orbital,
      vx: 0,
      vy: 0,
      kind: entry.kind,
      ...size,
    })
  })

  const list = [...points.values()]
  const pair = (a: Point, b: Point) => {
    const dx = b.x - a.x
    const dy = b.y - a.y
    const dist = Math.max(12, Math.hypot(dx, dy))
    return { dist, ux: dx / dist, uy: dy / dist }
  }
  const edges: EdgeLink[] = input.edges
    .map((edge) => {
      const a = points.get(edge.from)
      const b = points.get(edge.to)
      return a && b ? { id: edge.id, a, b, ...(edge.marker ? { marker: edge.marker } : {}) } : null
    })
    .filter((edge): edge is EdgeLink => Boolean(edge))

  for (let iteration = 0; iteration < ITERATIONS; iteration++) {
    const cooling = 0.25 + 0.75 * (1 - iteration / ITERATIONS)
    for (const point of list) {
      point.vx += -point.x * GRAVITY
      point.vy += -point.y * GRAVITY
    }
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i]
        const b = list[j]
        const { dist, ux, uy } = pair(a, b)
        const force = ((chargeOf(a.kind) + chargeOf(b.kind)) * 0.5) / (dist * dist)
        a.vx -= ux * force
        a.vy -= uy * force
        b.vx += ux * force
        b.vy += uy * force
      }
    }
    for (const { a, b } of edges) {
      const { dist, ux, uy } = pair(a, b)
      const force = SPRING * (dist - SPRING_REST)
      a.vx += ux * force
      a.vy += uy * force
      b.vx -= ux * force
      b.vy -= uy * force
    }
    for (const point of list) {
      point.vx *= 0.72 * cooling
      point.vy *= 0.72 * cooling
      point.x += Math.max(-34, Math.min(34, point.vx))
      point.y += Math.max(-34, Math.min(34, point.vy))
    }
  }

  resolveOverlaps(list)
  optimizeLayout(list, edges)
  resolveOverlaps(list)

  const minX = Math.min(...list.map((point) => point.x - point.width / 2))
  const maxX = Math.max(...list.map((point) => point.x + point.width / 2))
  const minY = Math.min(...list.map((point) => point.y - point.height / 2))
  const maxY = Math.max(...list.map((point) => point.y + point.height / 2))
  const width = Math.max(360, maxX - minX + WORKMAP_PADDING * 2)
  const height = Math.max(220, maxY - minY + WORKMAP_PADDING * 2)
  const offsetX = WORKMAP_PADDING - minX
  const offsetY = WORKMAP_PADDING - minY
  const nodes: Record<string, WorkMapLayoutNode> = {}
  for (const entry of input.nodes) {
    const point = points.get(entry.id)!
    nodes[entry.id] = {
      id: entry.id,
      x: point.x + offsetX - point.width / 2,
      y: point.y + offsetY - point.height / 2,
      width: point.width,
      height: point.height,
      kind: entry.kind,
    }
  }
  return { width, height, nodes }
}

export function layoutProgramWorkMap(map: ProgramWorkMap): WorkMapLayout {
  return layoutWorkMapGraph({
    nodes: [
      ...map.initiatives.map((node) => ({ id: node.id, kind: 'work' as const })),
      ...map.teams.map((node) => ({ id: node.id, kind: 'team' as const })),
    ],
    edges: map.edges.map((edge) => ({
      id: edge.id,
      from: edge.from,
      to: edge.to,
      marker:
        edge.kind === 'dependency'
          ? { width: WORKMAP_DEPENDENCY_MARKER_WIDTH, height: WORKMAP_DEPENDENCY_MARKER_HEIGHT }
          : undefined,
    })),
  })
}

export function layoutWorkMap(map: WorkMap): WorkMapLayout {
  return layoutWorkMapGraph({
    nodes: [
      ...map.initiatives.map((node) => ({
        id: node.id,
        kind: node.kind === 'discovery' ? ('discovery' as const) : ('work' as const),
      })),
      ...map.dependencies.map((node) => ({ id: node.id, kind: 'dependency' as const })),
      ...map.people.map((node) => ({ id: node.id, kind: 'person' as const })),
    ],
    edges: [
      ...map.edges.map((edge) => ({ id: edge.id, from: edge.workNodeId, to: edge.personNodeId })),
      ...map.dependencyEdges.map((edge) => ({ id: edge.id, from: edge.from, to: edge.to })),
    ],
  })
}

interface Vec {
  x: number
  y: number
}

interface EdgeCurve {
  start: Vec
  control: Vec
  end: Vec
}

interface EdgeRoute {
  d: string
  samples: Vec[]
}

const EDGE_ROUTE_CLEARANCE = 4
const ROUTE_CORNER_OFFSET = 0.5
const ROUTE_CORNER_RADIUS = 1

function nodeRect(node: { x: number; y: number; width: number; height: number }, pad = 0) {
  return {
    x: node.x - pad,
    y: node.y - pad,
    width: node.width + pad * 2,
    height: node.height + pad * 2,
  }
}

function boundaryPoint(node: WorkMapLayoutNode, center: Vec, dirX: number, dirY: number): Vec {
  const halfW = node.width / 2
  const halfH = node.height / 2
  const tx = dirX === 0 ? Number.POSITIVE_INFINITY : halfW / Math.abs(dirX)
  const ty = dirY === 0 ? Number.POSITIVE_INFINITY : halfH / Math.abs(dirY)
  const t = Math.min(tx, ty)
  return { x: center.x + dirX * t, y: center.y + dirY * t }
}

function quadraticPoint(start: Vec, control: Vec, end: Vec, t: number): Vec {
  const u = 1 - t
  return {
    x: u * u * start.x + 2 * u * t * control.x + t * t * end.x,
    y: u * u * start.y + 2 * u * t * control.y + t * t * end.y,
  }
}

function quadraticSamples(curve: EdgeCurve): Vec[] {
  const samples: Vec[] = []
  const steps = 16
  for (let step = 0; step <= steps; step++) {
    samples.push(quadraticPoint(curve.start, curve.control, curve.end, step / steps))
  }
  return samples
}

function curveHitsNode(curve: EdgeCurve, node: WorkMapLayoutNode): boolean {
  let previous = curve.start
  const steps = 24
  for (let step = 1; step <= steps; step++) {
    const point = quadraticPoint(curve.start, curve.control, curve.end, step / steps)
    if (segmentHitsRect(previous.x, previous.y, point.x, point.y, nodeRect(node), EDGE_ROUTE_MARGIN)) {
      return true
    }
    previous = point
  }
  return false
}

/** The smallest quadratic bend that clears every unrelated card, and any hits it still has. */
function quadraticChoice(layout: WorkMapLayout, edge: LayoutEdge): { curve: EdgeCurve; hits: number } | undefined {
  const [aId, bId] = edgeEnds(edge)
  const a = layout.nodes[aId]
  const b = layout.nodes[bId]
  if (!a || !b) return undefined
  const from = { x: a.x + a.width / 2, y: a.y + a.height / 2 }
  const to = { x: b.x + b.width / 2, y: b.y + b.height / 2 }
  const dx = to.x - from.x
  const dy = to.y - from.y
  const distance = lengthOf(dx, dy) || 1
  const start = boundaryPoint(a, from, dx / distance, dy / distance)
  const end = boundaryPoint(b, to, -dx / distance, -dy / distance)
  const hash = [...edge.id].reduce((value, character) => (value * 31 + character.charCodeAt(0)) % 100003, 7)
  const preferredSign = hash % 2 === 0 ? 1 : -1
  const obstacles = Object.values(layout.nodes).filter((node) => node.id !== a.id && node.id !== b.id)
  const baseBend = Math.min(26, distance * 0.07)
  const maxBend = Math.max(160, Math.min(320, distance * 0.8))
  const bends: number[] = [0, preferredSign * baseBend, -preferredSign * baseBend]
  for (let offset = 32; offset <= maxBend; offset += 24) {
    bends.push(preferredSign * offset, -preferredSign * offset)
  }
  const geometry = (bend: number): EdgeCurve => ({
    start,
    end,
    control: {
      x: (start.x + end.x) / 2 + (-dy / distance) * bend,
      y: (start.y + end.y) / 2 + (dx / distance) * bend,
    },
  })
  let chosen = { curve: geometry(0), hits: Number.POSITIVE_INFINITY }
  for (const bend of bends) {
    const curve = geometry(bend)
    const hits = obstacles.filter((node) => curveHitsNode(curve, node)).length
    if (hits < chosen.hits) chosen = { curve, hits }
    if (hits === 0) break
  }
  return chosen
}

function boundaryOfPolyline(start: Vec, end: Vec, node: WorkMapLayoutNode, center: Vec): Vec {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const distance = lengthOf(dx, dy) || 1
  return boundaryPoint(node, center, dx / distance, dy / distance)
}

function roundedPolylinePath(points: Vec[]): EdgeRoute {
  if (points.length === 0) return { d: '', samples: [] }
  const format = (point: Vec) => `${point.x.toFixed(2)} ${point.y.toFixed(2)}`
  if (points.length === 1) return { d: `M ${format(points[0])}`, samples: [points[0]] }
  if (points.length === 2) {
    return {
      d: `M ${format(points[0])} L ${format(points[1])}`,
      samples: [points[0], points[1]],
    }
  }
  const samples: Vec[] = [points[0]]
  let d = `M ${format(points[0])}`
  const addLine = (to: Vec) => {
    const from = samples[samples.length - 1]
    if (lengthOf(to.x - from.x, to.y - from.y) < 0.01) return
    d += ` L ${format(to)}`
    samples.push(to)
  }
  const addQuadratic = (control: Vec, end: Vec) => {
    const startPoint = samples[samples.length - 1]
    d += ` Q ${format(control)} ${format(end)}`
    const steps = 12
    for (let step = 1; step <= steps; step++) {
      samples.push(quadraticPoint(startPoint, control, end, step / steps))
    }
  }
  for (let index = 1; index < points.length - 1; index++) {
    const previous = points[index - 1]
    const corner = points[index]
    const next = points[index + 1]
    const beforeLength = lengthOf(previous.x - corner.x, previous.y - corner.y)
    const afterLength = lengthOf(next.x - corner.x, next.y - corner.y)
    if (beforeLength < 0.01 || afterLength < 0.01) continue
    const trim = Math.min(ROUTE_CORNER_RADIUS, beforeLength / 2, afterLength / 2)
    const before = {
      x: corner.x + ((previous.x - corner.x) / beforeLength) * trim,
      y: corner.y + ((previous.y - corner.y) / beforeLength) * trim,
    }
    const after = {
      x: corner.x + ((next.x - corner.x) / afterLength) * trim,
      y: corner.y + ((next.y - corner.y) / afterLength) * trim,
    }
    addLine(before)
    addQuadratic(corner, after)
  }
  addLine(points[points.length - 1])
  return { d, samples }
}

function segmentClear(p: Vec, q: Vec, obstacles: Array<{ x: number; y: number; width: number; height: number }>) {
  for (const rect of obstacles) {
    if (segmentHitsRect(p.x, p.y, q.x, q.y, rect)) return false
  }
  return true
}

/** Route around unrelated cards with a shortest visibility path across their padded corners. */
function routeAroundCards(layout: WorkMapLayout, edge: LayoutEdge): EdgeRoute | undefined {
  const [aId, bId] = edgeEnds(edge)
  const a = layout.nodes[aId]
  const b = layout.nodes[bId]
  if (!a || !b) return undefined
  const centerA = { x: a.x + a.width / 2, y: a.y + a.height / 2 }
  const centerB = { x: b.x + b.width / 2, y: b.y + b.height / 2 }
  const obstacles = Object.values(layout.nodes)
    .filter((node) => node.id !== a.id && node.id !== b.id)
    .map((node) => ({ node, rect: nodeRect(node, EDGE_ROUTE_CLEARANCE) }))
  const rects = obstacles.map((obstacle) => obstacle.rect)
  const blocked = obstacles
    .map((obstacle, index) => (segmentHitsRect(centerA.x, centerA.y, centerB.x, centerB.y, obstacle.rect) ? index : -1))
    .filter((index) => index >= 0)

  const visibilityPath = (indices: number[]): Vec[] | undefined => {
    const vertices: Vec[] = [centerA, centerB]
    for (const index of indices) {
      const rect = obstacles[index].rect
      const left = rect.x - ROUTE_CORNER_OFFSET
      const right = rect.x + rect.width + ROUTE_CORNER_OFFSET
      const top = rect.y - ROUTE_CORNER_OFFSET
      const bottom = rect.y + rect.height + ROUTE_CORNER_OFFSET
      vertices.push({ x: left, y: top }, { x: right, y: top }, { x: right, y: bottom }, { x: left, y: bottom })
    }
    const count = vertices.length
    const distance = Array.from({ length: count }, () => Number.POSITIVE_INFINITY)
    const previous = Array.from({ length: count }, () => -1)
    const visited = Array.from({ length: count }, () => false)
    distance[0] = 0
    for (let pass = 0; pass < count; pass++) {
      let current = -1
      for (let index = 0; index < count; index++) {
        if (!visited[index] && (current === -1 || distance[index] < distance[current] - 1e-9)) current = index
      }
      if (current === -1 || !Number.isFinite(distance[current])) break
      if (current === 1) break
      visited[current] = true
      for (let next = 0; next < count; next++) {
        if (visited[next] || next === current) continue
        const step = lengthOf(vertices[next].x - vertices[current].x, vertices[next].y - vertices[current].y)
        if (distance[current] + step >= distance[next] - 1e-9) continue
        if (!segmentClear(vertices[current], vertices[next], rects)) continue
        distance[next] = distance[current] + step
        previous[next] = current
      }
    }
    if (!Number.isFinite(distance[1])) return undefined
    const path: Vec[] = []
    for (let index = 1; index !== -1; index = previous[index]) path.push(vertices[index])
    path.reverse()
    return path
  }

  let path = visibilityPath(blocked)
  if (!path) path = visibilityPath(obstacles.map((_, index) => index))
  if (!path) return undefined
  const start = boundaryOfPolyline(centerA, path[1] ?? centerB, a, centerA)
  const end = boundaryOfPolyline(centerB, path[path.length - 2] ?? centerA, b, centerB)
  return roundedPolylinePath([start, ...path.slice(1, -1), end])
}

function routeOf(layout: WorkMapLayout, edge: LayoutEdge): EdgeRoute | undefined {
  const quadratic = quadraticChoice(layout, edge)
  if (!quadratic) return undefined
  if (quadratic.hits === 0) {
    const { curve } = quadratic
    return {
      d: `M ${curve.start.x.toFixed(2)} ${curve.start.y.toFixed(2)} Q ${curve.control.x.toFixed(2)} ${curve.control.y.toFixed(2)} ${curve.end.x.toFixed(2)} ${curve.end.y.toFixed(2)}`,
      samples: quadraticSamples(curve),
    }
  }
  const routed = routeAroundCards(layout, edge)
  if (routed) return routed
  const { curve } = quadratic
  return {
    d: `M ${curve.start.x.toFixed(2)} ${curve.start.y.toFixed(2)} Q ${curve.control.x.toFixed(2)} ${curve.control.y.toFixed(2)} ${curve.end.x.toFixed(2)} ${curve.end.y.toFixed(2)}`,
    samples: quadraticSamples(curve),
  }
}

function routesCross(first: Vec[], second: Vec[]): boolean {
  for (let i = 0; i < first.length - 1; i++) {
    const a = first[i]
    const b = first[i + 1]
    for (let j = 0; j < second.length - 1; j++) {
      const c = second[j]
      const d = second[j + 1]
      if (segmentsCross(a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y)) return true
    }
  }
  return false
}

/** Readability measurements for a laid-out map, using the routes the map actually draws. */
export function workMapLayoutMetrics(layout: WorkMapLayout, edges: LayoutEdge[]): WorkMapLayoutMetrics {
  const nodes = Object.values(layout.nodes)
  const routes = edges.map((edge) => routeOf(layout, edge))
  let nodeOverlaps = 0
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (rectsOverlap(nodes[i], nodes[j])) nodeOverlaps++
    }
  }
  let edgeCrossings = 0
  let blockedEdges = 0
  for (let i = 0; i < edges.length; i++) {
    const route = routes[i]
    if (!route) continue
    const [fromI, toI] = edgeEnds(edges[i])
    for (const node of nodes) {
      if (node.id === fromI || node.id === toI) continue
      const rect = nodeRect(node, EDGE_ROUTE_MARGIN)
      let hits = false
      for (let step = 0; step < route.samples.length - 1 && !hits; step++) {
        const p = route.samples[step]
        const q = route.samples[step + 1]
        if (segmentHitsRect(p.x, p.y, q.x, q.y, rect)) hits = true
      }
      if (hits) {
        blockedEdges++
        break
      }
    }
    for (let j = i + 1; j < edges.length; j++) {
      const other = routes[j]
      if (!other) continue
      const [fromJ, toJ] = edgeEnds(edges[j])
      const shared =
        fromI === fromJ ||
        fromI === toJ ||
        toI === fromJ ||
        toI === toJ
      if (shared) continue
      if (routesCross(route.samples, other.samples)) edgeCrossings++
    }
  }
  return { nodeOverlaps, edgeCrossings, blockedEdges }
}

export interface WorkMapEdgeShape {
  d: string
  /** Chevron at the source end, for a bidirectional pair. */
  startArrow?: string
  /** Chevron at the target end, pointing into the target node. */
  endArrow?: string
}

const EDGE_ARROW_LENGTH = 10
const EDGE_ARROW_HALF_WIDTH = 4.5
const EDGE_ARROW_TIP_GAP = 1.5

function edgeArrowPath(samples: Vec[], at: 'start' | 'end'): string | undefined {
  if (samples.length < 2) return undefined
  const ordered = at === 'end' ? [...samples].reverse() : samples
  let total = 0
  for (let index = 1; index < ordered.length; index++) {
    total += lengthOf(ordered[index].x - ordered[index - 1].x, ordered[index].y - ordered[index - 1].y)
  }
  if (total < 6) return undefined
  const tipRaw = ordered[0]
  const gap = Math.min(EDGE_ARROW_TIP_GAP, total * 0.1)
  const length = Math.min(EDGE_ARROW_LENGTH, Math.max(4, total * 0.35))
  const halfWidth = Math.min(EDGE_ARROW_HALF_WIDTH, length * 0.45)
  let remaining = Math.min(total, gap + length)
  let previous = ordered[0]
  let tangent = ordered[ordered.length - 1]
  for (let index = 1; index < ordered.length; index++) {
    const next = ordered[index]
    const segment = lengthOf(next.x - previous.x, next.y - previous.y)
    if (segment > 0) {
      if (segment >= remaining) {
        const ratio = remaining / segment
        tangent = {
          x: previous.x + (next.x - previous.x) * ratio,
          y: previous.y + (next.y - previous.y) * ratio,
        }
        break
      }
      remaining -= segment
    }
    previous = next
    tangent = next
  }
  const dx0 = tipRaw.x - tangent.x
  const dy0 = tipRaw.y - tangent.y
  const distance = lengthOf(dx0, dy0)
  if (distance < 0.001) return undefined
  const dx = dx0 / distance
  const dy = dy0 / distance
  const tip = { x: tipRaw.x - dx * gap, y: tipRaw.y - dy * gap }
  const base = { x: tip.x - dx * length, y: tip.y - dy * length }
  const px = -dy * halfWidth
  const py = dx * halfWidth
  const format = (point: Vec) => `${point.x.toFixed(2)} ${point.y.toFixed(2)}`
  return `M ${format({ x: base.x + px, y: base.y + py })} L ${format(tip)} L ${format({ x: base.x - px, y: base.y - py })}`
}

/**
 * The drawn route plus its decorative chevron arrowheads. Both ends are derived from the route's
 * own samples so the marker always follows the curve and stays outside the node cards.
 */
export function workMapEdgeShape(layout: WorkMapLayout, edge: LayoutEdge): WorkMapEdgeShape {
  const route = routeOf(layout, edge)
  if (!route) return { d: '' }
  const startArrow = edgeArrowPath(route.samples, 'start')
  const endArrow = edgeArrowPath(route.samples, 'end')
  return {
    d: route.d,
    ...(startArrow ? { startArrow } : {}),
    ...(endArrow ? { endArrow } : {}),
  }
}

export function workMapEdgePath(layout: WorkMapLayout, edge: LayoutEdge): string {
  return workMapEdgeShape(layout, edge).d
}

function midpointAlongSamples(samples: Vec[]): Vec | undefined {
  if (!samples.length) return undefined
  if (samples.length === 1) return { x: samples[0].x, y: samples[0].y }
  let total = 0
  const segments: Array<{ from: Vec; to: Vec; length: number }> = []
  for (let index = 1; index < samples.length; index++) {
    const from = samples[index - 1]
    const to = samples[index]
    const length = lengthOf(to.x - from.x, to.y - from.y)
    segments.push({ from, to, length })
    total += length
  }
  let remaining = total / 2
  for (const segment of segments) {
    if (remaining <= segment.length) {
      const ratio = segment.length === 0 ? 0 : remaining / segment.length
      return {
        x: segment.from.x + (segment.to.x - segment.from.x) * ratio,
        y: segment.from.y + (segment.to.y - segment.from.y) * ratio,
      }
    }
    remaining -= segment.length
  }
  return { ...samples[samples.length - 1] }
}

/** The point halfway along an edge's drawn route, for a clickable marker sitting on the line. */
export function workMapEdgeMidpoint(layout: WorkMapLayout, edge: LayoutEdge): { x: number; y: number } | undefined {
  return midpointAlongSamples(routeOf(layout, edge)?.samples ?? [])
}

function boxClearance(center: Vec, width: number, height: number, node: WorkMapLayoutNode) {
  const box = { x: center.x - width / 2, y: center.y - height / 2, width, height }
  const overlapX = Math.min(box.x + box.width, node.x + node.width) - Math.max(box.x, node.x)
  const overlapY = Math.min(box.y + box.height, node.y + node.height) - Math.max(box.y, node.y)
  if (overlapX > 0 && overlapY > 0) return -Math.min(overlapX, overlapY)
  const dx = Math.max(node.x - (box.x + box.width), box.x - (node.x + node.width), 0)
  const dy = Math.max(node.y - (box.y + box.height), box.y - (node.y + node.height), 0)
  return lengthOf(dx, dy)
}

/**
 * The best point on an edge's drawn route for a marker of the given size: clear of every node when
 * possible, and nearest the route's midpoint otherwise.
 */
export function workMapEdgeMarkerPoint(
  layout: WorkMapLayout,
  edge: LayoutEdge,
  width: number,
  height: number,
): { x: number; y: number } | undefined {
  const samples = routeOf(layout, edge)?.samples ?? []
  if (!samples.length) return undefined
  const midpoint = midpointAlongSamples(samples)
  if (!midpoint) return undefined
  const nodes = Object.values(layout.nodes)
  let best: { point: Vec; clearance: number; distance: number } | undefined
  for (const sample of samples) {
    const clearance = nodes.length === 0 ? 1000 : Math.min(...nodes.map((node) => boxClearance(sample, width, height, node)))
    const distance = lengthOf(sample.x - midpoint.x, sample.y - midpoint.y)
    if (
      !best ||
      clearance > best.clearance + 0.01 ||
      (Math.abs(clearance - best.clearance) <= 0.01 && distance < best.distance)
    ) {
      best = { point: sample, clearance, distance }
    }
  }
  return best ? { x: best.point.x, y: best.point.y } : undefined
}
