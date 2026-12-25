import type { WorkMap, WorkMapEdge } from './workMap'

/**
 * A deterministic, bounded layout for the Work map.
 *
 * A plain two-column list shows who exists but hides the shape of the team. Here every node is
 * placed by a small deterministic force simulation: connected people and initiatives pull toward
 * one another, unrelated nodes push apart, and a final rectangle pass guarantees no two cards
 * overlap. People and the initiatives they share end up as a cluster, so someone spread across
 * several initiatives sits between them while one-initiative people sit beside their work.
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

interface Point {
  x: number
  y: number
  vx: number
  vy: number
  kind: 'work' | 'person'
  width: number
  height: number
}

const sizeOf = (kind: 'work' | 'person') =>
  kind === 'work'
    ? { width: WORKMAP_WORK_WIDTH, height: WORKMAP_WORK_HEIGHT }
    : { width: WORKMAP_PERSON_WIDTH, height: WORKMAP_PERSON_HEIGHT }

const chargeOf = (kind: 'work' | 'person') => (kind === 'work' ? WORK_CHARGE : PERSON_CHARGE)

const lengthOf = (x: number, y: number) => Math.hypot(x, y)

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
      x: Math.cos(angle) * workRadius,
      y: Math.sin(angle) * workRadius,
      vx: 0,
      vy: 0,
      kind: 'work',
      ...size,
    })
  })

  const workCentre = (id: string): Point | undefined => points.get(id)
  map.people.forEach((person, index) => {
    const connected = person.workNodeIds.map(workCentre).filter((point): point is Point => Boolean(point))
    const average =
      connected.length > 0
        ? {
            x: connected.reduce((sum, point) => sum + point.x, 0) / connected.length,
            y: connected.reduce((sum, point) => sum + point.y, 0) / connected.length,
          }
        : { x: 0, y: 0 }
    // A person on one initiative starts just outside it; someone bridging several starts near
    // their shared centre, then repulsion gives the cluster room.
    const distance = lengthOf(average.x, average.y)
    const direction =
      distance > 4
        ? { x: average.x / distance, y: average.y / distance }
        : { x: Math.cos((2 * Math.PI * index) / Math.max(1, map.people.length)), y: Math.sin((2 * Math.PI * index) / Math.max(1, map.people.length)) }
    const size = sizeOf('person')
    points.set(person.id, {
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
  const edges = map.edges
    .map((edge) => ({ a: points.get(edge.personNodeId), b: points.get(edge.workNodeId) }))
    .filter((edge): edge is { a: Point; b: Point } => Boolean(edge.a && edge.b))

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

  // Resolve rectangle overlaps exactly: force layout gets the shape right, this makes the cards
  // readable. Repeating a handful of times catches pushes that create a second overlap.
  const pad = NODE_GAP / 2
  for (let pass = 0; pass < 160; pass++) {
    let moved = false
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i]
        const b = list[j]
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

/** The curve between two node boundaries, arcing slightly away from the straight line. */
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
  const sign = hash % 2 === 0 ? 1 : -1
  const bend = Math.min(24, distance * 0.06) * sign
  const midX = (start.x + end.x) / 2 + (-dy / distance) * bend
  const midY = (start.y + end.y) / 2 + (dx / distance) * bend
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} Q ${midX.toFixed(2)} ${midY.toFixed(2)} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}
