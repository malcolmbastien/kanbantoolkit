import type { WorkMap, WorkMapEdge } from './workMap'

/**
 * A deterministic, bounded layout for the Work map.
 *
 * A plain two-column list shows who exists but hides the shape of the team. Here every node is
 * placed by a small deterministic force simulation and then refined by a local search that
 * explicitly penalises what makes a graph hard to read: overlapping cards, edges that cross one
 * another, edges that pass behind an unrelated card, and edges that leave the same node at nearly
 * the same angle. Edge paths choose a bend that avoids the cards in their way.
 *
 * No clock, random seed or DOM measurement enters this module: the same graph always produces the
 * same coordinates, which keeps the reading stable between renders and testable in isolation.
 */

export interface WorkMapLayoutNode {
  id: string
  x: number
  y: number
  width: number
  height: number
  kind: 'work' | 'person'
}

export interface WorkMapLayout {
  width: number
  height: number
  nodes: Record<string, WorkMapLayoutNode>
}

export interface WorkMapLayoutMetrics {
  /** Pairs of node cards that overlap. */
  nodeOverlaps: number
  /** Pairs of edges with no shared endpoint whose straight lines cross. */
  edgeCrossings: number
  /** Edges whose straight line passes behind a node they do not connect. */
  blockedEdges: number
}

export const WORKMAP_PADDING = 36
export const WORKMAP_WORK_WIDTH = 248
export const WORKMAP_WORK_HEIGHT = 78
export const WORKMAP_PERSON_WIDTH = 124
export const WORKMAP_PERSON_HEIGHT = 78
const NODE_GAP = 18
const WORK_CHARGE = 26000
const PERSON_CHARGE = 9000
const SPRING = 0.016
const SPRING_REST = 142
const GRAVITY = 0.0065
const ITERATIONS = 220
const EDGE_NODE_MARGIN = 8

interface Point {
  id: string
  x: number
  y: number
  vx: number
  vy: number
  kind: 'work' | 'person'
  width: number
  height: number
}

interface EdgeLink {
  id: string
  a: Point
  b: Point
}

const sizeOf = (kind: 'work' | 'person') =>
  kind === 'work'
    ? { width: WORKMAP_WORK_WIDTH, height: WORKMAP_WORK_HEIGHT }
    : { width: WORKMAP_PERSON_WIDTH, height: WORKMAP_PERSON_HEIGHT }

const chargeOf = (kind: 'work' | 'person') => (kind === 'work' ? WORK_CHARGE : PERSON_CHARGE)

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

/**
 * Refine the force layout with a deterministic local search over the things that make a graph
 * readable. Each pass tries small moves for each node and keeps only improvements, so edges
 * grow shorter, cross less, and move out from behind unrelated cards without losing clusters.
 */
