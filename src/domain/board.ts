import { decompositionChildren, decompositionParent, descendants, inDiscovery, rollupOf, type Graph, type RollupBucket } from './derive'
import { withFreshCriterionIds } from './exitCriteria'
import { childrenOf, effectiveStage, isDiscoveryStage, leafLanes, leavesUnder, rootLane } from './lanes'
import { cardsFlows, initiativesFlow } from './flows'
import { templateFlowsInOrder } from './template'
import type { BoardModel } from './boardModel'
import type { Board, BoardBand, BoardFlow, BoardTemplate, BoardWorkflowLink, InitiativeCategory, IssueType, Item, Lane, Placement, Tag } from './types'

/** The initiative categories a board offers, in the order it lists them. */
export function boardInitiativeCategories(board: Board | undefined): InitiativeCategory[] {
  return board?.initiativeCategories ?? []
}

/**
 * A label by id, wherever it is defined.
 *
 * An item can be placed on more than one board while its label is item-level, so a category or a
 * tag defined on one board can be read on another: resolve by id across all of them. Nothing is
 * returned when the definition is gone — a board deleted while items placed on it live on — so a
 * surface renders nothing rather than a raw id. The name and colour are never copied onto the
 * item, because a label renamed has to rename everywhere at once.
 */
function labelById<T extends { id: string }>(lists: (T[] | undefined)[], id: string | undefined): T | undefined {
  if (!id) return undefined
  for (const list of lists) {
    const found = list?.find((l) => l.id === id)
    if (found) return found
  }
  return undefined
}

/** An initiative category by id — see `labelById`. */
export function initiativeCategoryById(boards: Board[], id: string | undefined): InitiativeCategory | undefined {
  return labelById(boards.map((b) => b.initiativeCategories), id)
}

/** A tag by id — see `labelById`. */
export function tagById(boards: Board[], id: string | undefined): Tag | undefined {
  return labelById(boards.map((b) => b.tags), id)
}

/** The tags a board offers, in the order it lists them. */
export function boardTags(board: Board | undefined): Tag[] {
  return board?.tags ?? []
}

/** How many items carry a category — what a refusal has to be able to say out loud. */
export function initiativesCarryingCategory(items: Item[], categoryId: string): number {
  return items.filter((i) => i.initiativeCategoryId === categoryId).length
}

/** An item's tags, resolved wherever they are defined and in the order it carries them. */
export function tagsOf(boards: Board[], item: Item): Tag[] {
  return (item.tagIds ?? []).flatMap((id) => {
    const tag = tagById(boards, id)
    return tag ? [tag] : []
  })
}

/** The same count for a tag, which any item can carry. */
export function itemsCarryingTag(items: Item[], tagId: string): number {
  return items.filter((i) => (i.tagIds ?? []).includes(tagId)).length
}

/** Items placed on a board (via explicit placement records). */
export function itemsOnBoard(boardId: string, placements: Placement[], items: Item[]): Item[] {
  const ids = new Set(placements.filter((p) => p.boardId === boardId).map((p) => p.itemId))
  return items.filter((i) => ids.has(i.id))
}

/**
 * The one placement an item has on a board — the cell it sits in there. `undefined` when it
 * does not sit on that board at all, which is the honest answer for a card read inside
 * another board's band, or for one opened from a surface that has no board behind it.
 */
export function placementOn(placements: Placement[], itemId: string, boardId: string): Placement | undefined {
  return placements.find((p) => p.itemId === itemId && p.boardId === boardId)
}

/**
 * The initiatives of a board's initiatives workflow — items of the Initiative type placed on
 * it, never archived. Every placed initiative is drawn, including one that rolls up under
 * another initiative on the same board: its cell is where the reader arranged it, and taking it
 * off the board because it gained a parent made an initiative vanish when its hierarchy changed.
 *
 * One computation, on purpose: the dashboard, the board's own initiatives flow and the timeline
 * all read this, so the surfaces cannot disagree about what a board's initiatives are. Order
 * follows the placements — the order the board itself keeps. When no Initiative type exists
 * (data before types load), having decomposition children stands in for the type.
 */
export function boardInitiatives(
  graph: Graph,
  boardId: string,
  issueTypes: IssueType[],
): Item[] {
  const onBoard = graph.placements
    .filter((p) => p.boardId === boardId && !isDiscoveryStage(effectiveStage(graph.lanes, p.laneId)))
    .map((p) => graph.items.find((i) => i.id === p.itemId))
    .filter((i): i is Item => Boolean(i))
  const initiativeTypeId = issueTypes.find((t) => t.name === 'Initiative')?.id
  return (
    initiativeTypeId
      ? onBoard.filter((i) => i.typeId === initiativeTypeId)
      : onBoard.filter((i) => decompositionChildren(i.id, graph.edges).length > 0)
  ).filter((i) => !i.archived)
}

