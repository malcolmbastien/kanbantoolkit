import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { WorkflowToggle } from './WorkflowToggle'
import { StripSlot } from './board/ColumnStrip'

/**
 * The header of a workflow band — the shelf that names a flow, folds it away and carries its
 * count and design controls.
 *
 * One component for every flow on every board type. A team board's initiatives and cards flows, a
 * coordination board's own initiatives, each linked board's band, and the boundary workflow are
 * all the same thing to a reader: a named flow with a body beneath it. They used to be drawn in
 * several places, and drifted — a program board's headers were a rule rather than a shelf, so the
 * same workflow looked like a different kind of object depending on which board carried it. The
 * chrome lives here once; only the dot's colour (the band) and the slots change.
 *
 * The header is sticky by default: a flow can be taller than the board, and its name has to stay
 * in view while its columns scroll under it.
 */
/** A quiet marker for a workflow the board's card filters deliberately do not narrow. */
export function NotFilteredBadge() {
  return (
    <span
      data-not-filtered
      className="inline-flex h-5 shrink-0 items-center rounded-full border border-dashed border-slate-300 bg-surface/70 px-2 text-micro font-medium leading-none text-slate-600"
      title="Card filters narrow the cards workflow only; this workflow stays whole as context."
    >
      Not filtered
    </span>
  )
}

export function WorkflowHeader({
  name,
  collapsed,
  onToggle,
  dot,
  title,
  description,
  right,
  titleId,
  sticky = true,
}: {
  /** The workflow's own name, used for the fold control's accessible label. */
  name: string
  collapsed?: boolean
  onToggle?: (button: HTMLButtonElement) => void
  /** The dot's colour class — the band a board belongs to, or the flow's own accent. */
  dot: string
  /** The heading itself. A ReactNode because a cards flow's name is edited in place. */
  title: ReactNode
  /** An optional line beside the name: what this flow is for, or which reading it is. */
  description?: ReactNode
  /** Counts and design controls, pinned right. */
  right?: ReactNode
  titleId?: string
  sticky?: boolean
}) {
  return (
    // One line, the height of a column header (`--spacing-flow-head`): a flow's name is read once
    // and its columns many times, so the shelf is as slim as the controls on it allow. It is
    // still the loudest header on the board — full width, white, and a size above the columns.
    <div
      data-flow-header
      className={cn(
        // Wraps only for the column strip: on a handheld screen a flow's columns are named on a second
        // line of the same sticky shelf, and in a wide window that line is empty and takes no room.
        'flex min-h-flow-head flex-wrap items-center justify-between gap-x-2 rounded-md border border-slate-200/70 bg-surface/80 px-1.5 backdrop-blur-sm',
        sticky && 'sticky top-0 z-20',
      )}
    >
      {/* On a short screen (a phone on its side) height is what is scarce: the strip joins this
          line between the name and the controls instead of taking a line of its own. */}
      <div className="flex min-w-0 flex-1 items-center gap-1.5 short:flex-initial">
        {/* The fold control keeps a 24px target inside the 26px line. */}
        {onToggle && <WorkflowToggle name={name} collapsed={collapsed ?? false} onToggle={onToggle} className="h-6 w-6" />}
        <span className={cn('h-2 w-2 shrink-0 rounded-full', dot)} />
        <h2
          id={titleId}
          className="flex shrink-0 items-center text-meta font-semibold text-slate-800"
        >
          {title}
        </h2>
        {description !== undefined && description !== null && (
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            {typeof description === 'string' ? (
              <span className="min-w-0 truncate text-meta text-slate-600">{description}</span>
            ) : (
              description
            )}
          </div>
        )}
      </div>
      {right && <div className="flex shrink-0 items-center gap-1 short:order-2">{right}</div>}
      <StripSlot name={name} />
    </div>
  )
}
