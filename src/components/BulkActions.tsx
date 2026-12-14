import { useEffect, useState } from 'react'
import { Archive, ArchiveX, CheckSquare, MoreHorizontal, Trash2, TriangleAlert, X } from 'lucide-react'
import { canSetParent, cardTypes, defaultDropLane, isInitiativeItem, parentRefusal, type ParentRefusal } from '@/domain/board'
import { isComplete, descendants, type Graph } from '@/domain/derive'
import { lanePath, leafLanes } from '@/domain/lanes'
import { heldByOther, usePresence } from '@/lib/presence'
import { useStore } from '@/store'
import { cardsFlows } from '@/domain/flows'
import { PersonPicker } from './PersonPicker'
import { closeThen, Sheet } from './Sheet'
import { cn } from '@/lib/utils'
import { useHandheld } from '@/lib/viewport'

/*
 * The bar is a floating panel like the card menu and the palette — white, slate-bordered, one
 * shadow — so it reads as part of the app rather than as a system chrome. Its words are `body`,
 * not `meta`: it is a row of full sentences beside their controls, and a label you have to lean
 * in to read is a control you cannot use.
 */
const BAR_CLS =
  'fixed bottom-[calc(1rem+var(--bottom-chrome))] left-1/2 z-40 flex w-max max-w-[95vw] -translate-x-1/2 flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-surface px-3 py-2 text-body text-slate-700 shadow-2xl'
/**
 * A handheld screen's bar: one row above the view bar, clear of the screen's edges — across a
 * phone, and no wider than it needs on a phone turned on its side.
 */
const COMPACT_BAR_CLS =
  'fixed bottom-[calc(0.5rem+var(--bottom-chrome))] left-[calc(0.5rem+var(--safe-left))] right-[calc(0.5rem+var(--safe-right))] z-40 mx-auto flex max-w-lg items-center gap-2 rounded-xl border border-slate-200 bg-surface py-1.5 pl-3 pr-1.5 text-body text-slate-700 shadow-2xl'
const LABEL_CLS = 'flex items-center gap-1.5 text-slate-600'
const SELECT_CLS =
  'rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-body text-slate-800 outline-none transition hover:border-slate-300 focus:ring-2 focus:ring-indigo-400 pointer-coarse:min-h-11'
const PRIMARY_CLS =
  'tap rounded-md bg-solid-indigo-600 px-2 py-1 font-medium text-white transition hover:bg-solid-indigo-500 disabled:pointer-events-none disabled:opacity-40'
const SECONDARY_CLS =
  'tap flex items-center gap-1 rounded-md border border-slate-200 bg-surface px-2 py-1 font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900'
const GHOST_CLS =
  'tap flex items-center gap-1 rounded-md px-2 py-1 font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900'
const DANGER_CLS =
  'tap flex items-center gap-1 rounded-md border border-rose-200 bg-surface px-2 py-1 font-medium text-rose-600 transition hover:bg-rose-50'

