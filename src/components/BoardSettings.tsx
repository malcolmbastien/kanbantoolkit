import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Download, LayoutTemplate, Minus, Pencil, Plus, Settings, Target, Trash2, X } from 'lucide-react'
import { BAND_STYLES } from './BandBadge'
import { cardTypes, defaultCardTypeId, isAggregating, isPortfolio, linkableWorkflows, NONE_TYPE_ID } from '@/domain/board'
import { initiativesCarryingCategory, itemsCarryingTag } from '@/domain/board'
import { nextUnusedColor } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { useAuth } from '@/lib/auth'
import { useMay } from '@/lib/permissions'
import { BoardAccessPanel } from './BoardAccessPanel'
import { useDialogFocus } from '@/lib/useDialogFocus'
import { cardsFlows, flowLabel } from '@/domain/flows'
import { boardCsv, csvFilename } from '@/domain/csv'
import { downloadText } from '@/lib/download'
import { VocabularySaveError } from './VocabularySaveError'
import { VocabularyAppearancePicker } from './AppearancePicker'
import { VocabularyMark } from './TypeIcon'

type SettingsTab = 'general' | 'cards' | 'initiatives' | 'tags' | 'access' | 'boards' | 'export'

/**
 * Board settings, in the order a person reads it: **General** holds who the board is — its title
 * and description — beside what it can become (a template), and on a team board how it treats
 * work (its WIP enforcement). **Cards** holds the workspace's card types and the type new cards
 * default to; **Initiatives** holds this board's own initiative categories; **Tags** is the
 * board's other set of labels; **Boards** is the workflows a program board reads beneath it;
 * **Export** is the rarely used CSV download. The dialog keeps one fixed size across its tabs so switching sections never
 * moves the window or the controls in it.
 *
 * The board's **type** is not here. It is fixed when the board is made — it decides which surfaces
 * exist and where the work rolls up, so changing it would hide work rather than move it — and the
 * dialog's own header already names it. A setting that cannot be changed is not a setting.
 *
 * A **portfolio** board has none of the work-shaped settings: it renders no cards workflow, makes no
 * initiatives of its own, arranges no lanes and links no workflows, so a default card type, its own
 * categories, its own tags, a WIP policy, a template of its columns and a Boards tab would all be
 * settings with nothing to act on. What it keeps is its identity. A **program** board makes no
 * cards flows of its own either, and each linked cards workflow follows its owning board's WIP
 * policy, so its General tab omits WIP enforcement while keeping its template.
 */