/* ------------------------------------------------------------------ *
 * The board workspace — every board in the organisation
 * ------------------------------------------------------------------ */

/** Board types top-down — how the workspace lists them. (The settings header shows one
 *  bottom-up, which is the order you build in; this is the order you read in.) */
export const BOARD_BAND_ORDER: BoardBand[] = ['portfolio', 'program', 'team']

/**
 * Boards still in play. An archived board is retired from the organisation's views — the
 * picker, the workspace's default list, the aggregation bands and the link candidates —
 * without anything being destroyed, so every surface that lists boards for *choosing*
 * from filters through here. An archived board can still be opened directly.
 */
export function activeBoards(boards: Board[]): Board[] {
  return boards.filter((b) => !b.archived)
}

/**
 * The board workspace's list: boards grouped by band (Portfolio → Program → Team), then
 * by name, narrowed by a name filter. Each board appears **exactly once** — the
 * aggregation graph is a DAG, so nesting a board under one of its parents would either
 * duplicate it or pick a parent and lie. Archived boards are hidden unless asked for.
 */
export function boardsByBand(boards: Board[], query = '', includeArchived = false): { band: BoardBand; boards: Board[] }[] {
  const q = query.trim().toLowerCase()
  const pool = includeArchived ? boards : activeBoards(boards)
  return BOARD_BAND_ORDER.map((band) => ({
    band,
    boards: pool
      .filter((b) => b.band === band)
      .filter((b) => !q || b.name.toLowerCase().includes(q) || (b.description ?? '').toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name)),
  })).filter((group) => group.boards.length > 0)
}

/* ------------------------------------------------------------------ *
 * Board templates — a design, reused across the organisation
 * ------------------------------------------------------------------ */

/**
 * Capture a board's **design** as a template: its lane tree (everything below the root),
 * which card types it allows, its default type and how it enforces WIP.
 *
 * Deliberately not captured: items, placements and linked workflows. Those belong to the
 * board, not to its shape — a template is meant to be reused, and a copy carrying one
 * team's work or one program's links would be wrong everywhere else.
 */
export function templateFromBoard(id: string, name: string, board: Board, lanes: Lane[], flows: BoardFlow[]): BoardTemplate {
  // A template captures the design a board actually reads. A team captures its cards flows and the
  // initiatives flow above them; a program captures the **initiatives flow** — the sections and the
  // cells its outcomes are arranged in. A portfolio has no design of its own to keep, so it is
  // never a template.
  const cards = board.band === 'team' ? cardsFlows(flows, board.id) : []
  const initiatives = initiativesFlow(flows, board.id)
  // The initiatives flow is fixed at the top of every template, above the cards flows.
  const captured = [...(initiatives ? [initiatives] : []), ...cards]
  const flowKeyOf = new Map(captured.map((flow, i) => [flow.id, `f${i}`]))
  const flat: Lane[] = []
  const walk = (lane: Lane) => {
    flat.push(lane)
    childrenOf(lanes, lane.id).forEach(walk)
  }
  for (const flow of captured) {
    const root = rootLane(lanes, flow.id)
    if (root) childrenOf(lanes, root.id).forEach(walk)
  }

  // Keys are minted in document order and only need to be unique inside the template.
  const keyOf = new Map(flat.map((l, i) => [l.id, `k${i}`]))
  const rootOfFlow = new Map(captured.map((flow) => [flow.id, rootLane(lanes, flow.id)?.id]))
  return {
    id,
    name,
    band: board.band,
    flows: captured.map((flow, i) => ({
      key: `f${i}`,
      kind: flow.kind,
      name: flow.name,
      ...(flow.color ? { color: flow.color } : {}),
      ...(flow.icon ? { icon: flow.icon } : {}),
      order: i,
    })),
    lanes: flat.map((l) => ({
      key: keyOf.get(l.id)!,
      flowKey: flowKeyOf.get(l.flowId)!,
      // A top-level column names its flow's root, which is structural and not stored.
      parentKey: l.parentId && l.parentId !== rootOfFlow.get(l.flowId) ? keyOf.get(l.parentId) ?? null : null,
      order: l.order,
      name: l.name,
      ...(l.orientation ? { orientation: l.orientation } : {}),
      ...(l.stage ? { stage: l.stage } : {}),
      ...(l.wipLimit !== undefined ? { wipLimit: l.wipLimit } : {}),
      ...(l.description ? { description: l.description } : {}),
      ...(l.kind ? { kind: l.kind } : {}),
    })),
    ...(board.initiativeCategories?.length
      ? { initiativeCategories: board.initiativeCategories.map((category) => ({ ...category })) }
      : {}),
    ...(board.band === 'team' && board.defaultCardTypeId ? { defaultCardTypeId: board.defaultCardTypeId } : {}),
    ...(board.band === 'team' && board.wipEnforcement ? { wipEnforcement: board.wipEnforcement } : {}),
  }
}

