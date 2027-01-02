/**
 * One lane, its header and the cells its cards sit in.
 *
 * The drag and lane mechanics belong here rather than in the board's composition: the canvas
 * decides which lanes to draw and in what order; a lane decides what a card does over it, where a
 * drop lands, and what the header offers. `Ctx` is the board's reading, passed once to every lane
 * so they agree (task 270).
 */

import { Fragment, Suspense, lazy, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Archive, ChevronDown, ChevronRight, ChevronsDown, ChevronsRight, Columns3, Hourglass, Plus, Rows3 } from 'lucide-react'
import type { Graph } from '@/domain/derive'
import { checklistProgress } from '@/domain/derive'
import { criteriaStates } from '@/domain/exitCriteria'
import { tagsOf } from '@/domain/board'
import { indexIssueTypes, unknownIssueType } from '@/domain/lookups'
import { leafMinWidth, type BoardDetail } from '@/domain/boardDetail'
import { lateStartDay } from '@/domain/due'
import { childrenOf, effectiveLaneKind, effectiveStage, isTopLevel, laneDepth, laneHoldsCards, subtreeIds, wipState } from '@/domain/lanes'
import { matchesFilters, type CardFilters, type FilterDisplay } from '@/domain/filters'
import { arrangeCards, type CardGrouping, type CardSort } from '@/domain/boardView'
import { STAGE_ACCENT, STAGE_COLUMN, stageTint, tintOn, WIP_PILL, WIP_SURFACE } from '@/lib/colors'
import { cn } from '@/lib/utils'
import type { Board, ExitCriterion, IssueType, Item, Lane, LaneKind, User } from '@/domain/types'
import type { BoardModel } from '@/domain/boardModel'
import { stripRole } from '@/domain/columnStrip'
import { useCoarsePointer, useHandheld } from '@/lib/viewport'
import { useStore } from '@/store'
import { Card, type CardParent } from '../Card'
import { LaneEditControls } from '../LaneCtl'
import { InlineEdit } from '../InlineEdit'
import { DropColumn } from '../DropColumn'
import { LaneInfo } from '../LaneInfo'
// The column-properties popover is opened by a control, so its form code is not part of the first
// board download. The lane header's info button stays static — it is on every lane.
const LaneSettings = lazy(() => import('../LaneSettings').then((module) => ({ default: module.LaneSettings })))
// Discovery's per-card hand-off action is only needed once a Ready to commit option draws it.
const SendToDelivery = lazy(() => import('../SendToDelivery').then((module) => ({ default: module.SendToDelivery })))

/** The lane header row: the name truly centred, with the edge controls pinned left and right. */
export const HEAD_ROW = 'grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1'

/**
 * The header's own measures, shared by every surface that draws a column — the cards flows, the
 * initiatives flow and the boundary workflow — so a column reads as the same object on each.
 *
 * A header is one 26px line (`--spacing-lane-head`). The levels are told apart by case and a
 * type step: a top-level column is in capitals at `text-body`, a sub-column stays at `text-meta`
 * in normal case, and both sit below the flow's own header and above the cards.
 */
export const LANE_HEAD = 'mx-1 mt-1 mb-0.5 flex min-h-lane-head flex-col justify-center rounded-md px-1.5'
export const LANE_TITLE = 'text-body font-semibold uppercase tracking-[0.02em] leading-[1.3] stack:leading-[1.3] pb-0'
export const LANE_SUBTITLE = 'text-meta font-semibold'
// Under a finger a name breaks between words only: whether it then fits beside the controls is
// measured (`useHeaderStack`), and when it does not it takes its own line rather than a broken word.
const LANE_NAME_BASE = 'min-w-0 break-words pointer-coarse:[overflow-wrap:normal] pb-px text-center leading-3 line-clamp-2 '
const STACK_NAME = 'stack:min-h-[2lh] stack:leading-3.5 stack:tracking-normal stack:[overflow-wrap:normal]'
export const LANE_NAME =
  LANE_NAME_BASE +
  // On a handheld screen a column is a page of its own and its name is read on one line: a word
  // broken over two ("BACKL / OG") is harder to read than one that ends in an ellipsis, and the
  // strip above the flow says the whole name.
  'handheld:block handheld:truncate handheld:leading-4 handheld:[-webkit-line-clamp:none] ' +
  STACK_NAME
const LANE_NAME_MINI = LANE_NAME_BASE + STACK_NAME
export const laneName = (detail: BoardDetail) => (detail === 'mini' ? LANE_NAME_MINI : LANE_NAME)
/** A Mini header on a handheld screen: tighter edges. */
export const MINI_HEAD = 'handheld:mx-0.5 handheld:px-0.5'
export const MINI_ROW =
  'stack:grid-cols-[auto_minmax(0,1fr)] stack:justify-items-center stack:gap-x-0 stack:gap-y-0.5 ' +
  'stack:[&>:nth-child(2)]:col-span-2 stack:[&>:nth-child(2)]:row-start-1 ' +
  'stack:[&>:nth-child(3)]:col-start-2 stack:[&>:nth-child(3)]:justify-self-stretch'

/**
 * What `data-stack` a column header carries. At Mini it is `mini`, which stacks only on a handheld
 * screen (a media condition in `index.css`). Under a finger on a wide screen the header measures its
 * name beside its controls — broken between words only, in two lines — and when it does not fit
 * there it says `cramped`, and the name takes its own line. A mouse never measures, so a fine
 * pointer's header is exactly what it was. `key` is whatever changes the name's room: its text, the
 * count beside it, the controls shown.
 */
export function useHeaderStack(mini: boolean, key: string) {
  const coarse = useCoarsePointer()
  const handheld = useHandheld()
  const measured = coarse && !handheld
  const ref = useRef<HTMLDivElement>(null)
  const [cramped, setCramped] = useState(false)
  const base = mini ? 'mini' : undefined
  useLayoutEffect(() => {
    const head = ref.current
    if (!measured || !head) {
      setCramped(false)
      return
    }
    const check = () => {
      const name = head.querySelector<HTMLElement>('[data-lane-name]')
      if (!name) return setCramped(false)
      const was = head.getAttribute('data-stack')
      if (base) head.setAttribute('data-stack', base)
      else head.removeAttribute('data-stack')
      const over = name.scrollWidth > name.clientWidth || name.scrollHeight > name.clientHeight
      if (was === null) head.removeAttribute('data-stack')
      else head.setAttribute('data-stack', was)
      setCramped(over)
    }
    check()
    let width = head.getBoundingClientRect().width
    const observer = new ResizeObserver(() => {
      const next = head.getBoundingClientRect().width
      if (Math.abs(next - width) < 0.5) return
      width = next
      check()
    })
    observer.observe(head)
    return () => observer.disconnect()
  }, [measured, base, key])
  return { ref, stack: measured && cramped ? 'cramped' : base }
}
/** The count beside a name: a 16px pill. */
export const LANE_COUNT = 'inline-flex h-4 shrink-0 items-center rounded-full px-1.5 text-micro leading-none tabular-nums'
/** A header control. The icon is 13px inside a 24px target, 44px for a finger. */
export const HEAD_CTL = 'tap grid h-6 w-6 shrink-0 place-items-center rounded-md transition'

/**
 * One column at a time, on a handheld screen.
 */
export const PAGED_SCROLL =
  'handheld:-mx-2 handheld:pl-2 handheld:snap-x handheld:snap-mandatory handheld:scroll-px-board-gap handheld:overscroll-x-contain ' +
  'handheld:pr-[calc(100%+1rem-var(--spacing-lane-page)-var(--spacing-board-gap))]'
export const FRAME_CLIP = 'handheld:overflow-clip'
export const PAGE_COLUMN = 'handheld:w-lane-page handheld:min-w-lane-page handheld:max-w-lane-page handheld:flex-none handheld:snap-start'
export const MINI_COLUMN = 'handheld:min-w-18'
/** The column classes for a level of detail. */
export const columnPage = (detail: BoardDetail) => (detail === 'mini' ? MINI_COLUMN : PAGE_COLUMN)

