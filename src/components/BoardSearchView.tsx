import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Bookmark, Check, ChevronDown, ChevronLeft, ChevronRight, Minus, Search, SlidersHorizontal, X } from 'lucide-react'
import { indexIssueTypes, noIssueType } from '@/domain/lookups'
import { boardInitiatives, initiativeCategoryById, isPortfolio, itemsOnBoard, NONE_TYPE_ID, tagsOf } from '@/domain/board'
import {
  BOARD_SEARCH_DAY_BUCKETS,
  BOARD_SEARCH_PAGE_SIZE,
  pageOf,
  searchBoard,
  searchFacetCounts,
  type BoardSearchHit,
  type BoardSearchNote,
} from '@/domain/boardSearch'
import { hasActiveFilters, sameSavedView, savedFiltersForBoard, snapshotOfSavedView, snapshotOfView, type SavedFilter } from '@/domain/filters'
import { dueState } from '@/domain/due'
import { STAGES, STAGE_LABELS } from '@/domain/lanes'
import { peopleOf } from '@/domain/users'
import { fetchNoteHits } from '@/lib/history'
import { chipColors, STAGE_PILL } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { usePhone } from '@/lib/viewport'
import type { Stage, Tag, User } from '@/domain/types'
import { DueChip } from './DueChip'
import { PersonAvatar } from './PersonAvatar'
import { PersonPicker } from './PersonPicker'
import { PRIORITY_META, PRIORITY_ORDER, PriorityBadge } from './PriorityBadge'
import { SavedFiltersSection } from './SavedFiltersSection'
import { QuickFilterChips } from './QuickFilterChips'
import { useViewConfig } from '@/lib/useViewConfig'
import { shareViewUrl } from '@/lib/shareView'
import { TypeIcon, VocabularyMark } from './TypeIcon'
import { RowList, RowListItem } from './RowList'
import { PortfolioSearchView } from './PortfolioSearchView'

const SEARCH_FIELD_LABEL: Record<NonNullable<BoardSearchHit['match']>['field'], string> = {
  title: 'Title',
  description: 'Description',
  link: 'Link',
  note: 'Comment',
}

const NO_STAGE: Stage | 'all' = 'all'

/**
 * Search a board.
 *
 * A portfolio manages objectives, key results and periods rather than cards, so it reads through
 * the portfolio search; every other board searches its own live cards and initiatives.
 */
export function BoardSearchView({ boardId }: { boardId: string }) {
  const portfolio = useStore((state) => isPortfolio(state.boards.find((board) => board.id === boardId)))
  return portfolio ? <PortfolioSearchView boardId={boardId} /> : <CardBoardSearchView boardId={boardId} />
}

/**
 * Search this board's live work.
 *
 * The top-bar finder is a jump; this is the review surface. One query over the board's own cards
 * and initiatives, the board's filters alongside it, and a table of the metadata a reader needs to
 * judge a result without opening it. A row is a way into the card; the search stays behind the
 * drawer, so a reader can come back to the set.
 */
