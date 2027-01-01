import { useEffect, useMemo, useState } from 'react'
import { Clock, Download, Layers, TrendingUp } from 'lucide-react'
import {
  bucketsFor,
  cumulativeFlow,
  cycleByWeek,
  cycleTimes,
  deliveredSince,
  flowRecord,
  blockedSpans,
  flowRecordFromMoves,
  flowSummary,
  forecastBy,
  forecastWhen,
  leadTimes,
  MIN_SAMPLE,
  openScope,
  percentile,
  scatterPoints,
  serviceLevelOf,
  shareWithinDays,
  stageAging,
  stageTimeSummaries,
  throughput,
  WEEK_MS,
  windowStart,
  type FlowRecord,
  type StageMove,
} from '@/domain/metrics'
import { isAggregating, isInitiativeItem, isPortfolio } from '@/domain/board'
import { effectiveStage, STAGE_LABELS, STAGES } from '@/domain/lanes'
import { STAGE_STACK } from '@/lib/colors'
import { csvFilename, flowCsv, type FlowCsvRow } from '@/domain/csv'
import { downloadText } from '@/lib/download'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import type { IssueType } from '@/domain/types'
import type { Item } from '@/domain/types'
import { cardsFlows, kindOf } from '@/domain/flows'
import { FLOW_WINDOWS, type FlowWindow } from '@/domain/flowWindow'
import type { FlowSection } from '@/domain/flowSection'
import { fetchMovements, type BoardBlockedEntry, type BoardMove } from '@/lib/history'
import { isDemoWorkspace } from '@/lib/demo'
import { SEED_TODAY } from '@/domain/seed'
import { DAY_MS, SERVICE_PRESETS, calendarDate, days, shareLabel, shortDate } from './metrics/format'
import { ProgramFlowView } from './ProgramFlowView'
import { InfoTip } from './metrics/InfoTip'
import {
  CycleHistogram,
  CycleScatter,
  FlowStability,
  Panel,
  Stat,
  TypeLegend,
  WeeklyCycleRange,
  countAtMost,
  forecastRefusal,
} from './metrics/Charts'
import { AgingWipByStage, StageCycleTime } from './metrics/StageCharts'
import { CardsInFlight, WipAging } from './metrics/WorkInProgressCharts'

/**
 * Flow metrics for one board: lead time, cycle time, throughput and a cumulative flow diagram.
 *
 * Everything here is derived from the cards themselves — when they were created, when they were
 * resolved, and the `moved` entries in their logs, each of which records the **stage** it landed
 * in. So a team can rename, split and rearrange its columns without corrupting its own past, and
 * there is nothing to maintain by hand: no targets, no reporting, no number that can drift from
 * the board.
 *
 * Read-only. The only thing it asks of the reader is patience with the early weeks, because the
 * history starts the day the app began recording moves.
 */
/**
 * Flow for whichever board is open: the full team reading over its cards flows, or the Program
 * overview of its linked workflows. A portfolio has no Flow view; the guard keeps an old link
 * from opening an empty report.
 */
const ROW_PANEL = 'mb-0 h-full w-full'

export function MetricsView({ boardId }: { boardId: string }) {
  const board = useStore((s) => s.boards.find((candidate) => candidate.id === boardId))
  if (isPortfolio(board)) return null
  return isAggregating(board) ? <ProgramFlowView boardId={boardId} /> : <TeamFlowView boardId={boardId} />
}

