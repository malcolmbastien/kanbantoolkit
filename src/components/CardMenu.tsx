import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Archive,
  ArchiveX,
  Ban,
  CalendarClock,
  Check,
  CheckSquare,
  ChevronRight,
  Copy,
  Flag,
  FolderInput,
  Minus,
  MoreHorizontal,
  Shapes,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
  CornerDownRight,
  Unlink,
} from 'lucide-react'
import { boardCardTypeId, boardInitiativeCategories, cardTypes, defaultDropLane, initiativeCategoryById, isAggregating, isInitiativeItem, isPortfolio, NONE_TYPE_ID, parentRefusal, placementOn } from '@/domain/board'
import { decompositionParent, descendants, inDiscovery, isComplete } from '@/domain/derive'
import { PRIORITY_META, PRIORITY_ORDER, type Priority } from './PriorityBadge'
import { effectiveStage, lanePath, leafLanes } from '@/domain/lanes'
import { cn } from '@/lib/utils'
import { heldByOther, usePresence } from '@/lib/presence'
import { useStore } from '@/store'
import { useMay } from '@/lib/permissions'
import { announce } from '@/lib/announce'
import { cardsFlows, flowTitle } from '@/domain/flows'
import { filingConfirm, filingWord, type FilingKind } from '@/lib/filing'
import { commitTargets } from '@/domain/commit'
import { canPromoteToInitiative } from '@/domain/promote'
import { VocabularyMark } from './TypeIcon'
import { moveTargets } from '@/domain/columnStrip'
import { useCoarsePointer, usePhone } from '@/lib/viewport'
import { closeThen, Sheet, SheetGroup, SheetItem } from './Sheet'

interface Props {
  /** The cards this menu acts on — a selection group, or just the one. */
  itemIds: string[]
  /** The right-clicked card, for 'Open'. */
  x: number
  y: number
  /** The board the card was clicked on, when it is a linked band from another board. */
  boardId?: string
  onClose: () => void
}

type Panel = 'move' | 'commit' | 'priority' | 'type' | 'category' | 'start' | 'end' | 'block'

const ITEM = 'tap flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta text-slate-700 transition hover:bg-slate-100'
const FIELD = 'tap min-w-0 flex-1 rounded-md border border-slate-200 px-1.5 py-1 text-meta outline-none focus:ring-2 focus:ring-indigo-400'
const FLYOUT = 'motion-menu fixed z-50 max-h-[60vh] overflow-y-auto rounded-lg border border-slate-200 bg-surface py-1 shadow-2xl'
const DATE_REFUSAL = {
  start: 'Target start can’t be after target end. Clear or change Target end first.',
  end: 'Target end can’t be before target start. Clear or change Target start first.',
} as const

/**
 * The card context menu. Opens at the pointer (or from the card's ⋯ button) and
 * acts on the whole selection group when the card is part of one. Sub-actions
 * fly out to the side, and flip left near the viewport edge.
 *
 * In a narrow window it is a sheet named after the card, and each sub-menu is a page of the sheet
 * with a Back rather than a flyout: there is no side to fly out to. Moving leads it there, because
 * moving a card is most of what a phone is for and a drag is the hardest way to do it with a thumb.
 */
