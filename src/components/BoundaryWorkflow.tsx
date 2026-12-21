import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeftRight, ArrowUpRight, Link2, Rows3 } from 'lucide-react'
import { indexIssueTypes, unknownIssueType } from '@/domain/lookups'
import { boundaryInStage, boundaryEntries, type BoundaryEntry } from '@/domain/boundary'
import { STAGES, STAGE_LABELS } from '@/domain/lanes'
import { softChipColors, STAGE_COLUMN, STAGE_DOT, tintOn, BOUNDARY_WORKFLOW_HEADER } from '@/lib/colors'
import { detailFor, leafMinWidth, type BoardDetail } from '@/domain/boardDetail'
import { activeFilterCount } from '@/domain/filters'
import { announce } from '@/lib/announce'
import { stillScrolling } from '@/lib/useStillScroll'
import { useHandheld } from '@/lib/viewport'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { NotFilteredBadge, WorkflowHeader } from './WorkflowHeader'
import { initiativeTypeById, isInitiativeItem, NONE_TYPE_ID } from '@/domain/board'
import { cellFloor, columnPage, LANE_COUNT, LANE_HEAD, laneName, LANE_TITLE, MINI_HEAD, MINI_ROW, PAGED_SCROLL } from './board/LaneBox'
import { FlowStrip, StripScope } from './board/ColumnStrip'
import { FlowScrollHint } from './board/FlowScrollHint'
import { MiniHoverCard } from './MiniHoverCard'
import type { IssueType, Item } from '@/domain/types'

/**
 * The boundary workflow (task 174): the external work this board is waiting on, as a flow.
 *
 * It used to be a sticky rail on the right — a list outside the lane tree, with no stages, and thin
 * dashed curves to the cards that waited on it. Both ends of the relationship now say so in words:
 * a dependency card names its dependents, and each dependent card wears a summary badge counting
 * what it waits on. The workflow is below the cards, in the same typed stages as everything else,
 * because a reader who has learned the board should not learn a second shape for the edge of it.
 *
 * Only the live stages are drawn: Backlog, Not Started and In Progress. A dependency whose own
 * work has reached Done is resolved, so the band has no Done column and shows only what is still
 * being waited on.
 *
 * It is a **lens**, not a third lane tree: no placement is created, nothing is dragged here, and the
 * column a card sits in is the dependency's own rollup, read from the board it lives on. That is why
 * nothing in this file writes.
 */

const SCROLL = { block: 'nearest', behavior: 'smooth' } as const
const BOUNDARY_STAGES = STAGES.filter((stage) => stage !== 'done')

/**
 * The boundary workflow's fixed mark: linked work from other boards, never a customizable flow mark.
 */
function BoundaryMark() {
  return (
    <span
      data-flow-mark=""
      data-boundary-mark=""
      aria-hidden
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center text-amber-800"
    >
      <Link2 size={13} strokeWidth={2.25} />
    </span>
  )
}

/** A selected dependency's state, using the same connector mark as an initiative card's connections badge. */
function LinkedBadge() {
  return (
    <span
      data-boundary-linked
      className="flex shrink-0 items-center gap-0.5 rounded bg-solid-slate-900 px-1.5 py-px text-micro font-semibold text-white"
    >
      <ArrowLeftRight size={10} className="shrink-0" aria-hidden /> linked
    </span>
  )
}

/** Bring an element into view if it is on screen; a no-op in a test or before paint. */
function reveal(selector: string) {
  try {
    document.querySelector<HTMLElement>(selector)?.scrollIntoView(SCROLL)
  } catch {
    // A surface without layout (a unit test) simply does not scroll.
  }
}

/** Select a boundary card and take the reader to it — the direction a dependent's chip travels. */
export function focusBoundary(dependencyId: string, title: string) {
  announce(`External dependency: ${title}. Its cards on this board are highlighted.`)
  reveal(`[data-boundary-card="${dependencyId}"]`)
}

