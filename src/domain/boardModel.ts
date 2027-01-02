import { dependencyState, isArchived, isOpen, type Graph, type Rollup, type Status } from './derive'
import { effectiveStage, isDeliveryStage, isDeliveryWorkStage, isDiscoveryStage, lanePath } from './lanes'
import type { Item, Lane, Placement, Stage } from './types'

/**
 * The board's derived facts, built in one pass.
 *
 * A card face asks for the same handful of answers every time — its parent, its children, its
 * rollup, its open work below, what it waits for — and the functions in `derive.ts` answer each by
 * scanning the arrays. Per card, that is quadratic in the size of the board. This model indexes the
 * arrays once; the render then costs a lookup per card.
 *
 * It is pure and React-free, so the values can be checked against the functions they replace
 * without a render. It is keyed on the data, never on selection or drag: those change a card's
 * props, not the board's facts.
 */
/** One linked item, as a Full card face lists it. */
export interface CardLink {
  id: string
  title: string
  /** The linked item's current stage: its column, or an initiative's rollup section. */
  stage: Stage
  /** True when the linked item lives on a board other than the link's card. */
  away: boolean
  /** True when the linked item is currently marked blocked. */
  blocked?: boolean
  blockedReason?: string
  /** The linked item's own facts, read by the Full face's hover preview. */
  typeId?: string
  priority?: Item['priority']
  dueDate?: string
  assigneeIds?: string[]
  tagIds?: string[]
  initiativeCategoryId?: string
  boardId?: string
  laneName?: string
}

/** The dependency links touching one card, in both directions. */
export interface CardLinks {
  dependencies: CardLink[]
  dependents: CardLink[]
}

export interface BoardModel {
  itemsById: ReadonlyMap<string, Item>
  placementByItem: ReadonlyMap<string, Placement>
  laneById: ReadonlyMap<string, Lane>
  parentOf: ReadonlyMap<string, string>
  childrenOf: ReadonlyMap<string, readonly string[]>
  stage: ReadonlyMap<string, Stage | undefined>
  status: ReadonlyMap<string, Status>
  rollup: ReadonlyMap<string, Rollup>
  /** Open descendants at any depth, not counting the item itself. */
  openDescendants: ReadonlyMap<string, number>
  /** Blocked, open descendants at any depth. */
  blockedBelow: ReadonlyMap<string, number>
  /** The dependency ids this item waits for. */
  dependenciesOf: ReadonlyMap<string, readonly string[]>
  /** The dependent ids that wait for this item. */
  dependentsOf: ReadonlyMap<string, readonly string[]>
  /** The still-open dependencies of this item, excluding work that has been filed away. */
  openDependencies: ReadonlyMap<string, ReadonlySet<string>>
  /** Non-archived dependency links in both directions, resolved for the Full card face. */
  cardLinks: ReadonlyMap<string, CardLinks>
  /** Every descendant id at any depth, whatever its state or archive flag. */
  descendantIds: ReadonlyMap<string, readonly string[]>
  /** The open descendants — not resolved, not archived — in the order the edges name them. */
  openDescendantIds: ReadonlyMap<string, readonly string[]>
  /** The discarded descendants, in the same order. */
  discardedDescendantIds: ReadonlyMap<string, readonly string[]>
  /** The newest arrival stamp among the open descendants, when any of them carries one. */
  newestArrival: ReadonlyMap<string, number | undefined>
}


