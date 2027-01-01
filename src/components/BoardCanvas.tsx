import { useCallback, useEffect, useMemo, useRef } from 'react'
import { DragLayer } from './DragLayer'
import { insertionIndex } from '@/lib/dropIndex'
import { parentTargetUnder } from '@/lib/dropTarget'
import type { Graph } from '@/domain/derive'
import { boardCardTypeId, canSetParent, NONE_TYPE_ID } from '@/domain/board'
import { exitCriteriaMoveBlock } from '@/domain/exitCriteria'
import { detailFor, type BoardDetail } from '@/domain/boardDetail'
import { cardGroupingFor, cardSortFor, type CardGrouping, type CardSort } from '@/domain/boardView'
import { placementsInOrder, rootLane } from '@/domain/lanes'
import { kindOf } from '@/domain/flows'
import { ageDays, initiativeScope } from '@/domain/filters'
import { useCardLift } from '@/lib/useCardLift'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { usePanScroll } from '@/lib/usePanScroll'
import { useFreshIds } from '@/lib/useFreshIds'
import { useDrag } from '@/lib/drag'
import { buildBoardModel } from '@/domain/boardModel'
import type { Item, Placement } from '@/domain/types'
import { COARSE_QUERY, matches } from '@/lib/viewport'
import { countInLane, LaneBox, PAGED_SCROLL, type Ctx } from './board/LaneBox'
import { FlowStrip } from './board/ColumnStrip'
import { FlowScrollHint } from './board/FlowScrollHint'
import { stripColumns } from '@/domain/columnStrip'


export interface BoardCanvasProps {
  boardId: string
  /**
   * The cards flow this canvas draws. Required: a board may carry several, and a canvas that
   * picked one for itself would hide the rest behind a default nobody chose.
   */
  flowId: string
  /** Read-only bands (management view) set this false. */
  interactive: boolean
  /** The board whose detail dial decides how much of a linked band to draw. Defaults to boardId. */
  viewedBoardId?: string
  /**
   * The move seam: a change of lane goes through it, so a board's WIP policy can intercept. It
   * answers whether the card is now in that lane — `false` when the policy refused the move or
   * held it for a reason — and a caller with a position to write must then write nothing.
   * `index` is the place the gesture offered, for a policy that holds the move.
   */
  onMove?: (itemId: string, boardId: string, laneId: string, index?: number) => boolean
}

/**
 * A lane header row: the name truly centred, with the edge controls pinned left and right.
 * The side columns are `1fr` each and the middle sizes to the name, so the centring holds
 * whether or not a lane has a collapse control, a WIP count or a policy icon.
 */
