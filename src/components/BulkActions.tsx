import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Archive, ArchiveX, ArrowRight, CalendarClock, CalendarDays, Check, CheckSquare, ChevronDown, Flag, MoreHorizontal, Shapes, Tag, Trash2, TriangleAlert, X } from 'lucide-react'
import { boardTags, canSetParent, cardTypes, defaultDropLane, isInitiativeItem, NONE_TYPE_ID, parentRefusal, type ParentRefusal } from '@/domain/board'
import { isComplete, descendants, type Graph } from '@/domain/derive'
import { effectiveStage, lanePath, leafLanes } from '@/domain/lanes'
import { heldByOther, usePresence } from '@/lib/presence'
import { useStore } from '@/store'
import { cardsFlows, flowTitle } from '@/domain/flows'
import { commitTargets } from '@/domain/commit'
import { filingConfirm, filingWord, type FilingKind } from '@/lib/filing'
import { targetWindowReversed } from '@/domain/dates'
import { chipColors } from '@/lib/colors'
import { PRIORITY_META, PRIORITY_ORDER, type Priority } from './PriorityBadge'
import { PersonPicker } from './PersonPicker'
import { closeThen, Sheet } from './Sheet'
import { VocabularyMark } from './TypeIcon'
import { cn } from '@/lib/utils'
import { useHandheld } from '@/lib/viewport'

/*
 * The bar is a floating panel like the card menu and the palette — white, slate-bordered, one
 * shadow — so it reads as part of the app rather than as a system chrome. Its words are `body`,
 * not `meta`: it is a row of full sentences beside their controls, and a label you have to lean
 * in to read is a control you cannot use.
 */
const BAR_CLS =
  'fixed bottom-[calc(1rem+var(--bottom-chrome))] left-1/2 z-40 flex max-h-[calc(100vh-var(--bottom-chrome)-2rem)] w-[min(95vw,86rem)] -translate-x-1/2 flex-col gap-2 overflow-y-auto rounded-xl border border-slate-200 bg-surface px-3 py-2 text-body text-slate-700 shadow-2xl'
/**
 * A handheld screen's bar: one row above the view bar, clear of the screen's edges — across a
 * phone, and no wider than it needs on a phone turned on its side.
 */
const COMPACT_BAR_CLS =
  'fixed bottom-[calc(0.5rem+var(--bottom-chrome))] left-[calc(0.5rem+var(--safe-left))] right-[calc(0.5rem+var(--safe-right))] z-40 mx-auto flex max-w-lg items-center gap-2 rounded-xl border border-slate-200 bg-surface py-1.5 pl-3 pr-1.5 text-body text-slate-700 shadow-2xl'
const SELECT_CLS =
  'w-full min-w-0 rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-body text-slate-800 outline-none transition hover:border-slate-300 focus:ring-2 focus:ring-indigo-400 pointer-coarse:min-h-11'
const PRIMARY_CLS =
  'tap rounded-md bg-solid-indigo-600 px-2 py-1 font-medium text-white transition hover:bg-solid-indigo-500 disabled:pointer-events-none disabled:opacity-40'
const SECONDARY_CLS =
  'tap flex items-center gap-1 rounded-md border border-slate-200 bg-surface px-2 py-1 font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900'
const GHOST_CLS =
  'tap flex items-center gap-1 rounded-md px-2 py-1 font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900'
const DANGER_CLS =
  'tap flex items-center gap-1 rounded-md border border-rose-200 bg-surface px-2 py-1 font-medium text-rose-600 transition hover:bg-rose-50'
const TRIAGE_TRIGGER_CLS =
  'tap inline-flex w-full min-w-0 items-center gap-1.5 rounded-md border border-slate-200 bg-surface px-2 py-1 text-body text-slate-700 outline-none transition hover:border-slate-300 hover:bg-slate-50 focus:ring-2 focus:ring-indigo-400 disabled:pointer-events-none disabled:opacity-40 pointer-coarse:min-h-11'
const PRIORITY_CHIP: Record<Priority, string> = {
  urgent: 'bg-rose-50 text-rose-700 ring-rose-200',
  high: 'bg-amber-50 text-amber-800 ring-amber-200',
  medium: 'bg-sky-50 text-sky-700 ring-sky-200',
  low: 'bg-slate-100 text-slate-700 ring-slate-200',
}

interface TriageOption {
  key: string
  label: ReactNode
  leading?: ReactNode
  checked?: boolean
  disabled?: boolean
  danger?: boolean
  dividerBefore?: boolean
  onSelect: () => void
}

/**
 * A compact bulk-bar menu with a fixed, viewport-aware list.
 *
 * The trigger summarises the selection with the same icon or colour its menu rows use; the menu
 * opens above the bottom-fixed bar when there is more room there than below.
 */
