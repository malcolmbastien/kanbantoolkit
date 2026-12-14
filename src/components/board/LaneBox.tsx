/**
 * One lane, its header and the cells its cards sit in.
 *
 * The drag and lane mechanics belong here rather than in the board's composition: the canvas
 * decides which lanes to draw and in what order; a lane decides what a card does over it, where a
 * drop lands, and what the header offers. `Ctx` is the board's reading, passed once to every lane
 * so they agree (task 270).
 */

import { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ChevronDown, ChevronRight, ChevronsRight, Hourglass, Plus } from 'lucide-react'
import type { ConfirmRequest } from '@/store'
import type { Graph } from '@/domain/derive'
import { checklistProgress } from '@/domain/derive'
import { tagsOf } from '@/domain/board'
import { indexIssueTypes, unknownIssueType } from '@/domain/lookups'
import type { BoardDetail } from '@/domain/boardDetail'
import { lateStartDay } from '@/domain/due'
import { childrenOf, effectiveLaneKind, effectiveStage, isTopLevel, laneDepth, laneHoldsCards, subtreeIds, wipState } from '@/domain/lanes'
import { matchesFilters, type CardFilters, type FilterDisplay } from '@/domain/filters'
import { STAGE_ACCENT, STAGE_COLUMN, tintOn, WIP_PILL, WIP_SURFACE } from '@/lib/colors'
import { cn } from '@/lib/utils'
import type { Board, IssueType, Item, Lane, LaneKind, User } from '@/domain/types'
import { stripRole } from '@/domain/columnStrip'
import { useCoarsePointer, useHandheld } from '@/lib/viewport'
import type { BoardModel } from '@/domain/boardModel'
import { Card, type CardParent } from '../Card'
import { LaneEditControls } from '../LaneCtl'
import { InlineEdit } from '../InlineEdit'
import { DropColumn } from '../DropColumn'
import { LanePolicy, LaneSettings } from '../LaneSettings'

/** The lane header row: the name truly centred, with the edge controls pinned left and right. */
export const HEAD_ROW = 'grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1'

/**
 * The narrowest a leaf column may be drawn. Root tracks are sized per leaf (below), so five
 * leaf columns never go under this each — the board scrolls sideways instead of squishing
 * cards under it. Wide enough for a card's foot row to breathe, narrow enough that a typical
 * five-leaf board fits a laptop screen in one row.
 */
const MIN_LEAF_COLUMN_WIDTH = 280

/** How many leaf cells a lane holds, itself included when it is one. */
function leafCountUnder(lanes: Lane[], laneId: string): number {
  const kids = childrenOf(lanes, laneId)
  return kids.length === 0 ? 1 : kids.reduce((sum, k) => sum + leafCountUnder(lanes, k.id), 0)
}

/**
 * One top-level column's root track: its share of the row is its leaf count in fr, with a
 * floor of that many minimum leaf widths — every leaf column equally sized, split or not.
 * `min` is the same floor in px, for the grid's own minimum width (the scroll floor).
 */
function rootTrack(lanes: Lane[], lane: Lane, held: number | undefined, collapsed: boolean): { track: string; min: number } {
  if (held != null) return { track: `${held}px`, min: held }
  if (collapsed) return { track: '36px', min: 36 }
  const leaves = leafCountUnder(lanes, lane.id)
  const min = leaves * MIN_LEAF_COLUMN_WIDTH
  return { track: `minmax(${min}px, ${leaves}fr)`, min }
}

/**
 * The header's own measures, shared by every surface that draws a column — the cards flows, the
 * initiatives flow and the boundary workflow — so a column reads as the same object on each.
 *
 * A header is one 26px line (`--spacing-lane-head`). The levels are told apart by case, not by
 * size: a top-level column is in capitals, a sub-column the same size in normal case, and both sit
 * below the flow's own header and above the cards.
 */
