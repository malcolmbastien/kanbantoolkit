import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Archive,
  Building2,
  CalendarCheck,
  Check,
  FileText,
  LayoutGrid,
  LayoutTemplate,
  Paperclip,
  Pencil,
  Plus,
  Settings,
  Trash2,
} from 'lucide-react'
import { nextUnusedColor, VOCABULARY_SWATCHES } from '@/lib/colors'
import { useAuth } from '@/lib/auth'
import { useMay } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import {
  boardCategoryIdOf,
  boardLabelIdsOf,
  filterHomeBoards,
  UNFILED_CATEGORY,
  UNFILED_CATEGORY_NAME,
} from '@/domain/boardOrganization'
import { myWork } from '@/domain/mywork'
import { preloadFilesView, preloadTodayView, preloadWorkspaceViewsSoon } from '@/lib/workspacePreload'
import type { BoardCategory, BoardLabel } from '@/domain/types'

export type WorkspacePlace = 'boards' | 'templates' | 'today' | 'files' | 'settings'
export type WorkspaceTitleKind = WorkspacePlace | 'category' | 'unfiled' | 'label'

/** A workspace page title with the mark that says what kind of place it is. */
export function WorkspaceTitle({
  kind,
  icon,
  children,
  home = false,
}: {
  kind: WorkspaceTitleKind
  icon: ReactNode
  children: ReactNode
  home?: boolean
}) {
  return (
    <h1
      {...(home ? { 'data-home-title': true } : {})}
      className="flex min-w-0 items-center gap-2 text-heading font-semibold tracking-tight text-slate-900"
    >
      <span
        data-title-icon={kind}
        aria-hidden
        className="inline-flex h-7 min-w-7 shrink-0 items-center justify-center gap-1 rounded-lg bg-slate-100 px-1 text-slate-600"
      >
        {icon}
      </span>
      <span className="min-w-0 truncate">{children}</span>
    </h1>
  )
}

const COUNT_CLASS = 'w-8 shrink-0 text-right text-meta font-normal tabular-nums'
const ACTION_SLOT = 'flex w-10 shrink-0 items-center justify-end gap-0.5 pointer-coarse:w-24'

function focusRing() {
  return 'outline-none focus-visible:ring-2 focus-visible:ring-indigo-400'
}

/**
 * The workspace shell shared by Workspace Home, Today, Files and Workspace settings.
 *
 * The rail is the same everywhere: the place a person is is lit, the organization views are
 * always reachable, and Workspace settings sits at the foot. Choosing a category or label from
 * another place lands on Workspace Home showing that selection, which is where boards are read.
 */
export function WorkspaceShell({
  active,
  children,
  archivedCount = 0,
  showArchived = false,
  onToggleArchived,
}: {
  active: WorkspacePlace
  children: ReactNode
  archivedCount?: number
  showArchived?: boolean
  onToggleArchived?: () => void
}) {
  useEffect(() => preloadWorkspaceViewsSoon(), [])
  return (
    <div className="flex h-full min-h-0 flex-col overflow-auto bg-home-canvas text-meta text-slate-700 md:flex-row md:overflow-hidden">
      <WorkspaceRail
        active={active}
        archivedCount={archivedCount}
        showArchived={showArchived}
        onToggleArchived={onToggleArchived}
      />
      <main className="min-h-0 min-w-0 flex-1 md:overflow-y-auto">{children}</main>
    </div>
  )
}