export function BoundaryWorkflow({ boardId }: { boardId: string }) {
  const items = useStore((s) => s.items)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const boards = useStore((s) => s.boards)
  const issueTypes = useStore((s) => s.issueTypes)
  const edges = useStore((s) => s.edges)
  const boundaryId = useStore((s) => s.boundaryId)
  const toggleBoundary = useStore((s) => s.toggleBoundary)
  const boardDetail = useStore((s) => s.boardDetail)
  const cardFiltersActive = useStore((s) => activeFilterCount(s.filters) > 0)
  const editMode = useStore((s) => s.editMode)
  // A pick mode is open: one end of a decomposition edge is being chosen on the board. A
  // boundary card lives on another board, so it is never that end — it recedes with the other
  // things that are not choices.
  const parentPickId = useStore((s) => s.parentPickId)
  const childPickId = useStore((s) => s.childPickId)
  const picking = parentPickId !== null || childPickId !== null
  // Boundary cards are cards on this board's edge, so they follow the same dial as the rest.
  const detail: BoardDetail = editMode ? 'full' : detailFor(boardDetail, boardId)
  const handheld = useHandheld()
  const mini = detail === 'mini'
  const miniLayout = mini && !handheld
  const [collapsed, setCollapsed] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)
  const rowRef = useRef<HTMLDivElement>(null)
  const toggleWorkflow = () => {
    if (collapsed) {
      // Opening puts the body under the header; the keeper is stood down so it does not hold the
      // content below still, and the header is brought to the top of the board.
      stillScrolling()
      sectionRef.current?.scrollIntoView({ block: 'start', inline: 'nearest' })
    }
    setCollapsed((value) => !value)
  }

  const graph = { items, edges, links, placements, lanes }
  const entries = boundaryEntries(graph, boardId)

  // A selected boundary card is brought into view when the selection came from elsewhere — a
  // dependent's chip above, or a `?boundary=` deep link. A folded workflow opens before the reveal,
  // because the card it names is not on screen while the body is away.
  useEffect(() => {
    if (!boundaryId) return
    // The selection came from a chip or a deep link, so the workflow must be open to show it.
    setCollapsed(false)
  }, [boundaryId])

  // `block: 'nearest'` means a card that is already on screen does not move, so selecting from this
  // workflow never scrolls away from the card that was just pressed.
  useEffect(() => {
    if (boundaryId && !collapsed) reveal(`[data-boundary-card="${boundaryId}"]`)
  }, [boundaryId, collapsed])

  if (entries.length === 0) return null

  const boardName = (id: string | undefined) => boards.find((b) => b.id === id)?.name ?? 'another board'
  const typeIndex = useMemo(() => indexIssueTypes(issueTypes), [issueTypes])
  const typeOf = (id: string): IssueType => typeIndex.get(id) ?? unknownIssueType(id)
  /**
   * What the dependency shows as its identity: a card's type, or an initiative's kind — the same
   * rule the board's own cards follow. None means no identity (a None card, or an initiative with
   * no kind), and None is the absence of the decoration, not a grey badge that says "None".
   */
  const identityOf = (item: Item) => {
    if (isInitiativeItem(item, issueTypes)) {
      const kind = initiativeTypeById(boards, item.initiativeTypeId)
      return kind ? { name: kind.name, color: kind.color } : undefined
    }
    const type = typeOf(item.typeId)
    return type.id === NONE_TYPE_ID ? undefined : { name: type.name, color: type.color }
  }

  return (
    <section
      ref={sectionRef}
      data-workflow="boundary"
      aria-labelledby="boundary-workflow-title"
      className="space-y-1.5"
      // The same courtesy as the board: pressing the section's own ground — an empty column, the
      // band — ends the focus. A press on a card is the card's business.
      onPointerDown={(event) => {
        if (boundaryId && !(event.target as HTMLElement).closest?.('[data-boundary-card]')) toggleBoundary(boundaryId)
      }}
    >
      <StripScope>
      <WorkflowHeader
        name="Dependencies from other boards"
        collapsed={collapsed}
        onToggle={toggleWorkflow}
        mark={<BoundaryMark />}
        title="Dependencies from other boards"
        titleId="boundary-workflow-title"
        surface={BOUNDARY_WORKFLOW_HEADER}
        right={cardFiltersActive ? <NotFilteredBadge /> : undefined}
      />

      {/* Three live stages in one row, as the cards workflow's columns are: the board is read
          across, and a column that wrapped to a second row would break that reading. Below the
          width three columns need, the row scrolls sideways instead — the same answer the lanes
          give — and on a handheld screen it pages one stage at a time, as every flow does. */}
      {!collapsed && (
        <FlowStrip
          columns={BOUNDARY_STAGES.map((stage) => {
            const count = boundaryInStage(entries, stage).length
            return { id: stage, name: STAGE_LABELS[stage], count, limit: null, state: 'ok' as const }
          })}
          scroller={rowRef}
          paging={detail !== 'mini'}
        />
      )}
      {!collapsed && (
        <div className="relative">
        <div
          ref={rowRef}
          data-flow-scroll="boundary"
          className={cn('flex gap-board-gap overflow-x-auto overscroll-x-contain pb-1', detail === 'mini' ? 'handheld:-mx-2 handheld:px-2' : PAGED_SCROLL)}
        >
        {BOUNDARY_STAGES.map((stage) => {
          const inStage = boundaryInStage(entries, stage)
          return (
            <div
              key={stage}
              data-boundary-stage={stage}
              data-column-id={stage}
              role="group"
              aria-label={`${STAGE_LABELS[stage]} — external dependencies`}
              className={cn(
                'flex flex-col overflow-hidden rounded-xl border shadow-sm',
                // At Mini on a wide window the column is only as wide as its header asks,
                // like a column of the cards or initiatives flow.
                miniLayout ? 'min-w-max flex-1 basis-0' : 'min-w-[196px] flex-1',
                columnPage(detail),
                STAGE_COLUMN[stage].surface,
              )}
            >
              {/* The column header the other workflows wear, at the same height and in the same
                  capitals: the edge of the board is read as a flow like the rest. */}
              <div
                data-stack={mini ? 'mini' : undefined}
                className={cn(LANE_HEAD, mini && MINI_HEAD, STAGE_COLUMN[stage].header)}
                style={miniLayout ? { minWidth: leafMinWidth(detail) } : undefined}
              >
                <div className={cn('grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1', mini && MINI_ROW)}>
                  <span aria-hidden className={cn('h-1.5 w-1.5', mini && 'handheld:hidden')} />
                  <span className={cn(laneName(detail), LANE_TITLE)}>{STAGE_LABELS[stage]}</span>
                  <span className={cn(LANE_COUNT, 'font-bold', STAGE_COLUMN[stage].count)}>
                    {inStage.length}
                  </span>
                </div>
              </div>
              <div
                style={miniLayout ? { contain: 'inline-size' } : undefined}
                className={cn(
                  'flex p-1',
                  cellFloor(detail),
                  detail === 'mini'
                    ? 'flex-wrap content-start gap-1'
                    : detail === 'compact'
                      ? 'flex-col gap-card-gap-tight'
                      : 'flex-col gap-card-gap',
                )}
              >
                {inStage.map((entry) => (
                  <BoundaryCard
                    key={entry.dependency.id}
                    entry={entry}
                    homeBoard={boardName(entry.homeBoardId)}
                    identity={identityOf(entry.dependency)}
                    selected={boundaryId === entry.dependency.id}
                    detail={detail}
                    dimmed={picking}
                  />
                ))}
              </div>
            </div>
          )
        })}
        </div>
        <FlowScrollHint scrollerRef={rowRef} />
        </div>
      )}
      </StripScope>
    </section>
  )
}

