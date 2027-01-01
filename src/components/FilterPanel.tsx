import { Minus, X } from 'lucide-react'
import { PANEL_LAYER, PanelClose, usePanelLayer } from './item-panel/parts'
import { usePanelEntrance } from '@/lib/usePanelEntrance'
import { boardInitiatives, boardTags, cardTypes, initiativeTypeId, NONE_TYPE_ID, tagsOf } from '@/domain/board'
import { peopleOf } from '@/domain/users'
import { lineageOf, statusOf, type Graph } from '@/domain/derive'
import { effectiveStage, isDeliveryWorkStage, isDiscoveryStage } from '@/domain/lanes'
import { cardsFlows } from '@/domain/flows'
import { ageDays, hasActiveFilters, initiativeScope, matchesFilters, sameSavedView, savedFiltersForBoard, snapshotOfSavedView, snapshotOfView, type SavedFilter } from '@/domain/filters'
import { BOARD_DETAIL_LABEL, BOARD_DETAIL_LEVELS } from '@/domain/boardDetail'
import {
  BOARD_DENSITIES,
  BOARD_DENSITY_HINT,
  BOARD_DENSITY_LABEL,
  CARD_GROUPINGS,
  CARD_GROUPING_HINT,
  CARD_GROUPING_LABEL,
  CARD_SORTS,
  CARD_SORT_HINT,
  CARD_SORT_LABEL,
} from '@/domain/boardView'
import { useViewConfig } from '@/lib/useViewConfig'
import { shareViewUrl } from '@/lib/shareView'
import { QuickFilterChips } from './QuickFilterChips'
import { PRIORITY_META, PRIORITY_ORDER, type Priority } from './PriorityBadge'
import { chipColors } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { announce } from '@/lib/announce'
import { useStore } from '@/store'
import { useRef, useState } from 'react'
import type { Item, Tag } from '@/domain/types'
import { VocabularyMark } from './TypeIcon'
import { PersonAvatar } from './PersonAvatar'
import { PersonPicker } from './PersonPicker'
import { SavedFiltersSection } from './SavedFiltersSection'

const OPTION_CLS =
  'flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-surface px-2 py-1 hover:bg-slate-50 pointer-coarse:min-h-11'

/**
 * The board filter panel — a right-side panel (like the item panel) with quick filters, a text
 * query, one per card type, plus blocked / overdue / due soon, the board's reading choices, and
 * the named saved views a board can re-apply or share.
 */