export const LANE_HEAD = 'mx-1 mt-1 mb-0.5 flex min-h-lane-head flex-col justify-center rounded-md px-1.5'
export const LANE_TITLE = 'text-micro font-semibold uppercase tracking-[0.02em]'
export const LANE_SUBTITLE = 'text-micro font-semibold'
/**
 * A name that is only read. It may take a second line before it gives up a word: two lines of
 * this size are the height of the row's own controls, so the header does not grow for them.
 *
 * Give `cn` the title's type first and this second: tailwind-merge drops a line height that a
 * font size follows, and the tight leading is what keeps two lines inside the row.
 */
// Under a finger a name breaks between words only: whether it then fits beside the controls is
// measured (`useHeaderStack`), and when it does not it takes its own line rather than a broken word.
const LANE_NAME_BASE = 'min-w-0 break-words pointer-coarse:[overflow-wrap:normal] pb-px text-center leading-3 line-clamp-2 '
/**
 * A name on its own line above the controls (`stack:`, see `index.css`): at Mini on a handheld
 * screen there is no strip, and a column is a few tiles wide; under a finger on a wide screen the
 * controls are 44px each. Either way the header is where the name is read, and a name cut to its
 * first letter, or broken inside a word, names nothing. So it takes two lines, broken between words
 * and never inside one, without the capitals' extra spacing; it gives up with an ellipsis only after
 * two lines. Every such name reserves both lines, so the cards of every column start level.
 */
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
/**
 * The header row with the name on its own line (`stack:`): the name across the top, the fold
 * control and the count beneath it, left and right. At Mini the fold is hidden, so its column is
 * empty and the count sits centred under the name. The row's three children are the fold, the name
 * and the controls, in that order, on every surface that uses it.
 */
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
      // Lay the row out beside, read whether the name fits, and put the header back as it was:
      // all before the frame is painted, so nothing moves on screen while it is measured.
      const was = head.getAttribute('data-stack')
      if (base) head.setAttribute('data-stack', base)
      else head.removeAttribute('data-stack')
      const over = name.scrollWidth > name.clientWidth || name.scrollHeight > name.clientHeight
      if (was === null) head.removeAttribute('data-stack')
      else head.setAttribute('data-stack', was)
      setCramped(over)
    }
    check()
    // Again when the column's width changes — and only then: stacking changes the header's height,
    // and answering that would undo the very change that caused it.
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
/** A header control. The icon shrank with the header; the target did not — 24px, 44px for a finger. */
export const HEAD_CTL = 'tap grid h-6 w-6 shrink-0 place-items-center rounded-md transition'

/**
 * One column at a time, on a handheld screen.
 *
 * A flow's sideways scroller comes to rest on a column (`PAGED_SCROLL`), and each of its leaf
 * columns is one page wide (`PAGE_COLUMN`): wide enough for a card to be read, with the next
 * column's edge in view. The scroller bleeds to the screen's edge and pads itself back in, so a
 * column at rest stands a board gap from the edge, and a swipe at the first column is not the
 * browser's Back. At Mini the flow is the overview instead: its columns share the width
 * (`MINI_COLUMN` is their floor) and nothing snaps. None of it applies in a wide window.
 */
export const PAGED_SCROLL =
  'handheld:-mx-2 handheld:pl-2 handheld:snap-x handheld:snap-mandatory handheld:scroll-px-board-gap handheld:overscroll-x-contain ' +
  // Room after the last column for it to come to rest at the left edge like every other one: the
  // scroller is its parent's width and a gap wider than it, less one page and its gap.
  'handheld:pr-[calc(100%+1rem-var(--spacing-lane-page)-var(--spacing-board-gap))]'
/**
 * What a column's frame clips with on a handheld screen. `overflow: hidden` makes an element a
 * scroll container, and a column inside one would snap to it rather than to the flow; `clip` cuts
 * the same corners and scrolls nothing.
 */
export const FRAME_CLIP = 'handheld:overflow-clip'
export const PAGE_COLUMN = 'handheld:w-lane-page handheld:min-w-lane-page handheld:max-w-lane-page handheld:flex-none handheld:snap-start'
export const MINI_COLUMN = 'handheld:min-w-18'
/** The column classes for a level of detail. */
export const columnPage = (detail: BoardDetail) => (detail === 'mini' ? MINI_COLUMN : PAGE_COLUMN)

