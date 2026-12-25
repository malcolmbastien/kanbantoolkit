import { useEffect, useMemo, useState } from 'react'
import { CalendarRange } from 'lucide-react'
import {
  forecastInitiativeCapacity,
  forecastInitiativesWhen,
  likelyInitiativeFinish,
  MIN_PLANNING_DELIVERED,
  MIN_PLANNING_PERIODS,
  nextQuarterEnd,
  planningBuckets,
  planningDelivered,
  planningDeliveryStats,
  planningDeliveryTimes,
  planningInitiatives,
  planningPeriodDelivered,
  planningRecords,
  planningThroughput,
  planningWindowStart,
  type InitiativeFinish,
  type InitiativePlanRecord,
  type PlanningRefusalReason,
} from '@/domain/initiativePlanning'
import { initiativeTypeById } from '@/domain/board'
import { histogram, MIN_SAMPLE, type StageMove } from '@/domain/metrics'
import { STAGE_LABELS } from '@/domain/lanes'
import { days, calendarDate, shortDate } from './metrics/format'
import { SEED_TODAY } from '@/domain/seed'
import { isDemoWorkspace } from '@/lib/demo'
import { fetchMovements, type BoardMove } from '@/lib/history'
import { chipColors, stageChip } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { RowList, RowListItem } from './RowList'
import { InfoTip } from './metrics/InfoTip'
import { PLANNING_WINDOWS, type PlanningWindow } from '@/domain/planningWindow'

const DAY_MS = 86_400_000
const PERIOD_LABEL = `4-week periods`