/** How tall an empty cell is at each level of detail: enough to drop into, and no more. */
export function cellFloor(detail: BoardDetail): string {
  return detail === 'mini' ? 'min-h-cell-floor-mini' : detail === 'compact' ? 'min-h-cell-floor-tight' : 'min-h-cell-floor'
}

/** The dashed footer action shared by Cards, Initiatives and Discovery's first column. */
export const ADD_FOOTER_BUTTON =
  'mx-auto flex min-h-[32px] w-fit items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-3 text-meta font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-100 hover:text-indigo-700 focus-visible:border-indigo-300 focus-visible:bg-indigo-100 focus-visible:text-indigo-700 pointer-coarse:min-h-[44px]'

/** A breached header: the board's own rose bar, its edge an inset ring so the tape runs edge to edge. */
export const OVER_HEAD = cn(WIP_SURFACE.over.header, 'border-0 ring-1 ring-inset ring-rose-300')
/**
 * The limit's own band along the header's top edge: the tape and the words for a breach, the
 * quiet rule and label for a column at its limit. One slim band either way, so a limited column's
 * header is no taller than its neighbours — the words belong to the band, not a strip beneath it.
 * Discovery and Delivery use the same warning language and colours for both states.
 */
export function WipBand({ wip, className }: { wip: 'at' | 'over'; className?: string }) {
  const over = wip === 'over'
  return (
    <div
      data-wip-stripe={over ? 'over' : undefined}
      className={cn(
        '-mx-1.5 flex h-3 shrink-0 items-stretch justify-center overflow-hidden rounded-t-md',
        over ? '' : cn('border-b', WIP_SURFACE.at.rule),
        className,
      )}
      style={over ? { backgroundImage: WIP_SURFACE.over.hazard } : undefined}
    >
      <span
        data-wip-label={wip}
        className={cn(
          'flex items-center gap-1 whitespace-nowrap px-1.5 text-micro leading-none',
          over ? cn('font-bold uppercase tracking-[0.04em]', WIP_SURFACE.over.rule) : 'font-medium',
        )}
      >
        {/* A breach is said three ways, none of them colour alone: the tape, the icon, the words. */}
        {over && <AlertTriangle size={10} className="shrink-0 text-[#fde047]" aria-hidden />}
        {WIP_SURFACE[wip].label}
      </span>
    </div>
  )
}

/** `--spacing-board-gap`: the gap between root columns, kept in step with that token. */
const BOARD_GAP_PX = 8
/** `gap-1` between the cells of one split. */
const SPLIT_GAP_PX = 4
/** A top-level column's 1px border on each side, inside its grid track. */
const TOP_COLUMN_BORDER_PX = 2
/** A folded top-level column's rail track. */
const ROOT_RAIL_PX = 36
/** A folded nested column's rail track. */
const NESTED_RAIL_PX = 48

/**
 * The least width a lane needs to draw every side-by-side leaf at this level's floor, including
 * the gaps between split cells. Recursive so a nested split asks for the room its own gap needs
 * rather than overflowing (and being clipped by) its parent column.
 *
 * A folded column needs only its rail, not a leaf's floor; a folded row spans its parent as a
 * horizontal strip, so it asks for no width and the widest open row sets the width.
 */
function minWidthUnder(
  lanes: Lane[],
  laneId: string,
  minLeaf: number,
  collapsed: Readonly<Record<string, boolean>> = {},
): number {
  if (collapsed[laneId]) return NESTED_RAIL_PX
  const kids = childrenOf(lanes, laneId)
  if (kids.length === 0) return minLeaf
  const lane = lanes.find((l) => l.id === laneId)
  const rows = (lane?.orientation ?? 'columns') === 'rows'
  const sizes = kids.map((k) =>
    collapsed[k.id] ? (rows ? 0 : NESTED_RAIL_PX) : minWidthUnder(lanes, k.id, minLeaf, collapsed),
  )
  if (rows) {
    const widest = Math.max(...sizes)
    return widest > 0 ? widest : NESTED_RAIL_PX
  }
  return sizes.reduce((sum, n) => sum + n, 0) + SPLIT_GAP_PX * (kids.length - 1)
}

/**
 * How many leaf columns sit side by side in a lane — the width it needs in leaf units.
 *
 * A split into columns sums its parts: those cells stand beside one another. A split into rows
 * takes the widest row, not the sum of the rows below it: Dev and Test stacked under In Progress
 * share the same horizontal room, and counting every cell in both rows once made one column five
 * leaf widths wide when it only ever shows three at a time. A folded lane claims no leaf unit:
 * its rail is its own fixed width, so its parent releases the share it no longer needs.
 */
function widthUnitsUnder(
  lanes: Lane[],
  laneId: string,
  collapsed: Readonly<Record<string, boolean>> = {},
): number {
  if (collapsed[laneId]) return 0
  const kids = childrenOf(lanes, laneId)
  if (kids.length === 0) return 1
  const units = kids.map((k) => widthUnitsUnder(lanes, k.id, collapsed))
  const lane = lanes.find((l) => l.id === laneId)
  return (lane?.orientation ?? 'columns') === 'rows'
    ? Math.max(...units)
    : units.reduce((sum, n) => sum + n, 0)
}

/**
 * One top-level column's root track: its share of the row is its side-by-side width in leaf
 * units (`widthUnitsUnder`), with a floor of that many minimum leaf widths — every leaf column
 * equally sized, split or not, and stacked rows counting once. `min` is the same floor in px,
 * for the grid's own minimum width (the scroll floor).
 *
 * At Mini on a wide window the four top-level columns share the board equally (`1fr`), so the
 * stages line up across every flow band. Each keeps at least its own header (`max-content`) and
 * the Mini leaf floor; tiles wrap inside, and the flow scrolls sideways only when headers together
 * need more room than the window has.
 */
function rootTrack(
  lanes: Lane[],
  lane: Lane,
  held: number | undefined,
  collapsed: boolean,
  miniLayout: boolean,
  minLeaf: number,
  collapsedLanes: Readonly<Record<string, boolean>> = {},
): { track: string; min: number } {
  if (held != null) return { track: `${held}px`, min: held }
  if (collapsed) return { track: `${ROOT_RAIL_PX}px`, min: ROOT_RAIL_PX }
  const min = minWidthUnder(lanes, lane.id, minLeaf, collapsedLanes) + TOP_COLUMN_BORDER_PX
  if (miniLayout) return { track: 'minmax(max-content, 1fr)', min }
  const units = widthUnitsUnder(lanes, lane.id, collapsedLanes)
  // Every cell is folded: the column keeps only its rails and its own header, with no leaf share.
  if (units === 0) return { track: `minmax(${min}px, max-content)`, min }
  return { track: `minmax(${min}px, ${units}fr)`, min }
}

