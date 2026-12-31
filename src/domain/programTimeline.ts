import { boardInitiatives, initiativeCategoryById, isInitiativeItem } from './board'
import { effectiveStage, isDeliveryWorkStage } from './lanes'
import type { Graph, RollupBucket } from './derive'
import type { TimelineEntry, TimelineGroupInput } from './timelineLayout'
import { isIsoDay } from './dates'
import type { Board, IssueType, Item } from './types'

/**
 * Building a Program board's swimlanes from the work it reads.
 *
 * The population is the same one the board's initiatives flow, the dashboard and the flat
 * timeline use: initiatives placed on this board, never archived. A **top-level** initiative is
 * one whose parent is not also on this board — so an initiative placed on a Program board whose
 * parent lives on another board heads its own swimlane, and every placed initiative belongs to
 * exactly one.
 *
 * Below that heading the walk follows the decomposition, not placements: a team card beneath a
 * nested initiative is part of that initiative's plan even though the Program board never holds
 * the card itself. The walk is depth-first, siblings ordered by their earliest target date, and
 * deduplicated so a repeated edge cannot draw the same work twice.
 */
/** Build timeline swimlanes from a chosen population of initiatives and their descendants. */
export function timelineGroupsFor(
  graph: Graph,
  boards: Board[],
  issueTypes: IssueType[],
  population: Item[],
  bucketOf: (id: string) => RollupBucket,
): TimelineGroupInput[] {
  if (population.length === 0) return []

  const itemsById = new Map(graph.items.map((item) => [item.id, item]))
  const deliveryIds = new Set(
    graph.placements
      .filter((placement) => isDeliveryWorkStage(effectiveStage(graph.lanes, placement.laneId)))
      .map((placement) => placement.itemId),
  )
  const placedIds = new Set(population.map((item) => item.id))
  const typeNameById = new Map(issueTypes.map((type) => [type.id, type.name]))
  // One pass over the decomposition: the walk asks for a node's children many times, and a
  // filter over every edge per node would make a large program quadratic.
  const childrenById = new Map<string, string[]>()
  const parentById = new Map<string, string>()
  for (const edge of graph.edges) {
    if (edge.kind !== 'decomposition') continue
    parentById.set(edge.to, edge.from)
    const children = childrenById.get(edge.from)
    if (children) children.push(edge.to)
    else childrenById.set(edge.from, [edge.to])
  }
  // The first placement, as the board model reads it: a card on several boards is drawn once,
  // and its panel remains the place where every placement is visible.
  const boardOf = new Map<string, Board>()
  const boardById = new Map(boards.map((board) => [board.id, board]))
  for (const placement of graph.placements) {
    if (boardOf.has(placement.itemId)) continue
    const board = boardById.get(placement.boardId)
    if (board) boardOf.set(placement.itemId, board)
  }

  const isInitiative = (item: Item): boolean =>
    isInitiativeItem(item, issueTypes) || (childrenById.get(item.id)?.length ?? 0) > 0

  const entryOf = (item: Item, depth: number): TimelineEntry => {
    const initiative = isInitiative(item)
    const typeName = initiative ? undefined : typeNameById.get(item.typeId)
    const category = initiative ? initiativeCategoryById(boards, item.initiativeCategoryId) : undefined
    const day = (value: string | undefined) => (isIsoDay(value) ? value : undefined)
    return {
      id: item.id,
      title: item.title,
      targetStartDate: day(item.targetStartDate),
      targetEndDate: day(item.targetEndDate),
      dueDate: day(item.dueDate),
      bucket: bucketOf(item.id),
      depth,
      itemKind: initiative ? 'initiative' : 'card',
      ...(boardOf.get(item.id) ? { boardName: boardOf.get(item.id)!.name } : {}),
      ...(typeName ? { typeName } : {}),
      ...(item.typeId ? { typeId: item.typeId } : {}),
      ...(initiative && item.initiativeCategoryId ? { categoryId: item.initiativeCategoryId } : {}),
      ...(category ? { categoryName: category.name } : {}),
      ...(item.tagIds?.length ? { tagIds: item.tagIds } : {}),
    }
  }

  /** The date a sibling is ordered by; undated work sorts after dated work. */
  const dateKey = (item: Item): string =>
    [item.targetStartDate, item.targetEndDate].find((value) => isIsoDay(value)) ?? '\uffff'

  /** Top of the board's own subforest: a parent that lives on another board is not this lane. */
  const roots = population.filter((item) => {
    if (!deliveryIds.has(item.id)) return false
    const parent = parentById.get(item.id)
    return !parent || !placedIds.has(parent)
  })

  // One item belongs to one subtree; the set keeps a duplicate edge from claiming it twice.
  const claimed = new Set<string>()
  const walk = (item: Item, depth: number): TimelineEntry[] => {
    if (claimed.has(item.id) || item.archived) return []
    claimed.add(item.id)
    const children = [...new Set(childrenById.get(item.id) ?? [])]
      .map((id) => itemsById.get(id))
      .filter((child): child is Item => Boolean(child))
      .filter((child) => !child.archived && deliveryIds.has(child.id))
      .sort((a, b) => dateKey(a).localeCompare(dateKey(b)) || a.title.localeCompare(b.title))
    return [entryOf(item, depth), ...children.flatMap((child) => walk(child, depth + 1))]
  }

  // An archived descendant is absent from the swimlane, not invisible to the reader: the heading
  // counts it so "1 dated · 1 undated · 1 archived" reconciles with the drawer's breakdown.
  const archivedBelow = (id: string): number => {
    let count = 0
    for (const childId of new Set(childrenById.get(id) ?? [])) {
      const child = itemsById.get(childId)
      if (!child || !deliveryIds.has(child.id)) continue
      if (child.archived) count += 1
      count += archivedBelow(childId)
    }
    return count
  }

  return roots.flatMap((root) => {
    const entry = walk(root, 0)
    const archived = archivedBelow(root.id)
    return entry.length > 0
      ? [{ root: entry[0], children: entry.slice(1), ...(archived > 0 ? { archived } : {}) }]
      : []
  })
}

/** A Program board's swimlanes: its placed initiatives grouped under their top-level roots. */
export function programTimelineGroups(
  graph: Graph,
  boards: Board[],
  boardId: string,
  issueTypes: IssueType[],
  bucketOf: (id: string) => RollupBucket,
): TimelineGroupInput[] {
  return timelineGroupsFor(graph, boards, issueTypes, boardInitiatives(graph, boardId, issueTypes), bucketOf)
}
