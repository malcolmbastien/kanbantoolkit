import type { Graph } from './derive'
import { effectiveStage, isDeliveryWorkStage } from './lanes'
import { isIsoDay } from './dates'
import type { Item } from './types'

/**
 * The window an item's dated descendants cover, for the timeline's roll-up reading.
 *
 * This is the plan the work below actually occupies: the earliest start any descendant claims and
 * the latest end any descendant claims. A descendant's due date counts as one of its dates, because
 * the timeline already marks it as a key date of the work.
 *
 * It is derived on every read and never written to an item. A parent's own target window remains
 * its own; this is the child window beside it.
 */
export interface ChildWindow {
  /** Earliest ISO day any dated descendant starts. */
  start: string
  /** Latest ISO day any dated descendant ends. */
  end: string
}

/** The days an item itself occupies, from its target window and its promise. */
function spanOf(item: Item): ChildWindow | undefined {
  const dates = [item.targetStartDate, item.targetEndDate, item.dueDate].filter((day): day is string => isIsoDay(day))
  if (dates.length === 0) return undefined
  // ISO 'YYYY-MM-DD' sorts lexicographically, which is the same order the calendar has.
  const sorted = [...dates].sort()
  return { start: sorted[0], end: sorted[sorted.length - 1] }
}

/**
 * The child window for each item that has dated descendants.
 *
 * The walk is memoised and depth-first over the decomposition, so a nested initiative's window is
 * the union of its own child's dates and the dates below that child. An archived branch is skipped
 * whole, as the rest of the timeline skips it.
 */
export function childWindowsOf(graph: Graph): ReadonlyMap<string, ChildWindow> {
  const itemsById = new Map(graph.items.map((item) => [item.id, item]))
  const deliveryIds = new Set(
    graph.placements
      .filter((placement) => isDeliveryWorkStage(effectiveStage(graph.lanes, placement.laneId)))
      .map((placement) => placement.itemId),
  )
  const childrenById = new Map<string, string[]>()
  for (const edge of graph.edges) {
    if (edge.kind !== 'decomposition') continue
    const children = childrenById.get(edge.from)
    if (children) children.push(edge.to)
    else childrenById.set(edge.from, [edge.to])
  }

  const windows = new Map<string, ChildWindow>()
  const visiting = new Set<string>()

  const windowOf = (id: string): ChildWindow | undefined => {
    const cached = windows.get(id)
    if (cached) return cached
    // The decomposition is a forest. The guard is for malformed data, so a cycle cannot hang a view.
    if (visiting.has(id)) return undefined
    visiting.add(id)

    let start: string | undefined
    let end: string | undefined
    for (const childId of new Set(childrenById.get(id) ?? [])) {
      const child = itemsById.get(childId)
      if (!child || child.archived || !deliveryIds.has(childId)) continue
      for (const span of [spanOf(child), windowOf(childId)]) {
        if (!span) continue
        if (!start || span.start < start) start = span.start
        if (!end || span.end > end) end = span.end
      }
    }

    visiting.delete(id)
    if (!start || !end) return undefined
    const result = { start, end }
    windows.set(id, result)
    return result
  }

  for (const item of graph.items) {
    if ((childrenById.get(item.id)?.length ?? 0) > 0) windowOf(item.id)
  }
  return windows
}
