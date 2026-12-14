import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, ChartNoAxesGantt, ChevronDown, ChevronRight } from 'lucide-react'
import { Card } from './Card'
import { stageCountsOf } from './StageProgressBar'
import { PersonAvatar } from './PersonAvatar'
import { boardInitiatives, isPortfolio, portfolioInitiatives } from '@/domain/board'
import { checklistProgress, isDiscarded, type Graph } from '@/domain/derive'
import { indexIssueTypes, unknownIssueType } from '@/domain/lookups'
import { buildBoardModel } from '@/domain/boardModel'
import { programTimelineGroups } from '@/domain/programTimeline'
import { childWindowsOf } from '@/domain/timelineWindows'
import { layoutProgramTimeline, layoutTimeline, type TimelineBar, type TimelineDay, type TimelineEntry, type TimelineGroupLayout, type TimelineRow } from '@/domain/timelineLayout'
import { TIMELINE_DAY_PX, TIMELINE_ZOOM_LABELS, TIMELINE_ZOOMS } from '@/domain/timelineZoom'
import { peopleOf } from '@/domain/users'
import { parseDay } from '@/domain/filters'
import { STAGE_LABELS } from '@/domain/lanes'
import { useStore } from '@/store'
import { usePhone } from '@/lib/viewport'
import { chipColors, STAGE_ACCENT } from '@/lib/colors'
import { cn } from '@/lib/utils'
import type { IssueType, Item } from '@/domain/types'

/**
 * How much room a bar needs before its people are drawn *inside* it: a title's worth and a face or
 * two. Measured in pixels because that is what a bar has — a span of days times the day's own
 * width — and the zoom steps change that width, so the same days earn a face at every step but the
 * narrowest. Below it the bar keeps its title, and the names are still in the block's tooltip and
 * its panel: a two-day bar with three faces and no words would say less, not more.
 */
const PEOPLE_MIN_PX = 140
/** The room a milestone's label and faces need; near the axis end the label flips to its left. */
const MILESTONE_LABEL_PX = 260
/** The height of one row — the bar's band, and the label beside it. */
const ROW_PX = 56
/** The horizontal step between a parent's name and a child's, used by both indentation and guides. */
const TREE_STEP = 14
/** The centre of a child's status dot at a depth; the branch ends here. */
const childDotX = (depth: number): number => 33 + depth * TREE_STEP
/** The vertical guide that enters a depth; it descends from the parent's dot. */
const trunkX = (level: number): number => (level === 1 ? 34 : 33 + (level - 1) * TREE_STEP)
/** The initiative column: every row's own name, frozen while the axis scrolls under it. */
const LABEL_PX = 280
/**
 * The same column in a narrow window: the name on up to two lines and its percentage. At 280 it would
 * leave a phone's chart under a hundred pixels; the dates it gives up are the bar's own to say.
 */
const LABEL_PX_PHONE = 132
/**
 * The axis's two bands, and their heights. The month band names the period; the day band is the
 * tick row. They are explicit rather than font-sized, because the initiative column's header has
 * to end exactly where the body begins or every label would sit beside the wrong bar.
 */
const MONTH_PX = 28
const DAY_ROW_PX = 22
const HEADER_PX = MONTH_PX + DAY_ROW_PX

/** A single day, read at a glance — the chart's own headers carry the year. */
const fmtDay = (iso: string): string => parseDay(iso)!.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

/** A month and year, for the edge hint that points at work outside the visible axis. */
const fmtMonth = (iso: string): string => parseDay(iso)!.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })

/** A span, precise about what it claims: the year appears when the span crosses one. */
const fmtRange = (fromIso: string, toIso: string): string => {
  const from = parseDay(fromIso)!
  const to = parseDay(toIso)!
  const day = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  return from.getFullYear() === to.getFullYear()
    ? `${day(from)} \u2013 ${day(to)}, ${from.getFullYear()}`
    : `${day(from)}, ${from.getFullYear()} \u2013 ${day(to)}, ${to.getFullYear()}`
}

/**
 * The dates a row states: its target window, a due-only promise, or a target milestone with the
 * promise beside it. A due date is never folded into the target window — they answer different
 * questions, and a bar that claims one as the other would be lying.
 */
const barDates = (bar: Pick<TimelineBar, 'kind' | 'from' | 'dateIso' | 'endIso' | 'dueIso'>): string => {
  if (bar.kind === 'span') {
    const range = fmtRange(bar.dateIso, bar.endIso!)
    return bar.dueIso ? `${range} \u00b7 due ${fmtDay(bar.dueIso)}` : range
  }
  if (bar.from === 'due') return `Due ${fmtDay(bar.dateIso)}`
  const day = fmtDay(bar.dateIso)
  return bar.dueIso && bar.dueIso !== bar.dateIso ? `${day} \u00b7 due ${fmtDay(bar.dueIso)}` : day
}

/** A compact range for the dense third line; the full dates stay in the row's title. */
const fmtShortRange = (fromIso: string, toIso: string): string =>
  `${fmtDay(fromIso)} \u2013 ${fmtDay(toIso)}`

/**
 * A block's people, as a short row of faces.
 *
 * The chart is a chart, so a face is initials and a count — never a name in the flow of a bar. The
 * names are not lost, though: they are in the stack's own name, in the block's title, and in the
 * bar's accessible name, so the initials are decoration over a fact the block states in words. A
 * removed account keeps its place and reads as `Former member` in those words, with the mark the
 * card uses for it.
 *
 * The faces sit **beside each other**, not overlapped: the chart has the room the card's tight
 * footer does not, and an overlap reads as one muddled face at this size rather than as a group.
 */
