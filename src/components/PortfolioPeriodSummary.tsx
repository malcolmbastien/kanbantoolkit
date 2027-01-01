import { CalendarDays } from 'lucide-react'
import { HEALTH_META } from '@/domain/health'
import { periodPhase, type PeriodProgress } from '@/domain/periods'
import type { PeriodPortfolioSummary as Summary } from '@/domain/portfolio'
import type { Period } from '@/domain/types'
import { periodRangeLabel } from '@/lib/periodRange'
import { PERIOD_PHASE_CHIP, PERIOD_PHASE_LABEL, periodTimeReading } from '@/lib/periodStatus'
import { cn } from '@/lib/utils'
import { PeriodPicker } from './PeriodPicker'

const NO_COVERAGE_CHIP = 'bg-amber-50 text-amber-800 ring-amber-300'
const TILE_LABEL = 'text-micro font-bold uppercase tracking-wide text-slate-600'

const FOCUS_LABEL: Record<PeriodProgress['state'], string> = {
  running: 'Current period',
  upcoming: 'Next period',
  ended: 'Most recent period',
  'no-window': 'Period',
}

/**
 * The portfolio's top-of-board period summary: which window the reader is in (or the nearest
 * one before/after), how much of that window has elapsed or remains, and the period picker that
 * switches the objective set. The objective-health tiles live beside the Objectives rail through
 * `PortfolioObjectiveHealth`, not in this card, so they read as health of the whole list.
 *
 * The period picker switches which period the summary is reading without crowding the board with
 * period management; creating, renaming and removing periods lives in the Periods window from the
 * secondary bar.
 */
export function PortfolioPeriodSummary({
  period,
  periods,
  progress,
  isFocused = true,
  onSelectPeriod,
}: {
  period: Period
  periods: Period[]
  progress: PeriodProgress
  isFocused?: boolean
  onSelectPeriod?: (id: string) => void
}) {
  const phase = periodPhase(progress)
  const focusLabel = isFocused ? FOCUS_LABEL[progress.state] : 'Period'
  const reading = periodTimeReading(progress)
  const range = periodRangeLabel(period)

  return (
    <section
      data-portfolio-period-summary
      aria-label={`${focusLabel} ${period.name}`}
      className="overflow-hidden rounded-xl border border-violet-300 bg-surface shadow-sm"
    >
      <div className="bg-violet-50/60 px-4 py-3">
        <div data-period-summary-main className="min-w-0">
            {/* The focus label sits above the picker rather than in a fixed-width slot beside it:
                no dead horizontal gap before the dropdown, and the picker still cannot shift when
                the label changes between Current period, Next period and Most recent period. */}
            <div
              data-period-focus-label
              className="inline-flex items-center gap-1 whitespace-nowrap text-micro font-bold uppercase tracking-wide text-violet-700"
            >
              <CalendarDays size={12} aria-hidden /> {focusLabel}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-2">
              {onSelectPeriod ? (
                <PeriodPicker periods={periods} value={period.id} onChange={onSelectPeriod} />
              ) : (
                <>
                  <h2 className="min-w-0 break-words text-heading font-bold leading-tight text-slate-900">{period.name}</h2>
                  {range && <span className="text-micro font-medium text-slate-600">{range}</span>}
                </>
              )}
              <span
                data-period-phase={phase}
                className={cn('shrink-0 rounded-md px-1.5 py-0.5 text-micro font-bold uppercase tracking-wide ring-1', PERIOD_PHASE_CHIP[phase])}
              >
                {PERIOD_PHASE_LABEL[phase]}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-body">
              <span data-period-time className="font-bold text-slate-800">
                {reading.headline}
              </span>
              {reading.detail && <span className="text-micro font-medium text-slate-600">{reading.detail}</span>}
              {progress.percent !== undefined && (
                <span className="flex items-center gap-2">
                  <span
                    role="progressbar"
                    aria-label={`${period.name} time elapsed`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress.percent}
                    className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-violet-100"
                  >
                    <span className="motion-progress-seg block h-full rounded-full bg-solid-violet-600" style={{ width: `${progress.percent}%` }} />
                  </span>
                  <span className="shrink-0 text-micro font-bold tabular-nums text-violet-700">
                    {progress.percent}% elapsed
                  </span>
                </span>
              )}
            </div>
        </div>
      </div>
    </section>
  )
}

/**
 * The objective-health tiles for the selected period: the same four status counts that used to sit
 * on the right of the period summary. They live in the Objectives rail above the list, so they
 * read as the health of every objective on the left rather than of the selected objective's card
 * on the right.
 */
export function PortfolioObjectiveHealth({ summary }: { summary: Summary }) {
  if (summary.objectives === 0) return null
  const healthChips = [
    { key: 'onTrack', label: HEALTH_META.healthy.label, count: summary.onTrack, tone: HEALTH_META.healthy.chip },
    { key: 'watch', label: HEALTH_META.watch.label, count: summary.watch, tone: HEALTH_META.watch.chip },
    { key: 'atRisk', label: HEALTH_META.atRisk.label, count: summary.atRisk, tone: HEALTH_META.atRisk.chip },
    { key: 'unserved', label: 'No coverage', count: summary.unserved, tone: NO_COVERAGE_CHIP },
  ]
  return (
    <section
      data-period-dashboard
      aria-label="Objective health"
      className="rounded-xl border border-violet-200 bg-surface p-2.5 shadow-sm"
    >
      <div data-period-health-summary>
        <div className={cn(TILE_LABEL, 'text-violet-700')}>Objective health</div>
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          {healthChips.map((entry) => (
            <div
              key={entry.key}
              data-period-health={entry.key}
              className={cn('min-w-0 rounded-md px-2 py-1.5 ring-1', entry.tone)}
            >
              <div className="text-micro font-bold uppercase leading-tight tracking-wide">{entry.label}</div>
              <div data-period-health-count className="mt-0.5 text-title font-bold leading-tight tabular-nums">
                {entry.count}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
