/**
 * The Flow view's charts.
 *
 * Isolated from the page's composition: each takes the reading it draws and returns markup, so the
 * page decides what to show and the chart decides how a histogram, a band or a scatter reads.
 * The formatters it shares with the page live in `./format` (task 270).
 */

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  cardStageTimes,
  histogram,
  MIN_FORECAST_DELIVERED,
  MIN_FORECAST_WEEKS,
  MIN_SAMPLE,
  scatterPoints,
  throughputStability,
  WEEK_MS,
  type CycleWeek,
  type FlowRecord,
  type ScatterPoint,
} from '@/domain/metrics'
import { scatterFrame, scatterReading } from '@/domain/scatterChart'
import { usePhone } from '@/lib/viewport'
import { InfoTip } from './InfoTip'
import { cn } from '@/lib/utils'
import type { IssueType } from '@/domain/types'
import { days, shareLabel, shortDate } from './format'

export function CycleHistogram({
  cycles,
  p50,
  p85,
  service,
  className,
}: {
  cycles: number[]
  p50?: number
  p85?: number
  service?: { share: number; days: number }
  className?: string
}) {
  const buckets = histogram(cycles, 1, 60)
  if (buckets.length === 0) {
    return (
      <Panel
        title="Cycle time distribution"
        note="Delivered cards, in one-day buckets."
        className={className}
      >
        <div className="text-meta text-slate-600">No cycle times in this window yet.</div>
      </Panel>
    )
  }

  const tallest = Math.max(1, ...buckets.map((bucket) => bucket.count))
  const peak = buckets.reduce((best, bucket) => (bucket.count > best.count ? bucket : best), buckets[0])
  const longest = Math.max(...cycles)
  const peakLabel = peak.tail
    ? `${peak.from}+ days`
    : peak.from === peak.to - 1
      ? `${peak.from} day${peak.from === 1 ? '' : 's'}`
      : `${peak.from}–${peak.to - 1} days`
  const marker = (value: number | undefined) =>
    value === undefined ? undefined : Math.min(buckets.length - 1, Math.max(0, Math.floor(value)))
  const medianIndex = marker(p50)
  const p85Index = marker(p85)
  const serviceIndex = marker(service?.days)
  const serviceMarkerKind = service?.share === 85 ? 'p85' : 'service'
  const noteText = `Delivered cards in one-day buckets. Most finished in ${peakLabel}; the longest took ${days(longest)}.${
    cycles.length < MIN_SAMPLE ? ` Only ${cycles.length} card${cycles.length === 1 ? '' : 's'} — a thin sample.` : ''
  }`

  return (
    <Panel
      title="Cycle time distribution"
      note={noteText}
      className={cn('flex flex-col', className)}
    >
      <div className="flex flex-1 flex-col">
      <div data-cycle-histogram className="relative">
        {/* The markers belong to the plot, not the axis: a 2px line through the labels would be
            a second chart. */}
        <div className="relative h-24">
        <div className="flex h-full items-end gap-px">
          {buckets.map((bucket) => (
            <div
              key={bucket.from}
              data-cycle-histogram-bar
              className="flex h-full min-w-0 flex-1 flex-col justify-end"
              title={`${bucket.tail ? `${bucket.from}+` : `${bucket.from}–${bucket.to - 1}`} days: ${bucket.count} card${bucket.count === 1 ? '' : 's'}`}
            >
              <div
                className={cn('rounded-sm', bucket.count === 0 ? 'bg-slate-100' : 'bg-solid-indigo-500')}
                style={{ height: `${bucket.count === 0 ? 2 : Math.max(3, (bucket.count / tallest) * 100)}%` }}
              />
            </div>
          ))}
        </div>
        {medianIndex !== undefined && service?.share !== 50 && (
          <span
            data-cycle-marker="p50"
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-solid-slate-600 shadow-[0_0_0_1px_rgba(255,255,255,0.85)]"
            style={{ left: `${((medianIndex + 0.5) / buckets.length) * 100}%` }}
            title={`p50: ${days(p50)}`}
          />
        )}
        {serviceIndex !== undefined && service !== undefined ? (
          <span
            data-cycle-marker={serviceMarkerKind}
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-solid-rose-600 shadow-[0_0_0_1px_rgba(255,255,255,0.85)]"
            style={{ left: `${((serviceIndex + 0.5) / buckets.length) * 100}%` }}
            title={`${shareLabel(service.share)} service level: ${days(service.days)}`}
          />
        ) : (
          p85Index !== undefined && (
            <span
              data-cycle-marker="p85"
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-solid-rose-600 shadow-[0_0_0_1px_rgba(255,255,255,0.85)]"
              style={{ left: `${((p85Index + 0.5) / buckets.length) * 100}%` }}
              title={`p85: ${days(p85)}`}
            />
          )
        )}
        </div>
        <div className="mt-1 flex justify-between text-micro text-slate-600">
          <span>0d</span>
          <span>{buckets.length > 1 ? `${buckets[buckets.length - 1].tail ? `${buckets[buckets.length - 1].from}+` : `${buckets[buckets.length - 1].to - 1}`}d` : '1d'}</span>
        </div>
        <div className="mt-0.5 text-center text-micro text-slate-500">Calendar days</div>
        <div className="mt-0.5 flex flex-wrap gap-3 text-micro text-slate-600">
          {service === undefined ? (
            <>
              <span className="flex items-center gap-1">
                <span className="h-2 w-0.5 bg-solid-slate-600" /> p50
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-0.5 bg-solid-rose-600" /> p85
              </span>
            </>
          ) : (
            <>
              {service.share !== 50 && (
                <span className="flex items-center gap-1">
                  <span className="h-2 w-0.5 bg-solid-slate-600" /> median
                </span>
              )}
              <span className="flex items-center gap-1">
                <span className="h-2 w-0.5 bg-solid-rose-600" /> {shareLabel(service.share)} service level
              </span>
            </>
          )}
        </div>
      </div>

      <details
        data-cycle-histogram-details
        className="mt-auto border-t border-slate-100 pt-2 text-micro text-slate-600"
      >
        <summary className="cursor-pointer select-none font-medium text-slate-600 hover:text-slate-900 pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center">
          Details
        </summary>
        <p className="mt-2">{noteText}</p>
        <div className="mt-2">
          <table data-cycle-histogram-table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 uppercase tracking-wide text-slate-600">
                <th className="py-1 pr-2 font-semibold">Days</th>
                <th className="px-2 py-1 text-right font-semibold">Cards</th>
              </tr>
            </thead>
            <tbody>
              {buckets.filter((bucket) => bucket.count > 0).map((bucket) => (
                <tr key={bucket.from} className="border-b border-slate-100 last:border-0">
                  <td className="py-1 pr-2">
                    {bucket.tail
                      ? `${bucket.from}+`
                      : bucket.from === bucket.to - 1
                        ? bucket.from
                        : `${bucket.from}–${bucket.to - 1}`}
                  </td>
                  <td className="px-2 py-1 text-right tabular-nums">{bucket.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      </div>
    </Panel>
  )
}

/**
 * The cycle-time shape of each week, under the scatter.
 *
 * The scatter shows every delivery; this shows whether the middle and the tail are moving together.
 * A week with fewer than MIN_SAMPLE deliveries is drawn faintly rather than as a confident box. The
 * panel is descriptive, with no trend line: a straight line over a week's cloud would promise more
 * than the history can.
 */
export function WeeklyCycleRange({
  weeks,
  cap,
  median,
  focus,
  onFocus,
}: {
  weeks: CycleWeek[]
  cap: number
  median?: number
  focus: number | null
  onFocus: (at: number | null) => void
}) {
  const drawn = weeks.some((week) => week.n > 0)
  const labelEvery = Math.max(1, Math.ceil(weeks.length / 12))
  const clipped = weeks.filter((week) => week.max !== undefined && week.max > cap).length

  return (
    <Panel
      title="Cycle time by week"
      note={`Each week: the whisker is the range, the box the middle half, the line the median. The axis stops at p98 (${days(cap)})${
        clipped > 0 ? `, so ${clipped} week${clipped === 1 ? '' : 's'} draw at the top` : ''
      }. A week with fewer than ${MIN_SAMPLE} cards is faint. Click a week to pick it out on the scatter.`}
    >
      {!drawn ? (
        <div className="text-meta text-slate-600">No cards finished in this window.</div>
      ) : (
        <div data-cycle-week-range className="mt-5">
          <div className="flex gap-2">
            <div className="flex h-40 w-7 shrink-0 flex-col justify-between text-right text-micro tabular-nums text-slate-500">
              <span>{cap}d</span>
              <span>{Math.round(cap / 2)}d</span>
              <span>0d</span>
            </div>
            <div className="relative h-40 min-w-0 flex-1">
            <div data-dense className="flex h-full items-end gap-1 pointer-coarse:gap-0">
              {weeks.map((week, index) => {
                const min = week.min === undefined ? 0 : Math.min(week.min, cap)
                const max = week.max === undefined ? 0 : Math.min(week.max, cap)
                return (
                  <button
                    key={week.at}
                    type="button"
                    data-cycle-week={week.at}
                    data-cycle-week-n={week.n}
                    aria-pressed={focus === week.at}
                    aria-label={`Week ending ${shortDate(week.at)}: ${week.n} card${week.n === 1 ? '' : 's'}${
                      week.p50 === undefined ? '' : `, median ${days(week.p50)}`
                    }`}
                    onClick={() => onFocus(focus === week.at ? null : week.at)}
                    className={cn(
                      'relative h-full min-w-0 flex-1 rounded-sm outline-none transition focus-visible:ring-2 focus-visible:ring-indigo-400',
                      focus === week.at ? 'bg-indigo-50 ring-1 ring-indigo-300' : 'hover:bg-slate-50',
                    )}
                  >
                    {week.n > 0 && (
                      <>
                        <span
                          data-cycle-week-whisker
                          className="absolute left-1/2 w-px -translate-x-1/2 bg-slate-400"
                          style={{
                            bottom: `${(min / cap) * 100}%`,
                            height: `${Math.max(0, ((max - min) / cap) * 100)}%`,
                          }}
                        />
                        <span
                          data-cycle-week-cap
                          className="absolute left-1/2 h-px w-2.5 -translate-x-1/2 bg-slate-400"
                          style={{ bottom: `${(min / cap) * 100}%` }}
                        />
                        <span
                          data-cycle-week-cap
                          className="absolute left-1/2 h-px w-2.5 -translate-x-1/2 bg-slate-400"
                          style={{ bottom: `${(max / cap) * 100}%` }}
                        />
                        <span
                          data-cycle-week-box
                          className={cn(
                            'absolute left-1/2 w-3/5 -translate-x-1/2 rounded-sm bg-indigo-300/70',
                            week.n < MIN_SAMPLE && 'opacity-40',
                          )}
                          style={{
                            bottom: `${((week.p25 ?? 0) / cap) * 100}%`,
                            height: `${Math.max(1, (((week.p75 ?? 0) - (week.p25 ?? 0)) / cap) * 100)}%`,
                          }}
                        />
                        <span
                          data-cycle-week-median
                          className="absolute left-1/2 w-3/5 -translate-x-1/2 border-t-2 border-slate-700"
                          style={{ bottom: `${((week.p50 ?? 0) / cap) * 100}%` }}
                        />
                      </>
                    )}
                    {week.n > 0 && week.n < MIN_SAMPLE && (
                      <span
                        data-cycle-week-dot
                        className="absolute left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-solid-indigo-500 opacity-50"
                        style={{ bottom: `${((week.p50 ?? 0) / cap) * 100}%` }}
                      />
                    )}
                    {week.n > 0 && (index % labelEvery === 0 || index === weeks.length - 1) && (
                      <span className="absolute inset-x-0 -top-4 text-center text-micro font-bold tabular-nums text-slate-600">
                        {week.n}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
            {median !== undefined && (
              <span
                data-cycle-week-overall
                className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-400"
                style={{ bottom: `${Math.min(100, (median / cap) * 100)}%` }}
              >
                <span className="absolute right-0 -top-2 bg-surface px-1 text-micro tabular-nums text-slate-600">
                  median {days(median)}
                </span>
              </span>
            )}
            </div>
          </div>
          <div className="mt-1 flex gap-1 pl-9 text-micro text-slate-500">
            {weeks.map((week, index) => (
              <span key={week.at} className="min-w-0 flex-1 text-center">
                {index % labelEvery === 0 || index === weeks.length - 1 ? shortDate(week.at) : ''}
              </span>
            ))}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-slate-600">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-sm bg-indigo-300/70" /> middle half
            </span>
            <span className="flex items-center gap-1">
              <span className="h-0.5 w-2 bg-solid-slate-700" /> median
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-px bg-slate-400" /> range
            </span>
            {focus !== null && (
              <button
                type="button"
                onClick={() => onFocus(null)}
                className="tap rounded-md border border-slate-200 bg-surface px-1.5 py-0.5 text-micro text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
              >
                Clear week
              </button>
            )}
          </div>
          <details data-cycle-week-details className="mt-2 border-t border-slate-100 pt-2 text-micro text-slate-600">
            <summary className="cursor-pointer select-none pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center">All {weeks.length} weeks</summary>
            <table data-cycle-week-table className="mt-1 w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 uppercase tracking-wide text-slate-600">
                  <th className="py-1 pr-2 font-semibold">Week</th>
                  <th className="px-1 py-1 text-right font-semibold">Cards</th>
                  <th className="px-1 py-1 text-right font-semibold">Min</th>
                  <th className="px-1 py-1 text-right font-semibold">p25</th>
                  <th className="px-1 py-1 text-right font-semibold">Median</th>
                  <th className="px-1 py-1 text-right font-semibold">p75</th>
                  <th className="px-1 py-1 text-right font-semibold">Max</th>
                </tr>
              </thead>
              <tbody>
                {weeks.map((week) => (
                  <tr key={week.at} className="border-b border-slate-100 last:border-0">
                    <td className="py-1 pr-2">{shortDate(week.at)}</td>
                    <td className="px-1 py-1 text-right tabular-nums">{week.n}</td>
                    {([week.min, week.p25, week.p50, week.p75, week.max] as (number | undefined)[]).map(
                      (value, index) => (
                        <td key={index} className="px-1 py-1 text-right tabular-nums">
                          {value === undefined ? '—' : days(value)}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </div>
      )}
    </Panel>
  )
}

/**
 * Started versus finished each week, with the stability reading that follows.
 *
 * The Throughput panel above answers how much was delivered; this answers whether the team is
 * finishing what it starts and whether the pace is even. A quiet week is left out of the sample
 * rather than counted as a success. The reading is descriptive: no target, no grade.
 */
export function FlowStability({
  records,
  buckets,
  className,
}: {
  records: FlowRecord[]
  buckets: number[]
  className?: string
}) {
  const stability = throughputStability(records, buckets)
  const { started, completed, net } = stability
  const maxAbs = Math.max(1, ...net.map((value) => Math.abs(value)))
  const empty = stability.weeksWithMovement === 0
  const showNetValues = buckets.length <= 26

  return (
    <Panel
      title="Flow stability"
      note="Net flow each week: finished minus started. A week counts toward predictability only when something moved."
      className={className}
    >
      {empty ? (
        <div className="text-meta text-slate-600">No work started or finished in this window.</div>
      ) : (
        <div data-flow-stability>
          <div data-flow-net className="mt-1 flex gap-2">
            <div className="flex h-24 w-7 shrink-0 flex-col justify-between text-right text-micro tabular-nums text-slate-500">
              <span>+{maxAbs}</span>
              <span>0</span>
              <span>-{maxAbs}</span>
            </div>
            <div className="relative flex h-24 flex-1 items-stretch gap-2">
              <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-slate-300" />
              {net.map((value, index) => (
                <div
                  key={buckets[index]}
                  data-stability-net={value}
                  className="relative flex h-full min-w-0 flex-1"
                  title={`Week ending ${shortDate(buckets[index])}: ${started[index]} started, ${completed[index]} finished, net ${
                    value >= 0 ? '+' : ''
                  }${value}`}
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
          </div>
          {showNetValues && (
            <div className="mt-1 flex gap-2 text-micro tabular-nums">
              <span className="w-7 shrink-0 text-right text-slate-500">net</span>
              {net.map((value, index) => (
                <span
                  key={buckets[index]}
                  className={cn(
                    'min-w-0 flex-1 text-center font-semibold',
                    value > 0 ? 'text-emerald-700' : value < 0 ? 'text-rose-700' : 'text-slate-400',
                  )}
                >
                  {value > 0 ? '+' : ''}
                  {value}
                </span>
              ))}
            </div>
          )}
          <div className="mt-1 flex justify-between text-micro text-slate-500">
            <span>{shortDate(buckets[0])}</span>
            <span>{shortDate(buckets[buckets.length - 1])}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-slate-600">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-sm bg-solid-emerald-500" /> above the line: clearing
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-sm bg-rose-400" /> below: accumulating
            </span>
          </div>
        </div>
      )}
    </Panel>
  )
}

/**
 * Cycle time against the date work was delivered.
 *
 * One dot per card, so the shape and the outliers are visible rather than collapsed into a median.
 * The y axis stops at the 98th percentile: a handful of very long cards would otherwise squash the
 * bulk into a thin band. Cards above the cap are still drawn — at the top, in the tail colour — and
 * their real value is in the tooltip; the CSV export carries every card. The percentile lines are
 * calculated from every card in the window, not from what the axis happens to show.
 */
export function CycleScatter({
  records,
  since,
  openItem,
  selectedItemId,
  typeFor,
  typeOrder,
  service,
  focusWeek,
}: {
  records: FlowRecord[]
  since: number | undefined
  openItem: (id: string | null) => void
  selectedItemId: string | null
  typeFor: (id: string) => IssueType
  typeOrder: Map<string, number>
  service?: { share: number; days: number }
  focusWeek: number | null
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<{ point: ScatterPoint; left: number; top: number; below: boolean } | null>(null)
  // A narrow window draws the chart for the width it has (`scatterFrame`), so that width is read
  // before the first paint and again whenever the panel changes size.
  const phone = usePhone()
  const [room, setRoom] = useState<number | undefined>(undefined)
  useLayoutEffect(() => {
    const el = wrap.current
    if (!phone || !el) return
    const measure = () => setRoom(el.clientWidth)
    measure()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(el)
    return () => observer?.disconnect()
  }, [phone])
  const points = scatterPoints(records, since)
  if (points.length === 0) {
    return (
      <Panel title="Cycle time by delivery" note="One dot per delivered card in the window.">
        <div className="text-meta text-slate-600">
          Nothing finished in this window. Widen it, or move a card to Done.
        </div>
      </Panel>
    )
  }

  const reading = scatterReading(points, since, service)
  const { cap, shown, above, from, to, lines } = reading
  const recordById = new Map(records.map((record) => [record.id, record]))
  const splitFor = (id: string, resolvedAt: number) => {
    const record = recordById.get(id)
    return record ? cardStageTimes(record, resolvedAt) : {}
  }
  const types = [
    ...new Map(
      points.map((point) => {
        const type = typeFor(point.id)
        return [type.id, type] as const
      }),
    ).values(),
  ].sort(
    (a, b) => (typeOrder.get(a.id) ?? 999) - (typeOrder.get(b.id) ?? 999) || a.name.localeCompare(b.name),
  )
  const frame = scatterFrame(phone ? room : undefined)
  const { width, height, plot, fontSize } = frame
  const x = (at: number) => plot.left + ((at - from) / (to - from)) * (plot.right - plot.left)
  const y = (value: number) => plot.bottom - (Math.min(value, cap) / cap) * (plot.bottom - plot.top)
  const show = (point: ScatterPoint, element: SVGCircleElement) => {
    const box = element.getBoundingClientRect()
    const parent = wrap.current?.getBoundingClientRect()
    if (!parent) return
    const centre = box.left - parent.left + box.width / 2
    const dotY = box.top - parent.top
    // Above the dot when there is room; below it near the top of the chart, so the card details
    // never cover the panel's own heading.
    const below = dotY < 150
    setHover({
      point,
      left: Math.min(Math.max(centre, 120), Math.max(120, parent.width - 120)),
      top: below ? dotY + 14 : dotY - 8,
      below,
    })
  }

  return (
    <Panel
      title="Cycle time by delivery"
      note={`One dot per delivered card. The axis stops at p98 (${days(cap)})${
        above > 0 ? `, so ${above} card${above === 1 ? '' : 's'} sit on the top line` : ''
      }. ${
        service
          ? 'The rose line is the chosen service level; the grey line is the median. Both use every card.'
          : 'The percentile lines use every card.'
      }${
        points.length < MIN_SAMPLE ? ` Only ${points.length} delivered card${points.length === 1 ? '' : 's'} — read the lines as a hint.` : ''
      }`}
    >
      {focusWeek !== null && (
        <div data-scatter-focus className="mb-1 text-micro text-slate-600">
          Week ending {shortDate(focusWeek)} is picked out; the rest of the window stays as context.
        </div>
      )}
      {points.length > shown.length && (
        <div className="mb-1 text-micro text-slate-600">
          Showing the most recent {shown.length} of {points.length} delivered cards.
        </div>
      )}
      <div ref={wrap} className="relative">
      <svg
        data-flow-scatter
        data-dense={frame.hit ? '' : undefined}
        viewBox={`0 0 ${width} ${height}`}
        className={frame.hit ? 'block' : 'h-64 w-full'}
        style={frame.hit ? { width, height } : undefined}
        role="group"
        aria-label="Cycle time against the date work was delivered"
      >
        {/* The frame and the two ends of the y axis. */}
        <line x1={plot.left} x2={plot.right} y1={plot.bottom} y2={plot.bottom} stroke="var(--color-chart-track)" />
        <line x1={plot.left} x2={plot.left} y1={plot.top} y2={plot.bottom} stroke="var(--color-chart-track)" />
        <text x={plot.left - 6} y={plot.bottom + 3} textAnchor="end" fontSize={fontSize} fill="var(--color-chart-axis)">
          0d
        </text>
        <text x={plot.left - 6} y={plot.top + 3} textAnchor="end" fontSize={fontSize} fill="var(--color-chart-axis)">
          {cap}d
        </text>

        {lines.map((line) => (
          <g key={line.label} data-scatter-line={line.service ? 'service' : undefined}>
            <line
              x1={plot.left}
              x2={plot.right}
              y1={y(line.value)}
              y2={y(line.value)}
              stroke={line.service ? 'var(--color-rose-600)' : 'var(--color-slate-400)'}
              strokeWidth={line.service ? 1.5 : 1}
              strokeDasharray={line.service ? undefined : '4 3'}
            />
            <text
              x={plot.right}
              y={y(line.value) - 3}
              textAnchor="end"
              fontSize={fontSize}
              fill={line.service ? 'var(--color-rose-700)' : 'var(--color-slate-500)'}
            >
              {line.label} {days(line.value)}
            </text>
          </g>
        ))}

        {shown.map((point) => {
          // How the dot reads: the tail ringed in rose, the open card ringed in ink, a week that is
          // not the picked one quiet. The type is the colour.
          const tone = cn(
            point.cycle > cap && 'stroke-rose-500 stroke-2',
            selectedItemId === point.id && 'stroke-2 stroke-slate-900',
            focusWeek !== null &&
              !(point.resolvedAt > focusWeek - WEEK_MS && point.resolvedAt <= focusWeek) &&
              'opacity-20',
          )
          const target = {
            'data-flow-scatter-point': '',
            'data-above': point.cycle > cap || undefined,
            cx: x(point.resolvedAt),
            cy: y(point.cycle),
            tabIndex: 0,
            role: 'button',
            'aria-label': `${point.title} (${typeFor(point.id).name}): ${days(point.cycle)} cycle time, delivered ${shortDate(point.resolvedAt)}`,
            onClick: () => openItem(point.id),
            onMouseEnter: (event: React.MouseEvent<SVGCircleElement>) => show(point, event.currentTarget),
            onMouseLeave: () => setHover(null),
            onFocus: (event: React.FocusEvent<SVGCircleElement>) => show(point, event.currentTarget),
            onBlur: () => setHover(null),
            onKeyDown: (event: React.KeyboardEvent<SVGCircleElement>) => {
              if (event.key !== 'Enter' && event.key !== ' ') return
              event.preventDefault()
              openItem(point.id)
            },
          }
          if (!frame.hit) {
            return (
              <circle
                key={point.id}
                {...target}
                r={frame.dot}
                style={{ fill: typeFor(point.id).color }}
                className={cn(
                  'cursor-pointer transition-opacity hover:opacity-75 focus:outline-none focus-visible:stroke-2 focus-visible:stroke-slate-900',
                  tone,
                )}
              />
            )
          }
          return (
            <g key={point.id}>
              <circle
                data-flow-scatter-dot
                aria-hidden
                cx={target.cx}
                cy={target.cy}
                r={frame.dot}
                style={{ fill: typeFor(point.id).color }}
                className={cn('pointer-events-none transition-opacity', tone)}
              />
              <circle
                {...target}
                r={frame.hit}
                fill="transparent"
                className="cursor-pointer focus:outline-none focus-visible:stroke-2 focus-visible:stroke-slate-900"
              />
            </g>
          )
        })}

        <text x={plot.left} y={height - 4} fontSize={fontSize} fill="var(--color-chart-axis)">
          {shortDate(from)}
        </text>
        <text x={plot.right} y={height - 4} textAnchor="end" fontSize={fontSize} fill="var(--color-chart-axis)">
          {shortDate(to)}
        </text>
      </svg>

      {hover && (
        <div
          role="tooltip"
          data-flow-scatter-tip
          className={cn(
            'pointer-events-none absolute z-20 w-60 -translate-x-1/2 rounded-lg border border-slate-200 bg-surface p-2.5 text-left shadow-lg',
            hover.below ? 'translate-y-0' : '-translate-y-full',
          )}
          style={{ left: hover.left, top: hover.top }}
        >
          <div className="truncate text-meta font-semibold text-slate-900">{hover.point.title}</div>
          <div className="mt-0.5 truncate text-micro text-slate-500">
            {typeFor(hover.point.id).name} · delivered {shortDate(hover.point.resolvedAt)}
          </div>
          <div className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-micro text-slate-600">
            <span>Cycle</span>
            <span className="text-right font-semibold tabular-nums text-slate-800">{days(hover.point.cycle)}</span>
            <span>Lead</span>
            <span className="text-right tabular-nums text-slate-700">{days(hover.point.lead)}</span>
            <span>Created</span>
            <span className="text-right text-slate-700">{shortDate(hover.point.createdAt)}</span>
            <span>Committed</span>
            <span className="text-right text-slate-700">{shortDate(hover.point.committedAt)}</span>
            {(() => {
              const split = splitFor(hover.point.id, hover.point.resolvedAt)
              return (
                <>
                  {split.committed !== undefined && (
                    <>
                      <span data-scatter-stage="committed">In Committed</span>
                      <span className="text-right tabular-nums text-slate-700">{days(split.committed)}</span>
                    </>
                  )}
                  {split.inProgress !== undefined && (
                    <>
                      <span data-scatter-stage="inProgress">In Progress</span>
                      <span className="text-right tabular-nums text-slate-700">{days(split.inProgress)}</span>
                    </>
                  )}
                </>
              )
            })()}
          </div>
          <div className="mt-1.5 border-t border-slate-100 pt-1 text-micro text-slate-400">
            Click to open the card
          </div>
        </div>
      )}
      </div>
      <TypeLegend types={types} />
    </Panel>
  )
}

/**
 * Who a colour belongs to. Both charts colour by card type, and a type's colour is the board's
 * own vocabulary — so the legend names every type the reading contains rather than assuming a
 * fixed palette. Text, not colour alone: the name is what a reader can rely on.
 */
export function TypeLegend({ types }: { types: IssueType[] }) {
  if (types.length === 0) return null
  return (
    <div data-flow-type-legend className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-slate-600">
      {types.map((type) => (
        <span key={type.id} className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: type.color }} />
          {type.name}
        </span>
      ))}
    </div>
  )
}

export const countAtMost = (value: number | undefined) => (value === undefined ? '—' : String(Math.round(value)))

/** The same refusal sentence wherever a forecast is refused, so the two panels cannot disagree. */
export function forecastRefusal(
  reason: 'no-scope' | 'no-throughput' | 'thin-history',
  weeks: number,
  delivered: number,
): string {
  if (reason === 'no-scope') return 'No open work in this scope.'
  if (reason === 'no-throughput') return 'No deliveries in this window.'
  return `Not enough history: ${weeks} week${weeks === 1 ? '' : 's'} and ${delivered} delivered. Needs ${MIN_FORECAST_WEEKS} weeks and ${MIN_FORECAST_DELIVERED} cards.`
}

export function Stat({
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
    <div data-flow-stat={label} title={hint} className="min-w-0">
      <div className="text-micro uppercase tracking-wide text-slate-600">{label}</div>
      <div data-flow-stat-value className={cn('text-title font-semibold tabular-nums', tone === 'emerald' ? 'text-emerald-700' : 'text-slate-800')}>
        {value}
      </div>
      {/* The note wraps inside its own column: a longer sample line makes the strip taller,
          never wider. */}
      {note && <div className="text-micro leading-tight text-slate-600">{note}</div>}
    </div>
  )
}

export function Panel({
  title,
  note,
  children,
  className,
  bodyClassName,
}: {
  title: string
  note?: string
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <div
      data-panel={title}
      className={cn(
        'mb-3 rounded-lg border border-slate-300 bg-surface px-4 py-3 shadow-sm',
        className,
      )}
    >
      <div className="mb-2 flex flex-wrap items-center gap-x-1.5">
        <span className="text-meta font-bold uppercase tracking-wide text-slate-700">{title}</span>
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
    </div>
  )
}