function WorkspaceRail({
  active,
  archivedCount,
  showArchived,
  onToggleArchived,
}: {
  active: WorkspacePlace
  archivedCount: number
  showArchived: boolean
  onToggleArchived?: () => void
}) {
  const boardCategories = useStore((s) => s.boardCategories)
  const boardLabels = useStore((s) => s.boardLabels)
  const homeBand = useStore((s) => s.homeBand)
  const homeCategoryId = useStore((s) => s.homeCategoryId)
  const homeLabelIds = useStore((s) => s.homeLabelIds)
  const boards = useStore((s) => s.boards)
  const items = useStore((s) => s.items)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  const meUserId = useStore((s) => s.meUserId)

  const setView = useStore((s) => s.setView)
  const setHomeTab = useStore((s) => s.setHomeTab)
  const setHomeBand = useStore((s) => s.setHomeBand)
  const setHomeCategory = useStore((s) => s.setHomeCategory)
  const setHomeLabelIds = useStore((s) => s.setHomeLabelIds)
  const toggleHomeLabel = useStore((s) => s.toggleHomeLabel)
  const clearHomeFilters = useStore((s) => s.clearHomeFilters)
  const addBoardCategory = useStore((s) => s.addBoardCategory)
  const renameBoardCategory = useStore((s) => s.renameBoardCategory)
  const removeBoardCategory = useStore((s) => s.removeBoardCategory)
  const addBoardLabel = useStore((s) => s.addBoardLabel)
  const updateBoardLabel = useStore((s) => s.updateBoardLabel)
  const removeBoardLabel = useStore((s) => s.removeBoardLabel)
  const askConfirm = useStore((s) => s.askConfirm)

  const may = useMay()
  const signedIn = useAuth((state) => Boolean(state.user))
  const canDesign = may('board.design')
  const canTemplates = may('template.manage')

  const [newCategoryOpen, setNewCategoryOpen] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [editingCategory, setEditingCategory] = useState<{ id: string; name: string } | null>(null)
  const [newLabelOpen, setNewLabelOpen] = useState(false)
  const [newLabelName, setNewLabelName] = useState('')
  const [newLabelColor, setNewLabelColor] = useState(() => nextUnusedColor(boardLabels.map((label) => label.color)))
  const [editingLabel, setEditingLabel] = useState<{ id: string; name: string; color: string } | null>(null)

  const categoryCounts = (() => {
    const counts = new Map<string, number>()
    const pool = filterHomeBoards(boards, boardCategories, boardLabels, {
      band: homeBand,
      labelIds: homeLabelIds,
      showArchived,
    })
    for (const board of pool) {
      const id = boardCategoryIdOf(board, boardCategories)
      counts.set(id, (counts.get(id) ?? 0) + 1)
    }
    return counts
  })()

  const labelCounts = (() => {
    const counts = new Map<string, number>()
    const pool = filterHomeBoards(boards, boardCategories, boardLabels, {
      band: homeBand,
      categoryId: homeCategoryId ?? 'all',
      showArchived,
    })
    for (const board of pool) {
      for (const labelId of boardLabelIdsOf(board, boardLabels)) {
        counts.set(labelId, (counts.get(labelId) ?? 0) + 1)
      }
    }
    return counts
  })()

  const todayCounts = useMemo(() => {
    const entries = myWork(items, placements, lanes, boards, flows, meUserId).flatMap((group) => group.entries)
    const open = entries.filter((entry) => !entry.isResolved)
    return {
      all: open.length,
      urgent: open.filter((entry) => entry.isOverdue || Boolean(entry.item.blocked)).length,
    }
  }, [items, placements, lanes, boards, flows, meUserId])

  const selectCategory = (categoryId: string | null) => {
    setView('boards')
    setHomeTab('boards')
    if (categoryId !== null) setHomeLabelIds([])
    if (active !== 'boards') {
      setHomeBand('all')
      setHomeCategory(categoryId)
      return
    }
    if (categoryId === null) {
      setHomeCategory(null)
      return
    }
    setHomeCategory(homeCategoryId === categoryId ? null : categoryId)
  }

  const selectLabel = (labelId: string) => {
    setView('boards')
    setHomeTab('boards')
    setHomeCategory(null)
    if (active !== 'boards') {
      setHomeBand('all')
      setHomeLabelIds([labelId])
      return
    }
    toggleHomeLabel(labelId)
  }

  const confirmRemoveCategory = (category: BoardCategory) =>
    askConfirm({
      title: `Delete “${category.name}”?`,
      body: 'Its boards move to Uncategorized. The boards themselves are untouched.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        removeBoardCategory(category.id)
        if (homeCategoryId === category.id) setHomeCategory(null)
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
        if (homeLabelIds.includes(label.id)) toggleHomeLabel(label.id)
      },
    })

  return (
    <aside
      data-home-rail
      aria-label="Workspace organization"
      className="shrink-0 border-b border-slate-200 bg-home-rail p-3 md:h-full md:w-56 md:overflow-y-auto md:border-b-0 md:border-r"
    >
      <nav aria-label="Workspace home sections" className="space-y-0.5">
        <RailNavButton
          active={active === 'boards'}
          icon={<LayoutGrid size={14} />}
          label="All boards"
          onClick={() => {
            setView('boards')
            setHomeTab('boards')
            setHomeCategory(null)
            setHomeBand('all')
            clearHomeFilters()
          }}
        />
        <RailNavButton
          icon={<CalendarCheck size={14} />}
          label="Today"
          active={active === 'today'}
          onPreload={preloadTodayView}
          onClick={() => setView('today')}
          trailing={
            <span className="flex shrink-0 items-center gap-1.5">
              <span
                data-today-rail-all
                title={`${todayCounts.all} open assigned issue${todayCounts.all === 1 ? '' : 's'}`}
                className="text-meta font-normal tabular-nums text-slate-600"
              >
                {todayCounts.all}
              </span>
              {todayCounts.urgent > 0 && (
                <>
                  <span aria-hidden data-today-rail-divider className="h-3 w-px shrink-0 rounded-full bg-slate-300" />
                  <span
                      data-today-rail-urgent
                    title={`${todayCounts.urgent} overdue or blocked`}
                    className="text-meta font-normal tabular-nums text-rose-700"
                  >
                    {todayCounts.urgent}
                  </span>
                </>
              )}
            </span>
          }
        />
        <RailNavButton icon={<Paperclip size={14} />} label="Files" active={active === 'files'} onPreload={preloadFilesView} onClick={() => setView('files')} />
        {canTemplates && (
          <RailNavButton
            active={active === 'templates'}
            icon={<LayoutTemplate size={14} />}
            label="Templates"
            onClick={() => {
              setView('boards')
              clearHomeFilters()
              setHomeTab('templates')
            }}
          />
        )}
      </nav>

      <section className="mt-4" aria-labelledby="home-categories-heading">
        <div className="flex items-center justify-between px-1">
          <h2 id="home-categories-heading" className="text-micro font-bold uppercase tracking-wide text-slate-600">
            Categories
          </h2>
          {canDesign && (
            <button
              type="button"
              title="New category"
              aria-label="New category"
              onClick={() => {
                setNewCategoryOpen((open) => !open)
                setNewCategoryName('')
              }}
              className="tap grid h-5 w-5 place-items-center rounded text-slate-600 hover:bg-slate-200 hover:text-slate-700"
            >
              <Plus size={12} />
            </button>
          )}
        </div>
        {newCategoryOpen && canDesign && (
          <form
            className="mt-1 flex items-center gap-1 px-1"
            onSubmit={(event) => {
              event.preventDefault()
              const id = addBoardCategory(newCategoryName)
              if (id) {
                setNewCategoryName('')
                setNewCategoryOpen(false)
              }
            }}
          >
            <input
              autoFocus
              value={newCategoryName}
              onChange={(event) => setNewCategoryName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setNewCategoryOpen(false)
              }}
              placeholder="Category name"
              aria-label="New category name"
              className="h-6 min-w-0 flex-1 rounded border border-slate-300 bg-surface px-1 text-micro outline-none focus:ring-1 focus:ring-indigo-400"
            />
            <button type="submit" className="tap rounded bg-solid-indigo-600 px-1.5 py-0.5 text-micro font-semibold text-white">
              Add
            </button>
          </form>
        )}
        <ul className="mt-1 space-y-0.5">
          <li>
            <div
              className={cn(
                'group flex items-center gap-1 rounded-md px-1.5 py-1 text-meta transition',
                active === 'boards' && homeCategoryId === UNFILED_CATEGORY
                  ? 'bg-indigo-100 font-semibold text-indigo-800'
                  : 'text-slate-700 hover:bg-slate-100',
              )}
            >
              <button
                type="button"
                onClick={() => selectCategory(UNFILED_CATEGORY)}
                className={cn('tap flex min-w-0 flex-1 items-center gap-1.5 text-left', focusRing())}
              >
                <span className="grid h-4 w-4 shrink-0 place-items-center rounded border border-dashed border-slate-400 text-slate-600">
                  <FileText size={9} />
                </span>
                <span className="min-w-0 flex-1 truncate">{UNFILED_CATEGORY_NAME}</span>
              </button>
              <span className={ACTION_SLOT} aria-hidden />
              <span
                data-rail-count="category"
                className={cn(COUNT_CLASS, active === 'boards' && homeCategoryId === UNFILED_CATEGORY ? 'text-indigo-800' : 'text-slate-600')}
              >
                {categoryCounts.get(UNFILED_CATEGORY) ?? 0}
              </span>
            </div>
          </li>
          {boardCategories.map((category) => {
            const selected = active === 'boards' && homeCategoryId === category.id
            const editing = editingCategory?.id === category.id
            return (
              <li key={category.id}>
                <div
                  className={cn(
                    'group flex items-center gap-1 rounded-md px-1.5 py-1 text-meta transition',
                    selected ? 'bg-indigo-100 font-semibold text-indigo-800' : 'text-slate-700 hover:bg-slate-100',
                  )}
                >
                  {editing ? (
                    <form
                      className="flex min-w-0 flex-1 items-center gap-1"
                      onSubmit={(event) => {
                        event.preventDefault()
                        if (renameBoardCategory(category.id, editingCategory.name)) setEditingCategory(null)
                      }}
                    >
                      <input
                        autoFocus
                        value={editingCategory.name}
                        onChange={(event) => setEditingCategory({ id: category.id, name: event.target.value })}
                        onBlur={() => {
                          renameBoardCategory(category.id, editingCategory.name)
                          setEditingCategory(null)
                        }}
                        onKeyDown={(event) => {
                          if (event.key === 'Escape') setEditingCategory(null)
                        }}
                        aria-label={`Rename ${category.name}`}
                        className="h-5 min-w-0 flex-1 rounded border border-slate-300 bg-surface px-1 text-micro outline-none focus:ring-1 focus:ring-indigo-400"
                      />
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => selectCategory(category.id)}
                      className={cn('tap flex min-w-0 flex-1 items-center gap-1.5 text-left', focusRing())}
                    >
                      <Building2 size={12} className="shrink-0 text-slate-600" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{category.name}</span>
                    </button>
                  )}
                  <span
                    className={cn(
                      ACTION_SLOT,
                      'transition',
                      canDesign && !editing
                        ? 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 no-hover:opacity-100'
                        : '',
                    )}
                  >
                    {canDesign && !editing && (
                      <>
                        <button
                          type="button"
                          title={`Rename ${category.name}`}
                          aria-label={`Rename ${category.name}`}
                          onClick={() => setEditingCategory({ id: category.id, name: category.name })}
                          className="tap grid h-5 w-5 place-items-center rounded text-slate-600 hover:bg-slate-200 hover:text-slate-800"
                        >
                          <Pencil size={10} />
                        </button>
                        <button
                          type="button"
                          title={`Delete ${category.name}`}
                          aria-label={`Delete ${category.name}`}
                          onClick={() => confirmRemoveCategory(category)}
                          className="tap grid h-5 w-5 place-items-center rounded text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 size={10} />
                        </button>
                      </>
                    )}
                  </span>
                  <span data-rail-count="category" className={cn(COUNT_CLASS, selected ? 'text-indigo-800' : 'text-slate-600')}>
                    {categoryCounts.get(category.id) ?? 0}
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="mt-4" aria-labelledby="home-labels-heading">
        <div className="flex items-center justify-between px-1">
          <h2 id="home-labels-heading" className="text-micro font-bold uppercase tracking-wide text-slate-600">
            Labels
          </h2>
          {canDesign && (
            <button
              type="button"
              title="New label"
              aria-label="New label"
              onClick={() => {
                setNewLabelOpen((open) => !open)
                setNewLabelName('')
                setNewLabelColor(nextUnusedColor(boardLabels.map((label) => label.color)))
              }}
              className="tap grid h-5 w-5 place-items-center rounded text-slate-600 hover:bg-slate-200 hover:text-slate-700"
            >
              <Plus size={12} />
            </button>
          )}
        </div>
        {newLabelOpen && canDesign && (
          <form
            className="mt-1 space-y-1 px-1"
            onSubmit={(event) => {
              event.preventDefault()
              if (addBoardLabel(newLabelName, newLabelColor)) {
                setNewLabelName('')
                setNewLabelOpen(false)
              }
            }}
          >
            <input
              autoFocus
              value={newLabelName}
              onChange={(event) => setNewLabelName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setNewLabelOpen(false)
              }}
              placeholder="Label name"
              aria-label="New label name"
              className="h-6 w-full rounded border border-slate-300 bg-surface px-1 text-micro outline-none focus:ring-1 focus:ring-indigo-400"
            />
            <div className="flex items-center gap-1">
              <select
                value={newLabelColor}
                onChange={(event) => setNewLabelColor(event.target.value)}
                aria-label="New label colour"
                className="h-6 min-w-0 flex-1 rounded border border-slate-300 bg-surface px-1 text-micro"
              >
                {VOCABULARY_SWATCHES.map((swatch) => (
                  <option key={swatch.value} value={swatch.value}>
                    {swatch.name}
                  </option>
                ))}
              </select>
              <button type="submit" className="tap rounded bg-solid-indigo-600 px-1.5 py-0.5 text-micro font-semibold text-white">
                Add
              </button>
            </div>
          </form>
        )}
        <ul className="mt-1 space-y-0.5">
          {boardLabels.map((label) => {
            const selected = active === 'boards' && homeLabelIds.includes(label.id)
            const editing = editingLabel?.id === label.id
            return (
              <li key={label.id}>
                {editing ? (
                  <form
                    className="space-y-1 rounded-md border border-slate-200 bg-surface p-1"
                    onSubmit={(event) => {
                      event.preventDefault()
                      if (updateBoardLabel(label.id, { name: editingLabel.name, color: editingLabel.color })) setEditingLabel(null)
                    }}
                  >
                    <input
                      autoFocus
                      value={editingLabel.name}
                      onChange={(event) => setEditingLabel({ ...editingLabel, name: event.target.value })}
                      onKeyDown={(event) => {
                        if (event.key === 'Escape') setEditingLabel(null)
                      }}
                      aria-label={`Rename ${label.name}`}
                      className="h-5 w-full rounded border border-slate-300 bg-surface px-1 text-micro outline-none"
                    />
                    <div className="flex items-center gap-1">
                      <select
                        value={editingLabel.color}
                        onChange={(event) => setEditingLabel({ ...editingLabel, color: event.target.value })}
                        aria-label={`Colour of ${label.name}`}
                        className="h-5 min-w-0 flex-1 rounded border border-slate-300 bg-surface text-micro"
                      >
                        {VOCABULARY_SWATCHES.map((swatch) => (
                          <option key={swatch.value} value={swatch.value}>
                            {swatch.name}
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="tap rounded bg-solid-indigo-600 px-1.5 py-0.5 text-micro font-semibold text-white">
                        Save
                      </button>
                      <button type="button" onClick={() => setEditingLabel(null)} className="tap text-micro text-slate-600">
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div
                    className={cn(
                      'group flex items-center gap-1 rounded-md px-1.5 py-1 text-meta transition',
                      selected ? 'bg-indigo-100 font-semibold text-indigo-800' : 'text-slate-700 hover:bg-slate-100',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => selectLabel(label.id)}
                      aria-pressed={selected}
                      className={cn('tap flex min-w-0 flex-1 items-center gap-1.5 text-left', focusRing())}
                    >
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: label.color }} aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{label.name}</span>
                      {selected && <Check size={11} className="shrink-0 text-indigo-700" aria-hidden />}
                    </button>
                    <span
                      className={cn(
                        ACTION_SLOT,
                        'transition',
                        canDesign ? 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 no-hover:opacity-100' : '',
                      )}
                    >
                      {canDesign && (
                        <>
                          <button
                            type="button"
                            title={`Edit ${label.name}`}
                            aria-label={`Edit ${label.name}`}
                            onClick={() => setEditingLabel({ id: label.id, name: label.name, color: label.color })}
                            className="tap grid h-5 w-5 place-items-center rounded text-slate-600 hover:bg-slate-200 hover:text-slate-800"
                          >
                            <Pencil size={10} />
                          </button>
                          <button
                            type="button"
                            title={`Delete ${label.name}`}
                            aria-label={`Delete ${label.name}`}
                            onClick={() => confirmRemoveLabel(label)}
                            className="tap grid h-5 w-5 place-items-center rounded text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 size={10} />
                          </button>
                        </>
                      )}
                    </span>
                    <span data-rail-count="label" className={cn(COUNT_CLASS, selected ? 'text-indigo-800' : 'text-slate-600')}>
                      {labelCounts.get(label.id) ?? 0}
                    </span>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <div className="mt-4 space-y-1 border-t border-slate-200 pt-3">
        {active === 'boards' && archivedCount > 0 && onToggleArchived && (
          <button
            type="button"
            onClick={onToggleArchived}
            className={cn(
              'tap flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-meta transition',
              showArchived ? 'bg-slate-200 text-slate-800' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800',
            )}
          >
            <Archive size={13} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{showArchived ? 'Hide archived' : 'Archived boards'}</span>
            <span className="text-meta font-normal tabular-nums">{archivedCount}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setView('admin')}
          aria-current={active === 'settings' ? 'page' : undefined}
          title={signedIn ? "This instance's people, its data and its health" : 'Export, import and the copies this browser keeps'}
          className={cn(
            'tap flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-meta transition',
            active === 'settings'
              ? 'bg-indigo-100 font-semibold text-indigo-800'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
          )}
        >
          <Settings size={13} aria-hidden /> Workspace settings
        </button>
      </div>
    </aside>
  )
}

function RailNavButton({
  active = false,
  icon,
  label,
  trailing,
  onPreload,
  onClick,
}: {
  active?: boolean
  icon: ReactNode
  label: string
  trailing?: ReactNode
  onPreload?: () => void
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerEnter={onPreload}
      onPointerDown={onPreload}
      onFocus={onPreload}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'tap flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-body font-medium transition',
        active ? 'bg-indigo-100 text-indigo-800' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900',
      )}
    >
      <span className="shrink-0">{icon}</span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {trailing}
    </button>
  )
}
