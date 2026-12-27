import { useId } from 'react'
import { QUICK_FILTERS, quickFilterActive, toggleQuickFilter } from '@/domain/filters'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'

/**
 * The built-in quick filters shared by the Card filters drawer and the Search filter block.
 *
 * Each chip is a shortcut to one existing facet, so pressing it toggles that facet and leaves
 * every other active filter alone. My items needs to know whose screen this is; without a
 * current person it stays disabled and says why instead of guessing who "my" is.
 */
export function QuickFilterChips({ className }: { className?: string }) {
  const filters = useStore((s) => s.filters)
  const setFilters = useStore((s) => s.setFilters)
  const meUserId = useStore((s) => s.meUserId)
  const hintId = useId()
  return (
    <>
      <div role="group" aria-label="Quick filters" data-quick-filters className={cn('flex flex-wrap items-center gap-1', className)}>
        {QUICK_FILTERS.map((quick) => {
          const disabled = quick.key === 'mine' && !meUserId
          const active = !disabled && quickFilterActive(filters, quick.key, meUserId)
          return (
            <button
              key={quick.key}
              type="button"
              data-quick-filter={quick.key}
              aria-pressed={active}
              disabled={disabled}
              aria-describedby={disabled ? hintId : undefined}
              title={
                disabled
                  ? 'My items needs a current person in this workspace'
                  : quick.hint
              }
              onClick={() => setFilters(toggleQuickFilter(filters, quick.key, meUserId))}
              className={cn(
                'cursor-pointer select-none rounded-full border px-2 py-0.5 text-micro font-medium transition pointer-coarse:min-h-11 pointer-coarse:px-3',
                active
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-surface text-slate-600 hover:border-slate-300 hover:text-slate-900',
                disabled && 'cursor-not-allowed opacity-45 hover:border-slate-200 hover:text-slate-600',
              )}
            >
              {quick.label}
            </button>
          )
        })}
      </div>
      {!meUserId && (
        <p id={hintId} data-quick-filter-mine-hint className="mt-1 basis-full text-micro leading-snug text-slate-600">
          Set who you are in this workspace to use My items.
        </p>
      )}
    </>
  )
}
