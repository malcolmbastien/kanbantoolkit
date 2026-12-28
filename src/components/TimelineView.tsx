import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { CalendarDays, ChartNoAxesGantt, ChevronDown, ChevronRight, ChevronUp, ChevronsDown, ChevronsRight, Copy, Download, GripVertical, Link2, LocateFixed, Redo2, Search, SlidersHorizontal, Undo2, X } from 'lucide-react'
import { VocabularyMark } from './TypeIcon'
import { PersonAvatar } from './PersonAvatar'
import { boardInitiatives, isPortfolio, portfolioInitiatives } from '@/domain/board'
import { initiativeHealth } from '@/domain/health'
import { issueTypeIconKey } from '@/domain/typeIcons'
import { canDepend, type Graph } from '@/domain/derive'
import { indexIssueTypes, unknownIssueType } from '@/domain/lookups'
import { buildBoardModel } from '@/domain/boardModel'
import { timelineGroupsFor } from '@/domain/programTimeline'
import {
  decorateTimelineEntries,
  EMPTY_TIMELINE_FILTERS,
  TIMELINE_COLOUR_BYS,
  TIMELINE_COLOUR_BY_LABELS,
  TIMELINE_COLUMN_LABELS,
  TIMELINE_COLUMNS,
  TIMELINE_GROUPINGS,
  TIMELINE_GROUPING_LABELS,
  TIMELINE_SORTS,
  TIMELINE_SORT_LABELS,
  timelineEntryCount,
  timelineFiltersActive,
  timelineFacetCounts,
  timelineGroupInputs,
  toggleTimelineColumn,
  type TimelineColourBy,
  type TimelineColumn,
  type TimelineFilters,
  type TimelineGrouping,
  type TimelineSort,
} from '@/domain/timelineFilter'
import { timelineDependencies, timelineDependencyPath } from '@/domain/timelineDependencies'
import { childWindowsOf } from '@/domain/timelineWindows'
import { layoutProgramTimeline, timelineUndatedEntries, type TimelineBar, type TimelineDay, type TimelineEntry, type TimelineGroupLayout, type TimelineRow } from '@/domain/timelineLayout'
import {
  fitDayPx,
  fitScaleFor,
  TIMELINE_SCALES,
  TIMELINE_SCALE_DAY_PX,
  TIMELINE_SCALE_LABELS,
  timelineAxisBands,
  timelineGridLine,
  zoomInScale,
  zoomOutScale,
  type TimelineScale,
} from '@/domain/timelineScale'
import { peopleOf } from '@/domain/users'
import { parseDay } from '@/domain/filters'
import { STAGE_LABELS } from '@/domain/lanes'
import { useStore } from '@/store'
import { announce } from '@/lib/announce'
import { usePhone } from '@/lib/viewport'
import { useMay } from '@/lib/permissions'
import { heldByOther, usePresence } from '@/lib/presence'
import { chipColors, STAGE_BAR, stageChip, VOCABULARY_PALETTE } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { parseTimelineSavedViews, sameTimelineReading, TIMELINE_VIEWS_STORAGE_KEY, type TimelineSavedView } from '@/domain/timelineSavedView'
import { applySchedulePatch, dropSchedulePatch, scheduleDragPatch, isoDayAt, pickSchedulePatch, type ScheduleDates, type ScheduleDrag, type SchedulePatch } from '@/domain/timelineSchedule'
import { cascadeTimelineSchedule, type CascadeTask } from '@/domain/timelineCascade'
import { isoOfDayNumber, scheduledWindow, timelineScheduling } from '@/domain/timelineScheduling'
import { timelineCsv } from '@/domain/timelineExport'
import { downloadText } from '@/lib/download'
import { appBaseUrl } from '@/lib/shareView'
import { urlQuery, type Place } from '@/lib/url'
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
const LABEL_PX = 360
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

/** A stable palette colour for an owner or board name, so a lens never repaints on reorder. */
function paletteColour(key: string | undefined): string {
  if (!key) return '#94a3b8'
  let hash = 0
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) >>> 0
  return VOCABULARY_PALETTE[hash % VOCABULARY_PALETTE.length] ?? '#64748b'
}

interface BarColour {
  label: string
  background: string
  color: string
  border: string
  dot: string
}

const chipBarColour = (hex: string, label: string): BarColour => {
  const chip = chipColors(hex)
  return { label, background: chip.background, color: chip.color, border: chip.background, dot: chip.background }
}

/** The colour one bar wears under the chosen lens, and the legend word it stands for. */
function barColour(
  bar: TimelineBar,
  colourBy: TimelineColourBy,
  users: readonly { id: string; name: string }[],
): BarColour {
  if (colourBy === 'health') {
    if (bar.warningTone === 'risk') return chipBarColour('#e11d48', 'At risk')
    if (bar.warningTone === 'watch') return chipBarColour('#d97706', 'Watch')
    return chipBarColour('#10b981', 'Clear')
  }
  if (colourBy === 'owner') {
    const owner = bar.assignees?.[0]
    return chipBarColour(
      paletteColour(owner),
      owner ? (users.find((user) => user.id === owner)?.name ?? 'Former member') : 'Unassigned',
    )
  }
  if (colourBy === 'board') {
    return chipBarColour(paletteColour(bar.boardName), bar.boardName ?? 'No board')
  }
  return { label: STAGE_LABELS[bar.bucket], ...STAGE_BAR[bar.bucket] }
}