export function BoardSettings() {
  const boards = useStore((s) => s.boards)
  const boardId = useStore((s) => s.boardId)
  const issueTypes = useStore((s) => s.issueTypes)
  const renameBoard = useStore((s) => s.renameBoard)
  const setBoardDescription = useStore((s) => s.setBoardDescription)
  const setBoardDefaultCardType = useStore((s) => s.setBoardDefaultCardType)
  const flows = useStore((s) => s.flows)
  const setBoardWipEnforcement = useStore((s) => s.setBoardWipEnforcement)
  const saveBoardAsTemplate = useStore((s) => s.saveBoardAsTemplate)
  const addIssueType = useStore((s) => s.addIssueType)
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const users = useStore((s) => s.users)
  const addInitiativeCategory = useStore((s) => s.addInitiativeCategory)
  const updateInitiativeCategory = useStore((s) => s.updateInitiativeCategory)
  const removeInitiativeCategory = useStore((s) => s.removeInitiativeCategory)
  const addTag = useStore((s) => s.addTag)
  const updateTag = useStore((s) => s.updateTag)
  const removeTag = useStore((s) => s.removeTag)
  const updateIssueType = useStore((s) => s.updateIssueType)
  const removeIssueType = useStore((s) => s.removeIssueType)
  const askConfirm = useStore((s) => s.askConfirm)
  const addLinkedWorkflow = useStore((s) => s.addLinkedWorkflow)
  const removeLinkedWorkflow = useStore((s) => s.removeLinkedWorkflow)
  const close = useStore((s) => s.toggleBoardSettings)
  const may = useMay()
  const signedIn = useAuth((s) => Boolean(s.user))
  const dialogRef = useRef<HTMLDivElement>(null)
  // A dialog over the board: the caret is in it, Tab stays in it, Escape puts the caret back on
  // the control that opened it.
  useDialogFocus(dialogRef, close)
  // The board's vocabulary, read before the state below so a new entry can start from a colour the
  // workspace is not already using.
  const board = boards.find((b) => b.id === boardId)
  useEffect(() => {
    if (board?.archived) close()
  }, [board?.archived, close])
  const types = cardTypes(issueTypes)
  const categories = board?.initiativeCategories ?? []
  // Every issue type is a colour in use, including the built-in Initiative and Sub-task that are
  // not chosen from the card-type list. A new card type must not echo any of them.
  const typeColorsKey = issueTypes.map((t) => t.color.toLowerCase()).join(',')
  const categoryColorsKey = categories.map((c) => c.color.toLowerCase()).join(',')
  const [newTypeName, setNewTypeName] = useState('')
  const [newTypeColor, setNewTypeColor] = useState(() => nextUnusedColor(issueTypes.map((t) => t.color)))
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryColor, setNewCategoryColor] = useState(() => nextUnusedColor(categories.map((c) => c.color)))
  const [newCategoryIcon, setNewCategoryIcon] = useState<string | undefined>(undefined)
  const [newTagName, setNewTagName] = useState('')
  const [newTagColor, setNewTagColor] = useState('#64748b')
  const [newTagIcon, setNewTagIcon] = useState<string | undefined>(undefined)
  const [savedTemplate, setSavedTemplate] = useState(false)
  const [editingTypeId, setEditingTypeId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState('#8b5cf6')
  const [editIcon, setEditIcon] = useState<string | undefined>(undefined)
  const [newTypeIcon, setNewTypeIcon] = useState<string | undefined>(undefined)
  // Creation waits behind its button: the tab opens on its lists, and a form takes its space
  // only while it is being filled in.
  const [creatingType, setCreatingType] = useState(false)
  const [creatingCategory, setCreatingCategory] = useState(false)
  const [creatingTag, setCreatingTag] = useState(false)
  const [editingTagId, setEditingTagId] = useState<string | null>(null)
  const [editTagName, setEditTagName] = useState('')
  const [editTagColor, setEditTagColor] = useState('#64748b')
  const [editTagIcon, setEditTagIcon] = useState<string | undefined>(undefined)
  const [tab, setTab] = useState<SettingsTab>('general')

  // A new entry keeps offering a free colour as the vocabulary grows. The key is the colours
  // themselves, because the arrays are rebuilt on every render.
  useEffect(() => {
    const used = typeColorsKey ? typeColorsKey.split(',') : []
    setNewTypeColor((current) => (used.includes(current.toLowerCase()) ? nextUnusedColor(used) : current))
  }, [typeColorsKey])
  useEffect(() => {
    const used = categoryColorsKey ? categoryColorsKey.split(',') : []
    setNewCategoryColor((current) => (used.includes(current.toLowerCase()) ? nextUnusedColor(used) : current))
  }, [categoryColorsKey])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])

  if (!board || board.archived || !may('board.settings')) return null

  const tags = board.tags ?? []
  const linked = board.linkedWorkflows ?? []
  const linkedEntries = linked.flatMap((link) => {
    const source = boards.find((b) => b.id === link.boardId)
    const flow = flows.find((f) => f.id === link.flowId && f.boardId === link.boardId)
    return source && flow ? [{ board: source, flow }] : []
  })
  const isAggregatingBoard = isAggregating(board)
  // A portfolio reads work rather than holding it: none of the card-shaped settings below apply.
  const portfolio = isPortfolio(board)
  const isProgram = board.band === 'program'
  const exportCsv = () =>
    downloadText(
      csvFilename(board.name, 'cards'),
      boardCsv(board.id, { items, edges, links, placements, lanes }, issueTypes, users, flows, boards),
    )
  // Only a program board links workflows; a portfolio reads its objectives and their mapped work.
  const candidates = isProgram ? linkableWorkflows(boards, flows, board.id) : []

  /** Define a brand-new card type and enable it on this board. */
  const saveTypeEdit = (id: string) => {
    const name = editName.trim()
    if (!name) return
    updateIssueType(id, { name, color: editColor, icon: editIcon })
    setEditingTypeId(null)
  }
  const addTagToBoard = () => {
    const name = newTagName.trim()
    if (!name) return
    addTag(board.id, name, newTagColor, newTagIcon)
    setNewTagName('')
    setNewTagIcon(undefined)
    setCreatingTag(false)
  }

  const cancelTag = () => {
    setCreatingTag(false)
    setNewTagName('')
    setNewTagIcon(undefined)
  }

  /** Editing a tag is one act like editing a type: colour, icon and name commit together on Save. */
  const saveTagEdit = (id: string) => {
    const name = editTagName.trim()
    if (!name) return
    updateTag(board.id, id, { name, color: editTagColor, icon: editTagIcon })
    setEditingTagId(null)
  }

  /** An unused tag deletes at once; one cards still wear asks first, saying what will happen. */
  const deleteTag = (id: string, name: string, used: number) => {
    if (used === 0) {
      removeTag(board.id, id)
      return
    }
    askConfirm({
      title: `Delete the "${name}" tag?`,
      body: `It is on ${used} card${used === 1 ? '' : 's'}. Deleting it removes it from all of them.`,
      confirmLabel: 'Delete tag',
      danger: true,
      onConfirm: () => removeTag(board.id, id),
    })
  }

  const addCategory = () => {
    const name = newCategoryName.trim()
    if (!name) return
    addInitiativeCategory(board.id, name, newCategoryColor, newCategoryIcon)
    setNewCategoryName('')
    setNewCategoryIcon(undefined)
    setCreatingCategory(false)
  }

  const cancelCategory = () => {
    setCreatingCategory(false)
    setNewCategoryName('')
    setNewCategoryIcon(undefined)
  }

  const addType = () => {
    const name = newTypeName.trim()
    if (!name) return
    addIssueType(name, newTypeColor, newTypeIcon)
    setNewTypeName('')
    setNewTypeIcon(undefined)
    setCreatingType(false)
  }

  const cancelType = () => {
    setCreatingType(false)
    setNewTypeName('')
    setNewTypeIcon(undefined)
  }

  const label = 'mb-1 block text-meta font-bold uppercase tracking-wide text-slate-600'
  const row = 'flex items-center gap-2 rounded border border-slate-200 px-2.5 py-2'

  // A conventional settings modal: the identity first, then one tab per kind of setting. A
  // portfolio has no card-shaped settings and hides those tabs rather than showing empty ones.
  const tabs: Array<{ id: SettingsTab; label: string }> = [{ id: 'general', label: 'General' }]
  if (!portfolio) {
    // Each vocabulary has its own tab: cards, initiatives and the tags that are a set rather
    // than a choice, so each list stays short.
    tabs.push(
      { id: 'cards', label: 'Cards' },
      { id: 'initiatives', label: 'Initiatives' },
      { id: 'tags', label: 'Tags' },
    )
  }
  if (isProgram) tabs.push({ id: 'boards', label: 'Boards' })
  if (signedIn && may('board.access')) tabs.push({ id: 'access', label: 'Access' })
  if (!isAggregatingBoard) tabs.push({ id: 'export', label: 'Export' })
  const activeTab = tabs.some((entry) => entry.id === tab) ? tab : 'general'

  /** Arrow keys move between tabs, as a tablist is expected to; focus follows the selection. */
  const moveTab = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const index = tabs.findIndex((entry) => entry.id === activeTab)
    let next: number
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = tabs.length - 1
    else return
    event.preventDefault()
    const target = tabs[next]
    setTab(target.id)
    requestAnimationFrame(() => document.getElementById(`board-settings-tab-${target.id}`)?.focus())
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/50 p-4" onClick={close}>
      <div
        ref={dialogRef}
        data-board-settings
        role="dialog"
        aria-modal="true"
        aria-label="Board settings"
        onClick={(e) => e.stopPropagation()}
        className="flex h-[40rem] max-h-[90vh] min-w-0 w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-surface shadow-xl"
      >
        <div className="flex items-start gap-3 border-b border-slate-100 px-6 py-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
            <Settings size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-heading font-semibold text-slate-900">Board settings</h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-meta text-slate-600">
              <span className="min-w-0 truncate">{board.name}</span>
              <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-px font-semibold text-slate-600">
                {BAND_STYLES[board.band]?.label ?? board.band}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close board settings"
            title="Close"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <div role="tablist" aria-label="Board settings sections" aria-orientation="horizontal" className="flex shrink-0 gap-1 border-b border-slate-200 px-3 phone:overflow-x-auto phone:overflow-y-hidden">
          {tabs.map((entry) => (
            <button
              key={entry.id}
              type="button"
              id={`board-settings-tab-${entry.id}`}
              role="tab"
              aria-selected={activeTab === entry.id}
              aria-controls={`board-settings-panel-${entry.id}`}
              tabIndex={activeTab === entry.id ? 0 : -1}
              onClick={() => setTab(entry.id)}
              onKeyDown={moveTab}
              className={cn(
                '-mb-px border-b-2 px-4 py-2.5 text-body font-medium transition',
                activeTab === entry.id
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900',
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5 text-body">
          <div
            role="tabpanel"
            id="board-settings-panel-general"
            aria-labelledby="board-settings-tab-general"
            hidden={activeTab !== 'general'}
            className="space-y-5"
          >
          {/* Title */}
          <div>
            <label className={label} htmlFor="board-title">
              Title
            </label>
            <input
              id="board-title"
              value={board.name}
              onChange={(e) => renameBoard(board.id, e.target.value)}
              className="w-full rounded border border-slate-200 px-2 py-1.5 text-title font-medium text-slate-800 outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          {/* Description — the board's own voice; the command palette searches it. */}
          <div>
            <label className={label} htmlFor="board-description">
              Description
            </label>
            <textarea
              id="board-description"
              value={board.description}
              onChange={(e) => setBoardDescription(board.id, e.target.value)}
              rows={3}
              placeholder="What this board is for."
              className="w-full resize-y rounded border border-slate-200 px-2 py-1.5 text-title text-slate-800 outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          {/* WIP enforcement — a team board's policy for its own cards flows, offered beside the
              identity because it is how this board treats its work rather than a property of one
              column. A program board makes no cards flows of its own; its linked cards bands follow
              their owning board's policy, so only team boards offer this. */}
          {board.band === 'team' && (
            <div>
              <label className={label} htmlFor="board-wip">
                WIP limit enforcement
              </label>
              <select
                id="board-wip"
                value={board.wipEnforcement ?? 'visualize'}
                onChange={(e) => setBoardWipEnforcement(board.id, e.target.value as 'visualize' | 'justify' | 'block')}
                className="rounded border border-slate-200 px-1.5 py-1 text-body"
              >
                <option value="visualize">Visualize — tint at or over the limit</option>
                <option value="justify">Justify — ask for a reason to exceed</option>
                <option value="block">Block — refuse the move</option>
              </select>
              {cardsFlows(flows, board.id).length > 1 && (
                <p className="mt-1 text-meta text-slate-600">Applies to every flow.</p>
              )}
            </div>
          )}

          {/* Template — a board design, reusable when creating boards. A team keeps its flows and
              a program keeps its initiatives flow; a portfolio is a reading of the work rather
              than a design, so it has nothing to keep. */}
          {!portfolio && (
          <div>
            <div className={label}>Template</div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  saveBoardAsTemplate(board.id)
                  setSavedTemplate(true)
                }}
                className="flex shrink-0 items-center gap-1 rounded border border-slate-200 px-2 py-1.5 text-body font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
              >
                <LayoutTemplate size={15} /> Save as template
              </button>
              <span className="text-body text-slate-600">
                {board.band === 'program'
                  ? 'Keeps the initiatives flow and its cells. Not cards or linked workflows.'
                  : 'Keeps both flows, the default card type and WIP policy. Not cards or linked workflows.'}
              </span>
            </div>
            {savedTemplate && (
              <p className="mt-1 text-body font-medium text-emerald-600">
                Saved as “{board.name}”. Rename it in the board workspace.
              </p>
            )}
          </div>
          )}

          </div>

          {/* Card types — the workspace's vocabulary, not this board's: every board offers all
              of them and picks only a default (v27). The label said "on this board", which the
              per-board subsets used to make true. */}
          {!portfolio && (
          <div
            role="tabpanel"
            id="board-settings-panel-cards"
            aria-labelledby="board-settings-tab-cards"
            hidden={activeTab !== 'cards'}
            className="space-y-5"
          >
            <div className={label}>Card types</div>
            <p className="mb-1.5 text-meta text-slate-600">
              Every board offers every type. This one picks what its new cards start as.
            </p>
            <div className="space-y-1.5">
              {types.map((t) =>
                editingTypeId === t.id ? (
                  // Editing a type is a workspace-wide act — every board that uses it sees
                  // the new name and colour — so it happens in place, deliberately.
                  <div key={t.id} className={cn(row, 'gap-1')}>
                    <VocabularyAppearancePicker
                      color={editColor}
                      icon={editIcon}
                      fallback="card"
                      label={`${editName.trim() || t.name} type`}
                      onChangeColor={setEditColor}
                      onChangeIcon={setEditIcon}
                    />
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          saveTypeEdit(t.id)
                        }
                        if (e.key === 'Escape') setEditingTypeId(null)
                      }}
                      className="min-w-0 flex-1 rounded border border-indigo-300 px-1.5 py-1 text-body outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                    <button
                      onClick={() => saveTypeEdit(t.id)}
                      disabled={!editName.trim()}
                      className="shrink-0 rounded bg-solid-emerald-600 px-1.5 py-1 text-body font-medium text-white disabled:opacity-40"
                      title="Save this type"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditingTypeId(null)}
                      className="shrink-0 rounded border border-slate-200 px-1.5 py-1 text-body font-medium text-slate-600 hover:border-slate-300"
                      title="Cancel"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div key={t.id} className={cn(row, 'group gap-1.5')}>
                    <span className="flex min-w-0 flex-1 items-center gap-1.5">
                      {t.id === NONE_TYPE_ID ? (
                        <Minus size={15} className="shrink-0 text-slate-400" />
                      ) : (
                        <VocabularyMark icon={t.icon} fallback="card" color={t.color} size={14} swatch="type" />
                      )}
                      <span className="min-w-0 flex-1 truncate text-slate-700">{t.name}</span>
                      {board.defaultCardTypeId === t.id && (
                        <span className="shrink-0 rounded bg-solid-slate-800 px-1 py-px text-meta font-semibold uppercase tracking-wide text-white">default</span>
                      )}
                      {t.id === NONE_TYPE_ID && (
                        <span className="shrink-0 rounded bg-slate-100 px-1 py-px text-meta font-semibold uppercase tracking-wide text-slate-600">built-in</span>
                      )}
                    </span>
                    {t.id !== NONE_TYPE_ID && (
                      <>
                        <button
                          onClick={() => { setEditingTypeId(t.id); setEditName(t.name); setEditColor(t.color); setEditIcon(t.icon) }}
                          className="shrink-0 rounded p-1 text-slate-600 transition hover:bg-slate-100 hover:text-slate-700"
                          title={`Edit ${t.name}`}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() =>
                            askConfirm({
                              title: `Delete the "${t.name}" type?`,
                              body: 'Every card using it is affected, on every board that offers it.',
                              confirmLabel: 'Delete type',
                              danger: true,
                              onConfirm: () => removeIssueType(t.id),
                            })
                          }
                          className="tap shrink-0 rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          title={`Delete ${t.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                ),
              )}
            </div>
            {creatingType ? (
              <div className="mt-2 flex items-center gap-1">
                <VocabularyAppearancePicker
                  color={newTypeColor}
                  icon={newTypeIcon}
                  fallback="card"
                  label="New type"
                  onChangeColor={setNewTypeColor}
                  onChangeIcon={setNewTypeIcon}
                />
                <input
                  value={newTypeName}
                  onChange={(e) => setNewTypeName(e.target.value)}
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addType()
                    }
                    if (e.key === 'Escape') cancelType()
                  }}
                  placeholder="Define a new card type…"
                  className="min-w-0 flex-1 rounded border border-slate-200 px-2 py-1.5 text-body outline-none focus:ring-2 focus:ring-indigo-400"
                />
                <button
                  disabled={!newTypeName.trim()}
                  onClick={addType}
                  className="flex shrink-0 items-center gap-1 rounded bg-solid-slate-800 px-2 py-1.5 text-body font-medium text-white disabled:opacity-40"
                  title="Create this type for the whole workspace"
                >
                  <Plus size={13} /> Add type
                </button>
                <button
                  onClick={cancelType}
                  className="shrink-0 rounded border border-slate-200 px-1.5 py-1.5 text-body font-medium text-slate-600 hover:border-slate-300"
                  title="Cancel"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="mt-2">
                <button
                  onClick={() => setCreatingType(true)}
                  className="flex shrink-0 items-center gap-1 rounded border border-slate-200 px-2 py-1.5 text-body font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                  title="Create a new card type for the whole workspace"
                >
                  <Plus size={13} /> New card type
                </button>
              </div>
            )}
            {/* A type is the workspace's word, so a refusal is said here, beside the list. */}
            <VocabularySaveError lists={['issueTypes']} />
            <div className="mt-2 flex items-center gap-2">
              <span className="text-body text-slate-600">New cards default to</span>
              <select
                value={board.defaultCardTypeId ?? defaultCardTypeId(types) ?? ''}
                onChange={(e) => setBoardDefaultCardType(board.id, e.target.value || undefined)}
                className="rounded border border-slate-200 px-1.5 py-1 text-body"
              >
                {types
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
              </select>
            </div>
            <p className="mt-1 text-meta text-slate-600">
              Initiative is reserved for the initiatives workflow. None is built in: always available, never
              edited or removed.
            </p>
          </div>
          )}

          {/* Initiative categories — this board's own labels for its initiatives, on a tab of
              their own so the Cards tab stays about cards and each section stays short. */}
          {!portfolio && (
          <div
            role="tabpanel"
            id="board-settings-panel-initiatives"
            aria-labelledby="board-settings-tab-initiatives"
            hidden={activeTab !== 'initiatives'}
            className="space-y-5"
          >
            <div>
              <div className={label}>Initiative categories</div>
              <p className="mb-1.5 text-meta text-slate-600">
                This board’s own labels for its initiatives — a bet, a programme, an experiment. Nothing else reads
                them.
              </p>
              <div className="space-y-1.5">
                <div className={row}>
                  <Minus size={15} className="shrink-0 text-slate-400" />
                  <span className="min-w-0 flex-1 text-body font-medium text-slate-700">None</span>
                  <span className="shrink-0 rounded bg-slate-100 px-1 py-px text-meta font-semibold uppercase tracking-wide text-slate-600">built-in</span>
                </div>
                {categories.length === 0 && <p className="text-body text-slate-600">No categories of your own yet.</p>}
                {categories.map((c) => {
                  const used = initiativesCarryingCategory(items, c.id)
                  return (
                    <div key={c.id} className={row}>
                      <VocabularyAppearancePicker
                        color={c.color}
                        icon={c.icon}
                        fallback="initiative"
                        label={`${c.name} category`}
                        onChangeColor={(color) => updateInitiativeCategory(board.id, c.id, { color })}
                        onChangeIcon={(icon) => updateInitiativeCategory(board.id, c.id, { icon })}
                      />
                      <input
                        value={c.name}
                        onChange={(e) => updateInitiativeCategory(board.id, c.id, { name: e.target.value })}
                        aria-label={`${c.name} name`}
                        className="min-w-0 flex-1 rounded border border-transparent px-1 py-0.5 text-body font-medium text-slate-800 outline-none transition hover:border-slate-200 focus:border-indigo-300"
                      />
                      {used > 0 && (
                        <span className="shrink-0 text-meta text-slate-600">
                          {used} initiative{used === 1 ? '' : 's'}
                        </span>
                      )}
                      <button
                        disabled={used > 0}
                        onClick={() => removeInitiativeCategory(board.id, c.id)}
                        title={
                          used > 0
                            ? `${used} initiative${used === 1 ? ' still carries' : 's still carry'} this category — clear ${used === 1 ? 'it' : 'those'} first`
                            : `Remove ${c.name}`
                        }
                        className="tap shrink-0 rounded-md p-0.5 text-slate-600 transition enabled:hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )
                })}
              </div>
              {creatingCategory ? (
                <div className="mt-2 flex items-center gap-1">
                  <VocabularyAppearancePicker
                    color={newCategoryColor}
                    icon={newCategoryIcon}
                    fallback="initiative"
                    label="New category"
                    onChangeColor={setNewCategoryColor}
                    onChangeIcon={setNewCategoryIcon}
                  />
                  <input
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addCategory()
                      }
                      if (e.key === 'Escape') cancelCategory()
                    }}
                    placeholder="Define a new initiative category…"
                    className="min-w-0 flex-1 rounded border border-slate-200 px-2 py-1.5 text-body outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  <button
                    disabled={!newCategoryName.trim()}
                    onClick={addCategory}
                    className="flex shrink-0 items-center gap-1 rounded bg-solid-slate-800 px-2 py-1.5 text-body font-medium text-white disabled:opacity-40"
                    title="Create this category for this board"
                  >
                    <Plus size={13} /> Add category
                  </button>
                  <button
                    onClick={cancelCategory}
                    className="shrink-0 rounded border border-slate-200 px-1.5 py-1.5 text-body font-medium text-slate-600 hover:border-slate-300"
                    title="Cancel"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="mt-2">
                  <button
                    onClick={() => setCreatingCategory(true)}
                    className="flex shrink-0 items-center gap-1 rounded border border-slate-200 px-2 py-1.5 text-body font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                    title="Create a new initiative category for this board"
                  >
                    <Plus size={13} /> New initiative category
                  </button>
                </div>
              )}
            </div>
          </div>
          )}

          {/* Tags — this board's own labels for its work: a set rather than a choice, so there
              is no None to protect and an item with no tags simply has none. A tab of their own
              because the list is read on its own, and it grows one entry at a time. */}
          {!portfolio && (
          <div
            role="tabpanel"
            id="board-settings-panel-tags"
            aria-labelledby="board-settings-tab-tags"
            hidden={activeTab !== 'tags'}
            className="space-y-5"
          >
            <div>
              <div className={label}>Tags</div>
              <p className="mb-1.5 text-meta text-slate-600">
                This board’s own labels for its work. A card can carry several; only a filter reads them.
              </p>
              <div className="space-y-1.5">
                {tags.length === 0 && <p className="text-body text-slate-600">No tags yet.</p>}
                {tags.map((t) =>
                  editingTagId === t.id ? (
                    // Editing a tag is one act like editing a type: the row holds local state
                    // and commits colour, icon and name together on Save — until then, nothing
                    // about the tag has changed anywhere it is read.
                    <div key={t.id} className={cn(row, 'gap-1')}>
                      <VocabularyAppearancePicker
                        color={editTagColor}
                        icon={editTagIcon}
                        label={`${editTagName.trim() || t.name} tag`}
                        onChangeColor={setEditTagColor}
                        onChangeIcon={setEditTagIcon}
                      />
                      <input
                        value={editTagName}
                        onChange={(e) => setEditTagName(e.target.value)}
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            saveTagEdit(t.id)
                          }
                          if (e.key === 'Escape') setEditingTagId(null)
                        }}
                        aria-label={`${t.name} name`}
                        className="min-w-0 flex-1 rounded border border-indigo-300 px-1.5 py-1 text-body outline-none focus:ring-2 focus:ring-indigo-400"
                      />
                      <button
                        onClick={() => saveTagEdit(t.id)}
                        disabled={!editTagName.trim()}
                        className="shrink-0 rounded bg-solid-emerald-600 px-1.5 py-1 text-body font-medium text-white disabled:opacity-40"
                        title="Save this tag"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingTagId(null)}
                        className="shrink-0 rounded border border-slate-200 px-1.5 py-1 text-body font-medium text-slate-600 hover:border-slate-300"
                        title="Cancel"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div key={t.id} className={cn(row, 'group gap-1.5')}>
                      <span className="flex min-w-0 flex-1 items-center gap-1.5">
                        <VocabularyMark icon={t.icon} color={t.color} size={14} swatch="tag" />
                        <span className="min-w-0 flex-1 truncate text-slate-700">{t.name}</span>
                      </span>
                      {itemsCarryingTag(items, t.id) > 0 && (
                        <span className="shrink-0 text-meta text-slate-600">
                          {itemsCarryingTag(items, t.id)} item{itemsCarryingTag(items, t.id) === 1 ? '' : 's'}
                        </span>
                      )}
                      <button
                        onClick={() => {
                          setEditingTagId(t.id)
                          setEditTagName(t.name)
                          setEditTagColor(t.color)
                          setEditTagIcon(t.icon)
                        }}
                        className="shrink-0 rounded p-1 text-slate-600 transition hover:bg-slate-100 hover:text-slate-700"
                        title={`Edit ${t.name}`}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => deleteTag(t.id, t.name, itemsCarryingTag(items, t.id))}
                        className="shrink-0 rounded p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        title={`Remove ${t.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ),
                )}
              </div>
              {creatingTag ? (
                <div className="mt-2 flex items-center gap-1">
                  <VocabularyAppearancePicker
                    color={newTagColor}
                    icon={newTagIcon}
                    label="New tag"
                    onChangeColor={setNewTagColor}
                    onChangeIcon={setNewTagIcon}
                  />
                  <input
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addTagToBoard()
                      }
                      if (e.key === 'Escape') cancelTag()
                    }}
                    placeholder="Define a new tag…"
                    className="min-w-0 flex-1 rounded border border-slate-200 px-2 py-1.5 text-body outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  <button
                    disabled={!newTagName.trim()}
                    onClick={addTagToBoard}
                    className="flex shrink-0 items-center gap-1 rounded bg-solid-slate-800 px-2 py-1.5 text-body font-medium text-white disabled:opacity-40"
                    title="Create this tag for this board"
                  >
                    <Plus size={13} /> Add tag
                  </button>
                  <button
                    onClick={cancelTag}
                    className="shrink-0 rounded border border-slate-200 px-1.5 py-1.5 text-body font-medium text-slate-600 hover:border-slate-300"
                    title="Cancel"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="mt-2">
                  <button
                    onClick={() => setCreatingTag(true)}
                    className="flex shrink-0 items-center gap-1 rounded border border-slate-200 px-2 py-1.5 text-body font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                    title="Create a new tag for this board"
                  >
                    <Plus size={13} /> New tag
                  </button>
                </div>
              )}
            </div>
          </div>
          )}

          {/* Linked workflows (program boards) */}
          {isProgram && (
            <div
              role="tabpanel"
              id="board-settings-panel-boards"
              aria-labelledby="board-settings-tab-boards"
              hidden={activeTab !== 'boards'}
              className="space-y-5"
            >
              <div className={label}>Linked workflows</div>
              <div className="space-y-1.5">
                {linkedEntries.map(({ board: source, flow }) => (
                  <label
                    key={`${source.id}:${flow.id}`}
                    data-settings-workflow={flow.id}
                    className={cn(row, 'cursor-pointer')}
                  >
                    <input
                      type="checkbox"
                      checked
                      onChange={() => removeLinkedWorkflow(board.id, source.id, flow.id)}
                    />
                    <span className="flex-1 truncate text-slate-700">{source.name}</span>
                    {source.archived && (
                      <span className="shrink-0 rounded bg-slate-200 px-1 py-px text-meta font-semibold uppercase tracking-wide text-slate-600">
                        archived
                      </span>
                    )}
                    <span className="shrink-0 text-meta text-slate-600">
                      {flowLabel(flow)}
                    </span>
                    <span className="shrink-0 text-meta uppercase tracking-wide text-slate-600">
                      {BAND_STYLES[source.band]?.label ?? '—'}
                    </span>
                  </label>
                ))}
                {candidates.map(({ board: source, flow }) => (
                  <label
                    key={`${source.id}:${flow.id}`}
                    data-settings-workflow={flow.id}
                    className={cn(row, 'cursor-pointer opacity-70')}
                  >
                    <input
                      type="checkbox"
                      checked={false}
                      onChange={() => addLinkedWorkflow(board.id, source.id, flow.id)}
                    />
                    <span className="flex-1 truncate text-slate-700">{source.name}</span>
                    <span className="shrink-0 text-meta text-slate-600">
                      {flowLabel(flow)}
                    </span>
                    <span className="shrink-0 text-meta uppercase tracking-wide text-slate-600">
                      {BAND_STYLES[source.band]?.label ?? '—'}
                    </span>
                  </label>
                ))}
                {linkedEntries.length === 0 && candidates.length === 0 && (
                  <p className="text-body text-slate-600">No workflows to link.</p>
                )}
              </div>
              <p className="mt-1 flex items-center gap-1 text-meta text-slate-600">
                <Target size={12} /> Team initiatives or cards workflows, or another coordination board’s
                initiatives workflow, at any depth. A board cannot sit under its own descendant.
              </p>
            </div>
          )}

          {signedIn && may('board.access') && (
            <div
              role="tabpanel"
              id="board-settings-panel-access"
              aria-labelledby="board-settings-tab-access"
              hidden={activeTab !== 'access'}
              className="space-y-5"
            >
              <BoardAccessPanel boardId={board.id} />
            </div>
          )}

          {/* Export is a read of this board, not a setting: it gets its own tab because it is
              rarely used, and leaves the board's working toolbar for reading the board. */}
          {!isAggregatingBoard && (
            <div
              role="tabpanel"
              id="board-settings-panel-export"
              aria-labelledby="board-settings-tab-export"
              hidden={activeTab !== 'export'}
              className="space-y-5"
            >
              <div>
                <div className={label}>Export</div>
                <p className="mb-2 text-meta text-slate-600">
                  Download this board’s cards as a CSV table.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-board-export
                    onClick={exportCsv}
                    className="flex shrink-0 items-center gap-1 rounded border border-slate-200 px-2 py-1.5 text-body font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                  >
                    <Download size={15} /> Export CSV
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4">
          <button
            type="button"
            onClick={close}
            className="rounded-md bg-solid-indigo-600 px-3 py-1.5 text-body font-semibold text-white shadow-sm transition hover:bg-solid-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