/**
 * Mint a template's lanes for a new board: the structure comes across intact, every id is
 * fresh (`uid` is injected so this stays pure), and nothing references the template.
 */
export function lanesFromTemplate(
  template: BoardTemplate,
  boardId: string,
  uid: () => string,
): { flows: BoardFlow[]; lanes: Lane[] } {
  // One flow per template flow, one root each, then the lanes under the root of their own flow —
  // a template with two cards flows becomes a board with two, sharing nothing with the template.
  // The initiatives flow is drawn first, as it is in the template.
  const ordered = templateFlowsInOrder(template)
  const flows: BoardFlow[] = ordered.map((flow) => ({
    id: uid(),
    boardId,
    kind: flow.kind,
    name: flow.name,
    ...(flow.color ? { color: flow.color } : {}),
    ...(flow.icon ? { icon: flow.icon } : {}),
    order: flow.order,
  }))
  const flowIdOf = new Map(ordered.map((flow, i) => [flow.key, flows[i].id]))
  const roots = new Map(
    flows.map((flow) => [flow.id, { id: uid(), boardId, parentId: null, order: 0, name: '', orientation: 'columns' as const, flowId: flow.id }]),
  )
  const idOf = new Map(template.lanes.map((lane) => [lane.key, uid()]))
  return {
    flows,
    lanes: [
      ...roots.values(),
      ...template.lanes.map((l) => ({
        id: idOf.get(l.key)!,
        boardId,
        parentId: l.parentKey === null ? roots.get(flowIdOf.get(l.flowKey)!)!.id : idOf.get(l.parentKey)!,
        order: l.order,
        name: l.name,
        flowId: flowIdOf.get(l.flowKey)!,
        ...(l.orientation ? { orientation: l.orientation } : {}),
        ...(l.stage ? { stage: l.stage } : {}),
        ...(l.wipLimit !== undefined ? { wipLimit: l.wipLimit } : {}),
        ...(l.description ? { description: l.description } : {}),
        ...(l.kind ? { kind: l.kind } : {}),
      })),
    ],
  }
}

/* ------------------------------------------------------------------ *
 * Duplicating a board — its design, not its work
 * ------------------------------------------------------------------ */

/**
 * Deep-copy a board: **both** its lane trees (cards and initiatives, with fresh ids
 * throughout), its settings, and its aggregation links.
 *
 * **Its work is not copied.** Items live in placements, so duplicating them would
 * duplicate the work itself — the same cards on two boards, with two lives. A copy is a
 * design to build on, which is also why it comes back unarchived whatever the original was.
 *
 * Every lane id is fresh and every `parentId` points *within* the copy, so the two boards
 * share nothing and editing one cannot disturb the other.
 */