export function FilterPanel() {
  const boardId = useStore((s) => s.boardId)
  const showDiscovery = useStore((s) => s.showDiscovery)
  const boards = useStore((s) => s.boards)
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const issueTypes = useStore((s) => s.issueTypes)
  const filters = useStore((s) => s.filters)
  const filterDisplay = useStore((s) => s.filterDisplay)
  const setFilterDisplay = useStore((s) => s.setFilterDisplay)
  const toggleFilters = useStore((s) => s.toggleFilters)
  const toggleFilterType = useStore((s) => s.toggleFilterType)
  const setFilters = useStore((s) => s.setFilters)
  const clearFilters = useStore((s) => s.clearFilters)
  const editMode = useStore((s) => s.editMode)
  const setBoardDetail = useStore((s) => s.setBoardDetail)
  const setBoardSort = useStore((s) => s.setBoardSort)
  const setBoardGrouping = useStore((s) => s.setBoardGrouping)
  const setBoardDensity = useStore((s) => s.setBoardDensity)
  const savedFilters = useStore((s) => s.savedFilters)
  const saveFilter = useStore((s) => s.saveFilter)
  const updateSavedFilter = useStore((s) => s.updateSavedFilter)
  const applySavedFilter = useStore((s) => s.applySavedFilter)
  const removeSavedFilter = useStore((s) => s.removeSavedFilter)
  const askConfirm = useStore((s) => s.askConfirm)

  const graph: Graph = { items, edges, links, placements, lanes }
  const types = cardTypes(issueTypes)
  const initiativeId = initiativeTypeId(issueTypes)

  const itemNoun = showDiscovery ? 'option' : 'card'
  const itemNouns = showDiscovery ? 'options' : 'cards'
  const inViewFlow = (stage: ReturnType<typeof effectiveStage>) =>
    showDiscovery ? isDiscoveryStage(stage) : isDeliveryWorkStage(stage)
  // The work this surface shows: the delivery cards, or the discovery options while on Discovery.
  const boardCards = placements
    .filter((p) => p.boardId === boardId && inViewFlow(effectiveStage(lanes, p.laneId)))
    .map((p) => items.find((i) => i.id === p.itemId))
    .filter((i): i is Item => Boolean(i))
    .filter((i) => !i.archived && i.typeId !== initiativeId)
  const placementOf = (id: string) => placements.find((p) => p.itemId === id && p.boardId === boardId)
  const stageOfCard = (id: string) => {
    const placement = placementOf(id)
    return placement ? effectiveStage(lanes, placement.laneId) : undefined
  }
  const now = Date.now()
  const cardInfo = boardCards.map((item) => ({
    item,
    stage: stageOfCard(item.id),
    resolved: statusOf(item.id, graph).resolved,
    age: ageDays(placementOf(item.id), now),
  }))
  const scope = initiativeScope(filters, graph)
  const matched = cardInfo.filter((info) =>
    matchesFilters(info.item, filters, info.resolved, now, info.age, scope, info.stage),
  ).length
  const users = useStore((s) => s.users)

  // Options are the board's vocabulary, not a snapshot of matches: every choice stays selectable
  // even when no card currently carries it, so a saved filter can be built for work that has not
  // arrived yet. The assignee filter searches the workspace instead of listing everyone.
  const people = [...users].sort((a, b) => a.name.localeCompare(b.name))
  const selectedAssignees = peopleOf(users, filters.assigneeIds)

  // A board's own presets, plus any saved before presets belonged to a board — those stay
  // available everywhere rather than being claimed for one board after the fact.
  const presets = savedFiltersForBoard(savedFilters, boardId)

  // The initiatives this board's cards roll up to, with how many cards each holds, so the
  // choice shows what it will narrow to before it is made.
  const initiativesHere = (() => {
    const counts = new Map<string, number>()
    for (const c of boardCards) {
      for (const ancestor of lineageOf(c.id, graph)) {
        if (ancestor.typeId !== initiativeId) continue
        counts.set(ancestor.id, (counts.get(ancestor.id) ?? 0) + 1)
      }
    }
    // The board's own initiatives appear even when nothing under them is on this board: the
    // choice is part of the vocabulary, and a zero count says it would find nothing today.
    for (const initiative of boardInitiatives(graph, boardId, issueTypes)) {
      if (!counts.has(initiative.id)) counts.set(initiative.id, 0)
    }
    return [...counts.entries()]
      .map(([id, count]) => ({ id, count, name: items.find((i) => i.id === id)?.title ?? 'Initiative' }))
      .sort((a, b) => a.name.localeCompare(b.name))
  })()

  // A board's own tags are the vocabulary; tags carried by its work are included too, so a tag
  // defined elsewhere but worn here can still narrow. Every choice stays selectable.
  const tagsHere = (() => {
    const found = new Map<string, Tag>()
    for (const tag of boardTags(boards.find((b) => b.id === boardId))) found.set(tag.id, tag)
    for (const c of boardCards) for (const tag of tagsOf(boards, c)) found.set(tag.id, tag)
    return [...found.values()].sort((a, b) => a.name.localeCompare(b.name))
  })()

  const savedCounts: Record<string, number> = {}
  for (const saved of presets) {
    const savedScope = initiativeScope(saved.filters, graph)
    savedCounts[saved.id] = cardInfo.filter((info) =>
      matchesFilters(info.item, saved.filters, info.resolved, now, info.age, savedScope, info.stage),
    ).length
  }
  const [saveName, setSaveName] = useState('')
  const flows = useStore((s) => s.flows)
  const flowsHere = cardsFlows(flows, boardId)
  const panelRef = useRef<HTMLElement>(null)
  const layer = usePanelLayer(panelRef, toggleFilters)
  const entrance = usePanelEntrance()
  const filtersActive = hasActiveFilters(filters)
  const view = useViewConfig(boardId)
  const activeSaved = filtersActive ? presets.find((s) => sameSavedView(s, filters, view)) : undefined
  const shareUrl = (saved?: SavedFilter) =>
    shareViewUrl(
      { boardId, view: showDiscovery ? 'discovery' : 'board' },
      saved ? snapshotOfSavedView(saved, view) : snapshotOfView(filters, view),
    )

  return (
    <aside
      ref={panelRef}
      data-filters-panel
      data-panel="filters"
      aria-label={showDiscovery ? 'Option filters' : 'Card filters'}
      {...layer}
      className={cn(`${entrance} flex h-full w-full max-w-[460px] shrink-0 flex-col border-l border-slate-300 bg-slate-50`, PANEL_LAYER, 'handheld:z-[46]')}
    >
      <div data-panel-start tabIndex={-1} className="flex shrink-0 items-center gap-2 outline-none border-b border-slate-200 bg-surface px-4 py-3 handheld:py-1.5 handheld:pr-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-title font-semibold text-slate-800">{showDiscovery ? 'Option filters' : 'Card filters'}</h2>
          <div className="text-meta text-slate-600">
            {showDiscovery
              ? 'Narrow the options in the discovery flow; Delivery work stays as context.'
              : `Narrow the cards workflow; initiatives and external work stay as context${flowsHere.length > 1 ? ' — every cards flow' : ''}.`}
          </div>
        </div>
        <PanelClose label="Close filters" onClick={toggleFilters} />
      </div>

      {filtersActive && (
        <div
          data-filter-active-bar
          role="region"
          aria-label="Active filter"
          className="mx-4 mt-2 flex shrink-0 items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-meta shadow-sm"
        >
          <div className="min-w-0 flex-1">
            <p className="flex min-w-0 items-baseline gap-1.5 text-meta font-semibold text-indigo-900">
              {activeSaved ? (
                <>
                  <span className="shrink-0 text-micro font-semibold uppercase tracking-wide text-indigo-600">Saved view</span>
                  <span data-filter-active-name={activeSaved.id} className="min-w-0 truncate" title={activeSaved.name}>
                    {activeSaved.name}
                  </span>
                </>
              ) : (
                'Filters active'
              )}
            </p>
            <p data-filter-count className="mt-0.5 text-micro leading-snug text-indigo-700">
              {filterDisplay === 'dim'
                ? `${matched} of ${boardCards.length} ${itemNouns} match · ${boardCards.length - matched} dimmed`
                : `Showing ${matched} of ${boardCards.length} ${itemNouns}`}
            </p>
          </div>
          <button
            type="button"
            onClick={clearFilters}
            data-filter-panel-clear
            title="Clear every active filter"
            className="tap shrink-0 rounded-md border border-indigo-200 bg-surface px-2 py-0.5 text-micro font-semibold text-indigo-700 transition hover:bg-indigo-50"
          >
            Clear filters
          </button>
        </div>
      )}

      <div data-filters-scroll className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3 text-meta">
        <section>
          <SectionLabel>Quick filters</SectionLabel>
          <QuickFilterChips />
        </section>

        <div
          role="group"
          aria-label="Filter mode"
          title="What happens to cards that do not match the filter"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-surface px-2.5 py-1.5 text-meta text-slate-700"
        >
          <span>Filter mode</span>
          <span className="flex overflow-hidden rounded-md border border-slate-200 bg-slate-50 p-0.5">
            {(['dim', 'hide'] as const).map((display) => (
              <button
                key={display}
                type="button"
                aria-pressed={filterDisplay === display}
                onClick={() => {
                  setFilterDisplay(display)
                  if (hasActiveFilters(filters)) {
                    const count = boardCards.length - matched
                    announce(
                      display === 'dim'
                        ? `${count} non-matching ${count === 1 ? itemNoun : itemNouns} dimmed.`
                        : `${count} non-matching ${count === 1 ? itemNoun : itemNouns} hidden.`,
                    )
                  }
                }}
                className={cn(
                  'rounded-md px-2 py-0.5 text-micro font-medium transition pointer-coarse:min-h-11 pointer-coarse:px-4',
                  filterDisplay === display ? 'bg-solid-indigo-600 text-white' : 'text-slate-600 hover:bg-surface',
                )}
              >
                {display === 'dim' ? 'Dim' : 'Hide'}
              </button>
            ))}
          </span>
        </div>

        <SavedFiltersSection
          saved={presets}
          counts={savedCounts}
          activeId={activeSaved?.id}
          onApply={applySavedFilter}
          onUpdate={updateSavedFilter}
          shareUrl={shareUrl}
          onRemove={(id) => {
            const saved = savedFilters.find((s) => s.id === id)
            if (!saved) return
            const active = activeSaved?.id === id
            askConfirm({
              title: `Delete the saved view “${saved.name}”?`,
              body: active
                ? 'This removes the saved view from this browser and clears the active filters that match it.'
                : 'This removes the saved view from this browser. The active filters stay as they are.',
              confirmLabel: 'Delete saved view',
              danger: true,
              onConfirm: () => removeSavedFilter(id),
            })
          }}
          name={saveName}
          onName={setSaveName}
          onSave={() => {
            saveFilter(saveName)
            setSaveName('')
          }}
          canSave={saveName.trim().length > 0 && hasActiveFilters(filters)}
          canStartSave={hasActiveFilters(filters)}
          canUpdate={hasActiveFilters(filters)}
        />

        <section>
          <SectionLabel>View</SectionLabel>
          <div data-board-view-options className="space-y-2 rounded-md border border-slate-200 bg-surface px-2.5 py-2 text-meta text-slate-700">
            <label className="flex items-center justify-between gap-2">
              <span>Card detail</span>
              <select
                aria-label="Card detail"
                value={view.detail}
                disabled={editMode}
                title={editMode ? 'Finish editing to change the level' : 'How much of each card the board draws'}
                onChange={(e) => setBoardDetail(boardId, e.target.value as typeof view.detail)}
                className="rounded-md border border-slate-300 bg-surface px-2 py-0.5 text-meta text-slate-700 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:min-h-11"
              >
                {BOARD_DETAIL_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {BOARD_DETAIL_LABEL[level]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center justify-between gap-2">
              <span>Sort cards</span>
              <select
                aria-label="Sort cards"
                value={view.sort}
                onChange={(e) => setBoardSort(boardId, e.target.value as typeof view.sort)}
                title={CARD_SORT_HINT[view.sort]}
                className="rounded-md border border-slate-300 bg-surface px-2 py-0.5 text-meta text-slate-700 pointer-coarse:min-h-11"
              >
                {CARD_SORTS.map((sort) => (
                  <option key={sort} value={sort}>
                    {CARD_SORT_LABEL[sort]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center justify-between gap-2">
              <span>Group cards</span>
              <select
                aria-label="Group cards"
                value={view.grouping}
                onChange={(e) => setBoardGrouping(boardId, e.target.value as typeof view.grouping)}
                title={CARD_GROUPING_HINT[view.grouping]}
                className="rounded-md border border-slate-300 bg-surface px-2 py-0.5 text-meta text-slate-700 pointer-coarse:min-h-11"
              >
                {CARD_GROUPINGS.map((grouping) => (
                  <option key={grouping} value={grouping}>
                    {CARD_GROUPING_LABEL[grouping]}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-center justify-between gap-2">
              <span>Density</span>
              <div role="group" aria-label="Density" className="flex overflow-hidden rounded-md border border-slate-200 bg-slate-50 p-0.5">
                {BOARD_DENSITIES.map((density) => (
                  <button
                    key={density}
                    type="button"
                    aria-pressed={view.density === density}
                    onClick={() => setBoardDensity(boardId, density)}
                    title={BOARD_DENSITY_HINT[density]}
                    className={cn(
                      'rounded-md px-2 py-0.5 text-micro font-medium transition pointer-coarse:min-h-11 pointer-coarse:px-4',
                      view.density === density ? 'bg-solid-indigo-600 text-white' : 'text-slate-600 hover:bg-surface',
                    )}
                  >
                    {BOARD_DENSITY_LABEL[density]}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <p className="mt-1 text-micro text-slate-600">
            Reading choices for this board. Save a view to remember them with its filters, or copy a link to share them.
          </p>
        </section>

        <section>
          <SectionLabel>Text</SectionLabel>
          <input
            type="search"
            value={filters.text ?? ''}
            onChange={(e) => setFilters({ text: e.target.value })}
            placeholder="Title or description contains…"
            className="w-full rounded-md border border-slate-300 bg-surface px-2 py-1.5 text-meta text-slate-700 placeholder:text-slate-400 pointer-coarse:min-h-11"
          />
        </section>

        <section>
          <SectionLabel>Card type</SectionLabel>
          <div className="space-y-1">
            {types.map((t) => {
              const on = filters.typeIds.includes(t.id)
              return (
                <label key={t.id} className={OPTION_CLS}>
                  <input type="checkbox" checked={on} onChange={() => toggleFilterType(t.id)} />
                  {t.id === NONE_TYPE_ID ? (
                    <Minus size={13} className="shrink-0 text-slate-400" />
                  ) : (
                    <VocabularyMark icon={t.icon} fallback="card" color={t.color} size={12} swatch="type" />
                  )}
                  <span className="flex-1 text-slate-700">{t.name}</span>
                </label>
              )
            })}
          </div>
        </section>

        <section>
          <SectionLabel>Initiative</SectionLabel>
          {initiativesHere.length === 0 ? (
            <p className="text-micro text-slate-600">No card here sits under an initiative yet.</p>
          ) : (
            <>
              <select
                value={filters.initiativeId ?? ''}
                onChange={(e) => setFilters({ initiativeId: e.target.value || undefined })}
                className="w-full rounded-md border border-slate-300 bg-surface px-2 py-1.5 text-meta text-slate-700 pointer-coarse:min-h-11"
              >
                <option value="">Any initiative</option>
                {initiativesHere.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.count})
                  </option>
                ))}
              </select>
              <p className="mt-1 text-micro text-slate-600">The work under one initiative, however deep.</p>
            </>
          )}
        </section>

        <section>
          <SectionLabel>Assignee</SectionLabel>
          <div
            data-dense
            className="rounded-md border border-slate-300 bg-surface p-1.5 focus-within:ring-2 focus-within:ring-indigo-400 pointer-coarse:py-0.5"
          >
            {selectedAssignees.length > 0 && (
              <div data-filter-assignees className="mb-1 flex flex-wrap items-center gap-1">
                {selectedAssignees.map((person) => (
                  <span
                    key={person.id}
                    data-filter-assignee={person.id}
                    className="flex max-w-full select-none items-center gap-1 rounded-full bg-indigo-50 py-0.5 pl-0.5 pr-1 text-micro font-medium text-indigo-800 ring-1 ring-indigo-200"
                  >
                    <PersonAvatar user={person} gone={person.gone} small />
                    <span className="max-w-[10rem] truncate" title={person.name}>
                      {person.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFilters({ assigneeIds: filters.assigneeIds.filter((id) => id !== person.id) })}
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
              exclude={filters.assigneeIds}
              onPick={(user) => setFilters({ assigneeIds: [...filters.assigneeIds, user.id] })}
              label="Add an assignee to the filter"
              placeholder={filters.assigneeIds.length > 0 ? 'Add another person…' : 'Search people…'}
              emptyLabel="Everyone in the workspace is already picked."
              className="w-full"
              bare
              limit={20}
              closeOnPick
            />
          </div>
          {/* "No one" composes with the picked people as a union. */}
          <label className={cn(OPTION_CLS, 'mt-1')}>
            <input
              type="checkbox"
              checked={filters.unassigned}
              onChange={(e) => setFilters({ unassigned: e.target.checked })}
            />
            <span className="flex-1 italic text-slate-600">Unassigned</span>
          </label>
          <p className="mt-1 text-micro text-slate-600">
            Search the workspace's people and pick any number. Picked people combine as any of them; Unassigned adds
            ownerless cards.
          </p>
        </section>

        <section>
          <SectionLabel>Priority</SectionLabel>
          <div className="space-y-1">
            {PRIORITY_ORDER.map((p) => {
              const on = filters.priorities.includes(p)
              const { label, icon: Icon, dot } = PRIORITY_META[p as Priority]
              return (
                <label key={p} className={OPTION_CLS}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() =>
                      setFilters({ priorities: on ? filters.priorities.filter((x) => x !== p) : [...filters.priorities, p] })
                    }
                  />
                  <Icon size={12} className={cn('shrink-0', dot)} />
                  <span className="flex-1 text-slate-700">{label}</span>
                </label>
              )
            })}
          </div>
          <p className="mt-1 text-micro text-slate-600">Cards without a priority always show.</p>
        </section>

        <section>
          <SectionLabel>Tag</SectionLabel>
          {tagsHere.length === 0 ? (
            <p className="text-micro text-slate-600">No tags on this board yet.</p>
          ) : (
            <div className="space-y-1">
              {tagsHere.map((t) => {
                const on = filters.tagIds.includes(t.id)
                return (
                  <label key={t.id} className={OPTION_CLS}>
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() =>
                        setFilters({ tagIds: on ? filters.tagIds.filter((x) => x !== t.id) : [...filters.tagIds, t.id] })
                      }
                    />
                    <VocabularyMark
                      icon={t.icon}
                      color={t.color}
                      size={12}
                      dotColor={chipColors(t.color).background}
                      swatch="tag"
                    />
                    <span className="flex-1 text-slate-700">{t.name}</span>
                  </label>
                )
              })}
            </div>
          )}
          <p className="mt-1 text-micro text-slate-600">Nothing checked shows every card. Several combine as any of them.</p>
        </section>

        <section>
          <SectionLabel>Date created</SectionLabel>
          <div className="flex flex-wrap gap-1">
            {[undefined, 7, 14, 30].map((d) => {
              const on = filters.minCreatedDays === d
              return (
                <button
                  key={String(d)}
                  onClick={() => setFilters({ minCreatedDays: d })}
                  className={cn(
                    'cursor-pointer rounded-lg border px-2 py-1 text-meta font-medium transition pointer-coarse:min-h-11 pointer-coarse:px-3',
                    on ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-surface text-slate-600 hover:border-slate-300 hover:text-slate-900',
                  )}
                >
                  {d === undefined ? 'Any time' : `${d}+ days old`}
                </button>
              )
            })}
          </div>
          <p className="mt-1 text-micro text-slate-600">Days since the card was created.</p>
        </section>

        <section>
          <SectionLabel>Last updated</SectionLabel>
          <div className="flex flex-wrap gap-1">
            {[undefined, 7, 14, 30].map((d) => {
              const on = filters.minUpdatedDays === d
              return (
                <button
                  key={String(d)}
                  onClick={() => setFilters({ minUpdatedDays: d })}
                  className={cn(
                    'cursor-pointer rounded-lg border px-2 py-1 text-meta font-medium transition pointer-coarse:min-h-11 pointer-coarse:px-3',
                    on ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-surface text-slate-600 hover:border-slate-300 hover:text-slate-900',
                  )}
                >
                  {d === undefined ? 'Any time' : `${d}+ days old`}
                </button>
              )
            })}
          </div>
          <p className="mt-1 text-micro text-slate-600">Days since the card was last updated.</p>
        </section>

        <section>
          <SectionLabel>Time in lane</SectionLabel>
          <div className="flex flex-wrap gap-1">
            {[undefined, 7, 14, 30].map((d) => {
              const on = filters.minAgeDays === d
              return (
                <button
                  key={String(d)}
                  onClick={() => setFilters({ minAgeDays: d })}
                  className={cn(
                    'cursor-pointer rounded-lg border px-2 py-1 text-meta font-medium transition pointer-coarse:min-h-11 pointer-coarse:px-3',
                    on ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-surface text-slate-600 hover:border-slate-300 hover:text-slate-900',
                  )}
                >
                  {d === undefined ? 'Any time' : `${d}+ days`}
                </button>
              )
            })}
          </div>
          <p className="mt-1 text-micro text-slate-600">
            Days since the card entered its current lane. Cards moved before the clock existed have no time recorded.
          </p>
        </section>

        <section>
          <SectionLabel>Status</SectionLabel>
          <div className="space-y-1">
            <ToggleRow label="Blocked" hint="explicitly blocked cards" checked={filters.blocked} onChange={(v) => setFilters({ blocked: v })} />
            <ToggleRow label="Overdue" hint="past due date, not done" checked={filters.overdue} onChange={(v) => setFilters({ overdue: v })} />
            <ToggleRow label="Due soon" hint="due date within a week, not done" checked={filters.dueSoon} onChange={(v) => setFilters({ dueSoon: v })} />
            <ToggleRow label="Late start" hint="planned start passed, not begun" checked={filters.lateStart} onChange={(v) => setFilters({ lateStart: v })} />
            <ToggleRow label="Unowned" hint="in progress with no owner" checked={filters.unowned} onChange={(v) => setFilters({ unowned: v })} />
          </div>
        </section>

      </div>
    </aside>
  )
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-surface px-2 py-1 hover:bg-slate-50 pointer-coarse:min-h-11">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="flex-1 text-slate-700">
        {label}
        <span className="ml-1 text-micro text-slate-600">{hint}</span>
      </span>
    </label>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="mb-1.5 text-meta font-semibold uppercase tracking-wide text-slate-600">{children}</div>
}
