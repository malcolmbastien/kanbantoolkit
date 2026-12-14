import { useMemo, useRef, useState } from 'react'
import { Card, type CardParent } from './Card'
import { stageCountsOf } from './StageProgressBar'
import { DragLayer } from './DragLayer'
import { DropGap } from './DropGap'
import { InlineEdit } from './InlineEdit'
import { cellFloor, columnPage, HEAD_CTL, LANE_COUNT, LANE_HEAD, laneName, LANE_SUBTITLE, MINI_HEAD, MINI_ROW, LANE_TITLE, OVER_HEAD, PAGED_SCROLL, FRAME_CLIP, useHeaderStack, WipBand } from './board/LaneBox'
import { FlowStrip } from './board/ColumnStrip'
import { stripColumns } from '@/domain/columnStrip'
import { useCardLift } from '@/lib/useCardLift'
import { insertionIndex } from '@/lib/dropIndex'
import { parentTargetUnder } from '@/lib/dropTarget'
import { CtlDivider, CtlGroup, LaneCtl } from './LaneCtl'
import { LaneSettings } from './LaneSettings'
import {
  checklistProgress,
  canPlaceInSection,
  type Graph,
} from '@/domain/derive'
import { indexIssueTypes, unknownIssueType } from '@/domain/lookups'
import { buildBoardModel } from '@/domain/boardModel'
import { initiativeHealth, type HealthFlagInfo } from '@/domain/health'
import { boardInitiatives, canAddInitiative, canSetParent, initiativeCellOf, initiativeRanks, initiativeTypeById, initiativeTypeId, isInitiativeItem, parentRefusal, tagsOf } from '@/domain/board'
import { detailFor, type BoardDetail } from '@/domain/boardDetail'
import { childrenOf, isLeaf, lanePath, leavesUnder, topLevelLanes, wipState } from '@/domain/lanes'
import { STAGE_ACCENT, STAGE_COLUMN, tintOn, WIP_PILL, WIP_SURFACE } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { announce } from '@/lib/announce'
import {
  AlertTriangle,
  ArrowLeftRight,
  BetweenHorizontalStart,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsRight,
  Columns3,
  CopyPlus,
  Plus,
  Rows3,
  Settings,
} from 'lucide-react'
import { useStore } from '@/store'
import { useDrag } from '@/lib/drag'
import type { IssueType, Item, Lane, Stage } from '@/domain/types'
import { initiativesFlow } from '@/domain/flows'
import { childSymbols } from './childSymbols'

/**
 * A lane header row: the name truly centred, with the WIP count and any edit controls pinned
 * right. The side columns are `1fr` each and the middle sizes to the name, so the centring
 * holds whether or not a lane carries a count or is being edited.
 */
const HEAD_ROW = 'grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1'

/** Why a cell under an initiative in the air will not take it. */
interface DropRefusal {
  sectionId: string
  /** Said by the live region; the board itself answers with the ring and the cursor. */
  announcement: string
}

/**
 * A summary band for the management view: only the board's initiative-level work
 * (items of the Initiative type), grouped by the typed columns of the board's flow.
 *
 * The *section* an initiative sits in is derived — `rollupOf(item).bucket` picks the
 * typed column, so an initiative can never claim a stage its work doesn't have. The
 * *cell* within that section is the user's: their placement names it, and if that
 * placement is stale (the work below moved the rollup on) the initiative simply falls
 * back to the section's first cell. Arrangement, not truth.
 */
