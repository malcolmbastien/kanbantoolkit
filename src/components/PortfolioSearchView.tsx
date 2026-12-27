import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react'
import { HEALTH_META } from '@/domain/health'
import { periodsInOrder } from '@/domain/periods'
import {
  PORTFOLIO_SEARCH_FIELD_LABEL,
  portfolioSearchFacets,
  searchPortfolio,
  type PortfolioSearchHit,
  type PortfolioSearchMatch,
} from '@/domain/portfolioSearch'
import type { PortfolioRisk } from '@/domain/portfolio'
import { periodRangeLabel } from '@/lib/periodRange'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { usePhone } from '@/lib/viewport'
import { StageProgressBar, stageCountsOf } from './StageProgressBar'
import { RowList, RowListItem } from './RowList'

const PAGE_SIZE = 50

const RISK: Record<PortfolioRisk, { label: string; chip: string }> = {
  unserved: { label: 'No coverage', chip: 'bg-amber-50 text-amber-800 ring-amber-300' },
  atRisk: HEALTH_META.atRisk,
  watch: HEALTH_META.watch,
  onTrack: HEALTH_META.healthy,
}

const RISK_ORDER: PortfolioRisk[] = ['unserved', 'atRisk', 'watch', 'onTrack']

const CHIP = 'inline-flex shrink-0 rounded-md px-1.5 py-0.5 text-micro font-bold uppercase tracking-wide ring-1'

/**
 * Search a portfolio board's own entities: the objectives it manages, their key results, periods
 * and attributed initiatives. There are no cards on a portfolio, so the card-oriented filters and
 * table of the team Search do not apply; this reads the portfolio rows the rail and detail use.
 */