/**
 * A breached header: the board's own rose bar, with its edge drawn as an inset ring like a stage
 * header's rather than as a border — so the tape runs edge to edge, and the bar is no taller
 * than its band and its row.
 */
export const OVER_HEAD = cn(WIP_SURFACE.over.header, 'border-0 ring-1 ring-inset ring-rose-300')

/** How tall an empty cell is at each level of detail: enough to drop into, and no more. */
export function cellFloor(detail: BoardDetail): string {
  return detail === 'mini' ? 'min-h-cell-floor-mini' : detail === 'compact' ? 'min-h-cell-floor-tight' : 'min-h-cell-floor'
}

/**
 * What a limit means, in words: one 12px band along the header's top edge.
 *
 * The pill says how many; this says what it means. Over is the alarm, so its band is the hazard
 * tape itself with the words set on it, the way barrier tape carries its own warning. At is not
 * a breach: a plain amber band and one quiet line, no tape.
 *
 * The words have a band of their own rather than a place in the row beside the count. A column
 * is often 200px wide, and a row holding the fold control, the name, the words, the count and
 * the policy would leave the name three letters — and the name is what says *which* column is
 * over. One slim band makes a limited column's header 36px against its neighbours' 26; the
 * tape and the strip it replaces made it 72 against 32.
 */