function CardBoardSearchView({ boardId }: { boardId: string }) {
  const phone = usePhone()
  const boards = useStore((s) => s.boards)
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const issueTypes = useStore((s) => s.issueTypes)
  const users = useStore((s) => s.users)
  const filters = useStore((s) => s.filters)
  const setFilters = useStore((s) => s.setFilters)
  const clearFilters = useStore((s) => s.clearFilters)
  const query = useStore((s) => s.boardSearch)
  const setBoardSearch = useStore((s) => s.setBoardSearch)
  const openItem = useStore((s) => s.openItem)
  const savedFilters = useStore((s) => s.savedFilters)
  const saveFilter = useStore((s) => s.saveFilter)
  const updateSavedFilter = useStore((s) => s.updateSavedFilter)
  const applySavedFilter = useStore((s) => s.applySavedFilter)
  const removeSavedFilter = useStore((s) => s.removeSavedFilter)
  const askConfirm = useStore((s) => s.askConfirm)

  const board = boards.find((b) => b.id === boardId)
  const graph = useMemo(() => ({ items, edges, links, placements, lanes }), [items, edges, links, placements, lanes])
  const subtaskTypeId = issueTypes.find((type) => type.name === 'Sub-task')?.id
  const boardItems = useMemo(
    () =>
      itemsOnBoard(boardId, placements, items).filter(
        (item) => !item.archived && item.typeId !== subtaskTypeId,
      ),
    [boardId, placements, items, subtaskTypeId],
  )
  // Search reads initiatives as well as cards, so its type filter offers the workspace's whole
  // vocabulary except Sub-task — None first, then the order the workspace keeps.
  const types = issueTypes
    .filter((type) => type.name !== 'Sub-task')
    .sort((a, b) => (a.id === NONE_TYPE_ID ? -1 : b.id === NONE_TYPE_ID ? 1 : 0))
  const typeIndex = useMemo(() => indexIssueTypes(issueTypes), [issueTypes])
  const typeOf = (typeId: string) => typeIndex.get(typeId) ?? noIssueType(typeId)
  const initiativesHere = useMemo(
    () => boardInitiatives(graph, boardId, issueTypes).sort((a, b) => a.title.localeCompare(b.title)),
    [boardId, graph, issueTypes],
  )
  const people = [...users].sort((a, b) => a.name.localeCompare(b.name))
  const selectedAssignees = peopleOf(users, filters.assigneeIds)
  const tagsHere = [...new Map(boardItems.flatMap((item) => tagsOf(boards, item)).map((tag) => [tag.id, tag])).values()].sort(
    (a, b) => a.name.localeCompare(b.name),
  )

  const [stage, setStage] = useState<Stage | 'all'>(NO_STAGE)
  const [saveName, setSaveName] = useState('')
  const [page, setPage] = useState(0)
  const [active, setActive] = useState(-1)
  const presets = savedFiltersForBoard(savedFilters, boardId)
  const view = useViewConfig(boardId)
  // The Search box is this view's text filter: it is saved with the property filters, marks a
  // matching saved view active, and is restored when one is applied.
  const savableFilters = { ...filters, text: query.trim() || undefined }
  const hasSavableFilters = hasActiveFilters(savableFilters)
  const activeSaved = hasSavableFilters
    ? presets.find((saved) => sameSavedView(saved, savableFilters, view))
    : undefined
  const applySearchSavedFilter = (id: string) => {
    const saved = savedFilters.find((entry) => entry.id === id)
    if (!saved) return
    applySavedFilter(id)
    // Search has no visible board Text field; its query carries the saved text instead.
    setFilters({ text: undefined })
    setBoardSearch(saved.filters.text?.trim() ?? '')
  }
  const shareUrl = (saved?: SavedFilter) => {
    const snapshot = saved ? snapshotOfSavedView(saved, view) : snapshotOfView(savableFilters, view)
    const q = snapshot.filters.text?.trim() ?? ''
    return shareViewUrl({ boardId, view: 'search', ...(q ? { q } : {}) }, snapshot)
  }
  const [notes, setNotes] = useState<BoardSearchNote[]>([])
  const [notesState, setNotesState] = useState<'idle' | 'loading' | 'ready'>('idle')
  const inputRef = useRef<HTMLInputElement>(null)
  const filtersKey = JSON.stringify(filters)

  // A new reading starts at the top: a page number from the previous words is not a place in these.
  useEffect(() => {
    setPage(0)
    setActive(-1)
  }, [query, filtersKey, stage, boardId])

  // A page is a new set of rows; a highlighted row from the previous page is not on this one.
  useEffect(() => setActive(-1), [page])

  // "/" focuses the board search, the same habit the global finder has. The global finder leaves
  // the key alone while this view is open, so the two cannot fight over the caret.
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

  // Notes are the one field the browser may not hold. The server answers the notes on this board's
  // work; a static deployment answers nothing, and the local logs remain the whole search.
  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setNotes([])
      setNotesState('idle')
      return
    }
    let live = true
    setNotes([])
    setNotesState('loading')
    const timer = setTimeout(() => {
      void fetchNoteHits(q, boardId).then((answer) => {
        if (!live) return
        setNotes(answer ?? [])
        setNotesState('ready')
      })
    }, 180)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [query, boardId])

  const hits = useMemo(
    () => searchBoard({ boardId, query, items, placements, lanes, edges, links, issueTypes, filters, notes, stage }),
    [boardId, query, items, placements, lanes, edges, links, issueTypes, filters, notes, stage],
  )
  const shown = useMemo(() => pageOf(hits, page, BOARD_SEARCH_PAGE_SIZE), [hits, page])
  const facets = useMemo(
    () =>
      searchFacetCounts({
        boardId,
        query,
        items,
        placements,
        lanes,
        edges,
        links,
        issueTypes,
        filters,
        notes,
        stage,
      }),
    [boardId, query, items, placements, lanes, edges, links, issueTypes, filters, notes, stage],
  )
  const savedCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const saved of savedFiltersForBoard(savedFilters, boardId)) {
      counts[saved.id] = searchBoard({
        boardId,
        query: saved.filters.text?.trim() ?? '',
        items,
        placements,
        lanes,
        edges,
        links,
        issueTypes,
        filters: { ...saved.filters, text: undefined },
        stage: NO_STAGE,
      }).length
    }
    return counts
  }, [boardId, savedFilters, items, placements, lanes, edges, links, issueTypes])

  useEffect(() => {
    if (!shown.rows[active]) return
    document.getElementById(`board-search-row-${shown.rows[active].item.id}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, shown.rows])

  const open = (id: string) => openItem(id)

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (shown.rows.length) setActive((current) => Math.min(current + 1, shown.rows.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((current) => Math.max(current - 1, 0))
    } else if (event.key === 'Enter') {
      const hit = shown.rows[active]
      if (hit) {
        event.preventDefault()
        open(hit.item.id)
      }
    }
  }

  const filtersOn = hasSavableFilters || stage !== NO_STAGE
  const statusActive = filtersOn || Boolean(activeSaved)
  const filterStatus = activeSaved
    ? `Saved view: ${activeSaved.name}`
    : filtersOn
      ? 'Filters active'
      : 'No filters'
  // On a phone the filter controls fold behind one row, so the results are what a search shows
  // first. The query stays visible with the card; a filter that is on keeps applying while the
  // controls are closed, and the row names any saved set.
  const [filtersOpen, setFiltersOpen] = useState(false)
  const clearEverything = () => {
    clearFilters()
    setBoardSearch('')
    setStage(NO_STAGE)
  }

  const hasQuery = query.trim().length > 0
  const summary = hasQuery
    ? `${shown.total} result${shown.total === 1 ? '' : 's'} for “${query.trim()}”${
        notesState === 'loading' ? ' · searching comments…' : ''
      }`
    : ''

  const filterHeader = (
    <div className="flex flex-wrap items-center gap-2">
      <h2 className="flex items-center gap-1.5 text-meta font-semibold text-slate-800">
        <SlidersHorizontal size={13} aria-hidden className="text-slate-500" />
        Filters
      </h2>
      <div className="ml-auto flex items-center gap-2">
        {!activeSaved && (
          <span
            data-search-filter-status
            className={cn('text-micro', filtersOn ? 'font-medium text-indigo-700' : 'text-slate-500')}
          >
            {filtersOn ? 'Filters active' : 'No filters'}
          </span>
        )}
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

  return (
    <div data-board-search className="h-full min-h-0 overflow-auto bg-ground p-4 [scrollbar-gutter:stable]" data-board-id={boardId}>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
        <section
          id={phone ? undefined : 'board-search-filters'}
          aria-label="Search filters"
          className="rounded-lg border border-slate-300 bg-surface px-3 py-2 shadow-sm"
        >
          {!phone && filterHeader}
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-slate-100 pb-2">
            <SearchSavedFilters
              saved={presets}
              counts={savedCounts}
              activeId={activeSaved?.id}
              onApply={applySearchSavedFilter}
              onUpdate={(id) => updateSavedFilter(id, query.trim())}
              shareUrl={shareUrl}
              onRemove={(id) => {
                const saved = savedFilters.find((entry) => entry.id === id)
                if (!saved) return
                const active = activeSaved?.id === id
                askConfirm({
                  title: `Delete the saved view “${saved.name}”?`,
                  body: active
                    ? 'This removes the saved view from this browser and clears the active filters that match it.'
                    : 'This removes the saved view from this browser. The active filters stay as they are.',
                  confirmLabel: 'Delete saved view',
                  danger: true,
                  onConfirm: () => {
                    removeSavedFilter(id)
                    // The store clears the filters and query; the stage narrowing is this view's.
                    if (active) setStage(NO_STAGE)
                  },
                })
              }}
              name={saveName}
              onName={setSaveName}
              onSave={() => {
                saveFilter(saveName, query.trim())
                setSaveName('')
              }}
              canSave={saveName.trim().length > 0 && hasSavableFilters}
              canStartSave={hasSavableFilters}
              canUpdate={hasSavableFilters}
            />
            <span className="min-w-0 text-micro leading-snug text-slate-500">
              Apply a saved view, or save and update the current filters and board layout.
            </span>
          </div>
          <div className="mt-2">
            <label
              htmlFor="board-search-field"
              className="text-micro font-semibold uppercase tracking-wide text-slate-500"
            >
              Search {board?.name ?? 'this board'}
            </label>
            <div className="relative mt-1">
              <Search
                size={16}
                aria-hidden
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-indigo-600"
              />
              <input
                id="board-search-field"
                ref={inputRef}
                data-board-search-input
                type="search"
                value={query}
                onChange={(event) => setBoardSearch(event.target.value)}
                onKeyDown={onKeyDown}
                aria-describedby={hasQuery ? 'board-search-summary' : undefined}
                placeholder="Title, description, link or comment…"
                className="tap w-full rounded-md border border-slate-300 bg-surface py-1.5 pl-8 pr-2.5 text-body text-slate-800 placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-slate-600">
              {hasQuery && (
                <p id="board-search-summary" role="status" aria-live="polite" data-board-search-summary className="min-w-0 flex-1">
                  {summary}
                </p>
              )}
              <span className={cn('text-micro text-slate-500 pointer-coarse:hidden', !hasQuery && 'ml-auto')}>
                Press / to search · ↑↓ to move · Enter to open
              </span>
            </div>
          </div>

          {phone && (
            <button
              type="button"
              data-search-filters-toggle
              aria-expanded={filtersOpen}
              aria-controls="board-search-filters"
              onClick={() => setFiltersOpen((open) => !open)}
              className="tap mt-2 flex w-full items-center gap-2 rounded-lg border border-slate-300 bg-surface px-3 py-2 text-left text-meta font-semibold text-slate-700 shadow-sm"
            >
              <SlidersHorizontal size={14} aria-hidden className="shrink-0 text-slate-500" />
              Filters
              <span
                data-search-filter-status
                data-search-active-saved={activeSaved?.name}
                title={activeSaved?.name}
                className={cn('min-w-0 truncate font-normal', statusActive ? 'text-indigo-700' : 'text-slate-500')}
              >
                {filterStatus}
              </span>
              <ChevronDown size={14} aria-hidden className={cn('ml-auto shrink-0 text-slate-500 transition', filtersOpen && 'rotate-180')} />
            </button>
          )}
          {(!phone || filtersOpen) && (
          <div id={phone ? 'board-search-filters' : undefined} className="mt-2">
            {phone && filterHeader}
          <div className="mt-2 flex flex-wrap items-start gap-x-2 gap-y-1 border-t border-slate-100 pt-2">
            <span className="w-16 shrink-0 pt-0.5 text-micro font-semibold uppercase tracking-wide text-slate-500">
              Quick
            </span>
            <QuickFilterChips className="min-w-0 flex-1" />
          </div>
          <div className={cn('grid grid-cols-2 gap-2 pt-2 sm:grid-cols-3 lg:grid-cols-8')}>
            <SearchFilterMenu
              label="Type"
              value={filters.typeIds.length > 1 ? '__many__' : filters.typeIds[0] ?? ''}
              onValue={(value) => setFilters({ typeIds: value && value !== '__many__' ? [value] : [] })}
              options={[
                { value: '', label: 'All types', count: facets.type.all },
                ...(filters.typeIds.length > 1
                  ? [{ value: '__many__', label: `${filters.typeIds.length} types`, count: hits.length }]
                  : []),
                ...types.map((type) => {
                  const count = facets.type.byId[type.id] ?? 0
                  if (type.id === NONE_TYPE_ID) {
                    return {
                      value: type.id,
                      label: type.name,
                      count,
                      leading: <Minus size={12} className="text-slate-400" />,
                    }
                  }
                  return {
                    value: type.id,
                    label: type.name,
                    count,
                    leading: <VocabularyMark icon={type.icon} fallback="card" color={type.color} size={12} swatch="type" />,
                  }
                }),
              ]}
            />
            <SearchPersonFilter
              people={people}
              selected={selectedAssignees}
              excluded={filters.assigneeIds}
              unassigned={filters.unassigned}
              countOf={(user) => facets.person.byId[user.id] ?? 0}
              unassignedCount={facets.person.unassigned}
              onAdd={(id) => setFilters({ assigneeIds: [...filters.assigneeIds, id] })}
              onRemove={(id) => setFilters({ assigneeIds: filters.assigneeIds.filter((personId) => personId !== id) })}
              onUnassigned={(unassigned) => setFilters({ unassigned })}
            />
            <SearchFilterMenu
              label="Priority"
              value={filters.priorities.length > 1 ? '__many__' : filters.priorities[0] ?? ''}
              onValue={(value) => setFilters({ priorities: value && value !== '__many__' ? [value] : [] })}
              options={[
                { value: '', label: 'Any priority', count: facets.priority.all },
                ...(filters.priorities.length > 1
                  ? [{ value: '__many__', label: `${filters.priorities.length} priorities`, count: hits.length }]
                  : []),
                ...PRIORITY_ORDER.map((priority) => {
                  const meta = PRIORITY_META[priority]
                  const Icon = meta.icon
                  return {
                    value: priority,
                    label: meta.label,
                    count: facets.priority.byId[priority] ?? 0,
                    leading: (
                      <span data-priority-icon className="flex items-center justify-center">
                        <Icon size={12} className={meta.dot} aria-hidden />
                      </span>
                    ),
                  }
                }),
              ]}
            />
            <SearchFilterMenu
              label="Tag"
              value={filters.tagIds.length > 1 ? '__many__' : filters.tagIds[0] ?? ''}
              onValue={(value) => setFilters({ tagIds: value && value !== '__many__' ? [value] : [] })}
              options={[
                { value: '', label: 'Any tag', count: facets.tag.all },
                ...(filters.tagIds.length > 1
                  ? [{ value: '__many__', label: `${filters.tagIds.length} tags`, count: hits.length }]
                  : []),
                ...tagsHere.map((tag) => ({
                  value: tag.id,
                  label: tag.name,
                  count: facets.tag.byId[tag.id] ?? 0,
                  leading: (
                    <VocabularyMark
                      icon={tag.icon}
                      color={tag.color}
                      size={12}
                      dotColor={chipColors(tag.color).background}
                      swatch="tag"
                    />
                  ),
                })),
              ]}
            />
            <SearchFilterMenu
              label="Initiative"
              value={filters.initiativeId ?? ''}
              onValue={(value) => setFilters({ initiativeId: value || undefined })}
              options={[
                { value: '', label: 'Any initiative', count: facets.initiative.all },
                ...initiativesHere.map((initiative) => {
                  const category = initiativeCategoryById(boards, initiative.initiativeCategoryId)
                  const mark = category ?? typeOf(initiative.typeId)
                  return {
                    value: initiative.id,
                    label: initiative.title,
                    count: facets.initiative.byId[initiative.id] ?? 0,
                    leading: (
                      <VocabularyMark
                        icon={mark.icon}
                        fallback="initiative"
                        color={mark.color}
                        size={12}
                        dotClassName="h-2.5 w-2.5"
                        swatch="type"
                      />
                    ),
                  }
                }),
              ]}
            />
            <FilterSelect
              label="Time in lane"
              value={filters.minAgeDays === undefined ? '' : String(filters.minAgeDays)}
              onValue={(value) => setFilters({ minAgeDays: value ? Number(value) : undefined })}
              options={[
                { value: '', label: `Any time in lane (${facets.age.all})` },
                ...BOARD_SEARCH_DAY_BUCKETS.map((days) => ({
                  value: String(days),
                  label: `${days}+ days in lane (${facets.age.byDays[days] ?? 0})`,
                })),
              ]}
            />
            <FilterSelect
              label="Created"
              value={filters.minCreatedDays === undefined ? '' : String(filters.minCreatedDays)}
              onValue={(value) => setFilters({ minCreatedDays: value ? Number(value) : undefined })}
              options={[
                { value: '', label: `Any time (${facets.created.all})` },
                ...BOARD_SEARCH_DAY_BUCKETS.map((days) => ({
                  value: String(days),
                  label: `${days}+ days old (${facets.created.byDays[days] ?? 0})`,
                })),
              ]}
            />
            <FilterSelect
              label="Last updated"
              value={filters.minUpdatedDays === undefined ? '' : String(filters.minUpdatedDays)}
              onValue={(value) => setFilters({ minUpdatedDays: value ? Number(value) : undefined })}
              options={[
                { value: '', label: `Any time (${facets.updated.all})` },
                ...BOARD_SEARCH_DAY_BUCKETS.map((days) => ({
                  value: String(days),
                  label: `${days}+ days old (${facets.updated.byDays[days] ?? 0})`,
                })),
              ]}
            />
          </div>
          <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-16 shrink-0 text-micro font-semibold uppercase tracking-wide text-slate-500">Stage</span>
              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Stage">
                {(['all', ...STAGES] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={stage === value}
                    onClick={() => setStage(value)}
                    className={cn(
                      'tap rounded-full border px-2 py-0.5 text-micro font-medium transition',
                      stage === value
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-surface text-slate-600 hover:border-slate-300',
                    )}
                  >
                    {value === 'all' ? 'All' : STAGE_LABELS[value]}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-16 shrink-0 text-micro font-semibold uppercase tracking-wide text-slate-500">Signals</span>
              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Signals">
                <StatusToggle label="Blocked" checked={filters.blocked} onChange={(blocked) => setFilters({ blocked })} />
                <StatusToggle label="Overdue" checked={filters.overdue} onChange={(overdue) => setFilters({ overdue })} />
                <StatusToggle label="Due soon" checked={filters.dueSoon} onChange={(dueSoon) => setFilters({ dueSoon })} />
                <StatusToggle label="Late start" checked={filters.lateStart} onChange={(lateStart) => setFilters({ lateStart })} />
                <StatusToggle label="Unowned" checked={filters.unowned} onChange={(unowned) => setFilters({ unowned })} />
              </div>
            </div>
          </div>
          </div>
          )}
        </section>

        {boardItems.length === 0 ? (
          <EmptyState title="Nothing live to search here" body="This board has no cards or initiatives in play. Filed-away work is in the Archive." />
        ) : shown.total === 0 ? (
          !hasQuery ? (
            <EmptyState
              title="No items match these filters"
              body="Nothing on this board matches the active filters. Try clearing a filter."
            />
          ) : notesState === 'loading' ? (
            <EmptyState title="Searching comments…" body={`Looking for “${query.trim()}” beyond this browser’s copy of the cards.`} />
          ) : (
            <EmptyState
              title={`No results for “${query.trim()}”`}
              body={
                filtersOn
                  ? 'Nothing on this board matches both the query and the filters. Try clearing a filter.'
                  : query.trim().length < 2
                    ? 'Try a longer word: comments are searched from two characters.'
                    : 'Nothing on this board has those words in a title, description, link or comment.'
              }
            />
          )
        ) : (
          <div className="overflow-hidden rounded-lg border border-slate-300 bg-surface shadow-sm">
            {phone ? (
              <RowList label={hasQuery ? `Search results for ${query.trim()}` : `Live items on ${board?.name ?? 'this board'}`}>
                {shown.rows.map((hit, index) => {
                  const assignees = (hit.item.assignees ?? []).map((id) => users.find((user) => user.id === id))
                  const type = typeOf(hit.item.typeId)
                  const tags = tagsOf(boards, hit.item)
                  return (
                    <RowListItem
                      key={hit.item.id}
                      id={`board-search-row-${hit.item.id}`}
                      data-search-row={hit.item.id}
                      data-search-match={hit.match?.field}
                      data-search-active={index === active ? '' : undefined}
                      selected={index === active}
                      onOpen={() => open(hit.item.id)}
                      title={hit.item.title}
                      titleData={{ 'data-search-open': hit.item.id }}
                      meta={
                        <>
                          <span
                            className={cn(
                              'max-w-full truncate rounded-md px-1.5 py-0.5 text-micro font-semibold',
                              hit.stage ? STAGE_PILL[hit.stage] : 'bg-slate-100 text-slate-600',
                            )}
                          >
                            {hit.status}
                          </span>
                          {hit.item.blocked && <span className="rounded-md bg-rose-100 px-1 py-px text-micro font-bold text-rose-700">Blocked</span>}
                          <span
                            className="rounded-md px-1 py-px text-micro font-bold uppercase tracking-wide"
                            style={{ backgroundColor: chipColors(type.color).background, color: chipColors(type.color).color }}
                          >
                            {type.name}
                          </span>
                          {hit.item.priority && <PriorityBadge priority={hit.item.priority} />}
                          <DueChip item={hit.item} complete={hit.resolved} className="whitespace-nowrap" />
                          {assignees.length > 0 && (
                            <span className="flex items-center">
                              <People assignees={assignees} />
                            </span>
                          )}
                          <span data-search-created>
                            Created <Created at={hit.item.createdAt} />
                          </span>
                          {tags.length > 0 && <TagChips tags={tags} />}
                        </>
                      }
                    >
                      <MatchSnippet match={hit.match} />
                    </RowListItem>
                  )
                })}
              </RowList>
            ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left">
                <caption className="sr-only">
                  {hasQuery ? `Search results for ${query.trim()}` : 'Live items'} on {board?.name ?? 'this board'}
                </caption>
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100 text-micro uppercase tracking-wide text-slate-600">
                    <th scope="col" className="w-[124px] px-4 py-2 font-semibold">Type</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Name</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Status</th>
                    <th scope="col" className="px-3 py-2 font-semibold">People</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Priority</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Due</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Created</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Tags</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.rows.map((hit, index) => {
                    const assignees = (hit.item.assignees ?? []).map((id) => users.find((user) => user.id === id))
                    const tags = tagsOf(boards, hit.item)
                    const type = typeOf(hit.item.typeId)
                    return (
                      <tr
                        key={hit.item.id}
                        id={`board-search-row-${hit.item.id}`}
                        data-search-row={hit.item.id}
                        data-search-match={hit.match?.field}
                        data-search-active={index === active ? '' : undefined}
                        onClick={() => open(hit.item.id)}
                        className={cn(
                          'cursor-pointer border-b border-slate-100 align-top last:border-0 transition',
                          index === active ? 'bg-indigo-50' : 'hover:bg-slate-50',
                        )}
                      >
                        <td className="w-[124px] whitespace-nowrap px-4 py-2.5">
                          <span
                            className="inline-block rounded-md px-1 py-px text-micro font-bold uppercase tracking-wide"
                            style={{ backgroundColor: chipColors(type.color).background, color: chipColors(type.color).color }}
                          >
                            {type.name}
                          </span>
                        </td>
                        <td className="max-w-[420px] px-3 py-2.5">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation()
                                open(hit.item.id)
                              }}
                              data-search-open={hit.item.id}
                              className="min-w-0 truncate text-left text-body font-semibold text-slate-800 hover:text-indigo-600"
                            >
                              {hit.item.title}
                            </button>
                          </div>
                          <MatchSnippet match={hit.match} />
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex flex-wrap items-center gap-1">
                            {hit.item.blocked && <span className="rounded-md bg-rose-100 px-1 py-px text-micro font-bold text-rose-700">Blocked</span>}
                            <span
                              className={cn(
                                'inline-block max-w-[150px] truncate rounded-md px-1.5 py-0.5 text-micro font-semibold',
                                hit.stage ? STAGE_PILL[hit.stage] : 'bg-slate-100 text-slate-600',
                              )}
                              title={hit.status}
                            >
                              {hit.status}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <People assignees={assignees} />
                        </td>
                        <td className="px-3 py-2.5">
                          {hit.item.priority ? (
                            <PriorityBadge priority={hit.item.priority} />
                          ) : (
                            <span className="text-meta text-slate-500">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          {dueState(hit.item.dueDate, hit.resolved) ? (
                            <DueChip item={hit.item} complete={hit.resolved} className="whitespace-nowrap" />
                          ) : (
                            <span className="text-meta text-slate-500">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-meta text-slate-600">
                          <Created at={hit.item.createdAt} />
                        </td>
                        <td className="px-3 py-2.5">
                          {tags.length === 0 ? (
                            <span className="text-meta text-slate-500">—</span>
                          ) : (
                            <span className="flex flex-wrap gap-1">
                              {tags.slice(0, 3).map((tag) => {
                                const colors = chipColors(tag.color)
                                return (
                                  <span
                                    key={tag.id}
                                    title={tag.name}
                                    className="inline-flex max-w-[120px] items-center gap-1 truncate rounded px-1 py-px text-micro font-semibold"
                                    style={{ backgroundColor: colors.background, color: colors.color }}
                                  >
                                    <TypeIcon icon={tag.icon} size={10} />
                                    {tag.name}
                                  </span>
                                )
                              })}
                              {tags.length > 3 && (
                                <span className="text-micro text-slate-500" title={tags.map((tag) => tag.name).join(', ')}>
                                  +{tags.length - 3}
                                </span>
                              )}
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            )}
            {(shown.pages > 1 || shown.total > 0) && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2 text-meta text-slate-600">
                <span data-search-page role="status" aria-live="polite">
                  {shown.total} {hasQuery ? `result${shown.total === 1 ? '' : 's'}` : `item${shown.total === 1 ? '' : 's'}`} · Page {shown.page} of {shown.pages}
                </span>
                <nav aria-label={hasQuery ? 'Search result pages' : 'Live item pages'} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPage((current) => Math.max(0, current - 1))}
                    disabled={shown.page <= 1}
                    className="tap inline-flex items-center gap-1 rounded-md border border-slate-300 bg-surface px-2 py-1 text-meta font-medium text-slate-600 disabled:opacity-40"
                  >
                    <ChevronLeft size={12} /> Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((current) => Math.min(shown.pages - 1, current + 1))}
                    disabled={shown.page >= shown.pages}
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

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div data-search-empty className="rounded-lg border border-dashed border-slate-300 bg-surface px-6 py-12 text-center shadow-sm">
      <Search size={24} className="mx-auto text-slate-400" />
      <div className="mt-2 text-heading font-semibold text-slate-800">{title}</div>
      <p className="mx-auto mt-1 max-w-xl text-meta text-slate-600">{body}</p>
    </div>
  )
}

type SearchFilterOption = {
  value: string
  label: string
  /** How many items this choice would match under the other active Search filters. */
  count?: number
  /** The card type, initiative category, priority or tag mark shown before the label. */
  leading?: React.ReactNode
}

/**
 * A Search filter choice with its vocabulary styling: a card type's colour/icon, an initiative's
 * category mark, a priority chevron and tone, or a tag's colour/icon. A native select cannot draw those
 * marks, so this is the same fixed, viewport-aware list the bulk bar uses.
 */
function SearchFilterMenu({
  label,
  value,
  onValue,
  options,
}: {
  label: string
  value: string
  onValue: (value: string) => void
  options: SearchFilterOption[]
}) {
  const [open, setOpen] = useState(false)
  const [place, setPlace] = useState<{ left: number; top?: number; bottom?: number; width: number; maxHeight: number } | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = `board-search-filter-${label.toLowerCase()}`
  const selected = options.find((option) => option.value === value) ?? options[0]

  const locate = () => {
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const width = Math.min(Math.max(rect.width, 220), window.innerWidth - 16)
    const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - width - 8))
    const below = window.innerHeight - rect.bottom - 8
    const above = rect.top - 8
    const upward = above >= 120 && (below < 190 || above >= below)
    const room = Math.max(80, Math.min(280, upward ? above : below))
    setPlace(
      upward
        ? { left, bottom: window.innerHeight - rect.top + 4, width, maxHeight: room }
        : { left, top: rect.bottom + 4, width, maxHeight: room },
    )
  }

  useEffect(() => {
    if (!open) return
    const away = (event: MouseEvent) => {
      const target = event.target as Node
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      setOpen(false)
    }
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      triggerRef.current?.focus()
    }
    const close = () => setOpen(false)
    const onScroll = (event: Event) => {
      if (menuRef.current?.contains(event.target as Node)) return
      close()
    }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', key, true)
    document.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('mousedown', away)
      document.removeEventListener('keydown', key, true)
      document.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  return (
    <div
      data-search-filter={label.toLowerCase()}
      className="flex min-w-0 flex-col gap-0.5 text-micro font-semibold uppercase tracking-wide text-slate-500"
    >
      <span>{label}</span>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Filter by ${label.toLowerCase()}: ${selected?.label ?? ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => {
          if (open) {
            setOpen(false)
            return
          }
          locate()
          setOpen(true)
        }}
        className="tap flex w-full min-w-0 items-center gap-1.5 rounded-md border border-slate-300 bg-surface px-2 py-1 text-meta font-normal normal-case tracking-normal text-slate-700 transition hover:border-slate-400"
      >
        {selected?.leading && (
          <span className="flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden>
            {selected.leading}
          </span>
        )}
        <span className="min-w-0 flex-1 truncate text-left">{selected?.label ?? ''}</span>
        <ChevronDown
          size={12}
          aria-hidden
          className={cn('shrink-0 text-slate-400 transition', open && 'rotate-180')}
        />
      </button>
      {open &&
        place &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="listbox"
            aria-label={`${label} filter options`}
            style={{
              position: 'fixed',
              left: place.left,
              ...(place.bottom === undefined ? { top: place.top } : { bottom: place.bottom }),
              width: place.width,
              maxHeight: place.maxHeight,
            }}
            className="z-[70] overflow-y-auto rounded-lg border border-slate-300 bg-surface py-1 shadow-xl"
          >
            {options.map((option) => {
              const chosen = option.value === value
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={chosen}
                  onClick={() => {
                    setOpen(false)
                    onValue(option.value)
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta transition pointer-coarse:min-h-11',
                    chosen ? 'bg-indigo-50 font-medium text-indigo-800' : 'text-slate-700 hover:bg-slate-50',
                  )}
                >
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden>
                    {option.leading ?? null}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {option.count !== undefined && (
                    <span
                      data-search-option-count
                      className="ml-auto shrink-0 text-micro font-medium tabular-nums text-slate-500"
                    >
                      {option.count}
                      <span className="sr-only"> {option.count === 1 ? 'item' : 'items'}</span>
                    </span>
                  )}
                  <span className="flex h-3 w-3 shrink-0 items-center justify-center" aria-hidden>
                    {chosen && <Check size={12} className="text-indigo-600" />}
                  </span>
                </button>
              )
            })}
          </div>,
          document.body,
        )}
    </div>
  )
}

function SearchSavedFilters({
  saved,
  counts,
  activeId,
  onApply,
  onUpdate,
  onRemove,
  shareUrl,
  name,
  onName,
  onSave,
  canSave,
  canStartSave,
  canUpdate,
}: {
  saved: SavedFilter[]
  counts?: Readonly<Record<string, number>>
  activeId?: string
  onApply: (id: string) => void
  onUpdate: (id: string) => void
  onRemove: (id: string) => void
  shareUrl: (saved?: SavedFilter) => string
  name: string
  onName: (n: string) => void
  onSave: () => void
  canSave: boolean
  canStartSave: boolean
  canUpdate: boolean
}) {
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState<{ left: number; width: number; top?: number; bottom?: number } | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const activeSaved = saved.find((entry) => entry.id === activeId)

  const close = (refocus = false) => {
    setOpen(false)
    onName('')
    if (refocus) triggerRef.current?.focus()
  }

  const show = () => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const width = Math.min(352, window.innerWidth - 16)
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8)
    const below = window.innerHeight - rect.bottom
    const above = rect.top
    const position =
      below < 320 && above > below
        ? { left, width, bottom: window.innerHeight - rect.top + 4 }
        : { left, width, top: rect.bottom + 4 }
    setAt(position)
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
      onName('')
    }
    const onScroll = (event: Event) => {
      if (panelRef.current?.contains(event.target as Node)) return
      setOpen(false)
      onName('')
    }
    const onResize = () => {
      setOpen(false)
      onName('')
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      const target = event.target as HTMLElement | null
      // Escape in the naming field cancels naming first; the next Escape closes the panel.
      if (target?.tagName === 'INPUT' && panelRef.current?.contains(target)) return
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      onName('')
      triggerRef.current?.focus()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onResize)
    window.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [open, onName])

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={activeSaved ? `Saved views: ${activeSaved.name}` : 'Saved views'}
        aria-expanded={open}
        aria-controls={open ? 'board-search-saved-filters-panel' : undefined}
        data-search-active-saved={activeSaved?.name}
        onClick={() => (open ? close() : show())}
        title={activeSaved ? `Saved views · Active: ${activeSaved.name}` : 'Apply or save a view'}
        className={cn(
          'tap inline-flex max-w-[18rem] items-center gap-1.5 rounded-md border px-2.5 py-1 text-meta font-medium shadow-sm transition',
          activeSaved
            ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
            : 'border-slate-300 bg-surface text-slate-700 hover:border-indigo-300 hover:text-indigo-700',
        )}
      >
        <Bookmark size={13} aria-hidden className="shrink-0" />
        <span className="min-w-0 truncate">{activeSaved ? activeSaved.name : 'Saved views'}</span>
        {activeSaved && <Check size={11} aria-hidden className="shrink-0" />}
      </button>
      {open && at && (
        <div
          ref={panelRef}
          id="board-search-saved-filters-panel"
          role="group"
          aria-label="Saved views"
          style={{
            left: at.left,
            width: at.width,
            ...(at.top !== undefined ? { top: at.top } : { bottom: at.bottom }),
          }}
          className="motion-menu fixed z-[60] max-h-[min(28rem,calc(100vh-2rem))] overflow-y-auto rounded-lg border border-slate-300 bg-surface p-2 shadow-xl"
        >
          <SavedFiltersSection
            saved={saved}
            counts={counts}
            activeId={activeId}
            onApply={(id) => {
              onApply(id)
              close(true)
            }}
            onUpdate={onUpdate}
            onRemove={onRemove}
            shareUrl={shareUrl}
            name={name}
            onName={onName}
            onSave={onSave}
            canSave={canSave}
            canStartSave={canStartSave}
            canUpdate={canUpdate}
          />
        </div>
      )}
    </div>
  )
}

function FilterSelect({
  label,
  value,
  onValue,
  options,
}: {
  label: string
  value: string
  onValue: (value: string) => void
  options: Array<{ value: string; label: string }>
}) {
  return (
    <label
      data-search-filter={label.toLowerCase()}
      className="flex min-w-0 flex-col gap-0.5 text-micro font-semibold uppercase tracking-wide text-slate-500"
    >
      {label}
      <select
        aria-label={`Filter by ${label.toLowerCase()}`}
        value={value}
        onChange={(event) => onValue(event.target.value)}
        className="tap w-full min-w-0 rounded-md border border-slate-300 bg-surface px-2 py-1 text-meta font-normal normal-case tracking-normal text-slate-700"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

/**
 * The Search view's person filter: the same selected chips, searchable workspace picker and
 * **Unassigned** choice as the Card filters drawer, in one grid cell. A native select listed every
 * workspace person permanently, which does not scale to a large directory.
 */
function SearchPersonFilter({
  people,
  selected,
  excluded,
  unassigned,
  countOf,
  unassignedCount,
  onAdd,
  onRemove,
  onUnassigned,
}: {
  people: User[]
  selected: Array<{ id: string; name: string; avatarUrl?: string; gone: boolean }>
  excluded: string[]
  unassigned: boolean
  countOf?: (user: User) => number | undefined
  unassignedCount?: number
  onAdd: (id: string) => void
  onRemove: (id: string) => void
  onUnassigned: (unassigned: boolean) => void
}) {
  return (
    <div
      data-search-filter="person"
      className="flex min-w-0 flex-col gap-0.5 text-micro font-semibold uppercase tracking-wide text-slate-500"
    >
      <div className="flex min-h-0 items-center justify-between gap-1">
        <span>Person</span>
        <label className="flex cursor-pointer items-center gap-1 text-micro font-normal normal-case tracking-normal text-slate-600 pointer-coarse:min-h-11">
          <input type="checkbox" checked={unassigned} onChange={(event) => onUnassigned(event.target.checked)} />
          <span className="italic">Unassigned</span>
          {unassignedCount !== undefined && (
            <span data-search-option-count className="tabular-nums text-slate-500">
              {unassignedCount}
              <span className="sr-only"> {unassignedCount === 1 ? 'item' : 'items'}</span>
            </span>
          )}
        </label>
      </div>
      <div
        data-dense
        className="rounded-md border border-slate-300 bg-surface p-1 focus-within:ring-2 focus-within:ring-indigo-400 pointer-coarse:py-0.5"
      >
        {selected.length > 0 && (
          <div data-search-assignees className="mb-1 flex flex-wrap items-center gap-1">
            {selected.map((person) => (
              <span
                key={person.id}
                data-search-assignee={person.id}
                className="flex max-w-full select-none items-center gap-1 rounded-full bg-indigo-50 py-0.5 pl-0.5 pr-1 text-micro font-medium normal-case tracking-normal text-indigo-800 ring-1 ring-indigo-200"
              >
                <PersonAvatar user={person} gone={person.gone} small />
                <span className="max-w-[8rem] truncate" title={person.name}>
                  {person.name}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(person.id)}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-indigo-500 transition hover:bg-indigo-100 hover:text-rose-600 pointer-coarse:h-6 pointer-coarse:w-6"
                  title={`Remove ${person.name} from the assignee filter`}
                  aria-label={`Remove ${person.name} from the assignee filter`}
                >
                  <X size={11} aria-hidden />
                </button>
              </span>
            ))}
          </div>
        )}
        <PersonPicker
          users={people}
          exclude={excluded}
          onPick={(user) => onAdd(user.id)}
          label="Add a person to the search filter"
          placeholder="Search people…"
          emptyLabel="Everyone in the workspace is already picked."
          className="w-full"
          bare
          limit={20}
          closeOnPick
          countOf={countOf}
        />
      </div>
    </div>
  )
}

function StatusToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'tap rounded-full border px-2 py-0.5 text-micro font-medium transition',
        checked ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-slate-200 bg-surface text-slate-600 hover:border-slate-300',
      )}
    >
      {label}
    </button>
  )
}

/** The people on a result: up to four faces, the rest counted, every name said for a screen reader. */
function People({ assignees }: { assignees: Array<User | undefined> }) {
  return (
    <>
    {assignees.length === 0 ? (
      <span className="text-meta text-slate-500">—</span>
    ) : (
      <span className="flex items-center -space-x-1">
        {assignees.slice(0, 4).map((user, position) =>
          user ? (
            <PersonAvatar key={user.id} user={user} small />
          ) : (
            <PersonAvatar key={`gone-${position}`} user={{ name: 'Former member' }} gone small />
          ),
        )}
        {assignees.length > 4 && (
          <span className="ml-1 text-micro text-slate-500" title={assignees.map((user) => user?.name ?? 'Former member').join(', ')}>
            +{assignees.length - 4}
          </span>
        )}
        <span className="sr-only">
          {assignees.map((user) => user?.name ?? 'Former member').join(', ')}
        </span>
      </span>
    )}

    </>
  )
}

// The cell bodies the table and the phone's list share, so a result reads the same in both.

function Created({ at }: { at: string | number }) {
  return <>{new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</>
}

/** A result's tags: three chips, the rest counted with their names in the title. */
function TagChips({ tags }: { tags: Tag[] }) {
  return (
    <span data-search-tags className="flex flex-wrap gap-1">
      {tags.slice(0, 3).map((tag) => {
        const colors = chipColors(tag.color)
        return (
          <span
            key={tag.id}
            title={tag.name}
            className="inline-flex max-w-[120px] items-center gap-1 truncate rounded-md px-1 py-px text-micro font-semibold"
            style={{ backgroundColor: colors.background, color: colors.color }}
          >
            <TypeIcon icon={tag.icon} size={10} />
            {tag.name}
          </span>
        )
      })}
      {tags.length > 3 && (
        <span className="text-micro text-slate-500" title={tags.map((tag) => tag.name).join(', ')}>
          +{tags.length - 3}
        </span>
      )}
    </span>
  )
}

/** Where a result matched, when it was not its title: the field named, the words marked. */
function MatchSnippet({ match }: { match?: BoardSearchHit['match'] }) {
  if (!match || match.field === 'title') return null
  return (
    <p data-search-match-text className="mt-1 line-clamp-2 text-meta leading-snug text-slate-600">
      <span className="font-semibold uppercase tracking-wide text-slate-500">{SEARCH_FIELD_LABEL[match.field]}</span>{' '}
      {match.before}
      <mark className="rounded-sm bg-amber-100 px-px font-semibold text-slate-900">{match.matched}</mark>
      {match.after}
    </p>
  )
}