export function BoardSummary({
  boardId,
  viewedBoardId,
  variant = 'team',
  interactive = false,
  onlyIds,
}: {
  boardId: string
  /** The board the person is looking at, when this is a band inside another board. */
  viewedBoardId?: string
  variant?: 'initiatives' | 'team'
  /** Own surface: drag initiatives between cells and edit the flow. Linked bands set this false. */
  interactive?: boolean
  /**
   * Draw exactly these initiatives — when a surface groups a flow by something other than the flow
   * itself. A portfolio groups it by the objective each initiative serves, and those initiatives
   * may live on any board: the link names the outcome, not a placement. So a group is the board's
   * own columns narrowed to named members, wherever they sit.
   *
   * Everything downstream follows from that one narrowing: a cell's badge counts the group's
   * initiatives, and the health is found for them alone — which matters, because the health rules
   * are not linear in the size of a board and N groups must not each pay for the whole board.
   * `[]` means none, which is a real answer: an objective nobody serves still shows its columns.
   */
  onlyIds?: string[]
}) {
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  const issueTypes = useStore((s) => s.issueTypes)
  const boards = useStore((s) => s.boards)
  const users = useStore((s) => s.users)
  const links = useStore((s) => s.links)
  const selectedItemId = useStore((s) => s.selectedItemId)
  const connectionScopeId = useStore((s) => s.connectionScopeId)
  const multiSelect = useStore((s) => s.multiSelect)
  const dropTargetId = useDrag((s) => s.dropTargetId)
  const setDropTarget = useDrag((s) => s.setDropTarget)
  const openItem = useStore((s) => s.openItem)
  const openItemDependencies = useStore((s) => s.openItemDependencies)
  const addCard = useStore((s) => s.addCard)
  const editMode = useStore((s) => s.editMode)
  const boardDetail = useStore((s) => s.boardDetail)
  const moveInitiativeToIndex = useStore((s) => s.moveInitiativeToIndex)
  // A pip opens its child through the board's own reveal: select it, unfold its band and cell,
  // then let the drawer and the board's reveal hook bring it into view.
  const revealItem = useStore((s) => s.revealItem)

  const graph: Graph = { items, edges, links, placements, lanes }
  // The board's derived facts, once for the render; each initiative card reads a map.
  const model = useMemo(() => buildBoardModel(graph), [items, edges, links, placements, lanes])
  // A new initiative is made in the cell that offered it, from the Backlog column only — the same
  // place the cards workflow makes a card. A portfolio is read-only and never offers the door.
  const addsInitiatives = canAddInitiative(boards.find((b) => b.id === boardId))
  const addInitiativeTo = (laneId: string) => {
    const typeId = initiativeTypeId(issueTypes)
    if (!addsInitiatives || !typeId) return
    addCard({ boardId, typeId, laneId, title: 'New initiative' })
  }

  /**
   * Every initiative's health, found once per change to the work rather than once per render.
   *
   * This is the one derivation on this surface that is not linear in the size of the board: the
   * waiting rule walks the links once for each open descendant, and the staleness rule looks up a
   * placement for each of them, so a programme of three hundred cards costs more than a card
   * does by more than three hundred times. A re-render for a selection, a filter or a lens — which
   * is most of them — does not touch the work, so it does not recompute this.
   *
   * The day is part of the key because one of the rules counts days: without it a board left open
   * overnight would go on saying "Stale 12d".
   */
  const today = Math.floor(Date.now() / 86_400_000)
  // The ids as one string, because the array is rebuilt on every render by whoever passes it and
  // a memo keyed on the array would never hold.
  const onlyKey = onlyIds ? onlyIds.join(',') : null
  const health = useMemo(() => {
    const now = Date.now()
    const only = onlyKey === null ? null : new Set(onlyKey.split(',').filter(Boolean))
    const found = new Map<string, HealthFlagInfo[]>()
    // One model for every initiative on this board: the rules ask the same questions of the same
    // graph, so they should not each re-index it.
    const model = buildBoardModel({ items, edges, links, placements, lanes })
    for (const c of items) {
      if (!isInitiativeItem(c, issueTypes)) continue
      if (only && !only.has(c.id)) continue
      found.set(c.id, initiativeHealth(c.id, { items, edges, links, placements, lanes }, now, model).flags)
    }
    return found
  }, [items, edges, links, placements, lanes, issueTypes, today, onlyKey])
  const typeIndex = useMemo(() => indexIssueTypes(issueTypes), [issueTypes])
  const typeOf = (typeId: string): IssueType => typeIndex.get(typeId) ?? unknownIssueType(typeId)

  // Initiative-level work only — the same computation the dashboard and the timeline read, so
  // the surfaces cannot disagree about what this board's initiatives are. Every initiative
  // placed on the board is drawn, including one that rolls up under another initiative here:
  // gaining a parent is a hierarchy edit, not a way off the board.
  // A named set is drawn as named, wherever the initiatives live; otherwise this is the board's
  // own initiatives, found once so every surface that reads them agrees.
  // The board's initiatives, found when the data changes rather than on every selection: one
  // pass over the items, keyed on the ids a named set carries (the array itself is rebuilt by
  // whoever passes it, so it cannot be a dependency).
  const allInitiatives = useMemo(() => {
    const only = onlyKey === null ? null : new Set(onlyKey.split(',').filter(Boolean))
    return only
      ? items.filter((i) => only.has(i.id) && isInitiativeItem(i, issueTypes) && !i.archived)
      : boardInitiatives({ items, edges, links, placements, lanes }, boardId, issueTypes)
  }, [onlyKey, items, edges, links, placements, lanes, issueTypes, boardId])
  const initiatives = allInitiatives

  /**
   * A section is a typed column; its cells are its leaves — itself, until it's split.
   *
   * Memoised on the data, because `initiativeRanks` asks for a rollup per initiative — twice per
   * section — and a rollup walks the work below it. On a board of a thousand cards that is the
   * largest thing a *selection* used to redo, for an answer that cannot have changed.
   */
  const initiativesFlowOf = useMemo(() => initiativesFlow(flows, boardId), [flows, boardId])
  const sections = useMemo(
    () =>
      (initiativesFlowOf ? topLevelLanes(lanes, initiativesFlowOf.id) : [])
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((section) => {
          const stage = (section.stage ?? 'inProgress') as Stage
          const cells = leavesUnder(lanes, section.id)
          // A cell's initiatives are a rank a person orders — the same order a drop writes — so
          // they read through placements. An initiative the work below has rolled out of the cell
          // it was arranged in has no rank left to read; `initiativeRanks` decides where it reads
          // instead of dropping it, which is what this filtering used to do by hand.
          const graph = { items, edges, links, placements, lanes }
          const byCell = initiativeRanks(graph, boardId, section.id, initiatives, flows)
          // The badge reads the column, not the view: narrowing the flow changes what is *shown*,
          // and never the load the cell carries. Two walks, because the two answers differ exactly
          // when a filter is on — and only then.
          const held = initiativeRanks(graph, boardId, section.id, allInitiatives, flows)
          const total = [...held.values()].reduce((n, rank) => n + rank.length, 0)
          // A section's load is the initiatives its work rolled into it, not the cards beneath
          // them. The badge already reads that number; the WIP warning reads the same one, so a
          // filter can never quiet a full section. A band or a strategy-map group is a reading,
          // not the board's own flow, so it carries no limit.
          const wip = onlyIds === undefined ? wipState(total, section.wipLimit) : undefined
          return { section, stage, cells, byCell, held, total, wip }
        }),
    [
      initiativesFlowOf,
      lanes,
      items,
      edges,
      links,
      placements,
      boardId,
      initiatives,
      allInitiatives,
      flows,
      interactive,
      onlyIds,
    ],
  )

  const isInitiatives = variant === 'initiatives'
  // The board the person is actually reading — the band's host when this is a band.
  const readBoard = boards.find((b) => b.id === (viewedBoardId ?? boardId))
  // A management board reads outcomes, not working links: a programme keeps the connections door
  // on its own initiatives flow and drops it from linked bands; a portfolio drops it everywhere.
  const showConnections =
    readBoard?.band === 'portfolio' ? false : readBoard?.band === 'program' ? boardId === readBoard.id : true
  // A band is read on the board in front of the reader, so the dial of that board decides how
  // much of the band's initiatives to draw. A team board's own flow uses its own choice.
  const detail: BoardDetail = editMode ? 'full' : detailFor(boardDetail, viewedBoardId ?? boardId)
  const collapsedLanes = useStore((s) => s.collapsedLanes)
  const flowRef = useRef<HTMLDivElement>(null)
  // The initiatives flow's height when the gesture began. Taking a card out of a cell can make
  // the tallest section shorter before the gap appears under the pointer; hold the starting
  // height until the card is down, and let the board settle afterwards.
  const dragStartHeight = useRef<number | null>(null)
  /** The section the pointer is over that will not take this initiative, while it is in the air. */
  const [dropRefusal, setDropRefusal] = useState<DropRefusal | null>(null)

  /** The initiative currently in flight, if any. */
  // The same lift the cards workflow uses — one implementation, so a card in the air behaves
  // the same on either surface. Where it lands is this surface's own: a cell, and only a cell of
  // the section the initiative already belongs to.
  const { lift, start: startLift, justDragged } = useCardLift({
    // The lifted card's id comes from the gesture, not from `lift` — the move listener is
    // registered once at pointerdown, when lift is still null, so reading it through this
    // closure made the cell preview dead for the whole drag. This was the bug: drops worked
    // (onDrop is handed the id) while the target cell never lit up.
    onMove: (itemId, x, y) => {
      // An initiative card under the pointer takes the drop and the cells give way: the gesture
      // is a hierarchy edit there, and a rearrangement here, and never both at once.
      const parent = parentTargetUnder(x, y, itemId, graph, issueTypes)
      setDropTarget(parent)
      const target = parent ? null : cellUnder(x, y, itemId)
      setDropCell(target)
      setDropRefusal(target || parent ? null : refusalUnder(x, y, itemId, Boolean(parent)))
    },
    onDrop: (itemId, x, y) => {
      setDropCell(null)
      setDropTarget(null)
      setDropRefusal(null)
      const parent = parentTargetUnder(x, y, itemId, graph, issueTypes)
      if (parent) {
        // An initiative rolls up to another initiative. It stays in its own cell: the section is
        // derived from the work, and this changes whose work it is, not where it sits.
        setParent(itemId, parent)
        return
      }
      const target = cellUnder(x, y, itemId)
      if (target) {
        moveInitiativeToIndex(itemId, boardId, target.cellId, target.index)
        return
      }
      // A drop the section will not take is still an answer: the ring and the cursor showed it
      // while the card was in the air, and the live region says it once for a reader who cannot
      // see either.
      const refusal = refusalUnder(x, y, itemId, false)
      if (refusal) announce(refusal.announcement)
    },
    // Held by touch and let go in place: the initiative's menu, as on the cards flow.
    onHoldRelease: (itemId, x, y) => useStore.getState().openCardMenu(itemId, x, y),
  })
  const [dropCell, setDropCell] = useState<{ cellId: string; index: number } | null>(null)
  // Measure before the lift's first render, while the card is still in its cell.
  const beginLift = (event: React.PointerEvent, itemId: string) => {
    dragStartHeight.current = flowRef.current?.getBoundingClientRect().height ?? null
    setDropRefusal(null)
    startLift(event, itemId)
  }
  // The highlighted cell is live only while an initiative is actually in the air — the same
  // rule the cards workflow keeps. A pointercancel ends a gesture without a drop, so the
  // preview must answer to the gesture, not to whichever cell was last under the pointer.
  const previewCell = lift !== null ? dropCell : null
  const previewRefusal = lift !== null ? dropRefusal : null
  /** The cell under the pointer, if it is one an initiative may move into. */
  const cellUnder = (x: number, y: number, itemId: string | undefined) => {
    const here = itemId ? initiativeCellOf(itemId, boardId, graph, flows) : undefined
    if (!here) return null
    const cell = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-cell-id]')
    const cellId = cell?.dataset.cellId
    const sectionId = cell?.dataset.sectionId
    // A split section's own body answers `closest('[data-cell-id]')` too — it is a container,
    // not a cell. The store refuses drops there, so the preview refuses to light it: a shadow
    // may only stand where a drop would be accepted.
    if (!cellId || !isLeaf(lanes, cellId)) return null
    // An initiative may only be rearranged within its own section — and its own cell counts:
    // the initiatives of a cell are a rank, and reordering it is a move. An initiative with
    // nothing below it is the exception, because its section is the only fact there is; the rule
    // lives in the domain (`canPlaceInSection`), so this preview and the store cannot disagree.
    if (!canPlaceInSection(itemId!, cellId, graph) && sectionId !== here.sectionId) return null
    // The position the drop will write: the cards that remain, in rank order — which is the
    // order they render in — and how many of them sit above the pointer.
    const cards = [...cell.querySelectorAll<HTMLElement>('[data-card-id]')].filter((el) => el.dataset.cardId !== itemId)
    return { cellId, index: insertionIndex(cards, x, y, detail === 'mini') }
  }

  /**
   * Why the pointer is over an initiatives column that will not take this initiative.
   *
   * A column is derived from the work below, so an initiative with descendants can only be
   * rearranged inside its own section. The pointer may also be over a section's body rather than
   * one of its cells. Both are refusals worth naming: a drop that silently springs back reads as
   * a broken board. `undefined` means the pointer is not over an initiatives column at all.
   */
  const refusalUnder = (x: number, y: number, itemId: string | undefined, parent: boolean): DropRefusal | null => {
    if (!itemId || parent) return null
    const here = initiativeCellOf(itemId, boardId, graph, flows)
    if (!here) return null
    const hit = document.elementFromPoint(x, y)
    const flow = hit?.closest<HTMLElement>('[data-workflow="initiatives"]')
    const sectionEl = hit?.closest<HTMLElement>('[data-section-id]')
    const sectionId = sectionEl?.dataset.sectionId
    if (!flow || !sectionId) return null
    const sectionName = lanes.find((l) => l.id === sectionId)?.name || 'this column'
    const cellId = hit?.closest<HTMLElement>('[data-cell-id]')?.dataset.cellId
    const title = items.find((i) => i.id === itemId)?.title ?? 'The initiative'

    if (sectionId === here.sectionId) {
      if (cellId && isLeaf(lanes, cellId) && canPlaceInSection(itemId, cellId, graph)) return null
      return {
        sectionId,
        announcement: `${title} was not moved: choose a cell inside ${sectionName}.`,
      }
    }
    if (cellId && isLeaf(lanes, cellId) && canPlaceInSection(itemId, cellId, graph)) return null
    return {
      sectionId,
      announcement: `${title} was not moved: its column follows the work below it. Move its cards to change the column.`,
    }
  }
  const parentPickId = useStore((s) => s.parentPickId)
  const setParent = useStore((s) => s.setParent)
  const cancelParentPick = useStore((s) => s.cancelParentPick)
  const childPickId = useStore((s) => s.childPickId)
  const openCardMenu = useStore((s) => s.openCardMenu)

  // A board with no typed columns says so — but only here, after every hook. The guard used to sit
  // above them, which made a board that gained its first column render *more* hooks than the render
  // before (React's #310). An empty workspace makes that the ordinary case: the design arrives, and
  // the sections arrive with it.
  if (sections.length === 0) return <p className="p-3 text-meta text-slate-600">This board has no typed columns.</p>
  // An initiative may only be rearranged within its own section, and never onto the cell
  // it already sits in — so those are the only cells worth highlighting.

  /**
   * Is this initiative on the board being viewed?
   *
   * Checked against the placement rather than `initiativeCellOf`, which falls back to a
   * section's first cell when it finds no placement — so it answers "yes" for an item that is on
   * a completely different board, which is exactly the case this has to refuse.
   */
  const onViewedBoard = (id: string) =>
    graph.placements.some((p) => p.itemId === id && p.boardId === (viewedBoardId ?? boardId))

  /**
   * The card in the air has left its cell — the lift draws it, not the cell — so the lane shows
   * the result of the drop before it happens rather than after, the same as a card does.
   */
  const inCell = (cards: Item[]) => cards.filter((c) => c.id !== lift?.itemId)
  /** The drop shadow a card drag has: a recessed gap inserted where the initiative will land. */
  const withGap = (nodes: React.ReactNode[], at: number | null) => {
    if (at === null) return nodes
    const out = [...nodes]
    out.splice(
      at,
      0,
      // The card's own measurements, so the shadow is the shape that will land there — an
      // initiative carrying a parent label and a blocked row is taller than a plain card. At Mini
      // it is a tile, because that is what will land.
      <DropGap key="drop-gap" height={lift?.height} compact={detail === 'mini'} />,
    )
    return out
  }
  /** The hovered position in a cell, if the cell in flight would land there. */
  const gapAt = (cellId: string) => (previewCell && previewCell.cellId === cellId ? previewCell.index : null)

  const initiativeCard = (c: Item) => {
    const pid = model.parentOf.get(c.id)
    const p = pid ? model.itemsById.get(pid) : undefined
    const parent: CardParent | undefined = p
      ? { id: p.id, title: p.title, type: typeOf(p.typeId) }
      : undefined
    // The pick's root — the card the edge is being formed for — stays lit and ringed. Everything
    // else that is not a choice recedes: choosing a card for an initiative happens on the cards
    // workflow, and a parent must be an initiative on the board being viewed. A card's **current**
    // parent is not a choice either — naming it again changes nothing — so it recedes too.
    const pickRoot = c.id === childPickId || c.id === parentPickId
    const currentParent = parentPickId ? model.parentOf.get(parentPickId) : undefined
    // A candidate is lit only when the write would accept it. Without `canSetParent` here a
    // mapped root made every initiative look like a parent and then refused the click.
    const parentLock = parentPickId ? parentRefusal(parentPickId, null, graph, issueTypes) : undefined
    const picking =
      !pickRoot &&
      (childPickId !== null ||
        (parentPickId !== null &&
          (parentLock !== undefined ||
            !onViewedBoard(c.id) ||
            c.id === currentParent ||
            !canSetParent(parentPickId, c.id, graph, issueTypes))))
    // The direct children, including filed-away ones: the hierarchy is history, and the drawer
    // names each child with its archived/discarded outcome. The pips are the part that counts
    // toward progress, so a discarded child is not drawn as a normal stage pip.
    const childItems = (model.childrenOf.get(c.id) ?? [])
      .map((id) => model.itemsById.get(id))
      .filter((i): i is Item => Boolean(i))
    // Symbols summarise the direct children that count — team initiatives for a top-level
    // initiative, cards for a team-level one — coloured by their status. The dashboard builds
    // them through this same helper, so a child cannot read differently away from the board.
    const symbols = childSymbols(c.id, {
      graph,
      model,
      boards,
      placements,
      lanes,
      flows,
      issueTypes,
      flagsOf: (id) => health.get(id) ?? [],
      boardId,
      viewedBoardId,
    })
    const roll = model.rollup.get(c.id)
    return (
      <Card
        key={c.id}
        item={c}
        type={typeOf(c.typeId)}
        detail={detail}
        parent={parent}
        wide
        users={users}
        symbols={symbols}
        onOpenChild={revealItem}
        // The same health rules the dashboard's Health column reads, in the same words — except
        // that a discarded branch is filed history, not a card-face warning. The drawer still
        // names every discarded child; the card does not repeat the count.
        flags={health.get(c.id)?.filter((flag) => flag.flag !== 'discarded')}
        // How far the reader is from the work decides the tone, not which surface this is: a team
        // board's own initiatives sit one level above its cards, so a blockage there is a fact
        // about this board. A coordination board is reading work several levels down and says so
        // more quietly — which is what the softer tone was always for.
        blockedTone={readBoard?.band === 'team' ? 'detail' : 'aggregate'}
        // A kind is a board's own label for its own outcomes, so it is read where the board owns
        // them — its own initiatives flow, not the bands another board's flow shows through. The
        // band is a reading; the card menu and the drawer are where it changes.
        kind={isInitiatives ? initiativeTypeById(boards, c.initiativeTypeId) : undefined}
        tags={tagsOf(boards, c)}
        selected={selectedItemId === c.id}
        dropTarget={dropTargetId === c.id}
        // `draggable` gates whether a card can be picked up at all; `onLift` is what makes the
        // picking up ours rather than the browser's. A native drag dies the moment its source
        // leaves the document, and lifting the card out of its cell is the point.
        draggable={interactive}
        onLift={interactive ? beginLift : undefined}
        locked={editMode}
        // The menu is new here: initiative cards never had one.
        onContextMenu={openCardMenu}
        onOpenDependencies={openItemDependencies}
        connectionsOpen={connectionScopeId === c.id}
        openDependencies={model.openDependencies.get(c.id)?.size ?? 0}
        openDependencyItems={[...(model.openDependencies.get(c.id) ?? [])]
          .map((id) => model.itemsById.get(id))
          .filter((item): item is Item => Boolean(item))}
        hasDependencies={Boolean(model.dependenciesOf.get(c.id)?.length)}
        showConnections={showConnections}
        // A multi-select group is a group of cards. Initiatives cannot join it, so they recede and
        // stop answering the pointer rather than inviting a click that the store would refuse.
        dimmed={picking || multiSelect.length > 0}
        inert={picking || multiSelect.length > 0}
        connectRoot={pickRoot}
        onOpen={(id) => {
          if (justDragged.current) return
          // The pick state is read when the click happens, not captured: a memoized card keeps
          // the callback it was first given, and the valid target of a parent pick is exactly a
          // card whose props do not change when the pick starts (it is not dimmed). Capturing the
          // value opened the drawer instead of forming the link.
          const { parentPickId: parentPick, childPickId: childPick } = useStore.getState()
          // Naming a card for an initiative: an initiative is not a card, so it is not a choice.
          if (childPick) return
          // While a card is waiting for a parent, an initiative click is the answer rather than
          // an open. Every card on this surface is an initiative, which is why the pick is
          // answered here and not on the cards workflow.
          if (parentPick) {
            // Only the initiatives on the board being viewed are choices. On a Program board
            // that is what keeps a band from parenting another band: the act is a team
            // initiative rolling up to a management one, and this is what makes it that.
            if (!onViewedBoard(id)) return
            // The preview has already receded this target; the guard keeps a stray click from
            // announcing a refusal for a card the person was never offered.
            if (!canSetParent(parentPick, id, graph, issueTypes)) return
            setParent(parentPick, id)
            cancelParentPick()
            return
          }
          openItem(id)
        }}
        summary={{
          childCount: model.childrenOf.get(c.id)?.length ?? 0,
          blockedBelow: model.blockedBelow.get(c.id) ?? 0,
          uncommittedBelow:
            (roll?.bucket === 'notStarted' || roll?.bucket === 'inProgress')
              ? (roll?.uncommitted ?? 0)
              : 0,
          openDescendants: model.openDescendants.get(c.id) ?? 0,
          rollupPercent: roll?.percent ?? 0,
          rollupStages: roll && childItems.length > 0 ? stageCountsOf(roll) : undefined,
          done: roll?.bucket === 'done',
          checklist: checklistProgress(c),
        }}
      />
    )
  }


  // On a handheld screen this flow pages one column at a time, as a cards flow does: a section is a
  // page, and a section split into columns is one page per cell. At Mini its columns share the
  // width and the row scrolls sideways only when they cannot fit.
  const paging = detail !== 'mini'
  const page = columnPage(detail)
  const strip = stripColumns(lanes, initiativesFlowOf?.id ?? '', {
    cells: 'leaves',
    collapsed: collapsedLanes,
    countOf: (laneId) => {
      const found = sections.find((s) => s.section.id === laneId)
      if (found) return found.total
      for (const s of sections) if (s.held.has(laneId)) return s.held.get(laneId)!.length
      return 0
    },
    // A section's limit is the board's own flow's; a band or a group is a reading and carries none.
    limitOf: (lane) => (onlyIds === undefined && sections.some((s) => s.section.id === lane.id) ? lane.wipLimit : undefined),
  })

  return (
    <div
      ref={flowRef}
      data-workflow="initiatives"
      data-flow-scroll={initiativesFlowOf?.id}
      data-drop-refusal={previewRefusal ? '' : undefined}
      className={cn(
        'relative flex gap-board-gap px-2 py-1 handheld:overflow-x-auto',
        paging ? PAGED_SCROLL : 'handheld:-mx-2',
        previewRefusal && 'cursor-not-allowed',
      )}
      style={lift && dragStartHeight.current !== null ? { minHeight: dragStartHeight.current } : undefined}
    >
      {lift && (
        <DragLayer html={lift.html} x={lift.x} y={lift.y} grabX={lift.grabX} grabY={lift.grabY} width={lift.width} height={lift.height} />
      )}
      <FlowStrip columns={strip} scroller={flowRef} paging={paging} />
      {sections.map(({ section, stage, cells, byCell, held, total, wip }) => {
        const split = cells.length > 1
        const folded = collapsedLanes[section.id] === true
        // The section's own orientation arranges its cells; 'columns' by default.
        const rows = (section.orientation ?? 'columns') === 'rows'
        // A section is one column of the strip unless its cells stand side by side.
        const sideBySide = split && !rows
        return (
          <Cell
            key={section.id}
            lane={section}
            stage={stage}
            isSection
            count={total}
            wip={wip}
            sectionId={section.id}
            columnId={sideBySide && !folded ? undefined : section.id}
            interactive={interactive}
            editMode={editMode}
            detail={detail}
            onAddInitiative={interactive && addsInitiatives ? addInitiativeTo : undefined}
            refused={previewRefusal?.sectionId === section.id}
            // A section with more cells claims more of the width, so every *cell* gets an
            // equal share of the board — splitting a column doesn't squeeze its own cells.
            // A folded section gives its width back rather than its share of it. A stacked
            // one claims a single share — its cells are its own full width already — while
            // a split column shares itself out, so either way every cell holds one share
            // of the board and splitting never squeezes the cells it made.
            style={folded ? undefined : ({ '--section-grow': sideBySide ? cells.length : 1 } as React.CSSProperties)}
            className={cn(
              'flex min-w-0 flex-col overflow-hidden rounded-xl border', FRAME_CLIP,
              folded
                ? 'shrink-0 grow-0 basis-9 handheld:basis-auto'
                : cn(
                    'shrink grow-(--section-grow) basis-0',
                    // A page of its own, or the row of its cells' pages.
                    paging ? cn('handheld:flex-none handheld:basis-auto', !sideBySide && page) : !sideBySide && page,
                  ),
              wip === 'over' ? WIP_SURFACE.over.lane : STAGE_COLUMN[stage].surface,
            )}
          >
            {split ? (
              // A section arranges its own cells — the same flip the lane settings write.
              // 'columns' lays the cells side by side; 'rows' stacks them full-width.
              <div className={cn('flex min-h-0 flex-1 gap-1', rows ? 'flex-col' : 'flex-row')}>
                {cells.map((cell, i) => {
                  const cards = byCell.get(cell.id) ?? []
                  return (
                    <Cell
                      key={cell.id}
                      lane={cell}
                      stage={stage}
                      sectionId={section.id}
                      columnId={rows ? undefined : cell.id}
                      count={(held.get(cell.id) ?? []).length}
                      interactive={interactive}
                      editMode={editMode}
                      detail={detail}
                      onAddInitiative={interactive && addsInitiatives ? addInitiativeTo : undefined}
                      // Stacked cells size to their content with the last one filling what
                      // is left of the section, the same as a stacked lane in the canvas.
                      className={
                        rows
                          ? cn('flex min-h-0 w-full flex-col', i === cells.length - 1 && 'grow')
                          : cn('flex min-w-0 flex-1 basis-0 flex-col', page)
                      }
                    >
                      {withGap(inCell(cards).map(initiativeCard), gapAt(cell.id))}
                    </Cell>
                  )
                })}
              </div>
            ) : (() => {
                const cards = byCell.get(section.id) ?? []
                // The nodes themselves, not a fragment: `Cell` counts its children to know
                // whether to show the empty state, and a fragment is one child even when it
                // holds none.
                return withGap(inCell(cards).map(initiativeCard), gapAt(section.id))
              })()}
          </Cell>
        )
      })}
    </div>
  )
}

