import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useItemWarnings } from './item-panel/useItemWarnings'
import { WarningReason } from './WarningReason'
import { CardActionsMenu, type CardAction } from './item-panel/CardActionsMenu'
import { BoardTarget, IconButton, PANEL_LAYER, PlanRow, stageCount, usePanelLayer, whenLabel } from './item-panel/parts'
import { usePanelEntrance } from '@/lib/usePanelEntrance'
import { CommentsTab, HistoryTab } from './item-panel/tabs'
import { Attachments } from './item-panel/Attachments'
import { InitiativeInvolvement } from './item-panel/InitiativeInvolvement'
import { Archive, ArchiveX, ArrowLeftRight, ArrowRight, Ban, Bell, BellOff, CalendarClock, CalendarDays, Check, ChevronDown, ChevronUp, Copy, Flag, Hash, Link2, Lock, Minus, MoreHorizontal, Plus, RotateCcw, Send, SquareArrowOutUpRight, Trash2, TriangleAlert, UserRound, X } from 'lucide-react'
import {
  archiveOutcome,
  attributedObjectives,
  canDepend,
  checklistItems,
  decompositionParent,
  inDiscovery,
  dependenciesOf,
  dependentsOf,
  descendants,
  lineageOf,
  statusStageOf,
  type ArchiveOutcome,
  type Graph,
} from '@/domain/derive'
import { boardInitiativeCategories, boardTags, canServeObjective, cardTypes, initiativeCategoryById, isInitiativeItem, NONE_TYPE_ID, placementOn, portfolioBoardFor, tagsOf } from '@/domain/board'
import { effectiveStage, lanePath, STAGE_LABELS } from '@/domain/lanes'
import { commitTargets } from '@/domain/commit'
import { ageDays } from '@/domain/filters'
import { dueBeforeTargetWarning, dueDay, dueLabel, dueState, dueWhy } from '@/domain/due'
import { targetWindowReversed } from '@/domain/dates'
import { criteriaStates } from '@/domain/exitCriteria'
import { attentionSignals } from '@/domain/attention'
import { itemHasConnections } from '@/domain/connections'
import { offBoardContext } from '@/domain/offBoardNotice'
import { initiativeHierarchyReading } from '@/domain/initiativeHierarchy'
import { initiativeFlowReading } from '@/domain/initiativeFlow'
import { blockedSpans, cardFlowReading, cycleTimes, deliveredSince, flowRecordFromMoves, MIN_SAMPLE, percentile, windowStart, type StageMove } from '@/domain/metrics'
import { insertMention, mentionQueryAt, mentionedIds } from '@/domain/mentions'
import { cardReferenceMarkdown, cardReferenceMatches, cardReferenceReading, referenceQueryAt } from '@/domain/references'
/**
 * The description editor is a screen-sized dependency: TipTap and ProseMirror are most of the
 * drawer's chunk, and a reader opening a card to check a date should not download an editor first.
 * It arrives when the panel does, beside a read-only fallback with the same role and height, so the
 * drawer never jumps and a keyboard reader still finds a textbox (task 269).
 */
const DescriptionEditor = lazy(() =>
  import('./DescriptionEditor').then((module) => ({ default: module.DescriptionEditor })),
)
import { PRIORITY_META, PRIORITY_ORDER } from './PriorityBadge'
import { DueChip } from './DueChip'
import { TypeIcon, VocabularyMark } from './TypeIcon'
import { initiativeCategoryIconKey, issueTypeIconKey } from '@/domain/typeIcons'
import { FORMER_MEMBER, initialsOf, nameOfUser } from '@/domain/users'
import { BUCKET_DOT, chipColors, FLAG_BADGE, FLAG_BADGE_SHAPE, STAGE_DOT, STAGE_STACK, stageChip, TAG_PALETTE } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { useReturnFocus } from '@/lib/useDialogFocus'
import { usePresence, heldByOther } from '@/lib/presence'
import { StageProgressBar } from './StageProgressBar'
import { dropLease, takeLease } from '@/lib/lease'
import { useAuth } from '@/lib/auth'
import { useMay } from '@/lib/permissions'
import { usePulse } from '@/lib/usePulse'
import { itemOnArchivedBoard } from '@/domain/archivedBoard'
import { useSync } from '@/lib/sync'
import { fetchItemLog, fetchMovements, fetchWholeItemLog, mergeLog, movesOf, type BoardMove, type LogPage } from '@/lib/history'
import { SEED_TODAY } from '@/domain/seed'
import { isDemoWorkspace } from '@/lib/demo'
import { toggleWatch } from '@/lib/watch'
import { useStore, isBoardSurface, type ItemPanelTab } from '@/store'
import { buildBoardModel } from '@/domain/boardModel'
import { moveTargets } from '@/domain/columnStrip'
import { usePhone } from '@/lib/viewport'
import { closeThen, Sheet, SheetItem } from './Sheet'
import { filingConfirm, filingWord, type FilingKind } from '@/lib/filing'
import { TagInput } from './TagInput'
import { PersonAvatar } from './PersonAvatar'
import { DatePickerPopover } from './DatePickerPopover'
import { PersonPicker } from './PersonPicker'
import { ItemPicker } from './ItemPicker'
import { Field, ObjectiveSection, Section } from './ItemHierarchySections'
import { ParentPicker, type ParentOption } from './ParentPicker'
import type { Item, ItemLogEntry, Stage } from '@/domain/types'

/** The drawer's lower-case outcome badge for a filed item: archived, discarded or cancelled. */
function archiveBadge(outcome: ArchiveOutcome): string {
  return outcome === 'completed' ? 'archived' : outcome
}