function optimizeLayout(nodes: Point[], edges: EdgeLink[]) {
  const cost = () => {
    let total = 0
    total += countNodeOverlaps(nodes) * 6000
    const intersections = edgeIntersections(edges, nodes)
    total += intersections.edgeCrossings * 650
    total += intersections.blockedEdges * 950
    total += intersections.overlappingIncident * 180
    for (const edge of edges) total += lengthOf(edge.b.x - edge.a.x, edge.b.y - edge.a.y) * 0.7
    const minX = Math.min(...nodes.map((node) => node.x - node.width / 2))
    const maxX = Math.max(...nodes.map((node) => node.x + node.width / 2))
    const minY = Math.min(...nodes.map((node) => node.y - node.height / 2))
    const maxY = Math.max(...nodes.map((node) => node.y + node.height / 2))
    total += (maxX - minX + (maxY - minY)) * 0.08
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
  let best = cost()
  const sweeps = nodes.length > 30 ? 8 : 15
  for (let sweep = 0; sweep < sweeps; sweep++) {
    const radius = 54 * (1 - (0.55 * sweep) / sweeps)
    let improved = false
    for (const node of nodes) {
      const base = { x: node.x, y: node.y }
      let bestX = base.x
      let bestY = base.y
      for (const [dx, dy] of directions) {
        for (const step of [radius, radius * 0.45]) {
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
}

export function layoutWorkMap(map: WorkMap): WorkMapLayout {
  if (map.initiatives.length === 0 && map.people.length === 0) {
    return { width: 560, height: 280, nodes: {} }
  }

  const points = new Map<string, Point>()
  const workCount = map.initiatives.length
  const workRadius = Math.max(135, 86 * Math.sqrt(Math.max(1, workCount)))
  map.initiatives.forEach((work, index) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / Math.max(1, workCount)
    const size = sizeOf('work')
    points.set(work.id, {
      id: work.id,
      x: Math.cos(angle) * workRadius,
      y: Math.sin(angle) * workRadius,
      vx: 0,
      vy: 0,
      kind: 'work',
      ...size,
    })
  })

  map.people.forEach((person, index) => {
    const connected = person.workNodeIds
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
            x: Math.cos((2 * Math.PI * index) / Math.max(1, map.people.length)),
            y: Math.sin((2 * Math.PI * index) / Math.max(1, map.people.length)),
          }
    const size = sizeOf('person')
    points.set(person.id, {
      id: person.id,
      x: average.x + direction.x * 72,
      y: average.y + direction.y * 72,
      vx: 0,
      vy: 0,
      kind: 'person',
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
  const edges: EdgeLink[] = map.edges
    .map((edge) => {
      const a = points.get(edge.personNodeId)
      const b = points.get(edge.workNodeId)
      return a && b ? { id: edge.id, a, b } : null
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
  for (const entry of map.initiatives) {
    const point = points.get(entry.id)!
    nodes[entry.id] = {
      id: entry.id,
      x: point.x + offsetX - point.width / 2,
      y: point.y + offsetY - point.height / 2,
      width: point.width,
      height: point.height,
      kind: 'work',
    }
  }
  for (const entry of map.people) {
    const point = points.get(entry.id)!
    nodes[entry.id] = {
      id: entry.id,
      x: point.x + offsetX - point.width / 2,
      y: point.y + offsetY - point.height / 2,
      width: point.width,
      height: point.height,
      kind: 'person',
    }
  }
  return { width, height, nodes }
}

/** Readability measurements for a laid-out map, using straight centre-to-centre lines. */
export function workMapLayoutMetrics(layout: WorkMapLayout, edges: WorkMapEdge[]): WorkMapLayoutMetrics {
  const nodes = Object.values(layout.nodes)
  let nodeOverlaps = 0
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = rectOf({ ...nodes[i], id: nodes[i].id, vx: 0, vy: 0, kind: nodes[i].kind } as Point)
      const b = rectOf({ ...nodes[j], id: nodes[j].id, vx: 0, vy: 0, kind: nodes[j].kind } as Point)
      if (rectsOverlap(a, b)) nodeOverlaps++
    }
  }
  const centre = (node: WorkMapLayoutNode) => ({ x: node.x + node.width / 2, y: node.y + node.height / 2 })
  let edgeCrossings = 0
  let blockedEdges = 0
  for (let i = 0; i < edges.length; i++) {
    const a1 = layout.nodes[edges[i].personNodeId]
    const b1 = layout.nodes[edges[i].workNodeId]
    if (!a1 || !b1) continue
    const p1 = centre(a1)
    const p2 = centre(b1)
    for (const node of nodes) {
      if (node.id === edges[i].personNodeId || node.id === edges[i].workNodeId) continue
      if (segmentHitsRect(p1.x, p1.y, p2.x, p2.y, node, EDGE_NODE_MARGIN)) {
        blockedEdges++
        break
      }
    }
    for (let j = i + 1; j < edges.length; j++) {
      const shared =
        edges[i].personNodeId === edges[j].personNodeId ||
        edges[i].personNodeId === edges[j].workNodeId ||
        edges[i].workNodeId === edges[j].personNodeId ||
        edges[i].workNodeId === edges[j].workNodeId
      if (shared) continue
      const a2 = layout.nodes[edges[j].personNodeId]
      const b2 = layout.nodes[edges[j].workNodeId]
      if (!a2 || !b2) continue
      const p3 = centre(a2)
      const p4 = centre(b2)
      if (segmentsCross(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y, p4.x, p4.y)) edgeCrossings++
    }
  }
  return { nodeOverlaps, edgeCrossings, blockedEdges }
}

function quadraticPoint(
  start: { x: number; y: number },
  control: { x: number; y: number },
  end: { x: number; y: number },
  t: number,
) {
  const u = 1 - t
  return {
    x: u * u * start.x + 2 * u * t * control.x + t * t * end.x,
    y: u * u * start.y + 2 * u * t * control.y + t * t * end.y,
  }
}

function curveHitsNode(
  start: { x: number; y: number },
  control: { x: number; y: number },
  end: { x: number; y: number },
  node: WorkMapLayoutNode,
) {
  let previous = start
  for (let step = 1; step <= 12; step++) {
    const point = quadraticPoint(start, control, end, step / 12)
    if (segmentHitsRect(previous.x, previous.y, point.x, point.y, node, 4)) return true
    previous = point
  }
  return false
}

/** The curve between two node boundaries, choosing a bend that avoids unrelated cards. */
export function workMapEdgePath(layout: WorkMapLayout, edge: WorkMapEdge): string {
  const a = layout.nodes[edge.personNodeId]
  const b = layout.nodes[edge.workNodeId]
  if (!a || !b) return ''
  const from = { x: a.x + a.width / 2, y: a.y + a.height / 2 }
  const to = { x: b.x + b.width / 2, y: b.y + b.height / 2 }
  const dx = to.x - from.x
  const dy = to.y - from.y
  const distance = lengthOf(dx, dy) || 1
  const edgePoint = (node: WorkMapLayoutNode, center: { x: number; y: number }, dirX: number, dirY: number) => {
    const halfW = node.width / 2
    const halfH = node.height / 2
    const tx = dirX === 0 ? Number.POSITIVE_INFINITY : halfW / Math.abs(dirX)
    const ty = dirY === 0 ? Number.POSITIVE_INFINITY : halfH / Math.abs(dirY)
    const t = Math.min(tx, ty)
    return { x: center.x + dirX * t, y: center.y + dirY * t }
  }
  const start = edgePoint(a, from, dx / distance, dy / distance)
  const end = edgePoint(b, to, -dx / distance, -dy / distance)
  const hash = [...edge.id].reduce((value, character) => (value * 31 + character.charCodeAt(0)) % 100003, 7)
  const preferredSign = hash % 2 === 0 ? 1 : -1
  const obstacles = Object.values(layout.nodes).filter((node) => node.id !== a.id && node.id !== b.id)
  const baseBend = Math.min(26, distance * 0.07)
  const candidates = [0, preferredSign * baseBend, -preferredSign * baseBend, preferredSign * baseBend * 2, -preferredSign * baseBend * 2, preferredSign * baseBend * 3, -preferredSign * baseBend * 3]
  let chosen = { bend: 0, hits: Number.POSITIVE_INFINITY }
  for (const bend of candidates) {
    const control = {
      x: (start.x + end.x) / 2 + (-dy / distance) * bend,
      y: (start.y + end.y) / 2 + (dx / distance) * bend,
    }
    const hits = obstacles.filter((node) => curveHitsNode(start, control, end, node)).length
    if (hits < chosen.hits) chosen = { bend, hits }
    if (hits === 0) break
  }
  const bend = chosen.bend
  const midX = (start.x + end.x) / 2 + (-dy / distance) * bend
  const midY = (start.y + end.y) / 2 + (dx / distance) * bend
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} Q ${midX.toFixed(2)} ${midY.toFixed(2)} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}