/** A panel with the Flow view's quiet header, isolated so this lazy screen does not load Flow. */
function Panel({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="mb-3 rounded-lg border border-slate-300 bg-surface px-4 py-3 shadow-sm">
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
      {children}
    </section>
  )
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

/** The same message for the two forecasts, naming the period count they refused on. */
function refusalText(reason: PlanningRefusalReason | 'past-date', periods: number, delivered: number): string {
  if (reason === 'no-scope') return 'No open initiatives in this scope.'
  if (reason === 'no-throughput') return 'No initiatives delivered in this window.'
  if (reason === 'past-date') return 'Choose a date after today.'
  return `Not enough history: ${periods} ${PERIOD_LABEL} and ${delivered} delivered initiative${
    delivered === 1 ? '' : 's'
  }. Needs ${MIN_PLANNING_PERIODS} periods and ${MIN_PLANNING_DELIVERED} delivered initiatives.`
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
  return window === 'all' ? 'all recorded history' : `${window} ${PERIOD_LABEL}`
}

interface KindLookup {
  name: string
  color: string
}

/**
 * Initiative planning: historical delivery of a board's initiatives and Monte Carlo forecasts.
 *
 * The reading is deliberately lighter than Flow. Delivery is four-week-grained, history is the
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
  const planningKindId = useStore((s) => s.planningKindId)
  const setPlanningWindow = useStore((s) => s.setPlanningWindow)
  const setPlanningKind = useStore((s) => s.setPlanningKind)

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

  const kindLookup = useMemo(() => {
    const map = new Map<string, KindLookup>()
    for (const record of allRecords) {
      const key = record.kindId ?? ''
      if (map.has(key)) continue
      const kind = record.kindId ? initiativeTypeById(boards, record.kindId) : undefined
      map.set(key, {
        name: kind?.name ?? (key ? 'Initiative' : 'No kind'),
        color: kind?.color ?? '#94a3b8',
      })
    }
    return map
  }, [allRecords, boards])

  const kindOptions = useMemo(
    () => [...kindLookup.entries()].filter(([id]) => id !== '').map(([id, meta]) => ({ id, ...meta })),
    [kindLookup],
  )
  // A kind from another board or a deleted vocabulary is not a filter this board can apply.
  useEffect(() => {
    if (planningKindId && !kindOptions.some((kind) => kind.id === planningKindId)) {
      setPlanningKind(null)
    }
  }, [planningKindId, kindOptions, setPlanningKind])
  const selectedKindId = kindOptions.some((kind) => kind.id === planningKindId) ? planningKindId : null

  const scoped = useMemo(
    () => (selectedKindId ? allRecords.filter((record) => record.kindId === selectedKindId) : allRecords),
    [allRecords, selectedKindId],
  )

  const since = planningWindowStart(planningWindow, now)
  const buckets = planningBuckets(planningWindow, scoped, now)
  const delivered = planningDelivered(scoped, since)
  const delivery = planningDeliveryStats(scoped, since)
  const throughput = planningThroughput(scoped, buckets)
  const deliveredTotal = throughput.reduce((sum, count) => sum + count, 0)
  const busiest = Math.max(1, ...throughput)

  const openRecords = scoped.filter((record) => !record.archived && record.stage !== 'done')
  const committedOpen = openRecords.filter((record) => record.stage !== 'backlog')
  const backlogOpen = openRecords.filter((record) => record.stage === 'backlog')
  const oldestOpen = committedOpen.reduce<{ record: InitiativePlanRecord; age: number } | undefined>(
    (oldest, record) => {
      const age = Math.max(0, (now - record.createdAt) / DAY_MS)
      return !oldest || age > oldest.age ? { record, age } : oldest
    },
    undefined,
  )

  const [includeBacklog, setIncludeBacklog] = useState(false)
  const remaining = committedOpen.length + (includeBacklog ? backlogOpen.length : 0)
  const scopeName = selectedKindId
    ? `${kindLookup.get(selectedKindId)?.name ?? 'the selected kind'} initiatives`
    : 'this board’s initiatives'

  const [planDate, setPlanDate] = useState(() => nextQuarterEnd(now))
  const [plannedDraft, setPlannedDraft] = useState('')
  const plannedNumber = Math.max(
    0,
    Math.floor(Number(plannedDraft) || Math.max(1, remaining)),
  )
  const planDateAt = new Date(`${planDate}T12:00:00`).getTime()
  const whenForecast = forecastInitiativesWhen(remaining, throughput, now)
  const capacityForecast = forecastInitiativeCapacity(throughput, now, planDateAt, {
    planned: plannedNumber,
  })

  const periodKinds = useMemo(
    () =>
      buckets.map((boundary) => {
        const counts = new Map<string, number>()
        for (const record of planningPeriodDelivered(scoped, boundary)) {
          const key = record.kindId ?? ''
          counts.set(key, (counts.get(key) ?? 0) + 1)
        }
        return counts
      }),
    [buckets, scoped],
  )
  const deliveredKinds = useMemo(
    () => [...new Set(delivered.map((record) => record.kindId ?? ''))],
    [delivered],
  )

  const deliveryTimes = planningDeliveryTimes(scoped, since)
  const deliveryHistogram = histogram(deliveryTimes, 7, 182)
  const tallestHistogram = Math.max(1, ...deliveryHistogram.map((bucket) => bucket.count))

  const historyLine =
    movesByItem === undefined
      ? 'Loading move history…'
      : remoteMoves?.truncated
        ? 'Move history is truncated; older commitment dates may be missing.'
        : `${delivered.length} delivered in ${periodWindowLabel(planningWindow)} · archived delivered initiatives stay in the sample.`

  const kindChip = (kindId: string | undefined) => {
    if (!kindId) return null
    const kind = initiativeTypeById(boards, kindId)
    if (!kind) return null
    const colors = chipColors(kind.color)
    return (
      <span
        data-initiative-kind={kind.id}
        className="rounded-md px-1 py-px text-micro font-bold uppercase tracking-wide"
        style={{ backgroundColor: colors.background, color: colors.color }}
      >
        {kind.name}
      </span>
    )
  }

  const likelyFinish = (record: InitiativePlanRecord) => likelyInitiativeFinish(record, delivery, now)

  return (
    <div data-planning-view className="flex h-full min-h-0 flex-col overflow-auto bg-ground p-4">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-3 rounded-lg border border-slate-300 bg-surface shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-4 pt-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-micro font-bold uppercase tracking-wide text-slate-500">
                <CalendarRange size={12} /> Planning
              </div>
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
              className="ml-auto grid w-full min-w-0 shrink grid-cols-2 gap-x-6 gap-y-2 rounded-lg bg-slate-50/80 px-4 py-2 ring-1 ring-slate-200/70 sm:w-auto sm:basis-[43rem] sm:grid-cols-5"
            >
              <Stat
                label="Open"
                value={committedOpen.length}
                note="committed, not done"
                hint="Initiatives in Not Started or In Progress that are not archived."
              />
              <Stat
                label="In Backlog"
                value={backlogOpen.length}
                note="uncommitted"
                hint="Initiatives whose work below has not left Backlog, or a no-work initiative still in Backlog."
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
                hint="Commitment (first work below leaves Backlog) to delivery (every leaf done)."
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
                {PLANNING_WINDOWS.map((periods) => (
                  <option key={periods} value={periods}>
                    {periods} {PERIOD_LABEL}
                  </option>
                ))}
                <option value="all">All history</option>
              </select>
            </label>
            {kindOptions.length > 1 && (
              <label className="flex items-center gap-1.5 text-meta text-slate-600">
                Initiative kind
                <select
                  aria-label="Initiative kind"
                  value={selectedKindId ?? ''}
                  onChange={(event) => setPlanningKind(event.target.value || null)}
                  className="tap rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-meta text-slate-700 outline-none focus:ring-2 focus:ring-indigo-300"
                >
                  <option value="">All initiative kinds</option>
                  {kindOptions.map((kind) => (
                    <option key={kind.id} value={kind.id}>
                      {kind.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="ml-auto flex items-center gap-3">
              <span className="text-micro text-slate-500">
                Delivery is read in {PERIOD_LABEL}; {remaining === 0 ? 'no open scope' : `${remaining} open in scope`}.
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
                    <dd>The first time any leaf below the initiative leaves Backlog.</dd>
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
                    <dd>Monte Carlo over completed initiatives per {PERIOD_LABEL.replace('4-week', 'four-week')} in this window.</dd>
                  </div>
                </dl>
              </InfoTip>
            </div>
          </div>
        </div>

        <Panel
          title="Planning"
          note="Monte Carlo over the delivered initiatives in this window. Assumes the future resembles the window; dependencies are not modelled."
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <div className="text-micro font-semibold uppercase tracking-wide text-slate-600">
                Forecast scope
              </div>
              <InfoTip label="About forecast scope">
                <p>
                  The open forecast counts the committed initiatives in {scopeName} ({committedOpen.length}).
                  Ticking Backlog adds {backlogOpen.length} uncommitted initiative{backlogOpen.length === 1 ? '' : 's'} to that scope.
                </p>
              </InfoTip>
            </div>
            <label className="flex shrink-0 items-center gap-1.5 text-meta text-slate-700 pointer-coarse:min-h-11">
              <input
                type="checkbox"
                checked={includeBacklog}
                disabled={backlogOpen.length === 0}
                onChange={(event) => setIncludeBacklog(event.target.checked)}
                title={
                  backlogOpen.length === 0
                    ? 'Nothing is in Backlog to add.'
                    : `Count the ${backlogOpen.length} uncommitted initiative${backlogOpen.length === 1 ? '' : 's'} in Backlog`
                }
                className="accent-indigo-600 disabled:opacity-40"
              />
              {backlogOpen.length === 0
                ? 'No initiatives in Backlog'
                : `Include ${backlogOpen.length} in Backlog`}
            </label>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <section
              data-planning-when
              className="rounded-lg border border-slate-200 bg-slate-50/60 p-3"
            >
              <div className="flex items-center gap-1.5">
                <div className="text-micro font-semibold uppercase tracking-wide text-slate-600">
                  When all open initiatives are done
                </div>
                {whenForecast.ok && (
                  <InfoTip
                    label="About when all open initiatives are done"
                    triggerData={{ 'data-planning-when-info': '' }}
                    tipData={{ 'data-planning-when-note': '' }}
                  >
                    <p>
                      {whenForecast.trials.toLocaleString()} trials over {whenForecast.sampledPeriods}{' '}
                      {PERIOD_LABEL} ({whenForecast.delivered} delivered). Scope stays fixed; the future
                      resembles the window; dependencies are not modelled.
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
                <>
                  <div className="mt-1 flex flex-wrap gap-x-3 text-micro text-slate-600">
                    <span>
                      50% <span data-planning-when-date="p50">{calendarDate(whenForecast.dates.p50)}</span>
                    </span>
                    <span>
                      95% <span data-planning-when-date="p95">{calendarDate(whenForecast.dates.p95)}</span>
                    </span>
                  </div>
                </>
              ) : (
                <p data-planning-when-refusal className="mt-1 text-micro text-slate-600">
                  {refusalText(whenForecast.reason, whenForecast.periods, whenForecast.delivered)}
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
                      {capacityForecast.trials.toLocaleString()} trials over {capacityForecast.sampledPeriods}{' '}
                      {PERIOD_LABEL} ({capacityForecast.delivered} delivered); average{' '}
                      {capacityForecast.mean.toFixed(1)} by then. Scope stays fixed; the future resembles the
                      window; dependencies are not modelled.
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
                  {refusalText(capacityForecast.reason, capacityForecast.periods, capacityForecast.delivered)}
                </p>
              )}
            </section>
          </div>
        </Panel>

        <Panel
          title="Open initiatives"
          note="Likely finish applies the window’s median and p85 delivery time to each commitment — a reference, not a promise."
        >
          {openRecords.length === 0 ? (
            <p data-planning-open-empty className="text-meta text-slate-600">
              No open initiatives in this scope.
            </p>
          ) : (
            <RowList label="Open initiatives">
              {openRecords.map((record) => {
                const finish = likelyFinish(record)
                return (
                  <RowListItem
                    key={record.id}
                    data-planning-open-row={record.id}
                    selected={selectedItemId === record.id}
                    onOpen={() => openItem(record.id)}
                    title={record.title}
                    meta={
                      <>
                        {kindChip(record.kindId)}
                        <span
                          data-status-level={record.stage}
                          className={cn(
                            'rounded-md px-1.5 py-0.5 text-micro font-bold',
                            stageChip(record.stage),
                          )}
                        >
                          {STAGE_LABELS[record.stage]}
                        </span>
                        <span data-planning-open-age>
                          Open {days(Math.max(0, (now - record.createdAt) / DAY_MS))}
                        </span>
                        {record.leaves > 0 ? (
                          <span data-planning-open-progress>
                            {record.done} of {record.leaves} done · {record.percent}%
                          </span>
                        ) : (
                          <span data-planning-open-progress>No work below it yet</span>
                        )}
                        <span data-planning-likely-finish={finish.state}>{finishText(finish)}</span>
                      </>
                    }
                  >
                    {record.leaves > 0 && (
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                        <div
                          className="h-full rounded-full bg-solid-emerald-500"
                          style={{ width: `${record.percent}%` }}
                        />
                      </div>
                    )}
                  </RowListItem>
                )
              })}
            </RowList>
          )}
        </Panel>

        <Panel
          title="Delivery throughput"
          note={`Completed initiatives in each ${PERIOD_LABEL.replace('4-week', 'four-week')}; archived delivered work is included. ${deliveredTotal} delivered across ${throughput.length} ${PERIOD_LABEL}; the busiest period had ${Math.max(...throughput)}.`}
        >
          {deliveredTotal === 0 ? (
            <p data-planning-throughput-empty className="text-meta text-slate-600">
              No initiatives were completed in this window.
            </p>
          ) : (
            <div data-planning-throughput>
              <div className="flex items-end gap-1.5">
                {throughput.map((count, index) => {
                  const kinds = [...periodKinds[index].entries()]
                  return (
                    <div key={buckets[index]} data-planning-period={buckets[index]} className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="text-center text-micro font-bold tabular-nums text-slate-600">{count}</div>
                      <div className="flex h-24 flex-col justify-end">
                        <div
                          className="flex w-full flex-col-reverse overflow-hidden rounded-sm"
                          style={{ height: `${Math.max(3, (count / busiest) * 100)}%` }}
                          title={`${count} delivered in the period ending ${shortDate(buckets[index])}`}
                        >
                          {count === 0 ? (
                            <div className="h-full w-full bg-slate-200" />
                          ) : (
                            kinds.map(([kindId, n]) => (
                              <div
                                key={kindId || 'none'}
                                data-planning-kind={kindId || 'none'}
                                style={{
                                  height: `${(n / count) * 100}%`,
                                  backgroundColor: kindLookup.get(kindId)?.color ?? '#94a3b8',
                                }}
                                title={`${n} ${kindLookup.get(kindId)?.name ?? 'initiative'} in the period ending ${shortDate(buckets[index])}`}
                              />
                            ))
                          )}
                        </div>
                      </div>
                      <div className="truncate text-center text-micro text-slate-600">
                        {shortDate(buckets[index])}
                      </div>
                    </div>
                  )
                })}
              </div>
              {deliveredKinds.length > 0 && (
                <div data-planning-kind-legend className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-slate-600">
                  {deliveredKinds.map((kindId) => (
                    <span key={kindId || 'none'} className="flex items-center gap-1">
                      <span
                        className="h-2 w-2 rounded-sm"
                        style={{ backgroundColor: kindLookup.get(kindId)?.color ?? '#94a3b8' }}
                      />
                      {kindLookup.get(kindId)?.name ?? 'No kind'}
                    </span>
                  ))}
                </div>
              )}
              <details data-planning-throughput-details className="mt-2 border-t border-slate-100 pt-2 text-micro text-slate-600">
                <summary className="tap cursor-pointer font-semibold text-slate-700">Numbers</summary>
                <table className="mt-1 w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-200 uppercase tracking-wide text-slate-600">
                      <th className="py-1 pr-2 font-semibold">Period ending</th>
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

        <Panel
          title="Delivery time distribution"
          note={`Committed → delivered in one-week buckets. p50 ${days(delivery.p50)} · p85 ${days(delivery.p85)} · ${delivery.n} initiative${delivery.n === 1 ? '' : 's'}${delivery.n > 0 && delivery.n < MIN_SAMPLE ? ' · thin sample' : ''}.`}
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
                        style={{ height: `${bucket.count === 0 ? 3 : Math.max(4, (bucket.count / tallestHistogram) * 100)}%` }}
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
                          {kindChip(record.kindId)}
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
    </div>
  )
}
