import type { WorkMap, WorkMapEdge } from './workMap'

/**
 * A deterministic, bounded layout for the Work map: people in a left column, initiatives in a
 * right column, each spread evenly across the same height. People are ordered by the average
 * height of the work they are on so their strings cross as little as the deterministic rule can
 * manage; every coordinate comes from this function alone, never from a timer, random seed or DOM
 * measurement.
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

export const WORKMAP_PADDING = 32
export const WORKMAP_WORK_WIDTH = 248
export const WORKMAP_WORK_HEIGHT = 78
export const WORKMAP_PERSON_WIDTH = 124
export const WORKMAP_PERSON_HEIGHT = 78
export const WORKMAP_COLUMN_GAP = 156
export const WORKMAP_GAP_Y = 18

export function layoutWorkMap(map: WorkMap): WorkMapLayout {
  const workCount = map.initiatives.length
  const personCount = map.people.length
  const workHeight = workCount > 0 ? workCount * WORKMAP_WORK_HEIGHT + (workCount - 1) * WORKMAP_GAP_Y : 0
  const personHeight = personCount > 0 ? personCount * WORKMAP_PERSON_HEIGHT + (personCount - 1) * WORKMAP_GAP_Y : 0
  const innerHeight = Math.max(workHeight, personHeight, WORKMAP_WORK_HEIGHT)
  const hasPeople = personCount > 0
  const width =
    WORKMAP_PADDING * 2 + (hasPeople ? WORKMAP_PERSON_WIDTH + WORKMAP_COLUMN_GAP : 0) + WORKMAP_WORK_WIDTH
  const height = WORKMAP_PADDING * 2 + innerHeight
  const nodes: Record<string, WorkMapLayoutNode> = {}

  const workY = new Map<string, number>()
  const workTop = WORKMAP_PADDING + (innerHeight - workHeight) / 2
  map.initiatives.forEach((work, index) => {
    const y = workTop + index * (WORKMAP_WORK_HEIGHT + WORKMAP_GAP_Y)
    workY.set(work.id, y + WORKMAP_WORK_HEIGHT / 2)
    nodes[work.id] = {
      id: work.id,
      x: WORKMAP_PADDING + (hasPeople ? WORKMAP_PERSON_WIDTH + WORKMAP_COLUMN_GAP : 0),
      y,
      width: WORKMAP_WORK_WIDTH,
      height: WORKMAP_WORK_HEIGHT,
      kind: 'work',
    }
  })

  const indexed = map.people.map((person, index) => ({ person, index }))
  const ordered = [...indexed].sort((a, b) => {
    const centre = (person: (typeof indexed)[number]) => {
      const ys = person.person.workNodeIds
        .map((id) => workY.get(id))
        .filter((value): value is number => value !== undefined)
      return ys.length > 0 ? ys.reduce((sum, value) => sum + value, 0) / ys.length : 0
    }
    return centre(a) - centre(b) || a.person.name.localeCompare(b.person.name) || a.index - b.index
  })
  const personTop = WORKMAP_PADDING + (innerHeight - personHeight) / 2
  ordered.forEach(({ person }, index) => {
    nodes[person.id] = {
      id: person.id,
      x: WORKMAP_PADDING,
      y: personTop + index * (WORKMAP_PERSON_HEIGHT + WORKMAP_GAP_Y),
      width: WORKMAP_PERSON_WIDTH,
      height: WORKMAP_PERSON_HEIGHT,
      kind: 'person',
    }
  })

  return { width, height, nodes }
}

/** The curve from a person's right edge to an initiative's left edge. */
export function workMapEdgePath(layout: WorkMapLayout, edge: WorkMapEdge): string {
  const person = layout.nodes[edge.personNodeId]
  const work = layout.nodes[edge.workNodeId]
  if (!person || !work) return ''
  const x1 = person.x + person.width
  const y1 = person.y + person.height / 2
  const x2 = work.x
  const y2 = work.y + work.height / 2
  const bend = Math.max(22, (x2 - x1) * 0.45)
  return `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`
}