function PeopleStack({ people, className }: { people: ReturnType<typeof peopleOf>; className?: string }) {
  if (people.length === 0) return null
  const names = people.map((person) => person.name).join(', ')
  return (
    <span
      data-timeline-people={people.length}
      role="img"
      aria-label={names}
      title={names}
      className={cn('flex shrink-0 items-center gap-1', className)}
    >
      {people.slice(0, 3).map((person) => (
        <PersonAvatar key={person.id} user={person} gone={person.gone} small />
      ))}
      {people.length > 3 && (
        <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-slate-200 text-micro font-semibold text-slate-600">
          +{people.length - 3}
        </span>
      )}
    </span>
  )
}

/**
 * One row of the frozen label column.
 *
 * A Program timeline's header row carries the collapse control and the top-level initiative; a
 * child row is indented by its depth and names the board that carries it, because a card below a
 * nested initiative usually lives on another board. The flat timeline keeps its own simpler row:
 * every row there is a scheduled initiative, with no group to draw.
 */
function TimelineLabelRow({
  row,
  group,
  people,
  percent,
  nextDepth,
  onOpen,
  onToggle,
  narrow = false,
}: {
  row: TimelineRow
  group?: TimelineGroupLayout
  people: ReturnType<typeof peopleOf>
  percent?: number
  /** The depth of the next row, so a tree trunk knows whether it continues. */
  nextDepth?: number
  onOpen: (id: string) => void
  onToggle: (id: string) => void
  /**
   * A narrow window's column: the name on up to two lines, and nothing under it. The dates and the
   * state are the bar's to show and the panel's to say; the whole row still opens the item.
   */
  narrow?: boolean
}) {
  const name = narrow ? 'block line-clamp-2 [overflow-wrap:anywhere]' : 'block truncate'
  const shown = row.bar ? barDates(row.bar) : 'No target dates'
  const who = people.map((person) => person.name).join(', ')
  const rollup =
    row.bar?.rollupStartIso && row.bar.rollupEndIso ? fmtRange(row.bar.rollupStartIso, row.bar.rollupEndIso) : undefined
  const derived = row.bar?.derived === true
  const rollupNote = derived
    ? 'rolled up from children'
    : row.bar?.rollupStartIso && row.bar.rollupEndIso
      ? `children ${fmtShortRange(row.bar.rollupStartIso, row.bar.rollupEndIso)}`
      : undefined
  const rollupTitle = derived ? 'rolled up from children' : rollup ? `children ${rollup}` : undefined
  const title = [
    row.entry.title,
    shown,
    row.entry.boardName,
    STAGE_LABELS[row.entry.bucket],
    row.entry.typeName,
    who,
    rollupTitle,
  ]
    .filter(Boolean)
    .join(' \u00b7 ')
  const dot = chipColors(STAGE_ACCENT[row.entry.bucket]).background
  // Beside the name in a wide column; under it in a narrow one, so a deep row keeps room for a name
  // to tap rather than giving its last pixels to a number.
  const share = (
    <span
      className={cn('text-micro font-semibold tabular-nums text-slate-600', narrow ? 'block leading-tight' : 'shrink-0')}
      title="Share of the work below that is done"
    >
      {percent ?? 0}%
    </span>
  )
  const early = row.bar?.dueBeforeTarget === true
  const tree = Boolean(row.groupId)
  const childTrunk = tree && nextDepth !== undefined && nextDepth > row.depth ? trunkX(row.depth + 1) : undefined
  const ancestors =
    tree && row.depth > 0
      ? Array.from({ length: row.depth }, (_, i) => {
          const level = i + 1
          return { level, x: trunkX(level), continues: nextDepth !== undefined && nextDepth >= level }
        })
      : []

  if (row.header) {
    const notes = [
      STAGE_LABELS[row.entry.bucket],
      group?.below ? `${group.below} below` : 'No work below',
      group?.undated ? `${group.undated} undated` : '',
      group?.collapsed && group.hidden ? `${group.hidden} hidden` : '',
    ]
      .filter(Boolean)
      .join(' \u00b7 ')
    return (
      <div
        data-timeline-group-id={row.groupId}
        data-timeline-label-id={row.entry.id}
        title={title}
        className="relative flex items-center gap-1.5 border-b border-slate-200 bg-slate-50 pr-2"
        style={{ height: ROW_PX, paddingLeft: 30 }}
      >
        {childTrunk !== undefined && (
          <span
            data-timeline-connector="trunk"
            className="pointer-events-none absolute w-px bg-slate-400"
            style={{ left: childTrunk, top: ROW_PX / 2, height: ROW_PX / 2 }}
          />
        )}
        <button
          type="button"
          data-timeline-group-toggle={row.groupId}
          onClick={() => onToggle(row.groupId)}
          aria-expanded={!group?.collapsed}
          aria-label={`${group?.collapsed ? 'Expand' : 'Collapse'} ${row.entry.title}`}
          className="absolute top-1/2 left-1 z-10 grid h-5 w-5 -translate-y-1/2 pointer-coarse:h-6 pointer-coarse:w-6 place-items-center rounded-md text-slate-500 transition hover:bg-slate-200 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500"
        >
          {group?.collapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
        </button>
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: dot }} />
        <button type="button" onClick={() => onOpen(row.entry.id)} className={cn('min-w-0 flex-1 text-left', narrow && 'flex flex-col justify-center self-stretch')}>
          <span className={cn(name, 'text-meta font-semibold leading-tight text-slate-800 hover:text-indigo-700')}>
            {row.entry.title}
          </span>
          {!narrow && (
            <>
              <span data-timeline-label-dates className="block truncate text-micro leading-tight text-slate-500">
                {row.entry.boardName ? `${row.entry.boardName} \u00b7 ` : ''}
                {shown}
              </span>
              <span className="block truncate text-micro leading-tight text-slate-500">
                {notes}
                {early && <span className="text-amber-700">{' \u00b7 due before target'}</span>}
                {rollupNote && <span className="text-slate-500">{` \u00b7 ${rollupNote}`}</span>}
              </span>
            </>
          )}
          {narrow && share}
        </button>
        {!narrow && share}
      </div>
    )
  }

  const indent = row.groupId ? 30 + row.depth * TREE_STEP : 8 + Math.min(row.depth, 5) * 10
  const notes = [STAGE_LABELS[row.entry.bucket], row.entry.typeName].filter(Boolean).join(' \u00b7 ')
  return (
    <div
      data-timeline-label-id={row.entry.id}
      data-timeline-child={row.entry.itemKind}
      title={title}
      className="relative flex items-center gap-1.5 border-b border-slate-100 pr-2"
      style={{ height: ROW_PX, paddingLeft: indent }}
    >
      {ancestors.map(({ level, x, continues }) => (
        <span
          key={level}
          data-timeline-connector="trunk"
          className="pointer-events-none absolute w-px bg-slate-400"
          style={{ left: x, top: 0, height: continues ? ROW_PX : ROW_PX / 2 }}
        />
      ))}
      {tree && row.depth > 0 && (
        <span
          data-timeline-connector="branch"
          className="pointer-events-none absolute h-px bg-slate-400"
          style={{ left: trunkX(row.depth), top: ROW_PX / 2, width: childDotX(row.depth) - trunkX(row.depth) }}
        />
      )}
      {childTrunk !== undefined && (
        <span
          data-timeline-connector="trunk"
          className="pointer-events-none absolute w-px bg-slate-400"
          style={{ left: childTrunk, top: ROW_PX / 2, height: ROW_PX / 2 }}
        />
      )}
      <span
        className={cn('h-1.5 w-1.5 shrink-0', row.entry.itemKind === 'card' ? 'rounded-[2px]' : 'rounded-full')}
        style={{ background: dot }}
      />
      <button type="button" onClick={() => onOpen(row.entry.id)} className={cn('min-w-0 flex-1 text-left', narrow && 'flex flex-col justify-center self-stretch')}>
        <span className={cn(name, 'text-meta font-medium leading-tight text-slate-800 hover:text-indigo-700')}>
          {row.entry.title}
        </span>
        {!narrow && (
          <>
            <span data-timeline-label-dates className="block truncate text-micro leading-tight text-slate-500">
              {row.entry.boardName ? `${row.entry.boardName} \u00b7 ` : ''}
              {shown}
            </span>
            <span className="block truncate text-micro leading-tight text-slate-500">
              {notes}
              {early && <span className="text-amber-700">{' \u00b7 due before target'}</span>}
              {rollupNote && <span className="text-slate-500">{` \u00b7 ${rollupNote}`}</span>}
            </span>
          </>
        )}
        {narrow && row.entry.itemKind === 'initiative' && share}
      </button>
      {!narrow && row.entry.itemKind === 'initiative' && share}
    </div>
  )
}