export function BoardCanvas({ boardId, flowId, interactive, onMove, viewedBoardId }: BoardCanvasProps) {
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  const boards = useStore((s) => s.boards)
  const issueTypes = useStore((s) => s.issueTypes)
  const users = useStore((s) => s.users)
  const filters = useStore((s) => s.filters)
  const filterDisplay = useStore((s) => s.filterDisplay)
  const boundaryId = useStore((s) => s.boundaryId)
  const toggleBoundary = useStore((s) => s.toggleBoundary)
  const multiSelect = useStore((s) => s.multiSelect)
  const toggleMultiSelect = useStore((s) => s.toggleMultiSelect)
  const selectedItemId = useStore((s) => s.selectedItemId)
  const connectionScopeId = useStore((s) => s.connectionScopeId)
  const boardDetail = useStore((s) => s.boardDetail)
  const boardSort = useStore((s) => s.boardSort)
  const boardGrouping = useStore((s) => s.boardGrouping)
  const storeEdit = useStore((s) => s.editMode)
  const openItem = useStore((s) => s.openItem)
  const openItemDependencies = useStore((s) => s.openItemDependencies)
  const splitLane = useStore((s) => s.splitLane)
  const addLane = useStore((s) => s.addLane)
  const insertLaneAfter = useStore((s) => s.insertLaneAfter)
  const duplicateLane = useStore((s) => s.duplicateLane)
  const toggleCollapse = useStore((s) => s.toggleCollapse)
  const collapsedLanes = useStore((s) => s.collapsedLanes)
  const moveLane = useStore((s) => s.moveLane)
  const setLaneOrientation = useStore((s) => s.setLaneOrientation)
  const setLaneWip = useStore((s) => s.setLaneWip)
  const setLaneKind = useStore((s) => s.setLaneKind)
  const setLaneDescription = useStore((s) => s.setLaneDescription)
  const setLaneExitCriteria = useStore((s) => s.setLaneExitCriteria)
  const toggleCriterionCheck = useStore((s) => s.toggleCriterionCheck)
  const removeLane = useStore((s) => s.removeLane)
  const renameLane = useStore((s) => s.renameLane)
  const addCard = useStore((s) => s.addCard)
  const moveCardToIndex = useStore((s) => s.moveCardToIndex)
  const moveCardsToLane = useStore((s) => s.moveCardsToLane)
  const parentPickId = useStore((s) => s.parentPickId)
  const childPickId = useStore((s) => s.childPickId)
  const setParent = useStore((s) => s.setParent)
  const cancelParentPick = useStore((s) => s.cancelParentPick)
  const cancelChildPick = useStore((s) => s.cancelChildPick)
  const dropTargetId = useDrag((s) => s.dropTargetId)
  const setDropTarget = useDrag((s) => s.setDropTarget)
  // The card in the air and the gap it would land in, shared with every other canvas on the board:
  // a card can be dragged from one cards flow into another, and the shadow must appear in the
  // tree it would land in — which is not the tree that began the gesture.
  const dragPreview = useDrag((s) => s.dragPreview)
  const setDragPreview = useDrag((s) => s.setDragPreview)

  const graph: Graph = { items, edges, links, placements, lanes }
  // One pass over the workspace arrays; every card below reads a map instead of scanning them.
  const model = useMemo(() => buildBoardModel(graph), [items, edges, links, placements, lanes])
  const root = rootLane(lanes, flowId)
  const boardName = boards.find((b) => b.id === boardId)?.name
  const flowName = flows.find((f) => f.id === flowId)?.name
  const discovery = kindOf(flows, flowId) === 'discovery'
  const editMode = storeEdit && interactive
  // Designing a board needs the full card: a Mini tile has no fields to compare across a split.
  // The chosen level is untouched and returns when design mode ends.
  const detail: BoardDetail = editMode ? 'full' : detailFor(boardDetail, viewedBoardId ?? boardId)
  const sort: CardSort = cardSortFor(boardSort, viewedBoardId ?? boardId)
  const grouping: CardGrouping = cardGroupingFor(boardGrouping, viewedBoardId ?? boardId)
  const rowRef = useRef<HTMLDivElement>(null)
  // The row of columns when the gesture began. A lift takes its card out of the lane and the gap
  // only appears under the pointer, so the tallest column can shrink mid-drag. Hold that row —
  // not the outer workflow — because the columns stretching with it is what keeps the drop area
  // where the reader is aiming; the workflow's height follows the row.
  const laneGridRef = useRef<HTMLDivElement>(null)
  const dragStartHeight = useRef<number | null>(null)
  // Each column's width at the same moment. A column is as wide as its widest card, so taking
  // that card out would narrow it and widen its neighbours mid-drag.
  const dragStartWidths = useRef<Record<string, number> | null>(null)
  // Drag empty workflow space to move the board. See usePanScroll.
  const pan = usePanScroll<HTMLDivElement>()
  const openCardMenu = useStore((s) => s.openCardMenu)
  // A card menu opened from a linked band acts on that band's source board, not the host board.
  const openMenuForBoard = useCallback(
    (itemId: string, x: number, y: number) => openCardMenu(itemId, x, y, boardId),
    [openCardMenu, boardId],
  )

  // The board's placements in their lanes' own order: a fact about the data, so it is found when
  // the data changes rather than on every selection, drag or hover. Each lane uses
  // `placementsInOrder` so an unranked placement keeps its arrival slot — a new option ranked
  // after it lands at the bottom instead of sorting ahead of every unranked seed card.
  const boardPlacements = useMemo(() => {
    const byLane = new Map<string, Placement[]>()
    for (const placement of placements) {
      if (placement.boardId !== boardId) continue
      const lane = byLane.get(placement.laneId)
      if (lane) lane.push(placement)
      else byLane.set(placement.laneId, [placement])
    }
    return [...byLane.entries()].flatMap(([laneId, list]) => placementsInOrder(list, laneId))
  }, [placements, boardId])
  const initiativeTypeId = useMemo(() => issueTypes.find((t) => t.name === 'Initiative')?.id, [issueTypes])
  const isInitiative = useCallback((typeId: string) => typeId === initiativeTypeId, [initiativeTypeId])

  // The cards workflow shows the team's cards (non-initiative items) in their lanes.
  // The board's initiatives are surfaced separately in the "Initiatives workflow" on top.
  // A focus narrows this to one initiative's work — the lens is a filter here, not a tint.
  // The cards workflow shows the team's cards (non-initiative items) in their lanes.
  // The board's initiatives are surfaced separately in the "Initiatives workflow" on top.
  const boardItems = useMemo(
    () =>
      boardPlacements
        .map((p) => model.itemsById.get(p.itemId))
        .filter((i): i is Item => Boolean(i))
        .filter((i) => !isInitiative(i.typeId) && !i.archived),
    [boardPlacements, model, isInitiative],
  )
  const arrivedItemId = useStore((s) => s.arrivedItemId)
  const doneItemIds = useMemo(
    () => boardItems.filter((item) => model.rollup.get(item.id)?.bucket === 'done').map((item) => item.id),
    [boardItems, model],
  )
  const justDoneIds = useFreshIds(doneItemIds, 400, `${boardId}:${flowId}`)

  const effectiveLane = useMemo(() => {
    const map = new Map<string, string>()
    for (const p of boardPlacements) map.set(p.itemId, p.laneId)
    return map
  }, [boardPlacements])

  // The card in the air, and the single gap it would land in. The gesture itself is shared with
  // the initiatives workflow; only where the card lands is this surface's own.
  //
  // Read through a ref, so the function itself never changes identity: a card that is memoized
  // (see `Card`) keeps the callback it was first given, and it must not be a stale one. The
  // lane map is the part that moves, so the ref carries it.
  const dragRef = useRef({ onMove, boardId, moveCardToIndex, effectiveLane })
  dragRef.current = { onMove, boardId, moveCardToIndex, effectiveLane }
  const dropCardAt = useCallback((itemId: string, laneId: string, index: number) => {
    // Changing lane goes through the move seam once — that is the path a board's WIP policy
    // intercepts, and it can decline: `block` refuses the move outright, `justify` holds it until
    // a reason arrives. The seam lands the card at the offered position in the same write, so a
    // cross-lane drop is one store change and one render. Staying in the lane is a plain reorder.
    const { onMove: move, boardId: board, moveCardToIndex: place, effectiveLane: lanes } = dragRef.current
    if (lanes.get(itemId) !== laneId) {
      move?.(itemId, board, laneId, index)
      return
    }
    place(itemId, board, laneId, index)
  }, [])

  /**
   * The lane under the pointer, and the gap in it the card would land in.
   *
   * The gap is drawn among the cards that are *left* — `DropColumn` takes the card in the air out
   * of the lane — and `placeCard` reads the position in that same list. So the card in the air is
   * taken out here too. On the move that begins a lift it is still in the DOM, and counting it put
   * the gap one slot too low: lifting the top card left the card below at the top and showed the
   * shadow in the second slot, as if the gesture had already moved a place.
   */
  const gapUnder = (draggedIds: ReadonlySet<string>, x: number, y: number, dense: boolean) => {
    const element = document.elementFromPoint(x, y)
    let lane = element?.closest<HTMLElement>('[data-lane-id]') ?? null
    // A split container header is a group label, not a drop target. It must not fall through to
    // the nearest leaf cell either: the pointer is over the group, so no gap is offered.
    if (!lane && element?.closest('[data-lane-group]')) return null
    if (!lane) {
      // A release just below the last card lands past the lane's own box, and 'put it at the
      // end' is the commonest gesture of all — so take the nearest lane in the same column.
      let best: { el: HTMLElement; distance: number } | null = null
      for (const el of document.querySelectorAll<HTMLElement>('[data-lane-id]')) {
        const r = el.getBoundingClientRect()
        if (x < r.left || x > r.right) continue
        const distance = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0
        if (distance <= 48 && (!best || distance < best.distance)) best = { el, distance }
      }
      lane = best?.el ?? null
    }
    const laneId = lane?.dataset.laneId
    if (!lane || !laneId) return null
    const cards = [...lane.querySelectorAll<HTMLElement>('[data-card-id]')].filter(
      (el) => !draggedIds.has(el.dataset.cardId ?? ''),
    )
    return { laneId, index: insertionIndex(cards, x, y, dense) }
  }

  /**
   * What a gesture from this card is carrying.
   *
   * A card on its own is one card. A card inside a multi-select group is the whole group, with
   * the card actually lifted first so it lands at the gap and the rest follow it.
   */
  const dragGroup = (itemId: string): string[] => {
    const selection = useStore.getState().multiSelect
    return selection.length > 1 && selection.includes(itemId) ? selection : [itemId]
  }

  const { lift, start: startLift, justDragged } = useCardLift({
    // The lifted card's id and height arrive from the gesture itself. `gapUnder` reads the DOM, so
    // it never needed the id — but the parameters are the shape now, so no caller is tempted to
    // read `lift` through a closure that predates the lift.
    onMove: (itemId, x, y, height) => {
      // An initiative card under the pointer takes the drop, and the lane gives way to it: one
      // gesture, one meaning. The lane's gap is cleared so the two can never both be showing.
      const parent = parentTargetUnder(x, y, itemId, graph, issueTypes)
      const group = parent ? [itemId] : dragGroup(itemId)
      const gap = parent ? null : gapUnder(new Set(group), x, y, detail === 'mini')
      const refusal = gap ? exitCriteriaMoveBlock(items, placements, lanes, boardId, group, gap.laneId) : undefined
      setDropTarget(parent)
      setDragPreview({
        itemId,
        height,
        laneId: gap?.laneId ?? null,
        index: gap?.index ?? null,
        ...(refusal ? { refusal: refusal.message } : {}),
      })
    },
    onDrop: (itemId, x, y) => {
      setDragPreview(null)
      setDropTarget(null)
      const parent = parentTargetUnder(x, y, itemId, graph, issueTypes)
      if (parent) {
        // A hierarchy edit, not a move: the card stays in the lane it was in, and a group drag
        // stays a card drag on the one card that was grabbed.
        setParent(itemId, parent)
        return
      }
      const group = dragGroup(itemId)
      const gap = gapUnder(new Set(group), x, y, detail === 'mini')
      if (!gap) return
      if (group.length > 1) {
        // The group lands as a block, the grabbed card first. The gap already counts the cards
        // that are staying, so the index is the block's own starting place.
        moveCardsToLane([itemId, ...group.filter((id) => id !== itemId)], gap.laneId, gap.index, boardId)
        return
      }
      dropCardAt(itemId, gap.laneId, gap.index)
    },
    // A card held by touch and let go where it lifted asks for its menu: the long press a finger
    // has instead of a right click.
    onHoldRelease: (itemId, x, y) => openMenuForBoard(itemId, x, y),
  })
  const lifting = lift !== null
  // Measure before the lift's first render, while the card is still in its lane.
  const beginLift = (event: React.PointerEvent, itemId: string) => {
    const grid = laneGridRef.current
    dragStartHeight.current = grid?.getBoundingClientRect().height ?? null
    dragStartWidths.current = grid
      ? Object.fromEntries(
          [...grid.querySelectorAll<HTMLElement>('[data-lane-col]')].map((el) => [
            el.dataset.laneCol ?? '',
            el.getBoundingClientRect().width,
          ]),
        )
      : null
    startLift(event, itemId)
  }

  // A gesture that ends without a drop — a pointercancel, a lost pointer — leaves no shadow
  // behind: the preview belongs to the gesture, and this is the only canvas that can see its end.
  useEffect(() => {
    if (!lift) setDragPreview(null)
  }, [lift, setDragPreview])

  const boardPlacement = useMemo(() => {
    const map = new Map<string, Placement>()
    for (const placement of placements) {
      if (placement.boardId === boardId && !map.has(placement.itemId)) map.set(placement.itemId, placement)
    }
    return map
  }, [placements, boardId])
  const ctx: Ctx = {
    lanes, items, issueTypes, graph, users, boards, editMode, detail, filters, filterDisplay, boundaryId, boardId, multiSelect, connectionScopeId, toggleMultiSelect, toggleCriterionCheck, selectedItemId, boardItems, arrivedItemId, justDoneIds, effectiveLane,
    sort, grouping,
    model,
    ageOf: (itemId) => ageDays(boardPlacement.get(itemId)),
    initiativeScope: initiativeScope(filters, graph),
    interactive,
    cardsFlow: kindOf(flows, flowId) === 'cards',
    discovery,
    parentPickId,
    childPickId,
    drag: {
      // The card in the air may be over another canvas, which has no `lift` of its own: the shared
      // preview is what tells it a card is coming and where it would land.
      itemId: lift?.itemId ?? dragPreview?.itemId ?? null,
      laneId: dragPreview?.laneId ?? null,
      index: dragPreview?.index ?? null,
      refusal: dragPreview?.refusal ?? null,
      height: dragPreview?.height ?? lift?.height ?? null,
      dropTargetId: lifting ? dropTargetId : null,
      groupIds:
        (lift?.itemId ?? dragPreview?.itemId) &&
        multiSelect.length > 1 &&
        multiSelect.includes((lift?.itemId ?? dragPreview?.itemId)!) &&
        !dropTargetId
          ? multiSelect
          : (lift?.itemId ?? dragPreview?.itemId)
            ? [(lift?.itemId ?? dragPreview?.itemId)!]
            : [],
      start: beginLift,
    },
    openCard: (itemId) => {
      if (justDragged.current) return
      // Read at click time: a memoized card can hold the callback it was first given, and the
      // pick mode may have started since. The store's current answer decides, not the render's.
      const { parentPickId: parentPick, childPickId: childPick } = useStore.getState()
      // While a card is waiting for a parent, a click names one. Anything that is not an
      // initiative is not a choice, so the mode stays open rather than closing on a misclick —
      // and the store would refuse it anyway, which is the rule doing its job.
      // Naming a card for an initiative: the choices here are the cards, so anything that is
      // an initiative is not one.
      if (childPick) {
        const picked = items.find((i) => i.id === itemId)
        // A card already under this initiative is the edge that is already there; a press on it
        // changes nothing, so it must not end the pick either.
        if (
          picked &&
          !isInitiative(picked.typeId) &&
          model.parentOf.get(itemId) !== childPick &&
          canSetParent(itemId, childPick, graph, issueTypes)
        ) {
          setParent(itemId, childPick)
          cancelChildPick()
        }
        return
      }
      if (parentPick) {
        const picked = items.find((i) => i.id === itemId)
        if (picked && isInitiative(picked.typeId) && canSetParent(parentPick, itemId, graph, issueTypes)) {
          setParent(parentPick, itemId)
          cancelParentPick()
        }
        return
      }
      // While a selection is being made by touch, a tap is how a card joins it or leaves it: a
      // finger has no Shift. A mouse keeps opening the card, as it always has.
      if (useStore.getState().multiSelect.length > 0 && matches(COARSE_QUERY)) {
        toggleMultiSelect(itemId)
        return
      }
      openItem(itemId, boardId)
    },
    openItem, splitLane, addLane, insertLaneAfter, duplicateLane, toggleCollapse, collapsedLanes, moveLane, setLaneOrientation, setLaneWip, setLaneKind, setLaneDescription, setLaneExitCriteria, removeLane, renameLane,
    openDependencies: openItemDependencies,
    openLink: (itemId) => openItem(itemId),
    onAddCard: (laneId) => {
      if (discovery) {
        addCard({ boardId, typeId: NONE_TYPE_ID, laneId, title: 'New option' })
        return
      }
      const typeId = boardCardTypeId(boards.find((b) => b.id === boardId), issueTypes)
      if (typeId) addCard({ boardId, typeId, laneId, title: 'New card' })
    },
    openCardMenu: openMenuForBoard,
  }

  const canvas = (
    <div
      ref={rowRef}
      data-workflow="cards"
      data-flow={flowId}
      data-drop-refusal={dragPreview?.refusal ? '' : undefined}
      className="relative flex min-h-0 flex-1"
    >
      <div
        ref={pan.ref}
        {...pan.handlers}
        // A press anywhere that is not the boundary card itself ends its focus mode — clicking
        // off it is how a reader says "I am done with that". A press on a card also opens that
        // card, which `openItem` treats as the next focus; this is the case where nothing was
        // clicked but the ground.
        onPointerDown={(event) => {
          if (boundaryId && !(event.target as HTMLElement).closest?.('[data-boundary-card]')) {
            toggleBoundary(boundaryId)
          }
          pan.handlers.onPointerDown(event)
        }}
        // Every flow scrolls sideways on its own; on a handheld screen it pages one column at a
        // time (see `PAGED_SCROLL`), and the strip in its header reads where it rests.
        data-flow-scroll={flowId}
        className={cn(
          'min-h-0 flex-1 overflow-auto py-1',
          detail === 'mini'
            ? 'handheld:-mx-2 handheld:px-2'
            : cn(
                PAGED_SCROLL,
                // A flow drawn as swimlanes pages its columns to the right of the rows' rail.
                'handheld:overflow-y-hidden handheld:has-[[data-swimlane-root]]:scroll-pl-[calc(2rem+var(--spacing-board-gap))]',
              ),
          // Empty space keeps the ordinary pointer until a drag is actually under way.
          pan.panning || lifting
            ? dragPreview?.refusal
              ? 'cursor-not-allowed select-none'
              : 'cursor-grabbing select-none'
            : undefined,
          // While a card is in the air the cards underneath are scenery, not targets: they
          // must not light up, offer their menu, or show a pointer cursor as the card passes
          // over them. Taking away their pointer events does all three at once, and it leaves
          // the lane as the thing under the pointer — which is what the drop is looking for.
          lifting && '[&_[data-card-id]]:pointer-events-none',
        )}
      >
        {/* The lane tree, as a tree. Every lane is one item of it, at its own level, and a
            container says whether it is open — so the shape a sighted reader gets from the
            nesting is the shape a screen reader gets from the structure. */}
        <p id={`card-help-${flowId ?? 'cards'}`} className="sr-only">
          Each card is a focusable card. Press Enter to open it; press Shift+F10 for its actions.
        </p>
        <div
          role="tree"
          aria-label={boardName ? `${boardName} — ${flowName ?? 'cards'} lanes` : 'Lanes'}
          aria-describedby={`card-help-${flowId ?? 'cards'}`}
          // No floor of its own: a column's header and its cell's floor are the flow's height, so
          // a flow of tiles is as short as its tiles.
          className="w-full min-w-min"
        >
          {root ? (
            <LaneBox
              lane={root}
              ctx={ctx}
              isRoot
              gridRef={laneGridRef}
              holdHeight={lifting ? dragStartHeight.current : null}
              holdWidths={lifting ? dragStartWidths.current : null}
            />
          ) : (
            <p className="text-meta text-slate-600">This board has no lanes.</p>
          )}
        </div>
      </div>
      <FlowScrollHint scrollerRef={pan.ref} />
    </div>
  )

  return (
    <>
      {canvas}
      <FlowStrip
        columns={stripColumns(lanes, flowId, { countOf: (laneId) => countInLane(laneId, ctx), collapsed: collapsedLanes })}
        scroller={pan.ref}
        paging={detail !== 'mini'}
      />
      {lift && (
        <DragLayer
          html={lift.html}
          x={lift.x}
          y={lift.y}
          grabX={lift.grabX}
          grabY={lift.grabY}
          width={lift.width}
          height={lift.height}
          count={ctx.drag.groupIds.length}
          refusal={dragPreview?.refusal}
        />
      )}
    </>
  )
}
