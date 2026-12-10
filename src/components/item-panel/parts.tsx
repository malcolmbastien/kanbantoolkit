/**
 * The drawer's small presentational pieces.
 *
 * The timestamp wording, the icon button, the board-target chip, a stage count and a plan row —
 * they take props and hold no drawer state, so they live beside the panel rather than at the bottom
 * of its render path (task 270).
 */

import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import type { HierarchyProgress } from '@/domain/initiativeHierarchy'
import type { Stage } from '@/domain/types'
import { cn } from '@/lib/utils'

/**
 * When something happened, as a person says it: today, yesterday, or the date.
 *
 * The full timestamp is what the log holds; a drawer read at a glance wants the day, and the time
 * only when it is the same day — where "14:32" is the useful part and the date is noise.
 */
export function whenLabel(at: number): string {
  const then = new Date(at)
  const now = new Date()
  const day = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
  const time = then.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  if (day(then) === day(now)) return `Today at ${time}`
  const yesterday = new Date(now.getTime() - 86_400_000)
  if (day(then) === day(yesterday)) return `Yesterday at ${time}`
  return then.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
}

export function IconButton({
  children,
  title,
  onClick,
  active,
  danger,
}: {
  children: ReactNode
  title: string
  onClick: () => void
  active?: boolean
  danger?: boolean
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        'grid h-7 w-7 place-items-center rounded-lg transition',
        danger
          ? 'text-slate-500 hover:bg-rose-50 hover:text-rose-600'
          : active
            ? 'bg-indigo-50 text-indigo-600'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
      )}
    >
      {children}
    </button>
  )
}

/**
 * Where a linked item lives, as the trailing fact on its row.
 *
 * A board other than the one in front is a way out, so it reads as one: a tinted chip with an
 * arrow, inside the row's own target — clicking the name goes where it says. On the board
 * already in front the name stays quiet text, because there is nowhere to go. An item with no
 * board at all says so with the same dash the rest of the panel uses.
 */
export function BoardTarget({ name, away }: { name?: string; away: boolean }) {
  if (!away) return <span className="shrink-0 max-w-[45%] truncate text-micro text-slate-600">{name ?? '—'}</span>
  return (
    <span className="flex min-w-0 max-w-[45%] shrink-0 items-center gap-1 rounded-md bg-indigo-50 px-1.5 py-0.5 text-micro font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200 transition group-hover:bg-indigo-100 group-hover:ring-indigo-300">
      <span className="min-w-0 truncate">{name}</span>
      <ArrowRight size={11} className="shrink-0" />
    </span>
  )
}

/**
 * A named part of the panel: a small heading, the count of what is in it, and — where there is
 * one — the action or the summary that belongs at the heading's right edge. One shape for every
 * section, so the eye can find the next one without reading.
 */
/** One stage's count, from the reading the progress bar and the stage row share. */
export function stageCount(progress: HierarchyProgress, stage: Stage): number {
  if (stage === 'backlog') return progress.backlog
  if (stage === 'notStarted') return progress.notStarted
  if (stage === 'inProgress') return progress.inProgress
  return progress.finished
}

/** One row of the planned-date table: the label, this initiative's date and the children's. */
export function PlanRow({ label, own, children: below }: { label: string; own: string; children: string }) {
  return (
    <>
      <span className="min-w-0 truncate text-slate-600">{label}</span>
      <span className="text-right tabular-nums text-slate-700">{own}</span>
      <span className="text-right tabular-nums text-slate-700">{below}</span>
    </>
  )
}
