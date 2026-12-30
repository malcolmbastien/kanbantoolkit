import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { WorkflowToggle } from './WorkflowToggle'
import { StripSlot } from './board/ColumnStrip'
import { FlowMark } from './FlowAppearance'

/**
 * The header of a workflow band — the shelf that names a flow, folds it away and carries its
 * count and design controls.
 *
 * One component for every flow on every board type. A team board's initiatives and cards flows, a
 * coordination board's own initiatives, each linked board's band, and the boundary workflow are
 * all the same thing to a reader: a named flow with a body beneath it. They used to be drawn in
 * several places, and drifted — a program board's headers were a rule rather than a shelf, so the
 * same workflow looked like a different kind of object depending on which board carried it. The
 * chrome lives here once; only the mark's colour and icon, an optional own surface, a fixed mark
 * for a workflow that is not a board flow, and the slots change.
 *
 * The header is sticky by default: a flow can be taller than the board, and its name has to stay
 * in view while its columns scroll under it.
 */
/** A quiet marker for a workflow the board's card filters deliberately do not narrow. */
export function NotFilteredBadge() {
  return (
    <span
      data-not-filtered
      className="shrink-0 rounded-full border border-dashed border-slate-300 bg-surface/70 px-2 py-0.5 text-micro font-medium text-slate-600"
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
  color,
  icon,
  mark,
  title,
  titleLabel,
  description,
  right,
  titleId,
  sticky = true,
  surface,
  compact = false,
  emphasis = false,
}: {
  /** The workflow's own name, used for the fold control's accessible label. */
  name: string
  collapsed?: boolean
  onToggle?: (button: HTMLButtonElement) => void
  /** The mark's colour: the workflow's own choice, or its board-kind default. */
  color?: string
  /** The mark's optional glyph, from the curated set. */
  icon?: string
  /**
   * A fixed mark for a workflow that is not the board's own — the boundary lens — or the editable
   * mark button that opens a board flow's combined colour and icon panel while Edit layout is open.
   */
  mark?: ReactNode
  /** The heading itself. A ReactNode because a flow's name is edited in place. */
  title: ReactNode
  /** Explicit accessible heading name when the title is an edit control. */
  titleLabel?: string
  /** An optional line beside the name: what this flow is for, or which reading it is. */
  description?: ReactNode
  /** Counts and design controls, pinned right. */
  right?: ReactNode
  titleId?: string
  sticky?: boolean
  /** A ground and border of the workflow's own, instead of the shared neutral shelf. */
  surface?: string
  /** A shorter shelf for a secondary linked workflow band. */
  compact?: boolean
  /** Give the board's primary workflow shelf a larger heading. */
  emphasis?: boolean
}) {
  return (
    <div
      data-flow-header
      className={cn(
        // Wraps only for the column strip: on a handheld screen a flow's columns are named on a second
        // line of the same sticky shelf, and in a wide window that line is empty and takes no room.
        // No backdrop-filter here: it would become the containing block for the fixed colour and
        // icon pickers inside the header and place them far from their trigger.
        'flex flex-wrap items-center justify-between gap-x-2 rounded-md border px-1.5',
        compact ? 'min-h-7' : 'min-h-flow-head',
        surface ?? 'border-slate-200/70 bg-surface',
        sticky && 'sticky top-0 z-20',
        // Each header is its own stacking context; raise the one whose picker is open so its
        // panel paints in front of every other sticky workflow header.
        'has-[[data-picker-panel]]:z-50',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-1.5 short:flex-initial">
        {onToggle && <WorkflowToggle name={name} collapsed={collapsed ?? false} onToggle={onToggle} className="h-6 w-6" />}
        {mark !== undefined ? mark : color ? <FlowMark color={color} icon={icon} /> : null}
        <h2
          id={titleId}
          aria-label={titleLabel}
          className={cn(
            'flex shrink-0 items-center font-semibold text-slate-800',
            compact ? 'text-meta' : emphasis ? 'text-heading' : 'text-title',
          )}
        >
          {title}
        </h2>
        {description !== undefined && description !== null && (
          <div className="flex min-w-0 flex-1 items-center gap-1.5 short:flex-initial">
            {typeof description === 'string' ? (
              <span className={cn('min-w-0 truncate', compact ? 'text-micro' : 'text-meta', emphasis ? 'text-slate-700' : 'text-slate-600')}>
                {description}
              </span>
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