export function duplicateBoard(
  board: Board,
  lanes: Lane[],
  flows: BoardFlow[],
  uid: () => string,
  name?: string,
): { board: Board; lanes: Lane[]; flows: BoardFlow[] } {
  const idOf = new Map<string, string>()
  const flowIdOf = new Map<string, string>()
  const subtree: Lane[] = []
  // Every flow comes across with its own tree, with fresh ids on both.
  const copiedFlows: BoardFlow[] = flows
    .filter((f) => f.boardId === board.id)
    .sort((a, b) => a.order - b.order)
    .map((flow) => {
      const id = uid()
      flowIdOf.set(flow.id, id)
      return { ...flow, id, boardId: '' }
    })
  for (const flow of flows.filter((f) => f.boardId === board.id)) {
    const root = rootLane(lanes, flow.id)
    if (!root) continue
    const walk = (lane: Lane) => {
      idOf.set(lane.id, uid())
      subtree.push(lane)
      childrenOf(lanes, lane.id).forEach(walk)
    }
    walk(root)
  }

  const { archived: _archived, archivedAt: _archivedAt, ...rest } = board
  const id = uid()
  // The categories come across with the design, with fresh ids: two boards may each have a
  // "Bet", and renaming one must not rename the other. (No item comes across, so nothing has to
  // be remapped.)
  const categoryIds = new Map((board.initiativeCategories ?? []).map((t) => [t.id, uid()] as const))
  // The tags come across with the design, with fresh ids: two boards may each have a
  // "security" tag, and renaming one must not rename the other. (No item comes across, so
  // nothing has to be remapped.)
  const tagIds = new Map((board.tags ?? []).map((t) => [t.id, uid()] as const))
  return {
    board: {
      ...rest,
      id,
      name: name?.trim() || `${board.name} copy`,
      ...(board.labelIds ? { labelIds: [...board.labelIds] } : {}),
      ...(board.linkedWorkflows
        ? { linkedWorkflows: board.linkedWorkflows.map((link) => ({ ...link })) }
        : {}),
      ...(board.initiativeCategories
        ? { initiativeCategories: board.initiativeCategories.map((t) => ({ ...t, id: categoryIds.get(t.id)! })) }
        : {}),
      ...(board.tags ? { tags: board.tags.map((t) => ({ ...t, id: tagIds.get(t.id)! })) } : {}),
      },
    lanes: subtree.map((lane) =>
      withFreshCriterionIds(
        {
          ...lane,
          id: idOf.get(lane.id)!,
          boardId: id,
          flowId: flowIdOf.get(lane.flowId)!,
          parentId: lane.parentId ? idOf.get(lane.parentId) ?? null : null,
        },
        uid,
      ),
    ),
    flows: copiedFlows.map((flow) => ({ ...flow, boardId: id })),
  }
}

/* ------------------------------------------------------------------ *
 * Board aggregation — coordination/strategic boards link other boards
 * ------------------------------------------------------------------ */
/** A board that aggregates other boards rather than rendering work. */
export function isAggregating(board: Board | undefined): boolean {
  return board?.band === 'program' || board?.band === 'portfolio'
}

/** A portfolio board — the strategy lens: objectives and the initiatives that serve them. */
export function isPortfolio(board: Board | undefined): boolean {
  return board?.band === 'portfolio'
}

/**
 * The portfolio board a reader should open to read an objective.
 *
 * Objectives are workspace-wide, so every portfolio board's strategy map reads them. A reader
 * already on a portfolio stays there; from another board the first active portfolio is the way
 * in. When only a retired portfolio remains, it is still named rather than leaving the link dead.
 */
export function portfolioBoardFor(boards: Board[], currentBoardId?: string): Board | undefined {
  const current = boards.find((board) => board.id === currentBoardId)
  if (isPortfolio(current)) return current
  return boards.find((board) => isPortfolio(board) && !board.archived) ?? boards.find((board) => isPortfolio(board))
}

/**
 * The board types a template can describe.
 *
 * A **team** draws its cards flows and the initiatives flow above them; a **program** arranges its
 * initiatives sections and cells. A **portfolio** is not a design: it is its objectives, its
 * coverage and the four typed columns that roll work up, so there is nothing for a template to keep.
 */
export const TEMPLATE_BANDS: BoardBand[] = ['team', 'program']

export function canTemplateBoard(band: BoardBand | undefined): boolean {
  return band === 'team' || band === 'program'
}

/**
 * Whether a board's design is a person's to edit — its lanes split, named, added and removed.
 *
 * A **team** board's cards flows are the team's own, and a **programme** board arranges its
 * initiatives sections by hand, so both are designed. A **portfolio** is not: its shape is its
 * objectives, made in the strategy map, and the sections beneath them are the organisation's
 * standard reading rather than something a team reworks. Edit mode would have nothing to act on
 * there, so it is not offered — and `beginEdit` refuses it, which is what keeps the toolbar, the
 * palette and a `?edit` link from disagreeing.
 */
export function canDesignBoard(board: Board | undefined): boolean {
  return !board?.archived && !isPortfolio(board)
}

/**
 * Whether a new initiative is made *here*.
 *
 * A team board's initiatives are how its cards roll up, and a programme board's are the outcomes it
 * coordinates, so both make them. A **portfolio** does not: it is read for the initiatives that
 * already exist, and **connects** one to an objective in the strategy map. So its toolbar has no
 * **Initiative** button and the palette no **New initiative** verb, and `quickAddInitiative`
 * refuses — the one seam both of them go through.
 */
export function canAddInitiative(board: Board | undefined): boolean {
  return !board?.archived && !isPortfolio(board)
}

/** Every distinct board this one links a workflow from, in link order. */
export function linkedBoardIdsOf(board: Board | undefined): string[] {
  // A portfolio never links workflows; ignore any stale link left in an older copy.
  if (!board || isPortfolio(board)) return []
  return [...new Set((board.linkedWorkflows ?? []).map((link) => link.boardId))]
}

