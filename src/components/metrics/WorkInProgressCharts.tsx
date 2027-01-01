import { useLayoutEffect, useRef, useState } from 'react'
import {
  aging,
  wipAgeSeries,
  type FlowRecord,
  type StageAgingEntry,
  type StageTimeSummary,
} from '@/domain/metrics'
import { STAGE_LABELS } from '@/domain/lanes'
import { STAGE_PILL } from '@/lib/colors'
import type { IssueType } from '@/domain/types'
import { cn } from '@/lib/utils'
import { Panel } from './Charts'
import {
  days,
  shortDate,
  WIP_AGE_ACCENTS,
  WIP_AGE_LABELS,
  WIP_AGE_ORDER,
} from './format'

const INITIAL_FLIGHT_ROWS = 5
const STAGE_DOT: Record<string, string> = {
  committed: 'var(--color-stage-committed)',
  inProgress: 'var(--color-stage-in-progress)',
}

/** The compact in-flight list beside WIP and age. */
export function CardsInFlight({
  entries,
  summaries,
  typeFor,
  openItem,
  className,
}: {
  entries: StageAgingEntry[]
  summaries: StageTimeSummary[]
  typeFor: (id: string) => IssueType
  openItem: (id: string | null) => void
  selectedItemId?: string | null
  className?: string
}) {
  const [listHeight, setListHeight] = useState<number | undefined>(undefined)
  const listRef = useRef<HTMLDivElement>(null)
  const sorted = [...entries].sort(
    (a, b) => b.ageDays - a.ageDays || a.id.localeCompare(b.id),
  )
  // The list is always scrollable inside the height of its first five rows, so every card is
  // reachable from the scrollbar without growing the paired WIP and age chart.
  useLayoutEffect(() => {
    const measure = () => {
      const element = listRef.current
      if (!element) return
      const rows = [...element.querySelectorAll<HTMLElement>('[data-flow-aging-row]')].slice(
        0,
        INITIAL_FLIGHT_ROWS,
      )
      if (rows.length === 0) return
      const height = rows[rows.length - 1].getBoundingClientRect().bottom - rows[0].getBoundingClientRect().top
      setListHeight((current) => (current === height ? current : height))
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [entries.length])
  const p85For = (stage: StageAgingEntry['stage']) => {
    const summary = summaries.find((candidate) => candidate.stage === stage)
    return summary && summary.n > 0 ? summary.p85 : undefined
  }

  return (
    <Panel
      title="Cards in flight"
      note="Open cards, oldest in stage first; the list scrolls through all of them. Each bar compares the card's time in its stage with that stage's historical p85 for this window; past p85 is marked in rose and a blocked card is marked separately."
      className={cn(className, 'flex flex-col')}
      bodyClassName="flex min-h-0 flex-1 flex-col"
    >
      {sorted.length === 0 ? (
        <div className="text-meta text-slate-600">No work in flight.</div>
      ) : (
        <div data-flow-aging className="flex min-h-0 flex-1 flex-col">
          <div className="mb-1 flex items-center justify-end gap-3 text-micro text-slate-500">
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STAGE_DOT.committed }} />
              Committed
            </span>
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STAGE_DOT.inProgress }} />
              In Progress
            </span>
          </div>
          <div
            ref={listRef}
            data-flow-aging-list
            className="min-h-0 overflow-y-scroll overscroll-contain pr-1 [scrollbar-gutter:stable]"
            style={listHeight !== undefined ? { height: listHeight, maxHeight: listHeight } : undefined}
          >
            {sorted.map((entry) => {
              const summaryP85 = p85For(entry.stage)
              const past = summaryP85 !== undefined && entry.ageDays > summaryP85
              const watching = !past && summaryP85 !== undefined && entry.ageDays >= summaryP85 * 0.75
              const scale = Math.max(entry.ageDays, summaryP85 ?? 0, 1)
              const fill = Math.min(100, (entry.ageDays / scale) * 100)
              const tick = summaryP85 === undefined ? undefined : Math.min(100, (summaryP85 / scale) * 100)
              const type = typeFor(entry.id)
              return (
                <button
                  key={entry.id}
                  type="button"
                  data-flow-aging-row
                  data-card-id={entry.id}
                  onClick={() => openItem(entry.id)}
                  className="group flex w-full items-center gap-2.5 border-b border-slate-100 px-1 py-2 text-left transition last:border-0 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: type.color }}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span
                      data-flow-aging-title
                      className="block truncate text-body font-medium text-slate-800 transition group-hover:text-indigo-700"
                    >
                      {entry.title}
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-micro text-slate-500">
                      <span
                        className={cn(
                          'rounded-md px-1.5 py-px text-micro font-bold',
                          STAGE_PILL[entry.stage],
                        )}
                      >
                        {STAGE_LABELS[entry.stage]}
                      </span>
                      {entry.blocked && (
                        <span className="rounded-md bg-rose-50 px-1.5 py-px text-micro font-bold text-rose-700 ring-1 ring-rose-200">
                          Blocked
                        </span>
                      )}
                      {entry.daysSinceCommit !== undefined && (
                        <span>since commit {days(entry.daysSinceCommit)}</span>
                      )}
                    </span>
                  </span>
                  <span className="flex w-28 shrink-0 flex-col items-end gap-1">
                    <span className="flex items-center gap-1.5">
                      {past && (
                        <span className="rounded-md bg-rose-50 px-1.5 py-px text-micro font-bold text-rose-700 ring-1 ring-rose-200">
                          Past p85
                        </span>
                      )}
                      {watching && (
                        <span className="rounded-md bg-amber-50 px-1.5 py-px text-micro font-bold text-amber-800 ring-1 ring-amber-200">
                          Watching
                        </span>
                      )}
                      <span
                        className={cn(
                          'text-meta font-semibold tabular-nums',
                          past ? 'text-rose-700' : 'text-slate-900',
                        )}
                      >
                        {days(entry.ageDays)}
                      </span>
                    </span>
                    <span className="relative h-1.5 w-full rounded-full bg-slate-100">
                      <span
                        className="absolute inset-y-0 left-0 rounded-full"
                        style={{
                          width: `${fill}%`,
                          backgroundColor: past
                            ? 'var(--color-rose-500)'
                            : watching
                              ? 'var(--color-amber-400)'
                              : 'var(--color-indigo-400)',
                        }}
                      />
                      {tick !== undefined && (
                        <span
                          data-aging-p85
                          className="absolute inset-y-[-2px] w-0.5 bg-solid-rose-600"
                          style={{ left: `${tick}%` }}
                          title={`${STAGE_LABELS[entry.stage]} p85: ${days(summaryP85)}`}
                        />
                      )}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-micro text-slate-500">
            <span>{sorted.length} in flight</span>
            {sorted.length > INITIAL_FLIGHT_ROWS && <span>Scroll for all</span>}
          </div>
        </div>
      )}
    </Panel>
  )
}

/**
 * Weekly work in flight, split by age since commitment.
 *
 * A weekly grain stays readable in the narrow half of the WIP grid; an average WIP line and a
 * compact summary give the shape without a footnote under the plot. Backlog is inventory, not in
 * flight, and Done or filed work has left the flow.
 */
export function WipAging({
  records,
  buckets,
  now,
  className,
}: {
  records: FlowRecord[]
  buckets: number[]
  now: number
  className?: string
}) {
  const points = wipAgeSeries(records, buckets)
  const totals = points.map((point) => point.total)
  const tallest = Math.max(1, ...totals)
  const axisMax = Math.max(1, Math.ceil(tallest))
  const average = points.length === 0 ? 0 : totals.reduce((sum, n) => sum + n, 0) / points.length
  const empty = totals.every((total) => total === 0)
  const current = aging(records, now)
  const currentTotal = current.length
  const averageAge =
    currentTotal === 0
      ? 0
      : current.reduce((sum, entry) => sum + (entry.daysSinceCommit ?? entry.daysInColumn), 0) / currentTotal
  const oldCount = current.filter((entry) => (entry.daysSinceCommit ?? entry.daysInColumn) > 7).length
  const labelEvery = Math.max(1, Math.ceil(points.length / 5))
  const showTotals = points.length <= 12

  return (
    <Panel
      title="WIP and age"
      note="Work in flight at the end of each week, split by time since commitment: ≤1d, 2–7d, 8–14d and >14d. The dashed line is the average WIP across the window; discovery, Done and filed work are not counted."
      className={cn(className, 'flex flex-col')}
      bodyClassName="flex min-h-0 flex-1 flex-col"
    >
      {empty ? (
        <div className="text-meta text-slate-600">No work was in flight in this window.</div>
      ) : (
        <>
          <div data-wip-age data-wip-age-grain="week" className="flex min-h-0 flex-1 flex-col">
            <div
              data-wip-age-summary
              className="mb-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-micro text-slate-600"
            >
              <span>
                <span className="font-semibold tabular-nums text-slate-900">{currentTotal}</span> in flight
              </span>
              <span>
                avg age{' '}
                <span className="font-semibold tabular-nums text-slate-800">{averageAge.toFixed(1)}d</span>
              </span>
              <span>
                8d+{' '}
                <span
                  data-wip-age-old
                  className={cn(
                    'font-semibold tabular-nums',
                    oldCount > 0 ? 'text-amber-800' : 'text-slate-800',
                  )}
                >
                  {oldCount}
                </span>
              </span>
            </div>

            <div className="flex gap-1 pb-0 pl-[1.625rem] text-center text-micro font-semibold tabular-nums text-slate-600">
              {points.map((point, index) => (
                <div key={point.at} className="min-w-0 flex-1">
                  {showTotals || index === points.length - 1 ? point.total : ''}
                </div>
              ))}
            </div>

            <div className="flex min-h-0 flex-1 gap-1.5">
              <div className="flex w-5 shrink-0 flex-col justify-between text-right text-micro tabular-nums text-slate-500">
                <span>{axisMax}</span>
                <span>{Math.round(axisMax / 2)}</span>
                <span>0</span>
              </div>
              <div className="relative h-32 min-w-0 flex-1">
                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                  <span className="border-t border-slate-100" />
                  <span className="border-t border-slate-100" />
                  <span className="border-t border-slate-200" />
                </div>
                <div className="relative flex h-32 items-end gap-1">
                  {points.map((point) => (
                    <div
                      key={point.at}
                      data-wip-age-column
                      className="flex h-full min-w-0 flex-1 flex-col justify-end"
                      title={`Week ending ${shortDate(point.at)}: ${point.total} in flight · ${WIP_AGE_ORDER.map(
                        (bucket) => `${WIP_AGE_LABELS[bucket]} ${point.counts[bucket]}`,
                      ).join(' · ')}`}
                    >
                      {point.total > 0 &&
                        WIP_AGE_ORDER.map((bucket) =>
                          point.counts[bucket] === 0 ? null : (
                            <div
                              key={bucket}
                              data-wip-age-bucket={bucket}
                              style={{
                                height: `${(point.counts[bucket] / axisMax) * 100}%`,
                                backgroundColor: WIP_AGE_ACCENTS[bucket],
                              }}
                            />
                          ),
                        )}
                    </div>
                  ))}
                </div>
                {average > 0 && (
                  <span
                    data-wip-age-average
                    className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-500"
                    style={{ bottom: `${(average / axisMax) * 100}%` }}
                  >
                    <span className="absolute right-0 -top-2 bg-surface px-1 text-micro tabular-nums text-slate-600">
                      avg {average.toFixed(1)}
                    </span>
                  </span>
                )}
              </div>
            </div>

            <div className="mt-1 flex gap-1 pl-[1.625rem] text-micro text-slate-500">
              {points.map((point, index) => (
                <span key={point.at} className="min-w-0 flex-1 text-center">
                  {(index % labelEvery === 0 || index === points.length - 1) ? shortDate(point.at) : ''}
                </span>
              ))}
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-micro text-slate-600">
              {WIP_AGE_ORDER.map((bucket) => (
                <span key={bucket} className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: WIP_AGE_ACCENTS[bucket] }} />
                  {WIP_AGE_LABELS[bucket]}
                </span>
              ))}
            </div>
          </div>

          <details data-wip-age-details className="mt-2 border-t border-slate-100 pt-2 text-micro text-slate-600">
            <summary className="cursor-pointer select-none pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center">
              All {points.length} week{points.length === 1 ? '' : 's'}
            </summary>
            <table data-wip-age-table className="mt-1 w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 uppercase tracking-wide text-slate-600">
                  <th className="py-1 pr-2 font-semibold">Week</th>
                  {WIP_AGE_ORDER.map((bucket) => (
                    <th key={bucket} className="px-1 py-1 text-right font-semibold">
                      {WIP_AGE_LABELS[bucket]}
                    </th>
                  ))}
                  <th className="px-1 py-1 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {points.map((point) => (
                  <tr key={point.at} className="border-b border-slate-100 last:border-0">
                    <td className="py-1 pr-2">{shortDate(point.at)}</td>
                    {WIP_AGE_ORDER.map((bucket) => (
                      <td key={bucket} className="px-1 py-1 text-right tabular-nums">
                        {point.counts[bucket]}
                      </td>
                    ))}
                    <td className="px-1 py-1 text-right font-semibold tabular-nums">{point.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </Panel>
  )
}