export interface Ctx {
  lanes: Lane[]
  items: Item[]
  issueTypes: IssueType[]
  graph: Graph
  /** The people directory (to resolve card assignees). */
  users: User[]
  /** The boards, to resolve a card's tags wherever they are defined. */
  boards: Board[]
  editMode: boolean
  filters: CardFilters
  /** How cards outside the filters read: dimmed in place, or not drawn at all. */
  filterDisplay: FilterDisplay
  /** Card order inside each lane. */
  sort: CardSort
  /** Optional grouping of cards inside each lane. */
  grouping: CardGrouping
  /** External dependency (the boundary workflow) whose local dependents are highlighted. */
  boundaryId: string | null
  /** Multi-select group (shift+click). */
  multiSelect: string[]
  /** The open drawer's scoped connection reading, when it is one card's. */
  connectionScopeId: string | null
  toggleMultiSelect: (id: string) => void
  /** Tick or untick a criterion on a card from its Full face checklist. */
  toggleCriterionCheck: (itemId: string, criterionId: string) => void
  /** How much of a card this board draws: the dial's choice, or Full while designing. */
  detail: BoardDetail
  selectedItemId: string | null
  /** Cards to render. */
  boardItems: Item[]
  /** The item just created, so only its card takes the settle entrance. */
  arrivedItemId: string | null
  /** The ids that just became done, so only their completion stamps settle. */
  justDoneIds: ReadonlySet<string>
  /** The board being read — needed for the boundary links, which are about the edge of *this* board. */
  boardId: string
  /** The card waiting for a parent, if any. See `startParentPick`. */
  parentPickId: string | null
  /** The initiative waiting for a card, if any. See `startChildPick`. */
  childPickId: string | null
  effectiveLane: Map<string, string>
  /** The board's derived facts, built once for the render rather than per card. */
  model: BoardModel
  /** How long a card has sat in its lane, when the placement knows. See `ageDays`. */
  ageOf: (itemId: string) => number | undefined
  /** The ids an initiative filter narrows to, when one is active. See `initiativeScope`. */
  initiativeScope: ReadonlySet<string> | undefined
  interactive: boolean
  /** Whether this lane tree is a cards flow (Kind offered) rather than discovery. */
  cardsFlow: boolean
  /** Whether this lane tree is the board's discovery flow. */
  discovery?: boolean
  /**
   * The card in the air and the one gap it would land in. A lane has a single insertion
   * point rather than a target per card, so the lane never lights up as a second target.
   */
  drag: {
    itemId: string | null
    laneId: string | null
    index: number | null
    /** Why this lane would refuse the card in the air, when exit criteria block moving forward out of its cell. */
    refusal: string | null
    /** The lifted card's height, so the gap it leaves is the card's own shape. Its width is the
      lane's: a card fills the lane it lands in. */
    height: number | null
    /** The initiative the card in the air would become a child of, if one is under the pointer. */
    dropTargetId: string | null
    /** Every card the gesture is carrying: the whole selection when one of it is lifted. */
    groupIds: string[]
    /** Begin a lift from a press on a card. */
    start: (e: React.PointerEvent, itemId: string) => void
  }
  /** Open a card's panel — unless the press that led here was a drag. */
  openCard: (itemId: string) => void
  /** Open a card at its dependencies: Hierarchy, with its own connections showing. */
  openDependencies: (itemId: string) => void
  /** Open a dependency link's item where it lives — both on this board and beyond it. */
  openLink: (itemId: string) => void
  openItem: (id: string) => void
  splitLane: (laneId: string, orientation: 'columns' | 'rows', count?: number) => void
  addLane: (parentId: string) => void
  insertLaneAfter: (laneId: string) => void
  duplicateLane: (laneId: string) => void
  toggleCollapse: (laneId: string) => void
  collapsedLanes: Record<string, boolean>
  moveLane: (laneId: string, delta: number) => void
  setLaneOrientation: (laneId: string, orientation: 'columns' | 'rows') => void
  setLaneWip: (laneId: string, wipLimit: number | undefined) => void
  setLaneKind: (laneId: string, kind: LaneKind) => void
  setLaneDescription: (laneId: string, description: string | undefined) => void
  setLaneExitCriteria: (laneId: string, criteria: ExitCriterion[]) => void
  removeLane: (laneId: string) => void
  renameLane: (laneId: string, name: string) => void
  onAddCard: (laneId: string) => void
  /** Open the card context menu at a viewport position. */
  openCardMenu: (itemId: string, x: number, y: number) => void
}


function SwimlaneBoard({
  lane,
  columns,
  ctx,
  isRoot,
  gridRef,
  holdHeight,
  holdWidths,
}: {
  lane: Lane
  columns: Lane[]
  ctx: Ctx
  isRoot: boolean
  gridRef?: React.Ref<HTMLDivElement>
  holdHeight?: number | null
  holdWidths?: Record<string, number> | null
}) {
  const { lanes, editMode } = ctx
  const rowNames: string[] = []
  for (const col of columns) {
    for (const r of childrenOf(lanes, col.id)) if (!rowNames.includes(r.name)) rowNames.push(r.name)
  }
  // Each column of the grid is a page on a handheld screen, by the strip's rule; its header is the
  // element that snaps. A swimlane grid inside a page is part of that page, and scrolls within it.
  const isPage = (col: Lane) => stripRole(lanes, col.id, ctx.collapsedLanes) === 'column'
  const handheld = useHandheld()
  const miniLayout = ctx.detail === 'mini' && !handheld
  const minLeaf = leafMinWidth(ctx.detail)
  const inside = stripRole(lanes, lane.id, ctx.collapsedLanes) === 'inside'

  return (
    <div
      role="treeitem"
      aria-level={laneDepth(lanes, lane.id) + 1}
      aria-expanded
      data-lane-container=""
      className="flex min-h-0 w-full flex-1 flex-col"
    >
      {(editMode || lane.name) && (
        <div className="flex min-h-lane-head items-center justify-center border-b border-slate-300 bg-slate-100 px-1.5 text-center text-slate-800">
          {/* This band is the only header a transposed container gets — its lane tree is
              rendered as a grid, so no other header carries its name. The board's own band
              stays a label, as everywhere else: its identity is the board, not a lane. */}
          {editMode && !isRoot ? (
            <InlineEdit
              value={lane.name}
              onSave={(name) => ctx.renameLane(lane.id, name)}
              ariaLabel={`Rename ${lane.name || 'this lane'}`}
              title="Rename this lane"
              className={cn(LANE_TITLE, 'w-full self-stretch rounded-md text-center leading-tight transition hover:bg-slate-900/5')}
              inputClassName={cn('w-full self-stretch rounded-md bg-surface px-1 text-center text-slate-900 outline-none ring-1 ring-inset ring-indigo-300', LANE_TITLE)}
            />
          ) : (
            <span className={cn(LANE_NAME, LANE_TITLE)} title={lane.name || undefined}>{lane.name || 'Board'}</span>
          )}
        </div>
      )}
      <div
        role="group"
        ref={isRoot ? gridRef : undefined}
        data-lane-grid={isRoot ? '' : undefined}
        // The flow pages its columns to the right of this rail rather than under it.
        data-swimlane-root={isRoot ? '' : undefined}
        // The rows' names are a 160px rail; on a handheld screen a 2rem one that stays in view while
        // the columns page beneath it, their names turned on their side.
        className={cn(
          'grid w-full flex-1 min-h-0 handheld:[--swimlane-rail:2rem]',
          inside && 'handheld:overflow-x-auto handheld:overscroll-x-contain',
        )}
        style={{
          gridTemplateColumns: `var(--swimlane-rail, 160px) ${columns
            .map((c) => {
              // The same freeze and the same per-leaf shares as the ordinary row of columns:
              // the lane rail keeps its 160px, every column keeps the width the gesture
              // started with, and below the summed leaf floors the board scrolls.
              const held = holdWidths?.[c.id]
              if (held != null) return `${held}px`
              return handheld
                ? 'minmax(min-content, 1fr)'
                : rootTrack(lanes, c, undefined, false, miniLayout, minLeaf).track
            })
            .join(' ')}`,
          ...(miniLayout
            ? { width: '100%' }
            : isRoot && !handheld
              ? {
                  minWidth:
                    160 +
                    columns.reduce((sum, c) => sum + rootTrack(lanes, c, holdWidths?.[c.id], false, miniLayout, minLeaf).min, 0),
                }
              : {}),
          ...(isRoot && holdHeight != null ? { minHeight: holdHeight } : {}),
        }}
      >
        {/* column headers */}
        <div className="handheld:sticky handheld:left-0 handheld:z-10 handheld:bg-board-ground" />
        {columns.map((col) => (
          <div
            key={col.id}
            data-lane-col={col.id}
            data-column-id={isPage(col) ? col.id : undefined}
            // At Mini on a handheld screen its name is read the way a Mini header's is.
            data-stack={ctx.detail === 'mini' ? 'mini' : undefined}
            className={cn(
              HEAD_ROW,
              'min-h-lane-head gap-1.5 border-b border-slate-300 bg-slate-100 px-1.5 text-slate-800',
              isPage(col) && columnPage(ctx.detail),
            )}
          >
            <span />
            {editMode ? (
              <InlineEdit
                value={col.name}
                onSave={(name) => ctx.renameLane(col.id, name)}
                ariaLabel={`Rename ${col.name}`}
                title="Rename this lane"
                className={cn(LANE_TITLE, 'w-full self-stretch rounded-md text-center leading-tight transition hover:bg-slate-900/5')}
                inputClassName={cn('w-full self-stretch rounded-md bg-surface px-1 text-center text-slate-900 outline-none ring-1 ring-inset ring-indigo-300', LANE_TITLE)}
              />
            ) : (
              <span className={cn(laneName(ctx.detail), LANE_TITLE)} title={col.name || undefined}>{col.name}</span>
            )}
            <span className="flex justify-end">
              <span className="inline-flex h-4 shrink-0 items-center rounded-md bg-solid-slate-700 px-1.5 font-mono text-micro font-bold leading-none tabular-nums text-white">
                {countInLane(col.id, ctx)}
              </span>
            </span>
          </div>
        ))}

        {/* lane rows */}
        {rowNames.map((name) => {
          const railCount = columns.reduce((sum, col) => {
            const cell = childrenOf(lanes, col.id).find((r) => r.name === name)
            return sum + (cell ? countInLane(cell.id, ctx) : 0)
          }, 0)
          return (
            <Fragment key={name}>
              {/* A row's name is a sub-column's name turned on its side: the same size, in normal
                  case, so the columns above it stay the louder level. */}
              <div className="flex flex-col items-center justify-start rounded-lg border border-slate-300 bg-slate-100 px-1.5 py-1 text-center text-slate-700 handheld:sticky handheld:left-0 handheld:z-10 handheld:gap-1 handheld:px-0">
                <span className={cn(LANE_SUBTITLE, 'handheld:rotate-180 handheld:whitespace-nowrap handheld:[writing-mode:vertical-rl]')} title={name}>
                  {name}
                </span>
                <span className="mt-0.5 inline-flex h-4 w-fit items-center rounded-md bg-solid-slate-700 px-1.5 text-micro font-bold leading-none tabular-nums text-white">{railCount}</span>
              </div>
              {columns.map((col) => {
                const cell = childrenOf(lanes, col.id).find((r) => r.name === name)
                return (
                  <div key={col.id + name} className={cn('flex w-full flex-col', cellFloor(ctx.detail))}>
                    {cell ? (
                      <LaneBox lane={cell} ctx={ctx} isRoot={false} hideHeader holdWidths={holdWidths} />
                    ) : (
                      <div className="flex-1 rounded-md border border-dashed border-slate-300/60 bg-slate-100/40" />
                    )}
                  </div>
                )
              })}
            </Fragment>
          )
        })}
      </div>
    </div>
  )
}