/** Every board beneath this one in the aggregation graph (transitive, deduped). */
export function descendantBoards(boards: Board[], boardId: string): Board[] {
  const out: Board[] = []
  const seen = new Set<string>()
  const stack = [...linkedBoardIdsOf(boards.find((b) => b.id === boardId))]
  while (stack.length) {
    const id = stack.pop()!
    if (seen.has(id)) continue
    seen.add(id)
    const b = boards.find((x) => x.id === id)
    if (b) out.push(b)
    stack.push(...linkedBoardIdsOf(b))
  }
  return out
}

/** Is `candidateId` already an ancestor of `boardId` (or `boardId` itself)? */
export function isAggregationAncestor(boards: Board[], boardId: string, candidateId: string): boolean {
  if (boardId === candidateId) return true
  const seen = new Set<string>()
  const stack = [boardId]
  while (stack.length) {
    const id = stack.pop()!
    if (seen.has(id)) continue
    seen.add(id)
    const parent = boards.find((b) => linkedBoardIdsOf(b).includes(id))
    if (!parent) continue
    if (parent.id === candidateId) return true
    stack.push(parent.id)
  }
  return false
}

/** A board may link another so long as the aggregation graph stays acyclic. */
export function canLinkBoard(boards: Board[], parentId: string, childId: string): boolean {
  return !isAggregationAncestor(boards, parentId, childId)
}

/** The boards that may be linked under `boardId` (excludes itself and its ancestors). */
export function linkableBoards(boards: Board[], boardId: string): Board[] {
  const parent = boards.find((board) => board.id === boardId)
  // Only a program board links workflows; a portfolio reads the initiatives mapped to its objectives.
  if (!parent || isPortfolio(parent)) return []
  // A retired board is not newly linkable; an existing edge to one is kept (see `archived`).
  return activeBoards(boards).filter((b) => canLinkBoard(boards, boardId, b.id))
}

/** The workflows a program board can link from one candidate board. */
export function linkableBoardWorkflows(flows: BoardFlow[], board: Board): BoardFlow[] {
  // A portfolio holds objectives, not initiatives or cards, so it offers no workflow to link.
  if (board.band === 'portfolio') return []
  const initiatives = initiativesFlow(flows, board.id)
  if (board.band !== 'team') return initiatives ? [initiatives] : []
  return [...(initiatives ? [initiatives] : []), ...cardsFlows(flows, board.id)]
}

/** Whether one workflow link is accepted: existing and active board, its flow, no duplicate, no cycle. */
export function canLinkWorkflow(
  boards: Board[],
  flows: BoardFlow[],
  parentId: string,
  boardId: string,
  flowId: string,
): boolean {
  const parent = boards.find((board) => board.id === parentId)
  const source = boards.find((board) => board.id === boardId)
  const flow = flows.find((candidate) => candidate.id === flowId && candidate.boardId === boardId)
  if (!parent || isPortfolio(parent) || !source || isPortfolio(source) || source.archived || !flow) return false
  if (!canLinkBoard(boards, parentId, boardId)) return false
  if (source.band !== 'team' && flow.kind !== 'initiatives') return false
  return !(parent.linkedWorkflows ?? []).some((link) => link.boardId === boardId && link.flowId === flowId)
}

/** Every linkable `{ board, flow }` pair for a board, excluding workflows already linked. */
export function linkableWorkflows(
  boards: Board[],
  flows: BoardFlow[],
  parentId: string,
): Array<{ board: Board; flow: BoardFlow }> {
  const parent = boards.find((board) => board.id === parentId)
  if (!parent || isPortfolio(parent)) return []
  const linked = new Set((parent.linkedWorkflows ?? []).map((link) => `${link.boardId}:${link.flowId}`))
  const pairs: Array<{ board: Board; flow: BoardFlow }> = []
  for (const board of linkableBoards(boards, parentId)) {
    for (const flow of linkableBoardWorkflows(flows, board)) {
      if (!linked.has(`${board.id}:${flow.id}`)) pairs.push({ board, flow })
    }
  }
  return pairs
}

/** Whether a list of workflow links has one duplicate pair or impossible target. */
export function validWorkflowLinks(
  boards: Board[],
  flows: BoardFlow[],
  links: readonly BoardWorkflowLink[],
): boolean {
  const seen = new Set<string>()
  for (const link of links) {
    const key = `${link.boardId}:${link.flowId}`
    if (seen.has(key)) return false
    const board = boards.find((b) => b.id === link.boardId)
    const flow = flows.find((f) => f.id === link.flowId && f.boardId === link.boardId)
    if (!board || !flow || board.band === 'portfolio') return false
    if (board.band !== 'team' && flow.kind !== 'initiatives') return false
    seen.add(key)
  }
  return true
}

