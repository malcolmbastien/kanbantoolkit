import { useEffect, useMemo, useState } from 'react'
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Building2,
  CopyPlus,
  FileText,
  LayoutGrid,
  LayoutTemplate,
  MoreVertical,
  Pencil,
  Plus,
  Star,
  Tag,
  Trash2,
  Users,
} from 'lucide-react'
import { BAND_STYLES, BOARD_BANDS } from './BandBadge'
import { BoardKindBadge, HomeBoardCard } from './HomeBoardViews'
import { VOCABULARY_SWATCHES } from '@/lib/colors'
import { WorkspaceShell, WorkspaceTitle, type WorkspaceTitleKind } from './WorkspaceShell'
import { NewBoardDialog } from './NewBoardDialog'
import { TemplateEditor } from './TemplateEditor'
import { ImportBoardButton } from './ImportBoardButton'
import { DemoResetButton } from './DemoResetButton'
import { boardCategoryIdOf, boardCategoryName, boardLabelIdsOf, ensureGeneralCategory, filterHomeBoards, GENERAL_CATEGORY_ID } from '@/domain/boardOrganization'
import { homeBoardReadings } from '@/domain/homeReadings'
import { favouriteBoardList } from '@/domain/boardShortcuts'
import { useMay } from '@/lib/permissions'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import type { Board, BoardBand, BoardCategory, BoardLabel, BoardTemplate } from '@/domain/types'

type TemplateBandFilter = BoardBand | 'all'

/**
 * Workspace Home: a dense, coloured board library with org categories, context labels, compact
 * card/list readings and first-class template management.
 */