/**
 * One cell of the initiatives flow. An unsplit section's cell *is* the column, so it
 * wears the column header; a split section's cells get the lighter sub-header.
 */
function Cell({
  lane,
  stage,
  sectionId,
  columnId,
  isSection,
  count,
  /** A section at or over its WIP limit. Cells inside it never carry one. */
  wip,
  interactive,
  editMode,
  detail,
  onAddInitiative,
  refused = false,
  className,
  style,
  children,
}: {
  lane: Lane
  /** The section's stage — the cell's own accent, and its own even when it is a sub-cell. */
  stage?: Stage
  /** The section this cell belongs to. An initiative never leaves it. */
  sectionId: string
  /** Set when this cell is one column of the flow's strip: the lane the strip names it by. */
  columnId?: string
  isSection?: boolean
  count: number
  wip?: 'at' | 'over' | null
  interactive: boolean
  editMode: boolean
  detail: BoardDetail
  /** Make a new initiative in this cell — offered only by the Backlog section. */
  onAddInitiative?: (laneId: string) => void
  /** The initiative in the air is over this section, and it will not take it. */
  refused?: boolean
  className?: string
  style?: React.CSSProperties
  children: React.ReactNode
}) {
  const lanes = useStore((s) => s.lanes)
  const splitLane = useStore((s) => s.splitLane)
  const addLane = useStore((s) => s.addLane)
  const setLaneOrientation = useStore((s) => s.setLaneOrientation)
  const insertLaneAfter = useStore((s) => s.insertLaneAfter)
  const duplicateLane = useStore((s) => s.duplicateLane)
  const moveLane = useStore((s) => s.moveLane)
  const removeLane = useStore((s) => s.removeLane)
  const renameLane = useStore((s) => s.renameLane)
  const setLaneWip = useStore((s) => s.setLaneWip)
  const setLaneDescription = useStore((s) => s.setLaneDescription)
  const askConfirm = useStore((s) => s.askConfirm)
  const toggleCollapse = useStore((s) => s.toggleCollapse)
  const collapsedLanes = useStore((s) => s.collapsedLanes)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)

  const editable = interactive && editMode
  const leaf = isLeaf(lanes, lane.id)
  const siblings = lane.parentId ? childrenOf(lanes, lane.parentId) : []
  const at = siblings.findIndex((l) => l.id === lane.id)
  const orientation = lane.orientation ?? 'columns'

  // One header at every depth, the same shelf the cards workflow uses: a cell of a split section
  // is a column of the section above it, not a quieter kind of label. A translucent wash gives
  // the name its own ground without becoming a card: the work below stays the brightest plane.
  const over = wip === 'over'
  const atLimit = wip === 'at'
  const mini = detail === 'mini'
  const headStack = useHeaderStack(
    mini,
    `${lane.name}|${count}|${lane.wipLimit ?? ''}|${editable}|${interactive}|${collapsedLanes[lane.id] === true}`,
  )
  const head = cn(
    LANE_HEAD,
    mini && MINI_HEAD,
    over
      ? OVER_HEAD
      : isSection && stage
        ? STAGE_COLUMN[stage].header
        : 'border border-slate-200 bg-surface/75 text-slate-700',
  )
  const headCount = over
    ? cn('font-bold', WIP_PILL.over)
    : atLimit
      ? cn('font-bold', WIP_PILL.at)
      : isSection && stage
        ? cn('font-bold', STAGE_COLUMN[stage].count)
        : 'bg-surface/70 font-semibold text-slate-600 ring-1 ring-slate-300/60'
  // The header's controls wear the header's own ink: rose on a breach, the stage's on a section,
  // slate on a cell of one.
  const ctlTone = over
    ? 'text-white/85 hover:bg-white/15 hover:text-white'
    : isSection && stage
      ? STAGE_COLUMN[stage].fold
      : 'text-slate-600 hover:bg-slate-200 hover:text-slate-800'
  // A section is in capitals; a cell of a split section is the same size in normal case.
  const titleType = isSection ? LANE_TITLE : LANE_SUBTITLE
  // A new initiative is made in the backlog, in the cell that takes it — the same offer, under
  // the same conditions, that the cards workflow makes for a card.
  const offersInitiative = !editMode && detail !== 'mini' && stage === 'backlog' && leaf
  const countTitle = over
    ? `Over its WIP limit — ${count} initiative${count === 1 ? '' : 's'}, limit ${lane.wipLimit}`
    : atLimit
      ? `At its limit — ${count} of ${lane.wipLimit}; the next initiative would exceed it`
      : `${count} initiative${count === 1 ? '' : 's'}${isSection && lane.wipLimit !== undefined ? ` of ${lane.wipLimit}` : ''}`
  const removeWithConfirm = () => {
    const kids = leavesUnder(lanes, lane.id).filter((l) => l.id !== lane.id)
    const target = kids[0]
    askConfirm({
      title: `Remove ${lane.name || 'this cell'}?`,
      body: target
        ? `Its initiatives move to "${target.name}", and the cell is deleted.`
        : 'Its initiatives move to a neighbouring cell, and the cell is deleted.',
      confirmLabel: 'Remove',
      onConfirm: () => removeLane(lane.id),
    })
  }

  // A folded section is a vertical strip; a folded cell of one is horizontal, because that is
  // how it sits. Same strip as the cards workflow, and the same accent, so a folded column
  // reads as the column it is on either surface.
  if (isSection && collapsedLanes[lane.id] === true) {
    const accent = stage ? STAGE_ACCENT[stage] : undefined
    return (
      <div
        data-wip-label={wip ?? undefined}
        // Listed in the strip, so a reader can get back to it; a rail, not a page.
        data-column-id={columnId}
        className={cn(
          // Its rail's 36px; on a handheld screen, what a finger's controls need of it and no less.
          'flex min-h-0 w-full shrink-0 grow-0 basis-9 flex-col items-center gap-2 overflow-hidden rounded-lg border border-slate-300 py-2',
          'handheld:w-max handheld:min-w-9 handheld:basis-auto',
          over && WIP_SURFACE.over.cell,
        )}
        style={{
          ...style,
          ...(accent
            ? {
                backgroundColor: tintOn(accent, 0.18),
                // Longhands, not the `borderColor` shorthand: mixing a shorthand here with the
                // column's longhand top accent makes React drop the colour when the rail expands.
                borderTopColor: accent,
                borderRightColor: accent,
                borderBottomColor: accent,
                borderLeftColor: accent,
              }
            : {}),
        }}
      >
        <button
          onClick={() => toggleCollapse(lane.id)}
          className="tap grid h-7 w-7 shrink-0 place-items-center rounded-md text-slate-700 transition hover:bg-surface/70"
          title="Expand"
        >
          <ChevronsRight size={13} />
        </button>
        <span
          className="px-1 text-micro font-semibold tabular-nums text-slate-600"
          title={countTitle}
        >
          {count}{isSection && lane.wipLimit !== undefined ? `/${lane.wipLimit}` : ''}
        </span>
        <button onClick={() => toggleCollapse(lane.id)} className="tap flex min-h-0 flex-1 items-center justify-center" title="Expand">
          <span
            className="rotate-180 whitespace-nowrap text-meta font-semibold uppercase tracking-wide text-slate-600 [writing-mode:vertical-rl]"
          >
            {lane.name}
          </span>
        </button>
      </div>
    )
  }

  return (
    <div
      className={cn(
        className ?? 'flex min-w-0 flex-1 basis-0 flex-col',
        refused && 'cursor-not-allowed ring-2 ring-inset ring-rose-400/70',
      )}
      style={style}
      // A leaf marks its whole widget — header included — so pointing at a row's header bar
      // means that row. A container never marks itself: its body would answer otherwise, and
      // a container is not a place an initiative can go.
      data-cell-id={leaf ? lane.id : undefined}
      data-section-id={sectionId}
      data-column-id={columnId}
    >
      <div ref={headStack.ref} className={head} data-lane-header data-stack={headStack.stack}>
        {/* The limit's words, on the header's top edge: hazard tape over the limit, a quiet amber
            band at it — the same band a cards column wears. */}
        {wip && <WipBand wip={wip} className={mini ? 'handheld:hidden' : undefined} />}
        {/* The same three slots the cards workflow uses: the fold control left, the name
            centred; the count, the way to add an initiative and any edit controls right. The
            left slot was a spacer, which is what put this workflow's fold control over on the
            right with the editing. */}
        <div className={cn(HEAD_ROW, MINI_ROW)}>
        <span className={cn('flex items-center gap-1', mini && 'handheld:hidden')}>
          {isSection && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                toggleCollapse(lane.id)
              }}
              // At Mini on a handheld screen a column is a few tiles wide; its header keeps the
              // name and the count, and the fold waits for a wider reading.
              className={cn(HEAD_CTL, ctlTone, detail === 'mini' && 'handheld:hidden')}
              title={collapsedLanes[lane.id] === true ? 'Expand' : 'Collapse column'}
            >
              {collapsedLanes[lane.id] === true ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
            </button>
          )}
        </span>
        {editable ? (
          // Edited where it is read, exactly as on the cards workflow: this flow has no
          // edit cluster of its own on a program board, so the name is the way in.
          <InlineEdit
            value={lane.name}
            onSave={(name) => renameLane(lane.id, name)}
            ariaLabel={`Rename ${lane.name}`}
            title="Rename this lane"
            // The row's whole height, like the board's headers: a line of small text is a mean
            // thing to hit, and a ring rather than a border keeps the header from shifting.
            className={cn(
              titleType,
              'w-full self-stretch rounded-md text-center leading-tight transition',
              over ? 'text-white hover:bg-white/15' : isSection ? 'hover:bg-slate-900/5' : 'text-slate-700 hover:bg-slate-900/5',
            )}
            inputClassName={cn(
              'w-full self-stretch rounded-md bg-surface px-1 text-center text-slate-900 outline-none ring-1 ring-inset ring-indigo-300',
              titleType,
            )}
          />
        ) : (
          <span className={cn(titleType, laneName(detail))} data-lane-name title={lane.name || undefined}>
            {lane.name}
          </span>
        )}
        <span className={cn('flex items-center justify-end gap-1', mini && 'handheld:justify-center')}>
          <span
            data-lane-count
            className={cn(LANE_COUNT, headCount)}
            title={countTitle}
          >
            {over && mini && <AlertTriangle size={10} data-wip-mark className="mr-0.5 hidden shrink-0 handheld:block" aria-hidden />}
            {count}{isSection && lane.wipLimit !== undefined ? `/${lane.wipLimit}` : ''}
          </span>
          {onAddInitiative && offersInitiative && (
            <button
              onClick={() => onAddInitiative(lane.id)}
              title={`Add initiative to ${lane.name || 'this column'}`}
              aria-label={`Add initiative to ${lane.name || 'this column'}`}
              className={cn(HEAD_CTL, ctlTone)}
            >
              <Plus size={14} strokeWidth={2.25} />
            </button>
          )}
        {editable && (
            <CtlGroup>
              {!isSection && (
                <>
                  <LaneCtl title={orientation === 'rows' ? 'Move up' : 'Move left'} disabled={at <= 0} onClick={() => moveLane(lane.id, -1)}>
                    {orientation === 'rows' ? <ChevronUp size={12} /> : <ChevronLeft size={12} />}
                  </LaneCtl>
                  <LaneCtl
                    title={orientation === 'rows' ? 'Move down' : 'Move right'}
                    disabled={at < 0 || at >= siblings.length - 1}
                    onClick={() => moveLane(lane.id, 1)}
                  >
                    {orientation === 'rows' ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                  </LaneCtl>
                  <CtlDivider />
                </>
              )}
              {leaf ? (
                <>
                  <LaneCtl title="Split this cell into columns" onClick={() => splitLane(lane.id, 'columns')}>
                    <Columns3 size={12} />
                  </LaneCtl>
                  <LaneCtl title="Split this cell into rows" onClick={() => splitLane(lane.id, 'rows')}>
                    <Rows3 size={12} />
                  </LaneCtl>
                </>
              ) : (
                <>
                  <LaneCtl title={`Add a ${orientation === 'rows' ? 'row' : 'column'} to this split`} onClick={() => addLane(lane.id)}>
                    <Plus size={12} />
                  </LaneCtl>
                  {/* A section arranges its own cells, so flipping is offered here even though a
                      section is top-level: the stages are fixed, the shape they take is not. */}
                  <LaneCtl title="Flip columns ↔ rows" onClick={() => setLaneOrientation(lane.id, orientation === 'rows' ? 'columns' : 'rows')}>
                    <ArrowLeftRight size={12} />
                  </LaneCtl>
                </>
              )}
              {!isSection && (
                <>
                  <CtlDivider />
                  <LaneCtl title="Insert a new lane after this one" onClick={() => insertLaneAfter(lane.id)}>
                    <BetweenHorizontalStart size={12} />
                  </LaneCtl>
                  <LaneCtl title="Duplicate this lane and its sub-lanes" onClick={() => duplicateLane(lane.id)}>
                    <CopyPlus size={12} />
                  </LaneCtl>
                </>
              )}
              <CtlDivider />
              <LaneCtl
                btnRef={btnRef}
                active={settingsOpen}
                title="Name, WIP limit and policy"
                onClick={() => setSettingsOpen((o) => !o)}
              >
                <Settings size={12} />
              </LaneCtl>
            </CtlGroup>
          )}
        </span>
        </div>
      </div>

      {/* Every cell is a drop target, and says which section it belongs to: an initiative never
          leaves its own. Its floor follows the level of detail, as a cards lane's does. */}
      <div
        data-cell-id={lane.id}
        data-section-id={sectionId}
        role="region"
        aria-label={`${lanePath(lanes, lane.id).join(' / ') || lane.name || 'Cell'} — ${count} initiative${count === 1 ? '' : 's'}`}
        className={cn(
          'flex min-w-0 flex-1 p-1',
          cellFloor(detail),
          detail === 'mini'
            ? 'flex-row flex-wrap content-start gap-1'
            : detail === 'compact'
              ? 'flex-col gap-card-gap-tight'
              : 'flex-col gap-card-gap',
        )}
      >
        {children}
      </div>

      {settingsOpen && (
        <LaneSettings
          lane={lane}
          top={Boolean(isSection)}
          anchorRef={btnRef}
          onClose={() => setSettingsOpen(false)}
          rename={(name) => renameLane(lane.id, name)}
          setWip={(w) => setLaneWip(lane.id, w)}
          wipHidden={!isSection}
          setPolicy={(text) => setLaneDescription(lane.id, text)}
          remove={() => {
            setSettingsOpen(false)
            removeWithConfirm()
          }}
        />
      )}
    </div>
  )
}

/** A tiny edit button. `light` for the pale sub-headers, dark otherwise. */