/* ------------------------------------------------------------------ *
 * Which initiatives serve an objective — the only place OKRs attach
 * ------------------------------------------------------------------ */

/**
 * Whether an initiative can serve an objective: it is an Initiative, and it is a **root** — one
 * with no decomposition parent.
 *
 * That is the rule that keeps progress honest. The decomposition is a single-parent forest, so the
 * subtrees of two roots never overlap: mapping only roots makes an objective's completeness a
 * partition of the work, each leaf counting toward at most one objective, and a mapped initiative's
 * percentage is exactly its own rollup — the card and the map cannot disagree.
 *
 * A nested initiative is already part of the outcome above it. Linking it separately would either
 * double-count that work (its parent is mapped too) or leave the parent's card and the objective
 * reading different numbers (the work was counted elsewhere). So the link names the outcome, and a
 * card is never mapped at all — it inherits its initiative's objective through the tree.
 */
export function canServeObjective(item: Item | undefined, graph: Graph, issueTypes: IssueType[]): boolean {
  if (!item || item.archived || !isInitiativeItem(item, issueTypes)) return false
  return decompositionParent(item.id, graph.edges) === undefined
}

/**
 * Every initiative that can serve an objective — the candidates a portfolio's strategy map and the
 * Objectives view offer, wherever the board that carries them sits.
 */
export function objectiveInitiatives(graph: Graph, issueTypes: IssueType[]): Item[] {
  // One pass over the edges rather than one `decompositionParent` walk per item: this list is read
  // on every render of a portfolio surface, and a workspace of thousands of items pays for it.
  const parented = new Set(
    graph.edges.filter((edge) => edge.kind === 'decomposition').map((edge) => edge.to),
  )
  return graph.items
    .filter((item) => !item.archived && !parented.has(item.id) && isInitiativeItem(item, issueTypes))
    .sort((a, b) => a.title.localeCompare(b.title))
}

/**
 * The initiatives a **portfolio** board is read for.
 *
 * A team or programme board's population is its own initiatives flow (`boardInitiatives`). A
 * portfolio holds no work or workflow links of its own: its surface is the initiatives mapped to
 * its objectives, wherever those initiatives live. Nothing is read through a board link.
 */
export function portfolioInitiatives(graph: Graph, issueTypes: IssueType[]): Item[] {
  const mapped = new Set(graph.edges.filter((edge) => edge.kind === 'attribution').map((edge) => edge.to))
  return objectiveInitiatives(graph, issueTypes).filter((item) => mapped.has(item.id))
}

/**
 * Where an initiative sits in a board's initiatives flow. The **section** is derived —
 * the typed column whose stage matches the initiative's rollup bucket — so an
 * initiative can never claim a stage its work doesn't have. The **cell** within that
 * section is the user's arrangement: the one its placement names, falling back to the
 * section's first cell when that placement is stale (the work below moved the rollup
 * on) or missing. Arrangement self-heals; it never overrides the truth.
 */
export function initiativeCellOf(
  itemId: string,
  boardId: string,
  graph: Graph,
  flows: BoardFlow[],
  known?: { bucket?: RollupBucket; placement?: Placement },
): { sectionId: string; cellId: string } | undefined {
  const flow = initiativesFlow(flows, boardId)
  const root = flow ? rootLane(graph.lanes, flow.id) : undefined
  if (!root) return undefined
  const bucket = known?.bucket ?? rollupOf(itemId, graph).bucket
  const section = childrenOf(graph.lanes, root.id).find((l) => l.stage === bucket)
  if (!section) return undefined
  const cells = leavesUnder(graph.lanes, section.id)
  const placement = known?.placement ?? graph.placements.find((p) => p.itemId === itemId && p.boardId === boardId)
  const cellId = placement && cells.some((c) => c.id === placement.laneId) ? placement.laneId : cells[0]?.id
  return cellId ? { sectionId: section.id, cellId } : undefined
}

/**
 * A section's initiatives, cell by cell — what the initiatives flow draws.
 *
 * The section is derived and the cell is arranged, so the two can disagree: the work below
 * moves the rollup into another section while the placement still names a cell of the old one.
 * That stale placement is not an error to repair — it is where the initiative was *last*
 * arranged, and if the work moves back it reads correctly again — but while the rollup
 * disagrees it cannot be honoured, so the initiative reads in the cell `initiativeCellOf`
 * falls back to. It goes last in that cell's rank: nothing arranged it there, so it does not
 * displace what a person put in order.
 *
 * Reading the placement instead was the bug: the initiative belonged to the section by rollup,
 * no cell of that section held its placement, and every cell filtered by placement — so moving
 * a card to Not Started made its parent initiative vanish from the flow altogether rather than
 * roll up into Not Started.
 */
