import { useEffect, useMemo, useState } from 'react'
import { CalendarRange, History, ListChecks } from 'lucide-react'
import {
  forecastInitiativeCapacity,
  forecastInitiativesWhen,
  initiativeTargetRisk,
  likelyInitiativeFinish,
  MIN_PLANNING_DELIVERED,
  nextQuarterEnd,
  planningBuckets,
  planningCommitments,
  planningDelivered,
  planningDeliveryByMonth,
  planningDeliveryStats,
  planningDeliveryTimes,
  planningForecastFinishCounts,
  planningFutureMonths,
  planningInitiatives,
  planningMonthDelivered,
  planningOpenSeries,
  planningRecords,
  planningTargetAt,
  planningTargetDate,
  planningTargetDemand,
  planningThroughput,
  planningWindowStart,
  type InitiativeFinish,
  type InitiativePlanRecord,
  type InitiativeTargetRisk,
  type PlanningRefusalReason,
} from '@/domain/initiativePlanning'
import type { PlanningSection } from '@/domain/planningSection'
import { initiativeCategoryById } from '@/domain/board'
import { histogram, MIN_SAMPLE, type StageMove } from '@/domain/metrics'
import { STAGE_LABELS } from '@/domain/lanes'
import { days, calendarDate, monthShort } from './metrics/format'
import { SEED_TODAY } from '@/domain/seed'
import { isDemoWorkspace } from '@/lib/demo'
import { fetchMovements, type BoardMove } from '@/lib/history'
import { chipColors, stageChip } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { RowList, RowListItem } from './RowList'
import { InfoTip } from './metrics/InfoTip'
import { PLANNING_WINDOWS, type PlanningWindow } from '@/domain/planningWindow'
import {
  CommitmentsDeliveriesChart,
  DeliveryTimeByMonthChart,
  InitiativeAgeChart,
  TargetTimelineChart,
} from './planning/PlanningCharts'

const DAY_MS = 86_400_000

/** A panel with the Flow view's quiet header, isolated so this lazy screen does not load Flow. */
function Panel({
  title,
  note,
  children,
  className,
  bodyClassName,
}: {
  title: string
  note?: string
  children: React.ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section
      data-panel={title}
      className={cn(
        'mb-3 rounded-lg border border-slate-300 bg-surface px-4 py-3 shadow-sm',
        className,
      )}
    >
      <div className="mb-2 flex flex-wrap items-center gap-x-1.5">
        <h2 className="text-meta font-bold uppercase tracking-wide text-slate-700">{title}</h2>
        {note && (
          <InfoTip
            label={`About ${title}`}
            triggerData={{ 'data-panel-info': title }}
            tipData={{ 'data-panel-note': title }}
          >
            <p>{note}</p>
          </InfoTip>
        )}
      </div>
      {bodyClassName ? <div className={bodyClassName}>{children}</div> : children}
    </section>
  )
}

const PANEL_ROW = 'mb-0 h-full w-full'

const RISK_META: Record<
  InitiativeTargetRisk,
  { label: string; short: string; dot: string; pill: string; bar: string }
> = {
  'on-track': {
    label: 'On track',
    short: 'On track',
    dot: 'bg-solid-emerald-500',
    pill: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    bar: 'bg-solid-emerald-500',
  },
  tight: {
    label: 'Tight',
    short: 'Tight',
    dot: 'bg-solid-amber-500',
    pill: 'bg-amber-50 text-amber-800 ring-amber-200',
    bar: 'bg-solid-amber-500',
  },
  'at-risk': {
    label: 'At risk',
    short: 'At risk',
    dot: 'bg-solid-rose-500',
    pill: 'bg-rose-50 text-rose-700 ring-rose-200',
    bar: 'bg-solid-rose-500',
  },
  'past-target': {
    label: 'Past target',
    short: 'Past target',
    dot: 'bg-solid-rose-700',
    pill: 'bg-rose-100 text-rose-900 ring-rose-300',
    bar: 'bg-solid-rose-700',
  },
  'no-target': {
    label: 'No target date',
    short: 'No target',
    dot: 'bg-slate-400',
    pill: 'bg-slate-100 text-slate-700 ring-slate-200',
    bar: 'bg-slate-400',
  },
  unassessed: {
    label: 'Not enough history',
    short: 'Unassessed',
    dot: 'bg-slate-300',
    pill: 'bg-slate-100 text-slate-600 ring-slate-200',
    bar: 'bg-slate-300',
  },
}

const RISK_ORDER: InitiativeTargetRisk[] = [
  'on-track',
  'tight',
  'at-risk',
  'past-target',
  'no-target',
  'unassessed',
]

const TARGET_STATUS = {
  target: 0,
  risk: 1,
  oldest: 2,
} as const

type OpenSort = keyof typeof TARGET_STATUS

const PLANNING_SECTION_TABS: { id: PlanningSection; label: string; Icon: typeof CalendarRange }[] = [
  { id: 'plan', label: 'Plan', Icon: CalendarRange },
  { id: 'open', label: 'Open initiatives', Icon: ListChecks },
  { id: 'history', label: 'History', Icon: History },
]

function plannedDateLabel(record: InitiativePlanRecord): string {
  const day = planningTargetDate(record)
  if (!day) return '—'
  return calendarDate(new Date(`${day}T12:00:00`).getTime())
}

function Stat({
  label,
  value,
  note,
  tone,
  hint,
}: {
  label: string
  value: string | number
  note?: string
  tone?: 'emerald'
  hint?: string
}) {
  return (
    <div data-planning-stat={label} title={hint} className="min-w-0">
      <div className="text-micro uppercase tracking-wide text-slate-600">{label}</div>
      <div
        data-planning-stat-value
        className={cn(
          'text-title font-semibold tabular-nums',
          tone === 'emerald' ? 'text-emerald-700' : 'text-slate-800',
        )}
      >
        {value}
      </div>
      {note && <div className="text-micro leading-tight text-slate-600">{note}</div>}
    </div>
  )
}

/** The same message for the two forecasts, naming the sample they refused on. */
function refusalText(reason: PlanningRefusalReason | 'past-date', delivered: number): string {
  if (reason === 'no-scope') return 'No open initiatives in this scope.'
  if (reason === 'past-date') return 'Choose a date after today.'
  if (reason === 'unknown-commitment') return 'Commitment is unknown for some open initiatives.'
  if (reason === 'no-history') return 'No initiatives delivered in this window.'
  return `Not enough history: ${delivered} delivered initiative${delivered === 1 ? '' : 's'}. Needs ${MIN_PLANNING_DELIVERED} delivered initiatives.`
}

