import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ArrowUpRight,
  Bell,
  BellOff,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CircleAlert,
  Clock,
  History,
  Inbox,
  ListChecks,
  SquareArrowOutUpRight,
  UserRound,
} from 'lucide-react'
import { BoardKindBadge } from './HomeBoardViews'
import { DueChip } from './DueChip'
import { PersonAvatar } from './PersonAvatar'
import { PRIORITY_META } from './PriorityBadge'
import { TypeIcon } from './TypeIcon'
import { issueTypeIconKey } from '@/domain/typeIcons'
import { myWork, type MyWorkEntry, type MyWorkGroup } from '@/domain/mywork'
import { isInitiativeItem } from '@/domain/board'
import { recentBoardList } from '@/domain/boardShortcuts'
import { dueDay } from '@/domain/due'
import { effectiveStage } from '@/domain/lanes'
import { inboxSentence, inboxWhere, type InboxRow } from '@/domain/inbox'
import { todayReading } from '@/domain/today'
import { chipColors, FLAG_BADGE, FLAG_BADGE_SHAPE, stageChip } from '@/lib/colors'
import { useAuth } from '@/lib/auth'
import { toggleWatch } from '@/lib/watch'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { WorkspaceShell, WorkspaceTitle } from './WorkspaceShell'
import type { IssueType, Item, Stage } from '@/domain/types'

type PulseFilter = 'open' | 'due' | 'overdue' | 'blocked'

interface MyWorkRow extends MyWorkEntry {
  boardId: string
  boardName: string
  band: MyWorkGroup['band']
  stage?: Stage
}

interface WatchedRow {
  id: string
  item?: Item
  boardId?: string
  boardName?: string
  laneName?: string
  complete: boolean
}

const PULSE_LABELS: Record<PulseFilter, string> = {
  open: 'Open cards',
  due: 'Due this week',
  overdue: 'Overdue',
  blocked: 'Blocked',
}

/** Updates that read like an activity feed, not a mention or assignment notice. */
const ACTIVITY_UPDATE_TYPES = new Set<InboxRow['type']>([
  'item.created',
  'item.moved',
  'item.blocked',
  'item.unblocked',
  'item.updated',
  'item.noted',
  'initiative.health_changed',
  'objective.mapped',
  'objective.unmapped',
])

/** A relative-enough timestamp for the watched updates feed. */
function whenLabel(at: number): string {
  const date = new Date(at)
  const today = new Date()
  const sameDay = date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth() && date.getDate() === today.getDate()
  return sameDay
    ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString([], { day: 'numeric', month: 'short' })
}

function Panel({
  title,
  icon,
  count,
  action,
  children,
  className,
}: {
  title: string
  icon: ReactNode
  count?: number
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('overflow-hidden rounded-xl border border-slate-200 bg-surface shadow-sm', className)}>
      <header className="flex min-h-10 flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/80 px-3 py-2">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-600">{icon}</span>
        <h2 className="text-body font-semibold text-slate-800">{title}</h2>
        {count !== undefined && (
          <span className="rounded-full bg-slate-100 px-1.5 py-px text-micro font-bold tabular-nums text-slate-600" data-today-count>
            {count}
          </span>
        )}
        {action && <div className="ml-auto flex items-center gap-1">{action}</div>}
      </header>
      {children}
    </section>
  )
}

function EmptyLine({ children }: { children: ReactNode }) {
  return <p className="px-3 py-4 text-meta text-slate-600">{children}</p>
}

function TypeChip({ item, issueTypes }: { item: Item; issueTypes: IssueType[] }) {
  const type = issueTypes.find((entry) => entry.id === item.typeId)
  if (!type) return null
  const colors = chipColors(type.color)
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded px-1 py-px text-micro font-bold uppercase tracking-wide"
      style={{ backgroundColor: colors.background, color: colors.color }}
    >
      <TypeIcon icon={issueTypeIconKey(type)} size={10} />
      {type.name}
    </span>
  )
}

function StartChip({ item }: { item: Item }) {
  const start = item.targetStartDate
  if (!start) {
    return (
      <span data-today-start="" className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-micro font-medium text-slate-500 ring-1 ring-slate-200">
        <CalendarDays size={10} /> No start date
      </span>
    )
  }
  return (
    <span
      data-today-start={start}
      title={`Target start ${dueDay(start)}`}
      className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-micro font-medium text-slate-700 ring-1 ring-slate-200"
    >
      <CalendarDays size={10} /> Starts {dueDay(start)}
    </span>
  )
}

