import type { HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * A table of work, drawn as a list in a narrow window.
 *
 * A wide window reads work as a table: one line per row, a column per fact, headings that say what
 * each column is. A phone has room for none of that, and a table that scrolls sideways hides the
 * very facts it was made to line up. So in a narrow window each row becomes a block — the title on
 * its own line, then the facts that matter as one quiet line under it, then the row's actions — and
 * the rows stay in the order, with the data and the click target, the table has.
 *
 * It is a list rather than a restyled table because a table drawn as blocks still tells a screen
 * reader it is a grid of cells with headings it can no longer see. Every view that does this uses
 * these two pieces, so the pattern is one pattern. A fact whose meaning came from its column heading
 * carries the heading in words here (`2 of 5 done`, `Archived 3 Dec`), since there is no heading.
 */
export function RowList({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <ul aria-label={label} data-row-list className={cn('divide-y divide-slate-100', className)}>
      {children}
    </ul>
  )
}

type RowProps = Omit<HTMLAttributes<HTMLLIElement>, 'title' | 'onClick'> & {
  /**
   * What a press on the row does: the same as a press on the table's row. A table whose rows open
   * nothing leaves it out, and the list's rows open nothing either.
   */
  onOpen?: () => void
  /** The row's name, on its own line and never cut: a phone has the height for it. */
  title: ReactNode
  /** Hooks the table's open control carries (`data-search-open`), kept on the list's title. */
  titleData?: Record<`data-${string}`, string>
  /** The quiet line under the title: state first, then the columns that matter. */
  meta?: ReactNode
  /** The row's own controls, which do not open it. */
  actions?: ReactNode
  /** A control before the title that does not open the row: a selection box. */
  lead?: ReactNode
  /** Everything else a row shows below its facts: a matched snippet, a bar. */
  children?: ReactNode
  selected?: boolean
}

const stop = (event: MouseEvent | KeyboardEvent) => event.stopPropagation()

/**
 * One row. The whole block answers a press, as the table row did; the title is also a real button,
 * so the row is reachable by keyboard and named for a screen reader. Its actions stop the press
 * from reaching the row.
 */
export function RowListItem({
  onOpen,
  title,
  titleData,
  meta,
  actions,
  lead,
  children,
  selected = false,
  className,
  ...rest
}: RowProps) {
  const name = 'block w-full text-left text-body font-semibold leading-snug text-slate-800 [overflow-wrap:anywhere]'
  return (
    <li
      {...rest}
      onClick={onOpen}
      className={cn(
        'flex items-start gap-2 px-3 py-2',
        onOpen && 'cursor-pointer transition hover:bg-slate-50',
        selected && 'bg-indigo-50',
        className,
      )}
    >
      {lead && (
        <div className="flex shrink-0 items-center" onClick={stop} onKeyDown={stop}>
          {lead}
        </div>
      )}
      <div className="min-w-0 flex-1">
        {onOpen ? (
          <button
            type="button"
            {...titleData}
            data-row-title
            onClick={(event) => {
              event.stopPropagation()
              onOpen()
            }}
            className={cn('tap hover:text-indigo-600', name)}
          >
            {title}
          </button>
        ) : (
          <div data-row-title className={name}>
            {title}
          </div>
        )}
        {meta && (
          <div data-row-meta className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-meta text-slate-600">
            {meta}
          </div>
        )}
        {children}
      </div>
      {actions && (
        <div className="flex shrink-0 items-center gap-1" onClick={stop} onKeyDown={stop}>
          {actions}
        </div>
      )}
    </li>
  )
}
