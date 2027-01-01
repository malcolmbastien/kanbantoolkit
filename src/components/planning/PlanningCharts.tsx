import type { InitiativePlanRecord, PlanningMonthDelivery } from '@/domain/initiativePlanning'
import type { SampleStats } from '@/domain/metrics'
import { STAGE_LABELS } from '@/domain/lanes'
import { cn } from '@/lib/utils'
import { days, monthShort } from '../metrics/format'

const DAY_MS = 86_400_000
const AGE_STAGES = ['committed', 'inProgress'] as const
const STAGE_COLOUR = {
  committed: 'var(--color-stage-committed)',
  inProgress: 'var(--color-stage-in-progress)',
}
export function TargetTimelineChart({
  buckets,
  targetDemand,
  forecastFinish,
  forecastOk,
}: {
  buckets: number[]
  targetDemand: number[]
  forecastFinish: number[]
  forecastOk: boolean
}) {
  const axisMax = Math.max(1, ...targetDemand, ...(forecastOk ? forecastFinish : [0]))
  const pct = (value: number) =>
    value <= 0 ? 0 : Math.max(3, Math.min(100, (value / axisMax) * 100))

  return (
    <div data-planning-target-timeline>
      <div className="flex gap-2">
        <div className="flex h-28 w-6 shrink-0 flex-col justify-between text-right text-micro tabular-nums text-slate-500">
          <span>{axisMax}</span>
          <span>{Math.round(axisMax / 2)}</span>
          <span>0</span>
        </div>
        <div className="grid min-w-0 flex-1 grid-cols-6 gap-2">
          {buckets.map((boundary, index) => {
            const targeted = targetDemand[index] ?? 0
            const finishing = forecastOk ? forecastFinish[index] ?? 0 : 0
            return (
              <div
                key={boundary}
                data-planning-target-month={index}
                className="flex min-w-0 flex-col rounded-lg border border-slate-100 bg-slate-50/50 px-1.5 pb-1.5 pt-2"
              >
                <div className="relative flex h-24 items-end justify-center gap-1 border-b border-slate-200">
                  <span
                    data-planning-target-demand={targeted}
                    title={`${targeted} targeted by ${monthShort(boundary)}`}
                    className="w-3.5 rounded-t-sm bg-solid-indigo-500"
                    style={{ height: `${pct(targeted)}%` }}
                  />
                  <span
                    data-planning-forecast-finish={forecastOk ? finishing : undefined}
                    title={
                      forecastOk
                        ? `${finishing} forecast p85 finishes by ${monthShort(boundary)}`
                        : 'Not enough history to forecast finishes'
                    }
                    className={cn(
                      'w-3.5 rounded-t-sm',
                      forecastOk ? 'bg-solid-emerald-500' : 'bg-slate-200',
                    )}
                    style={{ height: `${pct(finishing)}%` }}
                  />
                </div>
                <div className="mt-1.5 text-center text-micro tabular-nums leading-tight text-slate-700">
                  <div className="font-semibold">{targeted} targeted</div>
                  <div className="text-slate-500">
                    {forecastOk ? `${finishing} finish p85` : 'forecast —'}
                  </div>
                </div>
                <div className="mt-0.5 text-center text-micro text-slate-500">{monthShort(boundary)}</div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-slate-600">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm bg-solid-indigo-500" /> targeted by target end / due date
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm bg-solid-emerald-500" /> forecast p85 finish
        </span>
      </div>
    </div>
  )
}

export function InitiativeAgeChart({
  records,
  delivery,
  now,
  categoryFor,
  openItem,
}: {
  records: InitiativePlanRecord[]
  delivery: SampleStats
  now: number
  categoryFor: (categoryId: string | undefined) => { name: string; color: string }
  openItem: (id: string | null) => void
}) {
  const entries = records.flatMap((record) => {
    if (record.committedAt === undefined || record.archived) return []
    if (record.stage !== 'committed' && record.stage !== 'inProgress') return []
    return [
      {
        record,
        stage: record.stage as (typeof AGE_STAGES)[number],
        ageDays: Math.max(0, (now - record.committedAt) / DAY_MS),
      },
    ]
  })
  const maxAge = Math.max(1, ...entries.map((entry) => entry.ageDays), delivery.p85 ?? 0, delivery.p50 ?? 0)
  const scaleMax = Math.max(1, Math.ceil(maxAge))
  const pct = (value: number | undefined) =>
    value === undefined ? 0 : Math.max(0, Math.min(100, (value / scaleMax) * 100))
  const p50 = delivery.n > 0 ? delivery.p50 : undefined
  const p85 = delivery.n > 0 ? delivery.p85 : undefined
  const categories = [
    ...new Map(
      entries.map((entry) => {
        const meta = categoryFor(entry.record.categoryId)
        return [entry.record.categoryId ?? '', meta] as const
      }),
    ).entries(),
  ]

  if (entries.length === 0) {
    return <div className="text-meta text-slate-600">No committed open initiatives in this scope.</div>
  }

  return (
    <div data-planning-age-chart>
      <div className="grid grid-cols-[1.75rem_minmax(0,1fr)_minmax(0,1fr)] gap-x-3">
        <div />
        {AGE_STAGES.map((stage) => {
          const count = entries.filter((entry) => entry.stage === stage).length
          return (
            <div
              key={`${stage}-head`}
              data-planning-age-stage={stage}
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
        <div className="flex h-40 flex-col justify-between pb-3 pt-4 text-right text-micro tabular-nums text-slate-500">
          <span>{scaleMax}d</span>
          <span>{Math.round(scaleMax / 2)}d</span>
          <span>0d</span>
        </div>
        {AGE_STAGES.map((stage) => {
          const list = entries.filter((entry) => entry.stage === stage)
          return (
            <div
              key={`${stage}-plot`}
              data-planning-age-plot={stage}
              className="relative h-40 overflow-hidden rounded-md border border-slate-100 bg-slate-50/50"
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
                  style={{ bottom: `${pct(p50 ?? 0)}%`, height: `${Math.max(0, pct(p85) - pct(p50 ?? 0))}%` }}
                />
              )}
              {p85 !== undefined && (
                <span
                  data-planning-age-p85={stage}
                  title={`Delivery p85: ${days(p85)}`}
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
                  data-planning-age-p50={stage}
                  title={`Delivery p50: ${days(p50)}`}
                  className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-400"
                  style={{ bottom: `${pct(p50)}%` }}
                />
              )}
              {list.map((entry, index) => {
                const category = categoryFor(entry.record.categoryId)
                const past = p85 !== undefined && entry.ageDays > p85
                const x = list.length === 1 ? 50 : 16 + (index / (list.length - 1)) * 68
                return (
                  <button
                    key={entry.record.id}
                    type="button"
                    data-planning-age-card={entry.record.id}
                    data-planning-age-past={past ? '' : undefined}
                    aria-label={`${entry.record.title} (${category.name}): ${days(entry.ageDays)} since commitment${past ? ', past p85' : ''}`}
                    title={`${entry.record.title} — ${days(entry.ageDays)} since commitment${past ? ' · past p85' : ''}`}
                    onClick={() => openItem(entry.record.id)}
                    className="tap absolute grid h-5 w-5 -translate-x-1/2 translate-y-1/2 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                    style={{ left: `${x}%`, bottom: `${pct(entry.ageDays)}%` }}
                  >
                    <span
                      className={cn(
                        'block h-2.5 w-2.5 rounded-full border border-white shadow-sm',
                        past && 'ring-2 ring-rose-600 ring-offset-1',
                      )}
                      style={{ backgroundColor: category.color }}
                    />
                  </button>
                )
              })}
              </div>
            </div>
          )
        })}
        <div />
        {AGE_STAGES.map((stage) => (
          <div key={`${stage}-foot`} className="pt-1 text-micro leading-tight text-slate-600">
            {delivery.n > 0 ? `p50 ${days(p50)} · p85 ${days(p85)}` : 'No delivered history yet'}
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-slate-600">
        {categories.map(([id, meta]) => (
          <span key={id || 'none'} className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.color }} />
            {meta.name}
          </span>
        ))}
        <span className="flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full ring-2 ring-rose-600 ring-offset-1" /> past p85
        </span>
      </div>
    </div>
  )
}

export function CommitmentsDeliveriesChart({
  buckets,
  commitments,
  deliveries,
  openSeries,
  openNow,
}: {
  buckets: number[]
  commitments: number[]
  deliveries: number[]
  openSeries: number[]
  openNow: number
}) {
  const net = deliveries.map((count, index) => count - commitments[index])
  const maxAbs = Math.max(1, ...net.map((value) => Math.abs(value)))
  const committedTotal = commitments.reduce((sum, count) => sum + count, 0)
  const deliveredTotal = deliveries.reduce((sum, count) => sum + count, 0)
  const maxOpen = Math.max(1, ...openSeries)
  const labelEvery = Math.max(1, Math.ceil(buckets.length / 6))

  return (
    <div data-planning-net-flow>
      <div className="mb-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-micro text-slate-600">
        <span>
          Open WIP <span className="font-semibold tabular-nums text-slate-900">{openNow}</span>
        </span>
        <span>
          Committed in window <span className="font-semibold tabular-nums text-slate-800">{committedTotal}</span>
        </span>
        <span>
          Delivered <span className="font-semibold tabular-nums text-emerald-700">{deliveredTotal}</span>
        </span>
        <span>
          Net{' '}
          <span
            className={cn(
              'font-semibold tabular-nums',
              deliveredTotal - committedTotal >= 0 ? 'text-emerald-700' : 'text-rose-700',
            )}
          >
            {deliveredTotal - committedTotal >= 0 ? '+' : ''}
            {deliveredTotal - committedTotal}
          </span>
        </span>
      </div>
      <div className="relative">
        <div className="flex gap-1">
          <div className="flex h-28 w-6 shrink-0 flex-col justify-between text-right text-micro tabular-nums text-slate-500">
            <span>+{maxAbs}</span>
            <span>0</span>
            <span>-{maxAbs}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="relative h-28">
              <span className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-slate-300" />
              <div className="relative flex h-full items-stretch gap-1">
                {net.map((value, index) => (
                  <div
                    key={buckets[index]}
                    data-planning-net={value}
                    className="relative flex h-full min-w-0 flex-1"
                    title={`Month ending ${monthShort(buckets[index])}: ${commitments[index]} committed, ${deliveries[index]} delivered, net ${value >= 0 ? '+' : ''}${value}`}
                  >
                    {value > 0 && (
                      <span
                        className="absolute bottom-1/2 left-1/2 w-4 max-w-full -translate-x-1/2 rounded-t-sm bg-solid-emerald-500"
                        style={{ height: `${(value / maxAbs) * 50}%` }}
                      />
                    )}
                    {value < 0 && (
                      <span
                        className="absolute left-1/2 top-1/2 w-4 max-w-full -translate-x-1/2 rounded-b-sm bg-rose-400"
                        style={{ height: `${(Math.abs(value) / maxAbs) * 50}%` }}
                      />
                    )}
                  </div>
                ))}
              </div>
              <svg
                data-planning-open-series
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <polyline
                  fill="none"
                  stroke="var(--color-indigo-400)"
                  strokeWidth={1.5}
                  vectorEffect="non-scaling-stroke"
                  points={openSeries
                    .map((value, index) => {
                      const x = ((index + 0.5) / openSeries.length) * 100
                      const y = 100 - (value / maxOpen) * 100
                      return `${x},${y}`
                    })
                    .join(' ')}
                />
              </svg>
            </div>
          </div>
        </div>
        <div className="mt-1 flex gap-1 pl-[1.75rem] text-micro text-slate-500">
          {buckets.map((boundary, index) => (
            <span key={boundary} className="min-w-0 flex-1 text-center">
              {index % labelEvery === 0 || index === buckets.length - 1 ? monthShort(boundary) : ''}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-slate-600">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm bg-solid-emerald-500" /> deliveries ahead
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm bg-rose-400" /> commitments ahead
        </span>
        <span className="flex items-center gap-1">
          <span className="h-0.5 w-3 bg-indigo-400" /> open WIP
        </span>
      </div>
    </div>
  )
}

export function DeliveryTimeByMonthChart({
  periods,
  median,
  p85,
}: {
  periods: PlanningMonthDelivery[]
  median?: number
  p85?: number
}) {
  const drawn = periods.some((period) => period.n > 0)
  if (!drawn) {
    return <div className="text-meta text-slate-600">No delivered initiatives in this window.</div>
  }
  const cap = Math.max(
    1,
    Math.ceil(Math.max(...periods.map((period) => period.p85 ?? period.max ?? 0), p85 ?? 0, median ?? 1)),
  )
  const labelEvery = Math.max(1, Math.ceil(periods.length / 6))

  return (
    <div data-planning-delivery-trend>
      <div className="flex gap-2">
        <div className="flex h-36 w-7 shrink-0 flex-col justify-between text-right text-micro tabular-nums text-slate-500">
          <span>{cap}d</span>
          <span>{Math.round(cap / 2)}d</span>
          <span>0d</span>
        </div>
        <div className="relative h-36 min-w-0 flex-1">
          <div className="flex h-full items-end gap-1">
            {periods.map((period) => {
              const min = period.min === undefined ? 0 : Math.min(period.min, cap)
              const max = period.max === undefined ? 0 : Math.min(period.max, cap)
              return (
                <div
                  key={period.at}
                  data-planning-delivery-month-value={period.at}
                  className="relative h-full min-w-0 flex-1 rounded-sm"
                  title={
                    period.n === 0
                      ? `Month ending ${monthShort(period.at)}: no deliveries`
                      : `Month ending ${monthShort(period.at)}: ${period.n} delivered · median ${days(period.p50)} · p85 ${days(period.p85)}`
                  }
                >
                  {period.n > 0 && (
                    <>
                      <span
                        className="absolute left-1/2 w-px -translate-x-1/2 bg-slate-400"
                        style={{
                          bottom: `${(min / cap) * 100}%`,
                          height: `${Math.max(0, ((max - min) / cap) * 100)}%`,
                        }}
                      />
                      <span
                        data-planning-delivery-box
                        className="absolute left-1/2 w-3/5 -translate-x-1/2 rounded-sm bg-emerald-200/80"
                        style={{
                          bottom: `${((period.p25 ?? 0) / cap) * 100}%`,
                          height: `${Math.max(1, (((period.p75 ?? 0) - (period.p25 ?? 0)) / cap) * 100)}%`,
                        }}
                      />
                      <span
                        data-planning-delivery-median-line
                        className="absolute left-1/2 w-3/5 -translate-x-1/2 border-t-2 border-slate-700"
                        style={{ bottom: `${((period.p50 ?? 0) / cap) * 100}%` }}
                      />
                    </>
                  )}
                </div>
              )
            })}
          </div>
          {median !== undefined && (
            <span
              data-planning-delivery-median
              className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-500"
              style={{ bottom: `${Math.min(100, (median / cap) * 100)}%` }}
            >
              <span className="absolute right-0 -top-2 bg-surface px-1 text-micro tabular-nums text-slate-600">
                median {days(median)}
              </span>
            </span>
          )}
          {p85 !== undefined && (
            <span
              data-planning-delivery-p85
              className="pointer-events-none absolute inset-x-0 border-t border-rose-400"
              style={{ bottom: `${Math.min(100, (p85 / cap) * 100)}%` }}
            >
              <span className="absolute left-0 -top-2 bg-surface px-1 text-micro tabular-nums text-rose-600">
                p85 {days(p85)}
              </span>
            </span>
          )}
        </div>
      </div>
      <div className="mt-1 flex gap-1 pl-9 text-micro text-slate-500">
        {periods.map((period, index) => (
          <span key={period.at} className="min-w-0 flex-1 text-center">
            {index % labelEvery === 0 || index === periods.length - 1 ? monthShort(period.at) : ''}
          </span>
        ))}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-slate-600">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm bg-emerald-200" /> middle half
        </span>
        <span className="flex items-center gap-1">
          <span className="h-0.5 w-2 bg-solid-slate-700" /> median
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-px bg-slate-400" /> range
        </span>
      </div>
    </div>
  )
}