function rowSignals(
  row: MyWorkRow,
  issueTypes: IssueType[],
): Array<{ key: string; label: string; tone: 'risk' | 'watch'; why: string }> {
  const signals: Array<{ key: string; label: string; tone: 'risk' | 'watch'; why: string }> = []
  const subject = isInitiativeItem(row.item, issueTypes) ? 'This initiative' : 'This card'
  if (row.item.blocked && !row.isResolved) {
    signals.push({
      key: 'blocked',
      label: 'Blocked',
      tone: 'risk',
      why: row.item.blockedReason ? `Blocked — ${row.item.blockedReason}` : 'It is explicitly blocked',
    })
  }
  if (row.isOverdue) {
    signals.push({
      key: 'overdue',
      label: 'Overdue',
      tone: 'risk',
      why: row.item.dueDate
        ? `${subject}'s due date (${row.item.dueDate}) has passed`
        : `${subject}'s due date has passed`,
    })
  }
  if (row.isDueSoon) {
    signals.push({
      key: 'dueSoon',
      label: 'Due this week',
      tone: 'watch',
      why: row.item.dueDate ? `Due ${row.item.dueDate} — within the next seven days` : 'Due this week',
    })
  }
  return signals
}

export function TodayView() {
  const boards = useStore((s) => s.boards)
  const items = useStore((s) => s.items)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  const issueTypes = useStore((s) => s.issueTypes)
  const users = useStore((s) => s.users)
  const meUserId = useStore((s) => s.meUserId)
  const setUser = useStore((s) => s.setUser)
  const setMyWork = useStore((s) => s.setMyWork)
  const watchedItemIds = useStore((s) => s.watchedItemIds)
  const recentBoards = useStore((s) => s.recentBoards)
  const inboxRows = useStore((s) => s.inboxRows)
  const selectBoard = useStore((s) => s.selectBoard)
  const openItem = useStore((s) => s.openItem)
  const account = useAuth((s) => s.user)
  const signedIn = Boolean(account)
  const [pulseFilter, setPulseFilter] = useState<PulseFilter | null>(null)

  const watchedSet = useMemo(() => new Set(watchedItemIds), [watchedItemIds])
  const myGroups = useMemo(
    () => myWork(items, placements, lanes, boards, flows, meUserId),
    [items, placements, lanes, boards, flows, meUserId],
  )
  const myRows: MyWorkRow[] = useMemo(
    () =>
      myGroups.flatMap((group) =>
        group.entries.map((entry) => {
          const placement = placements.find(
            (candidate) => candidate.itemId === entry.item.id && candidate.boardId === group.boardId,
          )
          const stage = placement ? effectiveStage(lanes, placement.laneId) : undefined
          return {
            ...entry,
            boardId: group.boardId,
            boardName: group.boardName,
            band: group.band,
            ...(stage ? { stage } : {}),
          }
        }),
      ),
    [myGroups, placements, lanes],
  )
  // The pulse reads the same assigned rows the My work table shows, so counts and lists agree.
  const reading = useMemo(() => todayReading(myRows, issueTypes), [myRows, issueTypes])
  const openAssigned = useMemo(() => myRows.filter((row) => !row.isResolved), [myRows])
  // The review table lists all open assigned work, overdue included; the pulse tiles narrow it.
  const defaultRows = useMemo(
    () =>
      [...openAssigned].sort(
        (left, right) =>
          (left.item.targetStartDate ?? '9999-12-31').localeCompare(right.item.targetStartDate ?? '9999-12-31') ||
          left.item.title.localeCompare(right.item.title, undefined, { sensitivity: 'base' }),
      ),
    [openAssigned],
  )
  // Six boards fit the panel's three-column grid as two tidy rows; the stored history can keep
  // older visits, but Today shows only these.
  const recents = useMemo(() => recentBoardList(boards, recentBoards).slice(0, 6), [boards, recentBoards])
  const watchedRows = useMemo<WatchedRow[]>(() => {
    const itemsById = new Map(items.map((item) => [item.id, item]))
    const boardsById = new Map(boards.map((board) => [board.id, board]))
    return watchedItemIds
      .map((id): WatchedRow => {
        const item = itemsById.get(id)
        if (!item) return { id, complete: false }
        const placement = placements.find((entry) => entry.itemId === id && boardsById.has(entry.boardId))
        const board = placement ? boardsById.get(placement.boardId) : undefined
        const lane = placement ? lanes.find((entry) => entry.id === placement.laneId) : undefined
        return {
          id,
          item,
          ...(board ? { boardId: board.id, boardName: board.name } : {}),
          ...(lane ? { laneName: lane.name } : {}),
          complete: placement ? effectiveStage(lanes, placement.laneId) === 'done' : false,
        }
      })
      .sort(
        (left, right) =>
          (left.boardName ?? 'zzz').localeCompare(right.boardName ?? 'zzz', undefined, { sensitivity: 'base' }) ||
          (left.item?.title ?? '').localeCompare(right.item?.title ?? '', undefined, { sensitivity: 'base' }),
      )
  }, [watchedItemIds, items, boards, placements, lanes])
  const watchedUpdates = useMemo(
    () => inboxRows.filter((row) => watchedSet.has(row.itemId) && ACTIVITY_UPDATE_TYPES.has(row.type)),
    [inboxRows, watchedSet],
  )
  const updates = watchedUpdates.slice(0, 8)
  const filteredAssigned = useMemo<MyWorkRow[]>(() => {
    if (!pulseFilter) return []
    if (pulseFilter === 'open') return openAssigned.filter((row) => !isInitiativeItem(row.item, issueTypes))
    if (pulseFilter === 'due') return openAssigned.filter((row) => row.isDueSoon)
    if (pulseFilter === 'overdue') return openAssigned.filter((row) => row.isOverdue)
    return openAssigned.filter((row) => Boolean(row.item.blocked))
  }, [pulseFilter, openAssigned, issueTypes])
  const tableRows = pulseFilter ? filteredAssigned : defaultRows
  const me = users.find((user) => user.id === meUserId)
  const watchedKey = inboxRows.map((row) => JSON.stringify(row)).join('|')

  useEffect(() => {
    // A Today view opened directly should still show current inbox rows on the demo too.
    if (signedIn) return
    useStore.getState().recomputeInbox()
  }, [signedIn, meUserId, items, watchedKey])

  const openDrawer = (boardId: string | undefined, itemId: string) => {
    openItem(itemId, boardId)
  }

  const openWork = (boardId: string | undefined, itemId: string) => {
    if (boardId && boards.some((board) => board.id === boardId)) selectBoard(boardId)
    openItem(itemId, boardId)
  }

  const openWatch = (row: InboxRow) => {
    if (row.boardId && boards.some((board) => board.id === row.boardId)) selectBoard(row.boardId)
    if (items.some((item) => item.id === row.itemId)) openItem(row.itemId)
  }

  const dateLine = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  const pulseCards: Array<{ key: PulseFilter; label: string; value: number; icon: typeof ListChecks; tone: string; toneClass: string }> = [
    { key: 'open', label: 'Open cards', value: reading.stats.openCards, icon: ListChecks, tone: 'text-indigo-600', toneClass: 'bg-slate-50' },
    { key: 'due', label: 'Due this week', value: reading.stats.dueThisWeek, icon: CalendarClock, tone: 'text-amber-700', toneClass: 'bg-home-cell-waiting' },
    { key: 'overdue', label: 'Overdue', value: reading.stats.overdue, icon: Clock, tone: 'text-rose-700', toneClass: 'bg-home-cell-blocked' },
    { key: 'blocked', label: 'Blocked', value: reading.stats.blocked, icon: CircleAlert, tone: 'text-rose-700', toneClass: 'bg-home-cell-blocked' },
  ]
  const countLabel = (n: number) => `${n} item${n === 1 ? '' : 's'}`
  const summary = pulseFilter
    ? `${PULSE_LABELS[pulseFilter]} · ${filteredAssigned.length} of ${countLabel(openAssigned.length)}`
    : `All issues · ${countLabel(defaultRows.length)}`

  return (
    <WorkspaceShell active="today">
      <div data-today-view className="mx-auto w-full max-w-[1160px] space-y-4 p-4">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div>
            <WorkspaceTitle kind="today" icon={<CalendarCheck size={15} />}>
              Today
            </WorkspaceTitle>
            <p className="ml-9 mt-0.5 text-meta text-slate-600">{dateLine}</p>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMyWork(true)}
              className="tap flex items-center gap-1.5 rounded-md border border-slate-300 bg-surface px-2.5 py-1 text-meta font-medium text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700"
            >
              <UserRound size={13} /> Open My work
            </button>
          </div>
        </header>

        <Panel title="Recent boards" icon={<History size={12} />}>
          {recents.length === 0 ? (
            <EmptyLine>Open a board and it will appear here for quick access.</EmptyLine>
          ) : (
            <div className="p-2">
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
                {recents.map((board) => (
                  <button
                    key={board.id}
                    type="button"
                    data-today-recent-board={board.id}
                    onClick={() => selectBoard(board.id)}
                    className="tap flex w-full items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 text-left transition hover:border-indigo-200 hover:bg-indigo-50"
                  >
                    <BoardKindBadge band={board.band} />
                    <span className="min-w-0 flex-1 truncate text-meta font-medium text-slate-700">{board.name}</span>
                    <ArrowUpRight size={12} className="shrink-0 text-slate-400" aria-hidden />
                  </button>
                ))}
              </div>
            </div>
          )}
        </Panel>

        <section aria-labelledby="today-my-work-title" className="overflow-hidden rounded-xl border border-slate-200 bg-surface shadow-sm">
          <div className="flex flex-wrap items-end gap-x-4 gap-y-2 px-4 py-3">
            <div>
              <h2 id="today-my-work-title" className="text-heading font-semibold text-slate-800">
                My work
              </h2>
              <p className="text-meta text-slate-600">Your assigned work across boards.</p>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              {signedIn ? (
                me ? (
                  <span className="hidden items-center gap-1.5 text-meta text-slate-600 sm:flex">
                    <PersonAvatar user={me} small /> {me.name}
                  </span>
                ) : null
              ) : (
                <label className="flex items-center gap-1.5 text-meta text-slate-600">
                  <span className="hidden sm:inline">Looking at</span>
                  <select
                    value={meUserId ?? ''}
                    onChange={(event) => setUser(event.target.value || undefined)}
                    aria-label="Whose work to show"
                    className="tap rounded-md border border-slate-300 bg-surface px-1.5 py-0.5 text-meta outline-none focus:ring-2 focus:ring-indigo-300"
                  >
                    <option value="">— no one picked —</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 border-b border-slate-100 p-3 sm:grid-cols-5">
            {/* Not a signal: every open assigned issue, and the way back from a filter. */}
            <button
              type="button"
              data-today-stat="all"
              aria-pressed={pulseFilter === null}
              title="Every open assigned issue"
              onClick={() => setPulseFilter(null)}
              className={cn(
                'col-span-2 flex min-w-0 flex-col items-start gap-1 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-left transition hover:border-slate-200 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-500 sm:col-span-1',
                pulseFilter === null && 'ring-2 ring-inset ring-slate-400',
              )}
            >
              <span className="flex items-center gap-1.5 text-micro font-semibold uppercase tracking-wide text-slate-600">
                <Inbox size={13} className="text-slate-500" /> All issues
              </span>
              <span className="font-mono text-title font-bold leading-none tabular-nums text-slate-800" data-today-stat-value>
                {defaultRows.length}
              </span>
            </button>
            {pulseCards.map((stat) => {
              const Icon = stat.icon
              const active = pulseFilter === stat.key
              return (
                <button
                  key={stat.key}
                  type="button"
                  data-today-stat={stat.key}
                  aria-pressed={active}
                  onClick={() => setPulseFilter((current) => (current === stat.key ? null : stat.key))}
                  title={`Show ${stat.label.toLowerCase()} in My work`}
                  className={cn(
                    'flex min-w-0 flex-col items-start gap-1 rounded-lg border border-slate-100 px-3 py-2 text-left transition hover:border-slate-200 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-500',
                    stat.toneClass,
                    active && 'ring-2 ring-inset ring-slate-400',
                  )}
                >
                  <span className="flex items-center gap-1.5 text-micro font-semibold uppercase tracking-wide text-slate-600">
                    <Icon size={13} className={stat.tone} /> {stat.label}
                  </span>
                  <span
                    className={cn(
                      'font-mono text-title font-bold leading-none tabular-nums',
                      stat.value === 0 ? 'text-slate-400' : 'text-slate-800',
                    )}
                    data-today-stat-value
                  >
                    {stat.value}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-slate-200 bg-slate-50 px-4 py-2">
            <span className="text-micro font-semibold uppercase tracking-wide text-slate-600">Items to review</span>
            <span
              className="text-meta text-slate-600"
              aria-live="polite"
              data-attention-summary
              {...(pulseFilter ? { 'data-today-my-filter': pulseFilter } : {})}
            >
              {summary}
            </span>
            {pulseFilter && (
              <button
                type="button"
                onClick={() => setPulseFilter(null)}
                className="tap ml-auto rounded-md border border-slate-300 bg-surface px-2 py-0.5 text-micro font-medium text-slate-600 transition hover:border-slate-400 hover:text-slate-900"
              >
                Clear filter
              </button>
            )}
          </div>

          {!meUserId ? (
            <div className="px-4 py-6 text-center text-meta text-slate-600">
              {signedIn
                ? 'This workspace has no person linked to your account yet.'
                : 'Choose whose work to show above, or open My work to pick a person.'}
            </div>
          ) : tableRows.length === 0 ? (
            <div className="px-4 py-6 text-center text-meta text-slate-600">
              {pulseFilter
                ? `No assigned work matches ${PULSE_LABELS[pulseFilter].toLowerCase()}.`
                : 'Nothing open is assigned right now.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100 text-micro uppercase tracking-wide text-slate-600">
                    <th scope="col" className="px-4 py-2 font-semibold">Item</th>
                    <th scope="col" className="w-24 px-4 py-2 font-semibold">Priority</th>
                    <th scope="col" className="px-4 py-2 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-2 font-semibold">Start</th>
                    <th scope="col" className="px-4 py-2 font-semibold">Due</th>
                    <th scope="col" className="px-4 py-2 font-semibold">Signals</th>
                    <th scope="col" className="w-16 px-2 py-2 font-semibold">
                      Open<span className="sr-only"> on board</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row) => {
                    const priority = row.item.priority ? PRIORITY_META[row.item.priority] : undefined
                    const PriorityIcon = priority?.icon
                    const signals = rowSignals(row, issueTypes)
                    return (
                      <tr
                        key={row.item.id}
                        data-today-item={row.item.id}
                        onClick={() => openDrawer(row.boardId, row.item.id)}
                        className="cursor-pointer border-b border-slate-100 transition last:border-0 hover:bg-slate-50"
                      >
                        <td className="max-w-[340px] px-4 py-2">
                          <TypeChip item={row.item} issueTypes={issueTypes} />
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              openDrawer(row.boardId, row.item.id)
                            }}
                            className="block max-w-full truncate text-left text-body font-semibold text-slate-800 hover:text-indigo-700 hover:underline"
                            title={row.item.title}
                          >
                            {row.item.title}
                          </button>
                          <div className="truncate text-micro text-slate-600">{row.boardName}</div>
                        </td>
                        <td className="w-24 px-4 py-2 text-meta">
                          {PriorityIcon && priority ? (
                            <span
                              data-priority={row.item.priority}
                              title={`Priority: ${priority.label.toLowerCase()}`}
                              className="inline-flex items-center gap-1 font-medium text-slate-700"
                            >
                              <PriorityIcon size={12} className={cn('shrink-0', priority.dot)} aria-hidden />
                              {priority.label}
                            </span>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2 align-top">
                          {row.stage ? (
                            <span
                              data-today-status={row.stage}
                              className={cn('inline-flex shrink-0 items-center whitespace-nowrap rounded-md px-1.5 py-0.5 text-micro font-bold', stageChip(row.stage))}
                            >
                              {row.cellName}
                            </span>
                          ) : (
                            <span className="text-meta text-slate-600">{row.cellName}</span>
                          )}
                        </td>
                        <td className="px-4 py-2">
                          <StartChip item={row.item} />
                        </td>
                        <td className="px-4 py-2">
                          <DueChip item={row.item} complete={row.isResolved} />
                        </td>
                        <td className="px-4 py-2">
                          <div className="flex flex-wrap items-center gap-1">
                            {signals.length === 0 ? (
                              <span className="text-meta text-slate-400">—</span>
                            ) : (
                              signals.map((signal) => (
                                <span
                                  key={signal.key}
                                  data-today-signal={signal.key}
                                  title={signal.why}
                                  className={cn(FLAG_BADGE_SHAPE, FLAG_BADGE[signal.tone])}
                                >
                                  {signal.label}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="w-16 px-2 py-2 text-center">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              openWork(row.boardId, row.item.id)
                            }}
                            title={`Open on ${row.boardName}`}
                            aria-label={`Open ${row.item.title} on ${row.boardName}`}
                            className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
                          >
                            <SquareArrowOutUpRight size={13} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Panel title="Watched cards" icon={<Bell size={12} />} count={watchedRows.length}>
              {watchedRows.length === 0 ? (
                <EmptyLine>Watch a card from its Overview panel.</EmptyLine>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] border-collapse text-left" data-today-watch-table>
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/80 text-micro uppercase tracking-wide text-slate-500">
                        <th scope="col" className="px-3 py-2 font-semibold">Card</th>
                        <th scope="col" className="px-3 py-2 font-semibold">Board</th>
                        <th scope="col" className="px-3 py-2 font-semibold">Column</th>
                        <th scope="col" className="px-3 py-2 font-semibold">Start</th>
                        <th scope="col" className="px-3 py-2 font-semibold">Due</th>
                        <th scope="col" className="px-3 py-2 text-right font-semibold">Following</th>
                      </tr>
                    </thead>
                    <tbody>
                      {watchedRows.map((row) => (
                        <tr key={row.id} data-today-watched-card={row.id} className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/60">
                          <td className="px-3 py-2">
                            {row.item ? (
                              <button
                                type="button"
                                onClick={() => openWork(row.boardId, row.item!.id)}
                                className="tap inline-flex max-w-[26rem] items-center gap-1.5 text-left"
                                title={`Open ${row.item.title}`}
                              >
                                <TypeChip item={row.item} issueTypes={issueTypes} />
                                <span className="min-w-0 truncate text-meta font-semibold text-slate-800 hover:text-indigo-700 hover:underline">
                                  {row.item.title}
                                </span>
                              </button>
                            ) : (
                              <span className="text-meta italic text-slate-500">Card no longer available</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-meta text-slate-600">{row.boardName ?? '—'}</td>
                          <td className="px-3 py-2 text-meta text-slate-600">{row.laneName ?? '—'}</td>
                          <td className="px-3 py-2 text-meta text-slate-600">
                            {row.item?.targetStartDate ? (
                              <span data-today-watched-start={row.item.targetStartDate}>Starts {dueDay(row.item.targetStartDate)}</span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-3 py-2">{row.item ? <DueChip item={row.item} complete={row.complete} /> : '—'}</td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              data-today-unwatch={row.id}
                              onClick={() => void toggleWatch(row.id)}
                              aria-label={`Stop watching ${row.item?.title ?? 'this card'}`}
                              className="tap inline-flex items-center gap-1 rounded-md border border-slate-300 bg-surface px-2 py-1 text-micro font-medium text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                            >
                              <BellOff size={12} /> Stop watching
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
          </div>

          <div className="space-y-3">
            <Panel title="Watched updates" icon={<Bell size={12} />} count={watchedUpdates.length}>
              {updates.length === 0 ? (
                <EmptyLine>Watch a card or initiative.</EmptyLine>
              ) : (
                <div>
                  {updates.map((row) => {
                    const actor = users.find((user) => user.id === row.actorId)
                    const actorName = actor?.name ?? row.actor?.trim() ?? 'Somebody'
                    return (
                      <button
                        key={row.id}
                        type="button"
                        data-today-watch-row={row.type}
                        onClick={() => openWatch(row)}
                        className="tap flex w-full items-start gap-2 border-b border-slate-100 px-3 py-2 text-left transition last:border-b-0 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-500"
                      >
                        <PersonAvatar
                          user={actor ?? { name: actorName }}
                          small
                          gone={Boolean(row.actorId && !actor)}
                          className="mt-0.5"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-meta leading-snug text-slate-700">{inboxSentence(row)}</span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-micro text-slate-500">
                            {inboxWhere(row) && <span>{inboxWhere(row)}</span>}
                            {inboxWhere(row) && <span aria-hidden>·</span>}
                            <span>{whenLabel(row.at)}</span>
                          </span>
                        </span>
                      </button>
                    )
                  })}
                  {watchedUpdates.length > updates.length && (
                    <p className="px-3 py-2 text-micro text-slate-500">
                      Showing the latest {updates.length} of {watchedUpdates.length}.
                    </p>
                  )}
                </div>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  )
}
