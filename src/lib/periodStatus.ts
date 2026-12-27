import type { PeriodPhase, PeriodProgress } from '@/domain/periods'

/** The three temporal states a period window can be in, plus an unset window. */
export const PERIOD_PHASE_LABEL: Record<PeriodPhase, string> = {
  past: 'Past',
  active: 'Active',
  upcoming: 'Upcoming',
  undated: 'No window',
}

/** Phase chips reuse the same calm status vocabulary as the period banner and toolbar. */
export const PERIOD_PHASE_CHIP: Record<PeriodPhase, string> = {
  past: 'bg-slate-100 text-slate-600 ring-slate-300',
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  upcoming: 'bg-sky-50 text-sky-700 ring-sky-200',
  undated: 'bg-slate-50 text-slate-500 ring-slate-200',
}

export interface PeriodTimeReading {
  /** The headline a reader scans: time left, start countdown, or how long ago it ended. */
  headline: string
  /** The supporting day count or window length, when the window carries enough dates. */
  detail?: string
}

const days = (n: number) => `${n} day${n === 1 ? '' : 's'}`

/** One wording for a period's clock, shared by the top summary, headings and toolbar. */
export function periodTimeReading(progress: PeriodProgress): PeriodTimeReading {
  switch (progress.state) {
    case 'upcoming': {
      const headline =
        progress.daysUntilStart === 1 ? 'Starts tomorrow' : `Starts in ${progress.daysUntilStart ?? 0} days`
      return progress.totalDays !== undefined
        ? { headline, detail: `${days(progress.totalDays)} long` }
        : { headline }
    }
    case 'running': {
      const left = progress.daysLeft
      const headline =
        left === undefined
          ? progress.day !== undefined
            ? `Day ${progress.day}`
            : 'In progress'
          : left === 0
            ? 'Ends today'
            : left === 1
              ? '1 day left'
              : `${left} days left`
      const detail =
        progress.day !== undefined && progress.totalDays !== undefined
          ? `Day ${progress.day} of ${progress.totalDays}`
          : undefined
      return detail ? { headline, detail } : { headline }
    }
    case 'ended': {
      const headline =
        progress.daysSinceEnd === 1
          ? 'Ended yesterday'
          : progress.daysSinceEnd === 0
            ? 'Ended today'
            : `Ended ${progress.daysSinceEnd} days ago`
      return progress.totalDays !== undefined ? { headline, detail: `${days(progress.totalDays)} long` } : { headline }
    }
    default:
      return { headline: 'No window set' }
  }
}