export function PortfolioSearchView({ boardId }: { boardId: string }) {
  const phone = usePhone()
  const boards = useStore((s) => s.boards)
  const objectives = useStore((s) => s.objectives)
  const periods = useStore((s) => s.periods)
  const keyResults = useStore((s) => s.keyResults)
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const query = useStore((s) => s.boardSearch)
  const setBoardSearch = useStore((s) => s.setBoardSearch)
  const focusObjective = useStore((s) => s.focusObjective)
  const setView = useStore((s) => s.setView)
  const board = boards.find((candidate) => candidate.id === boardId)

  const [periodId, setPeriodId] = useState<string | undefined>(undefined)
  const [health, setHealth] = useState<PortfolioRisk | undefined>(undefined)
  const [page, setPage] = useState(0)
  const [active, setActive] = useState(-1)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const graph = useMemo(() => ({ items, edges, links, placements, lanes }), [items, edges, links, placements, lanes])
  const searchInput = useMemo(
    () => ({ objectives, periods, keyResults, graph, query, periodId, health }),
    [objectives, periods, keyResults, graph, query, periodId, health],
  )
  const hits = useMemo(() => searchPortfolio(searchInput), [searchInput])
  const facets = useMemo(() => portfolioSearchFacets(searchInput), [searchInput])
  const pages = Math.max(1, Math.ceil(hits.length / PAGE_SIZE))
  const shownPage = Math.min(Math.max(0, page), pages - 1)
  const rows = hits.slice(shownPage * PAGE_SIZE, shownPage * PAGE_SIZE + PAGE_SIZE)
  const orderedPeriods = useMemo(() => periodsInOrder(periods), [periods])

  useEffect(() => {
    setPage(0)
    setActive(-1)
  }, [query, periodId, health, boardId])
  useEffect(() => setActive(-1), [page])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      const element = document.activeElement as HTMLElement | null
      if (element && (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA' || element.isContentEditable)) return
      event.preventDefault()
      inputRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!rows[active]) return
    document.getElementById(`portfolio-search-row-${rows[active].row.objective.id}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, rows])

  const openObjective = (id: string) => {
    focusObjective(id)
    setView('board')
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (rows.length) setActive((current) => Math.min(current + 1, rows.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((current) => Math.max(current - 1, 0))
    } else if (event.key === 'Enter') {
      const hit = rows[active]
      if (hit) {
        event.preventDefault()
        openObjective(hit.row.objective.id)
      }
    }
  }

  const trimmed = query.trim()
  const hasQuery = trimmed.length > 0
  const filtersOn = hasQuery || periodId !== undefined || health !== undefined
  const filterStatus = filtersOn ? 'Filters active' : 'No filters'
  const summary = hasQuery ? `${hits.length} result${hits.length === 1 ? '' : 's'} for “${trimmed}”` : ''
  const clearEverything = () => {
    setBoardSearch('')
    setPeriodId(undefined)
    setHealth(undefined)
  }

  const filterHeader = (
    <div className="flex flex-wrap items-center gap-2">
      <h2 className="flex items-center gap-1.5 text-meta font-semibold text-slate-800">
        <SlidersHorizontal size={13} aria-hidden className="text-slate-500" />
        Filters
      </h2>
      <div className="ml-auto flex items-center gap-2">
        <span
          data-portfolio-search-filter-status
          className={cn('text-micro', filtersOn ? 'font-medium text-indigo-700' : 'text-slate-500')}
        >
          {filterStatus}
        </span>
        {filtersOn && (
          <button
            type="button"
            onClick={clearEverything}
            className="tap inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-0.5 text-micro font-medium text-slate-600 hover:bg-slate-50"
          >
            <X size={11} /> Clear filters
          </button>
        )}
      </div>
    </div>
  )

  const filterCard = (
    <section
      id={phone ? undefined : 'portfolio-search-filters'}
      aria-label="Search filters"
      className="rounded-lg border border-slate-300 bg-surface px-3 py-2 shadow-sm"
    >
      {!phone && filterHeader}
      <div className="mt-2">
        <label htmlFor="portfolio-search-field" className="text-micro font-semibold uppercase tracking-wide text-slate-500">
          Search {board?.name ?? 'this portfolio'}
        </label>
        <div className="relative mt-1">
          <Search size={16} aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-indigo-600" />
          <input
            id="portfolio-search-field"
            data-portfolio-search-input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setBoardSearch(event.target.value)}
            onKeyDown={onKeyDown}
            aria-describedby={hasQuery ? 'portfolio-search-summary' : undefined}
            placeholder="Objective, key result, description or period…"
            className="tap w-full rounded-md border border-slate-300 bg-surface py-1.5 pl-8 pr-2.5 text-body text-slate-800 placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-slate-600">
          {hasQuery && (
            <p id="portfolio-search-summary" role="status" aria-live="polite" data-portfolio-search-summary className="min-w-0 flex-1">
              {summary}
            </p>
          )}
          <span className={cn('text-micro text-slate-500 pointer-coarse:hidden', !hasQuery && 'ml-auto')}>
            Press / to search · ↑↓ to move · Enter to open objective
          </span>
        </div>
      </div>

      {phone && (
        <button
          type="button"
          data-portfolio-search-filters-toggle
          aria-expanded={filtersOpen}
          aria-controls="portfolio-search-filters"
          onClick={() => setFiltersOpen((open) => !open)}
          className="tap mt-2 flex w-full items-center gap-2 rounded-lg border border-slate-300 bg-surface px-3 py-2 text-left text-meta font-semibold text-slate-700 shadow-sm"
        >
          <SlidersHorizontal size={14} aria-hidden className="shrink-0 text-slate-500" />
          Filters
          <span
            data-portfolio-search-filter-status
            className={cn('min-w-0 truncate font-normal', filtersOn ? 'text-indigo-700' : 'text-slate-500')}
          >
            {filterStatus}
          </span>
        </button>
      )}

      {(!phone || filtersOpen) && (
        <div id={phone ? 'portfolio-search-filters' : undefined} className="mt-2 border-t border-slate-100 pt-2">
          {phone && filterHeader}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(12rem,18rem)_minmax(0,1fr)]">
            <label data-portfolio-search-filter="period" className="flex min-w-0 flex-col gap-0.5 text-micro font-semibold uppercase tracking-wide text-slate-500">
              Period
              <select
                aria-label="Filter by period"
                value={periodId ?? ''}
                onChange={(event) => setPeriodId(event.target.value || undefined)}
                className="tap w-full min-w-0 rounded-md border border-slate-300 bg-surface px-2 py-1 text-meta font-normal normal-case tracking-normal text-slate-700"
              >
                <option value="">All periods ({facets.period.all})</option>
                {orderedPeriods.map((period) => (
                  <option key={period.id} value={period.id}>
                    {period.name} ({facets.period.byId[period.id] ?? 0})
                  </option>
                ))}
              </select>
            </label>
            <div data-portfolio-search-filter="health" className="flex min-w-0 flex-col gap-0.5">
              <span className="text-micro font-semibold uppercase tracking-wide text-slate-500">Health</span>
              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Health">
                <button
                  type="button"
                  aria-pressed={health === undefined}
                  onClick={() => setHealth(undefined)}
                  className={cn(healthPill, health === undefined && HEALTH_PILL_ACTIVE)}
                >
                  All health ({facets.health.all})
                </button>
                {RISK_ORDER.map((risk) => (
                  <button
                    key={risk}
                    type="button"
                    aria-pressed={health === risk}
                    onClick={() => setHealth(health === risk ? undefined : risk)}
                    className={cn(healthPill, health === risk && HEALTH_PILL_ACTIVE)}
                  >
                    {RISK[risk].label} ({facets.health.byRisk[risk]})
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )

  return (
    <div
      data-board-search
      data-portfolio-search
      className="h-full min-h-0 overflow-auto bg-ground p-4 [scrollbar-gutter:stable]"
      data-board-id={boardId}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
        {filterCard}
        {objectives.length === 0 ? (
          <PortfolioEmptyState
            title="No objectives to search"
            body="This portfolio has no objectives yet. Add one from Edit objectives."
          />
        ) : hits.length === 0 ? (
          hasQuery && filtersOn ? (
            <PortfolioEmptyState
              title={`No results for “${trimmed}”`}
              body="Nothing matches both the query and the filters. Try clearing a filter."
            />
          ) : hasQuery ? (
            <PortfolioEmptyState
              title={`No results for “${trimmed}”`}
              body="No objective, key result, description, period or mapped initiative matches those words."
            />
          ) : (
            <PortfolioEmptyState
              title="No objectives match these filters"
              body="No objective in this portfolio matches the active filters. Try clearing a filter."
            />
          )
        ) : (
          <div className="overflow-hidden rounded-lg border border-slate-300 bg-surface shadow-sm">
            {phone ? (
              <RowList label={hasQuery ? `Search results for ${trimmed}` : `Objectives on ${board?.name ?? 'this portfolio'}`}>
                {rows.map((hit, index) => (
                  <PortfolioMobileRow
                    key={hit.row.objective.id}
                    hit={hit}
                    active={index === active}
                    onOpen={() => openObjective(hit.row.objective.id)}
                  />
                ))}
              </RowList>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] border-collapse text-left">
                  <caption className="sr-only">
                    {hasQuery ? `Search results for ${trimmed}` : 'Objectives'} on {board?.name ?? 'this portfolio'}
                  </caption>
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-100 text-micro uppercase tracking-wide text-slate-600">
                      <th scope="col" className="px-4 py-2 font-semibold">Objective</th>
                      <th scope="col" className="px-3 py-2 font-semibold">Key results</th>
                      <th scope="col" className="px-3 py-2 font-semibold">Period</th>
                      <th scope="col" className="px-3 py-2 font-semibold">Progress</th>
                      <th scope="col" className="px-3 py-2 font-semibold">Health</th>
                      <th scope="col" className="px-3 py-2 font-semibold">Initiatives</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((hit, index) => {
                      const { row } = hit
                      const risk = RISK[row.risk]
                      const roll = row.rollup
                      return (
                        <tr
                          key={row.objective.id}
                          id={`portfolio-search-row-${row.objective.id}`}
                          data-portfolio-search-row={row.objective.id}
                          data-portfolio-search-active={index === active ? '' : undefined}
                          onClick={() => openObjective(row.objective.id)}
                          className={cn(
                            'cursor-pointer border-b border-slate-100 align-top last:border-0 transition',
                            index === active ? 'bg-indigo-50' : 'hover:bg-slate-50',
                          )}
                        >
                          <td className="max-w-[360px] px-4 py-2.5">
                            <button
                              type="button"
                              data-portfolio-search-open={row.objective.id}
                              onClick={(event) => {
                                event.stopPropagation()
                                openObjective(row.objective.id)
                              }}
                              className="min-h-6 text-left text-body font-semibold text-slate-800 hover:text-indigo-600"
                            >
                              {row.objective.title}
                            </button>
                            <PortfolioMatchSnippet match={hit.match} />
                          </td>
                          <td className="max-w-[300px] px-3 py-2.5">
                            {row.keyResults.length === 0 ? (
                              <span className="text-meta text-slate-500">—</span>
                            ) : (
                              <ul className="space-y-0.5 text-meta text-slate-700">
                                {row.keyResults.map((keyResult) => (
                                  <li key={keyResult.id} className="flex items-start gap-1.5">
                                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-violet-400" aria-hidden="true" />
                                    <span className="min-w-0 break-words leading-snug">{keyResult.title}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-meta text-slate-700">
                            {row.period ? (
                              <>
                                <span className="block font-medium">{row.period.name}</span>
                                <span className="block text-micro text-slate-500">{periodRangeLabel(row.period)}</span>
                              </>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </td>
                          <td className="min-w-[150px] px-3 py-2.5 text-meta text-slate-700">
                            {roll ? (
                              <div>
                                <div className="flex flex-wrap items-baseline gap-x-2">
                                  <span className="font-semibold tabular-nums text-indigo-700">{roll.percent}%</span>
                                  <span className="text-micro tabular-nums text-slate-600">
                                    {roll.done} of {roll.total} done
                                  </span>
                                </div>
                                <StageProgressBar counts={stageCountsOf(roll)} className="mt-1 w-24" height="h-1.5" />
                              </div>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <span className={cn(CHIP, risk.chip)}>{risk.label}</span>
                          </td>
                          <td className="px-3 py-2.5 text-meta text-slate-700">
                            {row.serving.length === 0 ? (
                              <span className="text-slate-500">—</span>
                            ) : (
                              <>
                                <span className="block font-medium">
                                  {row.serving.length} initiative{row.serving.length === 1 ? '' : 's'}
                                </span>
                                <span className="block max-w-[220px] truncate text-micro text-slate-500" title={row.serving.map((i) => i.title).join(', ')}>
                                  {row.serving.slice(0, 2).map((i) => i.title).join(', ')}
                                  {row.serving.length > 2 ? ` +${row.serving.length - 2} more` : ''}
                                </span>
                              </>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {pages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2 text-meta text-slate-600">
                <span data-portfolio-search-page role="status" aria-live="polite">
                  {hits.length} objective{hits.length === 1 ? '' : 's'} · Page {shownPage + 1} of {pages}
                </span>
                <nav aria-label="Search result pages" className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPage((current) => Math.max(0, current - 1))}
                    disabled={shownPage === 0}
                    className="tap inline-flex items-center gap-1 rounded-md border border-slate-300 bg-surface px-2 py-1 text-meta font-medium text-slate-600 disabled:opacity-40"
                  >
                    <ChevronLeft size={12} /> Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((current) => Math.min(pages - 1, current + 1))}
                    disabled={shownPage >= pages - 1}
                    className="tap inline-flex items-center gap-1 rounded-md border border-slate-300 bg-surface px-2 py-1 text-meta font-medium text-slate-600 disabled:opacity-40"
                  >
                    Next <ChevronRight size={12} />
                  </button>
                </nav>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

const healthPill = 'tap rounded-full border px-2 py-0.5 text-micro font-medium transition'
const HEALTH_PILL_ACTIVE = 'border-indigo-300 bg-indigo-50 text-indigo-700'

function PortfolioMatchSnippet({ match }: { match?: PortfolioSearchMatch }) {
  if (!match || match.field === 'objective') return null
  return (
    <p data-portfolio-search-match-text className="mt-1 line-clamp-2 text-meta leading-snug text-slate-600">
      <span className="font-semibold uppercase tracking-wide text-slate-500">
        {PORTFOLIO_SEARCH_FIELD_LABEL[match.field]}
      </span>{' '}
      {match.before}
      <mark className="rounded-sm bg-amber-100 px-px font-semibold text-slate-900">{match.matched}</mark>
      {match.after}
    </p>
  )
}

function PortfolioMobileRow({
  hit,
  active,
  onOpen,
}: {
  hit: PortfolioSearchHit
  active: boolean
  onOpen: () => void
}) {
  const { row } = hit
  const risk = RISK[row.risk]
  const roll = row.rollup
  return (
    <RowListItem
      id={`portfolio-search-row-${row.objective.id}`}
      data-portfolio-search-row={row.objective.id}
      data-portfolio-search-active={active ? '' : undefined}
      selected={active}
      onOpen={onOpen}
      title={row.objective.title}
      titleData={{ 'data-portfolio-search-open': row.objective.id }}
      meta={
        <>
          <span className={cn(CHIP, risk.chip)}>{risk.label}</span>
          {row.period && <span>{row.period.name}</span>}
          {roll && (
            <span className="tabular-nums">
              {roll.percent}% · {roll.done} of {roll.total} done
            </span>
          )}
          <span>
            {row.serving.length} initiative{row.serving.length === 1 ? '' : 's'}
          </span>
        </>
      }
    >
      <PortfolioMatchSnippet match={hit.match} />
      {row.keyResults.length > 0 && (
        <ul className="mt-1 space-y-0.5 text-meta text-slate-700">
          {row.keyResults.map((keyResult) => (
            <li key={keyResult.id} className="flex items-start gap-1.5">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-violet-400" aria-hidden="true" />
              <span className="min-w-0 break-words leading-snug">{keyResult.title}</span>
            </li>
          ))}
        </ul>
      )}
    </RowListItem>
  )
}

function PortfolioEmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div data-portfolio-search-empty className="rounded-lg border border-dashed border-slate-300 bg-surface px-6 py-12 text-center shadow-sm">
      <Search size={24} className="mx-auto text-slate-400" />
      <div className="mt-2 text-heading font-semibold text-slate-800">{title}</div>
      <p className="mx-auto mt-1 max-w-xl text-meta text-slate-600">{body}</p>
    </div>
  )
}