export function CardMenu({ itemIds, x, y, boardId: contextBoardId, onClose }: Props) {
  const items = useStore((s) => s.items)
  const placements = useStore((s) => s.placements)
  const setItemFields = useStore((s) => s.setItemFields)
  const storeBoardId = useStore((s) => s.boardId)
  const boardId = contextBoardId ?? storeBoardId
  const duplicateCard = useStore((s) => s.duplicateCard)
  const boards = useStore((s) => s.boards)
  const board = boards.find((b) => b.id === boardId)
  // An aggregating board shows bands, not a cards workflow: there is no card to connect to.
  const aggregating = isAggregating(board)
  // A portfolio is read for outcomes, not for the decomposition under them; parenting is a
  // board-design act, so the menu does not offer it there.
  const portfolio = isPortfolio(board)
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  const issueTypes = useStore((s) => s.issueTypes)
  const moveCardsToLane = useStore((s) => s.moveCardsToLane)
  const setParent = useStore((s) => s.setParent)
  const startParentPick = useStore((s) => s.startParentPick)
  const startChildPick = useStore((s) => s.startChildPick)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const objectives = useStore((s) => s.objectives)
  const setItemsType = useStore((s) => s.setItemsType)
  const setItemsCategory = useStore((s) => s.setItemsCategory)
  const setItemsTargetStart = useStore((s) => s.setItemsTargetStart)
  const setItemsTargetEnd = useStore((s) => s.setItemsTargetEnd)
  const blockItems = useStore((s) => s.blockItems)
  const unblockItems = useStore((s) => s.unblockItems)
  const archiveItems = useStore((s) => s.archiveItems)
  const askConfirm = useStore((s) => s.askConfirm)
  const promoteToInitiative = useStore((s) => s.promoteToInitiative)
  const commitOption = useStore((s) => s.commitOption)
  const addCard = useStore((s) => s.addCard)
  const moveCard = useStore((s) => s.moveCard)
  const multiSelect = useStore((s) => s.multiSelect)
  const toggleMultiSelect = useStore((s) => s.toggleMultiSelect)
  const may = useMay()
  const phone = usePhone()
  /** The sheet's page in a narrow window: the menu itself, or one of its sub-menus. */
  const [page, setPage] = useState<Panel | null>(null)

  const [open, setOpen] = useState<Panel | null>(null)
  const [subPos, setSubPos] = useState<{ top: number; left: number; maxHeight: number } | null>(null)
  const [draft, setDraft] = useState('')
  const [dateError, setDateError] = useState<string | undefined>(undefined)
  const menuRef = useRef<HTMLDivElement>(null)
  const flyoutRef = useRef<HTMLDivElement>(null)
  /** The row a flyout is opening beside, kept so the measurement can place it again. */
  const anchorRef = useRef<{ top: number; left: number; right: number } | null>(null)
  const closeTimer = useRef<number | null>(null)

  const targets = items.filter((i) => itemIds.includes(i.id))
  const count = targets.length
  const single = count === 1
  const only = targets[0]
  const graph = { items, edges, links, placements, lanes }
  // The same question the drawer and the store ask. A mapped initiative has no parent pick to
  // offer — starting one that the write will refuse is a dead end, not a hierarchy edit.
  const discoveryItem = single && only ? inDiscovery(only.id, graph) : false
  const parentLock = single ? parentRefusal(only.id, null, graph, issueTypes) : undefined
  const mappedObjective =
    parentLock === 'serves_objective'
      ? objectives.find((o) => edges.some((e) => e.kind === 'attribution' && e.to === only.id && e.from === o.id))
      : undefined
  const types = cardTypes(issueTypes)
  // The Initiative type is reserved: an initiative is never retyped, so the menu does not
  // offer it — not even as a mixed selection where it would apply to some of the group.
  const selectionHasInitiative = itemIds.some((id) => isInitiativeItem(items.find((i) => i.id === id), issueTypes))
  // A category is only ever an initiative's, so the menu offers it only when the whole selection is
  // initiatives — the mirror of hiding Type whenever any of it is one.
  const selectionAllInitiatives = itemIds.length > 0 && itemIds.every((id) => isInitiativeItem(items.find((i) => i.id === id), issueTypes))
  // The categories of the board the menu is on, and the one this initiative actually wears — which
  // may be a category defined on another board, and is still shown so the menu does not lie about it.
  const categories = boardInitiativeCategories(boards.find((b) => b.id === boardId))
  const category = initiativeCategoryById(boards, only?.initiativeCategoryId)
  const categoryElsewhere = category && !categories.some((c) => c.id === category.id)
  // One card, one board, one cell: the conversion moves the same item out of a cards flow and
  // into the initiatives flow, so a group would have several sections to choose between. The
  // domain decides, the same rule the server asks, so an offered action is one that will work.
  const canPromote =
    single &&
    Boolean(only) &&
    may('item.write') &&
    canPromoteToInitiative(only!.id, boardId, { items, boards, placements, lanes, flows, issueTypes })

  // A child card is made where the board makes cards: the current board's drop cell. A board that
  // renders no cards flow (a programme or portfolio) has nowhere to put one, and the action is not
  // offered there — the same rule the "Connect a card…" action follows.
  const childTypeId = boardCardTypeId(board, issueTypes)
  const childLane = board && !aggregating ? defaultDropLane(board, flows, lanes, boardId) : undefined
  // The type and the lane are one answer: a card needs both, and neither is usable alone.
  const childTarget =
    single && !discoveryItem && isInitiativeItem(only, issueTypes) && !aggregating && may('item.write') && childTypeId && childLane
      ? { typeId: childTypeId, laneId: childLane.id }
      : undefined
  // A selection moves within its own family: cards between cards flows, discovery options between
  // discovery cells. Discovery never crosses into delivery by drag — that is the commitment gate.
  const flowOfSelection = (itemId: string): string | undefined => {
    const placement = placementOn(placements, itemId, boardId)
    return placement ? lanes.find((lane) => lane.id === placement.laneId)?.flowId : undefined
  }
  const selectionFlows = [...new Set(targets.map((target) => flowOfSelection(target.id)).filter((id): id is string => Boolean(id)))]
  const discoverySelection =
    selectionFlows.length > 0 &&
    selectionFlows.every((flowId) => flows.find((flow) => flow.id === flowId)?.kind === 'discovery')
  const moveFlows = discoverySelection
    ? flows.filter((flow) => flow.boardId === boardId && flow.kind === 'discovery')
    : cardsFlows(flows, boardId)
  const lanesLeaf = moveFlows.flatMap((flow) => leafLanes(lanes, flow.id))
  /**
   * A move by name goes where a drop goes: one card through the board's move seam, so its WIP
   * policy, the reason it may ask for and the notice it may raise all apply; a group
   * as one block, as a group drop lands.
   */
  const moveTo = (laneId: string) => {
    if (single && only) moveCard(only.id, boardId, laneId)
    else moveCardsToLane(itemIds, laneId, undefined, boardId)
  }
  // The touch sheet starts a selection with this card, the way Shift+click does on a wide window:
  // a finger has no Shift. A card already in the selection has nothing to start.
  const canSelect = single && Boolean(only) && !multiSelect.includes(only!.id)
  const anyBlocked = targets.some((t) => t.blocked)
  const allBlocked = count > 0 && targets.every((t) => t.blocked)
  // Filing away names the outcome: finished delivery work is archived, unfinished delivery work is
  // cancelled, and a discovery option is discarded. A mixed selection takes each card by its own
  // state, so the group reads by its unfinished work rather than promising an archive it cannot
  // deliver.
  const completion = targets.map((t) => isComplete(t.id, { items, edges, links, placements, lanes }))
  const allComplete = count > 0 && completion.every(Boolean)
  const someComplete = completion.some(Boolean)
  const fileKind: FilingKind = discoverySelection ? 'discard' : allComplete ? 'archive' : 'cancel'
  const fileWord = filingWord(fileKind)
  // Filing a parent files its subtree. The count is what the confirmation says, so a discard of an
  // initiative is not a surprise to the cards below it.
  const below = new Set<string>()
  for (const id of itemIds) {
    for (const child of descendants(id, { items, edges, links, placements, lanes })) {
      if (!itemIds.includes(child)) below.add(child)
    }
  }
  const optionPlacement = single && only ? placementOn(placements, only!.id, boardId) : undefined
  const optionLane = optionPlacement ? lanes.find((lane) => lane.id === optionPlacement.laneId) : undefined
  const optionFlow = optionLane ? flows.find((flow) => flow.id === optionLane.flowId) : undefined
  const canCommit =
    single &&
    Boolean(only) &&
    !only!.archived &&
    may('item.write') &&
    optionFlow?.kind === 'discovery' &&
    effectiveStage(lanes, optionLane!.id) === 'readyToCommit'
  const commitChoices = canCommit && only ? commitTargets(flows, board) : []
  const commitTo = (flowId: string) => {
    if (!only) return
    commitOption(only.id, boardId, flowId)
  }

  const requestPromote = () => {
    if (!only) return
    askConfirm({
      title: `Convert “${only.title}” to an initiative?`,
      body:
        'The same item, with its people, links, comments and history. It leaves the cards flow for ' +
        'the initiatives section of its stage; its type becomes Initiative.',
      confirmLabel: 'Convert',
      onConfirm: () => {
        if (!promoteToInitiative(only.id)) announce('This card could not be converted to an initiative.')
      },
    })
  }

  const requestArchive = () => {
    if (below.size === 0 && fileKind === 'archive') {
      archiveItems(itemIds)
      return
    }
    askConfirm(
      filingConfirm({
        kind: fileKind,
        count,
        below: below.size,
        mixed: someComplete,
        onConfirm: (note) => archiveItems(itemIds, note),
      }),
    )
  }
  // Duplicating is offered for a card that is in a cell of the board in front of us: the copy
  // lands in that cell, so a card with no cell here — read inside another board's band, or on a
  // surface that has no board behind it — has nowhere for a copy to go.
  const cell = single && only ? placementOn(placements, only.id, boardId) : undefined

  // Escape closes the flyout first, then the menu; a click outside closes both. The sheet keeps its
  // own Escape and its own veil.
  useEffect(() => {
    if (phone) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      if (open) setOpen(null)
      else onClose()
    }
    const onDown = (e: MouseEvent) => {
      if ((e.target as HTMLElement | null)?.closest('[data-card-menu]')) return
      onClose()
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
  }, [open, onClose, phone])

  // Focus the first action, then the flyout's field when one opens.
  useEffect(() => {
    menuRef.current?.querySelector<HTMLElement>('button')?.focus()
  }, [])
  useEffect(() => {
    if (open) document.querySelector<HTMLElement>('[data-card-flyout] input, [data-card-flyout] textarea')?.focus()
  }, [open])

  // A content change on a card somebody else holds is refused here as well as on the server: a
  // menu that offers an action the server will refuse is a menu that lies.
  const locks = usePresence((state) => state.locks)
  const held = itemIds.map((id) => heldByOther(locks, id)).find(Boolean)

  const run = (fn: () => void) => {
    if (held) return
    fn()
    onClose()
  }
  const setTargetDate = (which: 'start' | 'end', date: string | undefined) => {
    const applied = which === 'start' ? setItemsTargetStart(itemIds, date) : setItemsTargetEnd(itemIds, date)
    if (!applied) setDateError(DATE_REFUSAL[which])
    else setDateError(undefined)
    return applied
  }

  /** Arrangement is not the lease's business: a card someone is editing can still be moved. */
  const runMove = (fn: () => void) => {
    fn()
    onClose()
  }

  const cancelClose = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
  }
  const scheduleClose = () => {
    cancelClose()
    closeTimer.current = window.setTimeout(() => setOpen(null), 160)
  }

  /** Fly the submenu out beside its header, flipping left near the edge. */
  const openSub = (key: Panel, el: HTMLElement, initial = '') => {
    cancelClose()
    const r = el.getBoundingClientRect()
    anchorRef.current = { top: r.top, left: r.left, right: r.right }
    // The first paint puts the flyout at the row with whatever room is below it. The measurement
    // below then fits it to its real content: a date field is short and stays put, while a long
    // list lifts only as far as it must, and scrolls only when the viewport itself is too short.
    const width = 240
    const flip = r.right + width + 8 > window.innerWidth
    setOpen(key)
    setDraft(initial)
    setDateError(undefined)
    setSubPos({
      top: Math.max(8, r.top - 4),
      left: flip ? r.left - width - 4 : r.right + 4,
      maxHeight: Math.max(0, window.innerHeight - Math.max(8, r.top - 4) - 8),
    })
  }

  // A flyout's place is decided by how tall it actually is, not by what a menu might need. Placing
  // it before it renders is what pushed a short date picker to the top of a bottom-of-screen card.
  useLayoutEffect(() => {
    const el = flyoutRef.current
    const anchor = anchorRef.current
    if (!open || !el || !anchor) return
    const margin = 8
    // `scrollHeight` counts the padding but not the border, while `max-height` is measured on the
    // border box. The two pixels of border are the difference between a flyout that ends cleanly
    // and one that carries a scrollbar for its own edge.
    const border = el.offsetHeight - el.clientHeight
    const height = el.scrollHeight
    const width = el.offsetWidth
    const room = window.innerHeight - margin * 2
    const maxHeight = height + border <= room ? height + border : room
    const beside = Math.max(margin, anchor.top - 4)
    // Stay flush with the row when the content fits beneath it; otherwise lift just enough to fit,
    // and only a flyout taller than the viewport ends up scrolling at the top.
    const top =
      height <= window.innerHeight - beside - margin
        ? beside
        : Math.max(margin, window.innerHeight - maxHeight - margin)
    // The date field is wider than the lists, so the flip is decided from the measured width.
    const left =
      anchor.right + width + margin <= window.innerWidth
        ? anchor.right + 4
        : Math.max(margin, anchor.left - width - 4)
    setSubPos((prev) =>
      prev && prev.top === top && prev.left === left && prev.maxHeight === maxHeight
        ? prev
        : { top, left, maxHeight },
    )
  }, [open, subPos])

  // What pressed a flyout's row last: a mouse unless a finger or a pen says otherwise.
  const pressedBy = useRef('mouse')
  // The menu opens at the pointer, lifted by a guess of its height so a card low on the screen does
  // not push it off the bottom. The guess was made for a mouse's rows; a finger's rows are taller,
  // so under a finger the menu is measured once drawn and lifted further, only if it would still
  // run past the window's foot. Its `max-h` keeps it shorter than the window, and it scrolls inside.
  // A mouse keeps the guess, to the pixel.
  const coarse = useCoarsePointer()
  const guess = Math.min(y, window.innerHeight - 340)
  const [menuTop, setMenuTop] = useState(guess)
  useLayoutEffect(() => {
    const el = menuRef.current
    if (!el) return
    const margin = 8
    const top = coarse ? Math.max(margin, Math.min(guess, window.innerHeight - el.offsetHeight - margin)) : guess
    setMenuTop((prev) => (prev === top ? prev : top))
  })

  const onArrow = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const nodes = [...(menuRef.current?.querySelectorAll<HTMLElement>('button') ?? [])]
    const i = nodes.indexOf(document.activeElement as HTMLElement)
    const next = e.key === 'ArrowDown' ? Math.min(i + 1, nodes.length - 1) : Math.max(i - 1, 0)
    nodes[next]?.focus()
  }

  const header = (key: Panel, icon: React.ReactNode, label: string, initial = '') => (
    <button
      className={cn(ITEM, open === key && 'bg-slate-100')}
      aria-haspopup="menu"
      aria-expanded={open === key}
      onMouseEnter={(e) => openSub(key, e.currentTarget, initial)}
      onMouseLeave={scheduleClose}
      onFocus={(e) => openSub(key, e.currentTarget, initial)}
      onPointerDown={(e) => {
        pressedBy.current = e.pointerType
      }}
      onClick={(e) => {
        // A finger's tap focuses the row (which opens the flyout) and then clicks it: the click must
        // not fold the flyout the same tap just opened. A mouse and a key keep the toggle.
        const byFinger = pressedBy.current !== 'mouse'
        pressedBy.current = 'mouse'
        if (open === key && !byFinger) setOpen(null)
        else openSub(key, e.currentTarget, initial)
      }}
    >
      <span className="shrink-0 text-slate-600">{icon}</span>
      <span className="flex-1">{label}</span>
      <ChevronRight size={12} className="shrink-0 text-slate-300" />
    </button>
  )

  const flyout = () => {
    if (!open || !subPos) return null
    const wrap = (children: React.ReactNode, width = 'w-60') => (
      <div
        ref={flyoutRef}
        data-card-menu
        data-card-flyout
        role="menu"
        onMouseEnter={cancelClose}
        onMouseLeave={scheduleClose}
        style={{ top: subPos.top, left: subPos.left, maxHeight: subPos.maxHeight }}
        className={cn(FLYOUT, width)}
      >
        {children}
      </div>
    )

    if (open === 'move') {
      const flowsHere = moveFlows
      const lane = (l: (typeof lanesLeaf)[number], inset: string) => (
        <button key={l.id} className={cn(ITEM, inset)} onClick={() => runMove(() => moveTo(l.id))}>
          {lanePath(lanes, l.id).join(' / ')}
        </button>
      )
      // With several cards flows the destinations are named by flow, because "Backlog" is not an
      // answer when two flows have one. With a single flow the list is exactly what it was.
      return wrap(
        flowsHere.length > 1
          ? flowsHere.map((flow) => (
              <div key={flow.id} role="group" aria-label={flow.name}>
                <div className="px-2.5 pb-0.5 pt-1.5 text-micro font-bold uppercase tracking-wide text-slate-500">
                  {flow.name}
                </div>
                {leafLanes(lanes, flow.id).map((l) => lane(l, 'pl-3'))}
              </div>
            ))
          : lanesLeaf.map((l) => lane(l, 'pl-2.5')),
      )
    }

    if (open === 'commit') {
      return wrap(
        commitChoices.length === 0 ? (
          <p className="px-2.5 py-1.5 text-meta text-slate-600">This board has no delivery flow to commit into.</p>
        ) : (
          commitChoices.map((flow) => (
            <button key={flow.id} className={cn(ITEM, 'pl-2.5')} onClick={() => run(() => commitTo(flow.id))}>
              <span className="flex-1">{flowTitle(flow)}</span>
              <span className="shrink-0 text-micro uppercase tracking-wide text-slate-500">{flow.kind}</span>
            </button>
          ))
        ),
      )
    }

    if (open === 'priority') {
      const set = (p: Priority | undefined) => itemIds.forEach((id) => setItemFields(id, { priority: p }))
      return wrap(
        <>
          <button className={cn(ITEM, 'pl-2.5')} onClick={() => run(() => set(undefined))}>
            <span className="h-[13px] w-[13px] shrink-0" aria-hidden />
            <span className="flex-1">None</span>
            {!only?.priority && <Check size={12} className="shrink-0 text-indigo-600" />}
          </button>
          {PRIORITY_ORDER.map((p) => {
            const { label, icon: Icon, dot } = PRIORITY_META[p]
            return (
              <button key={p} className={cn(ITEM, 'pl-2.5')} onClick={() => run(() => set(p))}>
                <Icon size={13} className={cn('shrink-0', dot)} />
                <span className="flex-1">{label}</span>
                {only?.priority === p && <Check size={12} className="shrink-0 text-indigo-600" />}
              </button>
            )
          })}
        </>,
      )
    }

    if (open === 'type') {
      return wrap(
        types.map((t) => (
          <button key={t.id} className={cn(ITEM, 'pl-2.5')} onClick={() => run(() => setItemsType(itemIds, t.id))}>
            {t.id !== NONE_TYPE_ID ? (
              <VocabularyMark icon={t.icon} fallback="card" color={t.color} size={13} swatch="type" />
            ) : (
              <span className="h-[13px] w-[13px] shrink-0" aria-hidden />
            )}
            <span className="flex-1">{t.name}</span>
          </button>
        )),
      )
    }

    if (open === 'category') {
      const set = (id: string | undefined) => setItemsCategory(itemIds, id)
      const mark = (id: string | undefined) => single && only?.initiativeCategoryId === id
      return wrap(
        <>
          <button className={cn(ITEM, 'pl-2.5')} onClick={() => run(() => set(undefined))}>
            <Minus size={13} className="shrink-0 text-slate-400" />
            <span className="flex-1">None</span>
            {mark(undefined) && <Check size={12} className="shrink-0 text-indigo-600" />}
          </button>
          {categories.map((c) => (
            <button key={c.id} className={cn(ITEM, 'pl-2.5')} onClick={() => run(() => set(c.id))}>
              <VocabularyMark icon={c.icon} fallback="initiative" color={c.color} size={13} dotClassName="h-2.5 w-2.5" />
              <span className="flex-1">{c.name}</span>
              {mark(c.id) && <Check size={12} className="shrink-0 text-indigo-600" />}
            </button>
          ))}
          {categoryElsewhere && (
            <button className={cn(ITEM, 'pl-2.5')} onClick={() => run(() => set(category.id))}>
              <VocabularyMark icon={category.icon} fallback="initiative" color={category.color} size={13} dotClassName="h-2.5 w-2.5" />
              <span className="flex-1">{category.name}</span>
              <span className="shrink-0 text-micro text-slate-500">another board</span>
              {mark(category.id) && <Check size={12} className="shrink-0 text-indigo-600" />}
            </button>
          )}
        </>,
      )
    }

    if (open === 'start' || open === 'end') {
      const which = open
      const apply = (date: string | undefined) => {
        if (held) return
        if (setTargetDate(which, date)) onClose()
      }
      return wrap(
        <div className="p-1.5">
          <div className="flex items-center gap-1">
            <input
              type="date"
              aria-label={which === 'start' ? 'Target start' : 'Target end'}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value)
                setDateError(undefined)
              }}
              className={FIELD}
            />
            <button
              onClick={() => apply(draft || undefined)}
              className="tap rounded-md bg-solid-slate-800 px-2 py-1 text-meta font-medium text-white"
            >
              Set
            </button>
            <button
              onClick={() => apply(undefined)}
              className="tap rounded-md px-1.5 py-1 text-meta font-medium text-slate-600 hover:bg-slate-200"
            >
              Clear
            </button>
          </div>
          {dateError && (
            <p role="status" data-date-error className="mt-1.5 text-micro font-medium leading-snug text-rose-700">
              {dateError}
            </p>
          )}
        </div>,
        'w-64',
      )
    }

    // block
    return wrap(
      <div className="flex items-center gap-1 px-2.5 py-1.5">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') run(() => blockItems(itemIds, draft))
          }}
          placeholder="Reason (optional)…"
          className={FIELD}
        />
        <button
          onClick={() => run(() => blockItems(itemIds, draft))}
          className="tap rounded-md bg-solid-rose-600 px-2 py-1 text-meta font-medium text-white hover:bg-solid-rose-700"
        >
          Block
        </button>
      </div>,
    )
  }

  if (phone) {
    /** Close the sheet, then act: a dialog the action opens takes the caret after the sheet gives it back. */
    const act = (fn: () => void, guarded = true) => {
      if (guarded && held) return
      closeThen(onClose, fn)
    }
    const icon = (node: React.ReactNode) => <span className="text-slate-600">{node}</span>
    const back = () => setPage(null)
    const FIELD_ROW = 'flex items-center gap-2 px-4 py-3'
    const SHEET_FIELD =
      'min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-surface px-3 text-body text-slate-800 outline-none focus:ring-2 focus:ring-indigo-400'
    const SHEET_BUTTON = 'tap flex shrink-0 items-center justify-center rounded-lg px-3 font-medium'
    const here = single && only ? placementOn(placements, only.id, boardId)?.laneId : undefined

    if (page === 'move') {
      // The columns of the card's own flow, the one it is in now marked. A group spanning flows is
      // offered each of its flows, named, because two Backlogs are not one.
      const flowIds = new Set(
        targets
          .map((t) => lanes.find((l) => l.id === placementOn(placements, t.id, boardId)?.laneId)?.flowId)
          .filter((id): id is string => Boolean(id)),
      )
      const shown = flowIds.size > 0 ? flows.filter((f) => flowIds.has(f.id)) : moveFlows
      const rows = (flowId: string) =>
        moveTargets(lanes, flowId).map((column) => (
          <SheetItem
            key={column.id}
            label={column.name}
            checked={column.id === here}
            onSelect={() => (column.id === here ? onClose() : closeThen(onClose, () => moveTo(column.id)))}
          />
        ))
      return (
        <Sheet open onClose={onClose} onBack={back} title="Move to" menu>
          {shown.length > 1
            ? shown.map((flow) => (
                <SheetGroup key={flow.id} label={flow.name}>
                  {rows(flow.id)}
                </SheetGroup>
              ))
            : shown.map((flow) => rows(flow.id))}
        </Sheet>
      )
    }

    if (page === 'commit') {
      return (
        <Sheet open onClose={onClose} onBack={back} title="Commit to" menu>
          {commitChoices.length === 0 ? (
            <p className="px-4 py-3 text-meta text-slate-600">This board has no delivery flow to commit into.</p>
          ) : (
            commitChoices.map((flow) => (
              <SheetItem
                key={flow.id}
                icon={icon(<ArrowUpRight size={18} />)}
                label={flowTitle(flow)}
                hint={flow.kind}
                onSelect={() => act(() => commitTo(flow.id), false)}
              />
            ))
          )}
        </Sheet>
      )
    }

    if (page === 'priority') {
      const set = (p: Priority | undefined) => act(() => itemIds.forEach((id) => setItemFields(id, { priority: p })))
      return (
        <Sheet open onClose={onClose} onBack={back} title="Priority" menu>
          <SheetItem icon={<span aria-hidden />} label="None" checked={!only?.priority} onSelect={() => set(undefined)} />
          {PRIORITY_ORDER.map((p) => {
            const { label, icon: Icon, dot } = PRIORITY_META[p]
            return <SheetItem key={p} icon={<Icon size={16} className={dot} />} label={label} checked={only?.priority === p} onSelect={() => set(p)} />
          })}
        </Sheet>
      )
    }

    if (page === 'type') {
      return (
        <Sheet open onClose={onClose} onBack={back} title="Type" menu>
          {types.map((t) => (
            <SheetItem
              key={t.id}
              icon={
                t.id === NONE_TYPE_ID ? (
                  <span aria-hidden />
                ) : (
                  <VocabularyMark icon={t.icon} fallback="card" color={t.color} size={15} dotClassName="h-3 w-3" swatch="type" />
                )
              }
              label={t.name}
              checked={single ? only?.typeId === t.id : undefined}
              onSelect={() => act(() => setItemsType(itemIds, t.id))}
            />
          ))}
        </Sheet>
      )
    }

    if (page === 'category') {
      const set = (id: string | undefined) => act(() => setItemsCategory(itemIds, id))
      const mark = (id: string | undefined) => (single ? only?.initiativeCategoryId === id : undefined)
      return (
        <Sheet open onClose={onClose} onBack={back} title="Category" menu>
          <SheetItem icon={<Minus size={16} className="text-slate-400" />} label="None" checked={mark(undefined)} onSelect={() => set(undefined)} />
          {categories.map((c) => (
            <SheetItem
              key={c.id}
              icon={<VocabularyMark icon={c.icon} fallback="initiative" color={c.color} size={15} dotClassName="h-3 w-3" />}
              label={c.name}
              checked={mark(c.id)}
              onSelect={() => set(c.id)}
            />
          ))}
          {categoryElsewhere && (
            <SheetItem
              icon={<VocabularyMark icon={category.icon} fallback="initiative" color={category.color} size={15} dotClassName="h-3 w-3" />}
              label={category.name}
              hint="another board"
              checked={mark(category.id)}
              onSelect={() => set(category.id)}
            />
          )}
        </Sheet>
      )
    }

    if (page === 'start' || page === 'end') {
      const name = page === 'start' ? 'Target start' : 'Target end'
      const which = page
      const apply = (date: string | undefined) => {
        if (held) return
        if (setTargetDate(which, date)) onClose()
      }
      return (
        <Sheet open onClose={onClose} onBack={back} title={name}>
          <div className={FIELD_ROW}>
            <input
              type="date"
              aria-label={name}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value)
                setDateError(undefined)
              }}
              className={SHEET_FIELD}
            />
            <button type="button" onClick={() => apply(draft || undefined)} className={cn(SHEET_BUTTON, 'bg-solid-slate-800 text-white')}>
              Set
            </button>
            <button type="button" onClick={() => apply(undefined)} className={cn(SHEET_BUTTON, 'text-slate-700 hover:bg-slate-100')}>
              Clear
            </button>
          </div>
          {dateError && (
            <p role="status" data-date-error className="px-4 pb-3 text-micro font-medium leading-snug text-rose-700">
              {dateError}
            </p>
          )}
        </Sheet>
      )
    }

    if (page === 'block') {
      return (
        <Sheet open onClose={onClose} onBack={back} title="Block">
          <div className={FIELD_ROW}>
            <input
              aria-label="Reason"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') act(() => blockItems(itemIds, draft))
              }}
              placeholder="Reason (optional)…"
              className={SHEET_FIELD}
            />
            <button type="button" onClick={() => act(() => blockItems(itemIds, draft))} className={cn(SHEET_BUTTON, 'bg-solid-rose-600 text-white')}>
              Block
            </button>
          </div>
        </Sheet>
      )
    }

    const deeper = (key: Panel, initial = '') => () => {
      setDraft(initial)
      setDateError(undefined)
      setPage(key)
    }
    const hereFlow = lanes.find((l) => l.id === here)?.flowId
    const hereName = here && hereFlow ? moveTargets(lanes, hereFlow).find((c) => c.id === here)?.name : undefined
    const more = <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-slate-400" />

    return (
      <Sheet
        open
        onClose={onClose}
        title={single ? (only?.title ?? 'Card') : `${count} cards`}
        menu
        lead={
          (held || (single && !portfolio && parentLock && parentLock !== 'discovery')) && (
            <>
              {held && (
                <p className="mx-4 my-2 rounded-lg bg-amber-50 px-3 py-2 text-meta text-amber-900">
                  {held.holderName} has {single ? 'this card' : 'one of these cards'} open. Everything except moving it is
                  theirs until they close it.
                </p>
              )}
              {single && !portfolio && parentLock && parentLock !== 'discovery' && (
                <p role="status" className="mx-4 my-2 rounded-lg bg-indigo-50 px-3 py-2 text-meta text-indigo-900">
                  {parentLock === 'serves_objective'
                    ? `Serves ${mappedObjective?.title ?? 'an objective'}. A mapped initiative stays top-level; clear its objective before setting a parent.`
                    : 'This item cannot take a parent.'}
                </p>
              )}
            </>
          )
        }
      >
        {!selectionHasInitiative && (
          <SheetItem icon={icon(<FolderInput size={18} />)} label="Move to" hint={hereName} trailing={more} onSelect={deeper('move')} />
        )}
        {canSelect && (
          <SheetItem icon={icon(<CheckSquare size={18} />)} label="Select" onSelect={() => act(() => toggleMultiSelect(only!.id), false)} />
        )}
        {single && !portfolio && (discoveryItem ? (
          <SheetItem
            icon={icon(<CornerDownRight size={18} />)}
            label="Set parent…"
            hint="Discovery options stay pre-commitment"
            disabled
            onSelect={() => {}}
          />
        ) : !parentLock ? (
          <SheetItem icon={icon(<CornerDownRight size={18} />)} label="Set parent…" onSelect={() => act(() => startParentPick(only!.id))} />
        ) : null)}
        {childTarget && (
          <SheetItem
            icon={icon(<Plus size={18} />)}
            label="New child card"
            onSelect={() =>
              act(() => addCard({ boardId, typeId: childTarget.typeId, laneId: childTarget.laneId, title: 'New card', parentId: only.id }))
            }
          />
        )}
        {single && only && !discoveryItem && isInitiativeItem(only, issueTypes) && !aggregating && (
          <SheetItem
            icon={icon(<CornerDownRight size={18} className="-scale-x-100" />)}
            label="Connect a card…"
            onSelect={() => act(() => startChildPick(only.id))}
          />
        )}
        {single && only && decompositionParent(only.id, edges) && (discoveryItem ? (
          <SheetItem
            icon={icon(<Unlink size={18} />)}
            label="Remove parent"
            hint="Discovery options stay pre-commitment"
            disabled
            onSelect={() => {}}
          />
        ) : (
          <SheetItem icon={icon(<Unlink size={18} />)} label="Remove parent" onSelect={() => act(() => setParent(only.id, null))} />
        ))}
        {canCommit && <SheetItem icon={icon(<ArrowUpRight size={18} />)} label="Commit to" trailing={more} onSelect={deeper('commit')} />}
        {canPromote && <SheetItem icon={icon(<ArrowUpRight size={18} />)} label="Convert to initiative" onSelect={() => act(requestPromote)} />}
        <SheetItem
          icon={icon(<Flag size={18} />)}
          label="Priority"
          hint={single && only?.priority ? PRIORITY_META[only.priority].label : undefined}
          trailing={more}
          onSelect={deeper('priority')}
        />
        {!selectionHasInitiative && <SheetItem icon={icon(<Tag size={18} />)} label="Type" trailing={more} onSelect={deeper('type')} />}
        {selectionAllInitiatives && <SheetItem icon={icon(<Shapes size={18} />)} label="Category" trailing={more} onSelect={deeper('category')} />}
        <SheetItem
          icon={icon(<CalendarClock size={18} />)}
          label="Target start"
          hint={single ? only?.targetStartDate : undefined}
          trailing={more}
          onSelect={deeper('start', single ? (only?.targetStartDate ?? '') : '')}
        />
        <SheetItem
          icon={icon(<CalendarClock size={18} />)}
          label="Target end"
          hint={single ? only?.targetEndDate : undefined}
          trailing={more}
          onSelect={deeper('end', single ? (only?.targetEndDate ?? '') : '')}
        />
        {!allBlocked && <SheetItem icon={icon(<Ban size={18} />)} label="Block…" trailing={more} onSelect={deeper('block')} />}
        {anyBlocked && <SheetItem icon={icon(<ShieldCheck size={18} />)} label="Unblock" onSelect={() => act(() => unblockItems(itemIds))} />}
        {single && only && !isInitiativeItem(only, issueTypes) && (
          <SheetItem
            icon={icon(<Copy size={18} />)}
            label="Duplicate"
            hint={cell ? undefined : 'Not in a cell on this board'}
            disabled={!cell}
            onSelect={() => act(() => duplicateCard(only.id, boardId))}
          />
        )}
        <SheetItem
          icon={icon(fileKind === 'archive' ? <Archive size={18} /> : <ArchiveX size={18} />)}
          label={fileWord}
          onSelect={() => act(requestArchive)}
        />
        {(!discoverySelection || itemIds.length > 1) && (
          <SheetItem
            icon={<Trash2 size={18} />}
            label="Delete"
            danger
            onSelect={() =>
              act(() =>
                askConfirm({
                  title: `Delete ${count} ${discoverySelection ? 'option' : 'card'}${count === 1 ? '' : 's'}?`,
                  body: "This can't be undone.",
                  confirmLabel: `Delete ${count}`,
                  danger: true,
                  onConfirm: () => useStore.getState().deleteItems(itemIds),
                }),
              )
            }
          />
        )}
      </Sheet>
    )
  }

  return (
    <>
      <div
        ref={menuRef}
        data-card-menu
        role="menu"
        aria-label="Card actions"
        onKeyDown={onArrow}
        style={{ top: menuTop, left: Math.min(x, window.innerWidth - 264) }}
        className="motion-menu fixed z-50 max-h-[70vh] w-64 overflow-y-auto rounded-lg border border-slate-200 bg-surface py-1 shadow-2xl"
      >
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 text-micro font-bold uppercase tracking-wide text-slate-600">
          <MoreHorizontal size={12} />
          {single ? (only?.title ?? 'Card') : `${count} cards`}
        </div>

        {held && (
          <p className="mx-2.5 mb-1 rounded-md bg-amber-50 px-2 py-1 text-meta text-amber-900">
            {held.holderName} has {single ? 'this card' : 'one of these cards'} open. Everything
            except moving it is theirs until they close it.
          </p>
        )}

        {/* Lineage, for one card: point at the initiative it rolls up to, rather than hunting
            for it in a list of every item by name. A portfolio reads outcomes, not the
            decomposition under them, so it does not offer the hierarchy edit. */}
        {single && !portfolio && (discoveryItem ? (
          <button
            disabled
            title="Discovery options stay pre-commitment: they have no parent until committed."
            className={cn(ITEM, 'cursor-not-allowed opacity-50')}
          >
            <span className="shrink-0 text-slate-400">
              <CornerDownRight size={13} />
            </span>
            <span className="flex-1">Set parent…</span>
          </button>
        ) : parentLock ? (
          <p role="status" className="mx-2.5 mb-1 rounded-md bg-indigo-50 px-2 py-1 text-meta text-indigo-900">
            {parentLock === 'serves_objective'
              ? `Serves ${mappedObjective?.title ?? 'an objective'}. A mapped initiative stays top-level; clear its objective before setting a parent.`
              : 'This item cannot take a parent.'}
          </p>
        ) : (
          <button className={ITEM} onClick={() => run(() => startParentPick(only!.id))}>
            <span className="shrink-0 text-slate-600">
              <CornerDownRight size={13} />
            </span>
            <span className="flex-1">Set parent…</span>
          </button>
        ))}
        {/* A new card under the initiative, with the parent set as it is made — the act a person
            means when they are looking at an outcome and the work does not exist yet. It lands in
            the board's own drop cell and opens for naming, like every other new card. */}
        {childTarget && (
          <button
            className={ITEM}
            onClick={() =>
              run(() =>
                addCard({
                  boardId,
                  typeId: childTarget.typeId,
                  laneId: childTarget.laneId,
                  title: 'New card',
                  parentId: only.id,
                }),
              )
            }
          >
            <span className="shrink-0 text-slate-600">
              <Plus size={13} />
            </span>
            <span className="flex-1">New child card</span>
          </button>
        )}
        {/* The same edge, named from the initiative: you are looking at an outcome and want to
            pull work under it, which is when the connection is actually in your head. Not on an
            aggregating board, which renders no cards workflow — there would be nothing to pick. */}
        {single && only && !discoveryItem && isInitiativeItem(only, issueTypes) && !aggregating && (
          <button className={ITEM} onClick={() => run(() => startChildPick(only.id))}>
            <span className="shrink-0 text-slate-600">
              <CornerDownRight size={13} className="-scale-x-100" />
            </span>
            <span className="flex-1">Connect a card…</span>
          </button>
        )}
        {single && only && decompositionParent(only.id, edges) && (
          <button
            disabled={discoveryItem}
            title={discoveryItem ? 'Discovery options stay pre-commitment: they have no parent until committed.' : undefined}
            className={cn(ITEM, discoveryItem && 'cursor-not-allowed opacity-50')}
            onClick={() => {
              if (!discoveryItem) run(() => setParent(only.id, null))
            }}
          >
            <span className={cn('shrink-0', discoveryItem ? 'text-slate-400' : 'text-slate-600')}>
              <Unlink size={13} />
            </span>
            <span className="flex-1">Remove parent</span>
          </button>
        )}
        {/* A card becoming an initiative is its own act, not a retype: the item keeps its id and
            history, and its placement leaves the cards flow for the initiatives section of its
            stage. Offered only where the domain would accept it. */}
        {canCommit && header('commit', <ArrowUpRight size={13} />, 'Commit to')}
        {canPromote && (
          <button className={ITEM} onClick={() => run(requestPromote)}>
            <span className="shrink-0 text-slate-600">
              <ArrowUpRight size={13} />
            </span>
            <span className="flex-1">Convert to initiative</span>
          </button>
        )}
        {/* An initiative does not live in a lane — it lives in a cell of a section, and moves
            between them. Offering a card's lanes for one would be offering the wrong tree. */}
        {!selectionHasInitiative && header('move', <FolderInput size={13} />, 'Move to lane')}
        {header('priority', <Flag size={13} />, 'Priority', single && only?.priority ? PRIORITY_META[only.priority].label : '')}
        {/* An initiative is not retyped: the type is what makes it one, and the
            initiatives workflow reads it. */}
        {!selectionHasInitiative && header('type', <Tag size={13} />, 'Type')}
        {selectionAllInitiatives && header('category', <Shapes size={13} />, 'Category')}
        {header('start', <CalendarClock size={13} />, 'Target start', single ? only?.targetStartDate ?? '' : '')}
        {header('end', <CalendarClock size={13} />, 'Target end', single ? only?.targetEndDate ?? '' : '')}
        {!allBlocked && header('block', <Ban size={13} />, 'Block…')}
        {anyBlocked && (
          <button className={ITEM} onClick={() => run(() => unblockItems(itemIds))}>
            <span className="shrink-0 text-slate-600">
              <ShieldCheck size={13} />
            </span>
            <span className="flex-1">Unblock</span>
          </button>
        )}

        <div className="my-1 border-t border-slate-100" />

        {/* The "copy me" template: a new card with this one's shape and none of its
            commitments. Absent for an initiative, which is defined by its type and reads in a
            section derived from the work below — a copy of it would have no cell it could
            read in. (The menu does not open at all while the board is being designed: a
            locked card opens nothing, and the store refuses a copy then regardless.) */}
        {single && only && !isInitiativeItem(only, issueTypes) && (
          cell ? (
            <button className={ITEM} onClick={() => run(() => duplicateCard(only.id, boardId))}>
              <span className="shrink-0 text-slate-600">
                <Copy size={13} />
              </span>
              <span className="flex-1">Duplicate</span>
            </button>
          ) : (
            // A copy lands in the original's cell, and this card is not in one here. Shown
            // rather than hidden, so the missing affordance explains itself.
            <span title="This card is not in a cell on this board">
              <button disabled className={cn(ITEM, 'cursor-not-allowed opacity-50')}>
                <span className="shrink-0 text-slate-400">
                  <Copy size={13} />
                </span>
                <span className="flex-1">Duplicate</span>
                <span className="text-micro text-slate-500">not in a cell here</span>
              </button>
            </span>
          )
        )}

        <button
          className={ITEM}
          onClick={() => run(requestArchive)}
          title={
            fileKind === 'discard'
              ? 'Discard the option into the Archive as discarded, unfinished'
              : fileKind === 'cancel'
                ? 'Cancel the unfinished work; finished cards are archived'
                : 'Archive it as completed work'
          }
        >
          <span className="shrink-0 text-slate-600">
            {fileKind === 'archive' ? <Archive size={13} /> : <ArchiveX size={13} />}
          </span>
          <span className="flex-1">{fileWord}</span>
        </button>
        {(!discoverySelection || itemIds.length > 1) && (
          <button
            className={cn(ITEM, 'text-rose-600 hover:bg-rose-50')}
            onClick={() =>
              run(() =>
                askConfirm({
                  title: `Delete ${count} ${discoverySelection ? 'option' : 'card'}${count === 1 ? '' : 's'}?`,
                  body: "This can't be undone.",
                  confirmLabel: `Delete ${count}`,
                  danger: true,
                  onConfirm: () => useStore.getState().deleteItems(itemIds),
                }),
              )
            }
          >
            <span className="shrink-0">
              <Trash2 size={13} />
            </span>
            <span className="flex-1">Delete</span>
          </button>
        )}
      </div>
      {flyout()}
    </>
  )
}