/** The full Flow reading for a team board's own cards flows. */
function TeamFlowView({ boardId }: { boardId: string }) {
  const items = useStore((s) => s.items)
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  const placements = useStore((s) => s.placements)
  const boards = useStore((s) => s.boards)
  const issueTypes = useStore((s) => s.issueTypes)
  const openItem = useStore((s) => s.openItem)
  const selectedItemId = useStore((s) => s.selectedItemId)
  const serviceBasis = useStore((s) => s.metricsServiceBasis)
  const serviceShare = useStore((s) => s.metricsServiceShare)
  const setServiceBasis = useStore((s) => s.setMetricsServiceBasis)
  const setServiceShare = useStore((s) => s.setMetricsServiceShare)
  const [customShare, setCustomShare] = useState(false)
  const [dayDraft, setDayDraft] = useState<string | null>(null)
  const [cycleWeekFocus, setCycleWeekFocus] = useState<number | null>(null)
  const [byDate, setByDate] = useState(() => new Date(Date.now() + 8 * 7 * DAY_MS).toISOString().slice(0, 10))
  const [atLeast, setAtLeast] = useState('')
  const flowWindow = useStore((s) => s.flowWindow)
  const metricsFlowId = useStore((s) => s.metricsFlowId)
  const metricsTypeId = useStore((s) => s.metricsTypeId)
  const metricsSection = useStore((s) => s.metricsSection)
  const setFlowWindow = useStore((s) => s.setFlowWindow)
  const setMetricsFlow = useStore((s) => s.setMetricsFlow)
  const setMetricsType = useStore((s) => s.setMetricsType)
  const setMetricsSection = useStore((s) => s.setMetricsSection)

  // A focused week belongs to one reading. Changing the window, flow or type is a different
  // sample, so the pick is cleared rather than left pointing at a week that is no longer drawn.
  useEffect(() => setCycleWeekFocus(null), [flowWindow, metricsFlowId, metricsTypeId])

  /**
   * The board's moves, fetched once when the view opens.
   *
   * `undefined` means "still asking", `null` means "this deployment has no history to ask for" —
   * a static build, or a server that could not answer. Both read the local copy; a server answer
   * replaces it. A move made in this tab after the fetch is merged in, so the chart is not stale.
   */
  const [remoteMoves, setRemoteMoves] = useState<
    { moves: BoardMove[]; blocked?: BoardBlockedEntry[]; truncated: boolean } | null | undefined
  >(undefined)
  useEffect(() => {
    let live = true
    setRemoteMoves(undefined)
    void fetchMovements(boardId).then((answer) => {
      if (live) setRemoteMoves(answer ?? null)
    })
    return () => {
      live = false
    }
  }, [boardId])

  const board = boards.find((b) => b.id === boardId)
  const boardFlows = cardsFlows(flows, boardId)
  // A flow the board no longer has — a link from when it did, or a flow removed in another tab —
  // is not a reading: the screen shows every flow and the URL is normalised on the next write.
  const selectedFlow = boardFlows.find((f) => f.id === metricsFlowId) ?? null
  const typeFor = (id: string): IssueType => {
    const item = items.find((candidate) => candidate.id === id)
    return issueTypes.find((type) => type.id === item?.typeId) ?? { id: 'no-type', name: 'No type', color: '#64748b' }
  }
  const typeNameOf = (id: string) => typeFor(id).name

  // The cards this board carries in its cards workflow — archived ones included, because filing
  // a delivered card away must not erase it from the board's throughput.
  const laneOf = new Map(placements.filter((p) => p.boardId === boardId).map((p) => [p.itemId, p.laneId]))
  const flowOfCard = (id: string) => lanes.find((l) => l.id === laneOf.get(id))?.flowId
  const boardCards = [...laneOf.keys()]
    .filter((id) => {
      const flowId = flowOfCard(id)
      return Boolean(flowId) && kindOf(flows, flowId!) === 'cards'
    })
    .map((id) => items.find((i) => i.id === id))
    .filter((i): i is Item => Boolean(i) && !isInitiativeItem(i, issueTypes))

  // The type choices are the board's own — every card it carries, across its cards flows — so
  // changing the flow never removes the type that was selected from the list.
  const typeOrder = new Map(issueTypes.map((type, index) => [type.id, index]))
  const boardTypeChoices = issueTypes
    .filter((type) => boardCards.some((card) => card.typeId === type.id))
    .sort((a, b) => (typeOrder.get(a.id) ?? 999) - (typeOrder.get(b.id) ?? 999) || a.name.localeCompare(b.name))
  // A type the board no longer carries — a link from when it did, or a card retyped in another tab
  // — is not a reading: the screen shows every type rather than an empty chart under a stale control.
  const selectedType = boardTypeChoices.find((type) => type.id === metricsTypeId) ?? null

  const cards = boardCards
    .filter((card) => selectedFlow === null || flowOfCard(card.id) === selectedFlow.id)
    .filter((card) => selectedType === null || card.typeId === selectedType.id)

  const now = useMemo(() => {
    // The demo is a fixed snapshot: its work, its history and its dates are all placed relative to
    // the demo's own today. A window measured from the wall clock falls off the end of that history
    // as the weeks pass, so an untouched demo is read at `SEED_TODAY`. A real workspace is read now
    // — and the demo stops being the demo the moment anybody edits it.
    const demo = isDemoWorkspace({ boards, flows, lanes, items, placements })
    return demo ? SEED_TODAY : Date.now()
  }, [boards, flows, lanes, items, placements])
  /** One card's moves: the board's read, and anything this tab recorded after it. */
  const movesOfCard = (card: Item): StageMove[] => {
    const merged = new Map<string, StageMove>()
    for (const move of remoteMoves?.moves ?? []) {
      if (move.itemId !== card.id) continue
      merged.set(move.id, {
        at: move.at,
        to: move.toStage,
        ...(move.fromStage ? { from: move.fromStage } : {}),
        ...(move.toLaneKind ? { kind: move.toLaneKind } : {}),
      })
    }
    for (const entry of card.log ?? []) {
      if (entry.kind !== 'moved' || !entry.toStage) continue
      merged.set(entry.id, {
        at: entry.at,
        to: entry.toStage,
        ...(entry.fromStage ? { from: entry.fromStage } : {}),
        ...(entry.toLaneKind ? { kind: entry.toLaneKind } : {}),
      })
    }
    return [...merged.entries()].sort((a, b) => a[1].at - b[1].at || a[0].localeCompare(b[0])).map(([, move]) => move)
  }
  /** One card's blocked spans: the board's read, and anything this tab recorded after it. */
  const blockedOfCard = (card: Item) => {
    const merged = new Map<string, { id: string; at: number; kind: string }>()
    for (const entry of remoteMoves?.blocked ?? []) {
      if (entry.itemId !== card.id) continue
      merged.set(entry.id, entry)
    }
    for (const entry of card.log ?? []) {
      if (entry.kind !== 'blocked' && entry.kind !== 'unblocked') continue
      merged.set(entry.id, { id: entry.id, at: entry.at, kind: entry.kind })
    }
    return blockedSpans([...merged.values()], card.createdAt)
  }
  const records: FlowRecord[] = cards.map((c) =>
    remoteMoves
      ? flowRecordFromMoves(c, effectiveStage(lanes, laneOf.get(c.id)!), movesOfCard(c), blockedOfCard(c))
      : flowRecord(c, effectiveStage(lanes, laneOf.get(c.id)!)),
  )
  const since = windowStart(flowWindow, now)
  const buckets = bucketsFor(flowWindow, records, now)
  const summary = flowSummary(records, now, since)
  const flow = cumulativeFlow(records, buckets)
  const delivered = throughput(records, buckets)
  // The delivered cards in the window: drawn as dots, and the rows of the CSV export. Computed
  // once so the screen and the file cannot disagree about what was delivered.
  const flowPoints = scatterPoints(records, since)
  const cycles = flowPoints.map((point) => point.cycle)
  const cycleCap = Math.max(1, Math.ceil(percentile(cycles, 98) ?? 1))
  const deliveredTotal = delivered.reduce((sum, n) => sum + n, 0)
  const stageSummaries = stageTimeSummaries(records, now, since)
  const stageAgingEntries = stageAging(records, now)

  // Throughput read by type: the same weekly buckets as the bars, split by the card's type. The
  // order is the board's own type order, so each board keeps its own vocabulary.
  const deliveredRecords = deliveredSince(records, since)
  const throughputTypes = (() => {
    const seen = new Map<string, IssueType>()
    for (const record of deliveredRecords) {
      const type = typeFor(record.id)
      if (!seen.has(type.id)) seen.set(type.id, type)
    }
    return [...seen.values()].sort(
      (a, b) => (typeOrder.get(a.id) ?? 999) - (typeOrder.get(b.id) ?? 999) || a.name.localeCompare(b.name),
    )
  })()
  const weekTypeCounts = buckets.map((bucket) => {
    const counts = new Map<string, number>()
    for (const record of deliveredRecords) {
      if (record.resolvedAt !== undefined && record.resolvedAt > bucket - WEEK_MS && record.resolvedAt <= bucket) {
        const id = typeFor(record.id).id
        counts.set(id, (counts.get(id) ?? 0) + 1)
      }
    }
    return counts
  })

  const serviceSample = serviceBasis === 'lead' ? leadTimes(deliveredRecords) : cycleTimes(deliveredRecords)
  const sle = serviceLevelOf(serviceSample, serviceShare)
  const remaining = openScope(records, now, false)
  const scopeName = `${selectedFlow ? `the ${selectedFlow.name} flow` : 'all flows'}${
    selectedType ? ` (${selectedType.name} only)` : ''
  }`
  const forecast = forecastWhen(remaining, delivered, now)
  const atLeastCount = atLeast.trim() === '' ? remaining : Math.max(0, Math.min(remaining, Number(atLeast) || 0))
  const byDateAt = new Date(`${byDate}T12:00:00`).getTime()
  const by = forecastBy(remaining, delivered, now, byDateAt, { atLeast: atLeastCount })

  // The service level is read both ways: a confidence gives a duration, and a duration the reader
  // types gives back the share of the sample that finished within it.
  const serviceShareRounded = Math.round(serviceShare * 10) / 10
  const servicePreset = SERVICE_PRESETS.some((preset) => preset === serviceShareRounded)
  const showCustomShare = customShare || !servicePreset
  const serviceDayValue = sle.days === undefined ? '' : String(Math.round(sle.days * 10) / 10)
  const applyServiceDay = () => {
    if (dayDraft === null) return
    const value = Number(dayDraft)
    if (Number.isFinite(value) && value >= 0) {
      const share = shareWithinDays(serviceSample, value)
      if (share !== undefined) {
        setServiceShare(share)
        setCustomShare(!SERVICE_PRESETS.some((preset) => preset === Math.round(share)))
      }
    }
    setDayDraft(null)
  }
  // The scatter and the distribution are cycle-time charts, so the chosen line belongs on them
  // only when the reading is cycle time. A lead-time line on a cycle plot would compare two clocks.
  const serviceLine =
    serviceBasis === 'cycle' && sle.days !== undefined ? { share: sle.share, days: sle.days } : undefined

  // Each diagram has its own scale: a flow column is as tall as the most work the board carried at
  // a week's end, a throughput bar as tall as the busiest week in the window.
  const tallest = Math.max(1, ...flow.map((counts) => STAGES.reduce((sum, s) => sum + counts[s], 0)))
  const busiest = Math.max(1, ...delivered)

  const exportFlow = () => {
    const rows: FlowCsvRow[] = flowPoints.map((point) => ({
      title: point.title,
      type: typeNameOf(point.id),
      createdAt: point.createdAt,
      committedAt: point.committedAt,
      resolvedAt: point.resolvedAt,
      leadDays: point.lead,
      cycleDays: point.cycle,
    }))
    downloadText(
      csvFilename(
        `${board?.name ?? 'board'}${selectedFlow ? ` ${selectedFlow.name}` : ''}${selectedType ? ` ${selectedType.name}` : ''}`,
        'flow',
      ),
      flowCsv(rows),
    )
  }

  return (
    <div data-flow-view className="flex h-full min-h-0 flex-col overflow-auto bg-ground p-4">
      <div className="mx-auto w-full max-w-5xl">
        <div data-flow-top className="mb-3 rounded-lg border border-slate-300 bg-surface shadow-sm">
          <div className="px-4 pt-3">
            <div className="flex items-start justify-between gap-x-6 gap-y-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-micro font-bold uppercase tracking-wide text-slate-500">
                  <TrendingUp size={12} /> Flow
                </div>
                <div className="text-heading font-semibold text-slate-900">{board?.name ?? 'Board'}</div>
              </div>

              <button
                type="button"
                onClick={exportFlow}
                disabled={flowPoints.length === 0}
                title={
                  flowPoints.length === 0
                    ? 'Nothing delivered in this window.'
                    : 'Every card delivered in this window: dates, lead and cycle'
                }
                className="tap ml-auto flex shrink-0 items-center justify-center gap-1 rounded-md border border-slate-300 bg-surface px-2 py-1 text-micro font-medium text-slate-600 transition hover:border-slate-400 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-40"
              >
                <Download size={11} /> Export CSV
              </button>
            </div>

            {/* Five readings in five equal columns. The strip used to size itself to its
                contents, so a number gaining a digit or a sample note gaining "thin sample"
                moved the block — and a narrow card broke it into an uneven wrap, with the last
                reading alone on a second row. Equal tracks mean the figures change inside
                their cells and the card's shape does not: two columns when the card is narrow,
                five when there is room, notes wrapping within their own cell. */}
            <div className="mt-3 grid w-full min-w-0 shrink grid-cols-2 gap-x-6 gap-y-2 rounded-lg bg-slate-50/80 px-4 py-2 ring-1 ring-slate-200/70 sm:grid-cols-5">
              <Stat label="In flight" value={summary.inFlight} />
              <Stat label="Delivered" value={summary.delivered} tone="emerald" />
              <Stat
                label="Lead time"
                value={days(summary.lead.p50)}
                note={`p85 ${days(summary.lead.p85)} · p95 ${days(summary.lead.p95)} · ${summary.lead.n} cards${
                  summary.lead.n > 0 && summary.lead.n < MIN_SAMPLE ? ' · thin sample' : ''
                }`}
                hint="Committed to done — time before commitment is not counted. p85 and p95 are the tail: that share finished within this long."
              />
              <Stat
                label="Cycle time"
                value={days(summary.cycle.p50)}
                note={`p85 ${days(summary.cycle.p85)} · p95 ${days(summary.cycle.p95)} · ${summary.cycle.n} cards${
                  summary.cycle.n > 0 && summary.cycle.n < MIN_SAMPLE ? ' · thin sample' : ''
                }`}
                hint="First entering In Progress to done. p85 and p95 are the tail."
              />
              <Stat
                label="Flow efficiency"
                value={summary.flowEfficiency.median !== undefined ? `${Math.round(summary.flowEfficiency.median * 100)}%` : '—'}
                note={`${summary.flowEfficiency.n} cards${summary.flowEfficiency.n > 0 && summary.flowEfficiency.n < MIN_SAMPLE ? ' · thin sample' : ''}`}
                hint="Unblocked Active share of time since commitment, median across delivered cards."
              />
            </div>
          </div>

          {/* The reading is part of the place: both controls write the URL, so a quarter of one
              flow can be sent to somebody rather than described over a call. */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 px-4 py-2">
            <label className="flex items-center gap-1.5 text-meta text-slate-600">
              Window
              <select
                aria-label="Range"
                value={String(flowWindow)}
                onChange={(event) =>
                  setFlowWindow(event.target.value === 'all' ? 'all' : (Number(event.target.value) as FlowWindow))
                }
                className="tap rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-meta text-slate-700 outline-none focus:ring-2 focus:ring-indigo-300"
              >
                {FLOW_WINDOWS.map((weeks) => (
                  <option key={weeks} value={weeks}>
                    {weeks} weeks
                  </option>
                ))}
                <option value="all">All history</option>
              </select>
            </label>
            {boardFlows.length > 1 && (
              <label className="flex items-center gap-1.5 text-meta text-slate-600">
                Cards flow
                <select
                  aria-label="Cards flow"
                  value={selectedFlow?.id ?? ''}
                  onChange={(event) => setMetricsFlow(event.target.value || null)}
                  className="tap rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-meta text-slate-700 outline-none focus:ring-2 focus:ring-indigo-300"
                >
                  <option value="">All cards flows</option>
                  {boardFlows.map((flow) => (
                    <option key={flow.id} value={flow.id}>
                      {flow.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {boardTypeChoices.length > 1 && (
              <label className="flex items-center gap-1.5 text-meta text-slate-600">
                Card type
                <select
                  aria-label="Card type"
                  value={selectedType?.id ?? ''}
                  onChange={(event) => setMetricsType(event.target.value || null)}
                  className="tap rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-meta text-slate-700 outline-none focus:ring-2 focus:ring-indigo-300"
                >
                  <option value="">All card types</option>
                  {boardTypeChoices.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="ml-auto flex items-center">
              <InfoTip
                label="How times are measured"
                buttonText="Definitions"
                triggerData={{ 'data-flow-definitions': '' }}
                tipData={{ 'data-flow-glossary': '' }}
              >
                <p className="mb-2 text-slate-600">
                  Calendar time between the moments the board records. Done means the card reached Done.
                </p>
                <dl className="space-y-2 text-slate-600">
                  <div>
                    <dt className="font-semibold text-slate-800">Created</dt>
                    <dd>When the card was made.</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-800">Committed</dt>
                    <dd>The first time it enters a delivery flow's Committed stage. Discovery time is not counted.</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-800">Lead time</dt>
                    <dd>Committed → Done. Time before commitment, including discovery, is not counted.</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-800">Cycle time</dt>
                    <dd>First entering In Progress → Done: the work once it is under way.</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-800">Flow efficiency</dt>
                    <dd>Active, unblocked time over time since commitment: blocked time counts as waiting.</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-800">Time in stage</dt>
                    <dd>
                      Wall-clock time in Committed or In Progress, from entering that stage until leaving it or
                      now. Moving between cells in the same stage keeps the clock; discovery and pre-commit time
                      are not counted.
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-800">Aging WIP</dt>
                    <dd>
                      Open delivery cards, aged in their current stage and compared with the p85 time delivered
                      cards spent in that stage for the selected window.
                    </dd>
                  </div>
                </dl>
              </InfoTip>
            </div>
          </div>
        </div>

        <div
          data-flow-sections
          role="group"
          aria-label="Flow sections"
          className="mb-3 flex flex-wrap gap-1 rounded-lg border border-slate-300 bg-surface p-1 shadow-sm"
        >
          {(
            [
              { id: 'cycle', label: 'Cycle time', Icon: Clock },
              { id: 'wip', label: 'Work in progress', Icon: Layers },
              { id: 'delivery', label: 'Delivery & forecast', Icon: TrendingUp },
            ] as { id: FlowSection; label: string; Icon: typeof Clock }[]
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              data-flow-section-tab={id}
              aria-pressed={metricsSection === id}
              onClick={() => setMetricsSection(id)}
              className={cn(
                'tap flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-meta font-semibold transition',
                metricsSection === id
                  ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
              )}
            >
              <Icon size={14} aria-hidden />
              {label}
            </button>
          ))}
        </div>

        {records.length === 0 ? (
          <div className="rounded-lg border border-slate-300 bg-surface px-4 py-6 text-meta text-slate-600 shadow-sm">
            This board has no cards yet. Flow is read from the moves, so there is nothing to show.
          </div>
        ) : (
          <>
            {metricsSection === 'cycle' && (
              <div data-flow-section="cycle">
                <CycleScatter
                  records={records}
                  since={since}
                  openItem={openItem}
                  selectedItemId={selectedItemId}
                  typeFor={typeFor}
                  typeOrder={typeOrder}
                  service={serviceLine}
                  focusWeek={cycleWeekFocus}
                />

                <div className="mb-3 grid gap-3 lg:grid-cols-12">
                  <div className="flex min-w-0 lg:col-span-7">
                    <StageCycleTime
                      summaries={stageSummaries}
                      cycle={summary.cycle}
                      cards={cycles.length}
                      className={cn(ROW_PANEL, 'flex flex-col')}
                    />
                  </div>
                  <div className="flex min-w-0 lg:col-span-5">
                    <CycleHistogram
                      cycles={cycles}
                      p50={summary.cycle.p50}
                      p85={summary.cycle.p85}
                      service={serviceLine}
                      className={cn(ROW_PANEL, 'flex flex-col')}
                    />
                  </div>
                </div>

                <WeeklyCycleRange
                  weeks={cycleByWeek(records, buckets)}
                  cap={cycleCap}
                  median={summary.cycle.p50}
                  focus={cycleWeekFocus}
                  onFocus={setCycleWeekFocus}
                />
              </div>
            )}

            {metricsSection === 'wip' && (
              <div data-flow-section="wip">
                <AgingWipByStage
                  entries={stageAgingEntries}
                  summaries={stageSummaries}
                  typeFor={typeFor}
                  typeOrder={typeOrder}
                  openItem={openItem}
                  selectedItemId={selectedItemId}
                />

                <div className="mb-3 grid gap-3 lg:grid-cols-12">
                  <div className="flex min-w-0 lg:col-span-7">
                    <CardsInFlight
                      entries={stageAgingEntries}
                      summaries={stageSummaries}
                      typeFor={typeFor}
                      openItem={openItem}
                      selectedItemId={selectedItemId}
                      className={ROW_PANEL}
                    />
                  </div>
                  <div className="flex min-w-0 lg:col-span-5">
                    <WipAging
                      records={records}
                      buckets={buckets}
                      now={now}
                      className={ROW_PANEL}
                    />
                  </div>
                </div>

                <Panel
                  title="Cumulative flow"
              note="Where the work stood at the end of each week. A rejected card shows as work moving back."
            >
              <div className="flex gap-1.5">
                {flow.map((counts, i) => {
                  const total = STAGES.reduce((sum, s) => sum + counts[s], 0)
                  return (
                    <div key={buckets[i]} data-flow-bucket className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="text-center text-micro font-bold tabular-nums text-slate-600">{total}</div>
                      <div className="flex h-36 flex-col justify-end">
                        {/* Stacked in the board's own order — Backlog at the top, down through Not
                            Started and In Progress, to Done at the bottom — so a column on the board
                            and a band here are read the same way round. The legend below lists them
                            in that order too. */}
                        <div className="flex flex-col" style={{ height: `${(total / tallest) * 100}%` }}>
                          {STAGES.map((stage) =>
                            counts[stage] === 0 ? null : (
                              <div
                                key={stage}
                                title={`${STAGE_LABELS[stage]}: ${counts[stage]}`}
                                style={{
                                  height: `${(counts[stage] / Math.max(1, total)) * 100}%`,
                                  backgroundColor: STAGE_STACK[stage],
                                  // A hairline between bands, so a thin stage stays a band rather
                                  // than dissolving into the one above it.
                                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.65)',
                                }}
                              />
                            ),
                          )}
                        </div>
                      </div>
                      <div className="truncate text-center text-micro text-slate-600">{shortDate(buckets[i])}</div>
                    </div>
                  )
                })}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-slate-600">
                {STAGES.map((stage) => (
                  <span key={stage} className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: STAGE_STACK[stage] }} />
                    {STAGE_LABELS[stage]}
                  </span>
                ))}
              </div>
            </Panel>
              </div>
            )}

            {metricsSection === 'delivery' && (
              <div data-flow-section="delivery">
                <div className="mb-3 grid gap-3 lg:grid-cols-12">
                  <div className="flex min-w-0 lg:col-span-6">
            <Panel
              title="Throughput"
              note={`Cards that reached Done in each week: delivery, not activity. ${deliveredTotal} in ${delivered.length} week${delivered.length === 1 ? '' : 's'}; the busiest week had ${Math.max(...delivered)}.`}
              className={ROW_PANEL}
            >
              {deliveredTotal === 0 ? (
                <div className="text-meta text-slate-600">No cards reached Done in this window.</div>
              ) : (
              <div className="flex gap-1.5">
                {delivered.map((n, i) => (
                  <div key={buckets[i]} data-flow-week className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="text-center text-micro font-bold tabular-nums text-slate-600">{n}</div>
                    <div className="flex h-20 flex-col justify-end">
                      <div
                        className="flex w-full flex-col-reverse overflow-hidden rounded-sm"
                        style={{ height: `${Math.max(3, (n / busiest) * 100)}%` }}
                        title={`${n} delivered in the week ending ${shortDate(buckets[i])}`}
                      >
                        {n === 0 ? (
                          <div className="h-full w-full bg-slate-200" />
                        ) : (
                          throughputTypes.map((type) => {
                            const count = weekTypeCounts[i].get(type.id) ?? 0
                            if (count === 0) return null
                            return (
                              <div
                                key={type.id}
                                data-throughput-type={type.id}
                                style={{ height: `${(count / n) * 100}%`, backgroundColor: type.color }}
                                title={`${count} ${type.name}${count === 1 ? '' : 's'} in the week ending ${shortDate(buckets[i])}`}
                              />
                            )
                          })
                        )}
                      </div>
                    </div>
                    <div className="truncate text-center text-micro text-slate-600">{shortDate(buckets[i])}</div>
                  </div>
                ))}
              </div>
              )}
              <TypeLegend types={throughputTypes} />
            </Panel>
                  </div>
                  <div className="flex min-w-0 lg:col-span-6">
                    <FlowStability records={records} buckets={buckets} className={ROW_PANEL} />
                  </div>
                </div>

            {/* One planning row, not three stacked sections: the past reading (service level) sits
                beside the two questions about the future, and they share a window and a model. */}
            <Panel title="Forecast" note="The same window and throughput, read three ways.">
              <div className="grid gap-3 lg:grid-cols-3">
                <section data-sle className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 lg:row-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <div className="text-micro font-semibold uppercase tracking-wide text-slate-600">
                        Service level
                      </div>
                      <InfoTip
                        label="About service level"
                        triggerData={{ 'data-sle-info': '' }}
                        tipData={{ 'data-sle-note': '' }}
                      >
                        <p>
                          {serviceBasis === 'lead' ? 'Lead time: committed → done.' : 'Cycle time: In Progress → done.'}{' '}
                          Type a duration to read the share, or choose a confidence to read the duration.
                        </p>
                      </InfoTip>
                    </div>
                    <div className="flex items-center gap-1">
                      <select
                        aria-label="Service level share"
                        value={servicePreset ? String(serviceShareRounded) : 'custom'}
                        onChange={(event) => {
                          if (event.target.value === 'custom') {
                            setCustomShare(true)
                            return
                          }
                          setCustomShare(false)
                          setServiceShare(Number(event.target.value))
                        }}
                        className="tap rounded-md border border-slate-200 bg-surface px-1 py-0.5 text-micro text-slate-700 outline-none focus:ring-2 focus:ring-indigo-300"
                      >
                        {SERVICE_PRESETS.map((share) => (
                          <option key={share} value={share}>
                            {share}%
                          </option>
                        ))}
                        <option value="custom">Custom</option>
                      </select>
                      {showCustomShare && (
                        <input
                          type="number"
                          aria-label="Custom service level share"
                          min={1}
                          max={99}
                          step={1}
                          value={serviceShareRounded}
                          onChange={(event) => setServiceShare(Number(event.target.value))}
                          className="tap w-12 rounded-md border border-slate-200 bg-surface px-1 py-0.5 text-micro text-slate-700 outline-none focus:ring-2 focus:ring-indigo-300 pointer-coarse:w-16"
                        />
                      )}
                    </div>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-micro text-slate-600">
                    <span>Measured</span>
                    <div
                      role="group"
                      aria-label="Service level basis"
                      className="inline-flex overflow-hidden rounded-md border border-slate-200 bg-surface"
                    >
                      {(['cycle', 'lead'] as const).map((basis) => (
                        <button
                          key={basis}
                          type="button"
                          aria-pressed={serviceBasis === basis}
                          onClick={() => setServiceBasis(basis)}
                          className={cn(
                            'tap px-1.5 py-0.5 transition',
                            serviceBasis === basis ? 'bg-solid-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50',
                          )}
                        >
                          {basis === 'cycle' ? 'Cycle' : 'Lead'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <input
                      type="number"
                      aria-label="Service level days"
                      data-sle-days
                      min={0}
                      step={0.5}
                      value={dayDraft ?? serviceDayValue}
                      placeholder="—"
                      onFocus={() => setDayDraft(serviceDayValue)}
                      onChange={(event) => setDayDraft(event.target.value)}
                      onBlur={applyServiceDay}
                      onKeyDown={(event) => {
                        if (event.key !== 'Enter') return
                        event.preventDefault()
                        applyServiceDay()
                      }}
                      className="tap w-20 rounded-md border border-slate-200 bg-surface px-1 py-0.5 text-heading font-semibold tabular-nums text-slate-900 outline-none focus:ring-2 focus:ring-indigo-300"
                    />
                    <span className="text-meta text-slate-600">days or less</span>
                  </div>
                  <div
                    data-sle-line
                    className="mt-1 text-micro text-slate-600"
                    title={
                      serviceBasis === 'lead'
                        ? 'Committed to done, for the cards finished in this window'
                        : 'Entering In Progress to done, for the cards finished in this window'
                    }
                  >
                    {sle.days === undefined
                      ? 'No cards finished in this window.'
                      : `${shareLabel(sle.share)} of the ${sle.n} card${sle.n === 1 ? '' : 's'} finished here took this long or less ${
                          serviceBasis === 'lead' ? 'from commitment' : 'from entering In Progress'
                        }.`}
                  </div>
                  {sle.n > 0 && sle.n < MIN_SAMPLE && (
                    <div className="mt-1 inline-flex rounded-md bg-amber-100 px-1.5 py-0.5 text-micro font-medium text-amber-800">
                      Thin sample
                    </div>
                  )}
                </section>

                {/* The scope of both forecast questions, above the two cards it decides. It used
                    to sit inside the first one, which made it look like that card's own setting —
                    but it changes the open count both answers are read from. Service level does
                    not read it, so it is not part of this bar. */}
                <div
                  data-forecast-scope
                  className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 lg:col-span-2"
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <div className="text-micro font-semibold uppercase tracking-wide text-slate-600">
                      Forecast scope
                    </div>
                    <InfoTip label="About forecast scope">
                      <p>
                        Both questions count the cards still in play in {scopeName}, excluding discovery
                        work and cards not yet committed.
                      </p>
                    </InfoTip>
                  </div>
                </div>

                <section data-forecast className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <div className="text-micro font-semibold uppercase tracking-wide text-slate-600">
                        When all open cards are done
                      </div>
                      {forecast.ok && (
                        <InfoTip
                          label="About when all open cards are done"
                          triggerData={{ 'data-forecast-info': '' }}
                          tipData={{ 'data-forecast-note': '' }}
                        >
                          <p>
                            {forecast.trials.toLocaleString()} trials over {forecast.sampledWeeks} weeks.
                            Throughput is assumed weekly; dependencies are not modelled.
                          </p>
                        </InfoTip>
                      )}
                    </div>
                  </div>
                  <div data-forecast-scope-line className="mt-0.5 text-micro text-slate-500">
                    {remaining} open card{remaining === 1 ? '' : 's'} in {scopeName} ·{' '}
                    {flowWindow === 'all' ? 'all recorded history' : `${flowWindow} weeks of history`}
                  </div>
                  <div
                    data-forecast-date={forecast.ok ? 'p85' : undefined}
                    className="mt-2 text-heading font-semibold tabular-nums text-slate-900"
                  >
                    {forecast.ok ? calendarDate(forecast.dates.p85) : '—'}
                  </div>
                  {forecast.ok ? (
                    <>
                      <div className="mt-1 flex flex-wrap gap-x-3 text-micro text-slate-600">
                        <span>
                          50% <span data-forecast-date="p50">{calendarDate(forecast.dates.p50)}</span>
                        </span>
                        <span>
                          95% <span data-forecast-date="p95">{calendarDate(forecast.dates.p95)}</span>
                        </span>
                      </div>
                    </>
                  ) : (
                    <p data-forecast-refusal className="mt-1 text-micro text-slate-600">
                      {forecastRefusal(forecast.reason, forecast.weeks, forecast.delivered)}
                    </p>
                  )}
                </section>

                <section data-forecast-by className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                  <div className="flex items-center gap-1.5">
                    <div className="text-micro font-semibold uppercase tracking-wide text-slate-600">
                      Chance all open cards are done by a date
                    </div>
                    {by.ok && (
                      <InfoTip
                        label="About the chance by a date"
                        triggerData={{ 'data-forecast-by-info': '' }}
                        tipData={{ 'data-forecast-by-note': '' }}
                      >
                        <p>
                          {by.trials.toLocaleString()} trials over {by.sampledWeeks} weeks. Throughput is
                          assumed weekly; dependencies are not modelled.
                        </p>
                      </InfoTip>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-micro text-slate-600">
                    <input
                      type="date"
                      aria-label="Forecast date"
                      value={byDate}
                      onChange={(event) => setByDate(event.target.value)}
                      className="tap rounded-md border border-slate-200 bg-surface px-1 py-0.5 text-micro text-slate-700 outline-none focus:ring-2 focus:ring-indigo-300"
                    />
                    <span>at least</span>
                    <input
                      type="number"
                      aria-label="At least cards"
                      min={0}
                      max={remaining}
                      value={atLeast}
                      placeholder={String(remaining)}
                      onChange={(event) => setAtLeast(event.target.value)}
                      className="tap w-12 rounded-md border border-slate-200 bg-surface px-1 py-0.5 text-micro text-slate-700 outline-none focus:ring-2 focus:ring-indigo-300 pointer-coarse:w-16"
                    />
                  </div>
                  <div className="mt-2 text-heading font-semibold tabular-nums text-slate-900">
                    {by.ok ? `${Math.round(by.share * 100)}%` : '—'}
                  </div>
                  {by.ok ? (
                    <>
                      <div className="text-micro text-slate-500">
                        {by.atLeast === remaining
                          ? `chance all ${remaining} open card${remaining === 1 ? '' : 's'} are done by then`
                          : `chance of at least ${by.atLeast} of ${remaining} open card${remaining === 1 ? '' : 's'} by then`}
                      </div>
                      <div className="mt-1 text-micro text-slate-500">
                        50% {countAtMost(by.counts.p50)} · 85% {countAtMost(by.counts.p85)} · 95%{' '}
                        {countAtMost(by.counts.p95)}
                      </div>
                    </>
                  ) : (
                    <p data-forecast-by-refusal className="text-micro text-slate-600">
                      {by.reason === 'past-date'
                        ? 'Choose a date after today.'
                        : forecastRefusal(by.reason, by.weeks, by.delivered)}
                    </p>
                  )}
                </section>
              </div>
            </Panel>
              </div>
            )}

          </>
        )}
      </div>
    </div>
  )
}

/**
 * The shape of the cycle times, in whole days.
 *
 * A median and a p85 are two points; this is the distribution they came from. Empty days are drawn
 * so a bimodal flow — quick fixes and long features — is visible as two humps, and a single very
 * long card becomes a tail bucket rather than a chart nobody can read.
 */