/** A single day, read at a glance — the chart's own headers carry the year. */
const fmtDay = (iso: string): string => parseDay(iso)!.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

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
 * The dates a row states: its target window, a due-only promise, or a single-day target with the
 * promise beside it. A due date is never folded into the target window — they answer different
 * questions, and a bar that claims one as the other would be lying. A single-day target reads as
 * its day, without a jargon label; only a promise is called Due.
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
  columns,
  viewedBoardName,
  onShowUndated,
  onFocusBar,
  reorder,
  linkTarget = false,
}: {
  row: TimelineRow
  group?: TimelineGroupLayout
  people: ReturnType<typeof peopleOf>
  percent?: number
  /** The depth of the next row, so a tree trunk knows whether it continues. */
  nextDepth?: number
  onOpen: (id: string) => void
  onToggle: (id: string) => void
  /** Takes the reader to this lane's undated work in the tray, highlights it and focuses Schedule. */
  onShowUndated?: (groupId: string) => void
  /** Scrolls the axis so this row's bar sits in the middle of the visible chart. */
  onFocusBar?: (id: string) => void
  /**
   * A narrow window's column: the name on up to two lines, and nothing under it. The dates and the
   * state are the bar's to show and the panel's to say; the whole row still opens the item.
   */
  narrow?: boolean
  /** Which optional frozen-column facts are shown beside the name. */
  columns: ReadonlySet<TimelineColumn>
  /** The board being read; a row that also lives here does not repeat its name. */
  viewedBoardName?: string
  /** Manual row ordering controls, present only while sorting manually and for rows in a group. */
  reorder?: {
    canMoveUp: boolean
    canMoveDown: boolean
    onMove: (delta: -1 | 1) => void
    onDragStart: (event: ReactPointerEvent<HTMLElement>) => void
  }
  /** A dependency link drag is hovering this row's label; the drop names this item. */
  linkTarget?: boolean
}) {
  const name = narrow ? 'block line-clamp-2 [overflow-wrap:anywhere]' : 'block truncate'
  const shown = row.bar ? barDates(row.bar) : 'No target dates'
  const who = people.map((person) => person.name).join(', ')
  const rollup =
    row.bar?.rollupStartIso && row.bar.rollupEndIso ? fmtRange(row.bar.rollupStartIso, row.bar.rollupEndIso) : undefined
  const derived = row.bar?.derived === true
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
  const openCell = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (row.entry.isGroup) return
    const target = event.target as HTMLElement | null
    if (target?.closest('button, a, input, select, textarea, summary')) return
    onOpen(row.entry.id)
  }
  const dot = STAGE_BAR[row.entry.bucket]
  const synthetic = row.entry.isGroup === true
  const showDates = columns.has('dates')
  const showBoard = columns.has('board')
  const showType = columns.has('type')
  const showStatus = columns.has('status')
  const showOwner = columns.has('owner')
  const showProgress = columns.has('progress')
  const boardName =
    showBoard && row.entry.boardName && row.entry.boardName !== viewedBoardName ? row.entry.boardName : ''
  // Beside the name in a wide column; under it in a narrow one, so a deep row keeps room for a name
  // to tap rather than giving its last pixels to a number. Cards and synthetic headings carry no
  // progress of their own; only an initiative has a rollup to read.
  const share =
    !synthetic && row.entry.itemKind !== 'card' && (showProgress || narrow) ? (
      <span
        className={cn('text-micro font-semibold tabular-nums text-slate-600', narrow ? 'block leading-tight' : 'shrink-0')}
        title="Share of the work below that is done"
      >
        {percent ?? 0}%
      </span>
    ) : null
  const early = row.bar?.dueBeforeTarget === true
  const focusControl =
    row.bar && onFocusBar && !narrow && !row.entry.isGroup ? (
      <button
        type="button"
        data-timeline-focus-bar={row.entry.id}
        aria-label={`Focus ${row.entry.title} on the timeline`}
        title={`Focus ${row.entry.title} on the timeline`}
        onClick={(event) => {
          event.stopPropagation()
          onFocusBar(row.entry.id)
        }}
        className="grid h-5 w-5 shrink-0 place-items-center rounded-md text-slate-400 opacity-70 transition hover:bg-indigo-50 hover:text-indigo-700 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500 pointer-coarse:h-6 pointer-coarse:w-6"
      >
        <LocateFixed size={12} aria-hidden />
      </button>
    ) : null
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
    const expandable = Boolean(group && group.below > 0)
    const datedBelow = group ? group.below - group.undated : 0
    const archivedBelow = group?.archived ?? 0
    const workSegments = group
      ? [
          group.collapsed && group.hidden > 0
            ? { key: 'dated', text: `${group.hidden} hidden` }
            : datedBelow > 0
              ? { key: 'dated', text: `${datedBelow} dated` }
              : null,
          group.undated > 0
            ? { key: 'undated', text: `${group.undated} undated`, action: Boolean(onShowUndated) }
            : null,
          archivedBelow > 0 ? { key: 'archived', text: `${archivedBelow} archived` } : null,
        ].filter((segment): segment is { key: string; text: string; action?: boolean } => segment !== null)
      : []
    const syntheticNotes = [`${group?.below ?? 0} item${(group?.below ?? 0) === 1 ? '' : 's'}`, group?.undated ? `${group.undated} undated` : '']
      .filter(Boolean)
      .join(' \u00b7 ')
    return (
      <div
        data-timeline-group-id={row.groupId}
        data-timeline-label-id={row.entry.id}
        data-timeline-link-target={linkTarget ? 'true' : undefined}
        title={title}
        onClick={openCell}
        className={cn(
          'relative flex items-center gap-1.5 border-b border-slate-200 pr-2',
          synthetic ? 'bg-slate-100' : 'cursor-pointer bg-slate-50',
          linkTarget && 'bg-indigo-50 ring-2 ring-inset ring-indigo-500',
        )}
        style={{ height: ROW_PX, paddingLeft: 30 }}
      >
        {childTrunk !== undefined && (
          <span
            data-timeline-connector="trunk"
            className="pointer-events-none absolute w-px bg-slate-400"
            style={{ left: childTrunk, top: ROW_PX / 2, height: ROW_PX / 2 }}
          />
        )}
        {expandable && (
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
        )}
        {!synthetic && (
          <span
            data-timeline-label-dot
            data-timeline-label-bucket={row.entry.bucket}
            className="h-2 w-2 shrink-0 rounded-full border"
            style={{ background: dot.background, borderColor: dot.border }}
          />
        )}
        {synthetic ? (
          <span className={cn('min-w-0 flex-1 text-left', narrow && 'flex flex-col justify-center self-stretch')}>
            <span className={cn(name, 'text-meta font-semibold leading-tight text-slate-800')}>{row.entry.title}</span>
            {!narrow && <span className="block truncate text-micro leading-tight text-slate-500">{syntheticNotes}</span>}
          </span>
        ) : (
          <>
            <div className={cn('min-w-0 flex-1 text-left', narrow && 'flex flex-col justify-center self-stretch')}>
              <button
                type="button"
                onClick={() => onOpen(row.entry.id)}
                className="block max-w-full text-left"
              >
                <span className={cn(name, 'text-meta font-semibold leading-tight text-slate-800 hover:text-indigo-700')}>
                  {row.entry.title}
                </span>
              </button>
              {!narrow && (
                <>
                  {(showDates || boardName) && (
                    <span data-timeline-label-dates className="block truncate text-micro leading-tight text-slate-500">
                      {boardName}
                      {boardName && showDates ? ' \u00b7 ' : ''}
                      {showDates ? shown : ''}
                    </span>
                  )}
                  {(showStatus || workSegments.length > 0 || early) && (
                    <span className="flex min-w-0 items-center gap-1 text-micro leading-tight text-slate-500">
                      <span className="flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap">
                        {showStatus && <span className="shrink-0">{STAGE_LABELS[row.entry.bucket]}</span>}
                        {workSegments.length > 0 ? (
                          workSegments.map((segment, index) => (
                            <span key={segment.key} className="inline-flex shrink-0 items-center gap-1">
                              {(showStatus || index > 0) && <span aria-hidden>·</span>}
                              {segment.action ? (
                                <button
                                  type="button"
                                  data-timeline-undated-jump={row.groupId}
                                  onClick={() => onShowUndated?.(row.groupId ?? row.entry.id)}
                                  title="Show undated work and its Schedule controls"
                                  className="rounded px-0.5 text-indigo-700 underline decoration-dotted underline-offset-2 hover:bg-indigo-50 hover:text-indigo-900"
                                >
                                  {segment.text}
                                </button>
                              ) : (
                                <span>{segment.text}</span>
                              )}
                            </span>
                          ))
                        ) : (
                          !showStatus && <span>No work below</span>
                        )}
                      </span>
                      {early && <span className="shrink-0 font-medium text-amber-700">due before target</span>}
                    </span>
                  )}
                </>
              )}
              {narrow && share}
            </div>
            {!narrow && share}
            {focusControl}
          </>
        )}
      </div>
    )
  }

  const indent = row.groupId ? 30 + row.depth * TREE_STEP : 8 + Math.min(row.depth, 5) * 10
  const fragmentNotes = [
    showStatus ? STAGE_LABELS[row.entry.bucket] : '',
    showType ? row.entry.typeName ?? '' : '',
    showOwner ? who : '',
  ].filter(Boolean)
  const notes = fragmentNotes.join(' \u00b7 ')
  const dateLine = [boardName, showDates ? shown : ''].filter(Boolean).join(' \u00b7 ')
  return (
    <div
      data-timeline-label-id={row.entry.id}
      data-timeline-child={row.entry.itemKind}
      data-timeline-link-target={linkTarget ? 'true' : undefined}
      title={title}
      onClick={openCell}
      className={cn(
        'relative flex cursor-pointer items-center gap-1.5 border-b border-slate-100 pr-2',
        linkTarget && 'bg-indigo-50 ring-2 ring-inset ring-indigo-500',
      )}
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
        data-timeline-label-dot
        data-timeline-label-bucket={row.entry.bucket}
        className={cn(
          'h-2 w-2 shrink-0 border',
          row.entry.itemKind === 'card' ? 'rounded-[2px]' : 'rounded-full',
        )}
        style={{ background: dot.background, borderColor: dot.border }}
      />
      <button
        type="button"
        onClick={() => onOpen(row.entry.id)}
        onKeyDown={(event) => {
          if (!reorder || !event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
          event.preventDefault()
          if (event.key === 'ArrowUp' && reorder.canMoveUp) reorder.onMove(-1)
          else if (event.key === 'ArrowDown' && reorder.canMoveDown) reorder.onMove(1)
        }}
        aria-keyshortcuts={reorder ? 'Alt+ArrowUp Alt+ArrowDown' : undefined}
        className={cn('min-w-0 flex-1 text-left', narrow && 'flex flex-col justify-center self-stretch')}
      >
        <span className={cn(name, 'text-meta font-medium leading-tight text-slate-800 hover:text-indigo-700')}>
          {row.entry.title}
        </span>
        {!narrow && (
          <>
            {dateLine && (
              <span data-timeline-label-dates className="block truncate text-micro leading-tight text-slate-500">
                {dateLine}
              </span>
            )}
            {(notes || early) && (
              <span className="flex min-w-0 items-center gap-1 text-micro leading-tight text-slate-500">
                {notes && <span className="min-w-0 truncate">{notes}</span>}
                {early && <span className="shrink-0 font-medium text-amber-700">due before target</span>}
              </span>
            )}
          </>
        )}
        {narrow && row.entry.itemKind === 'initiative' && share}
      </button>
      {!narrow && share}
      {focusControl}
      {reorder && (
        <span data-timeline-reorder={row.entry.id} className="flex shrink-0 items-center gap-0.5">
          {!narrow && (
            <button
              type="button"
              aria-label={`Drag ${row.entry.title} to reorder`}
              title="Drag to reorder — or use Alt+↑/↓"
              onPointerDown={reorder.onDragStart}
              className="grid h-4 w-4 cursor-grab place-items-center rounded text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500 pointer-coarse:h-6 pointer-coarse:w-6"
            >
              <GripVertical size={11} aria-hidden />
            </button>
          )}
          <button
            type="button"
            aria-label={`Move ${row.entry.title} up`}
            disabled={!reorder.canMoveUp}
            onClick={() => reorder.onMove(-1)}
            className="grid h-4 w-4 place-items-center rounded text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500 pointer-coarse:h-6 pointer-coarse:w-6"
          >
            <ChevronUp size={11} aria-hidden />
          </button>
          <button
            type="button"
            aria-label={`Move ${row.entry.title} down`}
            disabled={!reorder.canMoveDown}
            onClick={() => reorder.onMove(1)}
            className="grid h-4 w-4 place-items-center rounded text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500 pointer-coarse:h-6 pointer-coarse:w-6"
          >
            <ChevronDown size={11} aria-hidden />
          </button>
        </span>
      )}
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
function GridLines({ days, dayPx, scale }: { days: TimelineDay[]; dayPx: number; scale: TimelineScale }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {days.map((day) => {
        if (day.offset === 0) return null
        const line = timelineGridLine(day, scale)
        if (!line) return null
        return (
          <span
            key={day.offset}
            data-timeline-line={line}
            className={cn(
              'absolute inset-y-0 w-px',
              line === 'year' || line === 'month' || line === 'quarter'
                ? 'bg-slate-300'
                : line === 'week'
                  ? 'bg-slate-300'
                  : 'bg-slate-200',
            )}
            style={{ left: day.offset * dayPx }}
          />
        )
      })}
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
 * `timelineScale` chooses the calendar vocabulary; its day width is the one number every piece of
 * geometry multiplies, and the layout itself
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
  const openItemDates = useStore((s) => s.openItemDates)
  const setPanelTab = useStore((s) => s.setPanelTab)
  const selectedItemId = useStore((s) => s.selectedItemId)
  const setSchedule = useStore((s) => s.setSchedule)
  const addDependency = useStore((s) => s.addDependency)
  const removeDependency = useStore((s) => s.removeDependency)
  const timelineScale = useStore((s) => s.timelineScale)
  const setTimelineScale = useStore((s) => s.setTimelineScale)
  const filters = useStore((s) => s.timelineFilters)
  const setFilters = useStore((s) => s.setTimelineFilters)
  const grouping = useStore((s) => s.timelineGrouping)
  const setGrouping = useStore((s) => s.setTimelineGrouping)
  const sort = useStore((s) => s.timelineSort)
  const setSort = useStore((s) => s.setTimelineSort)
  const showDependencies = useStore((s) => s.timelineShowDependencies)
  const setShowDependencies = useStore((s) => s.setTimelineShowDependencies)
  const conflictsOnly = useStore((s) => s.timelineConflictsOnly)
  const setConflictsOnly = useStore((s) => s.setTimelineConflictsOnly)
  const criticalPath = useStore((s) => s.timelineCriticalPath)
  const setCriticalPath = useStore((s) => s.setTimelineCriticalPath)
  const timelineCascade = useStore((s) => s.timelineCascade)
  const setTimelineCascade = useStore((s) => s.setTimelineCascade)
  const timelineWeekdays = useStore((s) => s.timelineWeekdays)
  const setTimelineWeekdays = useStore((s) => s.setTimelineWeekdays)
  const colourBy = useStore((s) => s.timelineColourBy)
  const setColourBy = useStore((s) => s.setTimelineColourBy)
  const columns = useStore((s) => s.timelineColumns)
  const setColumns = useStore((s) => s.setTimelineColumns)
  const groupState = useStore((s) => s.timelineGroupState)
  const setGroupState = useStore((s) => s.setTimelineGroupState)
  const manualOrder = useStore((s) => s.timelineManualOrder)
  const setManualOrder = useStore((s) => s.setTimelineManualOrder)
  const columnSet = useMemo(() => new Set(columns), [columns])
  const phone = usePhone()
  const labelPx = phone ? LABEL_PX_PHONE : LABEL_PX
  const calendar = timelineWeekdays ? ('weekdays' as const) : ('calendar' as const)
  const may = useMay()
  const canWrite = may('item.write')
  const locks = usePresence((s) => s.locks)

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
  // A portfolio holds no initiatives of its own: its timeline reads only the outcomes mapped to
  // objectives, wherever their board sits.
  const initiatives = useMemo(
    () =>
      isPortfolio(board)
        ? portfolioInitiatives(graph, issueTypes)
        : boardInitiatives(graph, boardId, issueTypes),
    [board, boards, boardId, edges, issueTypes, items, lanes, links, placements],
  )
  // The earliest and latest day each initiative's work below covers. One pass over the
  // decomposition, shared by the flat and grouped readings so they cannot disagree.
  const childWindows = useMemo(
    () => childWindowsOf(graph),
    [items, edges, links, placements, lanes],
  )
  // Collapse is a reading, not a design: a different board starts fresh. A Program board opens its
  // swimlanes; a Team or Portfolio timeline keeps its flat list with each initiative's children
  // folded beneath it until the reader expands it.
  const [fit, setFit] = useState(false)
  const [fitDay, setFitDay] = useState<number | undefined>(undefined)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [selectedDependencyId, setSelectedDependencyId] = useState<string | null>(null)
  const [views, setViews] = useState<TimelineSavedView[]>(() => {
    if (typeof window === 'undefined') return []
    try {
      return parseTimelineSavedViews(window.localStorage.getItem(TIMELINE_VIEWS_STORAGE_KEY))
    } catch {
      return []
    }
  })
  const [viewsOpen, setViewsOpen] = useState(false)
  const [namingView, setNamingView] = useState(false)
  const [viewName, setViewName] = useState('')
  const [linkCopied, setLinkCopied] = useState(false)
  const [undatedHighlight, setUndatedHighlight] = useState<{ kind: 'group' | 'item'; id: string } | null>(null)
  const [dragState, setDragState] = useState<{
    id: string
    mode: ScheduleDrag['mode']
    days: number
    kind: ScheduleDrag['kind']
    from?: ScheduleDrag['from']
    ids: string[]
    cascade: boolean
  } | null>(null)
  const [selectedBarIds, setSelectedBarIds] = useState<string[]>([])
  const [dependencyDrag, setDependencyDrag] = useState<{
    fromId: string
    x: number
    y: number
    targetId: string | null
  } | null>(null)
  const [unscheduledDrag, setUnscheduledDrag] = useState<{
    id: string
    day: string | null
    offset: number | null
  } | null>(null)
  const [scheduleHistory, setScheduleHistory] = useState<{
    past: Array<{ before: Array<{ id: string; patch: SchedulePatch }>; after: Array<{ id: string; patch: SchedulePatch }> }>
    future: Array<{ before: Array<{ id: string; patch: SchedulePatch }>; after: Array<{ id: string; patch: SchedulePatch }> }>
  }>({ past: [], future: [] })
  const suppressClickRef = useRef(false)
  const axisRef = useRef<HTMLDivElement>(null)
  const viewsPanelRef = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const trayRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    setFiltersOpen(false)
    setSelectedDependencyId(null)
    setUndatedHighlight(null)
    setDragState(null)
    setDependencyDrag(null)
    setUnscheduledDrag(null)
    setSelectedBarIds([])
    setScheduleHistory({ past: [], future: [] })
  }, [boardId])
  const groupBoard = useRef(boardId)
  useEffect(() => {
    if (groupBoard.current === boardId) return
    groupBoard.current = boardId
    setGroupState({})
    setManualOrder([])
  }, [boardId, setGroupState, setManualOrder])
  useEffect(() => {
    try {
      window.localStorage.setItem(TIMELINE_VIEWS_STORAGE_KEY, JSON.stringify(views))
    } catch {
      // A browser with storage disabled still gets a working session view list.
    }
  }, [views])
  useEffect(() => {
    if (!viewsOpen) return
    const away = (event: MouseEvent) => {
      if (!viewsPanelRef.current?.contains(event.target as Node)) setViewsOpen(false)
    }
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setViewsOpen(false)
    }
    document.addEventListener('mousedown', away)
    window.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', away)
      window.removeEventListener('keydown', key)
    }
  }, [viewsOpen])
  const toggleGroup = (id: string) => {
    const current = useStore.getState().timelineGroupState
    const defaultCollapsed = id.startsWith('group:') ? false : !program
    setGroupState({ ...current, [id]: !(current[id] ?? defaultCollapsed) })
  }
  const groups = useMemo(() => {
    const withWindow = (entry: TimelineEntry): TimelineEntry => {
      if (entry.itemKind !== 'initiative') return entry
      const window = childWindows.get(entry.id)
      return window ? { ...entry, rollupStartDate: window.start, rollupEndDate: window.end } : entry
    }
    const raw = timelineGroupsFor(graph, boards, issueTypes, initiatives, (id) => model.rollup.get(id)?.bucket ?? 'backlog').map(
      (group) => ({ ...group, root: withWindow(group.root), children: group.children.map(withWindow) }),
    )
    const now = Date.now()
    const warnings = new Map<string, { count: number; tone?: 'risk' | 'watch' }>()
    const readingOf = (item: Item) => {
      const cached = warnings.get(item.id)
      if (cached) return cached
      const flags = initiativeHealth(item.id, graph, now, model).flags
      const tone = flags.some((flag) => flag.tone === 'risk')
        ? ('risk' as const)
        : flags.some((flag) => flag.tone === 'watch')
          ? ('watch' as const)
          : undefined
      const value = { count: flags.length, tone }
      warnings.set(item.id, value)
      return value
    }
    return decorateTimelineEntries(
      raw,
      model.itemsById,
      (item) => readingOf(item).count,
      (item) => readingOf(item).tone,
    )
  }, [boards, issueTypes, initiatives, items, edges, links, placements, lanes, model, childWindows])
  const visibleGroups = useMemo(
    () =>
      timelineGroupInputs(
        groups,
        filters,
        grouping,
        sort,
        (id) => users.find((user) => user.id === id)?.name,
        manualOrder,
      ),
    [groups, filters, grouping, sort, users, manualOrder],
  )
  const collapsedGroups = useMemo(
    () =>
      new Set(
        visibleGroups
          .filter(
            (group) =>
              group.children.length > 0 &&
              (groupState[group.root.id] ?? (group.root.isGroup ? false : !program)),
          )
          .map((group) => group.root.id),
      ),
    [visibleGroups, groupState, program],
  )
  const collapsibleGroupIds = useMemo(
    () => visibleGroups.filter((group) => group.children.length > 0).map((group) => group.root.id),
    [visibleGroups],
  )
  const allGroupsExpanded =
    collapsibleGroupIds.length > 0 && collapsibleGroupIds.every((id) => !collapsedGroups.has(id))
  const allGroupsCollapsed =
    collapsibleGroupIds.length > 0 && collapsibleGroupIds.every((id) => collapsedGroups.has(id))
  const setAllGroups = (collapsed: boolean) => {
    const next = { ...useStore.getState().timelineGroupState }
    for (const id of collapsibleGroupIds) next[id] = collapsed
    setGroupState(next)
  }
  const reorderInfo = useMemo(() => {
    const map = new Map<string, { index: number; count: number }>()
    for (const group of visibleGroups) {
      group.children.forEach((child, index) => map.set(child.id, { index, count: group.children.length }))
    }
    return map
  }, [visibleGroups])
  const layout = useMemo(
    () => layoutProgramTimeline(visibleGroups, { collapsed: collapsedGroups, keepGroupOrder: grouping !== 'hierarchy' }),
    [visibleGroups, collapsedGroups, grouping],
  )
  const groupByRow = useMemo(
    () => new Map((layout.groups ?? []).map((group) => [group.row, group])),
    [layout.groups],
  )
  // The flat timeline has one row per scheduled initiative; the grouped one already carries its
  // header and child rows. Both are drawn by the same label component, so dates, status, board and
  // a due promise read the same way on every board type.
  const labelRows = useMemo<TimelineRow[]>(() => layout.rows ?? [], [layout.rows])
  // Every item with no dates to place: wholly undated swimlane roots and the undated descendants
  // a dated swimlane counts. Both share the tray's one Schedule control.
  const undatedEntries = useMemo(() => timelineUndatedEntries(visibleGroups, layout), [visibleGroups, layout])
  const undatedGroupOf = useMemo(() => {
    const map = new Map<string, string>()
    for (const group of visibleGroups) {
      map.set(group.root.id, group.root.id)
      for (const child of group.children) map.set(child.id, group.root.id)
    }
    return map
  }, [visibleGroups])

  // One width for the whole axis, and the people of every block resolved once for the three places
  // a block can show them. A grouped timeline's rows carry cards as well as initiatives, so the
  // directory is read for every entry the layout draws.
  const dayPx = fit && fitDay !== undefined ? fitDay : TIMELINE_SCALE_DAY_PX[timelineScale]
  const axisBands = useMemo(() => timelineAxisBands(layout, timelineScale), [layout, timelineScale])
  const peopleByBar = useMemo(() => {
    const ids = visibleGroups.flatMap((group) => [group.root.id, ...group.children.map((child) => child.id)])
    return new Map(ids.map((id) => [id, peopleOf(users, model.itemsById.get(id)?.assignees)]))
  }, [visibleGroups, users, model])

  const dependencyEdges = useMemo(() => timelineDependencies(layout.bars, links), [layout.bars, links])
  const allDependencyEdges = useMemo(() => {
    if (links.length === 0) return dependencyEdges
    const uncollapsed = layoutProgramTimeline(visibleGroups, { keepGroupOrder: grouping !== 'hierarchy' })
    return timelineDependencies(uncollapsed.bars, links)
  }, [visibleGroups, grouping, links, dependencyEdges])
  const visibleDependencyEdges = useMemo(
    () => (conflictsOnly ? dependencyEdges.filter((edge) => edge.conflict) : dependencyEdges),
    [conflictsOnly, dependencyEdges],
  )
  const dependencyLines = useMemo(() => {
    const byId = new Map(layout.bars.map((bar) => [bar.id, bar] as const))
    return visibleDependencyEdges.flatMap((edge) => {
      const blocker = byId.get(edge.fromId)
      const dependent = byId.get(edge.toId)
      if (!blocker || !dependent) return []
      return [{ edge, blocker, dependent, ...timelineDependencyPath(blocker, dependent, dayPx, ROW_PX) }]
    })
  }, [visibleDependencyEdges, layout.bars, dayPx])

  const filterOptions = useMemo(() => {
    const boardsHere = new Set<string>()
    const ownerIds = new Set<string>()
    for (const group of groups) {
      for (const entry of [group.root, ...group.children]) {
        if (entry.boardName) boardsHere.add(entry.boardName)
        for (const id of entry.assignees ?? []) ownerIds.add(id)
      }
    }
    return {
      boards: [...boardsHere].sort((a, b) => a.localeCompare(b)),
      owners: users.filter((user) => ownerIds.has(user.id)).sort((a, b) => a.name.localeCompare(b.name)),
    }
  }, [groups, users])
  const filtersOn = timelineFiltersActive(filters)
  const totalEntries = timelineEntryCount(groups)
  const visibleEntries = timelineEntryCount(visibleGroups)
  const patchFilters = (patch: Partial<TimelineFilters>) => setFilters({ ...filters, ...patch })
  const facets = useMemo(() => timelineFacetCounts(groups, filters), [groups, filters])
  const colourLegend = useMemo(() => {
    if (colourBy === 'stage') {
      return (['backlog', 'notStarted', 'inProgress', 'done'] as const).map((stage) => ({
        key: stage,
        label: STAGE_LABELS[stage],
        ...STAGE_BAR[stage],
      }))
    }
    if (colourBy === 'health') {
      return [
        { key: 'risk', ...chipBarColour('#e11d48', 'At risk') },
        { key: 'watch', ...chipBarColour('#d97706', 'Watch') },
        { key: 'clear', ...chipBarColour('#10b981', 'Clear') },
      ]
    }
    const seen = new Map<string, BarColour & { key: string }>()
    for (const bar of layout.bars) {
      const colour = barColour(bar, colourBy, users)
      if (!seen.has(colour.label)) seen.set(colour.label, { key: colour.label, ...colour })
    }
    return [...seen.values()].sort((a, b) => a.label.localeCompare(b.label))
  }, [colourBy, layout.bars, users])
  const currentReading = useMemo(
    () => ({
      scale: timelineScale,
      filters,
      grouping,
      sort,
      showDependencies,
      conflictsOnly,
      criticalPath,
      cascade: timelineCascade,
      weekdays: timelineWeekdays,
      colourBy,
      columns,
      groupState,
      manualOrder,
    }),
    [
      timelineScale,
      filters,
      grouping,
      sort,
      showDependencies,
      conflictsOnly,
      criticalPath,
      timelineCascade,
      timelineWeekdays,
      colourBy,
      columns,
      groupState,
      manualOrder,
    ],
  )
  const boardViews = useMemo(() => views.filter((view) => view.boardId === boardId), [views, boardId])
  const activeView = boardViews.find((view) => sameTimelineReading(view, currentReading))
  const applyTimelineView = (view: TimelineSavedView) => {
    setFit(false)
    setTimelineScale(view.scale)
    setFilters(view.filters)
    setGrouping(view.grouping)
    setSort(view.sort)
    setShowDependencies(view.showDependencies)
    setConflictsOnly(view.conflictsOnly)
    setCriticalPath(view.criticalPath)
    setTimelineCascade(view.cascade)
    setTimelineWeekdays(view.weekdays)
    setColourBy(view.colourBy)
    setColumns(view.columns)
    setGroupState(view.groupState)
    setManualOrder(view.manualOrder)
    setViewsOpen(false)
  }
  const updateTimelineView = (id: string) => {
    setViews((current) =>
      current.map((view) => (view.id === id ? { ...view, ...currentReading } : view)),
    )
  }
  const removeTimelineView = (id: string) => {
    if (activeView?.id === id) setFilters(EMPTY_TIMELINE_FILTERS)
    setViews((current) => current.filter((view) => view.id !== id))
  }
  const saveTimelineView = () => {
    const name = viewName.trim()
    if (!name) return
    const id = `tv-${Date.now().toString(36)}`
    setViews((current) => [...current, { ...currentReading, id, name, boardId }])
    setViewName('')
    setNamingView(false)
  }

  /**
   * Zooming keeps the reader's place.
   *
   * The axis is as long as the work is and is scrolled sideways, so a wider day must not throw the
   * reader back to the start. The day under the axis's left edge is `scrollLeft / dayPx`, and it
   * stays that day: the labels are sticky and take the same width at every step, so the arithmetic
   * is one ratio.
   */
  const drawnAt = useRef(dayPx)
  const centeredFor = useRef<string | null>(null)
  useLayoutEffect(() => {
    const el = scroller.current
    const previous = drawnAt.current
    if (el && previous !== dayPx) el.scrollLeft = (el.scrollLeft / previous) * dayPx
    drawnAt.current = dayPx
  }, [dayPx])

  useEffect(() => {
    if (!fit) {
      setFitDay(undefined)
      return
    }
    const el = scroller.current
    if (!el) return
    const measure = () => setFitDay(fitDayPx(layout.totalDays, Math.max(0, el.clientWidth - labelPx)))
    measure()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(el)
    return () => observer?.disconnect()
  }, [fit, layout.totalDays, labelPx])

  // Keyboard shortcuts for the axis: T returns to today and +/- step the scale.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      if (event.key === 't' || event.key === 'T') {
        event.preventDefault()
        scrollToToday()
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault()
        setFit(false)
        setTimelineScale(zoomInScale(timelineScale))
      } else if (event.key === '-') {
        event.preventDefault()
        setFit(false)
        setTimelineScale(zoomOutScale(timelineScale))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const selectedDependency = useMemo(() => {
    if (!selectedDependencyId) return undefined
    const line = dependencyLines.find((entry) => entry.edge.id === selectedDependencyId)
    if (line) {
      return { edge: line.edge, blockerTitle: line.blocker.title, dependentTitle: line.dependent.title }
    }
    const edge = allDependencyEdges.find((entry) => entry.id === selectedDependencyId)
    if (!edge) return undefined
    const entries = new Map<string, TimelineEntry>()
    for (const group of visibleGroups) {
      entries.set(group.root.id, group.root)
      for (const child of group.children) entries.set(child.id, child)
    }
    return {
      edge,
      blockerTitle: entries.get(edge.fromId)?.title ?? edge.fromId,
      dependentTitle: entries.get(edge.toId)?.title ?? edge.toId,
    }
  }, [selectedDependencyId, dependencyLines, allDependencyEdges, visibleGroups])

  /** Scroll the axis so a row's bar sits in the middle of the visible chart. */
  const revealBar = (id: string) => {
    const bar = layout.bars.find((entry) => entry.id === id)
    const el = scroller.current
    if (!bar || !el) return
    const visible = Math.max(0, el.clientWidth - labelPx)
    const midpoint = (bar.kind === 'milestone' ? bar.start + 0.5 : (bar.start + bar.end) / 2) * dayPx
    const target = Math.max(0, midpoint - visible / 2)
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

  const chooseScale = (scale: TimelineScale) => {
    setFit(false)
    setTimelineScale(scale)
  }
  const fitToWork = () => {
    if (layout.totalDays <= 0) return
    setTimelineScale(fitScaleFor(layout.totalDays))
    setFit(true)
  }

  /** Take the reader to this lane's undated work, highlight it, focus Schedule and align the drawer. */
  const showUndatedWork = (groupId: string) => {
    const tray = trayRef.current
    if (!tray) return
    const laneItems = undatedEntries.filter((entry) => undatedGroupOf.get(entry.id) === groupId)
    if (laneItems.length === 1) {
      // One item means the link selects that item outright; its drawer follows it.
      setUndatedHighlight({ kind: 'item', id: laneItems[0].id })
      openItem(laneItems[0].id)
    } else {
      setUndatedHighlight({ kind: 'group', id: groupId })
      // Several items have no single drawer; keep one that is already on this lane and dismiss
      // a stale drawer showing something else.
      if (selectedItemId && !laneItems.some((entry) => entry.id === selectedItemId)) openItem(null)
    }
    const scoped = [...tray.querySelectorAll<HTMLElement>('[data-timeline-undated-group]')].filter(
      (element) => element.getAttribute('data-timeline-undated-group') === groupId,
    )
    const target = scoped[0] ?? tray
    target.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const focusRoot = scoped[0] ?? tray
    // After a drawer closes its return-focus cleanup runs; restore focus to Schedule after it.
    window.setTimeout(() => {
      focusRoot.querySelector<HTMLButtonElement>('[data-timeline-unscheduled-schedule]')?.focus({ preventScroll: true })
    }, 0)
  }

  const canEditItem = (id: string): boolean => {
    if (!canWrite) return false
    const entry = model.itemsById.get(id)
    if (!entry || entry.archived) return false
    return !heldByOther(locks, id)
  }

  const cascadeTasksOf = (sourceItems: readonly Item[]): CascadeTask[] =>
    sourceItems.map((item) => ({
      id: item.id,
      bucket: model.rollup.get(item.id)?.bucket ?? 'backlog',
      targetStartDate: item.targetStartDate,
      targetEndDate: item.targetEndDate,
    }))

  const computeDragChanges = (
    sourceItems: readonly Item[],
    drag: {
      id: string
      mode: ScheduleDrag['mode']
      days: number
      kind: ScheduleDrag['kind']
      from?: ScheduleDrag['from']
      ids: string[]
    },
  ): Array<{ id: string; patch: SchedulePatch }> => {
    const changes: Array<{ id: string; patch: SchedulePatch }> = []
    for (const id of drag.ids) {
      const item = sourceItems.find((entry) => entry.id === id)
      if (!item) continue
      let dragFor: Omit<ScheduleDrag, 'days'>
      if (id === drag.id) {
        dragFor = { mode: drag.mode, kind: drag.kind, ...(drag.from ? { from: drag.from } : {}) }
      } else {
        const other = layout.bars.find((entry) => entry.id === id)
        if (!other) continue
        dragFor = { mode: 'move', kind: other.kind, ...(other.from ? { from: other.from } : {}) }
      }
      const patch = scheduleDragPatch(item, { ...dragFor, days: drag.days })
      if (Object.keys(patch).length > 0) changes.push({ id, patch })
    }
    return changes
  }

  const applyScheduleChanges = (
    changes: Array<{ id: string; patch: SchedulePatch }>,
    record = true,
  ): boolean => {
    const clean = changes
      .map((change) => ({ id: change.id, patch: pickSchedulePatch(change.patch) }))
      .filter((change) => Object.keys(change.patch).length > 0)
    if (clean.length === 0) return false
    const state = useStore.getState()
    const before = clean.map(({ id, patch }) => {
      const item = state.items.find((entry) => entry.id === id)
      const previous: SchedulePatch = {}
      if ('targetStartDate' in patch) previous.targetStartDate = item?.targetStartDate
      if ('targetEndDate' in patch) previous.targetEndDate = item?.targetEndDate
      if ('dueDate' in patch) previous.dueDate = item?.dueDate
      return { id, patch: previous }
    })
    if (!setSchedule(clean)) return false
    if (record) {
      setScheduleHistory((current) => ({
        past: [...current.past.slice(-19), { before, after: clean }],
        future: [],
      }))
    }
    return true
  }

  const commitScheduleDrag = (
    bar: TimelineBar,
    mode: ScheduleDrag['mode'],
    days: number,
    ids: string[],
    cascade: boolean,
  ): void => {
    if (days === 0) return
    const stateNow = useStore.getState()
    const moved = computeDragChanges(stateNow.items, {
      id: bar.id,
      mode,
      days,
      kind: bar.kind,
      ...(bar.from ? { from: bar.from } : {}),
      ids,
    })
    if (moved.length === 0) return
    let changes = moved
    if (cascade) {
      const cascaded = cascadeTimelineSchedule(
        cascadeTasksOf(stateNow.items),
        links.map((link) => ({ id: link.id, from: link.from, to: link.to })),
        moved,
        calendar,
      )
      changes = cascaded.changes
    }
    const blocked = changes.find((change) => !canEditItem(change.id))
    if (blocked) {
      const blockedTitle = stateNow.items.find((entry) => entry.id === blocked.id)?.title ?? 'An item'
      announce(`“${blockedTitle}” cannot be rescheduled here; no dates changed.`)
      return
    }
    if (changes.length > 0) applyScheduleChanges(changes)
  }

  const nudgeBar = (event: ReactKeyboardEvent<HTMLElement>, bar: TimelineBar, mode: ScheduleDrag['mode']) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    if (event.shiftKey || event.ctrlKey || event.metaKey) return
    if (!canEditItem(bar.id) || bar.derived) return
    event.preventDefault()
    event.stopPropagation()
    const days = event.key === 'ArrowRight' ? 1 : -1
    const ids =
      mode === 'move' && selectedBarIds.includes(bar.id) && selectedBarIds.length > 1 ? selectedVisibleIds : [bar.id]
    commitScheduleDrag(bar, mode, days, ids, timelineCascade && !event.altKey)
  }

  const undoSchedule = () => {
    const entry = scheduleHistory.past[scheduleHistory.past.length - 1]
    if (!entry) return
    if (setSchedule(entry.before)) {
      setScheduleHistory((current) => ({
        past: current.past.slice(0, -1),
        future: [entry, ...current.future].slice(0, 20),
      }))
    }
  }

  const redoSchedule = () => {
    const entry = scheduleHistory.future[0]
    if (!entry) return
    if (setSchedule(entry.after)) {
      setScheduleHistory((current) => ({
        past: [...current.past.slice(-19), entry],
        future: current.future.slice(1),
      }))
    }
  }

  /** Date actions lead to the item's own drawer, where the dates live in Overview. */
  const openScheduleEditor = (id: string) => {
    if (!canEditItem(id)) return
    openItemDates(id)
  }

  /** Link actions lead to the item's drawer, on the face that lists its dependencies. */
  const openDependencyEditor = (id: string) => {
    if (!canEditItem(id)) return
    openItem(id)
    setPanelTab('hierarchy')
  }

  const selectedVisibleIds = useMemo(
    () => layout.bars.filter((bar) => selectedBarIds.includes(bar.id)).map((bar) => bar.id),
    [layout.bars, selectedBarIds],
  )

  const toggleBarSelection = (id: string) => {
    const bar = layout.bars.find((entry) => entry.id === id)
    if (!bar || bar.derived || !canEditItem(id)) return
    setSelectedBarIds((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]))
  }

  const handleItemClick = (event: ReactMouseEvent<HTMLElement>, id: string) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    if (event.shiftKey) {
      event.preventDefault()
      toggleBarSelection(id)
      return
    }
    setSelectedBarIds([])
    openItem(id)
  }

  const handleHandleClick = (id: string) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    openScheduleEditor(id)
  }

  const beginScheduleDrag = (event: ReactPointerEvent<HTMLElement>, bar: TimelineBar, mode: ScheduleDrag['mode']) => {
    if (!canEditItem(bar.id) || bar.derived) return
    if (event.pointerType !== 'mouse') {
      // A finger has no hover to reveal handles: a hold on the body lifts it to the date panel,
      // and a handle or marker is a plain tap.
      if (mode !== 'move') return
      const pointerId = event.pointerId
      const startX = event.clientX
      const startY = event.clientY
      let lifted = false
      const cleanup = () => {
        window.clearTimeout(timer)
        window.removeEventListener('pointermove', moved)
        window.removeEventListener('pointerup', end)
        window.removeEventListener('pointercancel', cancel)
      }
      const timer = window.setTimeout(() => {
        lifted = true
        suppressClickRef.current = true
        openItemDates(bar.id)
      }, 420)
      const moved = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 10) cleanup()
      }
      const end = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return
        cleanup()
        if (lifted) window.setTimeout(() => (suppressClickRef.current = false), 80)
      }
      const cancel = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return
        cleanup()
        suppressClickRef.current = false
      }
      window.addEventListener('pointermove', moved)
      window.addEventListener('pointerup', end)
      window.addEventListener('pointercancel', cancel)
      return
    }
    if (event.button !== 0) return
    event.stopPropagation()
    const pointerId = event.pointerId
    const startX = event.clientX
    const startY = event.clientY
    const dragIds =
      mode === 'move' && selectedBarIds.includes(bar.id) && selectedBarIds.length > 1
        ? selectedVisibleIds
        : [bar.id]
    let active = false
    let currentDays = 0
    let cascadeBypass = false
    const cleanup = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', key)
    }
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      const dx = ev.clientX - startX
      if (!active && Math.max(Math.abs(dx), Math.abs(ev.clientY - startY)) < 4) return
      active = true
      cascadeBypass = ev.altKey
      const days = Math.round(dx / dayPx)
      if (days !== currentDays) {
        currentDays = days
        setDragState({
          id: bar.id,
          mode,
          days,
          kind: bar.kind,
          ...(bar.from ? { from: bar.from } : {}),
          ids: dragIds,
          cascade: timelineCascade && !cascadeBypass,
        })
      }
    }
    const finish = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      cleanup()
      setDragState(null)
      if (!active) return
      suppressClickRef.current = true
      window.setTimeout(() => (suppressClickRef.current = false), 80)
      if (currentDays === 0) return
      commitScheduleDrag(bar, mode, currentDays, dragIds, timelineCascade && !cascadeBypass && !ev.altKey)
    }
    const cancel = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      cleanup()
      setDragState(null)
    }
    const key = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return
      ev.preventDefault()
      cleanup()
      setDragState(null)
      suppressClickRef.current = true
      window.setTimeout(() => (suppressClickRef.current = false), 80)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', key)
  }

  const beginDependencyDrag = (event: ReactPointerEvent<HTMLElement>, bar: TimelineBar) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    if (!canEditItem(bar.id)) return
    const axisEl = axisRef.current
    if (!axisEl) return
    event.preventDefault()
    event.stopPropagation()
    const pointerId = event.pointerId
    let active = false
    const rect = axisEl.getBoundingClientRect()
    setDependencyDrag({
      fromId: bar.id,
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      targetId: null,
    })
    let currentTarget: string | null = null
    const cleanup = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', key)
    }
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      active = true
      const box = axisEl.getBoundingClientRect()
      const under = document.elementFromPoint(ev.clientX, ev.clientY)
      const host = under?.closest(
        '[data-timeline-bar-id], [data-timeline-milestone-id], [data-timeline-target-id], [data-timeline-label-id]',
      ) as HTMLElement | null
      const labelId = host?.getAttribute('data-timeline-label-id')
      const targetId =
        host?.getAttribute('data-timeline-bar-id') ??
        host?.getAttribute('data-timeline-milestone-id') ??
        host?.getAttribute('data-timeline-target-id') ??
        (labelId && model.itemsById.has(labelId) ? labelId : null)
      const nextTarget = targetId && targetId !== bar.id ? targetId : null
      currentTarget = nextTarget
      setDependencyDrag({
        fromId: bar.id,
        x: ev.clientX - box.left,
        y: ev.clientY - box.top,
        targetId: nextTarget,
      })
    }
    const finish = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      cleanup()
      setDependencyDrag(null)
      if (active) {
        suppressClickRef.current = true
        window.setTimeout(() => (suppressClickRef.current = false), 80)
      }
      if (!currentTarget) return
      const state = useStore.getState()
      const nowGraph: Graph = {
        items: state.items,
        edges: state.edges,
        links: state.links,
        placements: state.placements,
        lanes: state.lanes,
      }
      if (!canEditItem(currentTarget)) {
        announce('That item cannot be linked from here.')
        return
      }
      if (!canDepend(currentTarget, bar.id, nowGraph)) {
        announce('That dependency is not allowed: only cross-hierarchy links that stay acyclic can be added.')
        return
      }
      if (addDependency(bar.id, currentTarget, 'Added on the timeline')) {
        const dependent = state.items.find((entry) => entry.id === currentTarget)
        announce(`${bar.title} now blocks ${dependent?.title ?? 'the dependent item'}.`)
      }
    }
    const cancel = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      cleanup()
      setDependencyDrag(null)
    }
    const key = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return
      ev.preventDefault()
      cleanup()
      setDependencyDrag(null)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', key)
  }

  const handleLinkHandleClick = (event: ReactMouseEvent<HTMLElement>, bar: TimelineBar) => {
    event.stopPropagation()
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    openDependencyEditor(bar.id)
  }

  const beginUnscheduledDrag = (event: ReactPointerEvent<HTMLElement>, id: string) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    if (!canEditItem(id)) return
    const axisEl = axisRef.current
    if (!axisEl) return
    event.stopPropagation()
    const pointerId = event.pointerId
    const startX = event.clientX
    const startY = event.clientY
    let active = false
    let current: { day: string; offset: number } | null = null
    const cleanup = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', key)
    }
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      if (!active && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return
      active = true
      const rect = axisEl.getBoundingClientRect()
      const x = ev.clientX - rect.left
      const inside = x >= 0 && x < rect.width && ev.clientY >= rect.top - 40 && ev.clientY <= rect.bottom + 40
      if (inside && layout.totalDays > 0) {
        const offset = Math.max(0, Math.min(layout.totalDays - 1, Math.floor(x / dayPx)))
        const day = isoDayAt(layout.start, offset)
        current = { day, offset }
        setUnscheduledDrag({ id, day, offset })
      } else {
        current = null
        setUnscheduledDrag({ id, day: null, offset: null })
      }
    }
    const finish = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      cleanup()
      setUnscheduledDrag(null)
      if (!active) return
      suppressClickRef.current = true
      window.setTimeout(() => (suppressClickRef.current = false), 80)
      if (current) applyScheduleChanges([{ id, patch: dropSchedulePatch(current.day) }])
    }
    const cancel = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      cleanup()
      setUnscheduledDrag(null)
    }
    const key = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return
      ev.preventDefault()
      cleanup()
      setUnscheduledDrag(null)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', key)
  }

  const removeSelectedDependency = () => {
    if (!selectedDependency) return
    if (!canEditItem(selectedDependency.edge.fromId) || !canEditItem(selectedDependency.edge.toId)) {
      announce('This dependency cannot be removed from here.')
      return
    }
    removeDependency(selectedDependency.edge.fromId, selectedDependency.edge.toId)
    setSelectedDependencyId(null)
    announce('Dependency removed.')
  }

  const exportRows = labelRows
    .filter((row) => !row.entry.isGroup)
    .map((row) => {
      const item = model.itemsById.get(row.entry.id)
      const people = peopleByBar.get(row.entry.id) ?? []
      return {
        title: row.entry.title,
        boardName: row.entry.boardName,
        typeName: row.entry.typeName,
        status: STAGE_LABELS[row.entry.bucket],
        owners: people.map((person) => person.name).join('; '),
        targetStartDate: item?.targetStartDate ?? row.entry.targetStartDate,
        targetEndDate: item?.targetEndDate ?? row.entry.targetEndDate,
        dueDate: item?.dueDate ?? row.entry.dueDate,
        progress: model.rollup.get(row.entry.id)?.percent,
      }
    })

  const exportCsv = () => {
    const csv = timelineCsv(exportRows, columns)
    const safeName = (board?.name ?? boardId)
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase()
    downloadText(`timeline-${safeName || 'board'}.csv`, csv)
    announce('Timeline CSV exported.')
  }

  const copyTimelineLink = async () => {
    const place: Place = {
      boardId,
      view: 'timeline',
      itemId: null,
      scale: timelineScale,
      timelineGrouping: grouping,
      timelineSort: sort,
      ...(filters.query.trim() ? { timelineQuery: filters.query.trim() } : {}),
      ...(filters.ownerId ? { timelineOwnerId: filters.ownerId } : {}),
      ...(filters.boardName ? { timelineBoard: filters.boardName } : {}),
      ...(filters.stage ? { timelineStage: filters.stage } : {}),
      ...(filters.priority ? { timelinePriority: filters.priority } : {}),
      ...(filters.warningsOnly ? { timelineWarningsOnly: true } : {}),
      ...(filters.hideDone ? { timelineHideDone: true } : {}),
      timelineShowDependencies: showDependencies,
      timelineConflictsOnly: conflictsOnly,
      timelineCriticalPath: criticalPath,
      timelineCascade,
      timelineWeekdays,
      timelineColourBy: colourBy,
      timelineColumns: columns,
      timelineGroupState: groupState,
      timelineManualOrder: manualOrder,
    }
    const query = urlQuery(place)
    try {
      await navigator.clipboard.writeText(`${appBaseUrl()}${query}`)
      setLinkCopied(true)
      window.setTimeout(() => setLinkCopied(false), 1800)
    } catch {
      announce('The timeline link could not be copied.')
    }
  }

  const moveTimelineRow = (id: string, targetIndex: number) => {
    const group = visibleGroups.find((entry) => entry.children.some((child) => child.id === id))
    if (!group) return
    const ids = group.children.map((child) => child.id)
    const from = ids.indexOf(id)
    const to = Math.max(0, Math.min(ids.length - 1, targetIndex))
    if (from < 0 || from === to) return
    const nextIds = [...ids]
    nextIds.splice(from, 1)
    nextIds.splice(to, 0, id)
    const order = [...useStore.getState().timelineManualOrder]
    for (const childId of ids) if (!order.includes(childId)) order.push(childId)
    const slots = order
      .map((value, index) => (ids.includes(value) ? index : -1))
      .filter((index) => index >= 0)
    slots.forEach((slot, index) => {
      order[slot] = nextIds[index]
    })
    setManualOrder(order)
  }

  const beginRowDrag = (event: ReactPointerEvent<HTMLElement>, id: string) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    const info = reorderInfo.get(id)
    if (!info) return
    event.preventDefault()
    event.stopPropagation()
    const pointerId = event.pointerId
    const startY = event.clientY
    let delta = 0
    const cleanup = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', key)
    }
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      const target = Math.max(0, Math.min(info.count - 1, info.index + Math.round((ev.clientY - startY) / ROW_PX)))
      delta = target - info.index
    }
    const finish = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      cleanup()
      if (delta !== 0) moveTimelineRow(id, info.index + delta)
    }
    const cancel = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      cleanup()
    }
    const key = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return
      ev.preventDefault()
      cleanup()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', key)
  }

  const dragChanges = dragState ? computeDragChanges(items, dragState) : []
  const cascadePreview =
    dragState?.cascade && dragChanges.length > 0
      ? cascadeTimelineSchedule(
          cascadeTasksOf(items),
          links.map((link) => ({ id: link.id, from: link.from, to: link.to })),
          dragChanges,
          calendar,
        )
      : null
  const previewChanges = cascadePreview ? cascadePreview.changes : dragChanges
  const draggedIdSet = new Set(dragState?.ids ?? [])

  const criticalSchedule = criticalPath
    ? timelineScheduling(
        items.map((item) => ({
          id: item.id,
          targetStartDate: item.targetStartDate,
          targetEndDate: item.targetEndDate,
        })),
        links.map((link) => ({ id: link.id, from: link.from, to: link.to })),
        calendar,
      )
    : null
  const scheduledById = new Map((criticalSchedule?.tasks ?? []).map((entry) => [entry.id, entry] as const))
  const criticalLinkIds = new Set(criticalSchedule?.criticalLinks ?? [])
  const criticalIncompleteTitles = [
    ...new Set((criticalSchedule?.incompleteLinks ?? []).flatMap((link) => [link.from, link.to])),
  ].map((id) => model.itemsById.get(id)?.title ?? id)
  const ghostBars = cascadePreview
    ? previewChanges.flatMap((change) => {
        if (draggedIdSet.has(change.id)) return []
        const bar = layout.bars.find((entry) => entry.id === change.id)
        const item = model.itemsById.get(change.id)
        if (!bar || !item) return []
        const originalDates: ScheduleDates = {
          targetStartDate: item.targetStartDate,
          targetEndDate: item.targetEndDate,
        }
        const before = scheduledWindow(originalDates)
        const after = scheduledWindow(applySchedulePatch(originalDates, change.patch))
        if (!before || !after) return []
        return [{ change, bar, before, after, delta: after.start - before.start }]
      })
    : []
  const cascadeDependentCount = previewChanges.filter((change) => !draggedIdSet.has(change.id)).length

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
              <span className={cn('font-semibold', undatedEntries.length > 0 ? 'text-amber-700' : 'text-slate-800')}>
                {undatedEntries.length}
              </span>{' '}
              undated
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
            {/* Every scale is offered at once, and the selected one says so. Fit keeps the
                selected scale's header vocabulary while making the whole plan visible. */}
            <div
              role="group"
              aria-label="Timeline scale"
              className="flex items-center rounded-lg border border-slate-200 bg-surface p-0.5"
            >
              {TIMELINE_SCALES.map((scale) => (
                <button
                  key={scale}
                  type="button"
                  data-timeline-scale-option={scale}
                  onClick={() => chooseScale(scale)}
                  aria-pressed={!fit && timelineScale === scale}
                  className={cn(
                    'tap rounded-md px-2 py-1 text-meta font-medium transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500',
                    !fit && timelineScale === scale
                      ? 'bg-solid-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  )}
                >
                  {TIMELINE_SCALE_LABELS[scale]}
                </button>
              ))}
              <button
                type="button"
                data-timeline-fit
                onClick={fitToWork}
                aria-pressed={fit}
                className={cn(
                  'tap rounded-md px-2 py-1 text-meta font-medium transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500',
                  fit ? 'bg-solid-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                Fit
              </button>
              <span data-timeline-zoom={fit ? 'fit' : timelineScale} aria-live="polite" className="sr-only">
                {fit ? `Fit at ${TIMELINE_SCALE_LABELS[timelineScale]}` : TIMELINE_SCALE_LABELS[timelineScale]}
              </span>
            </div>
          </div>
        </div>

        {/* Timeline filters: search, ownership, board, stage, priority, warnings and completion.
            The chart is the same derived layout, filtered before it reaches the geometry. */}
        <div data-timeline-filters className="mb-3 rounded-lg border border-slate-200 bg-surface px-3 py-2 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[12rem] flex-1 sm:max-w-xs">
              <Search size={13} aria-hidden className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                data-timeline-search
                aria-label="Search timeline"
                value={filters.query}
                onChange={(event) => patchFilters({ query: event.target.value })}
                placeholder="Search this timeline…"
                className="tap w-full rounded-lg border border-slate-200 bg-surface py-1 pl-7 pr-2 text-meta text-slate-800 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <button
              type="button"
              data-timeline-filters-toggle
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((open) => !open)}
              className="tap flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface px-2 py-1 text-meta font-medium text-slate-700 transition hover:border-slate-300"
            >
              <SlidersHorizontal size={13} aria-hidden /> Filters
            </button>
            <div ref={viewsPanelRef} className="relative">
              <button
                type="button"
                data-timeline-views-toggle
                aria-expanded={viewsOpen}
                onClick={() => setViewsOpen((open) => !open)}
                className="tap flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface px-2 py-1 text-meta font-medium text-slate-700 transition hover:border-slate-300"
              >
                Views
                {activeView ? (
                  <span data-timeline-active-view className="max-w-36 truncate text-micro font-semibold text-indigo-700">
                    · {activeView.name}
                  </span>
                ) : boardViews.length > 0 ? (
                  <span className="text-micro text-slate-500">({boardViews.length})</span>
                ) : null}
              </button>
              {viewsOpen && (
                <div
                  data-timeline-views-panel
                  className="absolute left-0 z-40 mt-1 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-slate-200 bg-surface p-2 shadow-xl"
                >
                  {boardViews.length === 0 ? (
                    <p className="px-1 pb-1 text-micro text-slate-500">No saved timeline views for this board yet.</p>
                  ) : (
                    <ul className="max-h-56 space-y-1 overflow-y-auto">
                      {boardViews.map((view) => (
                        <li key={view.id} data-timeline-saved-view={view.id} className="flex items-center gap-1 rounded-md px-1 py-1 hover:bg-slate-50">
                          <button
                            type="button"
                            onClick={() => applyTimelineView(view)}
                            className="tap min-w-0 flex-1 truncate text-left text-meta font-medium text-slate-800 hover:text-indigo-700"
                          >
                            {view.name}
                          </button>
                          {activeView?.id === view.id && (
                            <span className="shrink-0 rounded bg-indigo-50 px-1 py-0.5 text-micro font-semibold text-indigo-700">Active</span>
                          )}
                          <button
                            type="button"
                            aria-label={`Update ${view.name}`}
                            disabled={activeView?.id !== view.id}
                            onClick={() => updateTimelineView(view.id)}
                            className="tap shrink-0 rounded px-1 py-0.5 text-micro font-medium text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            Update
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${view.name}`}
                            onClick={() => removeTimelineView(view.id)}
                            className="tap shrink-0 rounded px-1 py-0.5 text-micro font-medium text-rose-700 hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-1.5 border-t border-slate-100 pt-1.5">
                    {namingView ? (
                      <div className="flex items-center gap-1">
                        <input
                          autoFocus
                          aria-label="Timeline view name"
                          value={viewName}
                          onChange={(event) => setViewName(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') saveTimelineView()
                            if (event.key === 'Escape') {
                              event.stopPropagation()
                              setNamingView(false)
                              setViewName('')
                            }
                          }}
                          placeholder="View name"
                          className="tap min-w-0 flex-1 rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta text-slate-800 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-200"
                        />
                        <button
                          type="button"
                          disabled={viewName.trim().length === 0}
                          onClick={saveTimelineView}
                          className="tap rounded-md bg-solid-indigo-600 px-2 py-1 text-meta font-semibold text-white disabled:opacity-40"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setNamingView(false)
                            setViewName('')
                          }}
                          className="tap rounded-md px-1.5 py-1 text-meta font-medium text-slate-600 hover:bg-slate-100"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        data-timeline-save-view
                        onClick={() => setNamingView(true)}
                        className="tap w-full rounded-md px-2 py-1 text-left text-meta font-medium text-indigo-700 hover:bg-indigo-50"
                      >
                        Save current view
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              data-timeline-copy-link
              onClick={() => void copyTimelineLink()}
              className="tap inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-surface px-2 py-1 text-meta font-medium text-slate-700 transition hover:border-slate-300"
            >
              <Copy size={13} aria-hidden /> {linkCopied ? 'Link copied' : 'Copy link'}
            </button>
            <button
              type="button"
              data-timeline-export
              onClick={exportCsv}
              className="tap inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-surface px-2 py-1 text-meta font-medium text-slate-700 transition hover:border-slate-300"
            >
              <Download size={13} aria-hidden /> Export CSV
            </button>
            <button
              type="button"
              data-timeline-undo
              onClick={undoSchedule}
              disabled={scheduleHistory.past.length === 0}
              aria-label="Undo schedule change"
              title={scheduleHistory.past.length === 0 ? 'Nothing to undo' : 'Undo the last date change'}
              className="tap inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-surface px-2 py-1 text-meta font-medium text-slate-700 transition enabled:hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Undo2 size={13} aria-hidden /> Undo
            </button>
            <button
              type="button"
              data-timeline-redo
              onClick={redoSchedule}
              disabled={scheduleHistory.future.length === 0}
              aria-label="Redo schedule change"
              title={scheduleHistory.future.length === 0 ? 'Nothing to redo' : 'Redo the last undone date change'}
              className="tap inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-surface px-2 py-1 text-meta font-medium text-slate-700 transition enabled:hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Redo2 size={13} aria-hidden /> Redo
            </button>
            {filtersOn && (
              <button
                type="button"
                onClick={() => setFilters(EMPTY_TIMELINE_FILTERS)}
                className="tap inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-micro font-semibold text-indigo-700 hover:bg-indigo-50"
              >
                <X size={11} aria-hidden /> Clear filters
              </button>
            )}
            <span data-timeline-filter-status className="text-micro text-slate-500">
              {filtersOn ? `${visibleEntries} of ${totalEntries} entries` : `${totalEntries} entries`}
            </span>
            {/* Dependencies and their legend live together, away from the date scale controls. */}
            <div
              data-timeline-dependency-control
              className="ml-auto flex flex-wrap items-center justify-end gap-2"
            >
              {/* The legend grows to the left of the toggle so the toggle's own position never
                  moves when the legend appears or disappears. */}
              {showDependencies && visibleDependencyEdges.length > 0 && (
                <span data-timeline-dependency-legend className="flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden className="h-0.5 w-4 bg-solid-slate-500" /> sequence clear
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-rose-700">
                    <span aria-hidden className="h-0.5 w-4 bg-solid-rose-600" /> dates overlap
                  </span>
                </span>
              )}
              <button
                type="button"
                data-timeline-dependencies-toggle
                aria-pressed={showDependencies && visibleDependencyEdges.length > 0}
                onClick={() => setShowDependencies(!showDependencies)}
                disabled={visibleDependencyEdges.length === 0}
                title={
                  visibleDependencyEdges.length === 0
                    ? 'No dependencies to show in this view'
                    : 'Show or hide dependency lines'
                }
                className={cn(
                  'tap flex items-center gap-1 rounded-lg border px-2 py-1 text-meta font-medium transition disabled:cursor-not-allowed disabled:opacity-40',
                  showDependencies && visibleDependencyEdges.length > 0
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-surface text-slate-700 hover:border-slate-300',
                )}
              >
                Dependencies
                <span
                  data-timeline-dependency-count
                  aria-label={`${visibleDependencyEdges.length} visible`}
                  className="rounded-full bg-slate-200/70 px-1.5 text-micro tabular-nums text-slate-700"
                >
                  {visibleDependencyEdges.length}
                </span>
              </button>
            </div>
            {criticalPath && (
              <span data-timeline-critical-legend className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-slate-600">
                <span className="inline-flex items-center gap-1.5 text-rose-700">
                  <span aria-hidden className="h-0.5 w-4 bg-solid-rose-600" /> critical path
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden className="h-0.5 w-4 border-t-2 border-dashed border-slate-400" /> float
                  {timelineWeekdays ? ' (working days)' : ''}
                </span>
              </span>
            )}
            {criticalPath && criticalSchedule?.status === 'cycle' && (
              <span data-timeline-critical-report className="text-micro font-medium text-rose-700">
                Critical path unavailable: dependency loop.
              </span>
            )}
            {criticalPath && criticalSchedule?.status === 'ok' && criticalSchedule.incompleteLinks.length > 0 && (
              <span data-timeline-critical-report className="text-micro text-amber-800">
                Missing dates on {criticalIncompleteTitles.join(', ')}; those links are left out.
              </span>
            )}
          </div>
          <div
            data-timeline-colour-legend
            className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-1.5 text-micro text-slate-600"
          >
            <span className="font-semibold uppercase tracking-wide">Colour · {TIMELINE_COLOUR_BY_LABELS[colourBy]}</span>
            {colourLegend.map((item) => (
              <span key={item.key} data-timeline-legend-item={item.key} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 rounded-sm border"
                  style={{ background: item.background, borderColor: item.border }}
                />
                {item.label}
              </span>
            ))}
          </div>
          {filtersOpen && (
            <div data-timeline-filter-panel className="mt-2 grid grid-cols-1 gap-2 border-t border-slate-100 pt-2 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex min-w-0 flex-col gap-0.5 text-micro font-semibold uppercase tracking-wide text-slate-600">
                Board
                <select
                  aria-label="Filter timeline by board"
                  value={filters.boardName ?? ''}
                  onChange={(event) => patchFilters({ boardName: event.target.value || null })}
                  className="tap rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta font-normal normal-case tracking-normal text-slate-700"
                >
                  <option value="">All boards ({Object.values(facets.board).reduce((sum, count) => sum + count, 0)})</option>
                  {filterOptions.boards.map((name) => (
                    <option key={name} value={name}>{name} ({facets.board[name] ?? 0})</option>
                  ))}
                </select>
              </label>
              <label className="flex min-w-0 flex-col gap-0.5 text-micro font-semibold uppercase tracking-wide text-slate-600">
                Owner
                <select
                  aria-label="Filter timeline by owner"
                  value={filters.ownerId ?? ''}
                  onChange={(event) => patchFilters({ ownerId: event.target.value || null })}
                  className="tap rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta font-normal normal-case tracking-normal text-slate-700"
                >
                  <option value="">Anyone ({Object.values(facets.owner).reduce((sum, count) => sum + count, 0)})</option>
                  {filterOptions.owners.map((user) => (
                    <option key={user.id} value={user.id}>{user.name} ({facets.owner[user.id] ?? 0})</option>
                  ))}
                </select>
              </label>
              <label className="flex min-w-0 flex-col gap-0.5 text-micro font-semibold uppercase tracking-wide text-slate-600">
                Stage
                <select
                  aria-label="Filter timeline by stage"
                  value={filters.stage ?? ''}
                  onChange={(event) => patchFilters({ stage: (event.target.value || null) as TimelineFilters['stage'] })}
                  className="tap rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta font-normal normal-case tracking-normal text-slate-700"
                >
                  <option value="">All stages ({Object.values(facets.stage).reduce((sum, count) => sum + count, 0)})</option>
                  {(['backlog', 'notStarted', 'inProgress', 'done'] as const).map((stage) => (
                    <option key={stage} value={stage}>{STAGE_LABELS[stage]} ({facets.stage[stage] ?? 0})</option>
                  ))}
                </select>
              </label>
              <label className="flex min-w-0 flex-col gap-0.5 text-micro font-semibold uppercase tracking-wide text-slate-600">
                Priority
                <select
                  aria-label="Filter timeline by priority"
                  value={filters.priority ?? ''}
                  onChange={(event) => patchFilters({ priority: (event.target.value || null) as TimelineFilters['priority'] })}
                  className="tap rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta font-normal normal-case tracking-normal text-slate-700"
                >
                  <option value="">Any priority ({Object.values(facets.priority).reduce((sum, count) => sum + count, 0)})</option>
                  <option value="urgent">Urgent ({facets.priority.urgent ?? 0})</option>
                  <option value="high">High ({facets.priority.high ?? 0})</option>
                  <option value="medium">Medium ({facets.priority.medium ?? 0})</option>
                  <option value="low">Low ({facets.priority.low ?? 0})</option>
                </select>
              </label>
              <label className="tap inline-flex items-center gap-1.5 text-meta text-slate-700">
                <input
                  type="checkbox"
                  data-timeline-filter-warnings
                  checked={filters.warningsOnly}
                  onChange={(event) => patchFilters({ warningsOnly: event.target.checked })}
                />
                Warnings only
              </label>
              <label className="tap inline-flex items-center gap-1.5 text-meta text-slate-700">
                <input
                  type="checkbox"
                  data-timeline-filter-hide-done
                  checked={filters.hideDone}
                  onChange={(event) => patchFilters({ hideDone: event.target.checked })}
                />
                Hide done
              </label>
              <label className="tap inline-flex items-center gap-1.5 text-meta text-slate-700">
                <input
                  type="checkbox"
                  data-timeline-filter-conflicts
                  checked={conflictsOnly}
                  disabled={allDependencyEdges.length === 0}
                  onChange={(event) => setConflictsOnly(event.target.checked)}
                />
                Conflicts only
              </label>
              <label className="tap inline-flex items-center gap-1.5 text-meta text-slate-700">
                <input
                  type="checkbox"
                  data-timeline-filter-critical
                  checked={criticalPath}
                  onChange={(event) => setCriticalPath(event.target.checked)}
                />
                Critical path
              </label>
              <label className="tap inline-flex items-center gap-1.5 text-meta text-slate-700">
                <input
                  type="checkbox"
                  data-timeline-filter-cascade
                  checked={timelineCascade}
                  disabled={allDependencyEdges.length === 0}
                  onChange={(event) => setTimelineCascade(event.target.checked)}
                />
                Reschedule dependents
              </label>
              <label className="tap inline-flex items-center gap-1.5 text-meta text-slate-700">
                <input
                  type="checkbox"
                  data-timeline-filter-weekdays
                  checked={timelineWeekdays}
                  onChange={(event) => setTimelineWeekdays(event.target.checked)}
                />
                Exclude weekends from scheduling
              </label>
              <div className="col-span-full mt-1 flex flex-wrap items-end gap-x-4 gap-y-2 border-t border-slate-100 pt-2">
                <label className="flex min-w-0 flex-col gap-0.5 text-micro font-semibold uppercase tracking-wide text-slate-600">
                  Group by
                  <select
                    data-timeline-group-by
                    aria-label="Group timeline by"
                    value={grouping}
                    onChange={(event) => setGrouping(event.target.value as TimelineGrouping)}
                    className="tap rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta font-normal normal-case tracking-normal text-slate-700"
                  >
                    {TIMELINE_GROUPINGS.map((value) => (
                      <option key={value} value={value}>{TIMELINE_GROUPING_LABELS[value]}</option>
                    ))}
                  </select>
                </label>
                <label className="flex min-w-0 flex-col gap-0.5 text-micro font-semibold uppercase tracking-wide text-slate-600">
                  Sort within groups
                  <select
                    data-timeline-sort
                    aria-label="Sort timeline"
                    value={sort}
                    onChange={(event) => setSort(event.target.value as TimelineSort)}
                    className="tap rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta font-normal normal-case tracking-normal text-slate-700"
                  >
                    {TIMELINE_SORTS.map((value) => (
                      <option key={value} value={value}>{TIMELINE_SORT_LABELS[value]}</option>
                    ))}
                  </select>
                </label>
                <label className="flex min-w-0 flex-col gap-0.5 text-micro font-semibold uppercase tracking-wide text-slate-600">
                  Colour by
                  <select
                    data-timeline-colour-by
                    aria-label="Colour timeline by"
                    value={colourBy}
                    onChange={(event) => setColourBy(event.target.value as TimelineColourBy)}
                    className="tap rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta font-normal normal-case tracking-normal text-slate-700"
                  >
                    {TIMELINE_COLOUR_BYS.map((value) => (
                      <option key={value} value={value}>{TIMELINE_COLOUR_BY_LABELS[value]}</option>
                    ))}
                  </select>
                </label>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-micro font-semibold uppercase tracking-wide text-slate-600">Label columns</span>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {TIMELINE_COLUMNS.map((column) => (
                      <label key={column} className="tap inline-flex items-center gap-1.5 text-meta text-slate-700">
                        <input
                          type="checkbox"
                          data-timeline-column={column}
                          checked={columns.includes(column)}
                          onChange={() => setColumns(toggleTimelineColumn(columns, column))}
                        />
                        {TIMELINE_COLUMN_LABELS[column]}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        {dragState && cascadePreview && (previewChanges.length > 0 || cascadePreview.conflicts.length > 0) && (
          <div
            data-timeline-cascade-preview
            className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-meta text-indigo-900 shadow-sm"
          >
            <span className="font-semibold">Reschedule preview</span>
            <span>
              {cascadeDependentCount} dependent item{cascadeDependentCount === 1 ? '' : 's'} will move with this change.
            </span>
            {cascadePreview.conflicts.length > 0 && (
              <span data-timeline-cascade-conflicts className="font-medium text-rose-700">
                {cascadePreview.fixedIds.length} started or done item
                {cascadePreview.fixedIds.length === 1 ? '' : 's'} stay fixed and will conflict.
              </span>
            )}
            {dragState.cascade && <span className="text-micro text-indigo-700">Hold Option/Alt to move only the dragged item.</span>}
          </div>
        )}
        {selectedVisibleIds.length > 0 && (
          <div
            data-timeline-selection
            className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-meta text-indigo-900 shadow-sm"
          >
            <span className="font-semibold">{selectedVisibleIds.length} selected</span>
            <span className="text-micro text-indigo-800">Drag any selected bar to move them together.</span>
            <button
              type="button"
              data-timeline-clear-selection
              onClick={() => setSelectedBarIds([])}
              className="tap ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-micro font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <X size={11} aria-hidden /> Clear selection
            </button>
          </div>
        )}
        {selectedDependency && (
          <div
            data-timeline-dependency-detail
            role="status"
            className="mb-3 flex items-start gap-2 rounded-lg border border-slate-200 bg-surface px-3 py-2 text-meta text-slate-700 shadow-sm"
          >
            <span className="min-w-0 flex-1">
              <span className="font-semibold text-slate-900">{selectedDependency.blockerTitle}</span>
              {' blocks '}
              <span className="font-semibold text-slate-900">{selectedDependency.dependentTitle}</span>
              {' — '}
              <span className={selectedDependency.edge.conflict ? 'font-semibold text-rose-700' : 'text-slate-600'}>
                {selectedDependency.edge.conflict ? 'their target dates overlap' : 'the sequence is clear'}
              </span>
            </span>
            {canEditItem(selectedDependency.edge.fromId) && canEditItem(selectedDependency.edge.toId) && (
              <button
                type="button"
                data-timeline-dependency-remove
                onClick={removeSelectedDependency}
                className="tap shrink-0 rounded-md border border-slate-200 px-2 py-0.5 text-micro font-semibold text-rose-700 hover:bg-rose-50"
              >
                Remove dependency
              </button>
            )}
            <button
              type="button"
              aria-label="Close dependency details"
              onClick={() => setSelectedDependencyId(null)}
              className="tap rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={13} aria-hidden />
            </button>
          </div>
        )}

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
            <div
              ref={scroller}
              data-timeline-scroll
              data-timeline-day-px={dayPx}
              data-dense
              onWheel={(event) => {
                if (!event.ctrlKey && !event.metaKey) return
                event.preventDefault()
                setFit(false)
                setTimelineScale(event.deltaY > 0 ? zoomOutScale(timelineScale) : zoomInScale(timelineScale))
              }}
              className="overflow-x-auto rounded-lg border border-slate-200 bg-surface shadow-sm"
            >
              <div className="relative flex" style={{ width: labelPx + layout.totalDays * dayPx }}>
                {/* The initiative column — one row per scheduled initiative, in the layout's
                    own order, so every label sits beside its bar. */}
                <div
                  data-timeline-labels
                  className="sticky left-0 z-20 shrink-0 border-r border-slate-200 bg-surface"
                  style={{ width: labelPx }}
                >
                  <div
                    data-timeline-label-header
                    style={{ height: HEADER_PX }}
                    className="flex items-center border-b border-slate-200 px-2 text-meta font-bold uppercase tracking-wide text-slate-600"
                  >
                    {program ? 'Initiative / work' : 'Initiative'}
                  </div>
                  <div
                    data-timeline-group-actions
                    className="flex h-9 items-center gap-1 border-b border-slate-200 bg-slate-50 px-1.5 pointer-coarse:h-11"
                  >
                    <div role="group" aria-label="Expand or collapse initiatives" className="flex items-center gap-1">
                      <button
                        type="button"
                        data-timeline-expand-all
                        aria-label="Expand all"
                        onClick={() => setAllGroups(false)}
                        disabled={collapsibleGroupIds.length === 0 || allGroupsExpanded}
                        title="Expand all initiative rows"
                        className="tap inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-surface px-2 py-0.5 text-micro font-semibold text-slate-600 transition enabled:hover:border-slate-300 enabled:hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500"
                      >
                        <ChevronsDown size={12} aria-hidden />
                        <span className="phone:hidden">Expand all</span>
                      </button>
                      <button
                        type="button"
                        data-timeline-collapse-all
                        aria-label="Collapse all"
                        onClick={() => setAllGroups(true)}
                        disabled={collapsibleGroupIds.length === 0 || allGroupsCollapsed}
                        title="Collapse all initiative rows"
                        className="tap inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-surface px-2 py-0.5 text-micro font-semibold text-slate-600 transition enabled:hover:border-slate-300 enabled:hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500"
                      >
                        <ChevronsRight size={12} aria-hidden />
                        <span className="phone:hidden">Collapse all</span>
                      </button>
                    </div>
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
                      columns={columnSet}
                      viewedBoardName={board?.name}
                      onShowUndated={showUndatedWork}
                      onFocusBar={revealBar}
                      linkTarget={
                        dependencyDrag !== null &&
                        dependencyDrag.targetId === row.entry.id &&
                        dependencyDrag.fromId !== row.entry.id &&
                        model.itemsById.has(row.entry.id) &&
                        canDepend(row.entry.id, dependencyDrag.fromId, graph)
                      }
                      reorder={
                        sort === 'manual' && !row.header && reorderInfo.get(row.entry.id)
                          ? (() => {
                              const info = reorderInfo.get(row.entry.id)!
                              return {
                                canMoveUp: info.index > 0,
                                canMoveDown: info.index < info.count - 1,
                                onMove: (delta: -1 | 1) => moveTimelineRow(row.entry.id, info.index + delta),
                                onDragStart: (event: ReactPointerEvent<HTMLElement>) => beginRowDrag(event, row.entry.id),
                              }
                            })()
                          : undefined
                      }
                    />
                  ))}
                </div>

                {/* The axis: months over days, the days' own grid down the body, and the bars. */}
                <div className="relative shrink-0" style={{ width: layout.totalDays * dayPx }}>
                  {/* Period headers — months at day/week, years at month/quarter/year — clipped
                      to the work's own domain by the domain band builder. */}
                  <div className="flex border-b border-slate-200" style={{ height: MONTH_PX }}>
                    {axisBands.primary.map((band, index) => (
                      <div
                        key={band.key}
                        {...(band.key.startsWith('m:')
                          ? { 'data-timeline-month': band.key.slice(2) }
                          : { 'data-timeline-year': band.label })}
                        style={{ width: band.days * dayPx }}
                        title={band.title}
                        // The line is drawn on the band's *first* day, which is where the grid
                        // draws it too — a right border would put it one pixel off.
                        className={cn(
                          'flex shrink-0 items-center truncate border-slate-300 px-2 text-meta font-semibold text-slate-700',
                          index > 0 && 'border-l',
                        )}
                      >
                        {band.label}
                      </div>
                    ))}
                  </div>

                  {/* The tick row: days, weeks, months or quarters depending on the scale, with
                      the today column named. Every tick is a day the domain actually contains. */}
                  <div
                    data-timeline-days
                    className="relative flex border-b border-slate-200 bg-slate-50"
                    style={{ height: DAY_ROW_PX }}
                  >
                    {axisBands.ticks.map((tick) => {
                      const todayTick = tick.dateIso ? layout.today === tick.offset : false
                      const isWeekend = tick.weekend === true
                      return (
                        <div
                          key={tick.key}
                          {...(tick.dateIso ? { 'data-timeline-day': tick.dateIso } : { 'data-timeline-tick': tick.key })}
                          title={tick.title}
                          style={{ width: tick.days * dayPx }}
                          className={cn(
                            'flex shrink-0 items-center justify-center overflow-hidden whitespace-nowrap text-micro tabular-nums',
                            isWeekend ? 'bg-slate-100 text-slate-600' : 'text-slate-600',
                            tick.monthStart && 'font-semibold text-slate-800',
                            todayTick && 'bg-rose-100 font-bold text-rose-700',
                          )}
                        >
                          {timelineScale === 'day' ? tick.label : <span className="px-1">{tick.label}</span>}
                        </div>
                      )
                    })}
                    <GridLines days={layout.days} dayPx={dayPx} scale={timelineScale} />
                  </div>

                  <div
                    data-timeline-group-actions-spacer
                    aria-hidden
                    className="h-9 border-b border-slate-200 bg-slate-50 pointer-coarse:h-11"
                  />

                  {/* The body: the days' grid, then the row hairlines over it, then the bars.
                      One grid, not two textures — the rows are separated by the same hairline
                      the Initiative column draws, so both sides of the chart speak the same way.
                      Day columns go underneath so a row's line is never interrupted by a
                      weekend's fill. */}
                  <div ref={axisRef} className="relative" style={{ height: Math.max(layout.rowCount * ROW_PX, 96) }} data-timeline-body>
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
                    <GridLines days={layout.days} dayPx={dayPx} scale={timelineScale} />
                    {Array.from({ length: layout.rowCount }, (_, r) => (
                      <div
                        key={r}
                        className="pointer-events-none absolute inset-x-0 border-b border-slate-100"
                        style={{ top: r * ROW_PX, height: ROW_PX }}
                      />
                    ))}

                    {unscheduledDrag?.day && unscheduledDrag.offset !== null && (
                      <div
                        data-timeline-unscheduled-target={unscheduledDrag.day}
                        className="pointer-events-none absolute inset-y-0 z-10 w-px border-l border-dashed border-indigo-500"
                        style={{ left: unscheduledDrag.offset * dayPx + dayPx / 2 }}
                      />
                    )}

                    {criticalPath && criticalSchedule?.status === 'ok' && layout.bars.map((bar) => {
                      const scheduled = scheduledById.get(bar.id)
                      if (!scheduled || scheduled.critical || scheduled.totalFloat <= 0) return null
                      const startOffset = bar.kind === 'milestone' ? bar.start + 1 : bar.end
                      const endOffset = Math.min(layout.totalDays, startOffset + scheduled.totalFloat)
                      if (endOffset <= startOffset) return null
                      return (
                        <div
                          key={`slack-${bar.id}`}
                          data-timeline-slack-id={bar.id}
                          data-timeline-slack-days={scheduled.totalFloat}
                          title={`${bar.title}: ${scheduled.totalFloat} ${timelineWeekdays ? 'working ' : ''}day${scheduled.totalFloat === 1 ? '' : 's'} float`}
                          className="pointer-events-none absolute z-[2] border-t-2 border-dashed border-slate-400"
                          style={{
                            left: startOffset * dayPx,
                            width: (endOffset - startOffset) * dayPx,
                            top: bar.row * ROW_PX + ROW_PX - 8,
                          }}
                        />
                      )
                    })}
                    {ghostBars.map(({ change, bar, after, delta }) => (
                      <div
                        key={`ghost-${change.id}`}
                        data-timeline-ghost-id={change.id}
                        data-timeline-ghost-start={isoOfDayNumber(after.start)}
                        data-timeline-ghost-end={isoOfDayNumber(after.end)}
                        title={`${bar.title} will move to ${isoOfDayNumber(after.start)}`}
                        className="pointer-events-none absolute z-[5] flex items-center justify-center rounded-md border-2 border-dashed border-indigo-500 bg-indigo-50/60 px-1 text-micro font-semibold text-indigo-800 shadow-sm"
                        style={{
                          left: (bar.start + delta) * dayPx,
                          width: Math.max(dayPx, (after.end - after.start + 1) * dayPx),
                          top: bar.row * ROW_PX + 10,
                          height: ROW_PX - 20,
                        }}
                      >
                        <span className="truncate">{bar.title}</span>
                      </div>
                    ))}

                    {/* Dependencies: wait-for links whose blocker and dependent both have bars.
                        Lines are derived from the layout's day offsets, so they stay exact through
                        every scale and Fit. */}
                    {showDependencies && dependencyLines.length > 0 && (
                      <svg
                        data-timeline-dependencies
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-[6] overflow-visible"
                        width={layout.totalDays * dayPx}
                        height={Math.max(layout.rowCount * ROW_PX, 96)}
                      >
                        <defs>
                          <marker id="timeline-dep-arrow-clear" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                            <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
                          </marker>
                          <marker id="timeline-dep-arrow-conflict" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                            <path d="M 0 0 L 10 5 L 0 10 z" fill="#dc2626" />
                          </marker>
                          <marker id="timeline-dep-arrow-critical" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                            <path d="M 0 0 L 10 5 L 0 10 z" fill="#e11d48" />
                          </marker>
                        </defs>
                        {dependencyLines.map((line) => {
                          const critical = criticalPath && criticalLinkIds.has(line.edge.id)
                          const stroke = line.edge.conflict ? '#dc2626' : critical ? '#e11d48' : '#64748b'
                          return (
                            <g
                              key={line.edge.id}
                              data-timeline-dependency={line.edge.id}
                              data-timeline-dependency-from={line.edge.fromId}
                              data-timeline-dependency-to={line.edge.toId}
                              data-timeline-dependency-conflict={line.edge.conflict ? 'true' : 'false'}
                              data-timeline-dependency-critical={critical ? 'true' : undefined}
                            >
                              <path
                                d={line.d}
                                fill="none"
                                stroke={stroke}
                                strokeWidth={line.edge.conflict ? 2 : critical ? 2.5 : 1.5}
                                strokeLinecap="round"
                                markerEnd={`url(#timeline-dep-arrow-${line.edge.conflict ? 'conflict' : critical ? 'critical' : 'clear'})`}
                                className="pointer-events-none"
                              />
                              <path
                                d={line.d}
                                fill="none"
                                stroke="transparent"
                                strokeWidth={12}
                                className="cursor-pointer"
                                style={{ pointerEvents: 'stroke' }}
                                onClick={() => setSelectedDependencyId(line.edge.id)}
                              />
                            </g>
                          )
                        })}
                      </svg>
                    )}
                    {dependencyDrag && (() => {
                      const source = layout.bars.find((bar) => bar.id === dependencyDrag.fromId)
                      if (!source) return null
                      const sx = (source.kind === 'milestone' ? source.start + 0.5 : source.end) * dayPx
                      const sy = source.row * ROW_PX + ROW_PX / 2
                      const targetValid =
                        dependencyDrag.targetId !== null &&
                        canDepend(dependencyDrag.targetId, dependencyDrag.fromId, graph)
                      return (
                        <svg
                          data-timeline-dependency-draft
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 z-[7] overflow-visible"
                          width={layout.totalDays * dayPx}
                          height={Math.max(layout.rowCount * ROW_PX, 96)}
                        >
                          <line
                            x1={sx}
                            y1={sy}
                            x2={dependencyDrag.x}
                            y2={dependencyDrag.y}
                            stroke={targetValid ? '#4f46e5' : '#94a3b8'}
                            strokeWidth={2}
                            strokeDasharray="4 3"
                            strokeLinecap="round"
                          />
                        </svg>
                      )
                    })()}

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
                    const colour = barColour(bar, colourBy, users)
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
                    const selected = selectedBarIds.includes(bar.id)
                    const scheduled = criticalPath && criticalSchedule?.status === 'ok' ? scheduledById.get(bar.id) : undefined
                    const critical = Boolean(scheduled?.critical)
                    const dragHere = dragState?.id === bar.id
                    const dragSelected =
                      dragState?.mode === 'move' && dragState.ids.includes(bar.id)
                    const delta = dragHere || dragSelected ? dragState!.days : 0
                    const canEdit = canEditItem(bar.id)
                    const editable = canEdit && !bar.derived
                    const linkTarget =
                      dependencyDrag?.targetId === bar.id &&
                      dependencyDrag.fromId !== bar.id &&
                      canDepend(bar.id, dependencyDrag.fromId, graph)
                    const startPx = bar.start * dayPx
                    const endPx = bar.end * dayPx
                    if (bar.kind === 'span') {
                      let previewStart = startPx
                      let previewEnd = endPx
                      if (dragHere || dragSelected) {
                        if (dragState!.mode === 'move') {
                          previewStart += delta * dayPx
                          previewEnd += delta * dayPx
                        } else if (dragState!.mode === 'resize-start') {
                          previewStart = Math.min(startPx + delta * dayPx, endPx - dayPx)
                        } else {
                          previewEnd = Math.max(endPx + delta * dayPx, startPx + dayPx)
                        }
                      }
                      return (
                        <div
                          key={bar.id}
                          data-timeline-target-id={bar.id}
                          data-timeline-dragging={dragHere ? 'true' : undefined}
                          className="group/tbar absolute"
                          style={{
                            left: previewStart,
                            width: Math.max(dayPx, previewEnd - previewStart),
                            top: bar.row * ROW_PX + 10,
                            height: ROW_PX - 20,
                          }}
                        >
                          <button
                            type="button"
                            data-timeline-bar-id={bar.id}
                            data-timeline-bucket={bar.bucket}
                            data-timeline-bar-colour={colour.label}
                            data-timeline-derived={bar.derived ? 'true' : undefined}
                            data-timeline-bar-due-before-target={bar.dueBeforeTarget ? 'true' : 'false'}
                            data-timeline-editable={editable ? 'true' : 'false'}
                            data-timeline-selected={selected ? 'true' : undefined}
                            data-timeline-critical={critical ? 'true' : undefined}
                            {...grouped}
                            onPointerDown={(event) => beginScheduleDrag(event, bar, 'move')}
                            onKeyDown={(event) => nudgeBar(event, bar, 'move')}
                            onClick={(event) => handleItemClick(event, bar.id)}
                            aria-keyshortcuts="ArrowLeft ArrowRight"
                            title={`${label} · use ←/→ to move by a day`}
                            className={cn(
                              'flex h-full w-full items-center overflow-hidden rounded-md border px-1.5 text-left transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500',
                              bar.derived ? 'border-dashed shadow-none' : 'shadow-sm',
                              bar.dueBeforeTarget && 'ring-2 ring-amber-400 ring-inset',
                              critical && !selected && 'ring-2 ring-rose-600 ring-offset-1',
                              selected && 'ring-2 ring-indigo-600 ring-offset-1',
                              linkTarget && 'ring-2 ring-indigo-500',
                            )}
                            style={
                              bar.derived
                                ? { background: 'var(--color-slate-50)', color: 'var(--color-slate-700)', borderColor: colour.border }
                                : { background: colour.background, color: colour.color, borderColor: colour.border }
                            }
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
                          {editable && (
                            <>
                              <button
                                type="button"
                                data-timeline-resize-handle="start"
                                data-timeline-handle-id={bar.id}
                                aria-label={`Edit start date for ${bar.title}`}
                                title="Drag or use ←/→ to change start; click for dates"
                                onPointerDown={(event) => beginScheduleDrag(event, bar, 'resize-start')}
                                onKeyDown={(event) => nudgeBar(event, bar, 'resize-start')}
                                onClick={(event) => {
                                  event.stopPropagation()
                                  handleHandleClick(bar.id)
                                }}
                                className="absolute inset-y-0 left-0 z-[15] w-1.5 cursor-ew-resize touch-none rounded-sm bg-indigo-500/70 opacity-0 transition group-hover/tbar:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-indigo-500 pointer-coarse:top-1/2 pointer-coarse:h-6 pointer-coarse:w-6 pointer-coarse:-translate-y-1/2 pointer-coarse:opacity-100"
                              />
                              <button
                                type="button"
                                data-timeline-resize-handle="end"
                                data-timeline-handle-id={bar.id}
                                aria-label={`Edit end date for ${bar.title}`}
                                title="Drag or use ←/→ to change end; click for dates"
                                onPointerDown={(event) => beginScheduleDrag(event, bar, 'resize-end')}
                                onKeyDown={(event) => nudgeBar(event, bar, 'resize-end')}
                                onClick={(event) => {
                                  event.stopPropagation()
                                  handleHandleClick(bar.id)
                                }}
                                className="absolute inset-y-0 right-0 z-[15] w-1.5 cursor-ew-resize touch-none rounded-sm bg-indigo-500/70 opacity-0 transition group-hover/tbar:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-indigo-500 pointer-coarse:top-1/2 pointer-coarse:h-6 pointer-coarse:w-6 pointer-coarse:-translate-y-1/2 pointer-coarse:opacity-100"
                              />
                            </>
                          )}
                          {canEdit && (
                            <>
                              <button
                                type="button"
                                data-timeline-link-handle={bar.id}
                                aria-label={`Link ${bar.title} to an item that waits on it`}
                                aria-haspopup="dialog"
                                title="Drag onto another bar, or click to choose a dependent"
                                onPointerDown={(event) => beginDependencyDrag(event, bar)}
                                onClick={(event) => handleLinkHandleClick(event, bar)}
                                className="absolute -top-1 right-0 z-[15] grid h-4 w-4 place-items-center rounded-full border border-indigo-300 bg-surface text-indigo-700 shadow-sm opacity-0 transition group-hover/tbar:opacity-100 focus-visible:opacity-100 pointer-coarse:-top-5 pointer-coarse:h-6 pointer-coarse:w-6 pointer-coarse:opacity-100"
                              >
                                <Link2 size={10} aria-hidden />
                              </button>
                              <button
                                type="button"
                                data-timeline-edit-dates={bar.id}
                                aria-label={`Edit dates for ${bar.title}`}
                                title="Edit dates"
                                onClick={(event) => {
                                  event.stopPropagation()
                                  openScheduleEditor(bar.id)
                                }}
                                className="absolute -bottom-1 right-0 z-[15] grid h-4 w-4 place-items-center rounded-full border border-slate-300 bg-surface text-slate-700 shadow-sm opacity-0 transition group-hover/tbar:opacity-100 focus-visible:opacity-100 pointer-coarse:-bottom-5 pointer-coarse:h-6 pointer-coarse:w-6 pointer-coarse:opacity-100"
                              >
                                <CalendarDays size={10} aria-hidden />
                              </button>
                            </>
                          )}
                        </div>
                      )
                    }
                    return (
                      <div
                        key={bar.id}
                        data-timeline-target-id={bar.id}
                        data-timeline-dragging={dragHere ? 'true' : undefined}
                        className="group/tbar absolute flex items-center"
                        style={{
                          left: (bar.start + 0.5 + delta) * dayPx,
                          top: bar.row * ROW_PX + 10,
                          height: ROW_PX - 20,
                        }}
                      >
                        <button
                          type="button"
                          data-timeline-milestone-id={bar.id}
                          data-timeline-bucket={bar.bucket}
                          data-timeline-bar-colour={colour.label}
                          data-timeline-derived={bar.derived ? 'true' : undefined}
                          data-timeline-milestone-due-before-target={bar.dueBeforeTarget ? 'true' : 'false'}
                          data-timeline-editable={editable ? 'true' : 'false'}
                          data-timeline-selected={selected ? 'true' : undefined}
                          data-timeline-critical={critical ? 'true' : undefined}
                          {...grouped}
                          {...(bar.from === 'due'
                            ? {
                                'data-timeline-due-id': bar.id,
                                'data-timeline-due-date': bar.dueIso,
                                'data-timeline-due-before-target': bar.dueBeforeTarget ? 'true' : 'false',
                              }
                            : {})}
                          onPointerDown={(event) => beginScheduleDrag(event, bar, 'move')}
                          onKeyDown={(event) => nudgeBar(event, bar, 'move')}
                          onClick={(event) => handleItemClick(event, bar.id)}
                          aria-keyshortcuts="ArrowLeft ArrowRight"
                          title={`${label} · use ←/→ to move by a day`}
                          // Under a finger the mark is 10 px: the button reaches 12 px either side of
                          // the day so there is a 24 px target, and the mark stays where it was.
                          className={cn(
                            'group relative flex h-full items-center transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500 pointer-coarse:-ml-3 pointer-coarse:min-w-6 pointer-coarse:pl-3',
                            critical && !selected && 'rounded-md ring-2 ring-rose-600 ring-offset-1',
                            selected && 'rounded-md ring-2 ring-indigo-600 ring-offset-1',
                            linkTarget && 'rounded-md ring-2 ring-indigo-500',
                          )}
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
                                ? { borderColor: colour.border, background: 'var(--color-surface)' }
                                : bar.from === 'start'
                                  ? { borderColor: colour.border }
                                  : bar.from === 'due'
                                    ? { background: '#e11d48' }
                                    : { background: colour.dot }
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
                        {canEdit && (
                          <>
                            <button
                              type="button"
                              data-timeline-link-handle={bar.id}
                              aria-label={`Link ${bar.title} to an item that waits on it`}
                              aria-haspopup="dialog"
                              title="Drag onto another bar, or click to choose a dependent"
                              onPointerDown={(event) => beginDependencyDrag(event, bar)}
                              onClick={(event) => handleLinkHandleClick(event, bar)}
                              className="absolute -top-1 left-0 z-[15] grid h-4 w-4 place-items-center rounded-full border border-indigo-300 bg-surface text-indigo-700 shadow-sm opacity-0 transition group-hover/tbar:opacity-100 focus-visible:opacity-100 pointer-coarse:-top-5 pointer-coarse:h-6 pointer-coarse:w-6 pointer-coarse:opacity-100"
                            >
                              <Link2 size={10} aria-hidden />
                            </button>
                            <button
                              type="button"
                              data-timeline-edit-dates={bar.id}
                              aria-label={`Edit dates for ${bar.title}`}
                              title="Edit dates"
                              onClick={(event) => {
                                event.stopPropagation()
                                openScheduleEditor(bar.id)
                              }}
                              className="absolute -top-1 right-0 z-[15] grid h-4 w-4 place-items-center rounded-full border border-slate-300 bg-surface text-slate-700 shadow-sm opacity-0 transition group-hover/tbar:opacity-100 focus-visible:opacity-100 pointer-coarse:-top-5 pointer-coarse:h-6 pointer-coarse:w-6 pointer-coarse:opacity-100"
                            >
                              <CalendarDays size={10} aria-hidden />
                            </button>
                          </>
                        )}
                      </div>
                    )
                  })}

                  {/* A due date is a promise beside the plan, so it is a mark on the row rather
                      than a second bar: it stays visible when the target window does not cover it,
                      and a due-only item is already drawn as a due milestone above. */}
                  {layout.bars.map((bar) => {
                    if (bar.due === undefined || bar.from === 'due') return null
                    const due = fmtDay(bar.dueIso!)
                    const selected = selectedBarIds.includes(bar.id)
                    const scheduled = criticalPath && criticalSchedule?.status === 'ok' ? scheduledById.get(bar.id) : undefined
                    const critical = Boolean(scheduled?.critical)
                    const dragHere = dragState?.id === bar.id
                    const dragSelected = dragState?.mode === 'move' && dragState.ids.includes(bar.id)
                    const delta = dragHere || dragSelected ? dragState!.days : 0
                    const editable = canEditItem(bar.id)
                    const dueMarker: TimelineBar = { ...bar, kind: 'milestone', from: 'due' }
                    return (
                      <button
                        key={`due-${bar.id}`}
                        type="button"
                        data-timeline-due-id={bar.id}
                        data-timeline-due-date={bar.dueIso}
                        data-timeline-due-before-target={bar.dueBeforeTarget ? 'true' : 'false'}
                        data-timeline-target-id={bar.id}
                        data-timeline-editable={editable ? 'true' : 'false'}
                        data-timeline-selected={selected ? 'true' : undefined}
                        data-timeline-critical={critical ? 'true' : undefined}
                        title={`Due ${due}${bar.dueBeforeTarget ? ' — before the target date' : ''}`}
                        aria-label={`${bar.title} due ${due}${bar.dueBeforeTarget ? ' — before the target date' : ''}`}
                        onPointerDown={(event) => beginScheduleDrag(event, dueMarker, 'move')}
                        onKeyDown={(event) => nudgeBar(event, dueMarker, 'move')}
                        onClick={(event) => handleItemClick(event, bar.id)}
                        className={cn(
                          'absolute z-10 grid h-3 w-3 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full transition hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500 pointer-coarse:h-6 pointer-coarse:w-6',
                          editable ? 'cursor-grab' : 'cursor-pointer',
                          critical && !selected && 'ring-2 ring-rose-600',
                          selected && 'ring-2 ring-indigo-600',
                        )}
                        style={{
                          left: (bar.due + 0.5 + delta) * dayPx,
                          top: bar.row * ROW_PX + ROW_PX / 2,
                        }}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            'block rotate-45 rounded-[1px] bg-solid-rose-600',
                            bar.dueBeforeTarget ? 'h-2.5 w-2.5 ring-2 ring-amber-500' : 'h-2 w-2 ring-1 ring-surface',
                          )}
                        />
                      </button>
                    )
                  })}

                  {layout.rowCount === 0 && (
                    <div data-timeline-empty className="relative z-10 flex h-full items-center justify-center px-4">
                      <p className="text-meta text-slate-600">
                        {filtersOn
                          ? 'No work matches these filters — clear filters to see the plan.'
                          : 'Nothing is dated yet — every initiative here is in the tray below.'}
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

            {/* The items-with-no-dates tray — a place, not a position: work with no target or due
                date is never invented onto the axis. It lists undated roots and the undated
                descendants a swimlane counts, each with type, parent, status and Schedule. */}
            {undatedEntries.length > 0 && (
              <div
                ref={trayRef}
                data-timeline-undated-tray
                className="mt-3 rounded-lg border border-slate-200 bg-surface p-3 shadow-sm"
              >
                <div className="text-meta font-semibold uppercase tracking-wide text-slate-600">Items with no dates</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {undatedEntries.map((u) => {
                    const item = model.itemsById.get(u.id)
                    if (!item) return null
                    const type = typeOf(item.typeId)
                    const parentId = model.parentOf.get(item.id)
                    const parentTitle = parentId ? model.itemsById.get(parentId)?.title : undefined
                    const roll = model.rollup.get(item.id)
                    if (!roll) return null
                    const selectCard = () => setUndatedHighlight({ kind: 'item', id: item.id })
                    const highlighted =
                      undatedHighlight?.kind === 'item'
                        ? undatedHighlight.id === item.id
                        : undatedHighlight?.kind === 'group'
                          ? undatedGroupOf.get(u.id) === undatedHighlight.id
                          : false
                    const openCard = (event: ReactMouseEvent<HTMLDivElement>) => {
                      const target = event.target as HTMLElement | null
                      if (target?.closest('button, a, input, select, textarea')) return
                      selectCard()
                      openItem(item.id)
                    }
                    return (
                      <div
                        key={u.id}
                        data-timeline-unscheduled={u.id}
                        data-timeline-undated-group={undatedGroupOf.get(u.id)}
                        data-timeline-undated-highlight={highlighted ? 'true' : undefined}
                        onPointerDown={selectCard}
                        onClick={openCard}
                        className={cn(
                          'flex w-72 max-w-full shrink-0 cursor-pointer flex-col gap-1.5 rounded-lg border border-slate-200 bg-surface p-2.5 transition hover:border-slate-300',
                          highlighted && 'border-indigo-300 ring-2 ring-indigo-400 ring-offset-2',
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            selectCard()
                            openItem(item.id)
                          }}
                          className="tap block w-full truncate text-left text-meta font-semibold text-slate-800 hover:text-indigo-700"
                        >
                          {item.title}
                        </button>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-micro text-slate-600">
                          <span data-timeline-undated-type className="inline-flex min-w-0 items-center gap-1">
                            <VocabularyMark icon={issueTypeIconKey(type)} color={type.color} size={12} swatch="type" />
                            <span className="truncate">{type.name}</span>
                          </span>
                          <span aria-hidden className="text-slate-300">
                            ·
                          </span>
                          <span data-timeline-undated-parent className="inline-flex min-w-0 items-center gap-1" title={parentTitle}>
                            <span className="shrink-0 text-slate-500">Parent</span>
                            <span className="max-w-[11rem] truncate text-slate-700">{parentTitle ?? 'None'}</span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            data-timeline-undated-status
                            className={cn('rounded-md px-1.5 py-0.5 text-micro font-semibold', stageChip(roll.bucket))}
                          >
                            {STAGE_LABELS[roll.bucket]}
                          </span>
                          {canEditItem(item.id) && (
                            <button
                              type="button"
                              data-timeline-unscheduled-schedule={item.id}
                              aria-label={`Schedule ${item.title}`}
                              title="Drag onto the timeline, or click to set dates"
                              onPointerDown={(event) => beginUnscheduledDrag(event, item.id)}
                              onClick={() => {
                                if (suppressClickRef.current) {
                                  suppressClickRef.current = false
                                  return
                                }
                                selectCard()
                                openScheduleEditor(item.id)
                              }}
                              className="tap inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                            >
                              <CalendarDays size={13} aria-hidden /> Schedule
                            </button>
                          )}
                        </div>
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
