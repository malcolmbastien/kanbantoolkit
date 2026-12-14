import { useLayoutEffect } from 'react'
import { cn } from '@/lib/utils'
import type { BoardViewEntry } from './boardViews'

/** The bar's own height, without the home indicator below it. */
const BAR_HEIGHT = '56px'

/**
 * The board's views at the foot of a narrow window: where the thumb is, each one named under its
 * icon, the current one held in a pill so it reads without its colour.
 *
 * It is a part of the page's column rather than a layer over it, so nothing the board draws sits
 * underneath. What does float — the bulk bar, the pick chips, a notice — clears it by
 * `--bottom-chrome`, which the bar sets on the root while it is on screen.
 */
export function ViewBar({ views, disabled = false }: { views: BoardViewEntry[]; disabled?: boolean }) {
  useLayoutEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--bottom-chrome', `calc(${BAR_HEIGHT} + var(--safe-bottom))`)
    return () => {
      root.style.removeProperty('--bottom-chrome')
    }
  }, [])

  return (
    <nav
      aria-label="Views"
      data-view-bar
      className="flex h-[calc(56px+var(--safe-bottom))] shrink-0 items-stretch border-t border-slate-300 bg-surface pb-[var(--safe-bottom)] pl-[var(--safe-left)] pr-[var(--safe-right)]"
    >
      {views.map((view) => {
        const Icon = view.icon
        return (
          <button
            key={view.id}
            type="button"
            onClick={view.onSelect}
            disabled={disabled}
            aria-current={view.active ? 'page' : undefined}
            className={cn(
              'tap group flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-micro transition disabled:opacity-40',
              view.active ? 'font-semibold text-indigo-700' : 'font-medium text-slate-600 hover:text-slate-900',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'flex h-7 w-12 items-center justify-center rounded-full transition-colors',
                view.active ? 'bg-indigo-100' : 'group-hover:bg-slate-100',
              )}
            >
              <Icon size={20} strokeWidth={view.active ? 2.25 : 1.75} />
            </span>
            <span className="max-w-full truncate px-0.5 leading-tight">{view.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
