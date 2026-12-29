/**
 * The drawer's small presentational pieces.
 *
 * The timestamp wording, the icon button, the board-target chip, a stage count and a plan row —
 * they take props and hold no drawer state, so they live beside the panel rather than at the bottom
 * of its render path (task 270).
 */

import type { ReactNode, RefObject } from 'react'
import { ArrowRight, X } from 'lucide-react'
import type { HierarchyProgress } from '@/domain/initiativeHierarchy'
import type { Stage } from '@/domain/types'
import { useDialogFocus } from '@/lib/useDialogFocus'
import { cn } from '@/lib/utils'
import { useHandheld } from '@/lib/viewport'

/**
 * A side panel on a handheld screen: the whole screen, its own edges clear of the notch and the
 * home indicator. On a wide window the same `<aside>` is the column it always was — every class
 * here is under `handheld:`. Above the top bar and the view bar, below a dialog or a sheet the
 * panel itself opens. The card panel, the filters and the activity sit one step above My work, so a
 * card opened from My work covers it and closing the card shows My work again.
 */
export const PANEL_LAYER =
  'handheld:fixed handheld:inset-0 handheld:h-auto handheld:w-auto handheld:max-w-none handheld:border-0 handheld:shadow-none handheld:pt-[var(--safe-top)] handheld:pr-[var(--safe-right)] handheld:pb-[var(--safe-bottom)] handheld:pl-[var(--safe-left)]'

/**
 * What a side panel is on a handheld screen: a modal dialog. The caret goes in and comes back to
 * what opened it, Tab stays inside, Escape closes it once whatever inside has had its say. The
 * returned props make the `<aside>` the dialog; on a wide window there are none, and the panel is
 * the column beside the board it always was. The page behind is made inert by the shell.
 */
export function usePanelLayer(
  ref: RefObject<HTMLElement | null>,
  onClose: () => void,
): { role?: 'dialog'; 'aria-modal'?: true } {
  const handheld = useHandheld()
  // The caret lands on the panel's header, not its first control: a ring on the first button says
  // that button was chosen, and it was not. Tab goes on from there.
  useDialogFocus(ref, onClose, handheld, '[data-panel-start]', true)
  return handheld ? { role: 'dialog', 'aria-modal': true } : {}
}

/**
 * A side panel's Close. Inside the dialog a handheld screen makes of the panel it is plain "Close",
 * the dialog's name saying what closes; beside the board it names the panel, since two can be open.
 */
export function PanelClose({ label, onClick, ...data }: { label: string; onClick: () => void } & Record<`data-${string}`, unknown>) {
  const handheld = useHandheld()
  return (
    <button
      type="button"
      {...data}
      onClick={onClick}
      title={label}
      aria-label={handheld ? 'Close' : label}
      className="tap grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
    >
      <X size={16} aria-hidden />
    </button>
  )
}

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
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={cn(
        'tap grid h-7 w-7 shrink-0 place-items-center rounded-lg transition',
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
  if (!away) return <span data-board-target className="shrink-0 max-w-[45%] truncate text-micro text-slate-600">{name ?? '—'}</span>
  return (
    <span data-board-target className="flex min-w-0 max-w-[45%] shrink-0 items-center gap-1 rounded-md bg-indigo-50 px-1.5 py-0.5 text-micro font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200 transition group-hover:bg-indigo-100 group-hover:ring-indigo-300">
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
  if (stage === 'committed') return progress.committed
  if (stage === 'inProgress') return progress.inProgress
  return progress.done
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