export function buildBoardModel(graph: Graph): BoardModel {
  const itemsById = new Map(graph.items.map((item) => [item.id, item]))
  const laneById = new Map(graph.lanes.map((lane) => [lane.id, lane]))

  // The first placement, as `statusOf` reads it. A card on two boards is two placements; the
  // board surface uses its own per-board lane map, and this matches the domain's answer.
  const placementByItem = new Map<string, Placement>()
  for (const placement of graph.placements) {
    const current = placementByItem.get(placement.itemId)
    const stage = effectiveStage(graph.lanes, placement.laneId)
    const delivery = isDeliveryWorkStage(stage)
    if (!current || (delivery && !isDeliveryStage(effectiveStage(graph.lanes, current.laneId)))) placementByItem.set(placement.itemId, placement)
  }

  const parentOf = new Map<string, string>()
  const childrenOf = new Map<string, string[]>()
  for (const edge of graph.edges) {
    if (edge.kind !== 'decomposition') continue
    parentOf.set(edge.to, edge.from)
    const kids = childrenOf.get(edge.from)
    if (kids) kids.push(edge.to)
    else childrenOf.set(edge.from, [edge.to])
  }

  const stage = new Map<string, Stage | undefined>()
  const status = new Map<string, Status>()
  for (const item of graph.items) {
    const placement = placementByItem.get(item.id)
    const value = placement ? effectiveStage(graph.lanes, placement.laneId) : undefined
    stage.set(item.id, value)
    status.set(
      item.id,
      value === 'done'
        ? { resolved: true, started: true }
        : value === 'inProgress'
          ? { resolved: false, started: true }
          : { resolved: false, started: false },
    )
  }

  /**
   * Whether a branch was thrown away rather than delivered. A live parent's progress skips it
   * whole; an archived parent's own reading keeps its leaves, because that is a historical answer
   * and must match `progressLeaves`.
   */
  const discarded = (id: string): boolean => {
    const item = itemsById.get(id)
    if (!item?.archived) return false
    if (item.discarded !== undefined) return item.discarded
    const value = stage.get(id)
    return value !== undefined && value !== 'done'
  }

  // Two readings, two caches: a live root leaves discarded work out, while an archived root's
  // own rollup is the historical leaf count that includes it. A shared cache would let one
  // answer leak into the other.
  const liveRollup = new Map<string, Rollup>()
  const historicalRollup = new Map<string, Rollup>()
  const legacyTree = new Map<string, boolean>()
  const rollupFor = (id: string, includeDiscarded = false): Rollup => {
    const cache = includeDiscarded ? historicalRollup : liveRollup
    const cached = cache.get(id)
    if (cached) return cached
    const kids = childrenOf.get(id) ?? []
    let total = 0
    let done = 0
    let started = 0
    let uncommitted = 0
    const usesLegacy =
      (kids.length === 0 && (stage.get(id) === 'backlog' || stage.get(id) === 'notStarted')) ||
      kids.some((kid) => {
        rollupFor(kid, includeDiscarded)
        return legacyTree.get(kid) === true
      })
    legacyTree.set(id, usesLegacy)
    if (kids.length === 0) {
      const leafStage = stage.get(id)
      if (isDeliveryWorkStage(leafStage)) {
        total = 1
        if (leafStage === 'backlog') uncommitted = 1
        else {
          const current = status.get(id)
          if (current?.resolved) {
            done = 1
            started = 1
          } else if (current?.started) started = 1
        }
      }
    } else {
      for (const kid of kids) {
        if (!includeDiscarded && discarded(kid)) continue
        const child = rollupFor(kid, includeDiscarded)
        total += child.total
        done += child.done
        started += child.done + (child.inProgress ?? 0)
        uncommitted += child.uncommitted
      }
    }
    const committedCount = Math.max(0, total - uncommitted - started)
    const legacyBacklog = uncommitted
    const value: Rollup = usesLegacy
      ? {
          total,
          done,
          inProgress: Math.max(0, started - done),
          committed: committedCount,
          notStarted: committedCount,
          uncommitted: legacyBacklog,
          percent: total === 0 ? 0 : Math.min(100, Math.round((done / total) * 100)),
          bucket:
            total === 0
              ? 'committed'
              : done === total
                ? 'done'
                : started > 0
                  ? 'inProgress'
                  : committedCount > 0
                    ? 'notStarted'
                    : 'backlog',
        }
      : {
          total,
          done,
          inProgress: Math.max(0, started - done),
          committed: committedCount,
          notStarted: committedCount,
          uncommitted: 0,
          percent: total === 0 ? 0 : Math.min(100, Math.round((done / total) * 100)),
          bucket: total === 0 ? 'committed' : done === total ? 'done' : started > 0 ? 'inProgress' : 'committed',
        }
    cache.set(id, value)
    return value
  }

  const discovery = (id: string) => isDiscoveryStage(stage.get(id))
  const open = (id: string) =>
    !discovery(id) && status.get(id)?.resolved !== true && itemsById.get(id)?.archived !== true
  const openDescendants = new Map<string, number>()
  const blockedBelow = new Map<string, number>()
  const openBelow = (id: string): { open: number; blocked: number } => {
    const cachedOpen = openDescendants.get(id)
    if (cachedOpen !== undefined) return { open: cachedOpen, blocked: blockedBelow.get(id) ?? 0 }
    let count = 0
    let blocked = 0
    for (const kid of childrenOf.get(id) ?? []) {
      if (discovery(kid)) continue
      const below = openBelow(kid)
      if (open(kid)) count += 1
      count += below.open
      if (open(kid) && itemsById.get(kid)?.blocked === true) blocked += 1
      blocked += below.blocked
    }
    openDescendants.set(id, count)
    blockedBelow.set(id, blocked)
    return { open: count, blocked }
  }

  const dependenciesOf = new Map<string, string[]>()
  const dependentsOf = new Map<string, string[]>()
  const openDependencies = new Map<string, Set<string>>()
  for (const link of graph.links) {
    const dependencies = dependenciesOf.get(link.to)
    if (dependencies) dependencies.push(link.from)
    else dependenciesOf.set(link.to, [link.from])
    const dependents = dependentsOf.get(link.from)
    if (dependents) dependents.push(link.to)
    else dependentsOf.set(link.from, [link.to])
    if (isArchived(itemsById.get(link.from))) continue
    if (isOpen(dependencyState(link.from, link.to, graph))) {
      const waiting = openDependencies.get(link.to)
      if (waiting) waiting.add(link.from)
      else openDependencies.set(link.to, new Set([link.from]))
    }
  }

  const rollup = new Map<string, Rollup>()
  for (const item of graph.items) {
    rollup.set(item.id, rollupFor(item.id, item.archived === true))
    openBelow(item.id)
  }

  // The Full card face names its dependency links in both directions. Resolve the names,
  // stages and boards once here; archived targets stay in the drawer only.
  const cardLinks = new Map<string, CardLinks>()
  const linkStage = (id: string): Stage => {
    const hasChildren = (childrenOf.get(id)?.length ?? 0) > 0
    return (hasChildren ? rollup.get(id)?.bucket : stage.get(id)) ?? 'committed'
  }
  for (const item of graph.items) {
    if (item.archived) continue
    const dependencyIds = dependenciesOf.get(item.id)
    const dependentIds = dependentsOf.get(item.id)
    if (!dependencyIds?.length && !dependentIds?.length) continue
    const ownBoard = placementByItem.get(item.id)?.boardId
    const readLink = (id: string): CardLink | undefined => {
      const target = itemsById.get(id)
      if (!target || target.archived) return undefined
      const targetPlacement = placementByItem.get(id)
      const targetBoard = targetPlacement?.boardId
      return {
        id: target.id,
        title: target.title,
        stage: linkStage(id),
        away: Boolean(ownBoard && targetBoard && ownBoard !== targetBoard),
        blocked: Boolean(target.blocked),
        ...(target.blocked && target.blockedReason ? { blockedReason: target.blockedReason } : {}),
        typeId: target.typeId,
        ...(target.priority ? { priority: target.priority } : {}),
        ...(target.dueDate ? { dueDate: target.dueDate } : {}),
        ...(target.assignees?.length ? { assigneeIds: target.assignees } : {}),
        ...(target.tagIds?.length ? { tagIds: target.tagIds } : {}),
        ...(target.initiativeCategoryId ? { initiativeCategoryId: target.initiativeCategoryId } : {}),
        ...(targetBoard ? { boardId: targetBoard } : {}),
        ...(targetPlacement ? { laneName: lanePath(graph.lanes, targetPlacement.laneId).join(' / ') } : {}),
      }
    }
    // Only live waits belong on the card face; satisfied and closed links stay in the drawer.
    const dependencies = (dependencyIds ?? [])
      .filter((id) => isOpen(dependencyState(id, item.id, graph)))
      .map(readLink)
      .filter((link): link is CardLink => link !== undefined)
    const dependents = (dependentIds ?? [])
      .filter((id) => isOpen(dependencyState(item.id, id, graph)))
      .map(readLink)
      .filter((link): link is CardLink => link !== undefined)
    if (dependencies.length || dependents.length) cardLinks.set(item.id, { dependencies, dependents })
  }

  // The descendant lists health reads, built once rather than walked per flag. A descendant is
  // open when it is neither resolved nor archived, exactly as `openDescendants` in derive.ts reads
  // it, and discarded by the same rule the rollup uses.
  const descendantIds = new Map<string, readonly string[]>()
  const openDescendantIds = new Map<string, readonly string[]>()
  const discardedDescendantIds = new Map<string, readonly string[]>()
  const newestArrival = new Map<string, number | undefined>()
  const descendantList = (id: string): readonly string[] => {
    const cached = descendantIds.get(id)
    if (cached) return cached
    const all: string[] = []
    for (const kid of childrenOf.get(id) ?? []) {
      all.push(kid, ...descendantList(kid))
    }
    descendantIds.set(id, all)
    return all
  }
  for (const item of graph.items) {
    const all = descendantList(item.id)
    const openIds: string[] = []
    const goneIds: string[] = []
    const stamps: number[] = []
    for (const id of all) {
      const child = itemsById.get(id)
      if (!child || discovery(id)) continue
      if (discarded(id)) goneIds.push(id)
      if (!child.archived && !status.get(id)?.resolved) {
        openIds.push(id)
        const stamp = placementByItem.get(id)?.laneEnteredAt
        if (typeof stamp === 'number') stamps.push(stamp)
      }
    }
    openDescendantIds.set(item.id, openIds)
    discardedDescendantIds.set(item.id, goneIds)
    newestArrival.set(item.id, stamps.length ? Math.max(...stamps) : undefined)
  }

  return {
    itemsById,
    placementByItem,
    laneById,
    parentOf,
    childrenOf,
    stage,
    status,
    rollup,
    openDescendants,
    blockedBelow,
    dependenciesOf,
    dependentsOf,
    openDependencies,
    cardLinks,
    descendantIds,
    openDescendantIds,
    discardedDescendantIds,
    newestArrival,
  }
}