/**
 * One external dependency, in its own column.
 *
 * Three things, in the order a reader asks them: what is it (type, name), what is the link doing
 * (state), and **which of my cards wait on it** (named, each a real target). The last is the one the
 * rail never gave: it named the first dependent and counted the rest.
 */
function BoundaryCard({
  entry,
  homeBoard,
  identity,
  selected,
  detail,
  dimmed,
}: {
  entry: BoundaryEntry
  homeBoard: string
  /** The badge's name and colour: the card's type or the initiative's kind; none when absent. */
  identity?: { name: string; color: string }
  selected: boolean
  detail: BoardDetail
  /** A pick mode is open on the board; this card is not one of that edge's choices. */
  dimmed: boolean
}) {
  const toggleBoundary = useStore((s) => s.toggleBoundary)
  const openItem = useStore((s) => s.openItem)
  const [expanded, setExpanded] = useState(false)

  // The Mini tile is the boundary card's own reading layer — the same treatment a card gets, so a
  // tile at the edge of the board does not become the one unlabelled square on it.
  const tileRef = useRef<HTMLButtonElement>(null)
  const [hovered, setHovered] = useState(false)
  const closeHover = useCallback(() => setHovered(false), [])

  const chip = identity ? softChipColors(identity.color) : undefined
  const chipStyle = identity && chip ? { backgroundColor: chip.background, color: chip.color, borderColor: tintOn(identity.color, 0.32) } : undefined
  const namePart = identity ? ` — ${identity.name}` : ''
  // The same recede a card wears when it is not a choice in a pick mode.
  const dimCls = dimmed ? 'opacity-40 saturate-50' : ''
  const cardBorder = 'border-slate-300/80'
  const dependents = expanded ? entry.dependents : entry.dependents.slice(0, 3)
  const hidden = entry.dependents.length - dependents.length

  const select = () => {
    // A pick mode is open and this card is not one of its choices: a press here is not a press.
    if (dimmed) return
    const wasSelected = selected
    toggleBoundary(entry.dependency.id)
    if (wasSelected) {
      announce('External dependency highlight cleared.')
      return
    }
    focusBoundary(entry.dependency.id, entry.dependency.title)
    // The point of selecting this end is to find the other: bring the first dependent into view.
    const first = entry.dependents[0]
    if (first) reveal(`[data-card-id="${first.id}"]`)
  }

  const dependentCount = `${entry.dependents.length} card${entry.dependents.length === 1 ? '' : 's'}`

  const hoverLayer = () => {
    const shownDependents = entry.dependents.slice(0, 3)
    return (
      <MiniHoverCard open={hovered && !dimmed} anchor={tileRef} onClose={closeHover}>
        <div>
          {identity && (
            <div className="flex items-center gap-1.5">
              <span
                data-boundary-type
                className="shrink-0 rounded border px-1.5 py-px text-micro font-bold uppercase tracking-wide"
                style={chipStyle}
              >
                {identity.name}
              </span>
            </div>
          )}

          <p className="mt-1.5 break-words text-meta font-semibold leading-snug text-slate-900">
            {entry.dependency.title}
          </p>
          <p className="mt-1 text-micro text-slate-600">On {homeBoard}</p>

          <div className="mt-2 border-t border-slate-200 pt-1.5">
            <p className="text-micro font-semibold uppercase tracking-wide text-slate-500">
              Waited on by {dependentCount}
            </p>
            <p className="mt-0.5 text-micro text-slate-700">
              {shownDependents.map((dependent) => dependent.title).join(' · ')}
              {entry.dependents.length > shownDependents.length
                ? ` · +${entry.dependents.length - shownDependents.length} more`
                : ''}
            </p>
          </div>
        </div>
      </MiniHoverCard>
    )
  }

  if (detail === 'mini') {
    // The accessible name carries what the hover layer shows: the work, its home, and which of
    // this board's cards wait on it.
    const namedDependents = entry.dependents.slice(0, 3).map((dependent) => dependent.title)
    const moreDependents = entry.dependents.length - namedDependents.length
    const waitedOnNames = namedDependents.join(', ') + (moreDependents > 0 ? ` and ${moreDependents} more` : '')
    const label = `${entry.dependency.title}${namePart}; ${homeBoard}; waited on by ${waitedOnNames}`
    return (
      <button
        ref={tileRef}
        type="button"
        data-boundary-card={entry.dependency.id}
        data-boundary-detail="mini"
        data-dense
        data-boundary-state={entry.state}
        aria-pressed={selected}
        aria-label={label}
        onClick={() => {
          // Acting on the tile closes its reading layer first; it returns when the pointer does.
          closeHover()
          select()
        }}
        onMouseEnter={dimmed ? undefined : () => setHovered(true)}
        onMouseLeave={dimmed ? undefined : closeHover}
        onFocus={dimmed ? undefined : () => setHovered(true)}
        onBlur={dimmed ? undefined : closeHover}
        className={cn(
          'relative h-6 w-6 shrink-0 rounded-[5px] border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500',
          dimmed ? 'cursor-default' : selected ? 'ring-2 ring-slate-900' : 'hover:brightness-95',
          dimCls,
        )}
        style={
          identity
            ? { backgroundColor: tintOn(identity.color, 0.28), borderColor: identity.color }
            : { backgroundColor: 'var(--color-slate-100)', borderColor: 'var(--color-slate-300)' }
        }
      >
        {hoverLayer()}
      </button>
    )
  }

  if (detail === 'compact') {
    // One line: the title, a type-coloured edge and the home board; the reading carries the rest.
    const reading = `${entry.dependency.title}${namePart}; ${homeBoard}; waited on by ${dependentCount}`
    return (
      <button
        ref={tileRef}
        type="button"
        data-boundary-card={entry.dependency.id}
        data-boundary-detail="compact"
        data-dense
        data-boundary-state={entry.state}
        aria-pressed={selected}
        aria-label={reading}
        onClick={() => {
          closeHover()
          select()
        }}
        onMouseEnter={dimmed ? undefined : () => setHovered(true)}
        onMouseLeave={dimmed ? undefined : closeHover}
        onFocus={dimmed ? undefined : () => setHovered(true)}
        onBlur={dimmed ? undefined : closeHover}
        className={cn(
          '@container relative flex min-h-compact-row w-full items-center gap-1.5 overflow-hidden rounded-md border bg-surface pr-1.5 text-left shadow-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 pointer-coarse:min-h-[40px]',
          identity ? 'pl-3' : 'pl-2.5',
          cardBorder,
          selected
            ? 'outline-2 outline-solid outline-offset-[-2px] outline-slate-900 shadow-lg'
            : 'hover:border-slate-400 hover:shadow-sm',
          dimmed ? 'cursor-default' : 'cursor-pointer',
          dimCls,
        )}
      >
        {identity && (
          <span
            aria-hidden
            data-boundary-accent
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[4px]"
            style={{ backgroundColor: identity.color }}
          />
        )}
        <span className="min-w-0 flex-1 truncate text-meta font-semibold leading-tight text-slate-900">
          {entry.dependency.title}
        </span>
        <span className="max-w-[40%] shrink-0 truncate rounded-full bg-slate-100 px-1.5 text-micro font-medium text-slate-700">
          {homeBoard}
        </span>
        {hoverLayer()}
      </button>
    )
  }

  if (detail === 'summary') {
    return (
      <article
        data-boundary-card={entry.dependency.id}
        data-boundary-detail="summary"
        data-dense
        data-boundary-state={entry.state}
        onClick={select}
        className={cn(
          'relative cursor-pointer overflow-hidden rounded-lg border bg-surface px-2 pb-2 pt-3 shadow-xs transition hover:shadow-sm',
          cardBorder,
          selected
            ? 'outline-2 outline-solid outline-offset-[-2px] outline-slate-900 shadow-lg'
            : 'hover:border-slate-400',
          dimCls,
        )}
      >
        {identity && (
          <span
            aria-hidden
            data-boundary-accent
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[3px]"
            style={{ backgroundColor: identity.color }}
          />
        )}
        <div className="flex items-center gap-1.5">
          {identity && (
            <span
              data-boundary-type
              className="shrink-0 rounded border px-1.5 py-px text-micro font-bold uppercase tracking-wide"
              style={chipStyle}
            >
              {identity.name}
            </span>
          )}
          {selected && <LinkedBadge />}
          <button
            onClick={(event) => {
              event.stopPropagation()
              if (dimmed) return
              openItem(entry.dependency.id)
            }}
            className="ml-auto flex shrink-0 items-center gap-0.5 rounded-md px-1 py-px pointer-coarse:min-h-6 text-micro font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            title={`Open ${entry.dependency.title} on ${homeBoard}`}
          >
            Open <ArrowUpRight size={11} className="shrink-0" />
          </button>
        </div>

        <button
          onClick={(event) => {
            event.stopPropagation()
            select()
          }}
          aria-pressed={selected}
          className="mt-0.5 w-full rounded-md pointer-coarse:min-h-6 text-left text-meta font-semibold leading-snug text-slate-900 outline-none transition hover:underline focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
          title={selected ? 'Clear the highlight' : 'Show the cards on this board that wait on it'}
        >
          <span className="line-clamp-2">{entry.dependency.title}</span>
        </button>

        <div className="mt-1 flex flex-wrap items-center gap-1">
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-micro font-medium text-slate-700" title={`This dependency sits on ${homeBoard}`}>
            {homeBoard}
          </span>
          <span className="rounded-full bg-surface px-2 py-0.5 text-micro font-medium text-slate-600 ring-1 ring-slate-200" title={entry.dependents.map((d) => d.title).join(', ')}>
            Waited on by {dependentCount}
          </span>
        </div>
      </article>
    )
  }

  return (
    <article
      data-boundary-card={entry.dependency.id}
      data-boundary-detail="full"
      data-dense
      data-boundary-state={entry.state}
      aria-labelledby={`boundary-${entry.dependency.id}`}
      // The card itself is the way in: pressing anywhere on it selects it and shows the cards on
      // this board that wait for it. The title below is the keyboard's door to the same act — a
      // card that can only be selected with a pointer is half a control.
      onClick={select}
      className={cn(
        'relative cursor-pointer overflow-hidden rounded-lg border bg-surface px-2.5 pb-2.5 pt-3 shadow-sm transition hover:shadow-md',
        cardBorder,
        selected
          ? 'outline-2 outline-solid outline-offset-[-2px] outline-slate-900 shadow-lg'
          : 'hover:border-slate-400',
        dimCls,
      )}
    >
      {identity && (
        <span
          aria-hidden
          data-boundary-accent
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[3px]"
          style={{ backgroundColor: identity.color }}
        />
      )}
      <div className="flex items-center gap-1.5">
        {identity && (
          <span
            data-boundary-type
            className="shrink-0 rounded border px-1.5 py-px text-micro font-bold uppercase tracking-wide"
            style={chipStyle}
          >
            {identity.name}
          </span>
        )}
        {selected && <LinkedBadge />}
        <button
          onClick={(event) => {
            event.stopPropagation()
            openItem(entry.dependency.id)
          }}
          className="ml-auto flex shrink-0 items-center gap-0.5 rounded-md px-1 py-px pointer-coarse:min-h-6 text-micro font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          title={`Open ${entry.dependency.title} on ${homeBoard}`}
        >
          Open <ArrowUpRight size={11} className="shrink-0" />
        </button>
      </div>

      <h3 id={`boundary-${entry.dependency.id}`} className="mt-0.5">
        <button
          onClick={(event) => {
            // The card's own click is the same act; stopping here would be pointless, but the
            // button must not fire it twice.
            event.stopPropagation()
            select()
          }}
          aria-pressed={selected}
          className="w-full rounded-md pointer-coarse:min-h-6 text-left text-meta font-semibold leading-snug text-slate-900 outline-none transition hover:underline focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
          title={selected ? 'Clear the highlight' : 'Show the cards on this board that wait on it'}
        >
          <span className="line-clamp-2">{entry.dependency.title}</span>
        </button>
      </h3>

      <div className="mt-1 flex flex-wrap items-center gap-1">
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-micro font-medium text-slate-700" title={`This dependency sits on ${homeBoard}`}>
          {homeBoard}
        </span>
      </div>

      {/* Which of this board's cards wait on it — named, each a way in. "opens/focuses that card". */}
      <div className="mt-2 border-t border-slate-200 pt-1.5">
        <p className="text-micro font-semibold uppercase tracking-wide text-slate-500">
          {entry.dependents.length === 1 ? 'Waited on by' : `Waited on by ${entry.dependents.length} cards`}
        </p>
        <ul className="mt-1 space-y-0.5">
          {dependents.map((dependent) => (
            <li key={dependent.id}>
              <button
                onClick={(event) => {
                  event.stopPropagation()
                  if (dimmed) return
                  openItem(dependent.id)
                }}
                className="flex w-full items-center gap-1 rounded-md pointer-coarse:min-h-6 text-left text-micro text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                title={`Open ${dependent.title}`}
              >
                <Rows3 size={10} className="shrink-0 text-slate-400" />
                <span className="min-w-0 truncate">{dependent.title}</span>
              </button>
            </li>
          ))}
        </ul>
        {hidden > 0 && (
          <button
            onClick={(event) => {
              event.stopPropagation()
              if (dimmed) return
              setExpanded(true)
            }}
            className="mt-0.5 text-micro font-medium text-indigo-700 hover:underline pointer-coarse:min-h-6"
          >
            +{hidden} more
          </button>
        )}
      </div>

      <div className="mt-1.5 flex items-center gap-1 border-t border-slate-200 pt-1.5 text-micro text-slate-600">
        <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', STAGE_DOT[entry.stage])} />
        <span className="shrink-0 font-semibold text-slate-700">{STAGE_LABELS[entry.stage]}</span>
        <span className="ml-auto">read-only</span>
        {/* The affordance, not a second control: the card and its name are the control. */}
        <span className={cn('shrink-0', selected ? 'font-semibold text-slate-900' : 'text-slate-500')}>
          · {selected ? 'showing its cards' : 'click to show its cards'}
        </span>
      </div>
    </article>
  )
}