/**
 * The card in the air. Carried in state rather than in a `dataTransfer`, because the board
 * draws the lifted card itself and a pointer drag has no `dataTransfer` to read from.
 */

export function LaneBox({
  lane,
  ctx,
  isRoot,
  hideHeader,
  gridRef,
  holdHeight,
  holdWidths,
}: {
  lane: Lane
  ctx: Ctx
  isRoot: boolean
  hideHeader?: boolean
  /** The root's row of columns — the thing whose height a lift holds. */
  gridRef?: React.Ref<HTMLDivElement>
  /** The height that row had when the gesture began, applied while a card is in the air. */
  holdHeight?: number | null
  /** The width each column had when the gesture began, so a lift cannot change it. */
  holdWidths?: Record<string, number> | null
}) {
  const { lanes, issueTypes, graph, editMode, boardItems, effectiveLane } = ctx
  const [settingsOpen, setSettingsOpen] = useState(false)
  const settingsBtnRef = useRef<HTMLButtonElement>(null)
  const kids = childrenOf(lanes, lane.id)
  const top = isTopLevel(lanes, lane.id)
  const stage = lane.stage ?? effectiveStage(lanes, lane.id)
  const parent = lane.parentId ? lanes.find((l) => l.id === lane.parentId) : undefined
  const siblings = lane.parentId ? childrenOf(lanes, lane.parentId) : []
  const sibIdx = siblings.findIndex((s) => s.id === lane.id)
  const canMovePrev = sibIdx > 0
  const canMoveNext = sibIdx >= 0 && sibIdx < siblings.length - 1
  const parentOrientation = parent?.orientation ?? 'columns'
  // A top-level column folds away, and so does any nested lane — a cell of a columns-split, a
  // row of a rows-split, or a leaf. Never the board itself, which would leave nothing, and never
  // a transposed swimlane cell, whose header is the shared row/column grid rather than its own.
  const canCollapse = !isRoot && !hideHeader
  const collapsed = ctx.collapsedLanes[lane.id] === true && canCollapse
  // A *column* is a place the eye stops when the flow pages, by the rule the strip lists with
  // (`stripRole`): its root element carries `data-column-id` and is a page. What sits inside a
  // column — a row of a rows-split, a split inside that row — is part of its page, never a page.
  const role = stripRole(lanes, lane.id, ctx.collapsedLanes)
  const isColumn = !isRoot && !hideHeader && role === 'column'
  const handheld = useHandheld()
  const inside = role === 'inside'
  const page = isColumn ? columnPage(ctx.detail) : undefined
  // At Mini on a handheld screen a column is a few tiles wide: its header says the name and the
  // count, and the controls that would leave the name no room wait for a wider reading.
  const mini = ctx.detail === 'mini'
  // At Mini on a wide window a column is as wide as its own header; on a handheld screen the
  // columns still share the board's width one page-sized strip at a time (see `columnPage`).
  const miniLayout = mini && !handheld
  const minLeaf = leafMinWidth(ctx.detail)
  const roomy = mini ? 'handheld:hidden' : undefined
  // A nested split cell at Mini is narrower than a stage column: keep its fold control and
  // name, and let the secondary queue/info controls wait so the name stays whole.
  const denseControls = miniLayout && !top ? 'hidden' : undefined
  const typeIndex = useMemo(() => indexIssueTypes(issueTypes), [issueTypes])
  const typeOf = (typeId: string): IssueType => typeIndex.get(typeId) ?? unknownIssueType(typeId)

  const countInLane = (laneId: string) => {
    const ids = new Set(subtreeIds(lanes, laneId))
    return boardItems.filter((i) => {
      const lid = effectiveLane.get(i.id)
      return lid !== undefined && ids.has(lid)
    }).length
  }
  const wip = wipState(countInLane(lane.id), lane.wipLimit)
  const askConfirm = useStore((s) => s.askConfirm)
  const archiveDoneInLane = useStore((s) => s.archiveDoneInLane)
  const canArchiveDone =
    top && ctx.cardsFlow && !ctx.discovery && !ctx.editMode && ctx.interactive && stage === 'done'
  const doneArchiveCount = canArchiveDone ? countInLane(lane.id) : 0
  const archiveDoneLabel =
    doneArchiveCount > 0
      ? `Archive ${doneArchiveCount} done card${doneArchiveCount === 1 ? '' : 's'}`
      : undefined
  const requestArchiveDone = () => {
    if (doneArchiveCount === 0) return
    askConfirm({
      title: `Archive ${doneArchiveCount} done card${doneArchiveCount === 1 ? '' : 's'}?`,
      body: 'They leave the board and stay restorable from the Archive.',
      confirmLabel: 'Archive',
      onConfirm: () => archiveDoneInLane(lane.id),
    })
  }
  const headStack = useHeaderStack(
    mini,
    `${lane.name}|${countInLane(lane.id)}|${lane.wipLimit ?? ''}|${ctx.editMode}|${collapsed}|${archiveDoneLabel ?? ''}`,
  )

  // One lane, one item of the tree: its own path, its own count, and the level its nesting puts
  // it at. The label is the sentence a screen reader reads on arrival.
  // The level is the tree's own fact. No name: a lane contains the cards, and a container whose
  // visible text is not in its accessible name is a contradiction — the nesting and the header
  // inside it say what it is.
  const level = laneDepth(lanes, lane.id) + 1

  // A cards lane is removed only when it holds no card — deletion never moves work. The refusal is
  // said on the control, not discovered after the confirmation.
  const holdsCards = laneHoldsCards(lanes, graph.placements, lane.id)
  const canRemove = !holdsCards
  const discovery = Boolean(ctx.discovery)
  const header = (isLeafCell: boolean) => {
    // One header, at every depth — a shelf, not a card. A white plate with an edge and a shadow
    // made every column repeat the card's own treatment and compete with the work it named; a
    // saturated bar did the opposite and out-shouted the cards it held. A soft tint of the stage's
    // hue with dark ink is the middle: the column is still identified by its colour, but the cards
    // — and a blocked card or a breach — are what the eye catches first.
    const over = wip === 'over'
    const at = wip === 'at'
    const count = countInLane(lane.id)
    // Only a breach paints a solid bar; a stage header is a tint with dark text.
    const darkHeader = !collapsed && over
    // A limit is an alarm, so at/over keeps its tinted pill; a top-level stage column wears its
    // stage tint and a white count; a nested cell keeps the quiet white count.
    const stageTone = Boolean(stage) && (top || !isLeafCell)
    const pill = over
      ? WIP_PILL.over
      : at
        ? WIP_PILL.at
        : stageTone && stage
          ? STAGE_COLUMN[stage].count
          : undefined
    // The header's controls wear the header's own ink: white on a breach, the stage's shade on a
    // stage-toned header, slate everywhere else — a folded row included, whose ground is slate
    // whatever its load.
    const ctlTone = darkHeader
      ? 'text-white/85 hover:bg-white/15 hover:text-white'
      : stageTone && stage && !collapsed
        ? STAGE_COLUMN[stage].fold
        : 'text-slate-600 hover:bg-slate-200 hover:text-slate-800'
    const groupTone = darkHeader ? 'text-white/80' : stageTone && stage ? STAGE_COLUMN[stage].fold.split(' ')[0] : 'text-slate-500'
    const infoTone = darkHeader
      ? 'text-white hover:bg-white/20'
      : collapsed
        ? 'text-slate-500 hover:bg-slate-200'
        : stage
          ? STAGE_COLUMN[stage].info
          : 'text-slate-600 hover:bg-slate-200 hover:text-slate-800'
    // A top-level column is in capitals one type step up; a cell of a split stays at micro in normal case.
    const titleType = top ? LANE_TITLE : LANE_SUBTITLE
    return (
      <div
        ref={headStack.ref}
        data-lane-header
        data-lane-group={!isLeafCell ? '' : undefined}
        data-wip={wip ?? undefined}
        data-stack={headStack.stack}
        className={cn(
          LANE_HEAD,
          mini && MINI_HEAD,
          collapsed
            ? // A collapsed row says so in its own right: a dashed edge and a muted ground, so
              // it reads as folded away rather than as a row that happens to be short.
              'border border-dashed border-slate-300 bg-slate-100/80 text-slate-500'
            : // Going over is the one state that repaints the shelf. At the limit keeps the stage
              // header and only adds the quiet band along its top.
              over
                ? OVER_HEAD
                : stageTone && stage
                ? STAGE_COLUMN[stage].header
                : top
                  ? 'bg-surface/60 text-slate-700'
                  : 'border border-slate-200 bg-surface/75 text-slate-700',
          ctx.drag.itemId && !isLeafCell && 'cursor-not-allowed',
        )}
      >
        {/* The limit's band belongs to the header's top edge: the tape and the words for a
            breach, the quiet rule for a column at its limit. */}
        {/* At Mini on a handheld screen the tape would make this header taller than its
            neighbours: the solid rose, the mark beside the count and the count itself say it. */}
        {wip && !collapsed && <WipBand wip={wip} className={mini ? 'handheld:hidden' : undefined} />}
        {/* Name centred, the fold control pinned left; the count, the policy and the way to add
            work pinned right — one row, whatever the lane's depth and whether the edge controls
            are present at all. */}
        <div className={cn(HEAD_ROW, MINI_ROW)}>
          <span className={cn('flex items-center gap-1', roomy)}>
            {canCollapse ? (
              <button
                onClick={(e) => { e.stopPropagation(); ctx.toggleCollapse(lane.id) }}
                className={cn(HEAD_CTL, ctlTone, roomy)}
                title={collapsed ? 'Expand' : `Collapse ${parentOrientation === 'columns' ? 'column' : 'row'}`}
              >
                {collapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
              </button>
            ) : null}
            {!isLeafCell ? (
              <span
                aria-hidden
                data-lane-group-icon=""
                className={cn('grid h-4 w-4 shrink-0 place-items-center rounded', groupTone, roomy)}
              >
                {(lane.orientation ?? 'columns') === 'rows' ? <Rows3 size={11} /> : <Columns3 size={11} />}
              </span>
            ) : null}
          </span>
          {/* The name is the lane's own, so in edit mode it is edited where it is read —
              no trip to the settings popover to type a word. Out of edit mode it is a
              label like any other: the board is for working, not for designing. */}
          {editMode && !isRoot ? (
            <InlineEdit
              value={lane.name}
              onSave={(name) => ctx.renameLane(lane.id, name)}
              ariaLabel={`Rename ${lane.name || 'this lane'}`}
              title="Rename this lane"
              // The name fills its row: a line of small text is a mean thing to ask anyone to
              // hit, so the field is the row's whole height and width. A ring, not a border —
              // the header bar and everything under it must not shift the moment a name is
              // clicked.
              className={cn(
                titleType,
                'w-full self-stretch rounded-md text-center leading-tight transition',
                darkHeader ? 'hover:bg-white/15' : 'hover:bg-slate-900/5',
              )}
              inputClassName={cn(
                'w-full self-stretch rounded-md bg-surface px-1 text-center text-slate-900 outline-none ring-1 ring-inset ring-indigo-300',
                titleType,
              )}
            />
          ) : (
            <span
              className={cn(
                laneName(ctx.detail),
                titleType,
                !isLeafCell &&
                  (lane.orientation ?? 'columns') === 'columns' &&
                  !mini &&
                  'handheld:sticky handheld:left-[1.125rem] handheld:max-w-[calc(var(--spacing-lane-page)-6rem)] handheld:justify-self-start handheld:text-left',
              )}
              data-lane-name
              title={lane.name || undefined}
            >
              {lane.name || 'Board'}
            </span>
          )}
          <span className={cn('flex items-center justify-end gap-1', mini && 'handheld:justify-center')}>
            <span
              data-lane-count
              className={cn(
                LANE_COUNT,
                pill ? cn('font-bold', pill) : 'bg-surface/70 font-semibold text-slate-600 ring-1 ring-slate-300/60',
              )}
              title={
                over
                  ? `Over its WIP limit — ${count} ${discovery ? 'option' : 'card'}${count === 1 ? '' : 's'}, limit ${lane.wipLimit}`
                  : at
                    ? `At its limit — ${count} of ${lane.wipLimit}; the next ${discovery ? 'option' : 'card'} would exceed it`
                    : `${count} ${discovery ? 'option' : 'card'}${count === 1 ? '' : 's'}${lane.wipLimit !== undefined ? ` of ${lane.wipLimit}` : ''}`
              }
            >
              {over && mini && <AlertTriangle size={10} data-wip-mark className="mr-0.5 hidden shrink-0 handheld:block" aria-hidden />}
              {count}
              {lane.wipLimit !== undefined ? `/${lane.wipLimit}` : ''}
            </span>
            {ctx.cardsFlow && effectiveLaneKind(lanes, lane.id) === 'queue' && (
              <span
                className={cn(
                  'grid h-6 w-4 shrink-0 place-items-center',
                  darkHeader ? 'text-white/80' : 'text-slate-600',
                  roomy,
                  denseControls,
                )}
                title="Queue: work waits here"
                role="img"
                aria-label="Queue"
              >
                <Hourglass size={12} />
              </span>
            )}
            {archiveDoneLabel && (
              <button
                type="button"
                data-archive-done={lane.id}
                onClick={(e) => {
                  e.stopPropagation()
                  requestArchiveDone()
                }}
                className={cn(HEAD_CTL, ctlTone, roomy)}
                title={archiveDoneLabel}
                aria-label={archiveDoneLabel}
              >
                <Archive size={13} strokeWidth={2.25} aria-hidden />
              </button>
            )}
            {(lane.description || (lane.exitCriteria?.length ?? 0) > 0) && (
              <span className={cn('contents', roomy, denseControls)}>
                <LaneInfo policy={lane.description} criteria={lane.exitCriteria} tone={infoTone} />
              </span>
            )}
            {editMode && !isRoot && (
              // The same two controls the initiatives flow and template editor use — inline on
              // the right, as on those surfaces.
              <LaneEditControls
                isLeafCell={isLeafCell}
                top={top}
                orientation={lane.orientation}
                horizontal={parentOrientation !== 'rows'}
                canMovePrev={canMovePrev}
                canMoveNext={canMoveNext}
                onMove={(d) => ctx.moveLane(lane.id, d)}
                onSplit={(o) => ctx.splitLane(lane.id, o)}
                onAdd={() => ctx.addLane(lane.id)}
                onFlip={() => ctx.setLaneOrientation(lane.id, (lane.orientation ?? 'columns') === 'rows' ? 'columns' : 'rows')}
                onInsert={() => ctx.insertLaneAfter(lane.id)}
                onDuplicate={() => ctx.duplicateLane(lane.id)}
                onRemove={() => ctx.removeLane(lane.id)}
                canRemove={canRemove}
                removeReason="This lane holds cards. Move them out first"
                onSettings={setSettingsOpen}
                settingsActive={settingsOpen}
                settingsBtnRef={settingsBtnRef}
              />
            )}
          </span>
        </div>
        {settingsOpen && (
          <Suspense fallback={null}>
            <LaneSettings
              lane={lane}
              anchorRef={settingsBtnRef}
              onClose={() => setSettingsOpen(false)}
              rename={(name) => ctx.renameLane(lane.id, name)}
              setWip={(w) => ctx.setLaneWip(lane.id, w)}
              setKind={ctx.cardsFlow ? (k) => ctx.setLaneKind(lane.id, k) : undefined}
              effectiveKind={effectiveLaneKind(lanes, lane.id)}
              setPolicy={(text) => ctx.setLaneDescription(lane.id, text)}
              setCriteria={(criteria) => ctx.setLaneExitCriteria(lane.id, criteria)}
            />
          </Suspense>
        )}
      </div>
    )
  }

  // A folded column becomes a vertical strip, because it has to fit in a row of columns and a
  // strip is what a column looks like when it has no width. A folded row becomes the same strip
  // laid horizontally: it keeps the same inset from its parent, rounded accent border, expand
  // control, count and name, and hides the cards or cells below it. The strip wears the lane's own
  // accent, so a folded lane is identifiable from across the board without being read — the point
  // of folding it rather than deleting it: it is still there, and still this lane.
  if (collapsed) {
    const accent = wip === 'over' ? '#e11d48' : stage ? STAGE_ACCENT[stage] : undefined
    const count = countInLane(lane.id)
    const accentTint = wip === 'over' ? tintOn(accent!, 0.18) : stage ? stageTint(stage, 0.18) : undefined
    const accentStyle = accent
      ? {
          backgroundColor: accentTint,
          // Longhands, not the `borderColor` shorthand: mixing a shorthand here with the
          // column's longhand top accent makes React drop the colour when the rail expands.
          borderTopColor: accent,
          borderRightColor: accent,
          borderBottomColor: accent,
          borderLeftColor: accent,
        }
      : undefined
    const stripButton = cn(
      'tap grid h-7 w-7 shrink-0 place-items-center rounded-md transition',
      wip === 'over' ? 'text-rose-700 hover:bg-rose-100' : 'text-slate-700 hover:bg-surface/70',
    )
    const countPill = cn(
      'grid h-5 min-w-5 shrink-0 place-items-center rounded-full px-1 text-micro font-bold tabular-nums',
      wip === 'over' ? WIP_PILL.over : wip === 'at' ? WIP_PILL.at : 'bg-surface/80 text-slate-700 ring-1 ring-slate-300/70',
    )
    const countTitle = `${count} ${discovery ? 'option' : 'card'}${count === 1 ? '' : 's'}${
      wip === 'over'
        ? ', over its limit'
        : wip === 'at'
          ? `, at its limit of ${lane.wipLimit}; the next ${discovery ? 'option' : 'card'} would exceed it`
          : ''
    }`
    if (parentOrientation === 'columns') {
      return (
        <div
          role="treeitem"
          aria-level={level}
          aria-expanded={false}
          // A folded column is listed in the strip — it is how a reader gets back to it — but it is not
          // a page: it keeps its rail's width and nothing snaps to it.
          data-column-id={isColumn ? lane.id : undefined}
          className={cn(
            'flex h-full min-h-0 w-full flex-col items-center gap-2 overflow-hidden rounded-lg border border-slate-300 py-2',
            ctx.discovery && wip !== 'over' && 'border-dashed',
          )}
          style={accentStyle}
        >
          <button onClick={() => ctx.toggleCollapse(lane.id)} className={stripButton} title="Expand">
            <ChevronsRight size={13} />
          </button>
          <span data-lane-count className={countPill} title={countTitle}>
            {count}
          </span>
          {archiveDoneLabel && (
            <button
              type="button"
              data-archive-done={lane.id}
              onClick={requestArchiveDone}
              className={stripButton}
              title={archiveDoneLabel}
              aria-label={archiveDoneLabel}
            >
              <Archive size={13} strokeWidth={2.25} aria-hidden />
            </button>
          )}
          <button onClick={() => ctx.toggleCollapse(lane.id)} className="tap flex min-h-0 flex-1 items-center justify-center" title="Expand">
            <span
              className={cn(
                'rotate-180 whitespace-nowrap text-meta font-semibold uppercase tracking-wide [writing-mode:vertical-rl]',
                wip === 'over' ? 'text-rose-800' : 'text-slate-600',
              )}
            >
              {lane.name}
            </span>
          </button>
        </div>
      )
    }
    return (
      <div
        role="treeitem"
        aria-level={level}
        aria-expanded={false}
        className={cn(
          'm-1.5 flex min-h-lane-head items-center gap-2 overflow-hidden rounded-lg border border-slate-300 px-2 py-1',
          ctx.discovery && wip !== 'over' && 'border-dashed',
        )}
        style={accentStyle}
      >
        <button onClick={() => ctx.toggleCollapse(lane.id)} className={stripButton} title="Expand">
          <ChevronsDown size={13} />
        </button>
        <button onClick={() => ctx.toggleCollapse(lane.id)} className="tap flex min-h-0 min-w-0 flex-1 items-center justify-start" title="Expand">
          <span
            className={cn(
              'truncate text-meta font-semibold uppercase tracking-wide',
              wip === 'over' ? 'text-rose-800' : 'text-slate-600',
            )}
          >
            {lane.name}
          </span>
        </button>
        <span data-lane-count className={countPill} title={countTitle}>
          {count}
        </span>
        {archiveDoneLabel && (
          <button
            type="button"
            data-archive-done={lane.id}
            onClick={requestArchiveDone}
            className={stripButton}
            title={archiveDoneLabel}
            aria-label={archiveDoneLabel}
          >
            <Archive size={13} strokeWidth={2.25} aria-hidden />
          </button>
        )}
      </div>
    )
  }

  if (kids.length > 0) {
    const orientation = lane.orientation ?? 'columns'
    const stacked = orientation === 'rows'
    // The last row that is still open takes the remaining height; when the last row folds away,
    // the row above it grows so the folded strip sits flush at the bottom of the column.
    const lastOpenRow = stacked
      ? kids.reduce((last, k, i) => (ctx.collapsedLanes[k.id] ? last : i), -1)
      : -1

    // Columns-of-rows (leanKit swimlanes): render one shared grid so lanes span the
    // columns and every cell in a lane stretches to the lane's height.
    const transposable =
      orientation === 'columns' &&
      kids.length >= 2 &&
      kids.every((k) => (k.orientation ?? 'columns') === 'rows' && childrenOf(lanes, k.id).length > 0)
    if (transposable && !collapsed) {
      return (
        <SwimlaneBoard
          lane={lane}
          columns={kids}
          ctx={ctx}
          isRoot={isRoot}
          gridRef={gridRef}
          holdHeight={holdHeight}
          holdWidths={holdWidths}
        />
      )
    }

    return (
      <div
        role="treeitem"
        aria-level={level}
        aria-expanded={!collapsed}
        data-lane-container=""
        data-column-id={isColumn ? lane.id : undefined}
        className={cn(
          'relative flex h-full min-h-0 w-full flex-1 flex-col',
          page,
          // A top-level column is the object: a light ground, one thin stage edge, and a dark
          // header in the stage colour. A nested cell sits on its section's tint and needs no
          // frame; the air beside it is enough. Only a breach repaints the column.
          top && cn('overflow-hidden rounded-xl border', FRAME_CLIP),
          top && (wip === 'over' ? WIP_SURFACE.over.lane : stage ? STAGE_COLUMN[stage].surface : 'border-slate-300/80 bg-slate-100'),
          top && discovery && wip !== 'over' && 'border-dashed',
          !top && wip === 'over' ? WIP_SURFACE.over.cell : '',
        )}
      >
        {/* The root of the cards workflow is the board's whole flow, not a lane: its name is
            already the section's, and its count is the section's too. A header here would be a
            second title over the columns. */}
        {!hideHeader && !isRoot && (editMode || lane.name) && header(false)}
        {!collapsed && (
        <div
            role="group"
            ref={isRoot ? gridRef : undefined}
            data-lane-grid={isRoot ? '' : undefined}
            className={cn(
              'flex w-full flex-1 min-h-0',
              // Stacked rows get a gap, and so do nested cells: a split is air between two
              // columns of the one column, not a rule drawn through it. A gap plus each cell's
              // own header shelf is what says where one cell ends and the next begins.
              stacked
                ? 'flex-col gap-1'
                : cn(
                    'grid',
                    'handheld:[--rail-track:minmax(36px,max-content)] handheld:[--rail-track-nested:minmax(48px,max-content)]',
                    isRoot ? 'gap-board-gap' : 'gap-1 handheld:[--split-floor:min-content]',
                    // Inside a page (a split in a row of a rows-split), the cells keep their width
                    // and the page scrolls them sideways rather than clipping the ones past its edge.
                    inside && 'handheld:overflow-x-auto handheld:overscroll-x-contain',
                  ),
            )}
            style={{
              ...(miniLayout ? { contain: 'inline-size' } : {}),
              ...(orientation === 'columns'
                ? {
                    // Freeze the tracks the gesture started with, so taking a card out does not
                    // re-measure every column under the reader's hand — at every depth.
                    gridTemplateColumns: kids
                      .map((k) => {
                        const held = holdWidths?.[k.id]
                        if (held != null) return `${held}px`
                        if (ctx.collapsedLanes[k.id]) return isRoot ? 'var(--rail-track, 36px)' : 'var(--rail-track-nested, 48px)'
                        // Root columns share the row per leaf cell (see `rootTrack`): every
                        // leaf column equally sized, with the per-leaf floor below.
                        if (isRoot) {
                          if (handheld) return 'minmax(min-content, 1fr)'
                          return rootTrack(lanes, k, undefined, false, miniLayout, minLeaf, ctx.collapsedLanes).track
                        }
                        if (handheld) return 'minmax(var(--split-floor, 196px), 1fr)'
                        // A split's cells share in proportion to the side-by-side leaves
                        // inside them: a simple cell takes one share and a cell that is itself
                        // split into columns takes as many shares as it shows at once. Every
                        // open leaf keeps the level's own floor, gaps included, so a nested split
                        // can never be squeezed under its cards and clipped by the parent column.
                        // A folded leaf keeps only its rail, and gives its share back.
                        const units = widthUnitsUnder(lanes, k.id, ctx.collapsedLanes)
                        const min = minWidthUnder(lanes, k.id, minLeaf, ctx.collapsedLanes)
                        return units === 0 ? `minmax(${min}px, max-content)` : `minmax(${min}px, ${units}fr)`
                      })
                      .join(' '),
                    // Below the summed floors the board scrolls sideways rather than
                    // squishing leaf columns under their minimum.
                    ...(miniLayout ? { width: '100%' } : isRoot && !handheld
                        ? {
                            minWidth:
                              kids.reduce(
                                (sum, k) =>
                                  sum +
                                  rootTrack(
                                    lanes,
                                    k,
                                    holdWidths?.[k.id],
                                    Boolean(ctx.collapsedLanes[k.id]),
                                    miniLayout,
                                    minLeaf,
                                    ctx.collapsedLanes,
                                  ).min,
                                0,
                              ) +
                              BOARD_GAP_PX * Math.max(0, kids.length - 1),
                          }
                        : {}),
                  }
                : {}),
              // A lift takes its card out of the column, and the tallest column is what sets the
              // row's height. Holding the row at its starting height keeps the workflow from
              // jumping mid-drag: the columns keep their full height, so the gap under the
              // pointer is still where the drop looks for it, and the board gives the space back
              // once the card is down.
              ...(isRoot && holdHeight != null ? { minHeight: holdHeight } : {}),
            }}
          >
            {kids.map((k, i) => (
              <div
                key={k.id}
                data-lane-col={k.id}
                style={
                  miniLayout && !ctx.collapsedLanes[k.id]
                    ? { minWidth: minWidthUnder(lanes, k.id, minLeaf, ctx.collapsedLanes) }
                    : undefined
                }
                className={cn(
                  'flex min-h-0 min-w-0 flex-col',
                  // Rows size to their content (+ buffer); only the last row stretches
                  // to fill the column's remaining height.
                  stacked
                    // A folded row is its header and no more — no height of its own, and no
                    // margin of its own either: the header already carries the spacing that
                    // separates it from the rows beside it, and adding to that is what made it
                    // stand out as different.
                    ? cn('w-full', ctx.collapsedLanes[k.id] ? 'shrink-0' : i === lastOpenRow && 'grow')
                    : cn(
                        'flex-1',
                        isRoot && !ctx.collapsedLanes[k.id] && cn('overflow-hidden rounded-xl', FRAME_CLIP),
                        // A folded rail inside a column needs air from that column's edge; without
                        // it the parent's rounded overflow still shaves the rail's outline.
                        !isRoot && ctx.collapsedLanes[k.id] && 'm-1.5',
                      ),
                )}
              >
                <LaneBox lane={k} ctx={ctx} isRoot={false} holdWidths={holdWidths} />
              </div>
            ))}
        </div>
        )}
      </div>
    )
  }

  // Every narrowing here reads the filter panel — including its text criterion. The
  // top-bar search is a cross-board finder; it no longer also filters these columns,
  // and a deep-linked ?q= lands in the text filter instead (see App).
  const matches = (item: (typeof boardItems)[number]) =>
    matchesFilters(item, ctx.filters, ctx.model.status.get(item.id)?.resolved ?? false, Date.now(), ctx.ageOf(item.id), ctx.initiativeScope, stage)
  const cards = boardItems
    .filter((i) => effectiveLane.get(i.id) === lane.id)
    .filter((i) => ctx.filterDisplay === 'dim' || matches(i))
  const arranged = arrangeCards(cards, {
    sort: ctx.sort,
    grouping: ctx.grouping,
    issueTypes,
  })

  return (
    <div
      // A cell is an item of the tree: a screen reader announces "In Progress / Dev, 2 cards" and
      // the cards inside it are its contents, rather than one undifferentiated board. `data-lane-cell`
      // marks it as a cell for the tests — the tree nests, so a role alone cannot say which.
      role="treeitem"
      data-lane-cell
      data-column-id={isColumn ? lane.id : undefined}
      aria-level={level}
      className={cn(
        'relative flex h-full min-h-0 w-full flex-1 flex-col',
        // A Mini column may be as narrow as its header asks for; the other levels keep a
        // card's minimum reading width. A row of a split shares its column's width.
        mini ? 'min-w-0' : 'min-w-[196px]',
        page ?? (mini && MINI_COLUMN),
        // A top-level column is the object: a light ground, one thin stage edge, and a dark
        // header in the stage colour. A nested cell sits on its section's tint and needs none of
        // the frame; the air beside it is enough. Only a breach repaints the column.
        top && 'overflow-hidden rounded-xl border',
        top && (wip === 'over' ? WIP_SURFACE.over.lane : stage ? STAGE_COLUMN[stage].surface : 'border-slate-300/80 bg-slate-100'),
        top && ctx.discovery && wip !== 'over' && 'border-dashed',
        !top && wip === 'over' ? WIP_SURFACE.over.cell : '',
      )}
    >
      {!hideHeader && header(true)}
      <DropColumn
        laneId={lane.id}
        dense={ctx.detail === 'mini'}
        tight={ctx.detail === 'compact'}
        contained={miniLayout}
        draggingId={ctx.drag.itemId}
        draggingIds={ctx.drag.groupIds}
        draggingHeight={ctx.drag.height}
        at={ctx.drag.laneId === lane.id ? ctx.drag.index : null}
        refusal={ctx.drag.laneId === lane.id ? ctx.drag.refusal : null}
        items={arranged.map(({ card: c, group }) => {
          const pid = ctx.model.parentOf.get(c.id)
          const p = pid ? ctx.model.itemsById.get(pid) : undefined
          const parent: CardParent | undefined = p ? { id: p.id, title: p.title, type: typeOf(p.typeId) } : undefined
          const roll = ctx.model.rollup.get(c.id)!
          // A card outside the active filters is still on the board in Dim mode; only its
          // emphasis changes. Hide mode has already removed it above.
          const filteredOut = ctx.filterDisplay === 'dim' && !matches(c)
          const stage = ctx.effectiveLane.get(c.id) ? effectiveStage(lanes, ctx.effectiveLane.get(c.id)!) : undefined
          const criteria = criteriaStates(c, lanes, lane.id)
          const exitCriteria =
            criteria.length > 0
              ? {
                  done: criteria.filter((criterion) => criterion.done).length,
                  total: criteria.length,
                  items: criteria,
                  nested: criteria.some((criterion) => criterion.laneId !== lane.id),
                }
              : undefined
          // The pick's root is the card the edge is being formed for: it keeps its place and its
          // ring while everything that is not a choice recedes. Waiting for a parent, only the
          // initiatives are choices — and not the card's current parent, which would change
          // nothing. Choosing a card for an initiative, the cards already under it are the link
          // that is already there, and an initiative is not a card at all.
          const pickRoot = ctx.parentPickId === c.id || ctx.childPickId === c.id
          const currentParent = ctx.parentPickId ? ctx.model.parentOf.get(ctx.parentPickId) : undefined
          const picking =
            !pickRoot &&
            ((ctx.parentPickId !== null &&
              (typeOf(c.typeId).name !== 'Initiative' || c.id === currentParent)) ||
              (ctx.childPickId !== null &&
                (typeOf(c.typeId).name === 'Initiative' || ctx.model.parentOf.get(c.id) === ctx.childPickId)))
          const sendable =
            ctx.discovery &&
            ctx.interactive &&
            !ctx.editMode &&
            stage === 'readyToCommit' &&
            !filteredOut &&
            !picking
          const cardNode = (
            <Card
              key={c.id}
              item={c}
              type={typeOf(c.typeId)}
              detail={ctx.detail}
              arriving={ctx.arrivedItemId === c.id}
              freshDone={ctx.justDoneIds.has(c.id)}
              parent={parent}
              selected={ctx.selectedItemId === c.id}
              dropTarget={ctx.drag.dropTargetId === c.id}
              boundary={ctx.boundaryId ? ctx.model.openDependencies.get(c.id)?.has(ctx.boundaryId) === true : false}
              openDependencies={ctx.model.openDependencies.get(c.id)?.size ?? 0}
              openDependencyItems={[...(ctx.model.openDependencies.get(c.id) ?? [])]
                .map((id) => ctx.model.itemsById.get(id))
                .filter((item): item is Item => Boolean(item))}
              multi={ctx.multiSelect.includes(c.id)}
              dimmed={picking}
              filterDimmed={filteredOut}
              inert={picking}
              connectRoot={pickRoot}
              users={ctx.users}
              boards={ctx.boards}
              issueTypes={ctx.issueTypes}
              onMultiSelect={ctx.toggleMultiSelect}
              onContextMenu={ctx.openCardMenu}
              onLift={ctx.drag.start}
              draggable={ctx.interactive && !ctx.editMode}
              locked={ctx.editMode}
              onOpen={ctx.openCard}
              onOpenDependencies={ctx.openDependencies}
              dependencyLinks={ctx.model.cardLinks.get(c.id)}
              onOpenLink={ctx.openLink}
              connectionsOpen={ctx.connectionScopeId === c.id}
              onToggleCriterion={ctx.interactive ? ctx.toggleCriterionCheck : undefined}
              lateStart={lateStartDay(c.targetStartDate, stage)}
              tags={tagsOf(ctx.boards, c)}
              completed={stage === 'done'}
              summary={{
                childCount: ctx.model.childrenOf.get(c.id)?.length ?? 0,
                blockedBelow: ctx.model.blockedBelow.get(c.id) ?? 0,
                openDescendants: ctx.model.openDescendants.get(c.id) ?? 0,
                rollupPercent: (ctx.model.childrenOf.get(c.id)?.length ?? 0) > 0 ? roll.percent : undefined,
                unowned: stage === 'inProgress' && (c.assignees ?? []).length === 0,
                done: roll.bucket === 'done',
                // Backlog is uncommitted inventory and legitimately rests; Done is finished, so
                // neither is aged. Discovery options are pre-commitment too: a rested idea is not
                // a delivery warning, and the Dashboard's Discovery reading shows its ages instead.
                ageDays: !ctx.discovery && stage && stage !== 'backlog' && stage !== 'done' ? ctx.ageOf(c.id) : undefined,
                checklist: checklistProgress(c),
                ...(exitCriteria ? { exitCriteria } : {}),
              }}
            />
          )
          return {
            id: c.id,
            ...(group ? { group } : {}),
            node: sendable ? (
              <div data-send-row={c.id} className="flex min-w-0 items-center gap-1">
                <div className="min-w-0 flex-1">{cardNode}</div>
                <Suspense
                  fallback={
                    <span
                      aria-hidden
                      className={cn('shrink-0', ctx.detail === 'mini' ? 'h-6 w-6' : 'h-8 w-8')}
                    />
                  }
                >
                  <SendToDelivery
                    boardId={ctx.boardId}
                    itemId={c.id}
                    title={c.title}
                    compact={ctx.detail === 'mini'}
                  />
                </Suspense>
              </div>
            ) : (
              cardNode
            ),
          }
        })}
        footer={
          ctx.interactive && !ctx.editMode && ctx.detail !== 'mini' ? (
            ctx.discovery ? (
              stage === 'ideas' ? (
                <button
                  type="button"
                  data-board-add="option"
                  onClick={() => ctx.onAddCard(lane.id)}
                  title={`Add option to ${lane.name || 'this column'}`}
                  aria-label={`Add option to ${lane.name || 'this column'}`}
                  className={ADD_FOOTER_BUTTON}
                >
                  <Plus size={14} strokeWidth={2} className="shrink-0" /> Add option
                </button>
              ) : null
            ) : stage === 'committed' ? (
              /* The way to make work in the first stage — compact, not a full-width block. A lane's
                 empty ground is a place to drop work, and a wide button there catches presses meant
                 for the lane. A hover/focus brings the offer forward; a coarse pointer still gets a
                 full-height target. */
              <button
                type="button"
                data-board-add="card"
                onClick={() => ctx.onAddCard(lane.id)}
                title={`Add card to ${lane.name || 'this column'}`}
                aria-label={`Add card to ${lane.name || 'this column'}`}
                className={ADD_FOOTER_BUTTON}
              >
                <Plus size={14} strokeWidth={2} className="shrink-0" /> Add card
              </button>
            ) : null
          ) : null
        }
      />
    </div>
  )
}


export function countInLane(laneId: string, ctx: Ctx): number {
  const ids = new Set(subtreeIds(ctx.lanes, laneId))
  return ctx.boardItems.filter((i) => {
    const lid = ctx.effectiveLane.get(i.id)
    return lid !== undefined && ids.has(lid)
  }).length
}

/** columns × lanes grid: lanes span the columns; cells in a lane share its height. */