function TriageSelect({
  ariaLabel,
  title,
  summary,
  options,
  disabled = false,
  width = 230,
}: {
  ariaLabel: string
  title?: string
  summary: ReactNode
  options: TriageOption[]
  disabled?: boolean
  width?: number
}) {
  const [open, setOpen] = useState(false)
  const [place, setPlace] = useState<{ left: number; top?: number; bottom?: number; width: number; maxHeight: number } | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  const locate = () => {
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const actualWidth = Math.min(width, window.innerWidth - 16)
    const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - actualWidth - 8))
    const below = window.innerHeight - rect.bottom - 8
    const above = rect.top - 8
    const upward = above >= 120 && (below < 190 || above >= below)
    const room = Math.max(80, Math.min(280, upward ? above : below))
    setPlace(
      upward
        ? { left, bottom: window.innerHeight - rect.top + 4, width: actualWidth, maxHeight: room }
        : { left, top: rect.bottom + 4, width: actualWidth, maxHeight: room },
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
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', key, true)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => {
      document.removeEventListener('mousedown', away)
      document.removeEventListener('keydown', key, true)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [open])

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        title={title}
        onClick={() => {
          if (open) {
            setOpen(false)
            return
          }
          locate()
          setOpen(true)
        }}
        className={TRIAGE_TRIGGER_CLS}
      >
        <span className="min-w-0 flex-1 truncate text-left">{summary}</span>
        <ChevronDown size={12} className={cn('shrink-0 text-slate-400 transition', open && 'rotate-180')} />
      </button>
      {open &&
        place &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="listbox"
            aria-label={ariaLabel}
            data-bulk-menu
            style={{
              position: 'fixed',
              left: place.left,
              ...(place.bottom === undefined ? { top: place.top } : { bottom: place.bottom }),
              width: place.width,
              maxHeight: place.maxHeight,
            }}
            className="z-[70] overflow-y-auto rounded-lg border border-slate-300 bg-surface py-1 shadow-xl"
          >
            {options.map((option) => (
              <div key={option.key}>
                {option.dividerBefore && <div className="my-1 h-px bg-slate-100" />}
                <button
                  type="button"
                  role="option"
                  aria-selected={option.checked ?? false}
                  disabled={option.disabled}
                  data-triage-option={option.key}
                  onClick={() => {
                    setOpen(false)
                    option.onSelect()
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta transition pointer-coarse:min-h-11',
                    option.disabled
                      ? 'cursor-default opacity-40'
                      : option.danger
                        ? 'text-rose-700 hover:bg-rose-50'
                        : 'text-slate-700 hover:bg-slate-50',
                  )}
                >
                  {option.leading && <span className="flex shrink-0 items-center">{option.leading}</span>}
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {option.checked && <Check size={12} className="shrink-0 text-indigo-600" />}
                </button>
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  )
}

/** One labelled field inside a bulk-bar group. */
function BulkField({
  label,
  icon,
  field,
  className,
  children,
}: {
  label: string
  icon?: ReactNode
  field?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div data-bulk-field={field} className={cn('flex min-w-0 flex-col gap-1', className)}>
      <span className="flex items-center gap-1 text-micro font-semibold uppercase tracking-wide text-slate-500">
        {icon}
        {label}
      </span>
      {children}
    </div>
  )
}

/** A named cluster of related bulk actions, so the bar reads as groups rather than one row. */
function BulkGroup({
  title,
  className,
  children,
}: {
  title: string
  className?: string
  children: ReactNode
}) {
  return (
    <section
      data-bulk-group={title.toLowerCase()}
      className={cn('flex min-w-0 flex-col gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/60 p-2', className)}
    >
      <h3 className="text-micro font-bold uppercase tracking-wide text-slate-500">{title}</h3>
      {children}
    </section>
  )
}

/** What a refused roll-up says, in the reason the shared rule returned. */
const PARENT_REFUSAL: Record<ParentRefusal, string> = {
  missing: 'Nothing changed: that initiative is no longer available.',
  archived: 'Nothing changed: filed-away work cannot be a parent.',
  discovery: 'Nothing changed: discovery options have no parent until committed.',
  serves_objective: 'Nothing changed: a mapped initiative has to stay top-level.',
  self: 'Nothing changed: an item cannot be its own parent.',
  not_initiative: 'Nothing changed: a parent must be an initiative.',
  cycle: 'Nothing changed: that initiative is below one of the selection.',
}

/**
 * The multi-select sub-menu: a floating bulk-action bar shown while cards are
 * shift-selected. Move to a lane, change type, assign, archive or delete them
 * all at once.
 */
export function BulkActions() {
  const multiSelect = useStore((s) => s.multiSelect)
  const currentBoardId = useStore((s) => s.boardId)
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  const users = useStore((s) => s.users)
  const issueTypes = useStore((s) => s.issueTypes)
  const moveCardsToLane = useStore((s) => s.moveCardsToLane)
  const moveCardsToBoard = useStore((s) => s.moveCardsToBoard)
  const commitOption = useStore((s) => s.commitOption)
  const commitOptions = useStore((s) => s.commitOptions)
  const openCommitPicker = useStore((s) => s.openCommitPicker)
  const openCommitPickerFor = useStore((s) => s.openCommitPickerFor)
  const boards = useStore((s) => s.boards)
  const setItemsType = useStore((s) => s.setItemsType)
  const setItemsPriority = useStore((s) => s.setItemsPriority)
  const addItemsTag = useStore((s) => s.addItemsTag)
  const clearItemsTags = useStore((s) => s.clearItemsTags)
  const setItemsTargetStart = useStore((s) => s.setItemsTargetStart)
  const setItemsTargetEnd = useStore((s) => s.setItemsTargetEnd)
  const setItemsDueDate = useStore((s) => s.setItemsDueDate)
  const items = useStore((s) => s.items)
  const objectives = useStore((s) => s.objectives)
  // An initiative is never retyped, so the control is not offered for a selection that
  // contains one.
  const selectionHasInitiative = multiSelect.some((id) => isInitiativeItem(items.find((i) => i.id === id), issueTypes))
  const addItemsAssignee = useStore((s) => s.addItemsAssignee)
  const clearItemsAssignees = useStore((s) => s.clearItemsAssignees)
  const archiveItems = useStore((s) => s.archiveItems)
  const deleteItems = useStore((s) => s.deleteItems)
  const askConfirm = useStore((s) => s.askConfirm)
  const clearMultiSelect = useStore((s) => s.clearMultiSelect)

  const setParents = useStore((s) => s.setParents)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)

  const [targetBoard, setTargetBoard] = useState('')
  const [parentTarget, setParentTarget] = useState('')
  const [parentRefused, setParentRefused] = useState<ParentRefusal | null>(null)
  const [targetStart, setTargetStart] = useState('')
  const [targetEnd, setTargetEnd] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [dateRefusal, setDateRefusal] = useState<string | undefined>(undefined)

  // A refusal is about the selection it was judged against, so it does not outlive it.
  useEffect(() => {
    setParentRefused(null)
    setTargetStart('')
    setTargetEnd('')
    setDueDate('')
    setDateRefusal(undefined)
  }, [multiSelect])

  // A handheld screen — narrow, or a phone on its side — has no room for the whole bar.
  const compact = useHandheld()
  const [sheetOpen, setSheetOpen] = useState(false)
  // The sheet belongs to this selection: one that ends closes it, and the next starts closed.
  useEffect(() => {
    if (multiSelect.length === 0) setSheetOpen(false)
  }, [multiSelect.length])

  const locks = usePresence((state) => state.locks)

  if (multiSelect.length === 0) return null

  // The selection's board is the one it is drawn on, or the source board behind a linked band.
  const placedOn = (id: string) => multiSelect.every((itemId) => placements.some((p) => p.itemId === itemId && p.boardId === id))
  const boardId = placedOn(currentBoardId) ? currentBoardId : boards.find((b) => placedOn(b.id))?.id ?? currentBoardId
  const selectionPlaces = multiSelect.map((id) => {
    const placement = placements.find((p) => p.itemId === id && p.boardId === boardId)
    const lane = placement ? lanes.find((l) => l.id === placement.laneId) : undefined
    const flow = lane ? flows.find((f) => f.id === lane.flowId) : undefined
    return { lane, flow, stage: lane ? effectiveStage(lanes, lane.id) : undefined }
  })
  const discoverySelection =
    multiSelect.length > 0 && selectionPlaces.every((entry) => entry.flow?.kind === 'discovery')
  // A delivery send needs every selected option at the gate; a mixed discovery selection can
  // move within discovery but cannot half-cross into delivery.
  const readySelection =
    discoverySelection && selectionPlaces.every((entry) => entry.stage === 'readyToCommit')
  const discoveryFlowId = discoverySelection ? selectionPlaces[0]?.flow?.id : undefined
  const leaves = discoveryFlowId
    ? leafLanes(lanes, discoveryFlowId)
    : cardsFlows(flows, boardId).flatMap((flow) => leafLanes(lanes, flow.id))
  const sendTargets = readySelection
    ? commitTargets(flows, boards.find((board) => board.id === boardId))
    : []
  // The boards this one can hand work to, each labelled with the cell it would land in — the
  // destination is not a mystery to be discovered after the move.
  const elsewhere = boards
    .filter((b) => b.id !== boardId)
    .map((b) => ({ board: b, lane: defaultDropLane(b, flows, lanes, b.id) }))
  const types = cardTypes(issueTypes)
  const tags = boardTags(boards.find((b) => b.id === boardId))
  const count = multiSelect.length
  // One act, three words: finished delivery work is archived, unfinished delivery work is
  // cancelled, and a discovery option is discarded. Each card in the selection is judged by its
  // own state, so a mixed selection reads by its unfinished work rather than promising an archive
  // it would not deliver.
  const completion = multiSelect.map((id) => isComplete(id, { items, edges, links, placements, lanes }))
  const allComplete = count > 0 && completion.every(Boolean)
  const someComplete = completion.some(Boolean)
  const fileKind: FilingKind = discoverySelection ? 'discard' : allComplete ? 'archive' : 'cancel'
  const fileWord = filingWord(fileKind)
  const selectedItems = items.filter((item) => multiSelect.includes(item.id))
  const sharedTypeId =
    selectedItems.length > 0 && selectedItems.every((item) => item.typeId === selectedItems[0].typeId)
      ? selectedItems[0].typeId
      : undefined
  const sharedType = types.find((type) => type.id === sharedTypeId)
  const priorityValues = new Set(selectedItems.map((item) => item.priority ?? 'none'))
  const sharedPriority: Priority | 'none' | undefined =
    priorityValues.size === 1 ? (selectedItems[0]?.priority ?? 'none') : undefined
  const commonTags = tags.filter(
    (tag) => selectedItems.length > 0 && selectedItems.every((item) => (item.tagIds ?? []).includes(tag.id)),
  )
  const selectionHasAnyTag = selectedItems.some((item) => (item.tagIds ?? []).length > 0)

  // The initiatives that could take every one of them: the list the drawer's parent control
  // offers for one item, narrowed to what the whole selection accepts — so a choice that is
  // offered is a choice the store takes.
  const graph: Graph = { items, edges, links, placements, lanes }
  const below = new Set<string>()
  for (const id of multiSelect) {
    for (const child of descendants(id, graph)) {
      if (!multiSelect.includes(child)) below.add(child)
    }
  }
  const requestArchive = () => {
    if (below.size === 0 && fileKind === 'archive') {
      archiveItems(multiSelect)
      return
    }
    askConfirm(
      filingConfirm({
        kind: fileKind,
        count,
        below: below.size,
        mixed: someComplete,
        onConfirm: (note) => archiveItems(multiSelect, note),
      }),
    )
  }
  // Why the selection cannot roll up at all — a mapped initiative is the common case, and it is
  // about the child rather than the candidate. Naming it is better than showing an empty list.
  const parentBlock = multiSelect
    .map((id) => ({ item: items.find((i) => i.id === id), reason: parentRefusal(id, null, graph, issueTypes) }))
    .find((entry) => entry.reason)
  const blockedObjective =
    parentBlock?.reason === 'serves_objective'
      ? objectives.find((o) =>
          edges.some((e) => e.kind === 'attribution' && e.to === parentBlock.item?.id && e.from === o.id),
        )
      : undefined

  const parentCandidates = items.filter(
    (i) => isInitiativeItem(i, issueTypes) && multiSelect.every((id) => canSetParent(id, i.id, graph, issueTypes)),
  )

  const applyTargetStart = (value: string) => {
    setTargetStart(value)
    if (!value) {
      setItemsTargetStart(multiSelect, undefined)
      setDateRefusal(undefined)
      return
    }
    if (setItemsTargetStart(multiSelect, value)) {
      setDateRefusal(undefined)
      return
    }
    const conflicts = selectedItems.filter((item) => targetWindowReversed(value, item.targetEndDate)).length
    setDateRefusal(
      conflicts > 0
        ? `Target start can’t be after target end on ${conflicts} selected card${conflicts === 1 ? '' : 's'}. Clear or move ${conflicts === 1 ? 'its' : 'their'} target end first.`
        : 'Target start could not be saved. Enter a real calendar day.',
    )
  }
  const applyTargetEnd = (value: string) => {
    setTargetEnd(value)
    if (!value) {
      setItemsTargetEnd(multiSelect, undefined)
      setDateRefusal(undefined)
      return
    }
    if (setItemsTargetEnd(multiSelect, value)) {
      setDateRefusal(undefined)
      return
    }
    const conflicts = selectedItems.filter((item) => targetWindowReversed(item.targetStartDate, value)).length
    setDateRefusal(
      conflicts > 0
        ? `Target end can’t be before target start on ${conflicts} selected card${conflicts === 1 ? '' : 's'}. Clear or move ${conflicts === 1 ? 'its' : 'their'} target start first.`
        : 'Target end could not be saved. Enter a real calendar day.',
    )
  }

  const applyParent = () => {
    if (!parentTarget) return
    // The whole selection is judged before anything is written, so a refusal changes nothing —
    // and says why, in the reason the shared rule returned.
    const applied = setParents(multiSelect, parentTarget)
    if (applied) {
      setParentTarget('')
      setParentRefused(null)
      return
    }
    setParentRefused(
      multiSelect.map((id) => parentRefusal(id, parentTarget, graph, issueTypes)).find((reason) => reason) ?? 'missing',
    )
  }

  // One held card refuses the whole selection: a bulk action that half-applied would be a worse
  // answer than one that said why it did not run.
  const held = multiSelect.map((id) => heldByOther(locks, id)).find(Boolean)

  const countLabel = (
    <span className="flex items-center gap-1.5 font-semibold text-slate-800">
      <CheckSquare size={15} className="shrink-0 text-indigo-600" /> {count} selected
    </span>
  )
  const heldNotice = held && (
    <span className="max-w-[280px] truncate text-meta text-amber-900" title="Moving is still allowed; changing what these cards say is not">
      {held.holderName} has one of these open — it can still be moved
    </span>
  )

  const sendSelected = () => {
    if (!readySelection || sendTargets.length === 0) return
    if (sendTargets.length === 1) {
      if (count === 1) commitOption(multiSelect[0], boardId, sendTargets[0].id)
      else commitOptions(multiSelect, boardId, sendTargets[0].id)
      return
    }
    if (count === 1) openCommitPicker(multiSelect[0], boardId)
    else openCommitPickerFor(multiSelect, boardId)
  }

  const moveFields = (
    <>
      <BulkField label="Lane" field="lane" className="min-w-[8rem] flex-1">
        <select
          value=""
          onChange={(e) => e.target.value && moveCardsToLane(multiSelect, e.target.value, undefined, boardId)}
          className={SELECT_CLS}
          aria-label="Move to lane"
          title={discoverySelection ? 'Move every selected option to a discovery cell' : 'Move every selected card to a lane'}
        >
          <option value="">lane…</option>
          {/* Discovery moves stay in its own flow; delivery's several cards flows group their
              same-named columns by flow rather than leaving a name that appears twice. */}
          {discoverySelection
            ? leaves.map((l) => (
                <option key={l.id} value={l.id}>
                  {lanePath(lanes, l.id).join(' / ')}
                </option>
              ))
            : cardsFlows(flows, boardId).length > 1
              ? cardsFlows(flows, boardId).map((flow) => (
                  <optgroup key={flow.id} label={flow.name}>
                    {leafLanes(lanes, flow.id).map((l) => (
                      <option key={l.id} value={l.id}>
                        {lanePath(lanes, l.id).join(' / ')}
                      </option>
                    ))}
                  </optgroup>
                ))
              : leaves.map((l) => (
                  <option key={l.id} value={l.id}>
                    {lanePath(lanes, l.id).join(' / ')}
                  </option>
                ))}
        </select>
      </BulkField>

      {/* Ready to commit options can cross the commitment gate together, into one delivery flow. */}
      {readySelection && sendTargets.length > 0 && (
        <BulkField label="Delivery" field="delivery" className="min-w-[10rem] flex-1">
          <button
            type="button"
            data-bulk-send-to-delivery
            onClick={sendSelected}
            title={
              sendTargets.length === 1
                ? `Send ${count === 1 ? 'this option' : `these ${count} options`} to ${flowTitle(sendTargets[0])}`
                : `Send ${count === 1 ? 'this option' : `these ${count} options`} to a delivery flow`
            }
            className={cn(PRIMARY_CLS, 'flex w-full items-center justify-center gap-1.5')}
          >
            Send to Delivery <ArrowRight size={14} aria-hidden />
          </button>
        </BulkField>
      )}

      {/* Handing work to another board, which is a different act from moving it within this
          one: the cards leave, and where they land is that board's own answer. Discovery options
          stay on their own board; they cross only through the commitment gate above. */}
      {!discoverySelection && elsewhere.length > 0 && (
        <BulkField label="Board" field="board" className="min-w-[12rem] flex-1">
          <span className="flex min-w-0 items-center gap-1">
            <select
              value={targetBoard}
              onChange={(e) => setTargetBoard(e.target.value)}
              className={cn(SELECT_CLS, 'flex-1')}
              aria-label="Move to board"
              title="Move the selected cards to another board's landing cell"
            >
              <option value="">board…</option>
              {elsewhere.map(({ board, lane }) => (
                <option key={board.id} value={board.id}>
                  {board.name}
                  {lane ? ` → ${lanePath(lanes, lane.id).join(' / ')}` : ' → no cell'}
                </option>
              ))}
            </select>
            <button
              disabled={!targetBoard}
              onClick={() => {
                moveCardsToBoard(multiSelect, targetBoard, boardId)
                setTargetBoard('')
              }}
              className={PRIMARY_CLS}
            >
              Move
            </button>
          </span>
        </BulkField>
      )}
    </>
  )

  const triageFields = (
    <>
      {!selectionHasInitiative && (
        <BulkField label="Type" icon={<Shapes size={12} className="text-slate-400" aria-hidden />} field="type">
          <TriageSelect
            ariaLabel="Set type for selected cards"
            title="Change the type of every selected card"
            summary={
              sharedType ? (
                <span className="flex min-w-0 items-center gap-1.5">
                  {sharedType.id !== NONE_TYPE_ID && (
                    <VocabularyMark icon={sharedType.icon} fallback="card" color={sharedType.color} size={12} swatch="type" />
                  )}
                  <span className="truncate">{sharedType.name}</span>
                </span>
              ) : (
                <span className="text-slate-500">type…</span>
              )
            }
            options={types.map((type) => {
              const tint = chipColors(type.color)
              return {
                key: type.id,
                label: type.name,
                leading:
                  type.id === NONE_TYPE_ID ? (
                    <span className="h-3 w-3 shrink-0" aria-hidden />
                  ) : (
                    <span className="flex items-center gap-1">
                      <VocabularyMark
                        icon={type.icon}
                        fallback="card"
                        color={type.color}
                        size={12}
                        dotColor={tint.background}
                        dotStyle={{ boxShadow: `inset 0 0 0 1px ${tint.color}` }}
                        swatch="type"
                      />
                    </span>
                  ),
                checked: sharedTypeId === type.id,
                onSelect: () => setItemsType(multiSelect, type.id),
              }
            })}
          />
        </BulkField>
      )}

      <BulkField label="Priority" icon={<Flag size={12} className="text-slate-400" aria-hidden />} field="priority">
        <TriageSelect
          ariaLabel="Set priority for selected cards"
          title="Set priority for every selected item"
          disabled={Boolean(held)}
          summary={
            sharedPriority === undefined ? (
              <span className="text-slate-500">priority…</span>
            ) : sharedPriority === 'none' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-1.5 py-px text-micro font-semibold text-slate-600 ring-1 ring-slate-200">
                None
              </span>
            ) : (
              (() => {
                const meta = PRIORITY_META[sharedPriority]
                const Icon = meta.icon
                return (
                  <span className={cn('inline-flex items-center gap-1 rounded-full px-1.5 py-px text-micro font-semibold ring-1', PRIORITY_CHIP[sharedPriority])}>
                    <Icon size={11} className={meta.dot} aria-hidden /> {meta.label}
                  </span>
                )
              })()
            )
          }
          options={[
            ...PRIORITY_ORDER.map((priority) => {
              const meta = PRIORITY_META[priority]
              const Icon = meta.icon
              return {
                key: priority,
                label: (
                  <span className={cn('inline-flex items-center gap-1 rounded-full px-1.5 py-px text-micro font-semibold ring-1', PRIORITY_CHIP[priority])}>
                    {meta.label}
                  </span>
                ),
                leading: (
                  <span data-priority-icon className={cn('grid h-5 w-5 place-items-center rounded-md', PRIORITY_CHIP[priority])}>
                    <Icon size={12} className={meta.dot} aria-hidden />
                  </span>
                ),
                checked: sharedPriority === priority,
                onSelect: () => setItemsPriority(multiSelect, priority),
              }
            }),
            {
              key: 'none',
              label: 'None',
              leading: <span className="h-5 w-5 shrink-0" aria-hidden />,
              checked: sharedPriority === 'none',
              dividerBefore: true,
              onSelect: () => setItemsPriority(multiSelect, undefined),
            },
          ]}
        />
      </BulkField>

      <BulkField label="Tags" icon={<Tag size={12} className="text-slate-400" aria-hidden />} field="tags">
        <TriageSelect
          ariaLabel="Add a tag to selected cards"
          title={tags.length === 0 ? 'This board has no tags yet' : 'Add a tag to every selected item'}
          disabled={Boolean(held) || tags.length === 0}
          summary={
            commonTags.length > 0 ? (
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="flex shrink-0 items-center gap-0.5">
                  {commonTags.slice(0, 2).map((tag) => (
                    <VocabularyMark
                      key={tag.id}
                      icon={tag.icon}
                      color={tag.color}
                      size={11}
                      dotClassName="h-2.5 w-2.5 ring-1 ring-surface"
                      dotColor={chipColors(tag.color).color}
                      swatch="tag"
                    />
                  ))}
                </span>
                <span className="truncate">{commonTags.length === 1 ? commonTags[0].name : `${commonTags.length} tags`}</span>
              </span>
            ) : (
              <span className="text-slate-500">{tags.length === 0 ? 'no tags' : 'tag…'}</span>
            )
          }
          options={[
            ...tags.map((tag) => {
              const tint = chipColors(tag.color)
              const onAll = commonTags.some((common) => common.id === tag.id)
              return {
                key: tag.id,
                label: tag.name,
                leading: (
                  <span className="flex items-center gap-1">
                    <VocabularyMark
                      icon={tag.icon}
                      color={tag.color}
                      size={12}
                      dotColor={tint.background}
                      dotStyle={{ boxShadow: `inset 0 0 0 1px ${tint.color}` }}
                      swatch="tag"
                    />
                  </span>
                ),
                checked: onAll,
                onSelect: () => addItemsTag(boardId, multiSelect, tag.id),
              }
            }),
            {
              key: 'clear',
              label: 'Clear tags',
              leading: <X size={12} aria-hidden />,
              danger: true,
              dividerBefore: true,
              disabled: !selectionHasAnyTag,
              onSelect: () => clearItemsTags(multiSelect),
            },
          ]}
        />
      </BulkField>

      <BulkField
        label="Due"
        icon={<CalendarClock size={12} className="text-slate-400" aria-hidden />}
        field="due"
        className={selectionHasInitiative ? 'col-span-2' : undefined}
      >
        <input
          type="date"
          value={dueDate}
          disabled={Boolean(held)}
          onChange={(e) => {
            const value = e.target.value
            setDueDate(value)
            setItemsDueDate(multiSelect, value || undefined)
          }}
          aria-label="Due date for selected cards"
          title="Set the promised day for every selected item"
          className={cn(
            SELECT_CLS,
            'min-w-0 px-1 text-meta',
            dueDate && 'border-rose-300 bg-rose-50 text-rose-900',
          )}
        />
      </BulkField>

      <BulkField
        label="Target dates"
        icon={<CalendarDays size={12} className="text-slate-400" aria-hidden />}
        field="target-dates"
        className="col-span-2"
      >
        <span className="flex w-full min-w-0 items-center gap-1">
          <input
            type="date"
            value={targetStart}
            disabled={Boolean(held)}
            onChange={(e) => applyTargetStart(e.target.value)}
            aria-label="Target start for selected cards"
            title="Set target start for every selected item"
            className={cn(
              SELECT_CLS,
              'min-w-0 flex-1 px-1 text-meta',
              targetStart && 'border-indigo-300 bg-indigo-50 text-indigo-900',
            )}
          />
          <span aria-hidden className="text-slate-400">→</span>
          <input
            type="date"
            value={targetEnd}
            disabled={Boolean(held)}
            onChange={(e) => applyTargetEnd(e.target.value)}
            aria-label="Target end for selected cards"
            title="Set target end for every selected item"
            className={cn(
              SELECT_CLS,
              'min-w-0 flex-1 px-1 text-meta',
              targetEnd && 'border-indigo-300 bg-indigo-50 text-indigo-900',
            )}
          />
        </span>
        {dateRefusal && (
          <span role="status" data-date-error className="text-micro font-medium leading-snug text-rose-700">
            {dateRefusal}
          </span>
        )}
      </BulkField>
    </>
  )

  const organizeFields = (
    <>
      {/* Hierarchy is not retyping: an initiative can be a child of another, so this control
          is offered for every delivery selection, initiatives included. Discovery options do not
          roll up; they are organized by type and tags until committed. */}
      {!discoverySelection && (parentBlock ? (
        <span role="status" className="flex items-start gap-1.5 rounded-md bg-indigo-50 px-2 py-1 text-meta font-medium text-indigo-900">
          <TriangleAlert size={13} className="mt-0.5 shrink-0" />
          {parentBlock.reason === 'serves_objective'
            ? `${parentBlock.item?.title ?? 'One item'} serves ${blockedObjective?.title ?? 'an objective'}; clear its objective before rolling it up.`
            : parentBlock.reason === 'discovery'
              ? `${parentBlock.item?.title ?? 'One discovery option'} has no parent until it is committed.`
              : `${parentBlock.item?.title ?? 'One item'} cannot take a parent.`}
        </span>
      ) : parentCandidates.length > 0 && (
        <BulkField label="Roll up to" field="roll-up">
          <span className="flex min-w-0 items-center gap-1">
            <select
              value={parentTarget}
              onChange={(e) => {
                setParentTarget(e.target.value)
                setParentRefused(null)
              }}
              className={cn(SELECT_CLS, 'flex-1')}
              aria-label="Roll up to"
              title="Make every selected item a child of one initiative"
            >
              <option value="">initiative…</option>
              {parentCandidates.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.title}
                </option>
              ))}
            </select>
            <button disabled={!parentTarget || Boolean(held)} onClick={applyParent} className={PRIMARY_CLS}>
              Set
            </button>
          </span>
          {parentRefused && (
            <span role="status" className="flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-micro font-medium text-amber-800 ring-1 ring-amber-300">
              <TriangleAlert size={12} className="shrink-0" /> {PARENT_REFUSAL[parentRefused]}
            </span>
          )}
        </BulkField>
      ))}

      <BulkField label="Assign" field="assign">
        <span className="flex min-w-0 items-center gap-1">
          <PersonPicker
            users={users}
            onPick={(user) => addItemsAssignee(multiSelect, user.id)}
            label="Add a person to the selected cards"
            className="min-w-0 flex-1"
          />
          <button
            type="button"
            onClick={() => clearItemsAssignees(multiSelect)}
            className={GHOST_CLS}
            title="Remove every assignee from the selection"
          >
            <X size={12} aria-hidden /> Clear
          </button>
        </span>
      </BulkField>
    </>
  )

  // In the sheet, a confirmation takes the caret only after the sheet has handed it back.
  const file = (action: () => void) => (compact ? closeThen(() => setSheetOpen(false), action) : action())
  const fileAway = (
    <>
      <button
        disabled={Boolean(held)}
        onClick={() => file(requestArchive)}
        className={SECONDARY_CLS}
        title={
          fileKind === 'discard'
            ? 'Discard the selected options into the Archive as discarded, unfinished'
            : fileKind === 'cancel'
              ? 'Cancel the unfinished selected cards (with their children) — finished cards are archived'
              : 'Archive the selected cards as completed work (with their children)'
        }
      >
        {fileKind === 'archive' ? <Archive size={13} /> : <ArchiveX size={13} />} {fileWord}
      </button>
      <button
        disabled={Boolean(held)}
        onClick={() =>
          file(() =>
            askConfirm({
              title: `Delete ${count} ${discoverySelection ? 'option' : 'card'}${count === 1 ? '' : 's'}?`,
              body: "This can't be undone.",
              confirmLabel: `Delete ${count}`,
              danger: true,
              onConfirm: () => deleteItems(multiSelect),
            }),
          )
        }
        className={DANGER_CLS}
        title={`Delete the selected ${discoverySelection ? 'options' : 'cards'} permanently`}
      >
        <Trash2 size={13} /> Delete
      </button>
    </>
  )

  const triageGridClass = 'grid grid-cols-2 items-end gap-x-3 gap-y-2'

  if (compact) {
    // A handheld screen has room for the count and two buttons. The actions are a sheet named for the
    // selection, and Done ends it — the finger's Escape.
    return (
      <>
        <div data-bulk-actions className={COMPACT_BAR_CLS}>
          <span className="min-w-0 flex-1 truncate">{countLabel}</span>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            onClick={() => setSheetOpen(true)}
            className={cn(SECONDARY_CLS, 'justify-center')}
          >
            <MoreHorizontal size={16} /> Actions
          </button>
          <button type="button" onClick={clearMultiSelect} className={cn(PRIMARY_CLS, 'tap flex items-center justify-center')}>
            Done
          </button>
        </div>
        <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={`${count} selected`}>
          <div className="flex flex-col gap-3 px-4 py-3">
            {heldNotice}
            <BulkGroup title="Move">
              <div className="grid gap-2">{moveFields}</div>
            </BulkGroup>
            <BulkGroup title="Triage">
              <div className={triageGridClass}>{triageFields}</div>
            </BulkGroup>
            <BulkGroup title="Organize">
              <div className="flex flex-col gap-2">{organizeFields}</div>
            </BulkGroup>
            <BulkGroup title="File">
              <div className="flex flex-wrap gap-2">{fileAway}</div>
            </BulkGroup>
          </div>
        </Sheet>
      </>
    )
  }

  return (
    <div data-bulk-actions className={BAR_CLS}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-slate-100 pb-1.5">
        {countLabel}
        {heldNotice}
        <button
          type="button"
          onClick={clearMultiSelect}
          className={cn(GHOST_CLS, 'ml-auto')}
          title="Clear the selection (Esc)"
        >
          <X size={13} /> Clear selection
        </button>
      </div>
      <div className="flex flex-wrap items-stretch gap-2">
        <BulkGroup title="Move" className="min-w-[15rem] flex-[1.1]">
          <div className="flex flex-wrap items-end gap-2">{moveFields}</div>
        </BulkGroup>
        <BulkGroup title="Triage" className="min-w-[22rem] flex-[1.6]">
          <div className={triageGridClass}>{triageFields}</div>
        </BulkGroup>
        <BulkGroup title="Organize" className="min-w-[16rem] flex-1">
          <div className="flex flex-col gap-2">{organizeFields}</div>
        </BulkGroup>
        <BulkGroup title="File" className="min-w-[9rem] flex-none">
          <div className="flex flex-wrap items-center gap-2">{fileAway}</div>
        </BulkGroup>
      </div>
    </div>
  )
}