/**
 * The axis's rhythm: one line per day boundary, and a stronger one where a week or a month begins.
 *
 * Drawn as lines at the *left* edge of each day rather than as a border on each cell. A per-cell
 * border puts one line on a day's right edge and, at a month's first day, a second on its left —
 * so the boundary that names a month was twice as thick as every other, and the columns read
 * unevenly exactly where the eye is looking for the scale. One line at one x is one column.
 */
function GridLines({ days, dayPx }: { days: TimelineDay[]; dayPx: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {days.map((day) =>
        day.offset === 0 ? null : (
          <span
            key={day.offset}
            data-timeline-line={day.monthStart ? 'month' : day.weekStart ? 'week' : 'day'}
            className={cn('absolute inset-y-0 w-px', day.monthStart || day.weekStart ? 'bg-slate-300' : 'bg-slate-200')}
            style={{ left: day.offset * dayPx }}
          />
        ),
      )}
    </div>
  )
}

/**
 * The board's initiatives laid out over time.
 *
 * The same view idea as the dashboard — the board's initiatives, one computation — but
 * arranged by their target dates instead of listed. The geometry comes from the domain's
 * `layoutTimeline`; this surface only draws what it returns, so nothing here can invent a
 * date, a row or a colour. Read-only by design: no drag-to-reschedule — moving a date is a write,
 * and writes belong to an explicit action. What a reader does choose is how wide a day is drawn:
 * `timelineZoom` supplies the one number every piece of geometry multiplies, and the layout itself
 * never learns about pixels.
 */