function finishText(finish: InitiativeFinish): string {
  if (finish.state === 'uncommitted') return 'Not committed yet'
  if (finish.state === 'unknown') return 'Commitment unknown'
  if (finish.state === 'no-history') return 'No delivery sample'
  if (finish.state === 'past-p85') return `Past p85 (${calendarDate(finish.p85)})`
  if (finish.state === 'past-p50') return `Past p50 (${calendarDate(finish.p50)}) · 85% by ${calendarDate(finish.p85)}`
  return `Likely by ${calendarDate(finish.p50)} · 85% by ${calendarDate(finish.p85)}`
}

function periodWindowLabel(window: PlanningWindow): string {
  return window === 'all' ? 'all recorded history' : `the last ${window} months`
}

interface CategoryLookup {
  name: string
  color: string
}

/**
 * Initiative planning: historical delivery of a board's initiatives and Monte Carlo forecasts.
 *
 * The reading is deliberately lighter than Flow. Delivery is month-grained, history is the
 * board's own completed initiatives (archived included), and every forecast comes from the same
 * recorded move history — nothing is stored, estimated or written back to an item.
 */
export function PlanningView({ boardId }: { boardId: string }) {
  const boards = useStore((s) => s.boards)
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  const issueTypes = useStore((s) => s.issueTypes)
  const openItem = useStore((s) => s.openItem)
  const selectedItemId = useStore((s) => s.selectedItemId)
  const planningWindow = useStore((s) => s.planningWindow)
  const planningCategoryId = useStore((s) => s.planningCategoryId)
  const planningSection = useStore((s) => s.planningSection)
  const setPlanningWindow = useStore((s) => s.setPlanningWindow)
  const setPlanningCategory = useStore((s) => s.setPlanningCategory)
  const setPlanningSection = useStore((s) => s.setPlanningSection)
  const [scopeIds, setScopeIds] = useState<Set<string> | null>(null)
  const [showScopePicker, setShowScopePicker] = useState(false)
  const [openSort, setOpenSort] = useState<OpenSort>('target')

  const board = boards.find((candidate) => candidate.id === boardId)
  const graph = useMemo(
    () => ({ items, edges, links, placements, lanes }),
    [items, edges, links, placements, lanes],
  )

  /**
   * A static build and the demo read their own logs; an instance serves the workspace's moves so
   * leaves on other boards still carry their clocks. The same ask the Flow view makes, unscoped.
   */
  const [remoteMoves, setRemoteMoves] = useState<
    { moves: BoardMove[]; truncated: boolean } | null | undefined
  >(undefined)
  useEffect(() => {
    let live = true
    setRemoteMoves(undefined)
    void fetchMovements().then((answer) => {
      if (live) setRemoteMoves(answer ?? null)
    })
    return () => {
      live = false
    }
  }, [boardId])

  /**
   * Every move this browser knows, keyed by item. Undefined while an instance is answering;
   * otherwise local logs and the server's moves are merged by entry id so a move is read once.
   */
  const movesByItem = useMemo(() => {
    if (remoteMoves === undefined) return undefined
    const known = new Map<string, { itemId: string; id: string; at: number; move: StageMove }>()
    for (const item of items) {
      for (const entry of item.log ?? []) {
        if (entry.kind !== 'moved' || !entry.toStage) continue
        known.set(entry.id, {
          itemId: item.id,
          id: entry.id,
          at: entry.at,
          move: {
            at: entry.at,
            to: entry.toStage,
            ...(entry.fromStage ? { from: entry.fromStage } : {}),
            ...(entry.toLaneKind ? { kind: entry.toLaneKind } : {}),
          },
        })
      }
    }
    for (const move of remoteMoves?.moves ?? []) {
      known.set(move.id, {
        itemId: move.itemId,
        id: move.id,
        at: move.at,
        move: {
          at: move.at,
          to: move.toStage,
          ...(move.fromStage ? { from: move.fromStage } : {}),
          ...(move.toLaneKind ? { kind: move.toLaneKind } : {}),
        },
      })
    }
    const grouped = new Map<string, { at: number; id: string; move: StageMove }[]>()
    for (const entry of known.values()) {
      const list = grouped.get(entry.itemId)
      if (list) list.push({ at: entry.at, id: entry.id, move: entry.move })
      else grouped.set(entry.itemId, [{ at: entry.at, id: entry.id, move: entry.move }])
    }
    const out = new Map<string, StageMove[]>()
    for (const [id, entries] of grouped) {
      out.set(
        id,
        entries
          .sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
          .map((entry) => entry.move),
      )
    }
    return out
  }, [items, remoteMoves])

  const now = useMemo(
    () => (isDemoWorkspace({ boards, flows, lanes, items, placements }) ? SEED_TODAY : Date.now()),
    [boards, flows, lanes, items, placements],
  )

  const roots = useMemo(
    () => planningInitiatives(graph, boardId, issueTypes),
    [graph, boardId, issueTypes],
  )
  const allRecords = useMemo(
    () => planningRecords(roots, graph, boardId, movesByItem),
    [roots, graph, boardId, movesByItem],
  )

  const categoryLookup = useMemo(() => {
    const map = new Map<string, CategoryLookup>()
    for (const record of allRecords) {
      const key = record.categoryId ?? ''
      if (map.has(key)) continue
      const category = record.categoryId ? initiativeCategoryById(boards, record.categoryId) : undefined
      map.set(key, {
        name: category?.name ?? (key ? 'Initiative' : 'No category'),
        color: category?.color ?? '#94a3b8',
      })
    }
    return map
  }, [allRecords, boards])

  const categoryOptions = useMemo(
    () => [...categoryLookup.entries()].filter(([id]) => id !== '').map(([id, meta]) => ({ id, ...meta })),
    [categoryLookup],
  )
  // A category from another board or a deleted vocabulary is not a filter this board can apply.
  useEffect(() => {
    if (planningCategoryId && !categoryOptions.some((category) => category.id === planningCategoryId)) {
      setPlanningCategory(null)
    }
  }, [planningCategoryId, categoryOptions, setPlanningCategory])
  const selectedCategoryId = categoryOptions.some((category) => category.id === planningCategoryId) ? planningCategoryId : null

  const scoped = useMemo(
    () => (selectedCategoryId ? allRecords.filter((record) => record.categoryId === selectedCategoryId) : allRecords),
    [allRecords, selectedCategoryId],
  )

  const since = planningWindowStart(planningWindow, now)
  const buckets = planningBuckets(planningWindow, scoped, now)
  const delivered = planningDelivered(scoped, since)
  const delivery = planningDeliveryStats(scoped, since)
  const deliveryTimes = planningDeliveryTimes(scoped, since)
  const throughput = planningThroughput(scoped, buckets)
  const deliveredTotal = throughput.reduce((sum, count) => sum + count, 0)
  const busiest = Math.max(1, ...throughput)

  const openRecords = scoped.filter((record) => !record.archived && record.stage !== 'done')
  const committedOpen = openRecords.filter((record) => record.stage !== 'backlog')
  const oldestOpen = committedOpen.reduce<{ record: InitiativePlanRecord; age: number } | undefined>(
    (oldest, record) => {
      const age = Math.max(0, (now - record.createdAt) / DAY_MS)
      return !oldest || age > oldest.age ? { record, age } : oldest
    },
    undefined,
  )

  const selectedOpen =
    scopeIds === null ? committedOpen : committedOpen.filter((record) => scopeIds.has(record.id))
  const remaining = selectedOpen.length
  const scopeName = selectedCategoryId
    ? `${categoryLookup.get(selectedCategoryId)?.name ?? 'the selected category'} initiatives`
    : 'this board’s initiatives'

  const [planDate, setPlanDate] = useState(() => nextQuarterEnd(now))
  const [plannedDraft, setPlannedDraft] = useState('')
  const plannedNumber = Math.max(
    0,
    Math.floor(Number(plannedDraft) || Math.max(1, remaining)),
  )
  const planDateAt = new Date(`${planDate}T12:00:00`).getTime()
  const whenForecast = forecastInitiativesWhen(selectedOpen, deliveryTimes, now)
  const capacityForecast = forecastInitiativeCapacity(selectedOpen, deliveryTimes, now, planDateAt, {
    planned: plannedNumber,
  })
  const futureMonths = planningFutureMonths(now, 6)
  const futureDemand = planningTargetDemand(committedOpen, futureMonths)
  const futureForecastFinish = whenForecast.ok
    ? planningForecastFinishCounts(whenForecast.outcomes, futureMonths)
    : []
  const unscheduledOpen = committedOpen.filter((record) => !planningTargetDate(record)).length
  const commitments = planningCommitments(scoped, buckets)
  const openSeries = planningOpenSeries(scoped, buckets)
  const historicalOpenAverage =
    openSeries.length === 0 ? 0 : openSeries.reduce((sum, count) => sum + count, 0) / openSeries.length
  const deliveryByMonth = planningDeliveryByMonth(scoped, buckets)
  const forecastOutcomeFor = (record: InitiativePlanRecord) =>
    whenForecast.ok ? whenForecast.outcomes.find((outcome) => outcome.id === record.id) : undefined
  const riskFor = (record: InitiativePlanRecord) => initiativeTargetRisk(record, delivery, now)
  const riskCounts = new Map<InitiativeTargetRisk, number>()
  for (const record of committedOpen) {
    const risk = riskFor(record)
    riskCounts.set(risk, (riskCounts.get(risk) ?? 0) + 1)
  }
  const riskRank = (risk: InitiativeTargetRisk) => RISK_ORDER.indexOf(risk)
  const sortedOpenRecords = [...openRecords].sort((a, b) => {
    if (openSort === 'oldest') return a.createdAt - b.createdAt || a.title.localeCompare(b.title)
    if (openSort === 'risk') {
      return (
        riskRank(riskFor(a)) - riskRank(riskFor(b)) ||
        (planningTargetAt(a) ?? Number.POSITIVE_INFINITY) -
          (planningTargetAt(b) ?? Number.POSITIVE_INFINITY) ||
        a.title.localeCompare(b.title)
      )
    }
    return (
      (planningTargetAt(a) ?? Number.POSITIVE_INFINITY) -
        (planningTargetAt(b) ?? Number.POSITIVE_INFINITY) ||
      a.title.localeCompare(b.title)
    )
  })
  const pastP85Open = committedOpen.filter((record) => {
    const finish = likelyInitiativeFinish(record, delivery, now)
    return finish.state === 'past-p85' || finish.state === 'past-p50'
  }).length
  const planningGaps = [
    { id: 'no-target', text: `${unscheduledOpen} open initiative${unscheduledOpen === 1 ? '' : 's'} with no target date`, count: unscheduledOpen, tone: 'slate' },
    { id: 'no-work', text: `${openRecords.filter((record) => record.leaves === 0).length} open initiative${openRecords.filter((record) => record.leaves === 0).length === 1 ? '' : 's'} with no work below`, count: openRecords.filter((record) => record.leaves === 0).length, tone: 'amber' },
    { id: 'no-commitment', text: `${openRecords.filter((record) => !record.commitmentKnown).length} with commitment unknown`, count: openRecords.filter((record) => !record.commitmentKnown).length, tone: 'amber' },
    { id: 'past-p85', text: `${pastP85Open} open initiative${pastP85Open === 1 ? '' : 's'} past the p85 reference`, count: pastP85Open, tone: 'rose' },
  ].filter((gap) => gap.count > 0)
  const categoryFor = (categoryId: string | undefined) =>
    categoryLookup.get(categoryId ?? '') ?? { name: 'No category', color: '#94a3b8' }

  const periodCategories = useMemo(
    () =>
      buckets.map((boundary) => {
        const counts = new Map<string, number>()
        for (const record of planningMonthDelivered(scoped, boundary)) {
          const key = record.categoryId ?? ''
          counts.set(key, (counts.get(key) ?? 0) + 1)
        }
        return counts
      }),
    [buckets, scoped],
  )
  const deliveredCategories = useMemo(
    () => [...new Set(delivered.map((record) => record.categoryId ?? ''))],
    [delivered],
  )

  const deliveryHistogram = histogram(deliveryTimes, 7, 182)
  const tallestHistogram = Math.max(1, ...deliveryHistogram.map((bucket) => bucket.count))

  const historyLine =
    movesByItem === undefined
      ? 'Loading move history…'
      : remoteMoves?.truncated
        ? 'Move history is truncated; older commitment dates may be missing.'
        : `${delivered.length} delivered in ${periodWindowLabel(planningWindow)} · archived delivered initiatives stay in the sample.`

  const categoryChip = (categoryId: string | undefined) => {
    if (!categoryId) return null
    const category = initiativeCategoryById(boards, categoryId)
    if (!category) return null
    const colors = chipColors(category.color)
    return (
      <span
        data-initiative-category={category.id}
        className="rounded-md px-1 py-px text-micro font-bold uppercase tracking-wide"
        style={{ backgroundColor: colors.background, color: colors.color }}
      >
        {category.name}
      </span>
    )
  }

  const likelyFinish = (record: InitiativePlanRecord) => likelyInitiativeFinish(record, delivery, now)

  return (
    <div data-planning-view className="flex h-full min-h-0 flex-col overflow-auto bg-ground p-4">
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-3 rounded-lg border border-slate-300 bg-surface shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-4 pt-3">
            <div className="min-w-0">
              <h2 className="flex items-center gap-1 text-micro font-bold uppercase tracking-wide text-slate-500">
                <CalendarRange size={12} /> Planning
              </h2>
              <div className="text-heading font-semibold text-slate-900">{board?.name ?? 'Board'}</div>
              <div className="mt-0.5 text-micro text-slate-500">
                Initiative delivery history and forecasts, read from the work below each initiative.
              </div>
              <div data-planning-history className="mt-1 text-micro text-slate-500">
                {historyLine}
              </div>
            </div>

            <div
              data-planning-stats
              className="ml-auto grid w-full min-w-0 shrink grid-cols-2 gap-x-6 gap-y-2 rounded-lg bg-slate-50/80 px-4 py-2 ring-1 ring-slate-200/70 sm:w-auto sm:basis-[36rem] sm:grid-cols-4"
            >
              <Stat
                label="Open"
                value={committedOpen.length}
                note="committed, not done"
                hint="Initiatives in Committed or In Progress that are not archived."
              />
              <Stat
                label="Delivered"
                value={delivered.length}
                tone="emerald"
                note={periodWindowLabel(planningWindow)}
                hint="Initiatives completed in the selected window, archived delivered ones included."
              />
              <Stat
                label="Delivery time"
                value={days(delivery.p50)}
                note={`p85 ${days(delivery.p85)} · p95 ${days(delivery.p95)} · ${delivery.n} initiative${
                  delivery.n === 1 ? '' : 's'
                }${delivery.n > 0 && delivery.n < MIN_SAMPLE ? ' · thin sample' : ''}`}
                hint="Commitment (first work below enters a delivery flow's Committed stage) to delivery (every leaf done)."
              />
              <Stat
                label="Oldest open"
                value={oldestOpen ? days(oldestOpen.age) : '—'}
                note={oldestOpen ? 'since created' : 'none committed'}
                hint={oldestOpen ? oldestOpen.record.title : 'No committed open initiative.'}
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 px-4 py-2">
            <label className="flex items-center gap-1.5 text-meta text-slate-600">
              Range
              <select
                aria-label="Range"
                value={String(planningWindow)}
                onChange={(event) =>
                  setPlanningWindow(
                    event.target.value === 'all'
                      ? 'all'
                      : (Number(event.target.value) as PlanningWindow),
                  )
                }
                className="tap rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-meta text-slate-700 outline-none focus:ring-2 focus:ring-indigo-300"
              >
                {PLANNING_WINDOWS.map((months) => (
                  <option key={months} value={months}>
                    {months} months
                  </option>
                ))}
                <option value="all">All history</option>
              </select>
            </label>
            {categoryOptions.length > 1 && (
              <label className="flex items-center gap-1.5 text-meta text-slate-600">
                Initiative category
                <select
                  aria-label="Initiative category"
                  value={selectedCategoryId ?? ''}
                  onChange={(event) => setPlanningCategory(event.target.value || null)}
                  className="tap rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-meta text-slate-700 outline-none focus:ring-2 focus:ring-indigo-300"
                >
                  <option value="">All initiative categories</option>
                  {categoryOptions.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="ml-auto flex items-center gap-3">
              <span className="text-micro text-slate-500">
                History: {periodWindowLabel(planningWindow)} ·{' '}
                {committedOpen.length === 0 ? 'no open scope' : `${committedOpen.length} open in scope`}.
              </span>
              <InfoTip
                label="How initiative delivery is measured"
                buttonText="Definitions"
                triggerData={{ 'data-planning-definitions': '' }}
                tipData={{ 'data-planning-glossary': '' }}
              >
                <p className="mb-2 text-slate-600">
                  One clock for commitment and one for delivery; no estimate or size is stored.
                </p>
                <dl className="space-y-2 text-slate-600">
                  <div>
                    <dt className="font-semibold text-slate-800">Committed</dt>
                    <dd>The first time any leaf below the initiative enters a delivery flow's Committed stage.</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-800">Delivered</dt>
                    <dd>When every leaf below it is Done; archived completed initiatives still count.</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-800">Delivery time</dt>
                    <dd>Committed → delivered, in days.</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-800">Forecasts</dt>
                    <dd>
                      Monte Carlo over the delivery times of initiatives completed in this window. Each open
                      initiative samples a remaining delivery time, conditioned on its elapsed time since
                      commitment.
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-800">Target date</dt>
                    <dd>An initiative's target end date, falling back to its due date. Risk compares it with the window's p50/p85 delivery time.</dd>
                  </div>
                </dl>
              </InfoTip>
            </div>
          </div>
        </div>

        <div
          data-planning-sections
          role="group"
          aria-label="Planning sections"
          className="mb-3 flex flex-wrap gap-1 rounded-lg border border-slate-300 bg-surface p-1 shadow-sm"
        >
          {PLANNING_SECTION_TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              data-planning-section-tab={id}
              aria-pressed={planningSection === id}
              onClick={() => setPlanningSection(id)}
              className={cn(
                'tap flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-meta font-semibold transition',
                planningSection === id
                  ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
              )}
            >
              <Icon size={14} aria-hidden />
              {label}
            </button>
          ))}
        </div>

        {planningSection === 'plan' && (
          <div data-planning-section="plan">
            <Panel
              title="Forecast"
              note="Monte Carlo over the delivery times of initiatives completed in this window. Each open initiative samples a remaining delivery time from that sample, conditioned on elapsed time since commitment; scope stays fixed and dependencies are not modelled."
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <div className="text-micro font-semibold uppercase tracking-wide text-slate-600">
                    Forecast scope
                  </div>
                  <InfoTip label="About forecast scope">
                    <p>
                      The forecast counts the committed delivery initiatives selected in {scopeName}. Discovery
                      options are not part of delivery planning.
                    </p>
                  </InfoTip>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-micro text-slate-600">
                  <span data-planning-scope-summary>
                    {remaining} of {committedOpen.length} open in {scopeName} · {periodWindowLabel(planningWindow)}
                  </span>
                  <button
                    type="button"
                    data-planning-scope-toggle
                    onClick={() => setShowScopePicker((current) => !current)}
                    className="tap rounded-md border border-slate-200 bg-surface px-2 py-1 text-micro font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
                  >
                    {showScopePicker ? 'Hide scope' : 'Change scope'}
                  </button>
                </div>
              </div>

              {showScopePicker && (
                <div
                  data-planning-scope-picker
                  className="mb-3 rounded-lg border border-slate-200 bg-surface p-2"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-micro text-slate-600">
                    <span className="font-semibold uppercase tracking-wide text-slate-600">
                      Choose initiatives for the forecast
                    </span>
                    <span className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setScopeIds(null)}
                        className="tap rounded-md border border-slate-200 px-2 py-1 text-micro font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Select all
                      </button>
                      <button
                        type="button"
                        onClick={() => setScopeIds(new Set())}
                        className="tap rounded-md border border-slate-200 px-2 py-1 text-micro font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowScopePicker(false)}
                        className="tap rounded-md bg-solid-indigo-600 px-2 py-1 text-micro font-semibold text-white"
                      >
                        Done
                      </button>
                    </span>
                  </div>
                  {committedOpen.length === 0 ? (
                    <p className="px-1 py-1 text-micro text-slate-500">No committed open initiatives in this scope.</p>
                  ) : (
                    <div className="grid max-h-48 gap-1 overflow-y-auto pr-1 sm:grid-cols-2">
                      {committedOpen.map((record) => {
                        const checked = selectedOpen.some((candidate) => candidate.id === record.id)
                        return (
                          <label
                            key={record.id}
                            className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-meta text-slate-700 hover:bg-slate-50"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                setScopeIds((current) => {
                                  const next = new Set(current ?? committedOpen.map((entry) => entry.id))
                                  if (next.has(record.id)) next.delete(record.id)
                                  else next.add(record.id)
                                  return next
                                })
                              }}
                              className="accent-indigo-600"
                            />
                            <span className="truncate">{record.title}</span>
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="grid gap-3 lg:grid-cols-2">
                <section
                  data-planning-when
                  className="rounded-lg border border-slate-200 bg-slate-50/60 p-3"
                >
                  <div className="flex items-center gap-1.5">
                    <div className="text-micro font-semibold uppercase tracking-wide text-slate-600">
                      When these initiatives are done
                    </div>
                    {whenForecast.ok && (
                      <InfoTip
                        label="About when these initiatives are done"
                        triggerData={{ 'data-planning-when-info': '' }}
                        tipData={{ 'data-planning-when-note': '' }}
                      >
                        <p>
                          {whenForecast.trials.toLocaleString()} trials over{' '}
                          {whenForecast.sampledDeliveries} delivered initiative
                          {whenForecast.sampledDeliveries === 1 ? '' : 's'} in{' '}
                          {periodWindowLabel(planningWindow)}. Durations are sampled from that history and
                          conditioned on elapsed time; scope stays fixed and dependencies are not modelled.
                        </p>
                      </InfoTip>
                    )}
                  </div>
                  <div data-planning-when-scope className="mt-0.5 text-micro text-slate-500">
                    {remaining} open initiative{remaining === 1 ? '' : 's'} in {scopeName} ·{' '}
                    {periodWindowLabel(planningWindow)}
                  </div>
                  <div
                    data-planning-when-date={whenForecast.ok ? 'p85' : undefined}
                    className="mt-2 text-heading font-semibold tabular-nums text-slate-900"
                  >
                    {whenForecast.ok ? calendarDate(whenForecast.dates.p85) : '—'}
                  </div>
                  {whenForecast.ok ? (
                    <div className="mt-1 flex flex-wrap gap-x-3 text-micro text-slate-600">
                      <span>
                        50% <span data-planning-when-date="p50">{calendarDate(whenForecast.dates.p50)}</span>
                      </span>
                      <span>
                        95% <span data-planning-when-date="p95">{calendarDate(whenForecast.dates.p95)}</span>
                      </span>
                    </div>
                  ) : (
                    <p data-planning-when-refusal className="mt-1 text-micro text-slate-600">
                      {refusalText(whenForecast.reason, whenForecast.sampledDeliveries)}
                    </p>
                  )}
                </section>

                <section
                  data-planning-capacity
                  className="rounded-lg border border-slate-200 bg-slate-50/60 p-3"
                >
                  <div className="flex items-center gap-1.5">
                    <div className="text-micro font-semibold uppercase tracking-wide text-slate-600">
                      How many can we deliver by a date
                    </div>
                    {capacityForecast.ok && (
                      <InfoTip
                        label="About how many can we deliver by a date"
                        triggerData={{ 'data-planning-capacity-info': '' }}
                        tipData={{ 'data-planning-capacity-note': '' }}
                      >
                        <p>
                          {capacityForecast.trials.toLocaleString()} trials over{' '}
                          {capacityForecast.sampledDeliveries} delivered initiative
                          {capacityForecast.sampledDeliveries === 1 ? '' : 's'} in{' '}
                          {periodWindowLabel(planningWindow)}; average {capacityForecast.mean.toFixed(1)} by then.
                          Scope stays fixed and dependencies are not modelled.
                        </p>
                      </InfoTip>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-micro text-slate-600">
                    <label className="flex items-center gap-1.5">
                      <span>By</span>
                      <input
                        type="date"
                        aria-label="Plan by date"
                        value={planDate}
                        onChange={(event) => setPlanDate(event.target.value)}
                        className="tap rounded-md border border-slate-200 bg-surface px-1 py-0.5 text-micro text-slate-700 outline-none focus:ring-2 focus:ring-indigo-300"
                      />
                    </label>
                    <span>planning at least</span>
                    <input
                      type="number"
                      aria-label="Planned initiatives"
                      min={0}
                      step={1}
                      value={plannedDraft}
                      placeholder={String(Math.max(1, remaining))}
                      onChange={(event) => setPlannedDraft(event.target.value)}
                      className="tap w-14 rounded-md border border-slate-200 bg-surface px-1 py-0.5 text-micro text-slate-700 outline-none focus:ring-2 focus:ring-indigo-300 pointer-coarse:w-16"
                    />
                    <span>initiative{plannedNumber === 1 ? '' : 's'}.</span>
                  </div>
                  {capacityForecast.ok ? (
                    <>
                      <div className="mt-2 text-heading font-semibold tabular-nums text-slate-900">
                        At least {capacityForecast.atLeastCount.p85}{' '}
                        {capacityForecast.atLeastCount.p85 === 1 ? 'initiative' : 'initiatives'}
                      </div>
                      <div className="mt-0.5 text-micro text-slate-600">
                        85% confidence by {calendarDate(planDateAt)} · 50% confidence{' '}
                        <span data-planning-capacity-at="p50">{capacityForecast.atLeastCount.p50}</span> · 95% confidence{' '}
                        <span data-planning-capacity-at="p95">{capacityForecast.atLeastCount.p95}</span>
                      </div>
                      <div data-planning-capacity-share className="mt-1.5 text-meta font-semibold tabular-nums text-slate-800">
                        {Math.round(capacityForecast.share * 100)}% chance of delivering at least {capacityForecast.planned}
                      </div>
                    </>
                  ) : (
                    <p data-planning-capacity-refusal className="mt-2 text-micro text-slate-600">
                      {refusalText(capacityForecast.reason, capacityForecast.sampledDeliveries)}
                    </p>
                  )}
                </section>
              </div>

              <div
                data-planning-capacity-context
                className={cn(
                  'mt-3 rounded-md px-2.5 py-1.5 text-micro',
                  committedOpen.length > Math.ceil(historicalOpenAverage * 1.25) && historicalOpenAverage > 0
                    ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200'
                    : 'bg-slate-50/70 text-slate-600',
                )}
              >
                {committedOpen.length} open now · history averaged {historicalOpenAverage.toFixed(1)} open per month.
                Independent delivery-time forecasts assume parallel capacity similar to that history.
              </div>
            </Panel>

            <Panel
              title="Target timeline"
              note="The next six calendar months. The indigo bar counts committed open initiatives by target end (else due) month; the emerald bar counts their forecast p85 finishes in that month. Months beyond this horizon and unscheduled initiatives are outside the bars."
            >
              <TargetTimelineChart
                buckets={futureMonths}
                targetDemand={futureDemand}
                forecastFinish={futureForecastFinish}
                forecastOk={whenForecast.ok}
              />
              <div data-planning-unscheduled className="mt-2 text-micro text-slate-500">
                {committedOpen.length} committed open initiative{committedOpen.length === 1 ? '' : 's'} ·{' '}
                {committedOpen.length - unscheduledOpen} with a target date · {unscheduledOpen} unscheduled
              </div>
            </Panel>

            <div className="mb-3 grid gap-3 lg:grid-cols-12">
              <div className="flex min-w-0 lg:col-span-7">
                <Panel
                  title="Target-date risk"
                  note="Each committed open initiative's target end (else due) date against the window's p50/p85 delivery time: after p85 is on track, between p50 and p85 tight, before p50 at risk; a target already gone is past target."
                  className={PANEL_ROW}
                  bodyClassName="flex h-full flex-col"
                >
                  <div data-planning-risk-bar className="mb-3 flex h-2 overflow-hidden rounded-full bg-slate-100">
                    {RISK_ORDER.map((status) => {
                      const count = riskCounts.get(status) ?? 0
                      if (count === 0 || committedOpen.length === 0) return null
                      return (
                        <span
                          key={status}
                          className={RISK_META[status].bar}
                          style={{ width: `${(count / committedOpen.length) * 100}%` }}
                          title={`${RISK_META[status].label}: ${count}`}
                        />
                      )
                    })}
                  </div>
                  <div className="space-y-1.5">
                    {RISK_ORDER.filter(
                      (status) => status !== 'unassessed' || (riskCounts.get(status) ?? 0) > 0,
                    ).map((status) => {
                      const meta = RISK_META[status]
                      const count = riskCounts.get(status) ?? 0
                      return (
                        <div
                          key={status}
                          data-planning-risk={status}
                          className="flex items-center gap-2 rounded-md px-1 py-1 text-meta text-slate-700"
                        >
                          <span className={cn('h-2 w-2 shrink-0 rounded-full', meta.dot)} />
                          <span className="min-w-0 flex-1">{meta.label}</span>
                          <span
                            data-planning-risk-count={count}
                            className="rounded-md bg-slate-100 px-1.5 py-px text-micro font-semibold tabular-nums text-slate-700"
                          >
                            {count}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                  <div className="mt-auto pt-2 text-micro text-slate-600">
                    Based on target dates and historical delivery p50/p85.
                  </div>
                </Panel>
              </div>
              <div className="flex min-w-0 lg:col-span-5">
                <Panel
                  title="Planning gaps"
                  note="Open initiatives that need a planning fix before they can be forecast or tracked."
                  className={PANEL_ROW}
                  bodyClassName="flex h-full flex-col"
                >
                  {planningGaps.length === 0 ? (
                    <p data-planning-gaps-empty className="text-meta text-slate-600">
                      No planning gaps in this scope.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {planningGaps.map((gap) => (
                        <div
                          key={gap.id}
                          data-planning-gap={gap.id}
                          className="flex items-center gap-2 rounded-md border border-slate-100 bg-slate-50/60 px-2 py-1.5 text-meta text-slate-700"
                        >
                          <span
                            className={cn(
                              'h-2 w-2 shrink-0 rounded-full',
                              gap.tone === 'rose'
                                ? 'bg-solid-rose-500'
                                : gap.tone === 'amber'
                                  ? 'bg-solid-amber-500'
                                  : 'bg-slate-300',
                            )}
                          />
                          <span className="min-w-0 flex-1">{gap.text}</span>
                          <span className="text-micro tabular-nums text-slate-500">{gap.count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </Panel>
              </div>
            </div>
          </div>
        )}

        {planningSection === 'open' && (
          <div data-planning-section="open">
            <Panel
              title="Open initiatives"
              note="Open initiatives in this scope. Target and likely finish compare the initiative's target date with the window's p50/p85 delivery reference."
            >
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <span className="text-micro text-slate-500">
                  {openRecords.length} open initiative{openRecords.length === 1 ? '' : 's'}
                </span>
                <label className="flex items-center gap-1.5 text-micro text-slate-600">
                  Sort
                  <select
                    aria-label="Sort open initiatives"
                    value={openSort}
                    onChange={(event) => setOpenSort(event.target.value as OpenSort)}
                    className="tap rounded-md border border-slate-200 bg-surface px-1.5 py-0.5 text-micro text-slate-700 outline-none focus:ring-2 focus:ring-indigo-300"
                  >
                    <option value="target">Target date</option>
                    <option value="risk">Risk</option>
                    <option value="oldest">Oldest open</option>
                  </select>
                </label>
              </div>
              {openRecords.length === 0 ? (
                <p data-planning-open-empty className="text-meta text-slate-600">
                  No open initiatives in this scope.
                </p>
              ) : (
                <div data-planning-open-list className="overflow-hidden">
                  <div className="hidden border-b border-slate-200 bg-slate-50/70 px-2 pb-1.5 pt-1 text-micro font-semibold uppercase tracking-wide text-slate-500 lg:grid lg:grid-cols-[minmax(0,2fr)_6.5rem_minmax(0,1.1fr)_7rem_minmax(0,1.2fr)_7.5rem] lg:items-center lg:gap-3">
                    <span>Initiative</span>
                    <span>Stage</span>
                    <span>Progress</span>
                    <span>Target date</span>
                    <span>Forecast finish</span>
                    <span className="text-right">Status</span>
                  </div>
                  {sortedOpenRecords.map((record) => {
                    const finish = likelyFinish(record)
                    const forecast = forecastOutcomeFor(record)
                    const risk = riskFor(record)
                    const meta = RISK_META[risk]
                    const past =
                      finish.state === 'past-p85' ||
                      finish.state === 'past-p50' ||
                      Boolean(forecast?.pastHistory)
                    return (
                      <button
                        key={record.id}
                        type="button"
                        data-planning-open-row={record.id}
                        onClick={() => openItem(record.id)}
                        className="grid w-full grid-cols-1 gap-2 border-b border-slate-100 px-2 py-2.5 text-left transition last:border-0 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 lg:grid-cols-[minmax(0,2fr)_6.5rem_minmax(0,1.1fr)_7rem_minmax(0,1.2fr)_7.5rem] lg:items-center lg:gap-3"
                      >
                        <span className="min-w-0">
                          <span
                            data-row-title
                            className="block truncate text-body font-semibold text-slate-800 transition hover:text-indigo-700"
                          >
                            {record.title}
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                            {categoryChip(record.categoryId)}
                            <span className="text-micro text-slate-500">
                              {categoryFor(record.categoryId).name}
                            </span>
                          </span>
                        </span>
                        <span className="flex items-center gap-1.5 lg:block">
                          <span
                            data-status-level={record.stage}
                            className={cn(
                              'inline-flex rounded-md px-1.5 py-0.5 text-micro font-bold',
                              stageChip(record.stage),
                            )}
                          >
                            {STAGE_LABELS[record.stage]}
                          </span>
                        </span>
                        <span data-planning-open-progress>
                          {record.leaves > 0 ? (
                            <>
                              <span className="block text-micro tabular-nums text-slate-600">
                                {record.done} of {record.leaves} done · {record.percent}%
                              </span>
                              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-200" aria-hidden>
                                <span
                                  className="block h-full rounded-full bg-solid-emerald-500"
                                  style={{ width: `${record.percent}%` }}
                                />
                              </span>
                            </>
                          ) : (
                            <span className="text-micro text-slate-500">No work below it yet</span>
                          )}
                        </span>
                        <span data-planning-target-date className="text-meta tabular-nums text-slate-700">
                          {plannedDateLabel(record)}
                        </span>
                        <span
                          data-planning-likely-finish={finish.state}
                          data-planning-forecast-outcome={forecast ? '' : undefined}
                          className={cn(
                            'text-micro leading-tight tabular-nums',
                            past ? 'font-semibold text-rose-700' : 'text-slate-600',
                          )}
                        >
                          {forecast?.dates.p50 !== undefined
                            ? `p50 ${calendarDate(forecast.dates.p50)} · 85% ${calendarDate(forecast.dates.p85)}`
                            : finishText(finish)}
                        </span>
                        <span className="flex flex-col items-start gap-0.5 lg:items-end">
                          <span
                            data-planning-risk-status={risk}
                            className={cn(
                              'inline-flex rounded-md px-1.5 py-0.5 text-micro font-bold ring-1',
                              meta.pill,
                            )}
                          >
                            {meta.short}
                          </span>
                          {forecast?.chanceByTarget !== undefined && (
                            <span data-planning-chance className="text-micro tabular-nums text-slate-500">
                              {Math.round(forecast.chanceByTarget * 100)}% by target
                            </span>
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </Panel>

            <div className="mb-3 grid gap-3 lg:grid-cols-12">
              <div className="flex min-w-0 lg:col-span-6">
                <Panel
                  title="Initiative age by stage"
                  note="Open Committed and In Progress initiatives, aged from commitment. The bands and lines are the window's delivery p50/p85 in days."
                  className={PANEL_ROW}
                  bodyClassName="flex h-full flex-col"
                >
                  <InitiativeAgeChart
                    records={committedOpen}
                    delivery={delivery}
                    now={now}
                    categoryFor={categoryFor}
                    openItem={openItem}
                  />
                </Panel>
              </div>
              <div className="flex min-w-0 lg:col-span-6">
                <Panel
                  title="Commitments vs deliveries"
                  note="Per calendar month in the window: commitments started against initiatives delivered, with the open WIP line. Net above the line means deliveries outpaced commitments."
                  className={PANEL_ROW}
                  bodyClassName="flex h-full flex-col"
                >
                  <CommitmentsDeliveriesChart
                    buckets={buckets}
                    commitments={commitments}
                    deliveries={throughput}
                    openSeries={openSeries}
                    openNow={committedOpen.length}
                  />
                </Panel>
              </div>
            </div>
          </div>
        )}

        {planningSection === 'history' && (
          <div data-planning-section="history">
            <Panel
              title="Delivery throughput"
              note={`Completed initiatives in each calendar month; archived delivered work is included. ${deliveredTotal} delivered across ${throughput.length} month${throughput.length === 1 ? '' : 's'}; the busiest month had ${Math.max(...throughput, 0)}.`}
            >
              {deliveredTotal === 0 ? (
                <p data-planning-throughput-empty className="text-meta text-slate-600">
                  No initiatives were completed in this window.
                </p>
              ) : (
                <div data-planning-throughput>
                  <div className="relative">
                    <div className="flex gap-1.5 text-center text-micro font-bold tabular-nums text-slate-600">
                      {throughput.map((count, index) => (
                        <div key={buckets[index]} className="min-w-0 flex-1">
                          {count}
                        </div>
                      ))}
                    </div>
                    <div className="relative mt-1 h-24">
                      <div className="flex h-full items-end gap-1.5">
                        {throughput.map((count, index) => {
                          const categories = [...periodCategories[index].entries()]
                          return (
                            <div
                              key={buckets[index]}
                              data-planning-month={buckets[index]}
                              className="flex h-full min-w-0 flex-1 flex-col justify-end"
                            >
                              <div
                                className="flex w-full flex-col-reverse overflow-hidden rounded-sm"
                                style={{ height: `${Math.max(3, (count / busiest) * 100)}%` }}
                                title={`${count} delivered in the month ending ${monthShort(buckets[index])}`}
                              >
                                {count === 0 ? (
                                  <div className="h-full w-full bg-slate-200" />
                                ) : (
                                  categories.map(([categoryId, n]) => (
                                    <div
                                      key={categoryId || 'none'}
                                      data-planning-category={categoryId || 'none'}
                                      style={{
                                        height: `${(n / count) * 100}%`,
                                        backgroundColor: categoryLookup.get(categoryId)?.color ?? '#94a3b8',
                                      }}
                                      title={`${n} ${categoryLookup.get(categoryId)?.name ?? 'initiative'} in the month ending ${monthShort(buckets[index])}`}
                                    />
                                  ))
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                    <div className="mt-1 flex gap-1.5 text-center text-micro text-slate-600">
                      {buckets.map((boundary) => (
                        <div key={boundary} className="min-w-0 flex-1 truncate">
                          {monthShort(boundary)}
                        </div>
                      ))}
                    </div>
                  </div>
                  {deliveredCategories.length > 0 && (
                    <div data-planning-category-legend className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-slate-600">
                      {deliveredCategories.map((categoryId) => (
                        <span key={categoryId || 'none'} className="flex items-center gap-1">
                          <span
                            className="h-2 w-2 rounded-sm"
                            style={{ backgroundColor: categoryLookup.get(categoryId)?.color ?? '#94a3b8' }}
                          />
                          {categoryLookup.get(categoryId)?.name ?? 'No category'}
                        </span>
                      ))}
                    </div>
                  )}
                  <details data-planning-throughput-details className="mt-2 border-t border-slate-100 pt-2 text-micro text-slate-600">
                    <summary className="tap cursor-pointer font-semibold text-slate-700">Numbers</summary>
                    <table className="mt-1 w-full border-collapse text-left">
                      <thead>
                        <tr className="border-b border-slate-200 uppercase tracking-wide text-slate-600">
                          <th className="py-1 pr-2 font-semibold">Month ending</th>
                          <th className="px-2 py-1 text-right font-semibold">Delivered</th>
                        </tr>
                      </thead>
                      <tbody>
                        {buckets.map((boundary, index) => (
                          <tr key={boundary} className="border-b border-slate-100 last:border-0">
                            <td className="py-1 pr-2">{calendarDate(boundary)}</td>
                            <td className="px-2 py-1 text-right tabular-nums">{throughput[index]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                </div>
              )}
            </Panel>

            <div className="mb-3 grid gap-3 lg:grid-cols-12">
              <div className="flex min-w-0 lg:col-span-6">
                <Panel
                  title="Delivery time by month"
                  note="Committed to delivered for initiatives completed in each calendar month: the whisker is the range, the box the middle half and the dark line the median. The dashed line is the overall median and the rose line the p85."
                  className={PANEL_ROW}
                  bodyClassName="flex h-full flex-col"
                >
                  <DeliveryTimeByMonthChart
                    periods={deliveryByMonth}
                    median={delivery.p50}
                    p85={delivery.p85}
                  />
                </Panel>
              </div>
              <div className="flex min-w-0 lg:col-span-6">
                <Panel
                  title="Delivery time distribution"
                  note={`Committed → delivered in one-week buckets. p50 ${days(delivery.p50)} · p85 ${days(delivery.p85)} · ${delivery.n} initiative${delivery.n === 1 ? '' : 's'}${delivery.n > 0 && delivery.n < MIN_SAMPLE ? ' · thin sample' : ''}.`}
                  className={PANEL_ROW}
                  bodyClassName="flex h-full flex-col"
                >
                  {deliveryHistogram.length === 0 ? (
                    <p data-planning-delivery-empty className="text-meta text-slate-600">
                      No delivery times yet in this window.
                    </p>
                  ) : (
                    <div data-planning-delivery-distribution>
                      <div className="flex h-24 items-end gap-1">
                        {deliveryHistogram.map((bucket) => {
                          const label = bucket.tail
                            ? `${bucket.from / 7}+ weeks`
                            : `${bucket.from / 7}–${bucket.to / 7} week${bucket.to / 7 === 1 ? '' : 's'}`
                          return (
                            <div
                              key={bucket.from}
                              data-planning-delivery-bar={bucket.from / 7}
                              className="flex h-full min-w-0 flex-1 items-end"
                              title={`${label}: ${bucket.count} initiative${bucket.count === 1 ? '' : 's'}`}
                            >
                              <div
                                className={cn(
                                  'w-full rounded-sm',
                                  bucket.count === 0 ? 'bg-slate-100' : 'bg-solid-emerald-500',
                                )}
                                style={{
                                  height: `${bucket.count === 0 ? 3 : Math.max(4, (bucket.count / tallestHistogram) * 100)}%`,
                                }}
                              />
                            </div>
                          )
                        })}
                      </div>
                      <details data-planning-delivery-details className="mt-2 border-t border-slate-100 pt-2 text-micro text-slate-600">
                        <summary className="tap cursor-pointer font-semibold text-slate-700">Numbers</summary>
                        <table className="mt-1 w-full border-collapse text-left">
                          <thead>
                            <tr className="border-b border-slate-200 uppercase tracking-wide text-slate-600">
                              <th className="py-1 pr-2 font-semibold">Delivery time</th>
                              <th className="px-2 py-1 text-right font-semibold">Initiatives</th>
                            </tr>
                          </thead>
                          <tbody>
                            {deliveryHistogram
                              .filter((bucket) => bucket.count > 0)
                              .map((bucket) => (
                                <tr key={bucket.from} className="border-b border-slate-100 last:border-0">
                                  <td className="py-1 pr-2">
                                    {bucket.tail ? `${bucket.from / 7}+ weeks` : `${bucket.from / 7}–${bucket.to / 7} weeks`}
                                  </td>
                                  <td className="px-2 py-1 text-right tabular-nums">{bucket.count}</td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </details>
                    </div>
                  )}
                </Panel>
              </div>
            </div>

            <Panel
              title="Delivered initiatives"
              note="Completed in the selected window, newest first; a row opens its panel."
            >
              {delivered.length === 0 ? (
                <p data-planning-delivered-empty className="text-meta text-slate-600">
                  No initiatives delivered in this window.
                </p>
              ) : (
                <RowList label="Delivered initiatives">
                  {[...delivered]
                    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0) || a.title.localeCompare(b.title))
                    .map((record) => {
                      const span =
                        record.committedAt !== undefined && record.completedAt !== undefined
                          ? `${days((record.completedAt - record.committedAt) / DAY_MS)} delivery`
                          : 'delivery time unknown'
                      return (
                        <RowListItem
                          key={record.id}
                          data-planning-delivered-row={record.id}
                          selected={selectedItemId === record.id}
                          onOpen={() => openItem(record.id)}
                          title={record.title}
                          meta={
                            <>
                              <span data-planning-delivered-date>
                                Delivered {calendarDate(record.completedAt)}
                              </span>
                              <span data-planning-delivered-span>{span}</span>
                              <span>
                                {record.leaves} leaf{record.leaves === 1 ? '' : 'ves'}
                              </span>
                            </>
                          }
                        />
                      )
                    })}
                </RowList>
              )}
            </Panel>
          </div>
        )}
      </div>
    </div>
  )
}