export function initiativeRanks(
  graph: Graph,
  boardId: string,
  sectionId: string,
  /** The board's initiatives — exactly the set the surface shows, from `boardInitiatives`. */
  initiatives: Item[],
  flows: BoardFlow[],
  model?: BoardModel,
): Map<string, Item[]> {
  const cells = leavesUnder(graph.lanes, sectionId)
  const byCell = new Map<string, Item[]>(cells.map((c) => [c.id, []]))
  const itemsById = model?.itemsById ?? new Map(graph.items.map((i) => [i.id, i]))
  const placementByItem = new Map<string, Placement>()
  for (const p of graph.placements) {
    if (p.boardId === boardId && !placementByItem.has(p.itemId)) placementByItem.set(p.itemId, p)
  }
  const here = new Map<string, string | undefined>()
  for (const i of initiatives) {
    const placement = placementByItem.get(i.id)
    const at = initiativeCellOf(i.id, boardId, graph, flows, {
      ...(model ? { bucket: model.rollup.get(i.id)?.bucket } : {}),
      ...(placement ? { placement } : {}),
    })
    if (at?.sectionId === sectionId) here.set(i.id, at.cellId)
  }
  // Group placements by lane once, keeping each lane's own order as `placementsInOrder` does
  // before applying ranks, so an unranked placement keeps its arrival order without rescanning
  // the whole placements array for every cell of every section.
  const byLane = new Map<string, Array<{ p: Placement; i: number }>>()
  for (const p of graph.placements) {
    const list = byLane.get(p.laneId)
    if (list) list.push({ p, i: list.length })
    else byLane.set(p.laneId, [{ p, i: 0 }])
  }
  for (const cell of cells) {
    const all = byLane.get(cell.id)
    if (!all) continue
    const ordered = all.filter(({ p }) => here.has(p.itemId))
    ordered.sort((a, b) => (a.p.rank ?? a.i) - (b.p.rank ?? b.i))
    for (const { p: pl } of ordered) {
      const item = itemsById.get(pl.itemId)
      if (item) byCell.get(cell.id)!.push(item)
    }
  }
  const arranged = new Set([...byCell.values()].flat().map((i) => i.id))
  for (const i of initiatives) {
    if (!here.has(i.id) || arranged.has(i.id)) continue
    const cellId = here.get(i.id)
    const rank = cellId ? byCell.get(cellId) : undefined
    if (rank) rank.push(i)
  }
  return byCell
}

/**
 * The reserved Initiative type id (identified by name). Initiative is reserved for
 * the Initiatives workflow and is never offered as a card type.
 */
export function initiativeTypeId(types: IssueType[]): string | undefined {
  return types.find((t) => t.name === 'Initiative')?.id
}

/** Is this item the reserved Initiative type? */
export function isInitiativeItem(item: Item | undefined, types: IssueType[]): boolean {
  const id = initiativeTypeId(types)
  return Boolean(id && item?.typeId === id)
}

/**
 * Why an item cannot take a parent. `serves_objective` is the one a person is most likely to meet:
 * an initiative mapped to an objective has to stay a root, or its leaves would count under two
 * outcomes and its own rollup would disagree with the objective's percentage.
 */
export type ParentRefusal = 'missing' | 'archived' | 'discovery' | 'serves_objective' | 'self' | 'not_initiative' | 'cycle'

/**
 * Why `childId` may not roll up to `parentId`, or `undefined` when it may.
 *
 * `parentId` null asks whether the item may have **any** parent. That is the question the drawer
 * asks when it explains an empty picker: the answer can be about the child itself (it is mapped to
 * an objective), not about a candidate.
 *
 * One rule for the store, the drawer, the card menu and the drop preview, so a target that lights
 * up is a target the write accepts.
 */
