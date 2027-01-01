import { STAGE_STACK } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { STAGE_LABELS } from '@/domain/lanes'
import type { Stage } from '@/domain/types'

/**
 * The stage distribution of an initiative's leaves, as one bar.
 *
 * A single fill answered "how much is done" and threw the rest away. This bar keeps the whole
 * answer: the shares of Done, In Progress and Committed, in the order a reader moves through the
 * work. Discovery work is outside delivery progress; a legacy fixture's old Backlog leaves still
 * draw as a fourth quiet segment. Discarded work is not in the counts at all — it was thrown away,
 * so it is not a status of the plan — and the same rollup that computes the percentage supplies
 * every segment, so the bar and the number cannot disagree.
 *
 * The colour is never the only meaning: the bar carries a title and an accessible label naming
 * every count, and every surface that draws it has the percentage and the numbers beside it.
 */
export interface StageCounts {
  /** Leaves that count toward progress. Discarded leaves are already out of this total. */
  total: number
  /** Committed delivery leaves not yet started. */
  committed: number
  /** Legacy Backlog leaves still present in an old fixture. */
  backlog?: number
  inProgress: number
  done: number
}

/** The counts the bar needs, from the one rollup the percentage comes from. */
export function stageCountsOf(roll: {
  total: number
  uncommitted: number
  committed?: number
  notStarted?: number
  inProgress: number
  done: number
}): StageCounts {
  return {
    total: roll.total,
    committed: roll.committed ?? roll.notStarted ?? 0,
    ...(roll.uncommitted > 0 ? { backlog: roll.uncommitted } : {}),
    inProgress: roll.inProgress,
    done: roll.done,
  }
}

/**
 * Done first, then the work under way, then what has not begun. The colours are the stacked-chart
 * palette the Cumulative Flow diagram uses, so a stage reads the same in a progress bar and in
 * the Flow view.
 */
type ProgressStage = 'backlog' | 'notStarted' | 'committed' | 'inProgress' | 'done'
const SEGMENTS: Array<{ stage: ProgressStage; color: string }> = [
  { stage: 'done', color: STAGE_STACK.done },
  { stage: 'inProgress', color: STAGE_STACK.inProgress },
  { stage: 'committed', color: STAGE_STACK.committed },
  { stage: 'backlog', color: STAGE_STACK.backlog },
]

/** The order the bar and the initiative pips read in: delivered, under way, committed, legacy. */
export const PROGRESS_STAGE_ORDER: Stage[] = ['done', 'inProgress', 'committed', 'notStarted', 'backlog']

export function StageProgressBar({
  counts,
  className,
  height,
  discrete = false,
}: {
  counts: StageCounts
  className?: string
  /** The bar's thickness. The default is a little heavier than a checklist's, so it reads as the
   * initiative's own summary rather than as one more row of detail. */
  height?: string
  /** Draw one separated dash per delivery item instead of one continuous stage-share bar. */
  discrete?: boolean
}) {
  if (counts.total <= 0) return null
  const segments = SEGMENTS.filter((segment) => segment.stage !== 'backlog' || (counts.backlog ?? 0) > 0)
  const countOf = (stage: ProgressStage): number => {
    if (stage === 'backlog') return counts.backlog ?? 0
    if (stage === 'notStarted') return 0
    return stage === 'committed' ? counts.committed : counts[stage]
  }
  const parts = segments.filter((segment) => countOf(segment.stage) > 0)
  const items = discrete
    ? segments.flatMap((segment) => Array.from({ length: countOf(segment.stage) }, () => segment))
    : []
  const summary = segments.map((segment) => `${countOf(segment.stage)} ${STAGE_LABELS[segment.stage].toLowerCase()}`).join(', ')
  const noun = counts.total === 1 ? 'item' : 'items'
  const barHeight = height ?? (discrete ? 'h-1.5' : 'h-2')
  return (
    <div
      data-stage-progress
      data-stage-progress-discrete={discrete ? '' : undefined}
      role="img"
      aria-label={`${counts.done} of ${counts.total} ${noun} done — ${summary}`}
      title={`${counts.done} of ${counts.total} done · ${summary}`}
      className={cn(
        'flex w-full overflow-hidden',
        discrete ? 'gap-0.5' : 'rounded-full bg-chart-track',
        barHeight,
        className,
      )}
    >
      {discrete
        ? items.map((segment, index) => (
            <span
              key={`${segment.stage}-${index}`}
              data-stage-segment={segment.stage}
              style={{ backgroundColor: segment.color }}
              className="motion-progress-seg h-full min-w-0 flex-1 rounded-full"
            />
          ))
        : parts.map((segment) => (
            <span
              key={segment.stage}
              data-stage-segment={segment.stage}
              style={{ width: `${(countOf(segment.stage) / counts.total) * 100}%`, backgroundColor: segment.color }}
              className="motion-progress-seg h-full shrink-0"
            />
          ))}
    </div>
  )
}