/** What a refused roll-up says, in the reason the shared rule returned. */
const PARENT_REFUSAL: Record<ParentRefusal, string> = {
  missing: 'Nothing changed: that initiative is no longer available.',
  archived: 'Nothing changed: filed-away work cannot be a parent.',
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
  const boardId = useStore((s) => s.boardId)
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  const users = useStore((s) => s.users)
  const issueTypes = useStore((s) => s.issueTypes)
  const moveCardsToLane = useStore((s) => s.moveCardsToLane)
  const moveCardsToBoard = useStore((s) => s.moveCardsToBoard)
  const boards = useStore((s) => s.boards)
  const setItemsType = useStore((s) => s.setItemsType)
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

  // A refusal is about the selection it was judged against, so it does not outlive it.
  useEffect(() => setParentRefused(null), [multiSelect])

  // A handheld screen — narrow, or a phone on its side — has no room for the whole bar.
  const compact = useHandheld()
  const [sheetOpen, setSheetOpen] = useState(false)
  // The sheet belongs to this selection: one that ends closes it, and the next starts closed.
  useEffect(() => {
    if (multiSelect.length === 0) setSheetOpen(false)
  }, [multiSelect.length])

  const locks = usePresence((state) => state.locks)

  if (multiSelect.length === 0) return null

  const leaves = cardsFlows(flows, boardId).flatMap((flow) => leafLanes(lanes, flow.id))
  // The boards this one can hand work to, each labelled with the cell it would land in — the
  // destination is not a mystery to be discovered after the move.
  const elsewhere = boards
    .filter((b) => b.id !== boardId)
    .map((b) => ({ board: b, lane: defaultDropLane(b, flows, lanes, b.id) }))
  const types = cardTypes(issueTypes)
  const count = multiSelect.length
  // One act, two words: done work is archived, unfinished work is discarded, and each card in the
  // selection is judged by its own state. The button takes the weaker word, so a mixed selection
  // never promises an archive it would not deliver.
  const allComplete =
    count > 0 && multiSelect.every((id) => isComplete(id, { items, edges, links, placements, lanes }))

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
    const discard = !allComplete
    if (below.size === 0 && !discard) {
      archiveItems(multiSelect)
      return
    }
    askConfirm({
      title: `${discard ? 'Discard' : 'Archive'} ${count} item${count === 1 ? '' : 's'}?`,
      body:
        below.size > 0
          ? `This also files ${below.size} item${below.size === 1 ? '' : 's'} below. Finished work is archived; unfinished work is discarded.`
          : 'The work leaves the board as unfinished. Its history stays, and you can restore it from the Archive.',
      confirmLabel: discard ? 'Discard' : 'Archive',
      danger: discard,
      ...(discard
        ? {
            note: {
              label: 'Why are you discarding it? (optional)',
              placeholder: 'e.g. No longer part of the plan',
            },
          }
        : {}),
      onConfirm: (note) => archiveItems(multiSelect, note),
    })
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

  const arrange = (
    <>
      <label className={LABEL_CLS}>
        Move to
        <select
          value=""
          onChange={(e) => e.target.value && moveCardsToLane(multiSelect, e.target.value)}
          className={SELECT_CLS}
          title="Move every selected card to a lane"
        >
          <option value="">lane…</option>
          {/* Several cards flows put the same column names in different trees, so the destination
              is grouped by flow rather than left to a name that appears twice. */}
          {cardsFlows(flows, boardId).length > 1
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
      </label>

      {/* Handing work to another board, which is a different act from moving it within this
          one: the cards leave, and where they land is that board's own answer. */}
      {elsewhere.length > 0 && (
        <label className={LABEL_CLS}>
          Move to board
          <select
            value={targetBoard}
            onChange={(e) => setTargetBoard(e.target.value)}
            className={SELECT_CLS}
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
              moveCardsToBoard(multiSelect, targetBoard)
              setTargetBoard('')
            }}
            className={PRIMARY_CLS}
          >
            Move
          </button>
        </label>
      )}

      {!selectionHasInitiative && (
        <label className={LABEL_CLS}>
          Type
          <select
            value=""
            onChange={(e) => e.target.value && setItemsType(multiSelect, e.target.value)}
            className={SELECT_CLS}
            title="Change the type of every selected card"
          >
            <option value="">type…</option>
            {types.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
      )}

      {/* Hierarchy is not retyping: an initiative can be a child of another, so this control
          is offered for every selection, initiatives included. */}
      {parentBlock ? (
        <span role="status" className="flex items-center gap-1.5 rounded-md bg-indigo-50 px-2 py-1 font-medium text-indigo-900">
          <TriangleAlert size={13} className="shrink-0" />
          {parentBlock.reason === 'serves_objective'
            ? `${parentBlock.item?.title ?? 'One item'} serves ${blockedObjective?.title ?? 'an objective'}; clear its objective before rolling it up.`
            : `${parentBlock.item?.title ?? 'One item'} cannot take a parent.`}
        </span>
      ) : parentCandidates.length > 0 && (
        <label className={LABEL_CLS}>
          Roll up to
          <select
            value={parentTarget}
            onChange={(e) => {
              setParentTarget(e.target.value)
              setParentRefused(null)
            }}
            className={SELECT_CLS}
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
        </label>
      )}

      {/* A refusal is a warning, so it wears the warning's colours — the same amber the drawer's
          health section uses — rather than a colour of its own. */}
      {parentRefused && (
        <span role="status" className="flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 font-medium text-amber-800 ring-1 ring-amber-300">
          <TriangleAlert size={13} className="shrink-0" /> {PARENT_REFUSAL[parentRefused]}
        </span>
      )}

      <label className={LABEL_CLS}>
        Assign
        <PersonPicker
          users={users}
          onPick={(user) => addItemsAssignee(multiSelect, user.id)}
          label="Add a person to the selected cards"
          className="w-36"
        />
        <button
          onClick={() => clearItemsAssignees(multiSelect)}
          className={GHOST_CLS}
          title="Remove every assignee from the selection"
        >
          Clear
        </button>
      </label>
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
          allComplete
            ? 'Archive the selected cards as completed work (with their children)'
            : 'Discard the selected cards (with their children) — the ones that are done are archived instead'
        }
      >
        {allComplete ? <Archive size={13} /> : <ArchiveX size={13} />} {allComplete ? 'Archive' : 'Discard'}
      </button>
      <button
        disabled={Boolean(held)}
        onClick={() =>
          file(() =>
            askConfirm({
              title: `Delete ${count} card${count === 1 ? '' : 's'}?`,
              body: "This can't be undone.",
              confirmLabel: `Delete ${count}`,
              danger: true,
              onConfirm: () => deleteItems(multiSelect),
            }),
          )
        }
        className={DANGER_CLS}
        title="Delete the selected cards permanently"
      >
        <Trash2 size={13} /> Delete
      </button>
    </>
  )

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
          <div className="flex flex-col gap-3 px-4 py-3 [&>label]:grid [&>label]:grid-cols-[7rem_minmax(0,1fr)_auto] [&>label]:gap-2">
            {heldNotice}
            {arrange}
            <div className="flex flex-wrap gap-2">{fileAway}</div>
          </div>
        </Sheet>
      </>
    )
  }

  return (
    <div data-bulk-actions className={BAR_CLS}>
      {countLabel}
      {heldNotice}
      <span className="h-5 w-px bg-slate-200" />
      {arrange}
      <span className="h-5 w-px bg-slate-200" />
      {fileAway}
      <button onClick={clearMultiSelect} className={GHOST_CLS} title="Clear the selection (Esc)">
        <X size={13} /> Clear
      </button>
    </div>
  )
}