export function parentRefusal(
  childId: string,
  parentId: string | null,
  graph: Graph,
  issueTypes: IssueType[],
): ParentRefusal | undefined {
  const child = graph.items.find((i) => i.id === childId)
  if (!child) return 'missing'
  // A filed-away item is read-only and off the board; it is not a parent to roll work up to, and
  // it cannot be given one either. Existing hierarchy stays — only a new link is refused.
  if (child.archived) return 'archived'
  // Discovery options stay pre-commitment: organized by type and tags, with no parent — and no
  // option may be chosen as another item's parent either.
  if (inDiscovery(childId, graph)) return 'discovery'
  if (graph.edges.some((edge) => edge.kind === 'attribution' && edge.to === childId)) return 'serves_objective'
  if (parentId === null) return undefined
  if (childId === parentId) return 'self'
  const parent = graph.items.find((i) => i.id === parentId)
  if (!parent) return 'missing'
  if (parent.archived) return 'archived'
  if (inDiscovery(parentId, graph)) return 'discovery'
  if (!isInitiativeItem(parent, issueTypes)) return 'not_initiative'
  if (descendants(childId, graph).includes(parentId)) return 'cycle'
  return undefined
}

/** Would `setParent` accept this? Shorthand for the shared rule above. */
export function canSetParent(childId: string, parentId: string, graph: Graph, issueTypes: IssueType[]): boolean {
  return parentRefusal(childId, parentId, graph, issueTypes) === undefined
}

/**
 * The built-in type that means “no type”.
 *
 * It is a real issue type rather than an absence — unlike a category, which uses `undefined` — because
 * an item's type is required in the model and is what tells a card from an initiative. It is always
 * offered, and it is never renamed or removed: the settings screen shows it as built-in.
 */
export const NONE_TYPE_ID = 't-none'
export const NONE_TYPE: IssueType = { id: NONE_TYPE_ID, name: 'None', color: '#64748b' }

/** Types the system owns: never offered as a retype target, never retyped out of. */
export function isReservedType(typeId: string | undefined, types: IssueType[]): boolean {
  const t = types.find((x) => x.id === typeId)
  return t?.name === 'Initiative' || t?.name === 'Sub-task'
}

/**
 * Whether an item's type may be changed at all.
 *
 * The Initiative type is **reserved**: it is not a card type, it is what makes an item an
 * initiative, and the initiatives workflow reads it. So an initiative cannot be retyped
 * into a card type, and no card can be retyped into an initiative. Refused, never
 * corrected — an item silently changing category would be worse than the action failing.
 */
export function canRetype(item: Item, nextTypeId: string, types: IssueType[]): boolean {
  return !isReservedType(item.typeId, types) && !isReservedType(nextTypeId, types)
}

/** Types selectable for a card — everything except the reserved Initiative type. */
/**
 * The types a card can be given. Two are reserved and never offered: `Initiative` belongs
 * to the initiatives workflow, and `Sub-task` is what a decomposition child is rather
 * than something you choose.
 */
export function cardTypes(types: IssueType[]): IssueType[] {
  // None is the absence of a type rather than one of the labels, so it always leads the list.
  // The sort is stable, so the workspace's own order is kept below it.
  return types
    .filter((t) => t.name !== 'Initiative' && t.name !== 'Sub-task')
    .sort((a, b) => (a.id === NONE_TYPE_ID ? -1 : b.id === NONE_TYPE_ID ? 1 : 0))
}

/** The default card type: the first real card type, and None only when there is nothing else. */
export function defaultCardTypeId(types: IssueType[]): string | undefined {
  const cards = cardTypes(types)
  return cards.find((t) => t.id !== NONE_TYPE_ID)?.id ?? cards[0]?.id ?? types[0]?.id
}

/**
 * Where a card lands on a board: the cell the board named, or the first one it has.
 *
 * The fallback is the point of this being a function. A named cell can be deleted, or split
 * into cells that did not exist when it was named, and a board that has lost its answer should
 * still take a card rather than refuse one.
 */
export function defaultDropLane(
  board: Board | undefined,
  flows: BoardFlow[],
  lanes: Lane[],
  boardId: string,
): Lane | undefined {
  const leaves = cardsFlows(flows, boardId).flatMap((flow) => leafLanes(lanes, flow.id))
  return leaves.find((l) => l.id === board?.defaultDropLaneId) ?? leaves[0]
}

/**
 * The type a new card gets on a board: the board's own choice, or the first card type.
 *
 * There is no per-board subset of types to check against any more. A card type is a
 * workspace-wide label, so every board offers all of them, and the only choice left is which
 * one a new card starts as.
 */
export function boardCardTypeId(board: Board | undefined, types: IssueType[]): string | undefined {
  const configured = board?.defaultCardTypeId
  if (configured && cardTypes(types).some((t) => t.id === configured)) return configured
  return defaultCardTypeId(types)
}

/**
 * Search lives in its own module — it reads the title, the description and the notes, and has
 * nothing to do with a board's design. Re-exported here so the callers that have always found it
 * beside the board rules keep one import.
 */
export { searchItems } from './search'