/** Turn chosen `#Title` tokens in a comment into the same stable card links descriptions store. */
function linkPickedCards(text: string, picked: Array<{ id: string; label: string }>): string {
  let out = text
  for (const card of picked) {
    const token = `#${card.label}`
    let from = 0
    while (from <= out.length) {
      const at = out.indexOf(token, from)
      if (at < 0) break
      const before = at === 0 ? undefined : out[at - 1]
      const after = out[at + token.length]
      const starts = before === undefined || /[\s([{"'`]/.test(before)
      const ends = after === undefined || /[\s.,!?;:()[\]{}"'`]/.test(after)
      if (starts && ends) {
        out = `${out.slice(0, at)}${cardReferenceMarkdown(card.id, card.label)}${out.slice(at + token.length)}`
        break
      }
      from = at + token.length
    }
  }
  return out
}

interface Props {
  itemId: string
}

/** Dot colour per log event kind. */
const LOG_STYLES: Record<string, string> = {
  created: 'bg-slate-300',
  moved: 'bg-solid-sky-500',
  edited: 'bg-slate-400',
  linked: 'bg-violet-400',
  unlinked: 'bg-violet-200',
  blocked: 'bg-solid-rose-500',
  unblocked: 'bg-solid-emerald-500',
  noted: 'bg-indigo-400',
  limit: 'bg-solid-amber-500',
}

/**
 * The one field style: a white well on the card's grey ground. On a coarse pointer it is a
 * finger's height; a well that holds a text field gives the field the whole of it (`WELL_FIELD`), so
 * the part that takes the tap is the part that is drawn.
 */
const WELL = 'flex items-center gap-1.5 rounded-lg border border-slate-200 bg-surface px-2 py-1 pointer-coarse:min-h-11'
/** A well around a text field: the field is the height, not the well's padding. */
const WELL_FIELD = 'pointer-coarse:py-0'
/** A text field inside a well, on a coarse pointer. */
const FIELD_TAP = 'pointer-coarse:min-h-11'
const CHIP = 'flex select-none items-center gap-1 rounded-full py-0.5 pl-0.5 pr-1.5 text-meta font-medium text-slate-700 ring-1 ring-slate-200'

/** The delivery stages the progress bar counts, in the order it reads them. */
const STAGE_ORDER: Stage[] = ['committed', 'inProgress', 'done']

/** The stages in the order a board reads them, which is the order the work below is listed in. */
const CHILD_STAGE_ORDER: Stage[] = ['ideas', 'explore', 'readyToCommit', 'committed', 'inProgress', 'done']

/** The compact words a hierarchy child row uses for the attention signals. */
const ROW_SIGNAL_LABEL: Record<string, string> = {
  blocked: 'Blocked',
  waiting: 'Waiting',
  overdue: 'Overdue',
  dueSoon: 'Due soon',
  lateSubtask: 'Late sub-task',
  lateStart: 'Late start',
  stale: 'Stale',
  unassigned: 'Unowned',
}

const MINUTE_MS = 60_000
const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000

/**
 * A span as a person reads it at a glance: hours for less than a day, one decimal below ten days,
 * whole days above. `0m` is honest for a card made moments ago; a bare `0d` would not be.
 */
function spanLabel(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0m'
  if (ms < HOUR_MS) return `${Math.max(1, Math.round(ms / MINUTE_MS))}m`
  if (ms < DAY_MS) return `${Math.max(1, Math.round(ms / HOUR_MS))}h`
  const days = ms / DAY_MS
  return days < 10 ? `${Math.round(days * 10) / 10}d` : `${Math.round(days)}d`
}

/** A delivered date, without the year when it is this year: "12 Mar". */
function dayLabel(at: number): string {
  const date = new Date(at)
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString([], { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) })
}

export function ItemPanel({ itemId }: Props) {
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const boards = useStore((s) => s.boards)
  const flows = useStore((s) => s.flows)
  const issueTypes = useStore((s) => s.issueTypes)
  const objectives = useStore((s) => s.objectives)
  const periods = useStore((s) => s.periods)
  const keyResults = useStore((s) => s.keyResults)
  const users = useStore((s) => s.users)
  const close = useStore((s) => s.openItem)
  // Beside the board the panel is not modal, so focus is not trapped here — but when it closes the
  // caret goes back to the card that opened it. On a handheld screen it covers the board and is a
  // dialog, which keeps the caret inside until it closes.
  useReturnFocus()
  const panelRef = useRef<HTMLElement>(null)
  const layer = usePanelLayer(panelRef, () => close(null))
  const entrance = usePanelEntrance()
  const setItemFields = useStore((s) => s.setItemFields)
  const setInitiativeCategory = useStore((s) => s.setInitiativeCategory)
  const setDueDate = useStore((s) => s.setDueDate)
  const setExternalLink = useStore((s) => s.setExternalLink)
  const setParent = useStore((s) => s.setParent)
  const addChecklistEntry = useStore((s) => s.addChecklistEntry)
  const toggleChecklistEntry = useStore((s) => s.toggleChecklistEntry)
  const toggleCriterionCheck = useStore((s) => s.toggleCriterionCheck)
  const setChecklistEntryAssignee = useStore((s) => s.setChecklistEntryAssignee)
  const setChecklistEntryDue = useStore((s) => s.setChecklistEntryDue)
  const setChecklistEntryText = useStore((s) => s.setChecklistEntryText)
  const removeChecklistEntry = useStore((s) => s.removeChecklistEntry)
  const addDependency = useStore((s) => s.addDependency)
  const setAttribution = useStore((s) => s.setAttribution)
  const blockItem = useStore((s) => s.blockItem)
  const unblockItem = useStore((s) => s.unblockItem)
  const addLogNote = useStore((s) => s.addLogNote)
  const logTextEdit = useStore((s) => s.logTextEdit)
  const removeDependency = useStore((s) => s.removeDependency)
  const archiveItem = useStore((s) => s.archiveItem)
  const commitOption = useStore((s) => s.commitOption)
  const openCommitPicker = useStore((s) => s.openCommitPicker)
  const unarchiveItem = useStore((s) => s.unarchiveItem)
  const deleteItem = useStore((s) => s.deleteItem)
  const duplicateCard = useStore((s) => s.duplicateCard)
  const setView = useStore((s) => s.setView)
  const toggleItemTag = useStore((s) => s.toggleItemTag)
  const addTag = useStore((s) => s.addTag)
  const askConfirm = useStore((s) => s.askConfirm)
  const showDiscovery = useStore((s) => s.showDiscovery)
  const showEndToEnd = useStore((s) => s.showEndToEnd)
  const boardSurface = useStore(isBoardSurface)
  const workingSurface = boardSurface || showDiscovery
  const readOnlyPanel = useStore((s) => s.readOnlyPanel)
  const readOnlyEndToEnd = readOnlyPanel && showEndToEnd
  const showTimeline = useStore((s) => s.showTimeline)
  const addAssignee = useStore((s) => s.addAssignee)
  const boardId = useStore((s) => s.itemPanelBoardId ?? s.boardId)
  const viewedBoardId = useStore((s) => s.boardId)
  // A card whose own placement is on another board is read-only here until the reader opens that
  // board: the labels and fields on this panel belong to the board in front of them, not to the
  // one that owns the work.
  const homeBoardId = placements.find((placement) => placement.itemId === itemId)?.boardId
  const offOwnBoard = Boolean(homeBoardId && homeBoardId !== viewedBoardId)
  const flowWindow = useStore((s) => s.flowWindow)
  const metricsFlowId = useStore((s) => s.metricsFlowId)
  const metricsTypeId = useStore((s) => s.metricsTypeId)
  const portfolioBoard = useStore((s) => portfolioBoardFor(s.boards, s.itemPanelBoardId ?? s.boardId))
  const onPortfolioBoard = Boolean(portfolioBoard && portfolioBoard.id === boardId)
  const selectBoard = useStore((s) => s.selectBoard)
  const connectionScopeId = useStore((s) => s.connectionScopeId)
  const setConnectionScope = useStore((s) => s.setConnectionScope)
  const titleFocusItemId = useStore((s) => s.titleFocusItemId)
  const clearTitleFocus = useStore((s) => s.clearTitleFocus)
  // A watch is not a permission — a Viewer can watch — so this is not behind `canWrite`.
  const watching = useStore((s) => s.watchedItemIds.includes(itemId))

  const tab = useStore((s) => s.panelTab)
  const setTab = useStore((s) => s.setPanelTab)
  const commentFocusId = useStore((s) => s.commentFocusId)
  // The card's history from the server: `undefined` while asking, `null` when this deployment has
  // nobody to ask. A page of it is merged with what this browser already has, because the drawer
  // may be opened on a card whose log arrived with the workspace (a static build) or never did.
  const [historyPage, setHistoryPage] = useState<LogPage | null | undefined>(undefined)
  const [historyBusy, setHistoryBusy] = useState(false)
  const recordHistory = useStore((s) => s.recordHistory)
  const [moreOpen, setMoreOpen] = useState(false)
  const [overviewDetailsOpen, setOverviewDetailsOpen] = useState(false)
  const moreBtnRef = useRef<HTMLButtonElement>(null)
  const [priorityOpen, setPriorityOpen] = useState(false)
  const [typeOpen, setTypeOpen] = useState(false)
  const [categoryOpen, setCategoryOpen] = useState(false)
  const priorityMenuRef = useRef<HTMLDivElement>(null)
  const typeMenuRef = useRef<HTMLDivElement>(null)
  const categoryMenuRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLTextAreaElement>(null)
  const [blockOpen, setBlockOpen] = useState(false)
  // Which warning's affected work is open. Closed by default: the chip row is the summary, and
  // the cards behind a chip are what you ask for, not what you are given.
  const [blockReason, setBlockReason] = useState('')
  const [note, setNote] = useState('')
  const [noteCaret, setNoteCaret] = useState(0)
  const [mentionActive, setMentionActive] = useState(0)
  // The token a person dismissed with Escape. It reopens when the text or caret moves to another
  // `@`, so dismissing one suggestion list does not turn mentions off for the note.
  const [mentionDismissed, setMentionDismissed] = useState<number | null>(null)
  const pickedCardRefs = useRef<Array<{ id: string; label: string }>>([])
  const noteRef = useRef<HTMLInputElement>(null)
  const commentsEnd = useRef<HTMLDivElement>(null)
  const [newSubtask, setNewSubtask] = useState('')
  // Free text is logged once, when the field is left: a title is typed a letter at a time, and
  // a history of every keystroke is not a history. See `logTextEdit`.
  const textEditRef = useRef<{ id: string; field: 'title' | 'description'; before: string } | null>(null)
  const [titleEditing, setTitleEditing] = useState(false)
  const startTextEdit = (id: string, field: 'title' | 'description', before: string) => {
    textEditRef.current = { id, field, before }
  }
  const endTextEdit = (field: 'title' | 'description') => {
    const edit = textEditRef.current
    if (!edit || edit.field !== field) return
    logTextEdit(edit.id, field, edit.before)
    textEditRef.current = null
  }
  const [editingEntry, setEditingEntry] = useState<string | null>(null)
  const [entryDraft, setEntryDraft] = useState('')
  // The entry whose person menu is open, where it sits, and the button that opened it (focus
  // returns there). The menu is fixed like the swatch panels — the drawer scrolls.
  const [personEntry, setPersonEntry] = useState<string | null>(null)
  const [personAt, setPersonAt] = useState<{ left: number; top: number } | null>(null)
  const personTriggerRef = useRef<HTMLButtonElement | null>(null)
  const personPanelRef = useRef<HTMLDivElement>(null)
  // The entry whose date picker is open, its trigger's rect, and the button to refocus.
  const [dateEntry, setDateEntry] = useState<string | null>(null)
  const [dateAnchor, setDateAnchor] = useState<{ left: number; right: number; top: number; bottom: number } | null>(null)
  const dateTriggerRef = useRef<HTMLButtonElement | null>(null)
  const closeDate = () => {
    setDateEntry(null)
    dateTriggerRef.current?.focus()
  }
  const openDate = (entryId: string, trigger: HTMLButtonElement) => {
    dateTriggerRef.current = trigger
    if (dateEntry === entryId) {
      setDateEntry(null)
      return
    }
    const rect = trigger.getBoundingClientRect()
    setDateAnchor({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom })
    setDateEntry(entryId)
  }
  const closePerson = () => {
    setPersonEntry(null)
    personTriggerRef.current?.focus()
  }
  const openPerson = (entryId: string, trigger: HTMLButtonElement) => {
    personTriggerRef.current = trigger
    if (personEntry === entryId) {
      setPersonEntry(null)
      return
    }
    const rect = trigger.getBoundingClientRect()
    const WIDTH = 224
    const HEIGHT = Math.min(272, (users.length + 1) * 37 + 18)
    const left = Math.min(Math.max(8, rect.right - WIDTH), window.innerWidth - WIDTH - 8)
    const below = rect.bottom + 4
    const top = below + HEIGHT > window.innerHeight - 8 ? Math.max(8, rect.top - HEIGHT - 4) : below
    setPersonAt({ left, top })
    setPersonEntry(entryId)
  }
  useEffect(() => {
    if (!personEntry) return
    const away = (event: MouseEvent) => {
      if (personPanelRef.current?.contains(event.target as Node) || personTriggerRef.current?.contains(event.target as Node)) return
      setPersonEntry(null)
    }
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      // The menu's Escape, not the drawer's: heard in the capture phase and stopped, the
      // way the swatch panels hear theirs.
      event.preventDefault()
      event.stopPropagation()
      closePerson()
    }
    const close = () => setPersonEntry(null)
    document.addEventListener('mousedown', away)
    window.addEventListener('keydown', key, true)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => {
      document.removeEventListener('mousedown', away)
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
    // closePerson reads only refs and state setters, so the entry id is the whole dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [personEntry])
  // The link is typed before it is a link: two fields committed on blur, so a half-typed address is
  // never written and never logged. The draft is dropped when another card opens.
  const [linkDraft, setLinkDraft] = useState<{ label: string; url: string } | null>(null)
  const [linkError, setLinkError] = useState<string | undefined>(undefined)
  const [dateError, setDateError] = useState<string | undefined>(undefined)
  useEffect(() => {
    setLinkDraft(null)
    setLinkError(undefined)
    setDateError(undefined)
    setMoreOpen(false)
    setTypeOpen(false)
    setCategoryOpen(false)
  }, [itemId])
  // A menu that covers the fields below gets out of the way when the person goes elsewhere. The
  // trigger is inside the wrapper, so its own click still toggles rather than closing twice.
  useEffect(() => {
    if (!typeOpen) return
    const away = (event: PointerEvent) => {
      if (!typeMenuRef.current?.contains(event.target as Node)) setTypeOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setTypeOpen(false)
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', escape, true)
    }
  }, [typeOpen])
  useEffect(() => {
    if (!categoryOpen) return
    const away = (event: PointerEvent) => {
      if (!categoryMenuRef.current?.contains(event.target as Node)) setCategoryOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setCategoryOpen(false)
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', escape, true)
    }
  }, [categoryOpen])
  // Priority obeys the same dismissal rules, so it cannot sit open under Type.
  useEffect(() => {
    if (!priorityOpen) return
    const away = (event: PointerEvent) => {
      if (!priorityMenuRef.current?.contains(event.target as Node)) setPriorityOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setPriorityOpen(false)
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', escape, true)
    }
  }, [priorityOpen])
  // Escape closes the editor without saving, and the blur that follows must not put the text
  // back. A ref rather than state, because the blur can arrive before a render.
  const abandoned = useRef(false)

  const graph: Graph = { items, edges, links, placements, lanes }
  // The same derived model the board builds — a drawer reads one item's rollup and its children
  // on every keystroke in the description, and each of those walked the whole subtree. Built once
  // per change to the work, never per render.
  const model = useMemo(() => buildBoardModel(graph), [items, edges, links, placements, lanes])
  const item = items.find((i) => i.id === itemId)
  const boardArchived = Boolean(item && itemOnArchivedBoard(boards, placements, item.id))
  // Filing away names the outcome: finished work is archived, an unfinished discovery option is
  // discarded, and an unfinished delivery item is cancelled.
  const complete = Boolean(item) && model.rollup.get(itemId)?.bucket === 'done'
  // The lease: a card somebody has open is locked to everybody else, so *opening* the drawer is
  // what takes the pen. Somebody else's pen closes the fields; this tab's own is asked for here,
  // with the edit-intent handlers below as the retry after a lapse.
  const locks = usePresence((s) => s.locks)
  const held = heldByOther(locks, itemId)
  const account = useAuth((s) => s.user)
  // The lock route answers a refusal with the holder's name, which is fresher than the feed: the
  // feed is a poll, and a drawer that turns read-only only on the next poll is a drawer that
  // offered fields it was about to refuse.
  const [penRefused, setPenRefused] = useState<{ holderName?: string; holderId?: string } | undefined>(undefined)
  // What this person may do here. A Viewer reads the card and leaves a note; everything that
  // changes it is closed rather than dropped, because a field that is missing says less than a
  // field that is closed and a sentence saying why.
  const may = useMay()
  const canWrite = may('item.write') && !boardArchived
  // The Archive reads filed work. Nothing there is edited: filed-away fields are closed until it
  // is restored, and its warnings are not raised for work that has left play.
  const archived = Boolean(item?.archived)
  const justBlocked = usePulse(Boolean(item?.blocked && !archived))
  const archivedLabel = archived && item ? archiveBadge(archiveOutcome(item, graph)) : undefined
  // Somebody else's pen: the presence feed when it has arrived, the lock route's refusal when it
  // has not. `mine` is the same person's other tab, which is told rather than shut out.
  const pen = held
    ? { holderName: held.holderName, mine: held.userId === account?.id }
    : penRefused
      ? { holderName: penRefused.holderName, mine: penRefused.holderId === account?.id }
      : undefined
  const locked = Boolean(pen) || !canWrite || archived || boardArchived || offOwnBoard || readOnlyEndToEnd
  useEffect(() => {
    if (locked) setMoreOpen(false)
  }, [locked])
  const refusal = useSync((s) => s.refusals[itemId])

  // Opening a card takes its pen. A Viewer and an archived card take nothing — neither may write,
  // and a reader must never lock an author out. `held` is a dependency so the drawer takes the pen
  // by itself the moment the person who had it closes the card.
  const present = Boolean(item)
  useEffect(() => {
    if (!account || !present || !canWrite || archived || held || offOwnBoard || readOnlyEndToEnd) return
    let live = true
    void takeLease(itemId).then((answer) => {
      if (!live) return
      // Unreachable is not a refusal: an offline drawer stays editable, and the queue holds it.
      setPenRefused(
        answer.ok || answer.unreachable
          ? undefined
          : { holderName: answer.holderName, holderId: answer.holderId },
      )
    })
    return () => {
      live = false
    }
  }, [account, present, itemId, canWrite, archived, held, offOwnBoard, readOnlyEndToEnd])

  // A refusal is a snapshot, not a verdict. If the presence feed never shows the holder — a hidden
  // tab that stopped polling, a lease that lapsed unseen — ask again rather than leaving the drawer
  // closed to this person for as long as it stays open.
  useEffect(() => {
    if (!penRefused || held || !account || !canWrite || archived || offOwnBoard || readOnlyEndToEnd) return
    const timer = setInterval(() => {
      void takeLease(itemId).then((answer) => {
        if (answer.ok) setPenRefused(undefined)
      })
    }, 10_000)
    return () => clearInterval(timer)
  }, [penRefused, held, account, itemId, canWrite, archived, offOwnBoard, readOnlyEndToEnd])

  // A card just made asks for its title once. The placeholder is selected so typing replaces it,
  // and the request is consumed even if the field cannot take focus (a reader, a held card).
  useEffect(() => {
    if (titleFocusItemId !== itemId || !item) return
    const input = titleRef.current
    if (input && !locked) {
      input.focus()
      input.select()
    }
    clearTitleFocus()
  }, [titleFocusItemId, itemId, item, locked, clearTitleFocus])

  // The title wraps onto as many lines as it needs and grows its own box, so a long title stays
  // whole inside the narrow drawer instead of scrolling out of sight in a single-line field.
  useLayoutEffect(() => {
    const field = titleRef.current
    if (!field) return
    const fit = () => {
      field.style.height = 'auto'
      // scrollHeight leaves the border out; the field is border-box, so add it back or the last
      // line can be clipped by a pixel.
      const border = field.offsetHeight - field.clientHeight
      field.style.height = `${field.scrollHeight + border}px`
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [item?.title, itemId])

  // What this item breaks down into, and the two lists a picker offers. They are derived from the
  // graph, so they are found when it changes — not on every render of the drawer, and not at all
  // for a picker nobody has opened.
  const childItems = useMemo(() => {
    if (!item) return []
    return (model.childrenOf.get(item.id) ?? [])
      .map((id) => model.itemsById.get(id))
      .filter((i): i is Item => Boolean(i))
  }, [model, item?.id])
  const dependencyCandidates = useMemo(
    () =>
      item && tab === 'hierarchy'
        ? items
            .filter((i) => canDepend(item.id, i.id, graph))
            .sort((a, b) => a.title.localeCompare(b.title))
        : [],
    [item?.id, tab, items, edges, links, placements, lanes],
  )
  // Card mentions are derived from the descriptions themselves, so the drawer and the backlink
  // rows read the same tokens a chip renders.
  const referenceReading = useMemo(() => {
    if (!item) return { references: [], referencedBy: [] }
    const titles = new Map(items.map((entry) => [entry.id, entry.title]))
    return cardReferenceReading(item, items, { card: (id) => titles.get(id) })
  }, [item, items])

  // A refusal that was only a lease ends when the lease does: the card is editable again without
  // anybody having to press anything. This tab's own pen does not count — taking it back is the
  // end of the conflict, not a continuation of it.
  useEffect(() => {
    if (refusal?.reason !== 'held') return
    if (heldByOther(locks, itemId)) return
    useSync.getState().forget(itemId)
  }, [refusal?.reason, locks, itemId])

  // The drawer reads a card's whole log, not its first page: the Flow reading must not report a
  // shorter age than the card has had. Every page is followed behind the existing skeleton, and a
  // deployment with no history answers `undefined` — the card's own log is then what is shown.
  // The panel is keyed by item id, so a different card gets a fresh read.
  useEffect(() => {
    let live = true
    setHistoryPage(undefined)
    void fetchWholeItemLog(itemId).then((page) => {
      if (!live) return
      setHistoryPage(page ?? null)
      if (page?.entries.length) recordHistory(itemId, page.entries)
    })
    return () => {
      live = false
    }
  }, [itemId, recordHistory])

  // A read that stopped part-way leaves a cursor, and the Flow & History tab still offers the rest.
  // This is the manual continuation, not the normal path.
  const loadEarlier = async () => {
    if (!historyPage?.nextCursor || historyBusy) return
    setHistoryBusy(true)
    const page = await fetchItemLog(itemId, historyPage.nextCursor)
    setHistoryBusy(false)
    if (!page) return
    setHistoryPage((current) =>
      current ? { entries: mergeLog(current.entries, page.entries), nextCursor: page.nextCursor, total: page.total } : current,
    )
    recordHistory(itemId, page.entries)
  }

  // The demo is a fixed snapshot, so it is read at the demo's own today. A real workspace is read
  // now. This is the same clock the Flow view uses, so the drawer and the board cannot disagree.
  const now = useMemo(
    () => (isDemoWorkspace({ boards, flows, lanes, items, placements }) ? SEED_TODAY : Date.now()),
    [boards, flows, lanes, items, placements],
  )

  // The board's moves, for the comparison line. A static deployment answers nothing and the local
  // logs are the fallback; the reading itself never uses this for the card's own clocks.
  const [boardMoves, setBoardMoves] = useState<{ moves: BoardMove[]; truncated: boolean } | null | undefined>(undefined)
  useEffect(() => {
    if (!workingSurface) {
      setBoardMoves(null)
      return
    }
    let live = true
    setBoardMoves(undefined)
    void fetchMovements(boardId).then((answer) => {
      if (live) setBoardMoves(answer ?? null)
    })
    return () => {
      live = false
    }
  }, [boardId, workingSurface])

  /**
   * Every move this browser can see, keyed by card: the board's read plus each card's local log.
   * `undefined` while the board's moves are still being asked for; otherwise a card with no moves
   * is known not to have any here, which is different from not knowing.
   */
  const movesByItem = useMemo(() => {
    if (boardMoves === undefined) return undefined
    const map = new Map<string, StageMove[]>()
    for (const move of boardMoves?.moves ?? []) {
      const list = map.get(move.itemId) ?? []
      list.push({
        at: move.at,
        to: move.toStage,
        ...(move.fromStage ? { from: move.fromStage } : {}),
        ...(move.toLaneKind ? { kind: move.toLaneKind } : {}),
      })
      map.set(move.itemId, list)
    }
    for (const entry of items) {
      for (const logEntry of entry.log ?? []) {
        if (logEntry.kind !== 'moved' || !logEntry.toStage) continue
        const list = map.get(entry.id) ?? []
        list.push({
          at: logEntry.at,
          to: logEntry.toStage,
          ...(logEntry.fromStage ? { from: logEntry.fromStage } : {}),
          ...(logEntry.toLaneKind ? { kind: logEntry.toLaneKind } : {}),
        })
        map.set(entry.id, list)
      }
    }
    for (const list of map.values()) list.sort((a, b) => a.at - b.at)
    return map
  }, [boardMoves, items])

  /**
   * The delivered sample the board's Flow view would read, with the same window, flow and type.
   * Only its p85 is wanted here, and only when the sample can carry a percentile at all. Returns
   * `undefined` while the moves are loading, on a static deployment, and below `MIN_SAMPLE`.
   */
  const boardSample = useMemo(() => {
    if (!movesByItem) return undefined
    const laneOnBoard = new Map(
      placements.filter((placement) => placement.boardId === boardId).map((placement) => [placement.itemId, placement.laneId]),
    )
    const initiativeType = issueTypes.find((type) => type.name === 'Initiative')?.id
    const flowFilter = metricsFlowId && lanes.some((lane) => lane.boardId === boardId && lane.flowId === metricsFlowId) ? metricsFlowId : null
    const typeFilter = metricsTypeId && items.some((entry) => entry.typeId === metricsTypeId) ? metricsTypeId : null
    const cards = [...laneOnBoard.keys()]
      .map((id) => items.find((entry) => entry.id === id))
      .filter((entry): entry is Item => Boolean(entry) && entry!.typeId !== initiativeType)
      .filter((entry) => flowFilter === null || lanes.find((lane) => lane.id === laneOnBoard.get(entry.id))?.flowId === flowFilter)
      .filter((entry) => typeFilter === null || entry.typeId === typeFilter)
    const records = cards.map((card) =>
      flowRecordFromMoves(card, effectiveStage(lanes, laneOnBoard.get(card.id)!), movesByItem.get(card.id) ?? []),
    )
    const since = windowStart(flowWindow, now)
    const cycles = cycleTimes(deliveredSince(records, since))
    if (cycles.length < MIN_SAMPLE) return undefined
    const p85 = percentile(cycles, 85)
    return p85 === undefined ? undefined : { n: cycles.length, p85 }
  }, [movesByItem, placements, boardId, items, issueTypes, metricsFlowId, metricsTypeId, lanes, flowWindow, now])

  if (!item) return null
  const optionPlacement = placements.find((placement) => placement.itemId === item.id && placement.boardId === boardId)
  const optionLane = optionPlacement ? lanes.find((lane) => lane.id === optionPlacement.laneId) : undefined
  const optionFlow = optionLane ? flows.find((flow) => flow.id === optionLane.flowId) : undefined
  const isDiscoveryOption = optionFlow?.kind === 'discovery'

  const editTargetDate = (field: 'targetStartDate' | 'targetEndDate', value: string) => {
    const next = value || undefined
    const nextStart = field === 'targetStartDate' ? next : item.targetStartDate
    const nextEnd = field === 'targetEndDate' ? next : item.targetEndDate
    if (targetWindowReversed(nextStart, nextEnd)) {
      setDateError(
        field === 'targetStartDate'
          ? `Target start can’t be after target end (${dueDay(nextEnd!)}). Change or clear Target end first.`
          : `Target end can’t be before target start (${dueDay(nextStart!)}). Change or clear Target start first.`,
      )
      return
    }
    if (!setItemFields(item.id, { [field]: next })) {
      setDateError('That date could not be saved. Use a real calendar day and keep Target start on or before Target end.')
      return
    }
    setDateError(undefined)
  }
  const windowError = targetWindowReversed(item.targetStartDate, item.targetEndDate)
    ? 'Target start can’t be after target end. Change one of these dates to fix the plan.'
    : undefined
  const shownDateError = dateError ?? windowError
  const dateWarning = !archived && !complete ? dueBeforeTargetWarning(item) : undefined

  // Filing a parent files its whole subtree. A person pressing that on an initiative should see
  // the cascade before it happens; a card with nothing below it files in one press when archived.
  // Discarding and cancelling ask for an optional reason even with no children: the archive keeps
  // the verdict, and this is where the person can say why.
  const requestArchive = () => {
    const below = descendants(item.id, graph)
    const kind: FilingKind = isDiscoveryOption ? 'discard' : complete ? 'archive' : 'cancel'
    if (below.length === 0 && kind === 'archive') {
      archiveItem(item.id)
      return
    }
    askConfirm(
      filingConfirm({
        kind,
        count: 1,
        below: below.length,
        name: item.title,
        onConfirm: (note) => archiveItem(item.id, note),
      }),
    )
  }

  const type = issueTypes.find((t) => t.id === item.typeId) ?? { id: item.typeId, name: 'Item', color: '#64748b' }
  const parentId = decompositionParent(item.id, edges)
  const parent = parentId ? items.find((i) => i.id === parentId) : undefined
  const children = childItems
  const dependencies = dependenciesOf(item.id, graph)
  const dependents = dependentsOf(item.id, graph)
  const attributed = attributedObjectives(item.id, edges, objectives)
  // A mapped initiative is a root by rule; the drawer asks the same shared question the store
  // does, so an explanation and the write cannot disagree about why.
  const roll = model.rollup.get(item.id)!
  const stage = roll.bucket
  // What this browser knew, plus the pages the drawer read. Ascending.
  const log = mergeLog(item.log, historyPage?.entries)
  // A note is a comment in the conversation; everything else is a change in the record. The two
  // tabs read the same log, split by what a reader is looking for.
  const comments = log.filter((entry) => entry.kind === 'noted')
  const historyEntries = log.filter((entry) => entry.kind !== 'noted')
  const focusedComment = useRef<string | null>(null)
  // A mention in My work opens the card on Comments and names one entry. Scroll to it once the
  // entry is in the log — on an instance the whole log may still be arriving — and mark it while
  // the drawer is open on this card.
  useEffect(() => {
    if (tab !== 'comments' || !commentFocusId || focusedComment.current === commentFocusId) return
    if (!comments.some((entry) => entry.id === commentFocusId)) return
    focusedComment.current = commentFocusId
    const frame = requestAnimationFrame(() => {
      const target = [...document.querySelectorAll<HTMLElement>('[data-comment-entry]')].find(
        (element) => element.dataset.commentEntry === commentFocusId,
      )
      target?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    })
    return () => cancelAnimationFrame(frame)
  }, [tab, commentFocusId, comments])
  const historyTotal = historyPage?.total ?? log.length
  const historyLoading = historyPage === undefined && log.length === 0
  const itemPlacements = placements.filter((p) => p.itemId === item.id)
  const discoveryItem = inDiscovery(item.id, graph)

  const initiativeTypeId = issueTypes.find((t) => t.name === 'Initiative')?.id
  const isInitiative = Boolean(initiativeTypeId && item.typeId === initiativeTypeId)

  /* ---- The Flow reading ---------------------------------------------------------------
     A card's own moves, scoped to the board the drawer is open on when it is placed there.
     A card read from another board's band, or with no placement, falls back to the whole log
     and says "All boards" rather than pretending one flow is another. An initiative gets the
     rollup reading instead; it has no cycle of its own. */
  const boardPlacement = itemPlacements.find((placement) => placement.boardId === boardId)
  const scoped = workingSurface && Boolean(boardPlacement)
  const scopedLog = scoped
    ? log.filter((entry) => entry.boardId === undefined || entry.boardId === boardId)
    : log
  const scopedStage: Stage =
    (scoped && boardPlacement ? effectiveStage(lanes, boardPlacement.laneId) : stage) ?? stage
  const flowPath = boardPlacement ? lanePath(lanes, boardPlacement.laneId) : []
  const currentCell = scoped ? flowPath.at(-1) ?? STAGE_LABELS[scopedStage] : STAGE_LABELS[scopedStage]
  const flowScope = scoped ? boards.find((board) => board.id === boardId)?.name ?? 'This board' : 'All boards'
  const earliestLogged = scopedLog.length > 0 ? Math.min(...scopedLog.map((entry) => entry.at)) : undefined
  const historyPartial = Boolean(historyPage?.nextCursor)
  const historyLate = earliestLogged !== undefined && earliestLogged > item.createdAt + DAY_MS
  const cardRecord = isInitiative
    ? undefined
    : flowRecordFromMoves(item, scopedStage, movesOf(scopedLog), blockedSpans(scopedLog, item.createdAt))
  const cardReading = cardRecord
    ? cardFlowReading(cardRecord, scopedLog, now, scoped ? boardId : undefined)
    : undefined
  const initiativeReading = isInitiative ? initiativeFlowReading(item, graph, movesByItem, now) : undefined
  const isSubtask = item.typeId === issueTypes.find((t) => t.name === 'Sub-task')?.id
  // Two types belong to the system rather than the user, so the control is not offered.
  const typeIsFixed = isInitiative || isSubtask
  // An objective is served by a root initiative — one with no decomposition parent, wherever its
  // board sits. A nested initiative inherits its parent's objective (said in the panel), so the
  // model refuses it (`setAttribution`), and the panel offers the control only where it works.
  const canServe = isInitiative && canServeObjective(item, graph, issueTypes)
  // A copy lands in the original's cell, so Duplicate needs one: this card, in a cell of the
  // board in front of us. Everywhere else there is nothing for a copy to land on.
  const duplicateCell = placementOn(placements, item.id, boardId)
  const canDuplicate = workingSurface && Boolean(duplicateCell)
  const duplicateReason = workingSurface
    ? 'This card is not in a cell on this board.'
    : 'Open this card from its board to copy it.'
  // The categories this board offers, and the one this initiative carries — which may come from
  // another board, since an initiative can be placed on more than one.
  const categories = boardInitiativeCategories(boards.find((b) => b.id === boardId))
  // Tags are the board's, and a board that defines none offers none — the select then says so.
  const boardTagList = boardTags(boards.find((b) => b.id === boardId))
  const itemTags = tagsOf(boards, item)
  const category = initiativeCategoryById(boards, item.initiativeCategoryId)
  const typeName = (id: string) => issueTypes.find((t) => t.id === id)?.name ?? 'Item'
  const typeColor = (id: string) => issueTypes.find((t) => t.id === id)?.color ?? '#64748b'
  const userById = (id: string) => users.find((u) => u.id === id)
  // A card's sub-tasks are lines of the card rather than items: they have no placement, no WIP and
  // no status beyond ticked, so there is nothing for a type or a board to say about them.
  const checklist = checklistItems(item)
  // The criteria of the cell this card sits in on the board that is open — its own and its
  // ancestors' — and which are still open.
  const exitCriteria = criteriaStates(item, lanes, boardPlacement?.laneId)
  const openExitCriteria = exitCriteria.filter((criterion) => !criterion.done)
  const showExitCriteriaSources = exitCriteria.some((criterion) => criterion.laneId !== boardPlacement?.laneId)
  // An open sub-task past its day reads as the late words in the warning colour, not the bare
  // date: the same reading the card's warning carries, at the row it is about.
  const lateDueWords = new Map<string, { label: string; why: string }>()
  for (const entry of checklist) {
    if (entry.done) continue
    const due = dueState(entry.dueDate, false)
    if (due?.tone === 'overdue') lateDueWords.set(entry.id, { label: dueLabel(due), why: dueWhy(due) })
  }
  const addSubtask = () => {
    const text = newSubtask.trim()
    if (!text) return
    addChecklistEntry(item.id, text)
    setNewSubtask('')
  }
  const startEditingEntry = (entryId: string, text: string) => {
    abandoned.current = false
    setEntryDraft(text)
    setEditingEntry(entryId)
  }
  const saveEntry = (entryId: string) => {
    if (abandoned.current) {
      abandoned.current = false
      return
    }
    setChecklistEntryText(item.id, entryId, entryDraft)
    setEditingEntry(null)
  }
  // The chain from the root down to this item, plus the OKRs its ancestors map to.
  const lineage = lineageOf(item.id, graph)
  const lineageObjectives = [
    ...new Map(
      lineage.flatMap((n) => attributedObjectives(n.id, edges, objectives)).map((o) => [o.id, o]),
    ).values(),
  ]
  const connectionsOnItem = connectionScopeId === item.id
  // Connections draw hierarchy and dependency edges only: a card with neither anywhere in the
  // workspace has nothing for this button to scope, so it stays visible but disabled.
  const hasConnections = itemHasConnections(graph, item.id)
  const boardOf = (id: string) =>
    boards.find((b) => b.id === placements.find((p) => p.itemId === id)?.boardId)
  // Where this item actually sits — its own board, never the one behind the panel. The two differ
  // whenever the panel was opened from somewhere that is not a board: a dashboard row, a band on
  // another board, a search result. That difference is the only thing the header has to say about
  // it, so it is the only time it says anything.
  const itemBoard = boardOf(item.id)
  const viewedBoard = boards.find((b) => b.id === viewedBoardId)
  // A Timeline of the card's own board is still that board's view: the drawer stays editable and
  // needs no off-board notice. A card from another board opened here still says where it lives.
  const sameBoardTimeline = showTimeline && itemBoard?.id === viewedBoardId
  const sameBoardEndToEnd = showEndToEnd && itemBoard?.id === viewedBoardId
  // A board to go to only when it is not the one already in front of us.
  const somewhereToGo = !sameBoardTimeline && !sameBoardEndToEnd && (workingSurface === false || itemBoard?.id !== viewedBoardId)
  // Where a card that is not on the board in front of the reader is actually coming from: a
  // program linked workflow, the external dependencies band, another surface, or nowhere visible.
  const noticeContext = useMemo(
    () =>
      somewhereToGo && itemBoard
        ? offBoardContext(graph, boards, flows, issueTypes, viewedBoardId, item.id, workingSurface)
        : null,
    [somewhereToGo, itemBoard, items, edges, links, placements, lanes, boards, flows, issueTypes, viewedBoardId, item.id, workingSurface],
  )
  // Each initiative in the hierarchy reads as what it is and what its board calls it:
  // "Initiative · Bet" says more about a parent or a chain row than its title alone can.
  const itemTypeLabel = (node: Item) =>
    [typeName(node.typeId), initiativeCategoryById(boards, node.initiativeCategoryId)?.name].filter(Boolean).join(' · ')

  /**
   * Take the reader to an item where it actually is: its board, the board's own view, then the
   * drawer on it. The order matters — choosing a board clears the selection by design, so the
   * drawer is opened after it rather than before.
   *
   * This is what makes a warning actionable. A badge says something is wrong; the rows under it
   * name the cards it is about, and clicking one lands you on the board they sit in with that card
   * open — including when that board is not the one you were looking at.
   */
  const goTo = (id: string) => {
    const there = boardOf(id)
    if (there && there.id !== viewedBoardId) selectBoard(there.id)
    setView('board')
    close(id)
  }

  /**
   * Open an item where it actually lives: in place when it is on the board in front of us, and on
   * its own board when it is not. A row that leads somewhere must not leave the reader on one
   * board reading a card from another.
   */
  const openOrGo = (id: string) => {
    const there = boardOf(id)
    if (there && there.id !== viewedBoardId) goTo(id)
    else close(id)
  }

  // A card that is not rendered anywhere on the board in front of the reader (not placed on it,
  // not in a linked workflow band, not in its external dependencies band) has no endpoints there
  // for the lens to draw, so its button is disabled rather than pretending a scope exists.
  const connectionsShownHere = noticeContext !== 'not-shown'
  const connectionsEnabled = hasConnections && connectionsShownHere && !offOwnBoard
  const connectionsTitle = !hasConnections
    ? 'This item has no connections'
    : !connectionsShownHere
      ? `Not shown on ${viewedBoard?.name ?? 'this board'}, so its connections can’t be drawn here`
      : offOwnBoard
        ? `Open this card on ${itemBoard?.name ?? 'its board'} to view its connections`
        : connectionsOnItem
          ? 'Hide this item’s connections'
          : workingSurface
            ? 'Show this item’s connections'
            : `Open ${itemBoard?.name ?? 'its board'} and show this item’s connections`

  /**
   * Toggle the connections lens for this card on the surface in front of the reader. A program
   * board draws connected cards from linked workflows too, so a card from another board stays
   * where it is opened instead of navigating away to its own board. Only away from a board, where
   * no surface can draw the lens, does opening it take the reader to the card's board first.
   */
  const toggleConnections = () => {
    if (!connectionsEnabled) return
    if (connectionsOnItem) {
      setConnectionScope(null)
      return
    }
    if (!workingSurface && itemBoard) goTo(item.id)
    setConnectionScope(item.id)
  }

  /**
   * Take the reader to an objective on a portfolio board's strategy map, wherever the card lives.
   * On the current portfolio that is a scroll; from another board the drawer closes, the portfolio
   * board loads and the objective is brought into view once its map has painted.
   */
  const showObjective = (objectiveId: string) => {
    if (!portfolioBoard) return
    const target = portfolioBoard.id
    close(null)
    if (target !== boardId) selectBoard(target)
    setView('board')
    const reveal = () =>
      document.getElementById(`objective-${objectiveId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    if (target === boardId) requestAnimationFrame(reveal)
    else requestAnimationFrame(() => requestAnimationFrame(reveal))
  }

  const lineageRows =
    lineage.length > 1
      ? lineage.map((node, index) => {
          const self = node.id === item.id
          const there = boardOf(node.id)
          const kindLabel = self && node.typeId === NONE_TYPE_ID ? '' : itemTypeLabel(node)
          const step = (
            <span
              aria-hidden
              data-chain-arrow
              className="relative flex w-4 shrink-0 items-center justify-center self-stretch text-indigo-400"
            >
              {index > 0 && (
                <span className="absolute left-1/2 top-0 h-[calc(50%-7px)] w-px -translate-x-1/2 bg-indigo-200" />
              )}
              {index < lineage.length - 1 && (
                <span className="absolute bottom-0 left-1/2 h-[calc(50%-7px)] w-px -translate-x-1/2 bg-indigo-200" />
              )}
              <ChevronUp size={12} strokeWidth={2.25} className="relative shrink-0" />
            </span>
          )
          return self ? (
            <div
              key={node.id}
              data-chain-self
              className="flex items-center gap-2 bg-slate-50 px-2.5 py-2"
            >
              {step}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-meta font-semibold text-slate-800">{node.title}</span>
                {kindLabel && <span className="block truncate text-micro text-slate-600">{kindLabel}</span>}
              </span>
            </div>
          ) : (
            <button
              key={node.id}
              data-chain-parent={index === lineage.length - 2 ? node.id : undefined}
              onClick={() => openOrGo(node.id)}
              title={`Open ${node.title}${there ? ` — on ${there.name}` : ''}`}
              className="group flex w-full items-center gap-2 px-2.5 py-2 text-left transition hover:bg-slate-50 pointer-coarse:min-h-11"
            >
              {step}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-meta text-slate-700">{node.title}</span>
                {kindLabel && <span className="block truncate text-micro text-slate-600">{kindLabel}</span>}
              </span>
              <BoardTarget name={there?.name} away={Boolean(there && there.id !== boardId)} />
            </button>
          )
        })
      : null
  const hasObjectiveSection = canServe || lineageObjectives.length > 0
  const objectiveOptions: ParentOption[] = isInitiative
    ? objectives.map((objective) => {
        const period = periods.find((entry) => entry.id === objective.periodId)?.name ?? 'No period'
        const board = portfolioBoard?.name
        return {
          value: `objective:${objective.id}`,
          kind: 'objective',
          title: objective.title,
          meta: ['Objective', period, board].filter(Boolean).join(' · '),
        }
      })
    : []
  const descendantIds = new Set(descendants(item.id, graph))
  const mappedRoot = Boolean(isInitiative && attributed.length > 0)
  const initiativeOptions: ParentOption[] = items
    .filter(
      (entry) =>
        !entry.archived &&
        entry.id !== item.id &&
        !descendantIds.has(entry.id) &&
        !inDiscovery(entry.id, graph) &&
        isInitiativeItem(entry, issueTypes),
    )
    .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id))
    .map((entry) => {
      const categoryName = initiativeCategoryById(boards, entry.initiativeCategoryId)?.name
      const there = boardOf(entry.id)?.name
      return {
        value: `initiative:${entry.id}`,
        kind: 'initiative',
        title: entry.title,
        meta: [typeName(entry.typeId), categoryName, there].filter(Boolean).join(' · '),
        disabled: mappedRoot,
        disabledReason: mappedRoot ? 'This initiative serves an objective. Choose No parent first to clear it.' : undefined,
      }
    })
  const parentOptions = [...objectiveOptions, ...initiativeOptions]
  const parentValue = attributed[0]
    ? `objective:${attributed[0].id}`
    : parent
      ? `initiative:${parent.id}`
      : null
  const chooseParent = (next: string | null) => {
    if (!next) {
      if (attributed[0]) setAttribution(item.id, attributed[0].id, false)
      if (parent) setParent(item.id, null)
      return
    }
    const [kind, id] = next.split(':')
    if (!id) return
    if (kind === 'objective') {
      if (parent) setParent(item.id, null)
      setAttribution(item.id, id, true)
      return
    }
    if (attributed[0]) setAttribution(item.id, attributed[0].id, false)
    setParent(item.id, id)
  }


  /**
   * The initiative's health, as warnings a reader can act on.
   *
   * The rules and the words are `initiativeHealth`'s — the same the card's badge row and the
   * dashboard's Health column read — and each one brings the cards it found, so the drawer can
   * point at the work rather than only describe it.
   *
   * Memoized on the store's own arrays, because health is the one derivation here that is not
   * linear in the size of the initiative — and a drawer that recomputed it on every keystroke in
   * the description field would be a drawer that stutters.
   */
  // One of the rules counts days, so the day is part of the key: a drawer left open overnight must
  // not go on saying "Stale 12d".
  const today = Math.floor(Date.now() / 86_400_000)
  // One indexed model for the drawer's health reading and the parent-warning reading below.
  // The drawer's three warning readings, composed once from the same rules the face and the
  // dashboard use.
  const { warnings, cardWarnings, parentWarnings } = useItemWarnings({
    graph,
    item,
    isInitiative,
    complete,
    items,
    edges,
    links,
    placements,
    lanes,
    issueTypes,
    initiativeTypeId,
    scopedStage,
    stage,
    boardPlacement,
    itemPlacements,
    today,
    now,
  })
  // The blocked state owns one callout in the header, so the warning summary lists only the
  // remaining findings rather than counting the blocker twice.
  const shownWarnings = warnings.filter((w) => w.key !== 'ownBlocked' && w.key !== 'own-blocked')
  const shownCardWarnings = cardWarnings.filter((w) => w.key !== 'blocked')

  /**
   * The detailed reading of the progress bar above the children: the rollup and the planned and
   * actual dates the leaves support. Memoised on the work, not on a keystroke in the description.
   */
  const hierarchy = useMemo(() => {
    if (!isInitiative || !item) return undefined
    const g: Graph = { items, edges, links, placements, lanes }
    return initiativeHierarchyReading(item, g, now, movesByItem)
  }, [isInitiative, item, items, edges, links, placements, lanes, now, movesByItem])

  /** A date a reader reads, or a dash — target dates are days, never inferred from anything else. */
  const planDate = (date: string | undefined) => (date ? dueDay(date) : '—')
  const actualStart =
    !hierarchy || hierarchy.actual.startStatus === 'noLeaves'
      ? '—'
      : hierarchy.actual.startStatus === 'known' && hierarchy.actual.start !== undefined
        ? dayLabel(hierarchy.actual.start)
        : hierarchy.actual.startStatus === 'notLoaded'
          ? 'Not loaded'
          : hierarchy.actual.startStatus === 'notRecorded'
            ? 'Not recorded'
            : 'Not started'
  const actualFinish =
    !hierarchy || hierarchy.actual.finishStatus === 'noLeaves'
      ? '—'
      : hierarchy.actual.finishStatus === 'known' && hierarchy.actual.finish !== undefined
        ? dayLabel(hierarchy.actual.finish)
        : hierarchy.actual.finishStatus === 'notRecorded'
          ? 'Not recorded'
          : 'Not finished'

  /**
   * The retry after a lapse.
   *
   * Opening the drawer is what takes the pen (above); this is the second door, for a lease the
   * network or a long absence took away while the drawer stayed open. A focus into something a
   * person could type in, and the pointer press that leads there: a background tab is not always
   * given the focus event, but a press is always a press.
   */
  const editable = (target: HTMLElement) =>
    /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable
  const intentHandlers = {
    onFocusCapture: (event: React.FocusEvent<HTMLElement>) => {
      if (editable(event.target as HTMLElement)) void takeLease(item.id)
    },
    onPointerDownCapture: (event: React.PointerEvent<HTMLElement>) => {
      if (editable(event.target as HTMLElement)) void takeLease(item.id)
    },
  }

  // Closing the drawer — or opening another card in it — is the moment to let go.
  useEffect(() => () => void dropLease(itemId), [itemId])

  /** How many of a warning's cards are named before the rest are counted. */
  const WARN_CARDS = 4

  /**
   * The link, committed when the field is left.
   *
   * A label typed before its address is a field **in progress**, not a link: leaving the label
   * keeps the draft, so the address typed next still has the label to belong to. Clearing an
   * address the card already had does clear the link — with the label, because a label pointing
   * nowhere is not something a reader can press.
   *
   * A store refusal is the sentence under the field, not a silent revert: the typed address stays
   * where it was written so a missing `https://` can be fixed in place.
   */
  const commitLink = () => {
    if (!linkDraft) return
    if (!linkDraft.url.trim() && !item.externalUrl) return
    if (setExternalLink(item.id, linkDraft.label, linkDraft.url)) {
      setLinkDraft(null)
      setLinkError(undefined)
    } else {
      setLinkError('That is not a web address. Use http:// or https://.')
    }
  }
  const clearLink = () => {
    setExternalLink(item.id, '', '')
    setLinkDraft(null)
    setLinkError(undefined)
  }

  // A parent is always an initiative — the same rule the store enforces (`canSetParent`), offered
  // here so the select cannot propose something that would be refused, including a mapped
  // A dependency is a link across the decomposition, never along it, and never one that closes a
  // loop — the same rule the store enforces (`canDepend`). The picker therefore offers only the
  // cards the link would actually be made to: not the item itself, not a parent or a descendant.
  // Likewise memoised, and empty until the Relationships tab is open.
  // Initiative is reserved for the Initiatives workflow: a card becomes one through the card
  // menu's Convert to initiative, not through this picker. Every card type is offered; the
  // item's current type is always among them.
  const typeOptions = cardTypes(issueTypes)
  const doneBelow = children.length > 0 ? `${roll.done} of ${roll.total} done` : undefined

  // The suggestion being typed in the note: `@` offers people, `#` offers issues on this board
  // until a query is typed, when it searches the whole workspace. Both only count at a word start,
  // so an email address stays an email address.
  const trigger = referenceQueryAt(note, noteCaret)
  const mention = trigger?.kind === 'user' ? mentionQueryAt(note, noteCaret, users) : undefined
  const cardMatches =
    trigger?.kind === 'card'
      ? cardReferenceMatches(items, placements, {
          query: trigger.query,
          currentItemId: item.id,
          boardId,
        })
      : []
  const picker =
    trigger && trigger.start !== mentionDismissed
      ? trigger.kind === 'user' && mention && mention.matches.length > 0
        ? { kind: 'user' as const, start: mention.start, matches: mention.matches }
        : trigger.kind === 'card' && cardMatches.length > 0
          ? { kind: 'card' as const, start: trigger.start, matches: cardMatches }
          : undefined
      : undefined
  const pickerOpen = Boolean(picker)
  const chooseMention = (user: (typeof users)[number]) => {
    if (picker?.kind !== 'user') return
    const next = insertMention(note, noteCaret, picker.start, user)
    setNote(next.text)
    setNoteCaret(next.caret)
    setMentionActive(0)
    setMentionDismissed(picker.start)
    // The input is the composer; putting the caret after the inserted name is the point of the
    // picker. Focus is returned after React has drawn the new value.
    requestAnimationFrame(() => {
      noteRef.current?.focus()
      noteRef.current?.setSelectionRange(next.caret, next.caret)
    })
  }
  const chooseCard = (card: Item) => {
    if (picker?.kind !== 'card') return
    const token = `#${card.title} `
    const nextText = `${note.slice(0, picker.start)}${token}${note.slice(noteCaret)}`
    const caret = picker.start + token.length
    pickedCardRefs.current.push({ id: card.id, label: card.title })
    setNote(nextText)
    setNoteCaret(caret)
    setMentionActive(0)
    // The chosen title still starts with `#`; keep that completed token from reopening the list.
    setMentionDismissed(picker.start)
    requestAnimationFrame(() => {
      noteRef.current?.focus()
      noteRef.current?.setSelectionRange(caret, caret)
    })
  }
  const sendNote = () => {
    const text = note.trim()
    if (!text) return
    const linked = linkPickedCards(text, pickedCardRefs.current)
    pickedCardRefs.current = []
    addLogNote(item.id, linked, mentionedIds(linked, users))
    setNote('')
    setNoteCaret(0)
    setMentionActive(0)
    setMentionDismissed(null)
    // The new comment is the last one in the thread, and the thread ends just above the composer.
    requestAnimationFrame(() => commentsEnd.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }

  // The faces of one item, in the order a reader wants them: what it is, what people said about
  // it, where it sits in the work, and what has happened to it. The tabs carry no counts: each view
  // counts what it holds in its own headings, and a number repeated on the tab only makes the tab
  // read as one.
  const tabs: { id: ItemPanelTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'comments', label: 'Comments' },
    { id: 'hierarchy', label: 'Relationships' },
    { id: 'history', label: 'Flow & History' },
  ]

  /**
   * The author of an entry, by name — or "Former member" when the account behind it has been removed
   * (task 144). The entry itself is untouched: the sentence stays, and only the name on it changes.
   * Undefined only when nobody was named at all.
   */
  const authorOf = (entry: ItemLogEntry) => nameOfUser(users, entry.by)
  /** Who made it, when the record exists — it does not for work written before the field did. */
  const creator = item.createdById ? users.find((u) => u.id === item.createdById) : undefined

  /**
   * One item as a row in a list: how it stands, what it is called, and where it lives — the three
   * things a reader needs before deciding to go there. The whole row is the way in, carrying the
   * board chip with its arrow when the item lives on another board; a row with its own action keeps
   * that action beside the name rather than swallowing its press.
   */
  const itemRow = (c: Item, onOpen: () => void, opts: { onRemove?: () => void } = {}) => {
    const bucket = statusStageOf(c.id, graph) ?? 'backlog'
    const there = boardOf(c.id)
    const away = there && there.id !== boardId
    const placement = placements.find((entry) => entry.itemId === c.id)
    const age = ageDays(placement, now)
    const stage = bucket
    const signals = c.archived ? [] : attentionSignals(c, stage, age, now, graph)
    const assignees = (c.assignees ?? []).map((id) => userById(id))
    const dated = c.targetStartDate || c.targetEndDate
    return (
      <div
        key={c.id}
        data-hierarchy-child={c.id}
        onClick={onOpen}
        title={`Open ${c.title}${there ? ` — on ${there.name}` : ''}`}
        className="group relative cursor-pointer rounded-lg border border-slate-200 px-2.5 py-2 transition hover:border-indigo-300 hover:bg-indigo-50/30"
      >
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                onOpen()
              }}
              title={`Open ${c.title}`}
              className="block w-full cursor-pointer truncate text-left text-meta font-semibold text-slate-800 underline-offset-2 transition group-hover:text-indigo-700 group-hover:underline pointer-coarse:min-h-11"
            >
              {c.title}
            </button>
            <span data-child-kind className="mt-0.5 block truncate text-micro text-slate-600">
              {itemTypeLabel(c)}
            </span>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-micro text-slate-600">
              {away && there && <BoardTarget name={there.name} away />}
              {assignees.length > 0 && (
                <span className="flex items-center -space-x-1" title={assignees.map((user) => user?.name ?? FORMER_MEMBER).join(', ')}>
                  {assignees.slice(0, 3).map((user, index) =>
                    user ? (
                      <PersonAvatar key={user.id} user={user} small />
                    ) : (
                      <span key={`gone-${index}`} className="grid h-4 w-4 place-items-center rounded-full bg-slate-200 text-micro font-bold text-slate-600">
                        ?
                      </span>
                    ),
                  )}
                  {assignees.length > 3 && <span className="ml-1 text-slate-500">+{assignees.length - 3}</span>}
                </span>
              )}
              <DueChip item={c} complete={bucket === 'done'} />
              {!c.dueDate && bucket !== 'done' && age !== undefined && <span>{age}d in lane</span>}
              {dated && (
                <span className="inline-flex min-w-0 items-center gap-1" title="Planned dates">
                  <CalendarDays size={10} className="shrink-0 text-slate-400" />
                  <span className="truncate">
                    {c.targetStartDate ? dueDay(c.targetStartDate) : '—'} → {c.targetEndDate ? dueDay(c.targetEndDate) : '—'}
                  </span>
                </span>
              )}
            </div>
            {signals.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {signals.map((signal) => (
                  <span key={signal.key} className={cn(FLAG_BADGE_SHAPE, FLAG_BADGE[signal.tone])} title={signal.why}>
                    {ROW_SIGNAL_LABEL[signal.key] ?? signal.label}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-start gap-1">
            <span
              data-child-status={bucket}
              className={cn('shrink-0 rounded-md px-1.5 py-0.5 text-micro font-semibold', stageChip(bucket))}
            >
              {STAGE_LABELS[bucket]}
            </span>
            {c.archived && (
              <span className="shrink-0 rounded-md bg-amber-100 px-1.5 py-0.5 text-micro font-semibold text-amber-800">
                {archiveBadge(archiveOutcome(c, graph))}
              </span>
            )}
            {opts.onRemove && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  opts.onRemove?.()
                }}
                className="tap relative z-10 flex shrink-0 items-center justify-center text-slate-500 transition hover:text-rose-600"
                title="Remove this link"
                aria-label={`Remove the link to ${c.title}`}
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  /**
   * One item in a chain of links, drawn the way the chain above it is drawn: a row of the same
   * box, the whole row the way in, and the board at the right — a chip with an arrow when that
   * board is not the one in front, and quiet text when it is. A row that leads somewhere must
   * not leave the reader guessing which part of it is the way.
   *
   * The stage chip stays, because a dependency is read to learn whether the thing being waited
   * on is done; no leading dot repeats it. The remove action sits on top at the row's edge: the
   * row is one target, and the action that takes it away is deliberately not part of it.
   */
  /**
   * The named dependency items behind a waiting warning: one row per dependency, with its stage
   * and a rose Blocked pill when that linked item is blocked.
   */
  const dependencyReferenceList = (refs: Array<{ id: string; title: string }> | undefined) => {
    if (!refs || refs.length === 0) return null
    return (
      <ul data-dependency-warning-list className="w-full space-y-1">
        {refs.map((ref) => {
          const target = model.itemsById.get(ref.id)
          const there = boardOf(ref.id)
          const bucket = statusStageOf(ref.id, graph)
          return (
            <li key={ref.id}>
              <button
                type="button"
                data-warning-reference={ref.id}
                onClick={() => openOrGo(ref.id)}
                title={`Open ${ref.title}${there ? ` — on ${there.name}` : ''}${target?.blocked ? `, blocked${target.blockedReason ? `: ${target.blockedReason}` : ''}` : ''}`}
                className="flex w-full cursor-pointer items-center gap-1.5 rounded-lg bg-surface px-2 py-1.5 text-left text-meta text-slate-700 ring-1 ring-amber-200/80 transition hover:bg-amber-100/60 pointer-coarse:min-h-11"
              >
                <span className="min-w-0 flex-1 break-words font-medium text-indigo-700">{ref.title}</span>
                {target?.blocked && (
                  <span
                    data-dependency-blocked-badge
                    title={target.blockedReason ? `Blocked: ${target.blockedReason}` : 'Blocked'}
                    className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-rose-200 bg-surface px-1.5 py-px text-micro font-semibold text-rose-800"
                  >
                    <TriangleAlert size={10} aria-hidden /> Blocked
                  </span>
                )}
                {bucket && (
                  <span className={cn('shrink-0 whitespace-nowrap rounded-md px-1.5 py-px text-micro font-semibold', stageChip(bucket))}>
                    {STAGE_LABELS[bucket]}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    )
  }

  const waitingDependencyLead = (count: number) =>
    count === 1 ? 'Waits on an item that is not done yet:' : `Waits on ${count} items that are not done:`

  const linkRow = (c: Item, opts: { onRemove?: () => void; context?: string } = {}) => {
    const there = boardOf(c.id)
    const bucket = statusStageOf(c.id, graph) ?? 'committed'
    const blocked = c.blocked === true
    return (
      <div key={c.id} data-link-blocked={blocked ? 'true' : undefined} className="group relative">
        <button
          onClick={() => openOrGo(c.id)}
          title={`Open ${c.title}${there ? ` — on ${there.name}` : ''}${blocked ? `, blocked${c.blockedReason ? `: ${c.blockedReason}` : ''}` : ''}`}
          className={cn(
            'flex w-full items-center gap-2 py-2 pl-2.5 text-left transition pointer-coarse:min-h-11',
            blocked ? 'bg-rose-50 hover:bg-rose-100/70' : 'hover:bg-slate-50',
            opts.onRemove ? 'pr-8 pointer-coarse:pr-12' : 'pr-2.5',
          )}
        >
          <span className="min-w-0 flex-1 truncate text-meta text-slate-700">{c.title}</span>
          {c.archived && (
            <span className="shrink-0 rounded-md bg-amber-100 px-1.5 py-0.5 text-micro font-semibold text-amber-800">
              {archiveBadge(archiveOutcome(c, graph))}
            </span>
          )}
          {blocked && (
            <span
              data-link-blocked-badge
              title={c.blockedReason ? `Blocked: ${c.blockedReason}` : 'Blocked'}
              className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-rose-200 bg-surface px-1.5 py-0.5 text-micro font-semibold text-rose-800"
            >
              <TriangleAlert size={10} aria-hidden /> Blocked
            </span>
          )}
          <span className={cn('shrink-0 rounded-md px-1.5 py-0.5 text-micro font-semibold', stageChip(bucket))}>{STAGE_LABELS[bucket]}</span>
          <BoardTarget name={there?.name} away={Boolean(there && there.id !== boardId)} />
        </button>
        {opts.context && (
          <p
            data-reference-context
            title={opts.context}
            className="line-clamp-2 px-2.5 pb-2 text-left text-micro leading-snug text-slate-600"
          >
            {opts.context}
          </p>
        )}
        {opts.onRemove && (
          <button
            onClick={opts.onRemove}
            title="Remove this link"
            aria-label={`Remove the link to ${c.title}`}
            className="tap absolute right-1.5 top-1/2 z-10 flex -translate-y-1/2 items-center justify-center rounded-md p-1 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 pointer-coarse:right-0"
          >
            <X size={12} />
          </button>
        )}
      </div>
    )
  }

  /**
   * One direction of a dependency link, under its own heading.
   *
   * Both directions are drawn even when one is empty: "nothing waits on this" is a fact worth
   * reading, and a group that disappears when it has no rows leaves the reader unsure whether
   * the panel can say anything about that direction at all. The empty line says where the link
   * is made, since this side of the relationship is not where it is added.
   */
  const dependencyGroup = (label: string, hint: string, empty: string, rows: React.ReactNode[]) => (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5">
        <p className="text-micro font-semibold uppercase tracking-wide text-slate-600" title={hint}>
          {label}
        </p>
        <span className="text-micro tabular-nums text-slate-600">{rows.length}</span>
      </div>
      {rows.length > 0 ? (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl ring-1 ring-slate-200">{rows}</div>
      ) : (
        <p className="text-meta text-slate-600">{empty}</p>
      )}
    </div>
  )

  /* ---- Flow ---------------------------------------------------------------------------
     The drawer's reading of time, in Flow & History rather than Overview: the summary numbers and the
     stage breakdown are one section, so a busy Overview stays about the card's fields. Neither
     invents a number: both are the moves this card's log holds. ----------------------------- */

  const flowScopeText = scoped ? `On ${flowScope}` : 'All boards'
  const stopped = cardReading !== undefined && cardReading.stop < now
  const archivedFirst =
    item.archivedAt !== undefined && (item.resolvedAt == null || item.archivedAt < item.resolvedAt)

  const comparison =
    scoped && boardSample && cardReading?.cycleMs !== undefined
      ? { cycle: cardReading.cycleMs, p85: boardSample.p85, n: boardSample.n }
      : undefined

  // The three overview numbers, in the order a person asks: how long, how long in cycle, and
  // where it is now (or when it stopped). The rest belongs to the breakdown.
  const thirdLabel = archivedFirst ? 'Filed' : stopped ? 'Delivered' : currentCell
  const thirdValue = archivedFirst
    ? item.archivedAt
      ? dayLabel(item.archivedAt)
      : '—'
    : stopped
      ? item.resolvedAt
        ? dayLabel(item.resolvedAt)
        : '—'
      : spanLabel(cardReading?.currentMs ?? 0)
  const thirdTitle = archivedFirst
    ? 'The day it was filed before it was done.'
    : stopped
      ? 'The day it was delivered.'
      : 'Time in the current position.'
  const detailNote = cardReading
    ? [
        cardReading.blockedMs > 0 ? `Blocked ${spanLabel(cardReading.blockedMs)} in total` : null,
        cardReading.currentBlockMs !== undefined
          ? `${spanLabel(cardReading.currentBlockMs)} in the current block`
          : null,
        cardReading.backwardMoves > 0
          ? `${cardReading.backwardMoves} backward move${cardReading.backwardMoves === 1 ? '' : 's'}`
          : null,
        cardReading.lastMoveAt !== undefined ? `Last moved ${spanLabel(now - cardReading.lastMoveAt)} ago` : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : ''

  const flowCaveat = historyPartial
    ? 'History is only partly loaded, so these clocks may be short.'
    : historyLate && earliestLogged !== undefined
      ? `From moves recorded since ${dayLabel(earliestLogged)}; earlier time is not known.`
      : undefined

  const initiativeFlow = initiativeReading ? (
    <section
      data-initiative-flow
      aria-label="Flow"
      title="An initiative’s section and progress come from the work below it."
      className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-micro font-semibold uppercase tracking-wide text-slate-600">Flow</h3>
        {item.archivedAt && <span className="text-micro text-slate-500">Filed {dayLabel(item.archivedAt)}</span>}
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2 phone:grid-cols-2" data-flow-stats>
        <div data-flow-stat="progress" className="min-w-0">
          <p className="truncate text-meta font-semibold tabular-nums text-slate-800">{initiativeReading.percent}%</p>
          <p className="truncate text-micro text-slate-500">Progress</p>
        </div>
        <div data-flow-stat="items" className="min-w-0" title="Items below it that are done, of all items below it.">
          <p className="truncate text-meta font-semibold tabular-nums text-slate-800">
            {initiativeReading.leaves.done} / {initiativeReading.leaves.total}
          </p>
          <p className="truncate text-micro text-slate-500">Items done</p>
        </div>
        <div
          data-flow-stat="open"
          className="min-w-0"
          title={
            initiativeReading.historyFrom !== undefined
              ? `Child moves recorded since ${dayLabel(initiativeReading.historyFrom)}; earlier movement is not known.`
              : undefined
          }
        >
          <p className="truncate text-meta font-semibold tabular-nums text-slate-800">
            {spanLabel(initiativeReading.openMs)}
          </p>
          <p className="truncate text-micro text-slate-500">{item.archivedAt ? 'Open before filing' : 'Open'}</p>
        </div>
      </div>
      {initiativeReading.leaves.total === 0 ? (
        <p className="mt-1.5 text-micro text-slate-500">No work below it yet.</p>
      ) : (
        <>
          <p data-flow-distribution className="mt-1.5 text-micro text-slate-600">
            {initiativeReading.leaves.committed} Committed ·{' '}
            {initiativeReading.leaves.inProgress} In Progress · {initiativeReading.leaves.done} Done
          </p>
          {initiativeReading.oldest && (
            <button
              type="button"
              data-flow-oldest
              onClick={() => openOrGo(initiativeReading.oldest!.id)}
              title={`Open ${initiativeReading.oldest.title}`}
              className="mt-1.5 flex w-full items-center gap-1.5 rounded-md text-left text-micro text-slate-700 transition hover:text-indigo-700 pointer-coarse:min-h-11"
            >
              <ArrowRight size={11} className="shrink-0 text-slate-400" />
              <span className="min-w-0 flex-1 truncate">
                Oldest open item: <span className="font-medium">{initiativeReading.oldest.title}</span>,{' '}
                {spanLabel(initiativeReading.oldest.ms)}{' '}
                {initiativeReading.oldest.clock === 'commitment' ? 'since commitment' : 'in its column'}
              </span>
            </button>
          )}
        </>
      )}
      {/* One line for the flags and the last movement, and nothing at all when there is nothing
          to say. The deeper explanation is the health panel in Overview and the cards themselves. */}
      {[
        initiativeReading.blocked > 0 ? `Blocked ${initiativeReading.blocked}` : null,
        initiativeReading.waiting > 0 ? `Waiting ${initiativeReading.waiting}` : null,
        initiativeReading.unowned > 0 ? `Unowned ${initiativeReading.unowned}` : null,
        !initiativeReading.lastMoveKnown
          ? 'Movement not loaded'
          : initiativeReading.lastMoveAt === undefined
            ? null
            : `Last moved ${spanLabel(now - initiativeReading.lastMoveAt)} ago`,
      ].filter(Boolean).length > 0 && (
        <p data-flow-movement className="mt-1.5 text-micro text-slate-600">
          {[
            initiativeReading.blocked > 0 ? `Blocked ${initiativeReading.blocked}` : null,
            initiativeReading.waiting > 0 ? `Waiting ${initiativeReading.waiting}` : null,
            initiativeReading.unowned > 0 ? `Unowned ${initiativeReading.unowned}` : null,
            !initiativeReading.lastMoveKnown
              ? 'Movement not loaded'
              : initiativeReading.lastMoveAt === undefined
                ? null
                : `Last moved ${spanLabel(now - initiativeReading.lastMoveAt)} ago`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
    </section>
  ) : null

  const flowDetail = cardReading ? (
    <section data-flow-detail aria-label="Flow" className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-micro font-semibold uppercase tracking-wide text-slate-600">Flow</h3>
        <span className="text-micro text-slate-600">{flowScopeText}</span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2 phone:grid-cols-2" data-flow-stats>
        <div
          data-flow-stat="open"
          className="min-w-0"
          title={
            stopped
              ? cardReading.leadMs === undefined
                ? 'Never committed: no lead time.'
                : 'Committed to delivery.'
              : 'Creation to now.'
          }
        >
          <p className="truncate text-meta font-semibold tabular-nums text-slate-800">
            {stopped ? (cardReading.leadMs === undefined ? '—' : spanLabel(cardReading.leadMs)) : spanLabel(cardReading.openMs)}
          </p>
          <p className="truncate text-micro text-slate-500">{stopped ? 'Lead' : 'Open'}</p>
        </div>
        <div
          data-flow-stat="cycle"
          className="min-w-0"
          title={
            cardReading.cycleMs === undefined
              ? 'No cycle yet: the card has not entered In Progress.'
              : 'First entry to In Progress, to now or to delivery.'
          }
        >
          <p
            className={cn(
              'truncate text-meta font-semibold tabular-nums',
              cardReading.cycleMs === undefined ? 'text-slate-500' : 'text-slate-800',
            )}
          >
            {cardReading.cycleMs === undefined ? (stopped ? '—' : 'Not yet') : spanLabel(cardReading.cycleMs)}
          </p>
          <p className="truncate text-micro text-slate-500">Cycle</p>
        </div>
        <div data-flow-stat="position" className="min-w-0" title={thirdTitle}>
          <p className="truncate text-meta font-semibold tabular-nums text-slate-800">{thirdValue}</p>
          <p className="truncate text-micro text-slate-500">{thirdLabel}</p>
        </div>
      </div>
      <p className="mt-1 text-meta font-medium text-slate-800">
        Created {dayLabel(cardReading.start)}
        {cardReading.committedAt !== undefined && <> · Committed {dayLabel(cardReading.committedAt)}</>} ·{' '}
        {currentCell} for {spanLabel(cardReading.currentMs)}
      </p>
      <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-chart-track" aria-hidden>
        {cardReading.segments
          .filter((entry) => entry.ms > 0)
          .map((entry) => (
            <span
              key={entry.stage}
              style={{ width: `${entry.share * 100}%`, backgroundColor: STAGE_STACK[entry.stage] }}
            />
          ))}
      </div>
      <div className="mt-2 space-y-1">
        {cardReading.segments.map((entry) => (
          <div key={entry.stage} data-flow-stage={entry.stage} className="flex items-center gap-2 text-micro text-slate-700">
            <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', BUCKET_DOT[entry.stage])} />
            <span className="min-w-0 flex-1 truncate">{STAGE_LABELS[entry.stage]}</span>
            <span className="tabular-nums text-slate-600">{entry.ms > 0 ? spanLabel(entry.ms) : '—'}</span>
            <span className="w-9 text-right tabular-nums text-slate-500">{Math.round(entry.share * 100)}%</span>
            {entry.current ? (
              <span className="rounded-md bg-surface px-1 text-micro font-semibold text-indigo-600 ring-1 ring-indigo-200">
                now
              </span>
            ) : (
              <span className="w-8" aria-hidden />
            )}
          </div>
        ))}
      </div>
      <p className="mt-2 text-micro text-slate-600">
        Waiting {spanLabel(cardReading.waitingMs)} · Working {spanLabel(cardReading.workingMs)} · Finished{' '}
        {spanLabel(cardReading.finishedMs)}
      </p>
      {cardReading.flowEfficiency !== undefined && (
        <p data-flow-efficiency className="mt-1 text-micro text-slate-600">
          Flow efficiency {Math.round(cardReading.flowEfficiency * 100)}% — active, unblocked time over time since commitment
        </p>
      )}
      {detailNote && (
        <p data-flow-note className="mt-1 text-micro text-slate-600">
          {detailNote}
        </p>
      )}
      {comparison && (
        <p data-flow-comparison className="mt-1 text-micro text-slate-600">
          Cycle {spanLabel(comparison.cycle)} ·{' '}
          {comparison.cycle / DAY_MS > comparison.p85
            ? `past the board's p85 of ${comparison.p85.toFixed(1)}d`
            : `board p85 ${comparison.p85.toFixed(1)}d`}
        </p>
      )}
      {flowCaveat && <p className="mt-1 text-micro text-slate-500">{flowCaveat}</p>}
    </section>
  ) : null

  const moreActions: CardAction[] = []
  const canCommit =
    !archived &&
    !offOwnBoard &&
    !readOnlyEndToEnd &&
    !boardArchived &&
    canWrite &&
    Boolean(item) &&
    optionFlow?.kind === 'discovery' &&
    optionLane !== undefined &&
    effectiveStage(lanes, optionLane.id) === 'readyToCommit'
  if (canCommit) {
    moreActions.push({
      key: 'commit',
      label: 'Commit…',
      icon: <ArrowRight size={13} aria-hidden />,
      title: 'Commit this option into a delivery flow',
      onSelect: () => {
        const board = boards.find((entry) => entry.id === boardId)
        const targets = commitTargets(flows, board)
        if (targets.length === 1) commitOption(item.id, boardId, targets[0].id)
        else openCommitPicker(item.id, boardId)
      },
    })
  }
  if (!typeIsFixed) {
    moreActions.push({
      key: 'duplicate',
      label: 'Duplicate',
      icon: <Copy size={13} aria-hidden />,
      title: canDuplicate ? 'Copy into the same cell, below this one' : duplicateReason,
      disabled: !canDuplicate,
      onSelect: () => duplicateCard(item.id, boardId),
    })
  }
  if (item.archived) {
    if (!boardArchived) {
      moreActions.push({
        key: 'restore',
        label: 'Restore',
        icon: <Archive size={13} aria-hidden />,
        warning: true,
        onSelect: () => unarchiveItem(item.id),
      })
    }
  } else if (complete && !isDiscoveryOption) {
    moreActions.push({
      key: 'archive',
      label: 'Archive',
      icon: <Archive size={13} aria-hidden />,
      title: 'Archive this item and everything under it',
      onSelect: requestArchive,
    })
  } else {
    moreActions.push({
      key: isDiscoveryOption ? 'discard' : 'cancel',
      label: filingWord(isDiscoveryOption ? 'discard' : 'cancel'),
      icon: <ArchiveX size={13} aria-hidden />,
      title: isDiscoveryOption
        ? 'Discard this option into the Archive as discarded, unfinished'
        : 'Cancel this item and everything under it; finished work is archived',
      onSelect: requestArchive,
    })
  }
  if (!isDiscoveryOption) {
    moreActions.push({
      key: 'delete',
      label: 'Delete',
      icon: <Trash2 size={13} aria-hidden />,
      danger: true,
      onSelect: () =>
        askConfirm({
          title: `Delete "${item.title}"?`,
          body: "Nothing is kept. Its children lose their parent, and its links and attribution go with it.",
          confirmLabel: 'Delete card',
          danger: true,
          onConfirm: () => deleteItem(item.id),
        }),
    })
  }
  const moreNote =
    !typeIsFixed && !canDuplicate
      ? duplicateReason
      : typeIsFixed
        ? isInitiative
          ? 'An initiative’s type is fixed.'
          : 'A sub-task is a line of its card, not an item, so it has no type to change.'
        : undefined

  // The collapsed Details summary reads the same facts the expanded fields edit. Only populated
  // facts join it; the full properties grid in the disclosure still shows every field.
  const summaryFlowId = boardPlacement ? lanes.find((lane) => lane.id === boardPlacement.laneId)?.flowId : undefined
  const summaryColumn =
    !isInitiative &&
    !archived &&
    boardPlacement &&
    summaryFlowId &&
    (flows.find((flow) => flow.id === summaryFlowId)?.kind === 'cards' ||
      flows.find((flow) => flow.id === summaryFlowId)?.kind === 'discovery')
      ? moveTargets(lanes, summaryFlowId).find((column) => column.id === boardPlacement.laneId)?.name
      : undefined
  const summaryParentTitle = attributed[0]?.title ?? parent?.title
  const summaryPeople = (item.assignees ?? []).map((id) => ({
    id,
    user: userById(id),
    name: nameOfUser(users, id) ?? FORMER_MEMBER,
  }))
  const summaryTargetDates = Boolean(item.targetStartDate || item.targetEndDate)
  const summaryDue = item.dueDate ? dueState(item.dueDate, complete) : undefined

  return (
    <aside
      ref={panelRef}
      data-item-panel
      data-panel="card"
      aria-label={`Card details: ${item.title}`}
      {...layer}
      {...intentHandlers}
      className={cn(
        `${entrance} flex h-full w-full max-w-[460px] shrink-0 flex-col short:overflow-y-auto [scrollbar-gutter:stable] border-l border-slate-300 bg-surface shadow-[-10px_0_24px_-14px_rgba(15,23,42,0.25)]`,
        PANEL_LAYER,
        'handheld:z-[46]',
      )}
    >
      {/* ---- Header: the utility row (what it is plus controls), the title with its block
          action, and the three views ----
          The utility row is the one thing a short window (a phone on its side) keeps pinned:
          there the whole panel scrolls, and the title, its block callout and tabs go with the
          body. Type joins the utility row so an untyped card never leaves a blank band above its
          title; Mark blocked joins the title row so it stays beside the heading either way. */}
      <div data-panel-start tabIndex={-1} className="shrink-0 bg-surface px-4 pt-2.5 outline-none short:sticky short:top-0 short:z-10 short:pb-1">
        <div className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
            {type.id !== NONE_TYPE_ID && (
              <span
                data-panel-type
                className="max-w-full shrink-0 truncate rounded-md px-1.5 py-0.5 text-micro font-bold uppercase tracking-wide"
                style={{ backgroundColor: chipColors(type.color).background, color: chipColors(type.color).color }}
              >
                {type.name}
              </span>
            )}
            {/* The notice below the title names where an off-board card lives and offers the
                one way there, so the utility row keeps only what the card is. */}
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <IconButton
              title={watching ? 'Watching — stop watching this item' : 'Watch this item'}
              active={watching}
              onClick={() => void toggleWatch(item.id)}
            >
              {watching ? <BellOff size={15} /> : <Bell size={15} />}
            </IconButton>
            {!archived && !onPortfolioBoard && (
              <button
                type="button"
                data-item-connections
                disabled={!connectionsEnabled}
                title={connectionsTitle}
                aria-pressed={connectionsEnabled && connectionsOnItem}
                onClick={toggleConnections}
                className="tap group flex shrink-0 items-center disabled:cursor-not-allowed"
              >
                <span
                  className={cn(
                    'flex items-center gap-1 rounded-md border px-2 py-1 text-micro font-medium transition',
                    connectionsEnabled && connectionsOnItem
                      ? 'border-rose-300 bg-rose-50 text-rose-700'
                      : connectionsEnabled
                        ? 'border-slate-200 bg-surface text-slate-600 group-hover:border-slate-300 group-hover:text-slate-900'
                        : 'border-slate-200 bg-slate-50 text-slate-400 opacity-60',
                  )}
                >
                  <ArrowLeftRight size={12} aria-hidden /> Connections
                </span>
              </button>
            )}
            {!locked && (
              <button
                ref={moreBtnRef}
                type="button"
                title="More"
                aria-label="More"
                aria-haspopup="menu"
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen((open) => !open)}
                className={cn(
                  'tap grid h-7 w-7 shrink-0 place-items-center rounded-lg transition',
                  moreOpen
                    ? 'bg-indigo-50 text-indigo-600'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                <MoreHorizontal size={15} />
              </button>
            )}
            {archived && !boardArchived && (
              <button
                type="button"
                onClick={() => unarchiveItem(item.id)}
                title="Restore this item"
                className="tap group flex shrink-0 items-center"
              >
                <span className="flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-micro font-semibold text-amber-800 transition group-hover:bg-amber-100">
                  <RotateCcw size={12} aria-hidden /> Restore
                </span>
              </button>
            )}
            <IconButton title="Close" danger onClick={() => close(null)}>
              <X size={16} />
            </IconButton>
          </div>
        </div>
        <CardActionsMenu
          anchorRef={moreBtnRef}
          open={moreOpen && !locked}
          onClose={() => setMoreOpen(false)}
          actions={moreActions}
          note={moreNote}
        />
      </div>
      <header className="shrink-0 border-b border-slate-200 px-4 pb-2.5">
        {/* The title is the panel's heading: the one thing at the size the reading happens at,
            with Mark blocked beside it rather than in a row of its own above. */}
        <div className="mt-1.5 flex items-start gap-2">
          <textarea
            ref={titleRef}
            rows={1}
            value={item.title}
            disabled={locked}
            onFocus={() => {
              setTitleEditing(true)
              startTextEdit(item.id, 'title', item.title)
            }}
            onBlur={() => {
              setTitleEditing(false)
              endTextEdit('title')
            }}
            onChange={(e) => setItemFields(item.id, { title: e.target.value.replace(/[\r\n]+/g, ' ') })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                e.currentTarget.blur()
              }
            }}
            aria-label="Title"
            className="block min-w-0 flex-1 resize-none overflow-hidden break-words rounded-lg border border-transparent bg-transparent p-0 text-heading font-semibold leading-snug text-slate-900 transition hover:border-slate-200 focus:border-indigo-300 focus:outline-none pointer-coarse:min-h-11"
          />
          {!locked && titleEditing && (
            <button
              type="button"
              data-title-done
              aria-label="Finish editing name"
              title="Finish editing name"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => titleRef.current?.blur()}
              className="tap inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 text-micro font-semibold text-indigo-800 transition hover:border-indigo-300 hover:bg-indigo-100"
            >
              <Check size={12} aria-hidden /> Done
            </button>
          )}
          {!locked && !item.blocked && (
            <button
              type="button"
              onClick={() => setBlockOpen((o) => !o)}
              aria-expanded={blockOpen}
              className="tap group flex shrink-0 items-center justify-end"
            >
              <span
                className={cn(
                  'flex items-center gap-1 rounded-lg border px-2 py-1 text-meta font-medium transition',
                  blockOpen
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : 'border-slate-200 text-slate-600 group-hover:border-rose-200 group-hover:bg-rose-50 group-hover:text-rose-600',
                )}
              >
                <Flag size={12} aria-hidden /> Mark blocked
              </span>
            </button>
          )}
        </div>

        {somewhereToGo && itemBoard && noticeContext && (
          <div
            data-panel-offboard
            data-panel-offboard-context={noticeContext}
            data-panel-offboard-readonly={offOwnBoard ? '' : undefined}
            className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-micro text-indigo-900"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {offOwnBoard && (
                  <span
                    data-panel-offboard-lock
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-indigo-300 bg-surface px-1.5 py-0.5 text-micro font-semibold text-indigo-800"
                  >
                    <Lock size={11} aria-hidden /> Read-only
                  </span>
                )}
                <p className="font-semibold">
                  {itemBoard.id !== viewedBoardId
                    ? `This card is on ${itemBoard.name}`
                    : `This card is on the ${itemBoard.name} board`}
                </p>
              </div>
              <p data-panel-offboard-detail className="mt-0.5 leading-snug text-indigo-800">
                {noticeContext === 'away'
                  ? offOwnBoard
                    ? `Opened away from a board. Open it on ${itemBoard.name} to edit.`
                    : 'Opened away from a board. Edits here still change this card.'
                  : noticeContext === 'linked'
                    ? `Shown here in a linked workflow on ${viewedBoard?.name ?? 'this board'}. Open it on ${itemBoard.name} to edit.`
                    : noticeContext === 'boundary'
                      ? `Shown here as an external dependency on ${viewedBoard?.name ?? 'this board'}. Open it on ${itemBoard.name} to edit.`
                      : `Not shown on ${viewedBoard?.name ?? 'this board'}. Open it on ${itemBoard.name} to edit.`}
              </p>
            </div>
            <button
              type="button"
              data-panel-offboard-open
              onClick={() => goTo(item.id)}
              className="tap inline-flex shrink-0 items-center gap-1 rounded-md border border-indigo-300 bg-surface px-2 py-1 text-micro font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <SquareArrowOutUpRight size={11} aria-hidden />
              Open on {itemBoard.name}
            </button>
          </div>
        )}
        {!archived && item.blocked && (
          <div
            data-blocked-callout
            className={cn(
              'mt-2 flex gap-2 rounded-xl bg-rose-50 px-3 py-2 text-rose-900 ring-1 ring-rose-200',
              item.blockedReason ? 'items-start' : 'items-center',
              justBlocked && 'motion-callout',
            )}
          >
            <Ban size={14} className={cn('shrink-0 text-rose-600', item.blockedReason && 'mt-0.5')} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-meta font-semibold leading-snug">Blocked</p>
              {item.blockedReason && (
                <p data-blocked-reason className="mt-0.5 break-words text-meta leading-snug text-rose-800">
                  {item.blockedReason}
                </p>
              )}
            </div>
            {!locked && (
              <button
                type="button"
                onClick={() => unblockItem(item.id)}
                className="tap flex shrink-0 items-center gap-1 rounded-md border border-rose-300 bg-surface px-2 py-1 text-meta font-medium text-rose-700 transition hover:bg-rose-100"
              >
                <Ban size={12} aria-hidden /> Unblock
              </button>
            )}
          </div>
        )}
        {!archived && blockOpen && !item.blocked && (
          <div className="mt-2 flex items-center gap-1.5">
            <input
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Why is it blocked? (optional)"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  blockItem(item.id, blockReason)
                  setBlockReason('')
                  setBlockOpen(false)
                }
              }}
              className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2 py-1.5 text-meta outline-none transition focus:ring-2 focus:ring-rose-300"
            />
            <button
              onClick={() => {
                blockItem(item.id, blockReason)
                setBlockReason('')
                setBlockOpen(false)
              }}
              className="tap flex shrink-0 items-center justify-center gap-1 rounded-lg bg-solid-rose-600 px-2.5 py-1.5 text-meta font-semibold text-white transition hover:bg-solid-rose-700"
            >
              <Ban size={12} /> Block
            </button>
          </div>
        )}

        {/* One row, always: a label never breaks onto a second line, and a strip wider than the
            panel scrolls sideways rather than wrapping. */}
        <div data-panel-tabs className="mt-2 flex items-center gap-0.5 overflow-x-auto overscroll-x-contain rounded-lg bg-slate-100 p-0.5 [scrollbar-width:none] handheld:gap-0">
          {tabs.map((t) => {
            const on = tab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                aria-pressed={on}
                className={cn(
                  'tap flex flex-1 shrink-0 handheld:flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1.5 text-meta font-medium transition handheld:px-1',
                  on ? 'bg-surface font-semibold text-indigo-600 shadow-sm' : 'text-slate-600 hover:text-slate-900',
                )}
              >
                {t.label}
              </button>
            )
          })}
        </div>
      </header>

      {refusal && (
        <div className="shrink-0 border-b border-rose-200 bg-rose-50 px-4 py-2 text-meta text-rose-900">
          <p>
            {refusal.reason === 'held'
              ? `${refusal.holderName ?? 'Someone else'} has this card open, so this change was not saved.`
              : refusal.reason === 'changed'
                ? 'The card changed while you were editing. This change was not saved; your words are still here.'
                : 'This change could not be saved.'}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => {
                void navigator.clipboard?.writeText(`${item.title}\n\n${item.description ?? ''}`.trim())
              }}
              className="rounded-md border border-rose-300 bg-surface px-2 py-0.5 text-meta font-medium text-rose-800 hover:bg-rose-100"
            >
              Copy my words
            </button>
            <button
              onClick={() => {
                // Taking the server's version is the end of the refusal: the card is editable again.
                if (refusal.server) {
                  const server = refusal.server
                  useStore.setState((state) => ({
                    items: state.items.map((local) => (local.id === server.id ? server : local)),
                  }))
                }
                useSync.getState().forget(item.id)
              }}
              className="rounded-md border border-rose-300 bg-surface px-2 py-0.5 text-meta font-medium text-rose-800 hover:bg-rose-100"
            >
              {refusal.server ? "Take the server's version" : 'Reload the card'}
            </button>
          </div>
        </div>
      )}

      {pen && (
        <div className="shrink-0 border-b border-amber-200 bg-amber-50 px-4 py-2 text-meta text-amber-900">
          {pen.mine
            ? 'This card is open in another tab, so it is locked for editing here.'
            : `${pen.holderName ?? 'Somebody else'} has this card open, so it is locked for editing.`}{' '}
          You can still read it and move it; the writing is theirs until they close it.
        </div>
      )}

      {archived && (
        <div className="shrink-0 border-b border-slate-200 bg-slate-50 px-4 py-2 text-meta text-slate-700">
          {archivedLabel}: read-only until you restore it.
        </div>
      )}

      {boardArchived && (
        <div
          data-panel-archived-board
          className="shrink-0 border-b border-slate-200 bg-slate-50 px-4 py-2 text-meta text-slate-700"
        >
          This board is archived, so this card is read-only. Unarchive the board to make changes.
        </div>
      )}

      {readOnlyEndToEnd && !archived && !boardArchived && !offOwnBoard && (
        <div
          data-panel-readonly
          className="shrink-0 border-b border-slate-200 bg-slate-50 px-4 py-2 text-meta text-slate-700"
        >
          End-to-end is a read-only view. Open the item on its board to edit it.
        </div>
      )}

      {!canWrite && !archived && !boardArchived && (
        <div className="shrink-0 border-b border-slate-200 bg-slate-50 px-4 py-2 text-meta text-slate-700">
          You are a <span className="font-semibold">Viewer</span> here, so this card is read-only. You can still
          comment in the <span className="font-semibold">Comments</span> tab.
        </div>
      )}

      {/* ---- Body ---------------------------------------------------------------- */}
      {/* The panel is the one place a card's own words are worth copying, so it opts back in.
          A lease somebody else holds disables every control inside, without hiding a word of it:
          a card somebody has open still opens here, and a reader must never be shown a field that
          would refuse them. The same is true of a Viewer's role, which closes the fields and not
          the tab bar above them. */}
      <fieldset
        disabled={locked}
        className="m-0 flex min-h-0 min-w-0 flex-1 flex-col border-0 p-0 short:flex-none"
      >
      <div data-panel-scroll className="min-h-0 flex-1 select-text space-y-4 overflow-y-auto px-4 py-3 text-meta [scrollbar-gutter:stable] short:flex-none short:overflow-visible">
        {tab === 'overview' && (
          <>
            {/* Warnings first, because that is what they are for: the card's badge row says
                something is wrong, and this says how much and takes you to it. One chip per
                signal — the summary — and the work behind a chip on request. */}
            {isInitiative && !archived && shownWarnings.length > 0 && (
              <section
                data-card-warnings
                aria-label={`${shownWarnings.length} warning${shownWarnings.length === 1 ? '' : 's'}`}
                className="flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50/70 p-3"
              >
                <div className="flex items-center gap-1.5 text-amber-900">
                  <TriangleAlert size={16} className="shrink-0" />
                  <span className="text-meta font-bold">
                    {shownWarnings.length} {shownWarnings.length === 1 ? 'warning' : 'warnings'}
                  </span>
                </div>
                <ul data-initiative-warning-list className="flex flex-col gap-2">
                  {shownWarnings.map((w, index) => (
                    <li
                      key={w.key}
                      data-initiative-warning={w.key}
                      className={cn(
                        'flex min-w-0 flex-col items-start gap-1',
                        index > 0 && 'border-t border-amber-200/70 pt-2',
                      )}
                    >
                      <span
                        data-initiative-warning-label
                        className={cn(
                          FLAG_BADGE_SHAPE,
                          FLAG_BADGE[w.tone],
                          'max-w-full whitespace-normal text-left leading-snug select-none',
                        )}
                      >
                        {w.label}
                      </span>
                      <div className="w-full min-w-0">
                        <p className="min-w-0 break-words text-meta leading-relaxed text-slate-700">
                          <WarningReason why={w.why} refs={w.refs} onOpen={openOrGo} />
                        </p>
                        {w.cards.length > 0 && (
                          <div className="mt-1 space-y-0.5">
                            {w.cards.slice(0, WARN_CARDS).map((c) => {
                              const there = boardOf(c.id)
                              return (
                                <button
                                  key={c.id}
                                  onClick={() => goTo(c.id)}
                                  title={`Open ${c.title}${there ? ` — on ${there.name}` : ''}`}
                                  className="flex w-full items-center gap-1.5 rounded-md px-1 py-1 text-left transition hover:bg-amber-100/70"
                                >
                                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: chipColors(typeColor(c.typeId)).background }} />
                                  <span className="min-w-0 flex-1 truncate text-slate-700">{c.title}</span>
                                  {/* Which board it is on, when that is not this one — the warning is
                                      often resolved somewhere else. */}
                                  {there && there.id !== boardId && <span className="shrink-0 text-micro text-slate-600">{there.name}</span>}
                                  <ArrowRight size={11} className="shrink-0 text-slate-400" />
                                </button>
                              )
                            })}
                            {w.cards.length > WARN_CARDS && (
                              <p className="px-1 text-micro text-slate-600">
                                +{w.cards.length - WARN_CARDS} more
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {!isInitiative && !archived && shownCardWarnings.length > 0 && (
              <section
                data-card-warnings
                aria-label={`${shownCardWarnings.length} warning${shownCardWarnings.length === 1 ? '' : 's'}`}
                className="flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50/70 p-3"
              >
                <div className="flex items-center gap-1.5 text-amber-900">
                  <TriangleAlert size={16} className="shrink-0" />
                  <span className="text-meta font-bold">
                    {shownCardWarnings.length} {shownCardWarnings.length === 1 ? 'warning' : 'warnings'}
                  </span>
                </div>
                <ul data-card-warning-list className="flex flex-col gap-2">
                  {shownCardWarnings.map((warning, index) => (
                    <li
                      key={warning.key}
                      data-card-warning={warning.key}
                      className={cn(
                        'flex min-w-0 flex-col items-start gap-1',
                        index > 0 && 'border-t border-amber-200/70 pt-2',
                      )}
                    >
                      <span
                        className={cn(
                          FLAG_BADGE_SHAPE,
                          FLAG_BADGE[warning.tone],
                          'max-w-full whitespace-normal text-left leading-snug',
                        )}
                      >
                        {warning.label}
                      </span>
                      {warning.key === 'waiting' && 'refs' in warning && warning.refs && warning.refs.length > 0 ? (
                        <div className="w-full min-w-0 space-y-1">
                          <p className="min-w-0 break-words text-meta leading-relaxed text-slate-700">
                            {waitingDependencyLead(warning.refs.length)}
                          </p>
                          {dependencyReferenceList(warning.refs)}
                        </div>
                      ) : (
                        <p className="min-w-0 break-words text-meta leading-relaxed text-slate-700">
                          <WarningReason why={warning.why} refs={'refs' in warning ? warning.refs : undefined} onOpen={openOrGo} />
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {!isInitiative && !archived && parentWarnings.length > 0 && (
              <section
                data-parent-warnings
                aria-label={`${parentWarnings.length} parent initiative warning${parentWarnings.length === 1 ? '' : 's'}`}
                className="flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50/70 p-3"
              >
                <div className="flex items-center gap-1.5 text-amber-900">
                  <TriangleAlert size={16} className="shrink-0" />
                  <span className="text-meta font-bold">From the parent initiative</span>
                </div>
                <ul data-parent-warning-list className="flex flex-col gap-2">
                  {parentWarnings.map((warning, index) => (
                    <li
                      key={warning.key}
                      data-parent-warning={warning.key}
                      className={cn(
                        'flex min-w-0 flex-col items-start gap-1',
                        index > 0 && 'border-t border-amber-200/70 pt-2',
                      )}
                    >
                      <span
                        className={cn(
                          FLAG_BADGE_SHAPE,
                          FLAG_BADGE[warning.tone],
                          'max-w-full whitespace-normal text-left leading-snug',
                        )}
                      >
                        {warning.label}
                      </span>
                      <div className="min-w-0 break-words text-meta leading-relaxed text-slate-700">
                        <button
                          type="button"
                          data-warning-reference={warning.parent.id}
                          onClick={() => goTo(warning.parent.id)}
                          title={`Open “${warning.parent.title}”`}
                          // Under a finger the name is a line of its own, tall enough to tap, and
                          // the reason follows on the next; in a sentence it would be 18 px tall.
                          className="tap cursor-pointer font-medium text-indigo-700 hover:underline pointer-coarse:flex pointer-coarse:items-center pointer-coarse:text-left"
                        >
                          “{warning.parent.title}”
                        </button>
                        <span className="pointer-coarse:hidden">{' \u00b7 '}</span>
                        <WarningReason why={warning.why} refs={warning.refs} onOpen={openOrGo} />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* The Details card opens with a structured summary of what is set, then reveals
                the full properties grid on Expand. Description and the work below stay in view
                without scrolling past fields the card face already carries. */}
            <details
              data-overview-properties
              data-overview-details
              open={overviewDetailsOpen}
              onToggle={(event) => setOverviewDetailsOpen(event.currentTarget.open)}
              className="group rounded-xl bg-slate-50 ring-1 ring-slate-200"
            >
              <summary
                data-overview-summary
                className="block cursor-pointer list-none rounded-xl px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 pointer-coarse:min-h-11"
              >
                <div data-overview-summary-header className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-micro font-semibold tracking-wide text-slate-600 uppercase">Details</span>
                  <span
                    data-overview-toggle
                    className="inline-grid grid-cols-[auto_auto] items-center gap-1 rounded-md border border-slate-200 bg-surface px-1.5 py-0.5 text-micro font-semibold tracking-wide text-slate-600 uppercase transition group-hover:border-indigo-300 group-hover:text-indigo-700"
                  >
                    <span className="inline-grid">
                      <span data-overview-expand-label className="col-start-1 row-start-1">
                        Expand
                      </span>
                      <span data-overview-collapse-label className="col-start-1 row-start-1">
                        Collapse
                      </span>
                    </span>
                    <ChevronDown data-overview-chevron size={11} className="shrink-0 transition" aria-hidden />
                  </span>
                </div>

                <dl data-overview-summary-content className="grid grid-cols-2 gap-x-4 gap-y-2">
                  <div className="col-span-2 min-w-0">
                    <dt className="text-micro font-semibold tracking-wide text-slate-600 uppercase">
                      {summaryColumn ? 'Status & column' : 'Status'}
                    </dt>
                    <dd className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-meta text-slate-700">
                      <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', STAGE_DOT[stage])} />
                      <span className="font-medium">{summaryColumn ?? STAGE_LABELS[stage]}</span>
                    </dd>
                  </div>

                  {item.priority && (
                    <div className="min-w-0">
                      <dt className="text-micro font-semibold tracking-wide text-slate-600 uppercase">Priority</dt>
                      <dd className="mt-0.5 flex min-w-0 items-center gap-1.5 text-meta text-slate-700">
                        {(() => {
                          const Icon = PRIORITY_META[item.priority].icon
                          return <Icon size={12} className={cn('shrink-0', PRIORITY_META[item.priority].dot)} />
                        })()}
                        <span className="font-medium">{PRIORITY_META[item.priority].label}</span>
                      </dd>
                    </div>
                  )}

                  {!isInitiative && (
                    <div
                      data-overview-summary-type={item.typeId}
                      className={cn('min-w-0', !item.priority && 'col-span-2')}
                    >
                      <dt className="text-micro font-semibold tracking-wide text-slate-600 uppercase">Type</dt>
                      <dd className="mt-0.5 flex min-w-0 items-center gap-1.5 text-meta text-slate-700">
                        {item.typeId !== NONE_TYPE_ID && (
                          <VocabularyMark icon={issueTypeIconKey(type)} color={type.color} size={13} swatch="type" />
                        )}
                        <span className="truncate font-medium">{type.name}</span>
                      </dd>
                    </div>
                  )}

                  {isInitiative && category && (
                    <div
                      data-overview-summary-category={category.id}
                      className={cn('min-w-0', !item.priority && 'col-span-2')}
                    >
                      <dt className="text-micro font-semibold tracking-wide text-slate-600 uppercase">Category</dt>
                      <dd className="mt-0.5 flex min-w-0 items-center gap-1.5 text-meta text-slate-700">
                        <VocabularyMark
                          icon={initiativeCategoryIconKey(category)}
                          color={category.color}
                          size={13}
                          dotClassName="h-2.5 w-2.5"
                        />
                        <span className="truncate font-medium">{category.name}</span>
                      </dd>
                    </div>
                  )}

                  {summaryParentTitle && (
                    <div className="col-span-2 min-w-0">
                      <dt className="text-micro font-semibold tracking-wide text-slate-600 uppercase">Parent</dt>
                      <dd className="mt-0.5 min-w-0 text-meta text-slate-700">
                        <span className="block truncate font-medium">{summaryParentTitle}</span>
                      </dd>
                    </div>
                  )}

                  {summaryPeople.length > 0 && (
                    <div className="col-span-2 min-w-0">
                      <dt className="text-micro font-semibold tracking-wide text-slate-600 uppercase">People</dt>
                      <dd className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-meta text-slate-700">
                        {summaryPeople.map(({ id, user, name }) => (
                          <span key={id} className="inline-flex min-w-0 items-center gap-1">
                            {user ? (
                              <PersonAvatar user={user} small />
                            ) : (
                              <PersonAvatar user={{ name }} gone small className="ring-1 ring-slate-200" />
                            )}
                            <span className="truncate font-medium">{name}</span>
                          </span>
                        ))}
                      </dd>
                    </div>
                  )}

                  {itemTags.length > 0 && (
                    <div className="col-span-2 min-w-0">
                      <dt className="text-micro font-semibold tracking-wide text-slate-600 uppercase">Tags</dt>
                      <dd className="mt-0.5 flex flex-wrap items-center gap-1">
                        {itemTags.map((tag) => {
                          const chip = chipColors(tag.color)
                          return (
                            <span
                              key={tag.id}
                              data-overview-summary-tag={tag.id}
                              className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-meta font-medium"
                              style={{ backgroundColor: chip.background, color: chip.color }}
                            >
                              <TypeIcon icon={tag.icon} size={11} />
                              {tag.name}
                            </span>
                          )
                        })}
                      </dd>
                    </div>
                  )}

                  {summaryTargetDates && (
                    <>
                      <div className="min-w-0">
                        <dt className="text-micro font-semibold tracking-wide text-slate-600 uppercase">Target start</dt>
                        <dd className="mt-0.5 flex min-w-0 items-center gap-1.5 text-meta text-slate-700">
                          <CalendarDays size={12} className="shrink-0 text-slate-400" aria-hidden />
                          <span className="truncate font-medium">
                            {item.targetStartDate ? dueDay(item.targetStartDate) : '—'}
                          </span>
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-micro font-semibold tracking-wide text-slate-600 uppercase">Target end</dt>
                        <dd className="mt-0.5 flex min-w-0 items-center gap-1.5 text-meta text-slate-700">
                          <CalendarDays size={12} className="shrink-0 text-slate-400" aria-hidden />
                          <span className="truncate font-medium">
                            {item.targetEndDate ? dueDay(item.targetEndDate) : '—'}
                          </span>
                        </dd>
                      </div>
                    </>
                  )}

                  {item.dueDate && (
                    <div className="col-span-2 min-w-0">
                      <dt className="text-micro font-semibold tracking-wide text-slate-600 uppercase">Due</dt>
                      <dd className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
                        {summaryDue && summaryDue.tone !== 'later' && (
                          <span
                            data-overview-summary-due-date={summaryDue.date}
                            className="whitespace-nowrap text-meta font-medium text-slate-700"
                          >
                            {dueDay(summaryDue.date)}
                          </span>
                        )}
                        <DueChip item={item} complete={complete} />
                      </dd>
                    </div>
                  )}

                  {item.externalUrl && (
                    <div className="col-span-2 min-w-0">
                      <dt className="text-micro font-semibold tracking-wide text-slate-600 uppercase">External link</dt>
                      <dd className="mt-0.5 flex min-w-0 items-center gap-1.5 text-meta text-slate-700">
                        <Link2 size={12} className="shrink-0 text-slate-400" aria-hidden />
                        <span className="truncate font-medium" title={item.externalUrl}>
                          {item.externalLabel || item.externalUrl}
                        </span>
                      </dd>
                    </div>
                  )}
                </dl>
              </summary>

              <div data-overview-fields className="border-t border-slate-200 px-3 py-2">
                <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                {/* Status and column are one fact; the editable version keeps that shape and
                    opens the column menu from the same value the summary shows. */}
                <StatusColumnField
                  itemId={item.id}
                  boardId={boardId}
                  disabled={!canWrite || boardArchived}
                  stage={stage}
                  canChangeColumn={!isInitiative && !archived && !boardArchived}
                />

                <Field label="Priority">
                  <div ref={priorityMenuRef} className="relative w-full min-w-0">
                    <button
                      onClick={() => {
                        setTypeOpen(false)
                                            setPriorityOpen((o) => !o)
                      }}
                      className={cn(WELL, 'w-full text-left font-medium outline-none transition focus:ring-2 focus:ring-indigo-400')}
                    >
                      {item.priority ? (
                        <>
                          {(() => {
                            const Icon = PRIORITY_META[item.priority].icon
                            return <Icon size={12} className={cn('shrink-0', PRIORITY_META[item.priority].dot)} />
                          })()}
                          <span>{PRIORITY_META[item.priority].label}</span>
                        </>
                      ) : (
                        <span className="text-slate-600">None</span>
                      )}
                      <ChevronDown size={12} className="ml-auto shrink-0 text-slate-400" />
                    </button>
                    {priorityOpen && (
                      <div data-priority-menu className="motion-menu absolute left-0 right-0 z-20 mt-1 overflow-hidden rounded-lg border border-slate-200 bg-surface py-0.5 shadow-lg">
                        <button
                          onClick={() => { setItemFields(item.id, { priority: undefined }); setPriorityOpen(false) }}
                          className="flex w-full items-center gap-1.5 px-2 py-1.5 text-left text-meta text-slate-600 hover:bg-slate-50"
                        >
                          <span className="h-3 w-3 shrink-0" aria-hidden />
                          <span className="min-w-0 flex-1 truncate">None</span>
                          {!item.priority && <Check size={11} className="ml-auto text-indigo-600" />}
                        </button>
                        {PRIORITY_ORDER.map((p) => {
                          const { label, icon: Icon, dot } = PRIORITY_META[p]
                          return (
                            <button
                              key={p}
                              onClick={() => { setItemFields(item.id, { priority: p }); setPriorityOpen(false) }}
                              className="tap flex w-full items-center gap-1.5 px-2 py-1.5 text-left text-meta text-slate-700 hover:bg-slate-50"
                            >
                              <Icon size={12} className={cn('shrink-0', dot)} />
                              <span className="min-w-0 flex-1 truncate">{label}</span>
                              {item.priority === p && <Check size={11} className="ml-auto text-indigo-600" />}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </Field>

                {isInitiative && (
                  <Field label="Category" bare>
                    <div ref={categoryMenuRef} className="relative w-full min-w-0">
                      <button
                        type="button"
                        aria-label={`Category: ${category?.name ?? 'None'}`}
                        aria-haspopup="listbox"
                        aria-expanded={categoryOpen}
                        data-category-id={item.initiativeCategoryId ?? 'none'}
                        onClick={() => {
                          setPriorityOpen(false)
                          setTypeOpen(false)
                          setCategoryOpen((open) => !open)
                        }}
                        className={cn(WELL, 'w-full text-left font-medium outline-none transition focus:ring-2 focus:ring-indigo-400')}
                      >
                        {category && <VocabularyMark icon={initiativeCategoryIconKey(category)} color={category.color} size={13} dotClassName="h-2.5 w-2.5" />}
                        <span className="min-w-0 truncate">{category?.name ?? 'None'}</span>
                        <ChevronDown size={12} className={cn('ml-auto shrink-0 text-slate-400 transition', categoryOpen && 'rotate-180')} />
                      </button>

                      {categoryOpen && (
                        <div
                          role="listbox"
                          aria-label="Category"
                          className="motion-menu absolute left-0 z-20 mt-1 w-max min-w-full max-w-[16rem] overflow-hidden rounded-lg border border-slate-200 bg-surface py-0.5 shadow-lg"
                        >
                          <button
                            type="button"
                            role="option"
                            aria-selected={!item.initiativeCategoryId}
                            onClick={() => { setInitiativeCategory(item.id, undefined); setCategoryOpen(false) }}
                            className="tap flex w-full items-center gap-1.5 px-2 py-1.5 text-left text-meta text-slate-700 hover:bg-slate-50"
                          >
                            <span className="h-[13px] w-[13px] shrink-0" aria-hidden />
                            <span className="flex-1 truncate">None</span>
                            {!item.initiativeCategoryId && <Check size={11} className="ml-auto shrink-0 text-indigo-600" />}
                          </button>
                          {categories.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              role="option"
                              aria-selected={item.initiativeCategoryId === c.id}
                              data-category-id={c.id}
                              onClick={() => { setInitiativeCategory(item.id, c.id); setCategoryOpen(false) }}
                              className="tap flex w-full items-center gap-1.5 px-2 py-1.5 text-left text-meta text-slate-700 hover:bg-slate-50"
                            >
                              <VocabularyMark icon={initiativeCategoryIconKey(c)} color={c.color} size={13} dotClassName="h-2.5 w-2.5" />
                              <span className="flex-1 truncate">{c.name}</span>
                              {item.initiativeCategoryId === c.id && <Check size={11} className="ml-auto shrink-0 text-indigo-600" />}
                            </button>
                          ))}
                          {category && !categories.some((c) => c.id === category.id) && (
                            <button
                              type="button"
                              role="option"
                              aria-selected={item.initiativeCategoryId === category.id}
                              onClick={() => { setInitiativeCategory(item.id, category.id); setCategoryOpen(false) }}
                              className="tap flex w-full items-center gap-1.5 px-2 py-1.5 text-left text-meta text-slate-700 hover:bg-slate-50"
                            >
                              <VocabularyMark icon={initiativeCategoryIconKey(category)} color={category.color} size={13} dotClassName="h-2.5 w-2.5" />
                              <span className="flex-1 truncate">{category.name}</span>
                              <span className="shrink-0 text-micro text-slate-500">another board</span>
                              {item.initiativeCategoryId === category.id && <Check size={11} className="ml-auto shrink-0 text-indigo-600" />}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </Field>
                )}

                {/* Type is the label a card wears. An initiative's type is what makes it one, so it
                    is fixed (the ⋯ menu says so) and its row has only Priority.

                    The menu carries the type's colour, the way the card menu does: a label is
                    easier to recognise as a dot than as a word alone. "None" is left bare,
                    because it is the absence of a type rather than another mark. */}
                {!typeIsFixed && (
                  <Field label="Type" bare>
                    <div ref={typeMenuRef} className="relative w-full min-w-0">
                      <button
                        type="button"
                        aria-label={`Type: ${type.name}`}
                        aria-haspopup="listbox"
                        aria-expanded={typeOpen}
                        data-type-id={item.typeId}
                        onClick={() => {
                          setPriorityOpen(false)
                                                setTypeOpen((open) => !open)
                        }}
                        className={cn(WELL, 'w-full text-left font-medium outline-none transition focus:ring-2 focus:ring-indigo-400')}
                      >
                        {item.typeId !== NONE_TYPE_ID && (
                          <VocabularyMark icon={issueTypeIconKey(type)} color={type.color} size={13} swatch="type" />
                        )}
                        <span className="min-w-0 truncate">{type.name}</span>
                        <ChevronDown size={12} className={cn('ml-auto shrink-0 text-slate-400 transition', typeOpen && 'rotate-180')} />
                      </button>

                      {typeOpen && (
                        <div
                          role="listbox"
                          aria-label="Type"
                          className="motion-menu absolute left-0 z-20 mt-1 w-max min-w-full max-w-[16rem] overflow-hidden rounded-lg border border-slate-200 bg-surface py-0.5 shadow-lg"
                        >
                          {typeOptions.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              role="option"
                              aria-selected={item.typeId === t.id}
                              data-type-id={t.id}
                              onClick={() => { setItemFields(item.id, { typeId: t.id }); setTypeOpen(false) }}
                              className="tap flex w-full items-center gap-1.5 px-2 py-1.5 text-left text-meta text-slate-700 hover:bg-slate-50"
                            >
                              {t.id !== NONE_TYPE_ID ? (
                                <VocabularyMark icon={issueTypeIconKey(t)} color={t.color} size={13} swatch="type" />
                              ) : (
                                <span className="h-[13px] w-[13px] shrink-0" aria-hidden />
                              )}
                              <span className="flex-1 truncate">{t.name}</span>
                              {item.typeId === t.id && <Check size={11} className="ml-auto shrink-0 text-indigo-600" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </Field>
                )}

                {!discoveryItem && (
                  <Field
                    label="Parent"
                    className="col-span-2"
                    bare
                    hint={
                      mappedRoot
                        ? `Serves ${attributed[0]?.title ?? 'an objective'}. Choose No parent to clear the objective before picking an initiative.`
                        : undefined
                    }
                  >
                    <ParentPicker value={parentValue} options={parentOptions} onChange={chooseParent} />
                  </Field>
                )}

                <Field label="People" className="col-span-2" bare>
                  {/* One field holds the people and the way to add one: the chips wrap inside the
                      well, and the search keeps a workable width on the last line. Before, the
                      picker and the chips shared a bare row, so each person added squeezed the
                      input until the chips spilled onto a line of their own with no field around
                      them. Typing searches the workspace's own people: there is no way here to
                      invent one, because a person is an account and an invitation is the way in. */}
                  <div data-dense className={cn(WELL, 'min-h-[34px] flex-wrap gap-1 pointer-coarse:py-0.5')}>
                    {(item.assignees ?? []).map((id) => {
                      const u = userById(id)
                      const name = nameOfUser(users, id) ?? FORMER_MEMBER
                      return (
                        <span key={id} className={CHIP} title={u ? name : `${name}: their account was removed`}>
                          {u ? (
                            <PersonAvatar user={u} small />
                          ) : (
                            <PersonAvatar user={{ name }} gone small className="ring-1 ring-slate-200" />
                          )}
                          {name}
                          <button
                            onClick={() => setItemFields(item.id, { assignees: (item.assignees ?? []).filter((x) => x !== id) })}
                            className="flex items-center justify-center text-slate-500 transition hover:text-rose-600 pointer-coarse:-my-1 pointer-coarse:-mr-1 pointer-coarse:h-6 pointer-coarse:w-6"
                            title={`Remove ${name}`}
                            aria-label={`Remove ${name}`}
                          >
                            <X size={11} />
                          </button>
                        </span>
                      )
                    })}
                    <PersonPicker
                      users={users}
                      exclude={item.assignees ?? []}
                      onPick={(user) => addAssignee(item.id, user.id)}
                      label="Add a person"
                      emptyLabel="Everyone is already on the card."
                      className="min-w-[7rem] flex-1"
                      bare
                    />
                  </div>
                </Field>

                {/* Tags — a set, on a card or an initiative alike. Adding offers this board's tags
                    (the board whose surface the panel is beside); removing always works, so an item
                    can be cleared whatever happened to a definition. */}
                <Field
                  label="Tags"
                  className="col-span-2"
                  bare
                  hint={boardTagList.length === 0 ? 'No tags on this board yet.' : undefined}
                >
                  {/* The shape People wears: one well, its chips inside, and the way to add one
                      on the last line. Type to find a tag the board defines — or to make a new
                      one, which the board settings then owns like any other. */}
                  <div data-dense className={cn(WELL, 'min-h-[34px] flex-wrap gap-1 pointer-coarse:py-0.5')}>
                    {itemTags.map((t) => {
                      const chip = chipColors(t.color)
                      return (
                        <span
                          key={t.id}
                          data-item-tag={t.id}
                          className="flex select-none items-center gap-1 rounded-md px-1.5 py-0.5 text-meta font-medium"
                          style={{ backgroundColor: chip.background, color: chip.color }}
                        >
                          <TypeIcon icon={t.icon} size={11} />
                          {t.name}
                          <button
                            onClick={() => toggleItemTag(boardId, item.id, t.id)}
                            className="flex items-center justify-center opacity-60 transition hover:opacity-100 pointer-coarse:-my-1 pointer-coarse:-mr-1 pointer-coarse:h-6 pointer-coarse:w-6 pointer-coarse:opacity-100"
                            title={`Remove ${t.name}`}
                            aria-label={`Remove ${t.name}`}
                          >
                            <X size={11} />
                          </button>
                        </span>
                      )
                    })}
                    <TagInput
                      tags={boardTagList}
                      carried={item.tagIds ?? []}
                      onAdd={(id) => toggleItemTag(boardId, item.id, id)}
                      onCreate={(name) => {
                        const id = addTag(boardId, name, TAG_PALETTE[boardTagList.length % TAG_PALETTE.length])
                        if (id) toggleItemTag(boardId, item.id, id)
                      }}
                      className="min-w-[7rem] flex-1"
                      bare
                    />
                  </div>
                </Field>

                <Field label="Target start">
                  <div className={cn(WELL, WELL_FIELD, 'w-full')}>
                    <CalendarDays size={13} className="shrink-0 text-slate-400" />
                    <input
                      type="date"
                      value={item.targetStartDate ?? ''}
                      max={item.targetEndDate || undefined}
                      onChange={(e) => editTargetDate('targetStartDate', e.target.value)}
                      aria-label="Target start"
                      className={cn('min-w-0 flex-1 bg-transparent text-meta text-slate-700 outline-none', FIELD_TAP)}
                    />
                  </div>
                </Field>

                <Field label="Target end">
                  <div className={cn(WELL, WELL_FIELD, 'w-full')}>
                    <CalendarDays size={13} className="shrink-0 text-slate-400" />
                    <input
                      type="date"
                      value={item.targetEndDate ?? ''}
                      min={item.targetStartDate || undefined}
                      onChange={(e) => editTargetDate('targetEndDate', e.target.value)}
                      aria-label="Target end"
                      className={cn('min-w-0 flex-1 bg-transparent text-meta text-slate-700 outline-none', FIELD_TAP)}
                    />
                  </div>
                </Field>

                {shownDateError ? (
                  <p
                    role="alert"
                    data-date-error
                    className="col-span-2 flex items-start gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2 py-1.5 text-micro font-medium leading-snug text-rose-800"
                  >
                    <TriangleAlert size={12} className="mt-px shrink-0" aria-hidden />
                    <span>{shownDateError}</span>
                  </p>
                ) : dateWarning ? (
                  <p
                    data-date-warning="dueBeforeTarget"
                    className="col-span-2 flex items-start gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2 py-1.5 text-micro leading-snug text-amber-900"
                  >
                    <TriangleAlert size={12} className="mt-px shrink-0" aria-hidden />
                    <span>
                      <span className="font-semibold">{dateWarning.label}.</span> {dateWarning.why}
                    </span>
                  </p>
                ) : null}

                {/* The promise gets its own full-width row: its label and explanation fill the
                    left column while the date and its due/overdue chip sit in the right column
                    directly beneath Target end. On a phone the row stacks like the other fields. */}
                <div className="col-span-2 grid grid-cols-2 items-start gap-x-3 phone:grid-cols-1 phone:gap-y-1.5">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="text-meta font-medium text-slate-600">Due</span>
                    <span className="max-w-[11rem] text-micro leading-snug text-slate-600">
                      The day it is promised for, apart from the target window.
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className={cn(WELL, WELL_FIELD, 'w-full')}>
                      <CalendarClock size={13} className="shrink-0 text-slate-400" />
                      <input
                        type="date"
                        value={item.dueDate ?? ''}
                        onChange={(e) => setDueDate(item.id, e.target.value || undefined)}
                        aria-label="Due date"
                        className={cn('min-w-0 flex-1 bg-transparent text-meta text-slate-700 outline-none', FIELD_TAP)}
                      />
                    </div>
                    <DueChip item={item} complete={complete} />
                  </div>
                </div>

                {/* Where the work lives elsewhere. Two fields, because a link is a label and an
                    address: the label is what the card shows, and the address is what a reader
                    presses. Nothing is fetched — no preview, no icon from the other site — and
                    only a web address is written. */}
                <Field
                  label="External link"
                  className="col-span-2"
                  bare
                  hint="Where the work lives elsewhere: a ticket, design or page. Use http or https."
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className={cn(WELL, WELL_FIELD, 'flex-1')}>
                      <Link2 size={13} className="shrink-0 text-slate-400" />
                      <input
                        value={linkDraft ? linkDraft.label : item.externalLabel ?? ''}
                        onChange={(e) => {
                          setLinkDraft({ label: e.target.value, url: linkDraft ? linkDraft.url : item.externalUrl ?? '' })
                          setLinkError(undefined)
                        }}
                        onBlur={commitLink}
                        aria-label="External link label"
                        placeholder="Label, e.g. ATLAS-12"
                        className={cn('min-w-0 flex-1 bg-transparent text-meta text-slate-700 outline-none', FIELD_TAP)}
                      />
                    </div>
                    <div className={cn(WELL, WELL_FIELD, 'flex-[2]')}>
                      <input
                        value={linkDraft ? linkDraft.url : item.externalUrl ?? ''}
                        onChange={(e) => {
                          setLinkDraft({ label: linkDraft ? linkDraft.label : item.externalLabel ?? '', url: e.target.value })
                          setLinkError(undefined)
                        }}
                        onBlur={commitLink}
                        aria-label="External link URL"
                        placeholder="https://…"
                        inputMode="url"
                        className={cn('min-w-0 flex-1 bg-transparent text-meta text-slate-700 outline-none', FIELD_TAP)}
                      />
                      {(item.externalUrl || linkDraft?.url) && (
                        <button
                          onClick={clearLink}
                          title="Remove the link"
                          aria-label="Remove the external link"
                          className="tap -mr-2 flex shrink-0 items-center justify-center text-slate-500 transition hover:text-rose-600"
                        >
                          <X size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                  {linkError && <p className="mt-1 text-micro text-rose-600">{linkError}</p>}
                </Field>

                {/* Who made it: the record the server keeps, read where the item's other facts are
                    read. Never a field — no box, no control — and when the item predates the record
                    it says so, because a blank would read as "nobody made this". */}
                <Field label="Created by" className="col-span-2">
                  <div data-created-by={creator?.id ?? ''} className="flex min-h-[26px] items-center gap-1.5 text-meta text-slate-700">
                    {creator ? (
                      <>
                        <PersonAvatar user={creator} small />
                        <span className="font-medium">{creator.name}</span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-600" title={new Date(item.createdAt).toLocaleString()}>
                          {whenLabel(item.createdAt)}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-slate-500">Not recorded</span>
                        <span className="text-micro text-slate-500">— from before the record</span>
                      </>
                    )}
                  </div>
                </Field>
                </div>
              </div>
            </details>

            <Section label="Description">
              <Suspense
                fallback={
                  <div
                    role="textbox"
                    aria-label="Description"
                    aria-multiline="true"
                    aria-readonly={locked}
                    data-description-editor
                    className="rich-text max-h-72 min-h-[96px] overflow-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-surface px-3 py-2.5 text-meta leading-relaxed text-slate-700"
                  >
                    {item.description ?? ''}
                  </div>
                }
              >
                <DescriptionEditor
                  key={item.id}
                  itemId={item.id}
                  onOpenCard={openOrGo}
                  value={item.description ?? ''}
                  locked={locked}
                  onChange={(description) => setItemFields(item.id, { description })}
                  onFocus={() => startTextEdit(item.id, 'description', item.description ?? '')}
                  onBlur={() => endTextEdit('description')}
                />
              </Suspense>
            </Section>

            {/* Sub-tasks — a card's own lines of work. They are not work of their own: no
                placement, no WIP, no status beyond ticked. An initiative has children
                instead, and they are listed under Hierarchy. */}
            {!isInitiative && (
              <Section
                label="Sub-tasks"
                count={checklist.length}
                aside={
                  checklist.length > 0 ? (
                    <span className="text-micro text-slate-600">{checklist.filter((c) => c.done).length} of {checklist.length} done</span>
                  ) : undefined
                }
              >
                <div className="space-y-0.5">
                  {checklist.length === 0 && <p className="text-meta text-slate-600">No sub-tasks yet.</p>}
                  {checklist.map((entry) => (
                    <div key={entry.id} data-checklist-entry className="rounded-lg transition hover:bg-slate-50">
                    <div className="group flex items-center gap-2 px-1.5 py-1 pointer-coarse:gap-0 pointer-coarse:py-0">
                      <button
                        onClick={() => toggleChecklistEntry(item.id, entry.id)}
                        title={entry.done ? 'Untick' : 'Tick'}
                        className="tap flex shrink-0 items-center justify-center"
                      >
                        <span
                          className={cn(
                            'flex h-4 w-4 items-center justify-center rounded-md border transition',
                            entry.done ? 'border-emerald-600 bg-solid-emerald-600 text-white' : 'border-slate-300 bg-surface',
                          )}
                        >
                          {entry.done && <Check size={11} />}
                        </span>
                      </button>
                      {editingEntry === entry.id ? (
                        <input
                          data-checklist-editor
                          autoFocus
                          value={entryDraft}
                          onChange={(e) => setEntryDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEntry(entry.id)
                            if (e.key === 'Escape') {
                              abandoned.current = true
                              setEditingEntry(null)
                            }
                          }}
                          onBlur={() => saveEntry(entry.id)}
                          className="min-w-0 flex-1 rounded-md border border-indigo-300 bg-surface px-1.5 py-0.5 text-meta outline-none focus:ring-2 focus:ring-indigo-400 pointer-coarse:min-h-11"
                        />
                      ) : (
                        <button
                          onClick={() => startEditingEntry(entry.id, entry.text)}
                          title="Click to edit. Clearing it removes the line."
                          className={cn(
                            'min-w-0 flex-1 cursor-text truncate text-left text-meta pointer-coarse:self-stretch',
                            entry.done ? 'text-slate-600 line-through' : 'text-slate-700',
                          )}
                        >
                          {entry.text}
                        </button>
                      )}
                      {entry.dueDate && (
                        <>
                          <span
                            className={cn(
                              'shrink-0 text-micro',
                              lateDueWords.has(entry.id) ? 'font-medium text-rose-600' : 'text-slate-600',
                            )}
                            title={lateDueWords.get(entry.id)?.why}
                          >
                            {lateDueWords.get(entry.id)?.label ?? entry.dueDate}
                          </span>
                          <button
                            onClick={() => setChecklistEntryDue(item.id, entry.id, undefined)}
                            title="Clear due date"
                            aria-label={`Clear due date for ${entry.text}`}
                            className="shrink-0 text-slate-400 opacity-0 transition group-hover:opacity-100 hover:text-rose-600 focus-visible:opacity-100"
                          >
                            <X size={11} />
                          </button>
                        </>
                      )}
                      {/* Person: a button showing the assignee's avatar (the generic person
                          mark when there is none) opening an aligned people menu. Its avatar
                          is the read-back, so there is no separate initials chip. */}
                      <button
                        onClick={(e) => openPerson(entry.id, e.currentTarget)}
                        title={entry.assigneeId ? (nameOfUser(users, entry.assigneeId) ?? FORMER_MEMBER) : 'Assign a person'}
                        aria-label={`Person for ${entry.text}: ${entry.assigneeId ? (nameOfUser(users, entry.assigneeId) ?? FORMER_MEMBER) : 'Nobody'}`}
                        aria-expanded={personEntry === entry.id}
                        aria-haspopup="listbox"
                        className={cn(
                          'tap no-hover:opacity-100 grid h-6 w-6 shrink-0 place-items-center rounded-full transition hover:bg-slate-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-indigo-500',
                          entry.assigneeId ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
                        )}
                      >
                        {entry.assigneeId && userById(entry.assigneeId) ? (
                          <PersonAvatar user={userById(entry.assigneeId)!} small />
                        ) : entry.assigneeId ? (
                          <PersonAvatar user={{ name: FORMER_MEMBER }} gone />
                        ) : (
                          <UserRound size={13} className="text-slate-500" aria-hidden />
                        )}
                      </button>
                      {personEntry === entry.id && personAt && (
                        <div
                          ref={personPanelRef}
                          role="listbox"
                          aria-label={`Person for ${entry.text}`}
                          style={{ left: personAt.left, top: personAt.top }}
                          className="motion-menu fixed z-[60] max-h-64 w-[224px] overflow-y-auto rounded-lg border border-slate-300 bg-surface py-1 shadow-xl"
                        >
                          <button
                            type="button"
                            role="option"
                            aria-selected={!entry.assigneeId}
                            onClick={() => {
                              setChecklistEntryAssignee(item.id, entry.id, undefined)
                              closePerson()
                            }}
                            className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta text-slate-700 transition hover:bg-slate-50"
                          >
                            <span className="grid h-6 w-6 shrink-0 place-items-center">
                              <Minus size={13} className="text-slate-400" />
                            </span>
                            <span className="min-w-0 flex-1 truncate">Nobody</span>
                            {!entry.assigneeId && <Check size={14} className="shrink-0 text-indigo-600" />}
                          </button>
                          {entry.assigneeId && !userById(entry.assigneeId) && (
                            <div role="option" aria-selected className="flex w-full items-center gap-2 px-2.5 py-1.5 text-meta text-slate-500">
                              <PersonAvatar user={{ name: FORMER_MEMBER }} gone />
                              <span className="min-w-0 flex-1 truncate">{FORMER_MEMBER}</span>
                              <Check size={14} className="shrink-0 text-indigo-600" />
                            </div>
                          )}
                          {[...users]
                            .sort((a, b) => a.name.localeCompare(b.name))
                            .map((u) => (
                              <button
                                key={u.id}
                                type="button"
                                role="option"
                                aria-selected={entry.assigneeId === u.id}
                                onClick={() => {
                                  setChecklistEntryAssignee(item.id, entry.id, u.id)
                                  closePerson()
                                }}
                                className={cn(
                                  'flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta transition hover:bg-slate-50',
                                  entry.assigneeId === u.id ? 'text-indigo-800' : 'text-slate-700',
                                )}
                              >
                                <PersonAvatar user={u} />
                                <span className="min-w-0 flex-1 truncate">{u.name}</span>
                                {entry.assigneeId === u.id && <Check size={14} className="shrink-0 text-indigo-600" />}
                              </button>
                            ))}
                        </div>
                      )}
                      <button
                        onClick={(e) => openDate(entry.id, e.currentTarget)}
                        title="Due date"
                        aria-label={`Due date for ${entry.text}`}
                        aria-expanded={dateEntry === entry.id}
                        aria-haspopup="dialog"
                        className="tap no-hover:opacity-100 grid h-6 w-6 shrink-0 place-items-center rounded text-slate-500 opacity-0 transition group-hover:opacity-100 hover:text-slate-700 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-indigo-500"
                      >
                        <CalendarDays size={13} aria-hidden />
                      </button>
                      {dateEntry === entry.id && dateAnchor && (
                        <DatePickerPopover
                          anchor={dateAnchor}
                          value={entry.dueDate}
                          label={`Due date for ${entry.text}`}
                          triggerRef={dateTriggerRef}
                          onPick={(iso) => setChecklistEntryDue(item.id, entry.id, iso)}
                          onClose={closeDate}
                        />
                      )}
                      <button
                        onClick={() => removeChecklistEntry(item.id, entry.id)}
                        title="Remove"
                        aria-label={`Remove ${entry.text}`}
                        className="tap flex shrink-0 items-center justify-center text-slate-500 opacity-0 transition group-hover:opacity-100 hover:text-rose-600 focus-visible:opacity-100 no-hover:opacity-100"
                      >
                        <X size={13} />
                      </button>
                    </div>
                    </div>
                  ))}
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <input
                    value={newSubtask}
                    onChange={(e) => setNewSubtask(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') addSubtask()
                    }}
                    placeholder="Add a sub-task…"
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-surface px-2 py-1.5 text-meta outline-none transition focus:ring-2 focus:ring-indigo-400 pointer-coarse:min-h-11"
                  />
                  <button
                    disabled={newSubtask.trim().length === 0}
                    onClick={addSubtask}
                    className="tap flex shrink-0 items-center justify-center gap-1 rounded-lg bg-solid-indigo-600 px-2.5 py-1.5 text-meta font-medium text-white transition hover:bg-solid-indigo-500 disabled:pointer-events-none disabled:opacity-40"
                  >
                    <Plus size={12} /> Add
                  </button>
                </div>
              </Section>
            )}

            {/* Exit criteria — what the cell this card sits in on the open board asks before a card
                leaves it. A tick belongs to the card and stays when it moves on; nothing here
                blocks a move. No list in the cell, no section. */}
            {exitCriteria.length > 0 && (
              <Section
                label="Exit criteria"
                count={exitCriteria.length}
                aside={<span className="text-micro text-slate-600">{exitCriteria.length - openExitCriteria.length} of {exitCriteria.length} done</span>}
              >
                <div className="space-y-0.5">
                  {exitCriteria.map((criterion) => {
                    const ticked = criterion.done
                    return (
                      <button
                        key={criterion.id}
                        type="button"
                        onClick={() => toggleCriterionCheck(item.id, criterion.id)}
                        aria-pressed={ticked}
                        title={`${ticked ? 'Untick' : 'Tick'} “${criterion.text}”${
                          showExitCriteriaSources && criterion.laneName ? ` — applied by ${criterion.laneName}` : ''
                        }`}
                        className="flex w-full items-start gap-2 rounded-lg px-1.5 py-1.5 text-left transition hover:bg-slate-50"
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition',
                            ticked ? 'border-emerald-600 bg-solid-emerald-600 text-white' : 'border-slate-300 bg-surface',
                          )}
                        >
                          {ticked && <Check size={11} />}
                        </span>
                        <span className={cn('min-w-0 flex-1 break-words text-body', ticked && 'text-slate-600 line-through')}>{criterion.text}</span>
                        {showExitCriteriaSources && criterion.laneName && (
                          <span
                            data-criterion-source={criterion.laneId}
                            title={`Applied by ${criterion.laneName}`}
                            className="mt-px max-w-[48%] shrink-0 truncate rounded-md bg-slate-100 px-1.5 py-px text-micro font-medium leading-4 text-slate-600 ring-1 ring-slate-200"
                          >
                            via {criterion.laneName}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </Section>
            )}
            <Attachments key={item.id} itemId={item.id} canWrite={!locked} />
          </>
        )}

        {tab === 'hierarchy' && (
          <>
            {/* The objective leads, then the chain that delivers it, then the immediate parent
                that can be changed. */}
            <ObjectiveSection
              canServe={canServe}
              attributed={attributed}
              lineageObjectives={lineageObjectives}
              periods={periods}
              keyResults={keyResults}
              portfolioBoard={portfolioBoard}
              onPortfolioBoard={onPortfolioBoard}
              onShowObjective={showObjective}
              chain={lineageRows}
            />

            {/* The description — the card's own words. The editor is the rendered description:
                the toolbar formats in place, and the DOM is written back as markdown. */}

            {/* A chain with no objective reads as its own table; with an objective it is
                rendered inside the Rolls up to table by `ObjectiveSection`. */}
            {lineageRows && !hasObjectiveSection && (
              <Section label="Rolls up to">
                <div className="divide-y divide-slate-100 overflow-hidden rounded-xl bg-surface shadow-sm ring-1 ring-slate-200">
                  {lineageRows}
                </div>
              </Section>
            )}

            {/* The detailed reading of the progress bar only. Risks and warnings stay in the
                drawer's warning summary and on the cards themselves. Planned dates sit directly
                beneath it, before the children. */}
            {hierarchy && (
              <Section label="Progress below">
                  {hierarchy.progress.total === 0 ? (
                    <p data-hierarchy-empty className="text-meta text-slate-600">
                      Nothing below it yet. Progress appears when work is added.
                    </p>
                  ) : (
                    <div data-hierarchy-progress className="rounded-xl bg-surface p-3 ring-1 ring-slate-200">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span data-hierarchy-percent className="text-title font-semibold tabular-nums text-slate-900">
                          {hierarchy.progress.percent}%
                        </span>
                        <span className="text-meta text-slate-600">
                          {hierarchy.progress.done} of {hierarchy.progress.total} done
                        </span>
                      </div>
                      <StageProgressBar
                        className="mt-2"
                        counts={{
                          total: hierarchy.progress.total,
                          committed: hierarchy.progress.committed,
                          ...(hierarchy.progress.backlog > 0 ? { backlog: hierarchy.progress.backlog } : {}),
                          inProgress: hierarchy.progress.inProgress,
                          done: hierarchy.progress.done,
                        }}
                      />
                      <div className="mt-2 grid grid-cols-3 gap-1 phone:grid-cols-2 phone:gap-y-2">
                        {STAGE_ORDER.map((stage) => (
                          <div key={stage} data-hierarchy-stage={stage} className="min-w-0 text-center" title={`${STAGE_LABELS[stage]}: ${stageCount(hierarchy.progress, stage)}`}>
                            <div className="text-body font-semibold tabular-nums text-slate-800">{stageCount(hierarchy.progress, stage)}</div>
                            <div className="truncate text-micro text-slate-600">{STAGE_LABELS[stage]}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

              </Section>
            )}

            {/* Planned dates — the envelope over the children's target windows and the actual
                start and finish the move history supports. It sits directly beneath Progress
                below, before the children, so progress and plan read together. */}
            {hierarchy && (
              <Section label="Planned dates">
                {hierarchy.plan.total === 0 ? (
                  <p className="text-meta text-slate-600">Nothing below it yet.</p>
                ) : (
                  <div data-hierarchy-plan className="overflow-hidden rounded-xl bg-surface ring-1 ring-slate-200">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-1 px-2.5 py-2 text-micro">
                      <span />
                      <span className="text-right font-semibold uppercase tracking-wide text-slate-600">This initiative</span>
                      <span className="text-right font-semibold uppercase tracking-wide text-slate-600">Children</span>
                      <PlanRow label="Planned start" own={planDate(hierarchy.plan.ownStart)} children={planDate(hierarchy.plan.earliestStart)} />
                      <PlanRow label="Planned finish" own={planDate(hierarchy.plan.ownEnd)} children={planDate(hierarchy.plan.latestFinish)} />
                      <PlanRow label="Actual start" own="—" children={actualStart} />
                      <PlanRow label="Actual finish" own="—" children={actualFinish} />
                    </div>
                  </div>
                )}
              </Section>
            )}

            {/* Children — the items below an initiative, flat in stage order. Each row names its
                type and current status badge; no stage sub-sections or decorative dots. Only an
                initiative can be a parent, so a card never breaks down into anything; its own
                sub-tasks are lines of the card. */}
            {isInitiative && (
              <Section
                label="Breaks down into"
                count={children.length}
                aside={doneBelow && <span className="text-micro text-slate-600">{doneBelow}</span>}
              >
                {children.length === 0 ? (
                  <p className="text-meta text-slate-600">
                    Nothing under this yet. Add one with <span className="font-medium">+ Initiative</span> on the board.
                  </p>
                ) : (
                  <div data-hierarchy-children className="space-y-1">
                    {CHILD_STAGE_ORDER.flatMap((stage) =>
                      children
                        .filter((c) => statusStageOf(c.id, graph) === stage)
                        .map((c) => itemRow(c, () => openOrGo(c.id))),
                    )}
                  </div>
                )}
              </Section>
            )}

            {/* Everyone behind the work below — a plain aggregate list, direct people first, then
                people reached through cards and nested initiatives, with unassigned leaves last. */}
            {isInitiative && (
              <InitiativeInvolvement itemId={item.id} graph={graph} users={users} model={model} />
            )}

            {/* Dependencies — a link between two items, read both ways: what this card waits for,
                and what waits for it. Drawn like the chain above — each row is one target, and a
                board that is not this one is a way out rather than a word beside the title.
                Discovery options stay pre-commitment: type and tags organize them, never links. */}
            {!discoveryItem && (
              <Section label="Dependencies" count={dependencies.length + dependents.length}>
              <div className="space-y-1.5">
                {dependencyGroup(
                  'Depends on',
                  'Work this card waits for',
                  'Nothing.',
                  dependencies.map((dep) =>
                    linkRow(dep.dependency, {
                      onRemove: () => removeDependency(dep.dependency.id, dep.dependent.id),
                    }),
                  ),
                )}
                <ItemPicker
                  items={dependencyCandidates}
                  boardOf={(id) => boardOf(id)?.name}
                  onPick={(id) => { addDependency(id, item.id) }}
                  label="Add a dependency"
                  noun="item"
                  emptyLabel="Nothing is available to depend on."
                  noMatchLabel="No item matches."
                  triggerClassName="w-full pointer-coarse:min-h-11"
                />
              </div>
              {/* The other direction. Read-only here on purpose: the link belongs to the card
                  that waits, and that is the card whose plan changes when it goes — including
                  in the log. */}
              {dependencyGroup(
                'Waiting on this',
                'Work that waits for this card to be done',
                'Nothing.',
                dependents.map((dep) => linkRow(dep.dependent)),
              )}
              </Section>
            )}

            {/* Card mentions — context written where the reason lives, in the descriptions. Derived
                from the tokens rather than stored as another link table, so a rename is read live and
                removing a sentence removes both directions. */}
            <Section
              label="Card mentions"
              count={referenceReading.references.length + referenceReading.referencedBy.length}
            >
              {dependencyGroup(
                'Mentions',
                'Cards named in this card’s description with #',
                'Nothing.',
                referenceReading.references.map((c) => linkRow(c)),
              )}
              {dependencyGroup(
                'Mentioned by',
                'Cards whose descriptions mention this card',
                'Nothing.',
                referenceReading.referencedBy.map(({ item: c, context }) => linkRow(c, { context })),
              )}
            </Section>

          </>
        )}

        {tab === 'comments' && (
          <CommentsTab
            comments={comments}
            historyLoading={historyLoading}
            commentFocusId={commentFocusId}
            userById={userById}
            users={users}
            authorOf={authorOf}
            commentsEnd={commentsEnd}
            historyPage={historyPage}
            loadEarlier={loadEarlier}
            historyBusy={historyBusy}
            resolveReferences={{
              card: (id) => model.itemsById.get(id)?.title,
              user: (id) => userById(id)?.name,
            }}
            onOpenCard={(id) => {
              if (items.some((entry) => entry.id === id)) openOrGo(id)
            }}
          />
        )}

        {tab === 'history' && (
          <HistoryTab
            isInitiative={isInitiative}
            initiativeFlow={initiativeFlow}
            flowDetail={flowDetail}
            historyEntries={historyEntries}
            historyLoading={historyLoading}
            historyPage={historyPage}
            historyBusy={historyBusy}
            loadEarlier={loadEarlier}
            historyTotal={historyTotal}
            logLength={log.length}
            userById={userById}
            authorOf={authorOf}
            logStyles={LOG_STYLES}
          />
        )}
      </div>
      </fieldset>

      {/* ---- The composer: one line, and what it will do -------------------------
          The composer lives where the conversation is, in Comments. It is outside the fieldset on
          purpose: `item.comment` is a Viewer's, so the one control a read-only role keeps is the
          one it may actually use. An archived card takes no new notes. */}
      {tab === 'comments' && !archived && !boardArchived && !offOwnBoard && !readOnlyEndToEnd && (
      <div className="shrink-0 border-t border-slate-200 bg-surface px-4 py-2 short:sticky short:bottom-0 short:z-10">
        <div className="relative flex items-center gap-2">
          {picker && (
            <div
              id="mention-picker"
              data-mention-picker={picker.kind === 'user' ? '' : undefined}
              data-reference-picker
              data-reference-kind={picker.kind}
              role="listbox"
              aria-label={picker.kind === 'user' ? 'Mention a teammate' : 'Reference an issue'}
              className="absolute bottom-full left-0 z-10 mb-1 max-h-64 w-[min(20rem,100%)] overflow-y-auto rounded-lg border border-slate-300 bg-surface py-1 shadow-xl"
            >
              {picker.kind === 'user'
                ? picker.matches.map((user, index) => (
                    <button
                      key={user.id}
                      type="button"
                      role="option"
                      aria-selected={index === mentionActive}
                      onMouseDown={(event) => {
                        // Keep the composer focused; the press is choosing a name, not leaving the field.
                        event.preventDefault()
                      }}
                      onClick={() => chooseMention(user)}
                      onMouseEnter={() => setMentionActive(index)}
                      className={cn(
                        'flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta transition',
                        index === mentionActive ? 'bg-indigo-50 text-indigo-800' : 'text-slate-700 hover:bg-slate-50',
                      )}
                    >
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-solid-slate-700 text-micro font-bold text-white">
                        {initialsOf(user.name)}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{user.name}</span>
                    </button>
                  ))
                : picker.matches.map((card, index) => (
                    <button
                      key={card.id}
                      type="button"
                      role="option"
                      aria-selected={index === mentionActive}
                      data-reference-option={card.id}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => chooseCard(card)}
                      onMouseEnter={() => setMentionActive(index)}
                      className={cn(
                        'flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta transition',
                        index === mentionActive ? 'bg-indigo-50 text-indigo-800' : 'text-slate-700 hover:bg-slate-50',
                      )}
                    >
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-500 ring-1 ring-slate-200">
                        <Hash size={12} />
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium">#{card.title}</span>
                      {boardOf(card.id)?.name && (
                        <span className="max-w-[45%] shrink-0 truncate text-micro text-slate-500">
                          {boardOf(card.id)?.name}
                        </span>
                      )}
                    </button>
                  ))}
            </div>
          )}
          <input
            ref={noteRef}
            value={note}
            onChange={(e) => {
              setNote(e.target.value)
              setNoteCaret(e.target.selectionStart ?? e.target.value.length)
              setMentionActive(0)
              setMentionDismissed(null)
            }}
            onSelect={(e) => setNoteCaret(e.currentTarget.selectionStart ?? 0)}
            onKeyDown={(e) => {
              if (picker && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
                e.preventDefault()
                const step = e.key === 'ArrowDown' ? 1 : -1
                setMentionActive((at) => (at + step + picker.matches.length) % picker.matches.length)
                return
              }
              if (picker && (e.key === 'Enter' || e.key === 'Tab')) {
                e.preventDefault()
                if (picker.kind === 'user') {
                  const user = picker.matches[mentionActive] ?? picker.matches[0]
                  if (user) chooseMention(user)
                } else {
                  const card = picker.matches[mentionActive] ?? picker.matches[0]
                  if (card) chooseCard(card)
                }
                return
              }
              if (picker && e.key === 'Escape') {
                // The suggestion list is the topmost thing here: Escape closes it, not the drawer.
                e.preventDefault()
                e.stopPropagation()
                setMentionDismissed(picker.start)
                return
              }
              if (e.key === 'Enter') {
                e.preventDefault()
                sendNote()
              }
            }}
            placeholder="Write a comment · @ teammate · # issue"
            aria-label="Write a comment"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={pickerOpen}
            aria-controls={pickerOpen ? 'mention-picker' : undefined}
            className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-meta outline-none transition focus:ring-2 focus:ring-indigo-400 pointer-coarse:min-h-11"
          />
          <button
            disabled={note.trim().length === 0}
            onClick={sendNote}
            className="tap flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-solid-indigo-600 px-3 py-2 text-meta font-semibold text-white transition hover:bg-solid-indigo-500 disabled:pointer-events-none disabled:opacity-40"
          >
            <Send size={13} /> Send
          </button>
        </div>
        <div className="mt-1.5 flex items-center justify-between px-0.5 text-micro text-slate-600">
          {/* A finger has no Enter key to learn: the Send button says it. */}
          <span>
            <span className="pointer-coarse:hidden">Enter to send · </span>@ to mention · # to reference
          </span>
          <span>Markdown</span>
        </div>
      </div>
      )}
    </aside>
  )
}

/**
 * The card's column, named, and the columns of its flow to move it to.
 *
 * A Status says where the work stands; this says where the card sits, and is the way to move it by
 * name — on any device, and on a phone the way that needs no drag across columns that are not on
 * screen. The choice goes through the same move a drop and the card menu's Move to make, so a WIP
 * limit, a reason and the feedback all apply. A phone lists the columns in a sheet;
 * a wider window drops a list under the control, as Type does.
 */
function StatusColumnField({
  itemId,
  boardId,
  disabled,
  stage,
  canChangeColumn,
}: {
  itemId: string
  boardId: string
  disabled: boolean
  stage: Stage
  canChangeColumn: boolean
}) {
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  const placements = useStore((s) => s.placements)
  const moveCard = useStore((s) => s.moveCard)
  const phone = usePhone()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open || phone) return
    const away = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    // The list is the topmost thing in the panel: Escape closes it and goes no further, so neither
    // the panel's dialog on a short screen nor the app's own Escape closes the card with it. On the
    // capture phase, because both of those listen on the document and the window.
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', escape, true)
    }
  }, [open, phone])

  const laneId = canChangeColumn ? placementOn(placements, itemId, boardId)?.laneId : undefined
  const flowId = lanes.find((l) => l.id === laneId)?.flowId
  // A card read on another board, or sitting outside a cards or discovery flow, has no column here
  // to change. Within discovery the control rearranges options inside their own flow.
  const columnFlowKind = flows.find((f) => f.id === flowId)?.kind
  const columns =
    laneId && flowId && (columnFlowKind === 'cards' || columnFlowKind === 'discovery')
      ? moveTargets(lanes, flowId)
      : []
  const current = columns.find((c) => c.id === laneId)

  if (!current) {
    // Nothing to change: status is a fact about the work, so it wears no box and no chevron.
    return (
      <Field label="Status" className="col-span-2">
        <div className="flex min-h-[30px] items-center gap-1.5" title="Set by its column and by the work below.">
          <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', STAGE_DOT[stage])} />
          <span className="truncate text-meta font-medium text-slate-700">{STAGE_LABELS[stage]}</span>
        </div>
      </Field>
    )
  }

  const choose = (to: string) => {
    if (to === laneId) {
      setOpen(false)
      return
    }
    closeThen(() => setOpen(false), () => moveCard(itemId, boardId, to))
  }

  return (
    <>
      <Field label="Status & column" className="col-span-2">
        <div ref={ref} className="relative min-w-0">
          <button
            type="button"
            aria-label={`Column: ${current.name}`}
            aria-haspopup={phone ? 'dialog' : 'listbox'}
            aria-expanded={open}
            disabled={disabled}
            onClick={() => setOpen((o) => !o)}
            className={cn(WELL, 'w-full text-left font-medium outline-none transition focus:ring-2 focus:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-60')}
          >
            <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', STAGE_DOT[stage])} />
            <span data-column-name className="min-w-0 flex-1 truncate text-meta text-slate-800">
              {current.name}
            </span>
            <ChevronDown size={12} className={cn('ml-auto shrink-0 text-slate-400 transition', open && !phone && 'rotate-180')} />
          </button>
          {open && !phone && (
            <div
              role="listbox"
              aria-label="Column"
              className="motion-menu absolute right-0 z-20 mt-1 max-h-72 w-max min-w-full max-w-[min(18rem,calc(100vw-1rem))] overflow-y-auto rounded-lg border border-slate-200 bg-surface py-0.5 shadow-lg"
            >
              {columns.map((column) => (
                <button
                  key={column.id}
                  type="button"
                  role="option"
                  aria-selected={column.id === laneId}
                  onClick={() => choose(column.id)}
                  className="tap flex w-full items-center gap-1.5 px-2 py-1.5 text-left text-meta text-slate-700 hover:bg-slate-50"
                >
                  <span className="flex-1 truncate">{column.name}</span>
                  {column.id === laneId && <Check size={11} className="ml-auto shrink-0 text-indigo-600" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </Field>
      {/* Outside the field: a field is a label, and a press on the sheet's veil inside one would be
          handed on to the control it labels — closing the sheet and opening it again. */}
      {phone && (
        <Sheet open={open} onClose={() => setOpen(false)} title="Column" menu>
          {columns.map((column) => (
            <SheetItem key={column.id} label={column.name} checked={column.id === laneId} onSelect={() => choose(column.id)} />
          ))}
        </Sheet>
      )}
    </>
  )
}
