import { SlidersHorizontal, X } from 'lucide-react'
import { ageDays, hasActiveFilters, initiativeScope, matchesFilters } from '@/domain/filters'
import { effectiveStage, isDeliveryWorkStage, isDiscoveryStage } from '@/domain/lanes'
import { statusOf, type Graph } from '@/domain/derive'
import { useStore } from '@/store'
import { cn } from '@/lib/utils'
import type { Item } from '@/domain/types'

/**
 * The floating reminder that the board is narrowed.
 *
 * A filter lives in a side drawer and a small count on the Filters button; once that drawer is
 * closed, nothing on the board itself says why cards are dimmed or missing. This notice sits over
 * the board while any card filter is active and the filter drawer is closed — never beside the open
 * drawer, where it would repeat the same count. It says how many cards are shown against the
 * board's total (and how many are dimmed in Dim mode), and gives a direct Clear filters control.
 * It disappears while the drawer is open and the moment the filter is cleared.
 */
export function ActiveFilterNotice() {
  const boardId = useStore((s) => s.boardId)
  const showDiscovery = useStore((s) => s.showDiscovery)
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const issueTypes = useStore((s) => s.issueTypes)
  const filters = useStore((s) => s.filters)
  const filterDisplay = useStore((s) => s.filterDisplay)
  const showFilters = useStore((s) => s.showFilters)
  const clearFilters = useStore((s) => s.clearFilters)

  if (showFilters || !hasActiveFilters(filters)) return null

  const graph: Graph = { items, edges, links, placements, lanes }
  const initiativeId = issueTypes.find((type) => type.name === 'Initiative')?.id
  const itemsById = new Map(items.map((item) => [item.id, item]))
  const now = Date.now()
  const scope = initiativeScope(filters, graph)
  let total = 0
  let matched = 0

  // The same cards the cards workflows render: live cards on this board, never initiatives.
  for (const placement of placements) {
    if (placement.boardId !== boardId) continue
    const item: Item | undefined = itemsById.get(placement.itemId)
    if (!item || item.archived || (initiativeId && item.typeId === initiativeId)) continue
    const stage = effectiveStage(lanes, placement.laneId)
    if (!(showDiscovery ? isDiscoveryStage(stage) : isDeliveryWorkStage(stage))) continue
    total += 1
    const resolved = statusOf(item.id, graph).resolved
    if (matchesFilters(item, filters, resolved, now, ageDays(placement, now), scope, stage)) matched += 1
  }

  const dimmed = total - matched
  const cardWord = showDiscovery ? (total === 1 ? 'option' : 'options') : total === 1 ? 'card' : 'cards'

  return (
    <section
      data-filter-notice
      data-filter-display={filterDisplay}
      role="region"
      aria-label="Active filters"
      className={cn(
        'absolute left-1/2 top-3 z-30 flex w-[min(24rem,calc(100%-1.5rem))] -translate-x-1/2 items-start gap-2 rounded-xl border border-indigo-300 bg-surface p-2.5 text-meta text-slate-700 shadow-2xl',
        'ring-1 ring-indigo-100/70',
      )}
    >
      <span aria-hidden className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-700">
        <SlidersHorizontal size={15} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-slate-900">Filters active</p>
        <p data-filter-count className="mt-0.5 text-micro leading-snug text-slate-600">
          Showing <span className="font-semibold tabular-nums text-slate-800">{matched}</span> of{' '}
          <span className="font-semibold tabular-nums text-slate-800">{total}</span> {cardWord}
          {filterDisplay === 'dim' ? ` · ${dimmed} dimmed` : ''}
        </p>
      </div>
      <button
        type="button"
        data-filter-notice-clear
        onClick={clearFilters}
        aria-label="Clear filters"
        title="Clear every active filter"
        className="tap -mr-1 -mt-1 flex shrink-0 items-center justify-center gap-1 rounded-md border border-slate-200 bg-surface px-2 py-1 text-micro font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
      >
        <X size={11} aria-hidden /> <span>Clear filters</span>
      </button>
    </section>
  )
}
