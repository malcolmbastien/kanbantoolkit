import {
  MIN_SAMPLE,
  STAGE_TIME_STAGES,
  type StageAgingEntry,
  type StageTimeStage,
  type StageTimeSummary,
} from '@/domain/metrics'
import { STAGE_LABELS } from '@/domain/lanes'
import type { IssueType } from '@/domain/types'
import { usePhone } from '@/lib/viewport'
import { cn } from '@/lib/utils'
import { Panel, TypeLegend } from './Charts'
import { days } from './format'

const STAGE_COLOUR: Record<StageTimeStage, string> = {
  committed: 'var(--color-chart-committed)',
  inProgress: 'var(--color-chart-in-progress)',
}

/**
 * Delivered cards' time in each delivery stage: the typical value and the tail.
 *
 * The stage list is always Committed and In Progress, so the card is deliberately compact: the
 * rows carry the reading, a shared day axis anchors the scale, and a footer states the overall
 * cycle reading. The footer sits at the bottom of the card when a taller neighbour stretches the
 * row, so the space below two rows is used rather than left blank.
 */
export function StageCycleTime({
  summaries,
  cycle,
  cards,
  className,
}: {
  summaries: StageTimeSummary[]
  /** The overall cycle-time sample, shown in the footer beside the per-stage rows. */
  cycle?: { p50?: number; p85?: number; p95?: number }
  cards?: number
  className?: string
}) {
  const maxValue = Math.max(1, ...summaries.flatMap((summary) => [summary.p95 ?? 0, summary.p50 ?? 0]))
  const scaleMax = Math.ceil(maxValue)
  const hasSample = summaries.some((summary) => summary.n > 0)
  const pct = (value: number | undefined) =>
    value === undefined ? 0 : Math.max(0, Math.min(100, (value / scaleMax) * 100))
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((share) => Math.round(scaleMax * share))

  return (
    <Panel
      title="Stage cycle time"
      note="Delivered cards in this window, by delivery stage, in days. Typical is the median; p85 and p95 are the tail. A card that never entered a stage is not in that stage's sample."
      className={cn('flex flex-col', className)}
    >
      {!hasSample ? (
        <div className="text-meta text-slate-600">No delivered cards in this window yet.</div>
      ) : (
        <div data-stage-cycle-time className="flex flex-1 flex-col">
          <div className="space-y-4 sm:space-y-5">
            {summaries.map((summary) => {
              const label = STAGE_LABELS[summary.stage]
              const colour = STAGE_COLOUR[summary.stage]
              const thin = summary.n > 0 && summary.n < MIN_SAMPLE
              return (
                <div
                  key={summary.stage}
                  data-stage-cycle-row={summary.stage}
                  className="grid items-center gap-x-3 gap-y-1 sm:grid-cols-[5.5rem_minmax(0,1fr)_9rem]"
                >
                  <div className="flex items-center gap-1.5 text-micro font-semibold text-slate-700">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: colour }} />
                    {label}
                  </div>
                  {summary.n === 0 ? (
                    <div className="text-micro text-slate-500">No cards entered {label.toLowerCase()} in this sample.</div>
                  ) : (
                    <div className="flex h-5 items-center" data-stage-cycle-track>
                      <div className="relative h-2 w-full rounded-full bg-slate-100">
                        <span
                          className="absolute inset-y-0 left-0 rounded-full opacity-45"
                          style={{ width: `${pct(summary.p95)}%`, backgroundColor: colour }}
                        />
                        {summary.p85 !== undefined && (
                          <span
                            data-stage-cycle-p85
                            className="pointer-events-none absolute -top-1 h-4 w-0.5 -translate-x-1/2 rounded-full bg-solid-rose-600 shadow-[0_0_0_1px_rgba(255,255,255,0.85)]"
                            style={{ left: `${pct(summary.p85)}%` }}
                            title={`${label} p85: ${days(summary.p85)}`}
                          />
                        )}
                        {summary.p50 !== undefined && (
                          <span
                            data-stage-cycle-median
                            className="pointer-events-none absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface"
                            style={{ left: `${pct(summary.p50)}%`, backgroundColor: colour }}
                            title={`${label} median: ${days(summary.p50)}`}
                          />
                        )}
                      </div>
                    </div>
                  )}
                  <div className="text-right text-micro tabular-nums text-slate-600 sm:leading-tight">
                    <div className="font-semibold text-slate-800">median {days(summary.p50)}</div>
                    {summary.n > 0 && (
                      <div>
                        p85 {days(summary.p85)} · p95 {days(summary.p95)} · {summary.n} cards
                        {thin ? ' · thin sample' : ''}
                      </div>
                    )}
                    {summary.n === 0 && <div>0 cards</div>}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-auto">
            <div className="mt-4 grid grid-cols-[5.5rem_minmax(0,1fr)_9rem] gap-x-3 border-t border-slate-100 pt-2 text-micro tabular-nums text-slate-500">
              <span />
              <span className="flex justify-between">
                {ticks.map((tick, index) => (
                  <span key={index}>{tick}d</span>
                ))}
              </span>
              <span />
            </div>
            {cycle?.p50 !== undefined && (
              <div
                data-stage-cycle-overall
                className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-slate-100 pt-2 text-micro text-slate-500"
              >
                <span>
                  Overall cycle time:{' '}
                  <strong className="font-semibold tabular-nums text-slate-700">
                    median {days(cycle.p50)}
                  </strong>{' '}
                  · <span className="tabular-nums">p85 {days(cycle.p85)}</span> ·{' '}
                  <span className="tabular-nums">p95 {days(cycle.p95)}</span>
                </span>
                {cards !== undefined && <span className="tabular-nums">{cards} cards</span>}
              </div>
            )}
          </div>
        </div>
      )}
    </Panel>
  )
}

/**
 * Open cards by stage, aged against the historical time delivered cards spent in that stage.
 *
 * A dot is one card in Committed or In Progress at its age in that stage. The tinted bands are
 * the stage's p50 and p85 from the same delivered sample as Stage cycle time, so the line a dot
 * crosses is the line that panel reports.
 */
export function AgingWipByStage({
  entries,
  summaries,
  typeFor,
  typeOrder,
  openItem,
  selectedItemId,
}: {
  entries: StageAgingEntry[]
  summaries: StageTimeSummary[]
  typeFor: (id: string) => IssueType
  typeOrder: Map<string, number>
  openItem: (id: string | null) => void
  selectedItemId: string | null
}) {
  const phone = usePhone()
  const byStage = new Map<StageTimeStage, StageAgingEntry[]>(STAGE_TIME_STAGES.map((stage) => [stage, []]))
  for (const entry of entries) byStage.get(entry.stage)!.push(entry)
  const summaryFor = (stage: StageTimeStage) => summaries.find((summary) => summary.stage === stage)
  const maxAge = Math.max(
    1,
    ...entries.map((entry) => entry.ageDays),
    ...summaries.flatMap((summary) => [summary.p85 ?? 0, summary.p95 ?? 0]),
  )
  const scaleMax = Math.ceil(maxAge)
  const pct = (value: number | undefined) =>
    value === undefined ? 0 : Math.max(0, Math.min(100, (value / scaleMax) * 100))
  const types = [
    ...new Map(
      entries.map((entry) => {
        const type = typeFor(entry.id)
        return [type.id, type] as const
      }),
    ).values(),
  ].sort(
    (a, b) => (typeOrder.get(a.id) ?? 999) - (typeOrder.get(b.id) ?? 999) || a.name.localeCompare(b.name),
  )

  return (
    <Panel
      title="Aging WIP by stage"
      note="Open cards, aged from entering their current stage. The tinted bands mark the p50 and p85 time delivered cards spent in that stage for this window; dots past p85 are ringed in rose. Blocked cards carry a rose outer ring."
    >
      <div data-aging-wip>
        <div className="grid grid-cols-[1.75rem_minmax(0,1fr)_minmax(0,1fr)] gap-x-3">
          <div />
          {STAGE_TIME_STAGES.map((stage) => {
            const count = byStage.get(stage)!.length
            return (
              <div
                key={`${stage}-head`}
                data-aging-wip-stage={stage}
                className="flex min-w-0 items-center gap-1.5 pb-1 text-micro font-semibold text-slate-700"
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: STAGE_COLOUR[stage] }}
                />
                <span className="truncate">{STAGE_LABELS[stage]}</span>
                <span className="ml-auto shrink-0 rounded-full bg-slate-100 px-1.5 py-px text-micro font-semibold tabular-nums text-slate-700">
                  {count} open
                </span>
              </div>
            )
          })}

          <div className="flex h-48 flex-col justify-between pb-3 pt-4 text-right text-micro tabular-nums text-slate-500">
            <span>{scaleMax}d</span>
            <span>{Math.round(scaleMax / 2)}d</span>
            <span>0d</span>
          </div>

          {STAGE_TIME_STAGES.map((stage) => {
            const summary = summaryFor(stage)
            const list = byStage.get(stage)!
            const p50 = summary?.n ? summary.p50 : undefined
            const p85 = summary?.n ? summary.p85 : undefined
            const label = STAGE_LABELS[stage]
            return (
              <div
                key={`${stage}-plot`}
                data-aging-wip-plot={stage}
                className="relative h-48 overflow-hidden rounded-md border border-slate-100 bg-slate-50/50"
              >
                <div className="absolute inset-x-0 bottom-3 top-4">
                {p50 !== undefined && (
                  <span
                    className="pointer-events-none absolute inset-x-0 bottom-0 bg-emerald-50/70"
                    style={{ height: `${pct(p50)}%` }}
                  />
                )}
                {p85 !== undefined && (
                  <span
                    className="pointer-events-none absolute inset-x-0 bg-amber-50/70"
                    style={{
                      bottom: `${pct(p50 ?? 0)}%`,
                      height: `${Math.max(0, pct(p85) - pct(p50 ?? 0))}%`,
                    }}
                  />
                )}
                {p85 !== undefined && (
                  <span
                    data-aging-wip-p85={stage}
                    title={`${label} historical p85: ${days(p85)}`}
                    className="pointer-events-none absolute inset-x-0 border-t-2 border-rose-500"
                    style={{ bottom: `${pct(p85)}%` }}
                  />
                )}
                {p85 !== undefined && (
                  <span
                    className="pointer-events-none absolute inset-x-0 top-0 bg-rose-50/60"
                    style={{ bottom: `${pct(p85)}%` }}
                  />
                )}
                {p50 !== undefined && (
                  <span
                    data-aging-wip-p50={stage}
                    title={`${label} historical p50: ${days(p50)}`}
                    className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-400"
                    style={{ bottom: `${pct(p50)}%` }}
                  />
                )}
                {list.map((entry, index) => {
                  const past = p85 !== undefined && entry.ageDays > p85
                  const type = typeFor(entry.id)
                  const x = list.length === 1 ? 50 : 16 + (index / (list.length - 1)) * 68
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      data-aging-wip-card={entry.id}
                      data-aging-wip-past={past ? '' : undefined}
                      data-aging-wip-blocked={entry.blocked ? '' : undefined}
                      aria-label={`${entry.title} (${type.name}): ${days(entry.ageDays)} in ${label}${past ? ', past p85' : ''}${entry.blocked ? ', blocked' : ''}`}
                      title={`${entry.title} — ${days(entry.ageDays)} in ${label}${past ? ' · past p85' : ''}${entry.blocked ? ' · blocked' : ''}`}
                      onClick={() => openItem(entry.id)}
                      className="tap absolute grid h-5 w-5 -translate-x-1/2 translate-y-1/2 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                      style={{ left: `${x}%`, bottom: `${pct(entry.ageDays)}%` }}
                    >
                      <span
                        className={cn(
                          'block h-2.5 w-2.5 rounded-full border border-white shadow-sm',
                          entry.blocked && 'ring-2 ring-rose-300 ring-offset-1',
                          past && 'ring-2 ring-rose-600 ring-offset-1',
                          selectedItemId === entry.id && 'ring-2 ring-slate-900 ring-offset-1',
                        )}
                        style={{ backgroundColor: type.color }}
                      />
                    </button>
                  )
                })}
                </div>
              </div>
            )
          })}

          <div />
          {STAGE_TIME_STAGES.map((stage) => {
            const summary = summaryFor(stage)
            const list = byStage.get(stage)!
            const thin = Boolean(summary && summary.n > 0 && summary.n < MIN_SAMPLE)
            return (
              <div key={`${stage}-foot`} className="pt-1 text-micro leading-tight text-slate-600">
                {summary && summary.n > 0 ? (
                  <>
                    p50 {days(summary.p50)} · p85 {days(summary.p85)}
                    {thin ? ' · thin sample' : ''}
                  </>
                ) : (
                  'No delivered history in this window'
                )}
                {list.length === 0 && <div className="text-slate-500">No cards in this stage.</div>}
              </div>
            )
          })}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-slate-600">
          <TypeLegend types={types} />
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full ring-2 ring-rose-600 ring-offset-1" /> past p85
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full ring-2 ring-rose-300 ring-offset-1" /> blocked
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-px border-l border-dashed border-slate-400" /> p50
            <span className="ml-1 h-2 w-px bg-solid-rose-500" /> p85
          </span>
          {phone && <span className="w-full text-slate-500">Tap a dot to open the card.</span>}
        </div>
        {entries.length === 0 && (
          <div className="mt-1 text-meta text-slate-600">No work in flight.</div>
        )}
      </div>
    </Panel>
  )
}