export function BoardWorkspace() {
  const boards = useStore((s) => s.boards)
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  const issueTypes = useStore((s) => s.issueTypes)
  const objectives = useStore((s) => s.objectives)
  const periods = useStore((s) => s.periods)
  const keyResults = useStore((s) => s.keyResults)
  const boardCategories = ensureGeneralCategory(useStore((s) => s.boardCategories))
  const boardLabels = useStore((s) => s.boardLabels)
  const boardTemplates = useStore((s) => s.boardTemplates)
  const favouriteBoardIds = useStore((s) => s.favouriteBoardIds)
  const homeTab = useStore((s) => s.homeTab)
  const homeBand = useStore((s) => s.homeBand)
  const homeCategoryId = useStore((s) => s.homeCategoryId)
  const homeArchived = useStore((s) => s.homeArchived)
  const homeLabelIds = useStore((s) => s.homeLabelIds)

  const selectBoard = useStore((s) => s.selectBoard)
  const toggleFavouriteBoard = useStore((s) => s.toggleFavouriteBoard)
  const removeBoard = useStore((s) => s.removeBoard)
  const addBoard = useStore((s) => s.addBoard)
  const archiveBoard = useStore((s) => s.archiveBoard)
  const unarchiveBoard = useStore((s) => s.unarchiveBoard)
  const duplicateBoard = useStore((s) => s.duplicateBoard)
  const newBoardTemplate = useStore((s) => s.newBoardTemplate)
  const askConfirm = useStore((s) => s.askConfirm)
  const setView = useStore((s) => s.setView)
  const setHomeTab = useStore((s) => s.setHomeTab)
  const setHomeBand = useStore((s) => s.setHomeBand)
  const clearHomeFilters = useStore((s) => s.clearHomeFilters)
  const setHomeArchived = useStore((s) => s.setHomeArchived)
  const setHomeCategory = useStore((s) => s.setHomeCategory)
  const setHomeLabelIds = useStore((s) => s.setHomeLabelIds)
  const renameBoardCategory = useStore((s) => s.renameBoardCategory)
  const removeBoardCategory = useStore((s) => s.removeBoardCategory)
  const updateBoardLabel = useStore((s) => s.updateBoardLabel)
  const removeBoardLabel = useStore((s) => s.removeBoardLabel)
  const setBoardCategory = useStore((s) => s.setBoardCategory)
  const setBoardLabels = useStore((s) => s.setBoardLabels)
  const duplicateBoardTemplate = useStore((s) => s.duplicateBoardTemplate)
  const renameBoardTemplate = useStore((s) => s.renameBoardTemplate)
  const removeBoardTemplate = useStore((s) => s.removeBoardTemplate)

  const may = useMay()
  const signedIn = useAuth((state) => Boolean(state.user))
  const canCreate = may('board.create')
  const canManage = may('board.settings')
  const canDelete = may('board.delete')
  const canDesign = may('board.design')
  const canTemplates = may('template.manage')

  const activeTab = homeTab === 'templates' && canTemplates ? 'templates' : 'boards'
  const [showNewBoard, setShowNewBoard] = useState(false)
  const [startingTemplate, setStartingTemplate] = useState<BoardTemplate | null>(null)
  const [menuFor, setMenuFor] = useState<{ id: string; scope: 'favorites' | 'all' } | null>(null)
  const [templateMenuFor, setTemplateMenuFor] = useState<string | null>(null)
  const [editingTemplate, setEditingTemplate] = useState<{ id: string; name: string } | null>(null)
  const [newTemplateId, setNewTemplateId] = useState<string | null>(null)
  const [previewId, setPreviewId] = useState<string | null>(null)
  const [templateBand, setTemplateBand] = useState<TemplateBandFilter>('all')
  const [editingCategory, setEditingCategory] = useState<{ id: string; name: string } | null>(null)
  const [editingLabel, setEditingLabel] = useState<{ id: string; name: string; color: string } | null>(null)
  const [selectionMenuOpen, setSelectionMenuOpen] = useState(false)

  const favourites = favouriteBoardList(boards, favouriteBoardIds)
  const favouriteSet = new Set(favouriteBoardIds)
  const lastBoard = boards.length <= 1
  const readings = useMemo(
    () =>
      homeBoardReadings({
        boards,
        graph: { items, edges, links, placements, lanes },
        issueTypes,
        flows,
        objectives,
        periods,
        keyResults,
      }),
    [boards, items, edges, links, placements, lanes, issueTypes, flows, objectives, periods, keyResults],
  )

  const onTemplates = activeTab === 'templates'
  const selectedLabel = homeLabelIds.length > 0 ? boardLabels.find((label) => label.id === homeLabelIds[0]) : undefined
  const selectedCategory = homeCategoryId ? boardCategories.find((category) => category.id === homeCategoryId) : undefined
  const selectedCategoryName = homeCategoryId ? boardCategoryName(homeCategoryId, boardCategories) : null
  const showArchivedToggle = !onTemplates && Boolean(homeCategoryId)
  const archivedView = showArchivedToggle && homeArchived
  const filterOptions = {
    categoryId: homeCategoryId ?? 'all',
    labelIds: homeLabelIds,
  }
  const visibleBoards = useMemo(
    () => filterHomeBoards(boards, boardCategories, boardLabels, { ...filterOptions, band: homeBand }),
    [boards, boardCategories, boardLabels, homeBand, homeCategoryId, homeLabelIds],
  )
  const visibleFavourites = useMemo(
    () => filterHomeBoards(favourites, boardCategories, boardLabels, { ...filterOptions, band: homeBand }),
    [favourites, boardCategories, boardLabels, homeBand, homeCategoryId, homeLabelIds],
  )
  const poolForBand = useMemo(
    () => filterHomeBoards(boards, boardCategories, boardLabels, filterOptions),
    [boards, boardCategories, boardLabels, homeCategoryId, homeLabelIds],
  )
  const archivedScopePool = useMemo(
    () =>
      homeCategoryId
        ? filterHomeBoards(boards, boardCategories, boardLabels, {
            categoryId: homeCategoryId,
            archivedOnly: true,
          })
        : [],
    [boards, boardCategories, boardLabels, homeCategoryId],
  )
  const visibleArchived = useMemo(
    () => archivedScopePool.filter((board) => homeBand === 'all' || board.band === homeBand),
    [archivedScopePool, homeBand],
  )
  const archivedCount = archivedScopePool.length
  const bandCount = (band: BoardBand) =>
    (archivedView ? archivedScopePool : poolForBand).filter((board) => board.band === band).length
  const allCount = archivedView ? archivedScopePool.length : poolForBand.length

  const selectionName = onTemplates ? null : selectedLabel?.name ?? selectedCategoryName
  const editingSelectedCategory = Boolean(editingCategory && selectedCategory && editingCategory.id === selectedCategory.id)
  const editingSelectedLabel = Boolean(editingLabel && selectedLabel && editingLabel.id === selectedLabel.id)
  useEffect(() => {
    setEditingCategory(null)
    setEditingLabel(null)
    setSelectionMenuOpen(false)
  }, [homeCategoryId, homeLabelIds.join(','), homeArchived, activeTab])
  const homeTitle = onTemplates
    ? 'Templates'
    : archivedView
      ? `${selectedCategoryName ?? 'General'} — Archived boards`
      : selectionName ?? 'Workspace Home'
  const titleKind: WorkspaceTitleKind = onTemplates
    ? 'templates'
    : archivedView
      ? 'archived'
      : selectedLabel
        ? 'label'
        : homeCategoryId
          ? 'category'
          : 'boards'
  const titleIcon = onTemplates ? (
    <LayoutTemplate size={16} />
  ) : archivedView ? (
    <Archive size={16} />
  ) : selectedLabel ? (
    <>
      <Tag size={15} />
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: selectedLabel.color }} aria-hidden />
    </>
  ) : homeCategoryId ? (
    <Building2 size={16} />
  ) : (
    <LayoutGrid size={16} />
  )

  // Close board, template and vocabulary menus on Escape before the app's own dismissal sees the key.
  useEffect(() => {
    if (!menuFor && !templateMenuFor && !selectionMenuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      setMenuFor(null)
      setTemplateMenuFor(null)
      setSelectionMenuOpen(false)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [menuFor, templateMenuFor, selectionMenuOpen])

  useEffect(() => {
    if (!selectionMenuOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if ((event.target as Element | null)?.closest('[data-vocabulary-menu]')) return
      setSelectionMenuOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [selectionMenuOpen])

  useEffect(() => {
    if (!menuFor) return
    const onPointerDown = (event: PointerEvent) => {
      if ((event.target as Element | null)?.closest('[data-home-board-menu], [data-home-board-menu-trigger]')) return
      setMenuFor(null)
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [menuFor])

  const createBoard = (name: string, band: BoardBand) => {
    const boardId = addBoard(name, band, false, startingTemplate?.id)
    selectBoard(boardId)
    setShowNewBoard(false)
    setStartingTemplate(null)
  }

  const openNewBoard = () => {
    setStartingTemplate(null)
    setShowNewBoard(true)
  }

  const useTemplate = (template: BoardTemplate) => {
    setPreviewId(null)
    setNewTemplateId(null)
    setStartingTemplate(template)
    setShowNewBoard(true)
  }

  const untitledTemplateName = () => {
    const base = 'Untitled template'
    if (!boardTemplates.some((template) => template.name === base)) return base
    let n = 2
    while (boardTemplates.some((template) => template.name === `${base} ${n}`)) n += 1
    return `${base} ${n}`
  }

  const createTemplate = () => {
    const id = newBoardTemplate(untitledTemplateName(), 'team')
    if (!id) return
    setNewTemplateId(id)
    setPreviewId(id)
  }

  const preview = boardTemplates.find((template) => template.id === previewId)
  const filteredTemplates = boardTemplates.filter((template) => templateBand === 'all' || template.band === templateBand)

  const confirmRemoveBoard = (board: Board) =>
    askConfirm({
      title: `Delete “${board.name}”?`,
      body: 'Its lanes, cards and placements go with it, and any board that links it is unlinked.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => removeBoard(board.id),
    })

  const confirmRemoveCategory = (category: BoardCategory) =>
    askConfirm({
      title: `Delete “${category.name}”?`,
      body: 'Its boards move to General. The boards themselves are untouched.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        removeBoardCategory(category.id)
        setEditingCategory(null)
        if (homeCategoryId === category.id) {
          setHomeArchived(false)
          setHomeCategory(null)
        }
      },
    })

  const confirmRemoveLabel = (label: BoardLabel) =>
    askConfirm({
      title: `Delete “${label.name}”?`,
      body: 'It is removed from every board that carries it.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        removeBoardLabel(label.id)
        setEditingLabel(null)
        if (homeLabelIds.includes(label.id)) setHomeLabelIds([])
      },
    })

  const renderBoardMenu = (board: Board, scope: 'favorites' | 'all') => {
    if (menuFor?.id !== board.id || menuFor.scope !== scope) return null
    const boardLabelIds = new Set(boardLabelIdsOf(board, boardLabels))
    return (
      <div
        data-home-board-menu={board.id}
        className="absolute right-2 top-10 z-40 w-60 overflow-hidden rounded-lg border border-slate-200 bg-surface py-1 text-left shadow-xl"
      >
        {canDesign && (
          <div className="border-b border-slate-100 px-2.5 py-2">
            <label className="block text-micro font-semibold uppercase tracking-wide text-slate-600">
              Category
              <select
                value={boardCategoryIdOf(board, boardCategories)}
                onChange={(event) => setBoardCategory(board.id, event.target.value)}
                className="mt-1 h-7 w-full rounded-md border border-slate-300 bg-surface px-1.5 text-meta text-slate-700"
              >
                {boardCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="mt-2">
              <legend className="text-micro font-semibold uppercase tracking-wide text-slate-600">Labels</legend>
              {boardLabels.length === 0 ? (
                <p className="mt-1 text-micro text-slate-600">No labels yet.</p>
              ) : (
                <div className="mt-1 max-h-36 space-y-1 overflow-y-auto">
                  {boardLabels.map((label) => (
                    <label key={label.id} className="flex cursor-pointer items-center gap-1.5 text-meta text-slate-700">
                      <input
                        type="checkbox"
                        checked={boardLabelIds.has(label.id)}
                        onChange={(event) => {
                          const next = new Set(boardLabelIds)
                          if (event.target.checked) next.add(label.id)
                          else next.delete(label.id)
                          setBoardLabels(board.id, [...next])
                        }}
                      />
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: label.color }} aria-hidden />
                      <span className="truncate">{label.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </fieldset>
          </div>
        )}
        {canCreate && (
          <MenuRow
            icon={<CopyPlus size={13} />}
            label="Duplicate"
            hint="columns and settings, not its cards"
            onClick={() => {
              duplicateBoard(board.id)
              setMenuFor(null)
            }}
          />
        )}
        {canManage && (
          <MenuRow
            icon={board.archived ? <ArchiveRestore size={13} /> : <Archive size={13} />}
            label={board.archived ? 'Restore' : 'Archive'}
            hint={board.archived ? 'back in play' : 'keeps its links'}
            onClick={() => {
              if (board.archived) unarchiveBoard(board.id)
              else archiveBoard(board.id)
              setMenuFor(null)
            }}
          />
        )}
        {canDelete && (
          <MenuRow
            icon={<Trash2 size={13} />}
            label="Delete"
            hint={lastBoard ? 'the last board cannot be deleted' : 'permanent'}
            danger
            disabled={lastBoard}
            onClick={() => {
              setMenuFor(null)
              confirmRemoveBoard(board)
            }}
          />
        )}
        {!canDesign && !canCreate && !canManage && !canDelete && (
          <p className="px-2.5 py-1.5 text-meta text-slate-600">Read-only</p>
        )}
      </div>
    )
  }

  return (
    <>
      <WorkspaceShell active={activeTab === 'templates' ? 'templates' : 'boards'}>
        <div className="mx-auto w-full max-w-[1500px] p-4">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <WorkspaceTitle kind={titleKind} icon={titleIcon} home>
                {homeTitle}
              </WorkspaceTitle>
              {!onTemplates && !archivedView && canDesign && selectedCategory && selectedCategory.id !== GENERAL_CATEGORY_ID && !editingSelectedCategory && (
                <div data-category-controls data-vocabulary-menu className="relative">
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={selectionMenuOpen}
                    aria-label={`Category options for ${selectedCategory.name}`}
                    title="Category options"
                    onClick={() => setSelectionMenuOpen((open) => !open)}
                    className="tap grid h-8 w-8 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  >
                    <MoreVertical size={16} aria-hidden />
                  </button>
                  {selectionMenuOpen && (
                    <div
                      role="menu"
                      aria-label={`${selectedCategory.name} category actions`}
                      data-vocabulary-actions="category"
                      className="absolute left-0 top-9 z-40 w-48 overflow-hidden rounded-lg border border-slate-200 bg-surface py-1 text-left shadow-xl"
                    >
                      <MenuRow
                        icon={<Pencil size={13} />}
                        label="Rename"
                        hint="Rename this category"
                        onClick={() => {
                          setSelectionMenuOpen(false)
                          setEditingCategory({ id: selectedCategory.id, name: selectedCategory.name })
                        }}
                      />
                      <MenuRow
                        icon={<Trash2 size={13} />}
                        label="Delete"
                        hint="Delete this category"
                        danger
                        onClick={() => {
                          setSelectionMenuOpen(false)
                          confirmRemoveCategory(selectedCategory)
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
              {!onTemplates && !archivedView && canDesign && selectedLabel && !editingSelectedLabel && (
                <div data-label-controls data-vocabulary-menu className="relative">
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={selectionMenuOpen}
                    aria-label={`Label options for ${selectedLabel.name}`}
                    title="Label options"
                    onClick={() => setSelectionMenuOpen((open) => !open)}
                    className="tap grid h-8 w-8 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  >
                    <MoreVertical size={16} aria-hidden />
                  </button>
                  {selectionMenuOpen && (
                    <div
                      role="menu"
                      aria-label={`${selectedLabel.name} label actions`}
                      data-vocabulary-actions="label"
                      className="absolute left-0 top-9 z-40 w-48 overflow-hidden rounded-lg border border-slate-200 bg-surface py-1 text-left shadow-xl"
                    >
                      <MenuRow
                        icon={<Pencil size={13} />}
                        label="Edit"
                        hint="Edit this label's name and colour"
                        onClick={() => {
                          setSelectionMenuOpen(false)
                          setEditingLabel({ id: selectedLabel.id, name: selectedLabel.name, color: selectedLabel.color })
                        }}
                      />
                      <MenuRow
                        icon={<Trash2 size={13} />}
                        label="Delete"
                        hint="Delete this label"
                        danger
                        onClick={() => {
                          setSelectionMenuOpen(false)
                          confirmRemoveLabel(selectedLabel)
                        }}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
            <div data-home-actions className="flex flex-wrap items-center gap-2">
              {!signedIn && <DemoResetButton />}
              {activeTab === 'boards' && canCreate && (
                <>
                  <ImportBoardButton />
                  <button
                    type="button"
                    onClick={openNewBoard}
                    className="tap flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-solid-indigo-600 px-3 py-1.5 text-meta font-semibold text-white shadow-sm transition hover:bg-solid-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
                    title="Create a board"
                  >
                    <Plus size={14} /> New board
                  </button>
                </>
              )}
              {activeTab === 'templates' && canTemplates && (
                <button
                  type="button"
                  onClick={createTemplate}
                  className="tap flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-solid-indigo-600 px-3 py-1.5 text-meta font-semibold text-white shadow-sm transition hover:bg-solid-indigo-500"
                >
                  <Plus size={14} /> New template
                </button>
              )}
            </div>
          </div>

          {editingSelectedCategory && editingCategory && selectedCategory && (
            <form
              data-category-edit-form
              className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-surface p-2"
              onSubmit={(event) => {
                event.preventDefault()
                if (renameBoardCategory(editingCategory.id, editingCategory.name)) setEditingCategory(null)
              }}
            >
              <label className="text-meta font-semibold text-slate-700" htmlFor="home-category-name">
                Category name
              </label>
              <input
                id="home-category-name"
                autoFocus
                value={editingCategory.name}
                onChange={(event) => setEditingCategory({ ...editingCategory, name: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setEditingCategory(null)
                }}
                aria-label={`Rename ${selectedCategory.name}`}
                className="tap h-8 min-w-[12rem] flex-1 rounded-md border border-slate-300 bg-surface px-2 text-body text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200"
              />
              <button type="submit" className="tap rounded-md bg-solid-indigo-600 px-3 py-1.5 text-meta font-semibold text-white">
                Save
              </button>
              <button type="button" onClick={() => setEditingCategory(null)} className="tap rounded-md border border-slate-300 bg-surface px-3 py-1.5 text-meta font-medium text-slate-700">
                Cancel
              </button>
            </form>
          )}
          {editingSelectedLabel && editingLabel && selectedLabel && (
            <form
              data-label-edit-form
              className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-surface p-2"
              onSubmit={(event) => {
                event.preventDefault()
                if (updateBoardLabel(editingLabel.id, { name: editingLabel.name, color: editingLabel.color })) setEditingLabel(null)
              }}
            >
              <label className="text-meta font-semibold text-slate-700" htmlFor="home-label-name">
                Label name
              </label>
              <input
                id="home-label-name"
                autoFocus
                value={editingLabel.name}
                onChange={(event) => setEditingLabel({ ...editingLabel, name: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setEditingLabel(null)
                }}
                aria-label={`Rename ${selectedLabel.name}`}
                className="tap h-8 min-w-[12rem] flex-1 rounded-md border border-slate-300 bg-surface px-2 text-body text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200"
              />
              <label className="text-meta font-semibold text-slate-700" htmlFor="home-label-colour">
                Colour
              </label>
              <select
                id="home-label-colour"
                value={editingLabel.color}
                onChange={(event) => setEditingLabel({ ...editingLabel, color: event.target.value })}
                aria-label={`Colour of ${selectedLabel.name}`}
                className="tap h-8 rounded-md border border-slate-300 bg-surface px-2 text-meta text-slate-700"
              >
                {VOCABULARY_SWATCHES.map((swatch) => (
                  <option key={swatch.value} value={swatch.value}>
                    {swatch.name}
                  </option>
                ))}
              </select>
              <button type="submit" className="tap rounded-md bg-solid-indigo-600 px-3 py-1.5 text-meta font-semibold text-white">
                Save
              </button>
              <button type="button" onClick={() => setEditingLabel(null)} className="tap rounded-md border border-slate-300 bg-surface px-3 py-1.5 text-meta font-medium text-slate-700">
                Cancel
              </button>
            </form>
          )}

          {activeTab === 'boards' ? (
            <>
              <div data-home-filter-row className="mb-3 flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter boards by type">
                  {(['all', ...BOARD_BANDS] as (BoardBand | 'all')[]).map((band) => {
                    const active = homeBand === band
                    const style = band === 'all' ? undefined : BAND_STYLES[band]
                    const Icon = style?.icon
                    return (
                      <button
                        key={band}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setHomeBand(band)}
                        className={cn(
                          'tap flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-body font-semibold transition',
                          active
                            ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 bg-surface text-slate-600 hover:border-slate-300 hover:text-slate-900',
                        )}
                      >
                        {Icon && <Icon size={14} aria-hidden data-band-filter-icon={band} className={style?.iconClass} />}
                        {band === 'all' ? 'All' : style?.label}
                        <span className="tabular-nums opacity-70">{band === 'all' ? allCount : bandCount(band)}</span>
                      </button>
                    )
                  })}
                </div>
                {showArchivedToggle && (
                  <button
                    type="button"
                    data-home-archived-toggle
                    data-back-to-category={archivedView ? '' : undefined}
                    aria-pressed={archivedView}
                    title={
                      archivedView
                        ? `Back to ${selectedCategoryName ?? 'General'}`
                        : `Archived boards in ${selectedCategoryName ?? 'General'} (${archivedCount})`
                    }
                    onClick={() => setHomeArchived(!homeArchived)}
                    className={cn(
                      'tap ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-body font-semibold transition',
                      archivedView
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                        : 'border-slate-200 bg-surface text-slate-600 hover:border-slate-300 hover:text-slate-900',
                    )}
                  >
                    {archivedView ? <ArrowLeft size={14} aria-hidden /> : <Archive size={14} aria-hidden />}
                    {archivedView ? `Back to ${selectedCategoryName ?? 'General'}` : 'Archived'}
                    {!archivedView && (
                      <span data-home-archived-count className="tabular-nums opacity-70">
                        {archivedCount}
                      </span>
                    )}
                  </button>
                )}
              </div>

              {archivedView ? (
                <section data-archived-boards={homeCategoryId ?? 'general'} aria-labelledby="home-archived-boards">
                  <div className="mb-2">
                    <h2 id="home-archived-boards" className="text-micro font-bold uppercase tracking-wide text-slate-600">
                      Archived boards
                    </h2>
                  </div>
                  {visibleArchived.length === 0 ? (
                    <div
                      data-archived-empty
                      className="rounded-xl border border-dashed border-slate-300 bg-surface p-8 text-center text-meta text-slate-600"
                    >
                      <p>No archived boards in {selectedCategoryName ?? 'General'}.</p>
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {visibleArchived.map((board) => {
                        const reading = readings.get(board.id)
                        if (!reading) return null
                        const boardCategory = boardCategoryIdOf(board, boardCategories)
                        const boardLabelList = boardLabelIdsOf(board, boardLabels)
                          .map((id) => boardLabels.find((label) => label.id === id))
                          .filter((label): label is BoardLabel => Boolean(label))
                        return (
                          <HomeBoardCard
                            key={board.id}
                            board={board}
                            reading={reading}
                            categoryId={boardCategory}
                            categoryName={boardCategoryName(boardCategory, boardCategories)}
                            labels={boardLabelList}
                            archived
                            onUnarchive={canManage ? () => unarchiveBoard(board.id) : undefined}
                            onOpen={() => selectBoard(board.id)}
                          />
                        )
                      })}
                    </div>
                  )}
                </section>
              ) : visibleBoards.length === 0 && visibleFavourites.length === 0 ? (
                boards.length === 0 ? (
                  <div className="rounded-xl border border-slate-300 bg-surface px-6 py-10 text-center">
                    <p className="text-title font-semibold text-slate-900">This workspace is empty</p>
                    <p className="mx-auto mt-1 max-w-md text-meta text-slate-600">
                      A board is where the work lives: its stages, its columns and the cards in them. Make the
                      first one, then bring people in — the board is no use to a team of one.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      {canCreate && (
                        <button
                          onClick={openNewBoard}
                          className="tap inline-flex items-center gap-1.5 rounded-md bg-solid-indigo-600 px-3 py-1.5 text-meta font-semibold text-white"
                        >
                          <Plus size={13} /> New board
                        </button>
                      )}
                      {canManage && (
                        <button
                          onClick={() => setView('admin')}
                          className="tap inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-surface px-3 py-1.5 text-meta font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                        >
                          <Users size={13} /> Invite people
                        </button>
                      )}
                    </div>
                    <p className="mt-3 text-micro text-slate-600">
                      An empty workspace is a real one: nothing is seeded behind your back.
                    </p>
                  </div>
                ) : (
                  <div
                    data-clear-search
                    className="rounded-xl border border-dashed border-slate-300 bg-surface p-8 text-center text-meta text-slate-600"
                  >
                    <p>No boards in this selection.</p>
                    <button
                      type="button"
                      onClick={() => {
                        clearHomeFilters()
                      }}
                      className="tap mt-2 rounded-md border border-slate-300 bg-surface px-2.5 py-1 text-meta font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                    >
                      Show all boards
                    </button>
                  </div>
                )
              ) : (
                <>
                  {visibleFavourites.length > 0 && (
                    <section
                      data-favourites
                      aria-labelledby="home-favourites"
                      className="mb-4 rounded-xl border border-home-favorite-border bg-home-favorite p-3"
                    >
                      <h2
                        id="home-favourites"
                        className="mb-2 flex items-center gap-1.5 text-micro font-bold uppercase tracking-wide text-amber-800"
                      >
                        <Star size={12} className="fill-current text-amber-500" aria-hidden /> Favorites
                      </h2>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {visibleFavourites.map((board) => {
                          const reading = readings.get(board.id)
                          if (!reading) return null
                          const boardCategory = boardCategoryIdOf(board, boardCategories)
                          const boardLabelList = boardLabelIdsOf(board, boardLabels)
                            .map((id) => boardLabels.find((label) => label.id === id))
                            .filter((label): label is BoardLabel => Boolean(label))
                          return (
                            <HomeBoardCard
                              key={board.id}
                              board={board}
                              reading={reading}
                              categoryId={boardCategory}
                              categoryName={boardCategoryName(boardCategory, boardCategories)}
                              labels={boardLabelList}
                              favorite={favouriteSet.has(board.id)}
                              menuOpen={menuFor?.id === board.id && menuFor.scope === 'favorites'}
                              menu={renderBoardMenu(board, 'favorites')}
                              onOpen={() => selectBoard(board.id)}
                              onToggleFavourite={() => toggleFavouriteBoard(board.id)}
                              onToggleMenu={() =>
                                setMenuFor(
                                  menuFor?.id === board.id && menuFor.scope === 'favorites'
                                    ? null
                                    : { id: board.id, scope: 'favorites' },
                                )
                              }
                            />
                          )
                        })}
                      </div>
                    </section>
                  )}

                  <section aria-labelledby="home-all-boards">
                    <h2 id="home-all-boards" className="mb-2 text-micro font-bold uppercase tracking-wide text-slate-600">
                      {selectionName ? 'Boards' : 'All boards'}
                    </h2>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {visibleBoards.map((board) => {
                      const reading = readings.get(board.id)
                      if (!reading) return null
                      const boardCategory = boardCategoryIdOf(board, boardCategories)
                      const boardLabelList = boardLabelIdsOf(board, boardLabels)
                        .map((id) => boardLabels.find((label) => label.id === id))
                        .filter((label): label is BoardLabel => Boolean(label))
                      return (
                        <HomeBoardCard
                          key={board.id}
                          board={board}
                          reading={reading}
                          categoryId={boardCategory}
                          categoryName={boardCategoryName(boardCategory, boardCategories)}
                          labels={boardLabelList}
                          favorite={favouriteSet.has(board.id)}
                          menuOpen={menuFor?.id === board.id && menuFor.scope === 'all'}
                          menu={renderBoardMenu(board, 'all')}
                          onOpen={() => selectBoard(board.id)}
                          onToggleFavourite={() => toggleFavouriteBoard(board.id)}
                          onToggleMenu={() =>
                            setMenuFor(
                              menuFor?.id === board.id && menuFor.scope === 'all'
                                ? null
                                : { id: board.id, scope: 'all' },
                            )
                          }
                        />
                      )
                    })}
                  </div>
                  </section>
                </>
              )}
            </>
          ) : (
            <section aria-labelledby="home-templates-heading">
              <h2 id="home-templates-heading" className="mb-2 text-micro font-bold uppercase tracking-wide text-slate-600">
                Board templates
              </h2>
              <div className="mb-3 flex flex-wrap items-center gap-1" role="group" aria-label="Filter templates by type">
                {(['all', ...BOARD_BANDS] as TemplateBandFilter[]).map((band) => {
                  const active = templateBand === band
                  const style = band === 'all' ? undefined : BAND_STYLES[band]
                  const Icon = style?.icon
                  return (
                    <button
                      key={band}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTemplateBand(band)}
                      className={cn(
                        'tap flex h-7 items-center gap-1 rounded-lg border px-2 text-micro font-semibold transition',
                        active
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-surface text-slate-600 hover:border-slate-300 hover:text-slate-900',
                      )}
                    >
                      {Icon && <Icon size={12} aria-hidden className={style?.iconClass} />}
                      {band === 'all' ? 'All' : style?.label}
                    </button>
                  )
                })}
              </div>
              {filteredTemplates.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-surface p-8 text-center text-meta text-slate-600">
                  No template is in this type.
                </div>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredTemplates.map((template) => {
                    return (
                      <article
                        key={template.id}
                        data-template-card={template.id}
                        className="template-blueprint relative flex flex-col rounded-lg p-2.5 transition hover:border-template-accent hover:shadow-md"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1 text-micro font-bold uppercase tracking-wide text-template-muted">
                              <LayoutTemplate size={12} aria-hidden /> Template
                            </div>
                            {editingTemplate?.id === template.id ? (
                              <form
                                onSubmit={(event) => {
                                  event.preventDefault()
                                  const name = editingTemplate.name.trim()
                                  if (name) renameBoardTemplate(template.id, name)
                                  setEditingTemplate(null)
                                }}
                              >
                                <input
                                  autoFocus
                                  value={editingTemplate.name}
                                  onChange={(event) => setEditingTemplate({ id: template.id, name: event.target.value })}
                                  onBlur={() => {
                                    const name = editingTemplate.name.trim()
                                    if (name) renameBoardTemplate(template.id, name)
                                    setEditingTemplate(null)
                                  }}
                                  onKeyDown={(event) => {
                                    if (event.key === 'Escape') setEditingTemplate(null)
                                  }}
                                  aria-label={`Rename ${template.name}`}
                                  className="mt-1 h-7 w-full rounded border border-template-line bg-template-paper-deep px-1.5 text-body font-semibold text-template-ink outline-none"
                                />
                              </form>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setNewTemplateId(null)
                                  setPreviewId(template.id)
                                }}
                                title={`Open design for ${template.name}`}
                                className="tap mt-1 block max-w-full truncate text-left text-body font-semibold text-template-ink hover:text-template-accent"
                              >
                                {template.name}
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            aria-label={`More for ${template.name}`}
                            title={`More for ${template.name}`}
                            aria-haspopup="menu"
                            aria-expanded={templateMenuFor === template.id}
                            onClick={() => setTemplateMenuFor(templateMenuFor === template.id ? null : template.id)}
                            className="tap grid h-6 w-6 shrink-0 place-items-center rounded-md text-template-muted hover:bg-template-paper-deep hover:text-template-ink"
                          >
                            <MoreVertical size={14} />
                          </button>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-micro text-template-muted">
                          <BoardKindBadge band={template.band} />
                          <span className="font-mono tabular-nums">
                            {template.flows.length} flow{template.flows.length === 1 ? '' : 's'} · {template.lanes.length} lane
                            {template.lanes.length === 1 ? '' : 's'}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-start gap-2 border-t border-template-line pt-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setNewTemplateId(null)
                              setPreviewId(template.id)
                            }}
                            className="tap rounded-md px-1.5 py-0.5 text-micro font-semibold text-template-accent hover:bg-template-paper-deep"
                          >
                            Open design
                          </button>
                        </div>
                        {templateMenuFor === template.id && (
                          <div className="absolute right-2.5 top-10 z-30 w-44 overflow-hidden rounded-lg border border-slate-200 bg-surface py-0.5 text-slate-700 shadow-xl">
                            <MenuRow
                              icon={<LayoutTemplate size={13} />}
                              label="Use template"
                              hint="start a new board from this design"
                              onClick={() => {
                                setTemplateMenuFor(null)
                                useTemplate(template)
                              }}
                            />
                            <MenuRow
                              icon={<Pencil size={13} />}
                              label="Open design"
                              hint="edit this template"
                              onClick={() => {
                                setTemplateMenuFor(null)
                                setNewTemplateId(null)
                                setPreviewId(template.id)
                              }}
                            />
                            <MenuRow
                              icon={<FileText size={13} />}
                              label="Rename"
                              hint="change this template's name"
                              onClick={() => {
                                setTemplateMenuFor(null)
                                setEditingTemplate({ id: template.id, name: template.name })
                              }}
                            />
                            {canTemplates && (
                              <MenuRow
                                icon={<CopyPlus size={13} />}
                                label="Duplicate"
                                hint="copy this design"
                                onClick={() => {
                                  setTemplateMenuFor(null)
                                  const id = duplicateBoardTemplate(template.id)
                                  if (id) {
                                    setNewTemplateId(null)
                                    setPreviewId(id)
                                  }
                                }}
                              />
                            )}
                            <MenuRow
                              icon={<Trash2 size={13} />}
                              label="Delete template"
                              hint="permanent"
                              danger
                              onClick={() => {
                                setTemplateMenuFor(null)
                                askConfirm({
                                  title: `Delete “${template.name}”?`,
                                  body: 'The design is removed; boards already made from it are untouched.',
                                  confirmLabel: 'Delete template',
                                  danger: true,
                                  onConfirm: () => removeBoardTemplate(template.id),
                                })
                              }}
                            />
                          </div>
                        )}
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      </WorkspaceShell>

      {showNewBoard && (
        <NewBoardDialog
          template={startingTemplate ?? undefined}
          onCreate={createBoard}
          onBrowseTemplates={
            boardTemplates.length > 0
              ? () => {
                  setShowNewBoard(false)
                  setStartingTemplate(null)
                  setHomeTab('templates')
                }
              : undefined
          }
          onClose={() => {
            setShowNewBoard(false)
            setStartingTemplate(null)
          }}
        />
      )}

      {preview && (
        <TemplateEditor
          template={preview}
          isNew={newTemplateId === preview.id}
          startEditing={newTemplateId === preview.id}
          onUse={() => useTemplate(preview)}
          onClose={() => {
            setPreviewId(null)
            setNewTemplateId(null)
          }}
        />
      )}
    </>
  )
}

function MenuRow({
  icon,
  label,
  hint,
  onClick,
  danger,
  disabled,
}: {
  icon: React.ReactNode
  label: string
  hint: string
  onClick: () => void
  danger?: boolean
  disabled?: boolean
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={hint}
      className={cn(
        'tap flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta transition disabled:cursor-not-allowed disabled:opacity-40',
        danger ? 'text-rose-600 hover:bg-rose-50' : 'text-slate-700 hover:bg-slate-50',
      )}
    >
      <span className={cn('shrink-0', danger ? 'text-rose-500' : 'text-slate-600')}>{icon}</span>
      <span className="flex-1">{label}</span>
    </button>
  )
}