export function WipBand({ wip, className }: { wip: 'at' | 'over'; className?: string }) {
  const over = wip === 'over'
  return (
    <div
      data-wip-stripe={over ? 'over' : undefined}
      className={cn(
        '-mx-1.5 flex h-3 shrink-0 items-stretch justify-center overflow-hidden rounded-t-md',
        !over && cn('border-b', WIP_SURFACE.at.rule),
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
  /** External dependency (the boundary workflow) whose local dependents are highlighted. */
  boundaryId: string | null
  /** Multi-select group (shift+click). */
  multiSelect: string[]
  /** The open drawer's scoped connection reading, when it is one card's. */
  connectionScopeId: string | null
  toggleMultiSelect: (id: string) => void
  /** How much of a card this board draws: the dial's choice, or Full while designing. */
  detail: BoardDetail
  askConfirm: (request: ConfirmRequest) => void
  selectedItemId: string | null
  /** Cards to render. */
  boardItems: Item[]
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
  /**
   * The card in the air and the one gap it would land in. A lane has a single insertion
   * point rather than a target per card, so the lane never lights up as a second target.
   */
  drag: {
    itemId: string | null
    laneId: string | null
    index: number | null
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
  const inside = stripRole(lanes, lane.id, ctx.collapsedLanes) === 'inside'

  return (
    <div
      role="treeitem"
      aria-level={laneDepth(lanes, lane.id) + 1}
      aria-expanded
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
            <span className={cn(LANE_TITLE, LANE_NAME)} title={lane.name || undefined}>{lane.name || 'Board'}</span>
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
              return handheld ? 'minmax(min-content, 1fr)' : rootTrack(lanes, c, undefined, false).track
            })
            .join(' ')}`,
          ...(isRoot && !handheld
            ? {
                minWidth:
                  160 +
                  columns.reduce((sum, c) => sum + rootTrack(lanes, c, holdWidths?.[c.id], false).min, 0),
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
              'min-h-lane-head border-b border-slate-300 bg-slate-100 px-1.5 text-slate-800',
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
              <span className={cn(LANE_TITLE, laneName(ctx.detail))} title={col.name || undefined}>{col.name}</span>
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
  const roomy = ctx.detail === 'mini' ? 'handheld:hidden' : undefined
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
  // New work is made in the backlog, and only while the board is being worked rather than
  // designed or scanned. The offer is the cell's own: one per backlog cell.
  const offersCard = ctx.interactive && !ctx.editMode && ctx.detail !== 'mini' && stage === 'backlog'
  const headStack = useHeaderStack(
    ctx.detail === 'mini',
    `${lane.name}|${countInLane(lane.id)}|${lane.wipLimit ?? ''}|${ctx.editMode}|${offersCard}|${collapsed}`,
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
  // Confirm before removing a lane that carries sub-lanes; a lane with cards is not offered.
  const removeWithConfirm = () => {
    if (!canRemove) return
    const parts: string[] = []
    if (kids.length > 0) parts.push(`${kids.length} sub-lane${kids.length === 1 ? '' : 's'} removed`)
    ctx.askConfirm({
      title: `Remove "${lane.name || 'lane'}"?`,
      body: parts.length ? `${parts.join('; ')}.` : undefined,
      confirmLabel: 'Remove lane',
      danger: true,
      onConfirm: () => ctx.removeLane(lane.id),
    })
  }

  const header = (isLeafCell: boolean) => {
    // One header, at every depth — a shelf, not a card. A white plate with an edge and a shadow
    // made every column repeat the card's own treatment and compete with the work it named; bare
    // text on the tint then made the columns too easy to skip. A translucent wash is the middle:
    // lighter than the lane's own tint and with no shadow, so a card is still the brightest
    // plane, but the name and count sit on a surface a reader's eye catches before the cards.
    const over = wip === 'over'
    const at = wip === 'at'
    const count = countInLane(lane.id)
    // Only a breach paints a solid bar; a stage header is a tint with dark text.
    const darkHeader = !collapsed && over
    // A limit is an alarm, so at/over keeps its tinted pill; a top-level stage column wears its
    // stage tint and a white count; a nested cell keeps the quiet white count.
    const pill = over
      ? WIP_PILL.over
      : at
        ? WIP_PILL.at
        : top && stage
          ? STAGE_COLUMN[stage].count
          : undefined
    // The header's controls wear the header's own ink: rose on a breach, the stage's on a stage
    // column, slate everywhere else — a folded row included, whose ground is slate whatever its load.
    const ctlTone = darkHeader
      ? 'text-white/85 hover:bg-white/15 hover:text-white'
      : top && stage && !collapsed
        ? STAGE_COLUMN[stage].fold
        : 'text-slate-600 hover:bg-slate-200 hover:text-slate-800'
    // A top-level column is in capitals; a cell of a split is the same size in normal case.
    const titleType = top ? LANE_TITLE : LANE_SUBTITLE
    const mini = ctx.detail === 'mini'
    return (
      <div
        ref={headStack.ref}
        data-lane-header
        data-wip={wip ?? undefined}
        data-stack={headStack.stack}
        className={cn(
          LANE_HEAD,
          mini && MINI_HEAD,
          // In edit mode the controls sit under the name, and need their own foot.
          editMode && !isRoot && 'pb-1',
          collapsed
            ? // A collapsed row says so in its own right: a dashed edge and a muted ground, so
              // it reads as folded away rather than as a row that happens to be short.
              'border border-dashed border-slate-300 bg-slate-100/80 text-slate-500'
            : // Going over is the one state that repaints the shelf. At the limit keeps the stage
              // header and only adds the quiet band along its top.
              over
              ? OVER_HEAD
              : top && stage
                ? STAGE_COLUMN[stage].header
                : top
                  ? 'bg-surface/60 text-slate-700'
                  : 'border border-slate-200 bg-surface/75 text-slate-700',
        )}
      >
        {/* The tape belongs to the header, as the sample does: the column's own edge is rose,
            not a second stripe painted over the stage colour. It is the header's top edge, and
            it carries the words. */}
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
                titleType,
                laneName(ctx.detail),
                // A column split into pages heads several of them, so its name is not centred over
                // pages a reader cannot see at once: it starts where the reader arrives and stays at
                // the screen's edge while its pages pass beneath it.
                !isLeafCell &&
                  (lane.orientation ?? 'columns') === 'columns' &&
                  ctx.detail !== 'mini' &&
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
                  ? `Over its WIP limit — ${count} card${count === 1 ? '' : 's'}, limit ${lane.wipLimit}`
                  : at
                    ? `At its limit — ${count} of ${lane.wipLimit}; the next card would exceed it`
                    : `${count} card${count === 1 ? '' : 's'}${lane.wipLimit !== undefined ? ` of ${lane.wipLimit}` : ''}`
              }
            >
              {over && mini && <AlertTriangle size={10} data-wip-mark className="mr-0.5 hidden shrink-0 handheld:block" aria-hidden />}
              {count}
              {lane.wipLimit !== undefined ? `/${lane.wipLimit}` : ''}
            </span>
            {effectiveLaneKind(lanes, lane.id) === 'queue' && (
              <span
                className={cn('grid h-6 w-4 shrink-0 place-items-center', darkHeader ? 'text-white/80' : 'text-slate-600', roomy)}
                title="Queue: work waits here"
                role="img"
                aria-label="Queue"
              >
                <Hourglass size={12} />
              </span>
            )}
            {lane.description && (
              <span className={cn('contents', roomy)}>
                <LanePolicy policy={lane.description} onDark={darkHeader} />
              </span>
            )}
            {/* The way to make work in the backlog, in the header of the cell that takes it: a
                lane's ground is a place to drop work, and a button at its foot cost every backlog
                a row of height and caught presses meant for the lane. */}
            {isLeafCell && offersCard && (
              <button
                onClick={() => ctx.onAddCard(lane.id)}
                title={`Add card to ${lane.name || 'this column'}`}
                aria-label={`Add card to ${lane.name || 'this column'}`}
                className={cn(HEAD_CTL, ctlTone)}
              >
                <Plus size={14} strokeWidth={2.25} />
              </button>
            )}
          </span>
        </div>

        {editMode && !isRoot && (
          <div
            className={cn(
              'mt-1 flex w-0 min-w-full flex-wrap items-center gap-1.5',
              wip && 'rounded-md bg-surface/95 p-1 text-slate-700',
            )}
            style={{ contain: 'inline-size' }}
          >
            {/* The same control component the template editor uses — one cluster, one rulebook. */}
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
              onSettings={() => setSettingsOpen((o) => !o)}
              settingsActive={settingsOpen}
              settingsBtnRef={settingsBtnRef}
            />
          </div>
        )}
        {settingsOpen && (
          <LaneSettings
            lane={lane}
            top={top}
            anchorRef={settingsBtnRef}
            onClose={() => setSettingsOpen(false)}
            rename={(name) => ctx.renameLane(lane.id, name)}
            setWip={(w) => ctx.setLaneWip(lane.id, w)}
            setKind={(k) => ctx.setLaneKind(lane.id, k)}
            setPolicy={(text) => ctx.setLaneDescription(lane.id, text)}
            remove={() => {
              setSettingsOpen(false)
              removeWithConfirm()
            }}
            canRemove={canRemove}
            removeReason="This lane holds cards. Move them out first"
          />
        )}
      </div>
    )
  }

  // A folded column becomes a strip, because it has to fit in a row of columns and a strip is
  // what a column looks like when it has no width. It wears the column's own accent, so a folded
  // column is identifiable from across the board without being read — the point of folding it
  // rather than deleting it: it is still there, and still this column. This holds at every depth:
  // Dev and Test under In Progress fold to their own strips just as the top-level columns do.
  //
  // A folded *row* is a different thing and gets a different answer: it already has a
  // horizontal header, so folding it means hiding what is under that header. Drawing a strip
  // instead would give one row a header that looks nothing like the rows beside it.
  if (collapsed && parentOrientation === 'columns') {
    const accent = wip === 'over' ? '#e11d48' : stage ? STAGE_ACCENT[stage] : undefined
    const count = countInLane(lane.id)
    return (
      <div
        role="treeitem"
        aria-level={level}
        aria-expanded={false}
        // A folded column is listed in the strip — it is how a reader gets back to it — but it is not
        // a page: it keeps its rail's width and nothing snaps to it.
        data-column-id={isColumn ? lane.id : undefined}
        className="flex h-full min-h-0 w-full flex-col items-center gap-2 overflow-hidden rounded-lg border border-slate-300 py-2"
        style={
          accent
            ? {
                backgroundColor: tintOn(accent, 0.18),
                // Longhands, not the `borderColor` shorthand: mixing a shorthand here with the
                // column's longhand top accent makes React drop the colour when the rail expands.
                borderTopColor: accent,
                borderRightColor: accent,
                borderBottomColor: accent,
                borderLeftColor: accent,
              }
            : undefined
        }
      >
        <button
          onClick={() => ctx.toggleCollapse(lane.id)}
          className={cn(
            'tap grid h-7 w-7 shrink-0 place-items-center rounded-md transition',
            wip === 'over' ? 'text-rose-700 hover:bg-rose-100' : 'text-slate-700 hover:bg-surface/70',
          )}
          title="Expand"
        >
          <ChevronsRight size={13} />
        </button>
        <span
          className={cn(
            'grid h-5 min-w-5 shrink-0 place-items-center rounded-full px-1 text-micro font-bold tabular-nums',
            wip === 'over' ? WIP_PILL.over : wip === 'at' ? WIP_PILL.at : 'bg-surface/80 text-slate-700 ring-1 ring-slate-300/70',
          )}
          title={`${count} card${count === 1 ? '' : 's'}${wip === 'over' ? ', over its limit' : wip === 'at' ? `, at its limit of ${lane.wipLimit}; the next card would exceed it` : ''}`}
        >
          {count}
        </span>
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

  if (kids.length > 0) {
    const orientation = lane.orientation ?? 'columns'
    const stacked = orientation === 'rows'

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
        data-column-id={isColumn ? lane.id : undefined}
        className={cn(
          'relative flex h-full min-h-0 w-full flex-1 flex-col',
          page,
          // A top-level column is the object: a light ground, one thin stage edge, and a dark
          // header in the stage colour. A nested cell sits on its section's tint and needs no
          // frame; the air beside it is enough. Only a breach repaints the column.
          top && cn('overflow-hidden rounded-xl border', FRAME_CLIP),
          top && (wip === 'over' ? WIP_SURFACE.over.lane : stage ? STAGE_COLUMN[stage].surface : 'border-slate-300/80 bg-slate-100'),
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
              // The board's columns stand a board gap apart; the cells of a split stand closer,
              // because each already carries its own shelf and the margin around it.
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
                        if (isRoot) return handheld ? 'minmax(min-content, 1fr)' : rootTrack(lanes, k, undefined, false).track
                        // A split is a set of equal cells: a longer card in one must not widen
                        // its column at its sibling's expense, so the floor is the leaf's own
                        // minimum and narrow cells shed card detail by container instead.
                        return 'minmax(var(--split-floor, 196px), 1fr)'
                      })
                      .join(' '),
                    // Below the summed floors the board scrolls sideways rather than
                    // squishing leaf columns under their minimum.
                    ...(isRoot && !handheld
                      ? {
                          minWidth:
                            kids.reduce(
                              (sum, k) => sum + rootTrack(lanes, k, holdWidths?.[k.id], Boolean(ctx.collapsedLanes[k.id])).min,
                              0,
                            ) +
                            12 * Math.max(0, kids.length - 1),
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
                className={cn(
                  'flex min-h-0 min-w-0 flex-col',
                  // Rows size to their content (+ buffer); only the last row stretches
                  // to fill the column's remaining height.
                  stacked
                    // A folded row is its header and no more — no height of its own, and no
                    // margin of its own either: the header already carries the spacing that
                    // separates it from the rows beside it, and adding to that is what made it
                    // stand out as different.
                    ? cn('w-full', ctx.collapsedLanes[k.id] ? 'shrink-0' : i === kids.length - 1 && 'grow')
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
        'relative flex h-full min-h-0 w-full min-w-lane-min flex-1 flex-col',
        // A row of a split shares its column's width; at Mini it may be as narrow as the column.
        page ?? (ctx.detail === 'mini' && MINI_COLUMN),
        // A top-level column is the object: a light ground, one thin stage edge, and a dark
        // header in the stage colour. A nested cell sits on its section's tint and needs none of
        // the frame; the air beside it is enough. Only a breach repaints the column.
        top && 'overflow-hidden rounded-xl border',
        top && (wip === 'over' ? WIP_SURFACE.over.lane : stage ? STAGE_COLUMN[stage].surface : 'border-slate-300/80 bg-slate-100'),
        !top && wip === 'over' ? WIP_SURFACE.over.cell : '',
      )}
    >
      {!hideHeader && header(true)}
      <DropColumn
        laneId={lane.id}
        dense={ctx.detail === 'mini'}
        tight={ctx.detail === 'compact'}
        draggingId={ctx.drag.itemId}
        draggingIds={ctx.drag.groupIds}
        draggingHeight={ctx.drag.height}
        at={ctx.drag.laneId === lane.id ? ctx.drag.index : null}
        items={cards.map((c) => {
          const pid = ctx.model.parentOf.get(c.id)
          const p = pid ? ctx.model.itemsById.get(pid) : undefined
          const parent: CardParent | undefined = p ? { id: p.id, title: p.title, type: typeOf(p.typeId) } : undefined
          const roll = ctx.model.rollup.get(c.id)!
          // A card outside the active filters is still on the board in Dim mode; only its
          // emphasis changes. Hide mode has already removed it above.
          const filteredOut = ctx.filterDisplay === 'dim' && !matches(c)
          const stage = ctx.effectiveLane.get(c.id) ? effectiveStage(lanes, ctx.effectiveLane.get(c.id)!) : undefined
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
          return {
            id: c.id,
            node: (
            <Card
              key={c.id}
              item={c}
              type={typeOf(c.typeId)}
              detail={ctx.detail}
              parent={parent}
              selected={ctx.selectedItemId === c.id}
              dropTarget={ctx.drag.dropTargetId === c.id}
              boundary={ctx.boundaryId ? ctx.model.openDependencies.get(c.id)?.has(ctx.boundaryId) === true : false}
              openDependencies={ctx.model.openDependencies.get(c.id)?.size ?? 0}
              openDependencyItems={[...(ctx.model.openDependencies.get(c.id) ?? [])]
                .map((id) => ctx.model.itemsById.get(id))
                .filter((item): item is Item => Boolean(item))}
              multi={ctx.multiSelect.includes(c.id)}
              dimmed={
                // A selected boundary card is the thing being read: everything that does not wait
                // on it recedes, so the relationship is visible across the whole board.
                (ctx.boundaryId !== null && !ctx.model.openDependencies.get(c.id)?.has(ctx.boundaryId)) ||
                picking
              }
              filterDimmed={filteredOut}
              inert={picking}
              connectRoot={pickRoot}
              users={ctx.users}
              onMultiSelect={ctx.toggleMultiSelect}
              onContextMenu={ctx.openCardMenu}
              onLift={ctx.drag.start}
              draggable={ctx.interactive && !ctx.editMode}
              locked={ctx.editMode}
              onOpen={ctx.openCard}
              onOpenDependencies={ctx.openDependencies}
              connectionsOpen={ctx.connectionScopeId === c.id}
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
                // neither is aged. A card in Done with an open child is still done.
                ageDays: stage && stage !== 'backlog' && stage !== 'done' ? ctx.ageOf(c.id) : undefined,
                checklist: checklistProgress(c),
              }}
            />
            ),
          }
        })}
        footer={
          hideHeader && offersCard ? (
            /* A swimlane cell has no header of its own — its row and column are named by the
               shared grid — so the offer its header would carry stays in the cell: the same
               button, as small as the header's. */
            <button
              onClick={() => ctx.onAddCard(lane.id)}
              title={`Add card to ${lane.name || 'this column'}`}
              aria-label={`Add card to ${lane.name || 'this column'}`}
              className={cn(
                HEAD_CTL,
                'mx-auto border border-dashed border-slate-300 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-600',
              )}
            >
              <Plus size={14} strokeWidth={2.25} />
            </button>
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