export function TimelineView({ boardId }: { boardId: string }) {
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const issueTypes = useStore((s) => s.issueTypes)
  const boards = useStore((s) => s.boards)
  const users = useStore((s) => s.users)
  const openItem = useStore((s) => s.openItem)
  const openItemDependencies = useStore((s) => s.openItemDependencies)
  const connectionScopeId = useStore((s) => s.connectionScopeId)
  const timelineZoom = useStore((s) => s.timelineZoom)
  const setTimelineZoom = useStore((s) => s.setTimelineZoom)
  const phone = usePhone()
  const labelPx = phone ? LABEL_PX_PHONE : LABEL_PX

  const graph: Graph = { items, edges, links, placements, lanes }
  // The board's readings, indexed once. `rollupOf` per initiative per render walked the same
  // arrays again and again; this is the model the board and the initiatives flow already use.
  const model = useMemo(
    () => buildBoardModel(graph),
    // The graph object is rebuilt each render; these are the identities that can change.
    [items, edges, links, placements, lanes],
  )
  const typeIndex = useMemo(() => indexIssueTypes(issueTypes), [issueTypes])
  const typeOf = (typeId: string): IssueType => typeIndex.get(typeId) ?? unknownIssueType(typeId)
  const board = boards.find((b) => b.id === boardId)
  // A Program board reads the plan below its own top-level initiatives; a team or portfolio board
  // keeps the flat list of the initiatives it holds. The population is the same in every case.
  const program = board?.band === 'program'
  // A portfolio holds no initiatives of its own: its timeline reads the outcomes in its remit and
  // those linked to its objectives, wherever their board sits.
  const initiatives = useMemo(
    () =>
      isPortfolio(board)
        ? portfolioInitiatives(graph, boards, boardId, issueTypes)
        : boardInitiatives(graph, boardId, issueTypes),
    [board, boards, boardId, edges, issueTypes, items, lanes, links, placements],
  )
  // The earliest and latest day each initiative's work below covers. One pass over the
  // decomposition, shared by the flat and grouped readings so they cannot disagree.
  const childWindows = useMemo(
    () => childWindowsOf(graph),
    [items, edges, links, placements, lanes],
  )
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set())
  // Collapse is a reading, not a design: a different board starts with every swimlane open.
  useEffect(() => setCollapsedGroups(new Set()), [boardId])
  const toggleGroup = (id: string) =>
    setCollapsedGroups((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const groups = useMemo(() => {
    if (!program) return []
    const withWindow = (entry: TimelineEntry): TimelineEntry => {
      if (entry.itemKind !== 'initiative') return entry
      const window = childWindows.get(entry.id)
      return window ? { ...entry, rollupStartDate: window.start, rollupEndDate: window.end } : entry
    }
    return programTimelineGroups(graph, boards, boardId, issueTypes, (id) => model.rollup.get(id)?.bucket ?? 'backlog').map(
      (group) => ({ root: withWindow(group.root), children: group.children.map(withWindow) }),
    )
  }, [program, boards, boardId, edges, issueTypes, items, lanes, links, placements, model, childWindows])
  const layout = useMemo(
    () =>
      program
        ? layoutProgramTimeline(groups, { collapsed: collapsedGroups })
        : layoutTimeline(
            initiatives.map((i) => {
              const window = childWindows.get(i.id)
              return {
                id: i.id,
                title: i.title,
                targetStartDate: i.targetStartDate,
                targetEndDate: i.targetEndDate,
                dueDate: i.dueDate,
                ...(window ? { rollupStartDate: window.start, rollupEndDate: window.end } : {}),
                bucket: model.rollup.get(i.id)?.bucket ?? 'backlog',
              }
            }),
          ),
    [program, groups, collapsedGroups, initiatives, model, childWindows],
  )
  const groupByRow = useMemo(
    () => new Map((layout.groups ?? []).map((group) => [group.row, group])),
    [layout.groups],
  )
  // The flat timeline has one row per scheduled initiative; the grouped one already carries its
  // header and child rows. Both are drawn by the same label component, so dates, status, board and
  // a due promise read the same way on every board type.
  const labelRows = useMemo<TimelineRow[]>(
    () =>
      layout.rows ??
      layout.bars.map((bar) => ({
        row: bar.row,
        groupId: '',
        depth: 0,
        header: false,
        entry: { id: bar.id, title: bar.title, bucket: bar.bucket, itemKind: 'initiative' as const },
        bar,
      })),
    [layout.rows, layout.bars],
  )

  // One width for the whole axis, and the people of every block resolved once for the three places
  // a block can show them. A grouped timeline's rows carry cards as well as initiatives, so the
  // directory is read for every entry the layout draws.
  const dayPx = TIMELINE_DAY_PX[timelineZoom]
  const peopleByBar = useMemo(() => {
    const ids = program
      ? groups.flatMap((group) => [group.root.id, ...group.children.map((child) => child.id)])
      : initiatives.map((initiative) => initiative.id)
    return new Map(ids.map((id) => [id, peopleOf(users, model.itemsById.get(id)?.assignees)]))
  }, [program, groups, initiatives, users, model])

  /**
   * Zooming keeps the reader's place.
   *
   * The axis is as long as the work is and is scrolled sideways, so a wider day must not throw the
   * reader back to the start. The day under the axis's left edge is `scrollLeft / dayPx`, and it
   * stays that day: the labels are sticky and take the same width at every step, so the arithmetic
   * is one ratio.
   */
  const scroller = useRef<HTMLDivElement>(null)
  const drawnAt = useRef(dayPx)
  const centeredFor = useRef<string | null>(null)
  useLayoutEffect(() => {
    const el = scroller.current
    const previous = drawnAt.current
    if (el && previous !== dayPx) el.scrollLeft = (el.scrollLeft / previous) * dayPx
    drawnAt.current = dayPx
  }, [dayPx])

  // What part of the axis is on screen, in axis pixels. The labels are sticky and cover the first
  // labelPx of the scroller, so the visible axis begins at `scrollLeft` and is `clientWidth -
  // labelPx` wide. A bar outside that window gets an edge hint in its own row.
  const [axisWindow, setAxisWindow] = useState({ left: 0, right: Number.POSITIVE_INFINITY })
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    const measure = () =>
      setAxisWindow({
        left: el.scrollLeft,
        right: el.scrollLeft + Math.max(0, el.clientWidth - labelPx),
      })
    measure()
    el.addEventListener('scroll', measure, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(el)
    return () => {
      el.removeEventListener('scroll', measure)
      observer?.disconnect()
    }
  }, [dayPx, layout.totalDays, labelPx])

  /** Bring a bar into the middle of what the reader can see. */
  const revealBar = (bar: (typeof layout.bars)[number]) => {
    const el = scroller.current
    if (!el) return
    const visible = Math.max(0, el.clientWidth - labelPx)
    const target = Math.max(0, bar.start * dayPx - visible / 2)
    const end = Math.max(0, el.scrollWidth - el.clientWidth)
    el.scrollTo({ left: Math.min(target, end), behavior: 'smooth' })
  }

  /** Put today in the middle of the visible axis. */
  const scrollToToday = (behavior: ScrollBehavior = 'smooth') => {
    const el = scroller.current
    if (!el || layout.today === null) return
    const visible = Math.max(0, el.clientWidth - labelPx)
    const target = Math.max(0, (layout.today + 0.5) * dayPx - visible / 2)
    const end = Math.max(0, el.scrollWidth - el.clientWidth)
    el.scrollTo({ left: Math.min(target, end), behavior })
  }

  // The first reading of a board opens on today, not on the first month the work happens to
  // mention. One centering per board: after that a zoom, a collapse or a scroll is the reader's.
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el || layout.today === null) return
    if (centeredFor.current === boardId) return
    centeredFor.current = boardId
    const visible = Math.max(0, el.clientWidth - labelPx)
    const target = Math.max(0, (layout.today + 0.5) * dayPx - visible / 2)
    const end = Math.max(0, el.scrollWidth - el.clientWidth)
    el.scrollLeft = Math.min(target, end)
  }, [boardId, layout.today, layout.totalDays, dayPx, labelPx])

  return (
    <div className="flex h-full min-h-0 flex-col overflow-auto bg-ground p-4">
      <div className="mx-auto w-full">
        {/* Header — the board's name, and how much of its work has dates at all. */}
        <div className="mb-3 flex flex-wrap items-end gap-x-6 gap-y-2 rounded-lg border border-slate-200 bg-surface px-4 py-3 shadow-sm">
          <div>
            <div className="flex items-center gap-1.5 text-meta font-bold uppercase tracking-wide text-slate-600">
              <ChartNoAxesGantt size={12} /> Timeline
            </div>
            <div className="text-heading font-semibold text-slate-800">{board?.name ?? 'Board'}</div>
          </div>
          <div data-timeline-controls className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2 text-meta text-slate-600 phone:ml-0">
            <span>
              <span className="font-semibold text-slate-800">{initiatives.length}</span> initiatives
            </span>
            {program && (
              <span title="Top-level initiatives, each heading a swimlane">
                <span className="font-semibold text-slate-800">{groups.length}</span> top-level
              </span>
            )}
            <span>
              <span className={cn('font-semibold', layout.unscheduled.length > 0 ? 'text-amber-700' : 'text-slate-800')}>
                {layout.unscheduled.length}
              </span>{' '}
              unscheduled
            </span>
            <button
              type="button"
              data-timeline-today-button
              onClick={() => scrollToToday()}
              disabled={layout.today === null || initiatives.length === 0}
              aria-label="Go to today"
              title={
                layout.today === null || initiatives.length === 0 ? 'Today is outside this timeline' : 'Scroll to today'
              }
              className="tap flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-surface px-2 py-1 text-meta font-medium text-slate-700 transition enabled:hover:border-slate-300 enabled:hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
            >
              <CalendarDays size={13} /> Today
            </button>
            {/* Every width is offered at once, and the selected one says so: a reader should not
                have to press an arrow to discover what the other steps are. */}
            <div
              role="group"
              aria-label="Zoom"
              className="flex items-center rounded-lg border border-slate-200 bg-surface p-0.5"
            >
              {TIMELINE_ZOOMS.map((zoom) => (
                <button
                  key={zoom}
                  type="button"
                  data-timeline-zoom-option={zoom}
                  onClick={() => setTimelineZoom(zoom)}
                  aria-pressed={timelineZoom === zoom}
                  className={cn(
                    'tap rounded-md px-2 py-1 text-meta font-medium transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500',
                    timelineZoom === zoom
                      ? 'bg-solid-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  )}
                >
                  {TIMELINE_ZOOM_LABELS[zoom]}
                </button>
              ))}
              <span data-timeline-zoom={timelineZoom} aria-live="polite" className="sr-only">
                {TIMELINE_ZOOM_LABELS[timelineZoom]}
              </span>
            </div>
          </div>
        </div>

        {initiatives.length === 0 ? (
          <div className="flex items-center justify-center rounded-lg border border-slate-200 bg-surface p-10 shadow-sm">
            <div className="flex max-w-sm flex-col items-center gap-2 text-center">
              <ChartNoAxesGantt size={20} className="text-slate-400" />
              <h2 className="text-title font-semibold text-slate-800">No initiatives</h2>
              <p className="text-meta text-slate-600">This board has no initiatives to lay out over time.</p>
            </div>
          </div>
        ) : (
          <>
            {/* The chart. One width per day — the zoom's — and horizontally scrollable: the axis is
                as long as the work is. Nothing here drag-reschedules. The initiative column is
                frozen to the left: a bar scrolled off its own name is unreadable, so the name
                travels with the row. */}
            <div ref={scroller} data-timeline-scroll data-dense className="overflow-x-auto rounded-lg border border-slate-200 bg-surface shadow-sm">
              <div className="relative flex" style={{ width: labelPx + layout.totalDays * dayPx }}>
                {/* The initiative column — one row per scheduled initiative, in the layout's
                    own order, so every label sits beside its bar. */}
                <div
                  data-timeline-labels
                  className="sticky left-0 z-20 shrink-0 border-r border-slate-200 bg-surface"
                  style={{ width: labelPx }}
                >
                  <div
                    style={{ height: HEADER_PX }}
                    className="flex items-center border-b border-slate-200 px-2 text-meta font-bold uppercase tracking-wide text-slate-600"
                  >
                    {program ? 'Initiative / work' : 'Initiative'}
                  </div>
                  {labelRows.map((row, index) => (
                    <TimelineLabelRow
                      key={row.header ? `group-${row.groupId}` : row.entry.id}
                      row={row}
                      group={row.header ? groupByRow.get(row.row) : undefined}
                      people={peopleByBar.get(row.entry.id) ?? []}
                      percent={model.rollup.get(row.entry.id)?.percent}
                      nextDepth={labelRows[index + 1]?.depth}
                      onOpen={openItem}
                      onToggle={toggleGroup}
                      narrow={phone}
                    />
                  ))}
                </div>

                {/* The axis: months over days, the days' own grid down the body, and the bars. */}
                <div className="relative shrink-0" style={{ width: layout.totalDays * dayPx }}>
                  {/* Period headers — whole calendar months, positioned by the layout. */}
                  <div className="flex border-b border-slate-200" style={{ height: MONTH_PX }}>
                    {layout.months.map((m, index) => (
                      <div
                        key={`${m.year}-${m.month}`}
                        data-timeline-month={`${m.year}-${m.month + 1}`}
                        style={{ width: m.days * dayPx }}
                        // The line is drawn on the month's *first* day, which is where the day
                        // grid draws it too — a right border would put it one pixel off.
                        className={cn(
                          'flex shrink-0 items-center truncate border-slate-300 px-2 text-meta font-semibold text-slate-700',
                          index > 0 && 'border-l',
                        )}
                      >
                        {new Date(m.year, m.month, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                      </div>
                    ))}
                  </div>

                  {/* The tick row: a day number per column, weekends muted and the today column
                      named. Every tick is a day the domain actually contains, and its tooltip
                      spells the date out in full. */}
                  <div
                    data-timeline-days
                    className="relative flex border-b border-slate-200 bg-slate-50"
                    style={{ height: DAY_ROW_PX }}
                  >
                    {layout.days.map((d) => (
                      <div
                        key={d.offset}
                        data-timeline-day={d.dateIso}
                        title={fmtDay(d.dateIso)}
                        style={{ width: dayPx }}
                        className={cn(
                          'flex shrink-0 items-center justify-center text-micro tabular-nums',
                          // Weekends are muted by their band, never by a lighter grey: the
                          // number has to stay above the legibility floor to be readable at all.
                          d.weekend ? 'bg-slate-100 text-slate-600' : 'text-slate-600',
                          d.monthStart && 'font-semibold text-slate-800',
                          layout.today === d.offset && 'bg-rose-100 font-bold text-rose-700',
                        )}
                      >
                        {d.day}
                      </div>
                    ))}
                    <GridLines days={layout.days} dayPx={dayPx} />
                  </div>

                  {/* The body: the days' grid, then the row hairlines over it, then the bars.
                      One grid, not two textures — the rows are separated by the same hairline
                      the Initiative column draws, so both sides of the chart speak the same way.
                      Day columns go underneath so a row's line is never interrupted by a
                      weekend's fill. */}
                  <div className="relative" style={{ height: Math.max(layout.rowCount * ROW_PX, 96) }} data-timeline-body>
                    {/* A column per day, so a bar can be read against the numbers above it. The
                        weekends are the only fill left: they are the days a target usually does
                        not land on, and seeing them makes a span read as weeks. */}
                    {layout.days.map((d) => (
                      <div
                        key={d.offset}
                        className={cn('pointer-events-none absolute inset-y-0', d.weekend && 'bg-slate-50')}
                        style={{ left: d.offset * dayPx, width: dayPx }}
                      />
                    ))}
                    <GridLines days={layout.days} dayPx={dayPx} />
                    {Array.from({ length: layout.rowCount }, (_, r) => (
                      <div
                        key={r}
                        className="pointer-events-none absolute inset-x-0 border-b border-slate-100"
                        style={{ top: r * ROW_PX, height: ROW_PX }}
                      />
                    ))}

                  {/* An initiative with its own dates can still have a wider plan below it. The
                      child window is a dashed range on the bar's own line, so only the part that
                      reaches beyond the bar is seen: the solid bar keeps the dates somebody wrote
                      on the initiative, the range names the span its work covers. */}
                  {layout.bars.map((bar) => {
                    if (bar.derived || bar.rollupStart === undefined || bar.rollupEnd === undefined) return null
                    return (
                      <div
                        key={`rollup-${bar.id}`}
                        data-timeline-rollup-id={bar.id}
                        data-timeline-rollup-start={bar.rollupStartIso}
                        data-timeline-rollup-end={bar.rollupEndIso}
                        className="pointer-events-none absolute"
                        style={{
                          left: bar.rollupStart * dayPx,
                          top: bar.row * ROW_PX + ROW_PX / 2,
                          width: (bar.rollupEnd - bar.rollupStart) * dayPx,
                        }}
                      >
                        <div className="h-0 border-t-2 border-dashed border-slate-400" />
                        <span className="absolute -top-1 -left-px h-2 w-px rounded-md bg-slate-400" />
                        <span className="absolute -top-1 -right-px h-2 w-px rounded-md bg-slate-400" />
                      </div>
                    )
                  })}

                  {/* Bars and milestones — position, row and colour straight from the layout.
                      The colour is the bucket the work beneath derived: a bar cannot claim a
                      stage it does not have, because nothing here accepts a setting. */}
                  {layout.bars.map((bar) => {
                    const chip = chipColors(STAGE_ACCENT[bar.bucket])
                    const shown = barDates(bar)
                    // The block's own people, never the children's: a bar refuses to claim a bucket
                    // it does not have, and a face is the same kind of claim.
                    const people = peopleByBar.get(bar.id) ?? []
                    const who = people.map((person) => person.name).join(', ')
                    const label = `${bar.title} \u00b7 ${shown}${bar.boardName ? ` \u00b7 ${bar.boardName}` : ''}${
                      bar.typeName ? ` \u00b7 ${bar.typeName}` : ''
                    } \u00b7 ${STAGE_LABELS[bar.bucket]}${who ? ` \u00b7 ${who}` : ''}${
                      bar.dueBeforeTarget ? ' \u00b7 due before target' : ''
                    }`
                    const width = (bar.end - bar.start) * dayPx
                    // A milestone at the right edge would carry its label off the grid; it reads
                    // to the left there instead, so the month column the reader is looking at is
                    // still where the work is named.
                    const milestoneAtEnd =
                      bar.kind === 'milestone' &&
                      (bar.start + 0.5) * dayPx + MILESTONE_LABEL_PX > layout.totalDays * dayPx
                    const grouped = bar.groupId
                      ? {
                          'data-timeline-group': bar.groupId,
                          'data-timeline-depth': bar.depth ?? 0,
                          'data-timeline-item-kind': bar.itemKind,
                        }
                      : {}
                    return bar.kind === 'span' ? (
                      <button
                        key={bar.id}
                        data-timeline-bar-id={bar.id}
                        data-timeline-bucket={bar.bucket}
                        data-timeline-derived={bar.derived ? 'true' : undefined}
                        data-timeline-bar-due-before-target={bar.dueBeforeTarget ? 'true' : 'false'}
                        {...grouped}
                        onClick={() => openItem(bar.id)}
                        title={label}
                        className={cn(
                          'absolute flex items-center overflow-hidden rounded-md px-1.5 text-left transition hover:brightness-95',
                          bar.derived ? 'border border-dashed shadow-none' : 'shadow-sm',
                          bar.dueBeforeTarget && 'ring-2 ring-amber-400 ring-inset',
                        )}
                        style={{
                          left: bar.start * dayPx,
                          width,
                          top: bar.row * ROW_PX + 10,
                          height: ROW_PX - 20,
                          ...(bar.derived
                            ? { background: 'var(--color-slate-50)', color: 'var(--color-slate-700)', borderColor: chip.background }
                            : { background: chip.background, color: chip.color }),
                        }}
                      >
                        {/* The words, then the faces directly after them — not pushed to the far
                            end of the bar: a quarter-long span is thousands of pixels wide, and a
                            face at its end would be off-screen exactly where the bar is read. The
                            wrapper is capped at the bar and the title truncates inside it, so a
                            short bar loses the face rather than overflowing. */}
                        <span className="flex min-w-0 max-w-full items-center gap-1.5">
                          <span className="flex min-w-0 flex-col justify-center leading-tight">
                            <span className="truncate text-meta font-medium">{bar.title}</span>
                            <span className="truncate text-micro">{shown}</span>
                          </span>
                          {/* A bar too narrow for a face keeps its words instead: the names travel
                              in the block's title, and opening it shows the people in the panel. */}
                          {people.length > 0 && width >= PEOPLE_MIN_PX && <PeopleStack people={people} />}
                        </span>
                      </button>
                    ) : (
                      <button
                        key={bar.id}
                        data-timeline-milestone-id={bar.id}
                        data-timeline-bucket={bar.bucket}
                        data-timeline-derived={bar.derived ? 'true' : undefined}
                        data-timeline-milestone-due-before-target={bar.dueBeforeTarget ? 'true' : 'false'}
                        {...grouped}
                        {...(bar.from === 'due'
                          ? {
                              'data-timeline-due-id': bar.id,
                              'data-timeline-due-date': bar.dueIso,
                              'data-timeline-due-before-target': bar.dueBeforeTarget ? 'true' : 'false',
                            }
                          : {})}
                        onClick={() => openItem(bar.id)}
                        title={label}
                        // Under a finger the mark is 10 px: the button reaches 12 px either side of
                        // the day so there is a 24 px target, and the mark stays where it was.
                        className="group absolute flex items-center transition hover:brightness-95 pointer-coarse:-ml-3 pointer-coarse:min-w-6 pointer-coarse:pl-3"
                        style={{ left: (bar.start + 0.5) * dayPx, top: bar.row * ROW_PX + 10, height: ROW_PX - 20 }}
                      >
                        {/* Distinct marks, centred on the day: a hollow circle where the work
                            begins, a filled diamond where it is due or ends, a filled dot for an
                            initiative that is a single day, and a rose diamond for a promise with
                            no target window beside it. */}
                        <span
                          data-timeline-milestone-from={bar.from}
                          className={cn(
                            'shrink-0 -translate-x-1/2 shadow-sm',
                            bar.from === 'end' && 'h-2.5 w-2.5 rotate-45 rounded-[2px]',
                            bar.from === 'both' && 'h-2.5 w-2.5 rounded-full',
                            (bar.from === 'end' || bar.from === 'both') &&
                              (bar.dueBeforeTarget ? 'ring-2 ring-amber-400' : 'ring-1 ring-inset ring-slate-900/20'),
                            bar.from === 'due' && 'h-2.5 w-2.5 rotate-45 rounded-[2px] ring-1 ring-white/50',
                            bar.from === 'start' && 'h-3 w-3 rounded-full border-[3px] bg-surface',
                            bar.from === 'start' && bar.dueBeforeTarget && 'ring-2 ring-amber-400',
                            bar.derived && 'border-2 border-dashed bg-surface shadow-none',
                          )}
                          style={
                            bar.derived
                              ? { borderColor: chip.background, background: 'var(--color-surface)' }
                              : bar.from === 'start'
                                ? { borderColor: chip.background }
                                : bar.from === 'due'
                                  ? { background: '#e11d48' }
                                  : { background: chip.background }
                          }
                        />
                        <span
                          data-timeline-milestone-label
                          className={cn(
                            'flex min-w-0 max-w-64 items-center',
                            milestoneAtEnd ? 'absolute right-full mr-2' : 'ml-1',
                          )}
                        >
                          <span className="flex min-w-0 max-w-44 items-baseline">
                            <span className="truncate text-meta text-slate-700 group-hover:text-slate-900">
                              {bar.title}
                            </span>
                            <span className="shrink-0 text-micro text-slate-600">&nbsp;· {shown}</span>
                          </span>
                          <PeopleStack people={people} className="ml-1.5" />
                        </span>
                      </button>
                    )
                  })}

                  {/* A due date is a promise beside the plan, so it is a mark on the row rather
                      than a second bar: it stays visible when the target window does not cover it,
                      and a due-only item is already drawn as a due milestone above. */}
                  {layout.bars.map((bar) => {
                    if (bar.due === undefined || bar.from === 'due') return null
                    const due = fmtDay(bar.dueIso!)
                    return (
                      <span
                        key={`due-${bar.id}`}
                        data-timeline-due-id={bar.id}
                        data-timeline-due-date={bar.dueIso}
                        data-timeline-due-before-target={bar.dueBeforeTarget ? 'true' : 'false'}
                        title={`Due ${due}${bar.dueBeforeTarget ? ' — before the target date' : ''}`}
                        aria-hidden
                        className={cn(
                          'pointer-events-none absolute z-10 -translate-x-1/2 rotate-45 rounded-[1px] bg-solid-rose-600',
                          bar.dueBeforeTarget ? 'h-2.5 w-2.5 ring-2 ring-amber-500' : 'h-2 w-2 ring-1 ring-surface',
                        )}
                        style={{
                          left: (bar.due + 0.5) * dayPx,
                          top: bar.row * ROW_PX + (ROW_PX - (bar.dueBeforeTarget ? 10 : 8)) / 2,
                        }}
                      />
                    )
                  })}

                  {/* A bar outside the visible slice of the axis leaves a row that looks empty.
                      The label now carries its dates, and this small edge pill says which side it
                      is on; pressing it brings the bar into the middle of the view. */}
                  {layout.bars.map((bar) => {
                    const startPx = bar.start * dayPx
                    const endPx = bar.end * dayPx
                    const edge = endPx <= axisWindow.left ? 'left' : startPx >= axisWindow.right ? 'right' : null
                    if (!edge) return null
                    const date = fmtMonth(edge === 'left' ? bar.endIso ?? bar.dateIso : bar.dateIso)
                    return (
                      <button
                        key={`edge-${bar.id}`}
                        type="button"
                        data-timeline-edge-hint={edge}
                        data-timeline-edge-hint-id={bar.id}
                        onClick={() => revealBar(bar)}
                        aria-label={`${edge === 'left' ? '← ' : ''}${date}${edge === 'right' ? ' →' : ''} — ${bar.title}. Scroll into view.`}
                        title={`${bar.title} \u00b7 ${barDates(bar)}`}
                        className="absolute z-10 flex items-center rounded-full bg-surface/95 px-2 py-0.5 text-micro pointer-coarse:min-h-6 font-semibold text-slate-600 shadow-sm ring-1 ring-slate-300 transition hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        style={{
                          top: bar.row * ROW_PX + 14,
                          ...(edge === 'left'
                            ? { left: axisWindow.left + 4 }
                            : { right: layout.totalDays * dayPx - axisWindow.right + 4 }),
                        }}
                      >
                        {edge === 'left' ? '← ' : ''}
                        {date}
                        {edge === 'right' ? ' →' : ''}
                      </button>
                    )
                  })}

                  {layout.rowCount === 0 && (
                    <div className="flex h-full items-center justify-center px-4">
                      <p className="text-meta text-slate-600">
                        Nothing is dated yet — every initiative here is in the tray below.
                      </p>
                    </div>
                  )}
                </div>

                  {/* Today, drawn only when the domain actually contains it — the layout answers
                      that, so the marker can never point at an invented place. It spans the
                      axis, header included, and sits above the bars: the one date here that is
                      not a target must never be hidden by the work it cuts through. It starts
                      at the axis, not the card, because the initiative column is not a date. */}
                  {layout.today !== null && (
                    <>
                      <div
                        data-timeline-today
                        className="absolute inset-y-0 z-10 w-px bg-solid-rose-500"
                        style={{ left: (layout.today + 0.5) * dayPx }}
                      />
                      <span
                        className="absolute top-0 z-10 -translate-x-1/2 rounded-b-md bg-solid-rose-700 px-1.5 py-px text-micro font-bold uppercase tracking-wide text-white"
                        style={{ left: (layout.today + 0.5) * dayPx }}
                      >
                        Today
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* The unscheduled tray — a place, not a position: work with no target dates is
                never invented onto the axis. These are the same initiative cards the
                initiatives workflow draws, so the tray reads as work, not as buttons. */}
            {layout.unscheduled.length > 0 && (
              <div className="mt-3 rounded-lg border border-slate-200 bg-surface p-3 shadow-sm">
                <div className="text-meta font-semibold uppercase tracking-wide text-slate-600">Unscheduled — no dates</div>
                <p className="mt-1 text-micro text-slate-600">
                  These initiatives have no target or due date, so they are not placed on the chart. Set a date in an
                  initiative&rsquo;s panel to schedule it.
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {layout.unscheduled.map((u) => {
                    const item = initiatives.find((i) => i.id === u.id)
                    if (!item) return null
                    // The direct children — archived ones included, because the rollup counts them and the count
                    // beside the pips has to be the same number the percentage is about. Filtering them out here is
                    // what made a card with one filed-away child read "nothing below" and "1 below" at once.
                    const childItems = (model.childrenOf.get(item.id) ?? [])
                      .map((id) => model.itemsById.get(id))
                      .filter((i): i is Item => Boolean(i))
                    const symbols = childItems
                      .filter((ci) => !isDiscarded(ci, graph))
                      .map((ci) => ({ id: ci.id, bucket: model.rollup.get(ci.id)?.bucket ?? 'backlog', title: ci.title }))
                    const roll = model.rollup.get(item.id)
                    if (!roll) return null
                    return (
                      <div key={u.id} data-timeline-unscheduled={u.id} className="w-56 shrink-0">
                        <Card
                          item={item}
                          type={typeOf(item.typeId)}
                          wide
                          users={users}
                          symbols={symbols}
                          blockedTone="aggregate"
                          onOpen={(id) => openItem(id)}
                          onOpenDependencies={openItemDependencies}
                          connectionsOpen={connectionScopeId === item.id}
                          openDependencies={model.openDependencies.get(item.id)?.size ?? 0}
                          hasDependencies={(model.dependenciesOf.get(item.id)?.length ?? 0) > 0}
                          summary={{
                            childCount: childItems.length,
                            blockedBelow: model.blockedBelow.get(item.id) ?? 0,
                            uncommittedBelow:
                              roll.bucket === 'notStarted' || roll.bucket === 'inProgress' ? roll.uncommitted : 0,
                            openDescendants: model.openDescendants.get(item.id) ?? 0,
                            rollupPercent: roll.percent,
                            rollupStages: childItems.length > 0 ? stageCountsOf(roll) : undefined,
                            done: roll.bucket === 'done',
                            checklist: checklistProgress(item),
                          }}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
