import { Fragment, memo, useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeftRight, Ban, Check, CornerDownRight, Layers, Link2, ListChecks, Lock, Target, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { BUCKET_DOT, cardTypeColors, softChipColors, STAGE_STACK, tintOn } from '@/lib/colors'
import type { BoardDetail } from '@/domain/boardDetail'
import type { CardLinks } from '@/domain/boardModel'
import { NONE_TYPE_ID } from '@/domain/board'
import { STAGE_LABELS } from '@/domain/lanes'
import { peopleOf } from '@/domain/users'
import { hasExternalLink } from '@/domain/externalLink'
import { STALE_AFTER_DAYS } from '@/domain/filters'
import { dependencyTone } from '@/domain/derive'
import { lateSubtasks } from '@/domain/due'
import type { HealthFlagInfo } from '@/domain/health'
import type { CriteriaProgress, CriterionState } from '@/domain/exitCriteria'
import type { InitiativeCategory, Tag } from '@/domain/types'
import { CardHeader, CardPeople, ChecklistPill, CompactBlockedAccent, CompactInitiativeAccent, CompactTypeAccent, DependencyLinks, DoneStamp, ExitCriteriaChecklist, ExitCriteriaChip, exitCriteriaLabel, ExternalLinkChip, FOOT_CHIP, INITIATIVE_IDENTITY_COLOR, MARK, TagChips, UnownedBadge, WarningBadge } from './CardParts'
import { CardFooter } from './card/CardFooter'
import { cardAttention } from './card/attention'
import { PersonAvatar } from './PersonAvatar'
import { PROGRESS_STAGE_ORDER, StageProgressBar, type StageCounts } from './StageProgressBar'
import { PriorityBadge } from './PriorityBadge'
import { DueChip } from './DueChip'
import { TypeIcon, VocabularyMark } from './TypeIcon'
import { initiativeCategoryIconKey, issueTypeIconKey } from '@/domain/typeIcons'
import { heldByOther, usePresence } from '@/lib/presence'
import { usePulse } from '@/lib/usePulse'
import { MiniHoverCard, MiniHoverReasons } from './MiniHoverCard'
import type { IssueType, Item, Stage, User } from '@/domain/types'

export interface CardSummary {
  childCount: number
  /** How long the card has sat in its lane, when known. Shown only past a threshold. */
  ageDays?: number
  /** Descendants (any depth) explicitly blocked and still open — rolled up. */
  blockedBelow: number
  /**
   * Committed, but leaves below it are still in Backlog. A warning to raise, never a
   * block — see `uncommittedBelow` in the domain.
   */
  uncommittedBelow?: number
  openDescendants: number
  /** In progress and nobody is assigned: the ownership warning, narrower than "has no owner". */
  unowned?: boolean
  /** For parents: the share of leaf descendants done (derived rollup). */
  rollupPercent?: number
  /**
   * The leaves below, by stage. Discarded work is already excluded, so the bar's segments and the
   * percentage are one population. Absent on a card; present on an initiative.
   */
  rollupStages?: StageCounts
  /** Checklist progress inside the card (sub-tasks). */
  checklist?: { done: number; total: number }
  /** Progress through the exit criteria of the cell the card sits in, when it lists any. */
  exitCriteria?: CriteriaProgress & { items: CriterionState[]; nested?: boolean }
  /** Every leaf below is done — the card, or the initiative, is finished. See `DoneStamp`. */
  done?: boolean
}

/** The decomposition parent of a card, for the on-card lineage label. */
export interface CardParent {
  id: string
  title: string
  type: IssueType
}

export interface CardSymbol {
  /** The child this pip stands for — a pip is a way in to it, not only a status. */
  id: string
  bucket: Stage
  title: string
  /**
   * The child's own facts, resolved by the surface that draws the pips. A pip is a pointer shortcut
   * to a card that may be on another board, and its hover reading has to name what the reader would
   * see if they opened it — without the initiative card walking the whole workspace for each pip.
   */
  type?: IssueType
  /** An initiative child's own category, when it has one. */
  category?: InitiativeCategory
  assigneeIds?: string[]
  dueDate?: string
  priority?: Item['priority']
  tags?: Tag[]
  blocked?: boolean
  /** Something to watch that is not the blockage itself: due, age, owner, a health flag. */
  warned?: boolean
  /** The reasons behind the amber marker, in the card's own warning vocabulary. */
  warnings?: Array<{ label: string; why?: string; tone: 'risk' | 'watch' }>
  blockedReason?: string
  boardName?: string
  flowName?: string
  laneName?: string
  /** For an initiative child: the work below it, as the count the child's own card reads. */
  below?: { total: number; percent?: number }
}

/**
 * A pip's rich reading, shown while the pointer is over it.
 *
 * Visual only, like the Mini reading card: a pointer can hover a pip, but the keyboard path to a
 * child is the initiative's own panel, which lists every child and opens each with a name. The panel
 * is therefore hidden from assistive technology and does not take the pointer — moving off the pip
 * closes it, exactly as moving off a tooltip does.
 */
function PipPreview({ symbol, anchor, users }: { symbol: CardSymbol; anchor: DOMRect; users?: User[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState<{ left: number; top: number } | null>(null)
  const people = peopleOf(users ?? [], symbol.assigneeIds)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const box = element.getBoundingClientRect()
    const gap = 8
    const left =
      anchor.right + gap + box.width <= window.innerWidth - gap
        ? anchor.right + gap
        : Math.max(gap, anchor.left - gap - box.width)
    const top = Math.max(gap, Math.min(anchor.top - 8, window.innerHeight - box.height - gap))
    setAt({ left, top })
  }, [anchor])

  const row = (label: string, value: React.ReactNode) => (
    <div className="flex items-start gap-2">
      <dt className="w-[74px] shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-slate-800">{value}</dd>
    </div>
  )
  const type = symbol.type
  const category = symbol.category

  return createPortal(
    <div
      ref={ref}
      data-pip-preview
      aria-hidden
      role="presentation"
      style={{ left: at?.left ?? -9999, top: at?.top ?? -9999 }}
      className="pointer-events-none fixed z-40 w-72 overflow-hidden rounded-lg border border-slate-300 bg-surface text-meta shadow-xl"
    >
      <div className="space-y-2 px-3 py-2.5">
        {/* Priority keeps the top-right corner here too, as on every card face — not down in
            the chip row with the labels it is weighed against. */}
        <div className="flex items-start gap-2">
          <p className="min-w-0 flex-1 line-clamp-2 break-words text-body font-semibold leading-snug text-slate-900">{symbol.title}</p>
          {symbol.priority && <PriorityBadge priority={symbol.priority} />}
        </div>

        {symbol.blocked && (
          <p className="rounded border border-rose-200 bg-rose-50 px-2 py-1 text-micro font-medium text-rose-800">
            Blocked{symbol.blockedReason ? `: ${symbol.blockedReason}` : ''}
          </p>
        )}

        {symbol.warnings && symbol.warnings.length > 0 && (
          <div data-pip-warnings className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5">
            <p className="text-micro font-bold uppercase tracking-wide text-amber-800">
              {symbol.warnings.length === 1 ? 'Warning' : 'Warnings'}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {symbol.warnings.map((warning) => (
                <WarningBadge
                  key={warning.label}
                  label={warning.label}
                  why={warning.why ?? warning.label}
                  tone={warning.tone}
                />
              ))}
            </div>
          </div>
        )}

        {(type || category) && (
          <div className="flex flex-wrap items-center gap-1">
            {type && type.id !== NONE_TYPE_ID && (
              <span
                className="inline-flex items-center gap-1 rounded border px-1.5 py-px text-micro font-bold uppercase tracking-wide"
                style={{ ...softChipColors(type.color), borderColor: tintOn(type.color, 0.32) }}
              >
                <TypeIcon icon={issueTypeIconKey(type)} size={11} />
                {type.name}
              </span>
            )}
            {type && type.id === NONE_TYPE_ID && (
              <span className="text-micro text-slate-500">Type: None</span>
            )}
            {category && (
              <span className="inline-flex items-center gap-1 rounded border border-slate-200 px-1.5 py-px text-micro font-medium text-slate-700">
                <VocabularyMark icon={initiativeCategoryIconKey(category)} color={category.color} size={11} dotClassName="h-2 w-2" />
                {category.name}
              </span>
            )}
          </div>
        )}

        <dl className="space-y-1">
          {row(
            'People',
            people.length === 0 ? (
              <span className="text-slate-500">Unassigned</span>
            ) : (
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="flex shrink-0 items-center -space-x-1">
                  {people.slice(0, 3).map((person) => (
                    <PersonAvatar key={person.id} user={person} gone={person.gone} small className="ring-1 ring-surface" />
                  ))}
                </span>
                <span className="min-w-0 truncate">{people.map((person) => person.name).join(', ')}</span>
              </span>
            ),
          )}
          {row(
            'Deadline',
            symbol.dueDate ? (
              <DueChip item={symbol} complete={symbol.bucket === 'done'} />
            ) : (
              <span className="text-slate-500">—</span>
            ),
          )}
          {symbol.tags && symbol.tags.length > 0 && row('Tags', <span className="flex flex-wrap items-center gap-1"><TagChips tags={symbol.tags} /></span>)}
        </dl>

        <div className="border-t border-slate-100 pt-1.5">
          <dl className="space-y-1">
            {row(
              'Status',
              <span data-pip-status className="inline-flex items-center gap-1">
                <span className={cn('h-2 w-2 shrink-0 rounded-full', BUCKET_DOT[symbol.bucket])} />
                {STAGE_LABELS[symbol.bucket]}
              </span>,
            )}
            {symbol.boardName && row('Board', <span className="block truncate" title={symbol.boardName}>{symbol.boardName}</span>)}
            {symbol.flowName && row('Workflow', <span className="block truncate" title={symbol.flowName}>{symbol.flowName}</span>)}
            {symbol.laneName && row('Column', <span className="block truncate" title={symbol.laneName}>{symbol.laneName}</span>)}
            {symbol.below && row(
              'Below',
              symbol.below.total === 0
                ? <span className="text-slate-500">Nothing yet</span>
                : <span>{symbol.below.total} {symbol.below.total === 1 ? 'item' : 'items'}{symbol.below.percent !== undefined ? ` · ${symbol.below.percent}% done` : ''}</span>,
            )}
          </dl>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** One pip: a way into a child, with the child's own facts on hover. */
export function ChildPip({ symbol, onOpen, users }: { symbol: CardSymbol; onOpen: (id: string) => void; users?: User[] }) {
  const ref = useRef<HTMLButtonElement>(null)
  const [anchor, setAnchor] = useState<DOMRect | null>(null)

  // The panel is fixed against the viewport, so a scroll would leave it pointing at where the pip
  // used to be. Closing is the honest answer; the pointer can find the pip again.
  useLayoutEffect(() => {
    if (!anchor) return
    const close = () => setAnchor(null)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [anchor])

  return (
    <>
      <button
        ref={ref}
        type="button"
        data-child-pip
        data-pip-for={symbol.id}
        data-pip-stage={symbol.bucket}
        // A board carries one pip for every child of every initiative on it, so a tab stop each
        // would put hundreds of stops between the top of a board and the cards below. The pip is a
        // pointer shortcut; the keyboard path to a child is the card's own panel.
        tabIndex={-1}
        aria-label={`${symbol.title} — ${STAGE_LABELS[symbol.bucket]}${
          symbol.blocked ? ', blocked' : ''
        }${symbol.warned ? ', has a warning' : ''}`}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'mouse') return
          setAnchor(event.currentTarget.getBoundingClientRect())
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') setAnchor(null)
        }}
        onClick={(e) => {
          // The pip is not the card: opening the child must not also open the initiative whose
          // face the pip sits on.
          setAnchor(null)
          e.stopPropagation()
          onOpen(symbol.id)
        }}
        // Risk supersedes the stage: a pip with a blockage or a warning *becomes* the alert,
        // rather than wearing a dot in a corner of a stage-coloured square. Two boxes, not four
        // decorations — the shape says "look here" before the stage colour can.
        data-pip-marker={symbol.blocked ? 'blocked' : symbol.warned ? 'warning' : undefined}
        className={cn(
          'relative grid h-4 w-4 shrink-0 place-items-center rounded border transition hover:brightness-95',
          // A finger needs a bigger square than a pointer does, and the square is the hit area —
          // so it grows, and the touch target is what you can see.
          'pointer-coarse:h-6 pointer-coarse:w-6',
          symbol.blocked
            ? 'border-rose-600 bg-rose-100 text-rose-700'
            : symbol.warned
              ? 'border-amber-500 bg-amber-100 text-amber-700'
              : cn('border-transparent', BUCKET_DOT[symbol.bucket]),
        )}
      >
        {symbol.blocked && <Ban size={11} aria-hidden className="pointer-events-none" />}
        {!symbol.blocked && symbol.warned && <TriangleAlert size={11} aria-hidden className="pointer-events-none" />}
      </button>
      {anchor && <PipPreview symbol={symbol} anchor={anchor} users={users} />}
    </>
  )
}

/**
 * What the card rolls up to, as a line under its title.
 *
 * A decoration, not a door. It says what frames the card the reader is looking at, and it is part
 * of reading that card — so it is plain text, with no hover, no cursor and nothing to click. When
 * it was a control, pressing a card's face here opened a *different* card in the drawer, which is
 * the one thing a card's face must never do. The parent is still reachable, from the card's own
 * panel and from its menu.
 */
function RollupLine({ parent, blocked = false }: { parent: CardParent; blocked?: boolean }) {
  return (
    <span
      className={cn('flex min-w-0 items-center gap-1 text-meta font-medium leading-tight', blocked ? 'text-slate-700' : 'text-slate-600')}
      title={`Rolls up to ${parent.type.name}: ${parent.title}`}
    >
      <CornerDownRight size={12} className="shrink-0 text-slate-600" aria-hidden />
      <span className="sr-only">Rolls up to </span>
      <span className="min-w-0 truncate">{parent.title}</span>
    </span>
  )
}

interface Props {
  item: Item
  type: IssueType
  summary: CardSummary
  /** The item's own column is Done, even when a child is still open. Warnings stop there. */
  completed?: boolean
  /** The people directory, to resolve `item.assignees` ids to names / initials. */
  users?: User[]
  parent?: CardParent
  /** Wide "summary" card for management/initiative boards: progress bar + symbols. */
  wide?: boolean
  symbols?: CardSymbol[]
  /**
   * A pip opens its child through this rather than the card's own `onOpen`, so the surface can
   * navigate to the child's board and unfold its workflow and column before opening it.
   */
  onOpenChild?: (id: string) => void
  /**
   * The initiative's health flags, as `initiativeHealth` finds them — the same rules, the same
   * words and the same tones the dashboard's Health column reads. Given only on the initiatives
   * surface: a card has no rollup, and the flags are all about what is below it.
   */
  flags?: HealthFlagInfo[]
  /**
   * How blocked descendants roll up onto this card:
   * - `detail`   — precise, red (team initiative: "N blocked")
   * - `aggregate` — softened, amber (top-level: "N blocked below")
   */
  blockedTone?: 'detail' | 'aggregate'
  /**
   * An initiative's category, already resolved (`initiativeCategoryById`). Given only on the
   * initiatives surface: a card has no category, so nothing renders on the cards workflow. The band
   * reads the category; it is changed from the card menu or the drawer, never from the card face.
   */
  category?: InitiativeCategory
  /**
   * How much of the card to draw. The board's dial chooses `mini`, `summary` or `full`; a surface
   * that has no dial (the Timeline, a dashboard card) leaves it out and gets the full card.
   */
  detail?: BoardDetail
  /** This item's tags, already resolved. A set, so the footer shows a few and counts the rest. */
  tags?: Tag[]
  /** Native HTML5 drag (cards workflow). */
  draggable?: boolean
  /**
   * Notified with the item's id while a native drag is in flight, and `null` when it ends.
   * `dataTransfer` is not readable during `dragover`, so the id has to travel out of band.
   */
  onDragStateChange?: (itemId: string | null) => void
  /**
   * Lift the card with the pointer instead of a native drag, and hand the press to the
   * surface. A native drag is cancelled the moment its source element leaves the document,
   * and taking the card out of its lane is the whole point of the lift.
   */
  onLift?: (e: React.PointerEvent, itemId: string) => void
  /** Locked (edit mode): no drag, no click-to-open. */
  locked?: boolean
  selected?: boolean
  /** Highlighted because it waits on the selected boundary card. */
  boundary?: boolean
  /**
   * How many items this card waits on that are not done — on this board or beyond its edge. A
   * summary of the relationship, not a chip per dependency: the card's panel names them.
   */
  openDependencies?: number
  /**
   * The open dependencies themselves. The face names the first two in the door's tooltip and
   * reads whether any of them is itself blocked or overdue; it still does not draw them as chips.
   */
  openDependencyItems?: Item[]
  /**
   * Whether the item has any dependency links at all — open, satisfied or closed. An initiative's
   * hierarchy door is shown when there is a child or a link to read, even with no open count.
   */
  hasDependencies?: boolean
  /**
   * Open the card's dependencies — the drawer's Hierarchy face, with its connections showing.
   * The badge is a door; a surface that has no drawer leaves it out and the count is read only.
   */
  onOpenDependencies?: (itemId: string) => void
  /**
   * The dependency links touching this card in both directions, resolved once by the board
   * model. Only the Full face draws them, below the exit-criteria checklist.
   */
  dependencyLinks?: CardLinks
  /** Open one linked item where it lives. Absent on a read-only surface. */
  onOpenLink?: (itemId: string) => void
  /** The open drawer's scoped connections are this card's: the badge is a pressed toggle. */
  connectionsOpen?: boolean
  /**
   * Whether to show the card's dependency/connections button. A management board reads outcomes;
   * its bands are not working surfaces, so the door is left off where it would only add noise.
   */
  showConnections?: boolean
  /**
   * The day this card's planned start slipped, when the board still says it has not begun. The
   * card's face and the dashboard's attention list read the same rule (`lateStartDay`).
   */
  lateStart?: string
  /**
   * Just appeared in a lane (a freshly created card). Adds the one-shot settle entrance; a card
   * already on screen, or drawn on a board that is opening, is still.
   */
  arriving?: boolean
  /** This card just became done, so its completion stamp settles once. */
  freshDone?: boolean
  /** Part of the multi-select group (shift+click). */
  multi?: boolean
  /**
   * The initiative a card in the air would become a child of. Drawn as a ring, and drawn *over*
   * every other highlight: it is the thing about to happen, not the state the card is in.
   */
  dropTarget?: boolean
  /** Dimmed because another card is part of the active multi-select group. */
  dimmed?: boolean
  /** Outside the active card filters, and the board is keeping it as context. */
  filterDimmed?: boolean
  /**
   * Not a choice in the pick mode that is open. A press, a right-click, a lift or a key does
   * nothing: the card is drawn only to be read, not acted on, until the pick ends.
   */
  inert?: boolean
  /**
   * The item the pick is being made for — the card waiting for a parent, or the initiative
   * waiting for a card. Kept lit and ringed while every other non-choice recedes, so the reader
   * can see at a glance which card the edge is being formed around.
   */
  connectRoot?: boolean
  /** Open an item. The surface brings the card into view as part of opening it. */
  onOpen: (id: string) => void
  /** Shift+click — start/extend the multi-select group. */
  onMultiSelect?: (id: string) => void
  /** Right-click (or the ⋯ button) — open the card context menu at (x, y). */
  onContextMenu?: (id: string, x: number, y: number) => void
  /** Tick or untick one of the card's cell exit criteria from the Full face's checklist. */
  onToggleCriterion?: (itemId: string, criterionId: string) => void
}


/**
 * The badge a warning wears — the same shape and the same two weights the drawer's warnings
 * section uses, so the row on the card and the section in the drawer are visibly one set. The
 * words are `initiativeHealth`'s, and so is the title: a badge is never asked to explain itself in
 * its own vocabulary.
 */

/**
 * The keyboard half of a card.
 *
 * A card is a **group**, not a button: it holds its own controls (the actions menu, the child
 * pips), and ARIA forbids interactive children inside a button. So it is a focusable
 * group with a name — Enter or Space opens it, Shift+F10 (or the Menu key) opens its menu, which
 * is exactly what those two gestures do with a mouse.
 */
const cardKeyboard = (
  item: Item,
  locked: boolean | undefined,
  onOpen: (id: string) => void,
  onContextMenu: ((id: string, x: number, y: number) => void) | undefined,
) => ({
  role: 'group' as const,
  'aria-label': item.title,
  // A group is the honest container — the card holds its own actions — but "group" alone does not
  // tell a screen reader this is a card or that it can be opened. Say both.
  'aria-roledescription': 'card',
  'aria-keyshortcuts': 'Enter Space Shift+F10',
  tabIndex: locked ? -1 : 0,
  onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (locked) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onOpen(item.id)
    } else if ((e.shiftKey && e.key === 'F10') || e.key === 'ContextMenu') {
      if (!onContextMenu) return
      e.preventDefault()
      const r = e.currentTarget.getBoundingClientRect()
      onContextMenu(item.id, Math.round(r.left + 24), Math.round(r.top + 24))
    }
  },
})

/**
 * The open dependencies, counted rather than named.
 *
 * A card can wait on work in its own cells or across the board's edge, and the two are the same
 * fact to a reader: the card cannot finish yet. A compact count is what fits beside the weight a
 * reader scans for; the card's panel lists the named rows. A dependency that has reached Done is
 * not waiting, so it is not counted.
 *
 * An initiative card offers the door when it has a hierarchy or a link to read, even with a count
 * of zero; an empty initiative is left quiet.
 */


function DependencyCount({
  count,
  items = [],
  onOpen,
  always = false,
  open = false,
  showLabel = false,
}: {
  count?: number
  /** The open dependency items, for the tooltip's names and the warning tone. */
  items?: Item[]
  onOpen?: () => void
  /** Draw the door even with no open dependencies — an initiative always has a hierarchy. */
  always?: boolean
  /** The drawer is open on this card's scoped connections: the next press closes it. */
  open?: boolean
  /** At Full detail a card names the reading instead of leaving the number to the icon alone. */
  showLabel?: boolean
}) {
  if (!count && (!always || !onOpen)) return null
  const countLabel = count ? `${count} open ${count === 1 ? 'dependency' : 'dependencies'}` : ''
  const names = items.slice(0, 2).map((item) => item.title)
  const more = Math.max(0, (count ?? 0) - names.length)
  const named = names.length ? `${names.join(', ')}${more > 0 ? ` and ${more} more` : ''}` : ''
  const waiting = count ? `Waiting on ${count}${named ? `: ${named}` : ''}` : ''
  const hint = waiting
    ? `${waiting} — ${open ? 'close' : 'open'} its hierarchy and connections`
    : undefined
  // The visible words are part of the name: at Full the door says "Waiting on 2", so a screen
  // reader must hear that phrase too, not only the count's longer form.
  const name = waiting || countLabel
  const label = open
    ? count
      ? `${name} — close its hierarchy and connections`
      : 'Close hierarchy and connections'
    : count
      ? `${name} — open its hierarchy and connections`
      : 'Open hierarchy and connections'
  const attention = dependencyTone(items) === 'attention'
  const shape = cn(
    'flex shrink-0 items-center rounded-md text-micro font-semibold tabular-nums ring-1 transition',
    MARK,
    open
      ? 'bg-indigo-100 text-indigo-800 ring-indigo-300'
      : attention
        ? 'bg-amber-50 text-amber-900 ring-amber-300'
        : 'bg-slate-100 text-slate-700 ring-slate-300',
    showLabel && count ? 'gap-1 px-1.5' : count ? 'gap-0.5 px-1.5' : 'gap-0.5 px-1',
  )
  const content = (
    <>
      <ArrowLeftRight size={11} className="shrink-0 text-slate-600" aria-hidden />
      {showLabel && count ? <span>Waiting on {count}</span> : count ? count : null}
    </>
  )
  if (!onOpen) {
    return (
      <span data-open-dependencies={count} role="img" aria-label={name || countLabel} title={hint ?? countLabel} className={shape}>
        {content}
      </span>
    )
  }
  return (
    <button
      type="button"
      data-open-connections=""
      data-connections-open={open ? '' : undefined}
      data-open-dependencies={count || undefined}
      aria-label={label}
      aria-pressed={open}
      title={hint ?? label}
      onClick={(event) => {
        event.stopPropagation()
        onOpen()
      }}
      onKeyDown={(event) => {
        // The card's own keyboard handler opens the card on Enter/Space; the badge has already
        // done its work, and Escape must still reach the app to close the drawer.
        if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
      }}
      className={cn(
        shape,
        // The mark is 16px, the row's height; the `after:` box around it is what a pointer presses,
        // so the door stays a 24px target without the header growing to hold one.
        'relative after:absolute after:-inset-1 pointer-coarse:inline-flex pointer-coarse:min-h-6 pointer-coarse:min-w-6 pointer-coarse:justify-center',
        open
          ? 'cursor-pointer hover:bg-indigo-200 hover:text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500'
          : 'cursor-pointer hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500',
      )}
    >
      {content}
    </button>
  )
}

/** The ring a focused card wears — inside, so the board's geometry does not move. */
const FOCUS_RING = 'outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500'

/** A wide initiative puts its keyboard focus ring on the rounded card face, not the stack's wrapper. */
const WIDE_FOCUS_RING = 'group-focus-visible:ring-2 group-focus-visible:ring-inset group-focus-visible:ring-indigo-500'

/** The selection frame: one continuous outline inside the card, so its curved corners meet cleanly. */
const SELECTED_FRAME = 'outline-[3px] outline-solid outline-offset-[-3px] outline-indigo-600'

/**
 * A card that can be lifted. It leaves both pans to the browser — a swipe that starts on a card
 * scrolls the flow sideways or the board down, and only a hold lifts it (`useCardLift`) — and a
 * hold on it never selects its words or brings up the phone's callout, because a hold here means
 * the card.
 */
const LIFTABLE = '[-webkit-touch-callout:none] pointer-coarse:select-none'

/** The one badge that is allowed to shout: a card's own blockage, in the header's top-right. */
const BLOCKED_BADGE = cn('inline-flex shrink-0 items-center rounded-md bg-solid-rose-600 px-1.5 text-micro font-bold uppercase tracking-wide text-white', MARK)

/**
 * The type chip in the Mini reading layer: 16px high, its words at the scale's smallest step and
 * set solid rather than spaced, so the chip is no wider than its name needs.
 */
const TYPE_CHIP = 'inline-flex h-4 shrink-0 items-center whitespace-nowrap rounded-md border px-1.5 text-micro font-bold uppercase leading-none tracking-normal'

/** A priority chevron in its 20px square, with the border matching the header tint. */
function PriorityMark({
  priority,
  borderColor,
  blocked = false,
}: {
  priority?: Item['priority']
  borderColor?: string
  blocked?: boolean
}) {
  if (!priority) return null
  return (
    <span
      data-card-priority
      className={cn(
        'grid h-5 w-5 shrink-0 place-items-center rounded-md border border-slate-200 bg-surface',
        blocked && 'border-rose-200',
      )}
      style={!blocked && borderColor ? { borderColor } : undefined}
    >
      <PriorityBadge priority={priority} />
    </span>
  )
}

function CardBase({ item, type, summary, completed = false, parent, wide, symbols, onOpenChild, flags, category, detail = 'full', tags, dropTarget, blockedTone = 'detail', draggable, onDragStateChange, locked, selected, boundary, openDependencies, openDependencyItems, hasDependencies, onOpenDependencies, dependencyLinks, onOpenLink, connectionsOpen = false, showConnections = true, lateStart, arriving, freshDone: freshDoneProp, multi, dimmed, filterDimmed, inert: inertProp, connectRoot, users, onOpen, onMultiSelect, onContextMenu, onLift, onToggleCriterion }: Props) {
  const complete = summary.done || completed
  // A card dimmed by an active filter is context, not a control: it keeps its place and its
  // reading, but every interaction waits for the filter to be cleared.
  const inert = Boolean(inertProp || filterDimmed)
  const held = heldByOther(usePresence((state) => state.locks), item.id)

  // The Mini tile carries no text, so its reading is a hover/focus layer. The tile is the anchor
  // and the state lives here, beside the data the layer repeats; a press clears it first, so the
  // click that opens or lifts a card never leaves a layer hovering over the next surface.
  const tileRef = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState(false)
  const hoverAllowed = useRef(true)
  const closeHover = useCallback(() => setHovered(false), [])

  const dragProps = inert
    ? {
        // Swallow the press here rather than let it reach the ground beneath and become a pan or
        // a click-away: the card is in the pick mode's picture, not in its list of choices.
        onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
      }
    : draggable && !locked
      ? onLift
        ? {
            // The lift is ours rather than the browser's. A native drag is cancelled the
            // moment its source element leaves the document — and taking the card out of its
            // lane is the whole point — so the press is followed with the pointer instead.
            // See `startLift` in BoardCanvas.
            onPointerDown: (e: React.PointerEvent) => {
              if (e.button !== 0) return
              onLift(e, item.id)
            },
          }
        : {
            draggable: true,
          onDragStart: (e: React.DragEvent) => {
            e.dataTransfer.setData('text/plain', item.id)
            e.dataTransfer.effectAllowed = 'move'
            onDragStateChange?.(item.id)
          },
          onDragEnd: () => onDragStateChange?.(null),
        }
      : {}

  // Highlight priority: a selected boundary dependency (slate) > multi-select
  // (indigo) > item selection (indigo, strongest). The outline is drawn *inside* the card, so a
  // card at the edge of a column keeps its whole frame; a ring outside it was clipped by the
  // column's rounded box.
  const selectionCls = cn(
    boundary
      ? 'z-10 outline-2 outline-solid outline-offset-[-2px] outline-slate-900 shadow-lg'
      : multi
        ? 'z-10 outline-2 outline-solid outline-offset-[-2px] outline-indigo-600 shadow-md'
        : selected
          ? cn(
              SELECTED_FRAME,
              'z-10 border-indigo-600 shadow-[0_12px_26px_-10px_rgba(79,70,229,0.5)] hover:border-indigo-600 hover:shadow-[0_12px_26px_-10px_rgba(79,70,229,0.5)]',
            )
          : '',
  )
  const selectedFocus = Boolean(selected && !boundary && !multi)
  // A selected card already wears its indigo frame; a returned keyboard focus must not paint a
  // second ring around it.
  const focusRing = selectedFocus ? 'outline-none' : FOCUS_RING
  // The frame is a single outline on the card; this overlay adds only the faint wash, so its
  // curve cannot leave a seam against the border at the corners.
  const selectedWash = (radius: string) =>
    selectedFocus ? (
      <span
        data-card-selected-wash
        aria-hidden
        className={cn('pointer-events-none absolute inset-0 z-30 bg-indigo-500/[0.06]', radius)}
      />
    ) : null
  // A blockage is the loudest fact a card can carry, so it is the one card with a rose edge all
  // the way round. A one-sided bar on a rounded box is a decoration idiom; a full edge is the
  // state, and the callout says why.
  const blocked = Boolean(item.blocked && !complete)
  const cardEdges = blocked
    ? 'border-rose-300'
    : summary.done
      ? wide
        ? 'border-green-300'
        : 'border-green-200/80'
      : 'border-slate-200'
  // A blocked card's entire surface takes the rose wash, with the header a step stronger.
  const cardSurface = blocked ? 'bg-rose-50' : 'bg-surface'
  const settleCls = arriving ? 'motion-settle' : undefined
  const justBlocked = usePulse(blocked)
  const justDoneLocal = usePulse(Boolean(summary.done))
  const justDone = Boolean(freshDoneProp) || justDoneLocal
  const blockedWashCls = justBlocked ? 'motion-blocked-wash' : undefined
  // A wide initiative is a stack: hovering lifts the card and its sheet together, so the back
  // sheet fans out a little and shares the raised shadow rather than sitting flat under a
  // floating top card. Locked and inert cards do not answer hover.
  const initiativeInteractive = !locked && !inert
  const initiativeCardHover = initiativeInteractive
    ? cn(
        'cursor-pointer hover:shadow-md',
        blocked ? 'hover:border-rose-500' : summary.done ? 'hover:border-green-300' : 'hover:border-slate-400',
      )
    : undefined
  const initiativeStackHover = initiativeInteractive
    ? cn(
        'transition-transform duration-150 ease-out group-hover:translate-y-0.5 group-hover:shadow-md motion-reduce:transition-none',
        blocked ? 'group-hover:border-rose-400' : 'group-hover:border-indigo-300',
      )
    : undefined
  const lockCls = locked ? 'opacity-50 saturate-75' : ''
  // While a multi-select group is active, the cards outside it recede and come back on hover or
  // focus. A filter-dimmed card is context only: it stays receded without an interactive lift.
  const dimCls = dimmed
    ? 'opacity-40 saturate-50 hover:opacity-100 hover:saturate-100 focus-visible:opacity-100 focus-visible:saturate-100'
    : filterDimmed
      ? 'opacity-40 saturate-50'
      : ''
  // The pick's root: the one card the edge is being formed around. It keeps a halo while the
  // cards that are neither the root nor a choice recede.
  const connectRootCls = connectRoot ? 'ring-2 ring-indigo-600 ring-offset-2 ring-offset-white shadow-lg' : ''
  // A removed member keeps their chip: the card still belongs partly to the person who did the
  // work, and "Former member" is a truer chip than a name silently disappearing (task 144).
  const assignees = peopleOf(users ?? [], item.assignees)

  // Blocked rolls up: the item's own status is precise; a count of blocked
  // descendants is what lets a team blockage surface on its initiative.
  //
  // A card's *own* blocked state is the loudest thing that can be true of a card, so it is a
  // full-width alert rather than a chip the size of the link count. The rolled-up count stays a
  // chip, because it is metadata about the work below rather than a statement about this card.
  // A reason is the only thing this box has to say. Without one, the header's Blocked badge
  // already carries the state, and an empty box in the middle of the card is noise.
  const blockedAlert = item.blocked && !complete && item.blockedReason ? (
    <span
      data-card-blocked-callout
      className={cn(
        'flex w-full items-start gap-1 rounded-md border border-rose-200 bg-rose-100 px-1.5 py-1 text-slate-800',
        justBlocked && 'motion-callout',
      )}
      title={`Blocked: ${item.blockedReason}`}
    >
      <Ban size={14} className="mt-px shrink-0 text-rose-700" />
      <span className="min-w-0 text-meta leading-snug">
        <span className="block text-micro font-bold uppercase tracking-wide text-rose-700">Blocker reason:</span>
        <span className="block text-slate-800">{item.blockedReason}</span>
      </span>
    </span>
  ) : null

  const rolledUpBlocked =
    !complete && !item.blocked && summary.blockedBelow > 0 ? (
      // Rolled up: a solid pill on the initiative, so a blockage anywhere beneath it reads at a
      // glance rather than as another piece of metadata. The aggregate tone stays softer in colour
      // for a top-level initiative, but keeps the same weight of shape.
      <span
        className={cn(
          'flex w-fit shrink-0 items-center gap-1 rounded-md px-2 text-micro font-bold text-white',
          MARK,
          blockedTone === 'aggregate' ? 'bg-solid-amber-500' : 'bg-solid-rose-600',
        )}
        title={
          blockedTone === 'aggregate'
            ? `${summary.blockedBelow} blocked below — rolled up from team cards`
            : `${summary.blockedBelow} blocked below`
        }
      >
        <Ban size={11} /> {summary.blockedBelow} blocked
      </span>
    ) : null

  // How long it has sat where it is, when that is long enough to be worth saying. Shown on the
  // card's own values line, beside the size and the people.
  const aged = !complete && summary.ageDays !== undefined && summary.ageDays >= STALE_AFTER_DAYS
  const checklist = summary.checklist
  const checklistDone = checklist?.done ?? 0
  const checklistTotal = checklist?.total ?? 0
  const checklistPct = checklistTotal > 0 ? Math.round((checklistDone / checklistTotal) * 100) : 0
  const exitCriteria = summary.exitCriteria && summary.exitCriteria.total > 0 ? summary.exitCriteria : undefined
  const exitCriteriaDone = Boolean(exitCriteria && exitCriteria.done >= exitCriteria.total)
  const exitCriteriaState = exitCriteria ? (exitCriteriaDone ? 'done' : 'open') : undefined
  // Open sub-tasks past their day, in the same words the drawer's signal and the compact marks
  // use — the Full face's badge is hand-picked, so it reads the list itself.
  const lateSubCount = complete ? 0 : lateSubtasks(item).length

  /**
   * The things a reader has to notice, in the same order the full card shows them. The compact
   * levels reuse these words rather than inventing a second warning vocabulary: the blocked card,
   * the blocked work below it, an initiative's health flags, what it waits on, and who waits on it.
   * A due date joins only the Mini tile's marker — Summary already carries the Due chip.
   */
  const attention = (withDue: boolean) => cardAttention(item, { complete, summary, flags, lateStart, blockedTone, aged, withDue })
  const miniAttention = attention(true)
  const openDependenciesDoor = onOpenDependencies && !locked && !inert ? () => onOpenDependencies(item.id) : undefined
  const openLink = onOpenLink && !locked && !inert ? onOpenLink : undefined

  const openOnClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    if (locked || inert) return
    closeHover()
    if (e.shiftKey && onMultiSelect) onMultiSelect(item.id)
    else onOpen(item.id)
  }
  const openOnContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    if (inert) {
      // A menu on a card that is not a choice would offer edits unrelated to the pick.
      e.preventDefault()
      e.stopPropagation()
      return
    }
    if (locked || !onContextMenu) return
    e.preventDefault()
    e.stopPropagation()
    onContextMenu(item.id, e.clientX, e.clientY)
  }

  /** The richer reading behind a Mini tile and a Compact row — the same facts at either density. */
  const hoverLayer = () => {
    const identity = wide
      ? category
        ? { name: category.name, color: category.color, icon: initiativeCategoryIconKey(category) }
        : null
      : type.id !== NONE_TYPE_ID
        ? { name: type.name, color: type.color, icon: issueTypeIconKey(type) }
        : null
    const hoverReasons = blocked ? miniAttention.filter((reason) => reason.label !== 'Blocked') : miniAttention
    return (
    <MiniHoverCard
      open={hovered && !locked && !inert}
      anchor={tileRef}
      onClose={closeHover}
      className={blocked ? 'border-rose-300' : undefined}
    >
      <div>
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {wide && (
            <span
              data-mini-hover-initiative
              className={cn(TYPE_CHIP, 'min-w-0 shrink gap-1')}
              style={{
                ...softChipColors(INITIATIVE_IDENTITY_COLOR),
                borderColor: tintOn(INITIATIVE_IDENTITY_COLOR, 0.32),
              }}
            >
              <Target size={11} aria-hidden />
              <span className="truncate">Initiative</span>
            </span>
          )}
          {identity && (
            <span
              className={cn(TYPE_CHIP, 'min-w-0 shrink gap-1')}
              style={{ ...softChipColors(identity.color), borderColor: tintOn(identity.color, 0.32) }}
            >
              <TypeIcon icon={identity.icon} size={11} />
              <span className="truncate">{identity.name}</span>
            </span>
          )}
          <span className="ml-auto flex shrink-0 items-center gap-1.5">
            {summary.done && (
              <span className="flex shrink-0 items-center gap-0.5 text-micro font-semibold text-emerald-700">
                <Check size={11} strokeWidth={3} /> Done
              </span>
            )}
            <PriorityBadge priority={item.priority} />
          </span>
        </div>

        <p className="mt-1.5 break-words text-body font-semibold leading-snug text-slate-900">{item.title}</p>

        {blocked && (
          <div
            data-mini-hover-blocked
            className="mt-2 flex items-start gap-1.5 rounded-md border border-rose-200 bg-rose-100 px-2 py-1.5 text-micro leading-snug"
          >
            <Ban size={12} strokeWidth={2.25} className="mt-0.5 shrink-0 text-rose-700" aria-hidden />
            <span className="min-w-0">
              <span className="block font-bold uppercase tracking-wide text-rose-700">Blocked</span>
              {item.blockedReason && <span className="mt-0.5 block break-words text-slate-800">{item.blockedReason}</span>}
            </span>
          </div>
        )}

        {exitCriteria && (
          <p data-mini-hover-exit-criteria className="mt-1.5 flex">
            <ExitCriteriaChip progress={exitCriteria} className={MARK} />
          </p>
        )}

        {parent && (
          <p className="mt-1 flex min-w-0 items-center gap-1 text-micro text-slate-500">
            <CornerDownRight size={11} className="shrink-0 text-slate-400" aria-hidden />
            <span className="min-w-0 truncate">Rolls up to {parent.title}</span>
          </p>
        )}

        <div className="mt-2 border-t border-slate-200 pt-1.5">
          <p className="text-micro font-semibold uppercase tracking-wide text-slate-500">Assigned</p>
          {assignees.length === 0 ? (
            <p className="mt-0.5 text-micro text-slate-600">Unassigned</p>
          ) : (
            <ul className="mt-1 flex flex-wrap gap-x-2 gap-y-1">
              {assignees.map((person) => (
                <li key={person.id} className="flex min-w-0 items-center gap-1 text-micro text-slate-700">
                  <PersonAvatar user={person} gone={person.gone} small />
                  <span className="truncate">{person.gone ? `${person.name} (former member)` : person.name}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {!complete && Boolean(openDependencies) && (
          <p data-mini-hover-dependencies className="mt-2 flex items-center gap-1 text-micro text-slate-600">
            <Link2 size={11} className="shrink-0 text-slate-500" />
            {openDependencies} open {openDependencies === 1 ? 'dependency' : 'dependencies'}
          </p>
        )}

        <MiniHoverReasons reasons={hoverReasons} />
      </div>
    </MiniHoverCard>
    )
  }

  if (detail === 'summary') {
    // Summary keeps the warning's presence, not its sentence — unless the card is blocked, when
    // the Blocked badge alone carries the top-right corner and the triangle would be a second answer.
    const summaryWarnings = blocked ? [] : attention(false)
    // The foot is a line, not a band: at this level a rule and a second surface under two lines of
    // card cost more than the date and the faces they frame. It is drawn only when it holds
    // something, so a bare title never ends in an empty band.
    const summaryFoot = Boolean(item.dueDate) || assignees.length > 0 || Boolean(exitCriteria)
    const summaryTone = summaryWarnings.some((warning) => warning.tone === 'risk') ? 'risk' : 'watch'
    const summaryWarningLabel = summaryWarnings.map((warning) => warning.why ?? warning.label).join(' · ')
    // An initiative's progress is not a detail of its full face: the bar and its number are the
    // reading a summary is for. A card has no rollup, so this appears only on the wide card.
    const summaryStages = wide && summary.rollupStages && summary.rollupStages.total > 0 ? summary.rollupStages : undefined
    const summaryPercent = summaryStages ? summary.rollupPercent : undefined
    const summaryDependencyShown =
      showConnections &&
      Boolean(
        (complete ? 0 : openDependencies) ||
          (wide && (summary.childCount > 0 || Boolean(hasDependencies)) && openDependenciesDoor),
      )
    const summaryIdentity = wide
      ? category
        ? { label: category.name, color: category.color, icon: initiativeCategoryIconKey(category), role: 'Category' as const }
        : undefined
      : type.id !== NONE_TYPE_ID
        ? { label: type.name, color: type.color, icon: issueTypeIconKey(type), role: 'Type' as const }
        : undefined
    const summaryStatus = (
      <>
        {held && (
          <span
            role="img"
            aria-label={`${held.holderName} has this card open`}
            title={`${held.holderName} has this card open`}
            className="inline-flex shrink-0 items-center text-amber-600"
          >
            <Lock size={12} />
          </span>
        )}
        {summaryWarnings.length > 0 && (
          <span
            role="img"
            data-card-warning-summary={summaryTone}
            aria-label={`${summaryWarnings.length} warning${summaryWarnings.length === 1 ? '' : 's'}: ${summaryWarningLabel}`}
            title={summaryWarningLabel}
            className={cn('inline-flex shrink-0 items-center', summaryTone === 'risk' ? 'text-rose-600' : 'text-amber-600')}
          >
            <TriangleAlert size={12} />
          </span>
        )}
        {blocked && <span className={BLOCKED_BADGE}>Blocked</span>}
      </>
    )
    const hasSummaryStatus = Boolean(held) || summaryWarnings.length > 0 || blocked
    const summaryPriority = (
      <PriorityMark
        priority={item.priority}
        blocked={blocked && (wide || Boolean(summaryIdentity))}
        borderColor={summaryIdentity ? cardTypeColors(summaryIdentity.color).headerBorder : undefined}
      />
    )
    const summaryHeaderRight =
      hasSummaryStatus || item.priority ? (
        <>
          {summaryStatus}
          {summaryPriority}
        </>
      ) : undefined
    const summaryDependency = summaryDependencyShown ? (
      <DependencyCount
        count={complete ? 0 : openDependencies}
        items={openDependencyItems}
        onOpen={openDependenciesDoor}
        always={wide && (summary.childCount > 0 || Boolean(hasDependencies))}
        open={connectionsOpen}
      />
    ) : null
    const summaryTitleRight =
      !summaryIdentity && (hasSummaryStatus || summaryDependencyShown || item.priority) ? (
        <>
          {summaryStatus}
          {summaryDependency}
          {summaryPriority}
        </>
      ) : (
        summaryDependency
      )
    const hasSummaryTitleRight =
      Boolean(summaryTitleRight) && (!summaryIdentity || summaryDependencyShown)
    const summaryContent = (
      <>
        {summaryIdentity && (
          <CardHeader
            label={summaryIdentity.label}
            color={summaryIdentity.color}
            icon={'icon' in summaryIdentity ? summaryIdentity.icon : undefined}
            role={summaryIdentity.role as 'Type' | 'Category'}
            blocked={blocked}
            selected={selectedFocus}
            right={summaryHeaderRight}
            attrs={summaryIdentity.role === 'Type' ? { 'data-card-type-band': '' } : undefined}
            size="summary"
          />
        )}
        <div data-summary-title-row className={cn('flex items-start gap-1.5 px-1.5', wide ? 'pb-0.5 pt-1' : 'pb-1 pt-1')}>
          <div className="min-w-0 flex-1">
            {wide && (
              <div data-card-initiative-header className="flex items-center gap-1.5">
                <span
                  data-card-initiative-label
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 text-micro font-bold uppercase leading-3 tracking-wider',
                    blocked ? 'text-rose-700' : 'text-indigo-600',
                  )}
                >
                  <Target size={11} aria-hidden /> Initiative
                </span>
                {summaryStages && (
                  <span
                    data-initiative-card-count
                    className={cn(
                      'ml-auto inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 text-micro font-semibold leading-3 tabular-nums',
                      blocked ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-indigo-200 bg-indigo-50/70 text-indigo-700',
                    )}
                  >
                    <Layers size={10} aria-hidden /> {summaryStages.done}/{summaryStages.total} cards
                  </span>
                )}
              </div>
            )}
            <div
              className={cn(
                'min-w-0 line-clamp-2 break-words text-body font-semibold leading-snug',
                wide && 'mt-1',
                summary.done ? 'text-slate-700' : 'text-slate-900',
              )}
            >
              {item.title}
            </div>
          </div>
          {hasSummaryTitleRight && <span className="flex shrink-0 items-center gap-1 pt-0.5">{summaryTitleRight}</span>}
        </div>

        {summaryStages && (
          <div data-summary-progress className="flex items-center gap-2 px-1.5 pt-1">
            <StageProgressBar counts={summaryStages} discrete className="min-w-0 flex-1" />
            {summaryPercent !== undefined && (
              <span
                className="shrink-0 text-meta font-bold leading-4 tabular-nums text-slate-600 data-[percent-tone=done]:text-emerald-700 data-[percent-tone=moving]:text-indigo-700"
                data-percent-tone={summaryPercent >= 100 ? 'done' : summaryPercent > 0 ? 'moving' : 'none'}
                title="Share of the work below that is done"
              >
                {summaryPercent}%
              </span>
            )}
          </div>
        )}

        {summaryFoot && (
          <div
            data-card-footer
            className={cn(
              'mt-auto flex items-center justify-between gap-2 border-t px-1.5 py-1',
              blocked ? 'border-rose-200' : 'border-slate-100',
            )}
          >
            {/* The due date sits at the foot, where the Full card puts it, and the people stay on
                the right, so scanning down the column reads the same shape at either level. Summary
                carries no warning words: a small triangle above marks their presence, and Full is
                where each one explains itself. */}
            <div className="flex min-w-0 flex-wrap items-center gap-1">
              <ExitCriteriaChip progress={exitCriteria} className={MARK} />
              <DueChip item={item} complete={complete} className={MARK} />
            </div>
            <CardPeople people={assignees} small />
          </div>
        )}
        {multi && <span className="pointer-events-none absolute inset-0 bg-indigo-500/15" aria-hidden />}
        {selectedWash(wide ? 'rounded-[11px]' : 'rounded-[7px]')}
      </>
    )
    if (wide) {
      return (
        <div
          {...dragProps}
          {...cardKeyboard(item, locked || inert, onOpen, onContextMenu)}
          aria-label={filterDimmed ? `${item.title} — does not match the active filters` : item.title}
          data-filter-dimmed={filterDimmed ? '' : undefined}
          title={filterDimmed ? 'Does not match the active filters' : undefined}
          data-card-id={item.id}
          data-card-detail="summary"
          data-card-initiative=""
          data-card-blocked={blocked ? '' : undefined}
          data-card-exit-criteria={exitCriteriaState}
          data-pick-root={connectRoot ? '' : undefined}
          onClick={openOnClick}
          onContextMenu={openOnContextMenu}
          className={cn(
            '@container group relative flex w-full flex-col pb-1.5 text-left',
            settleCls,
            'outline-none',
            draggable && !locked && !inert && LIFTABLE,
            locked || inert ? 'cursor-default' : 'cursor-pointer',
            selectedFocus ? 'z-10' : selectionCls,
            lockCls,
            dimCls,
            dropTarget && 'rounded-xl ring-2 ring-indigo-500',
            connectRootCls,
          )}
        >
          {!selectedFocus && (
            <span
              aria-hidden
              data-initiative-stack
              className={cn(
                'pointer-events-none absolute inset-x-2 bottom-0 top-3 rounded-b-xl border border-t-0',
                blocked ? 'border-rose-200 bg-rose-100' : 'border-indigo-200 bg-indigo-50',
                initiativeStackHover,
              )}
            />
          )}
          <div
            data-initiative-card
            className={cn(
              'relative z-10 flex w-full flex-col overflow-hidden rounded-xl border text-left shadow-sm',
              cardSurface,
              cardEdges,
              blockedWashCls,
              initiativeCardHover,
              !selectedFocus && WIDE_FOCUS_RING,
              selectedFocus &&
                cn(
                  SELECTED_FRAME,
                  'border-indigo-600 shadow-[0_12px_26px_-10px_rgba(79,70,229,0.5)] hover:border-indigo-600 hover:shadow-[0_12px_26px_-10px_rgba(79,70,229,0.5)]',
                ),
            )}
          >
            {summaryContent}
          </div>
        </div>
      )
    }
    return (
      <div
        {...dragProps}
        {...cardKeyboard(item, locked || inert, onOpen, onContextMenu)}
        aria-label={filterDimmed ? `${item.title} — does not match the active filters` : item.title}
        data-filter-dimmed={filterDimmed ? '' : undefined}
        title={filterDimmed ? 'Does not match the active filters' : undefined}
        data-card-id={item.id}
        data-card-detail="summary"
        data-card-blocked={blocked ? '' : undefined}
        data-card-exit-criteria={exitCriteriaState}
        data-pick-root={connectRoot ? '' : undefined}
        onClick={openOnClick}
        onContextMenu={openOnContextMenu}
        className={cn(
          'group relative flex w-full flex-col overflow-hidden rounded-lg border text-left shadow-xs',
          settleCls,
          cardSurface,
          cardEdges,
          blockedWashCls,
          focusRing,
          draggable && !locked && !inert && LIFTABLE,
          locked || inert
            ? 'cursor-default'
            : cn(
                'cursor-pointer hover:shadow-sm',
                blocked ? 'hover:border-rose-500' : summary.done ? 'hover:border-green-300' : 'hover:border-slate-400',
              ),
          selectionCls,
          lockCls,
          dimCls,
          dropTarget && 'ring-2 ring-indigo-500',
          connectRootCls,
        )}
      >
        {summaryContent}
      </div>
    )
  }

  if (detail === 'compact') {
    // One line. What the line cannot hold is not lost: the whole reading is the card's accessible
    // name and its tooltip, the same sentence the Mini tile gives, and the card's panel has the rest.
    const compactWarnings = blocked ? [] : attention(false)
    const compactTone = compactWarnings.some((warning) => warning.tone === 'risk') ? 'risk' : 'watch'
    const compactIdentity = wide
      ? category
        ? { name: category.name, color: category.color, icon: initiativeCategoryIconKey(category), isCategory: true }
        : null
      : type.id !== NONE_TYPE_ID
        ? { name: type.name, color: type.color, icon: issueTypeIconKey(type), isCategory: false }
        : null
    const compactTokens = compactIdentity ? cardTypeColors(compactIdentity.color) : null
    const compactHasIcon = Boolean(compactTokens && compactIdentity?.icon)
    const compactStages = wide && summary.rollupStages && summary.rollupStages.total > 0 ? summary.rollupStages : undefined
    const compactPercent = compactStages ? summary.rollupPercent : undefined
    const compactName = wide ? (category?.name ?? null) : type.id !== NONE_TYPE_ID ? type.name : null
    const reading = [
      item.title,
      wide ? 'Initiative' : null,
      compactName,
      parent ? `Rolls up to ${parent.title}` : null,
      assignees.length > 0 ? `Assigned to ${assignees.map((person) => person.name).join(', ')}` : 'Unassigned',
      openDependencies ? `${openDependencies} open ${openDependencies === 1 ? 'dependency' : 'dependencies'}` : null,
      exitCriteria ? exitCriteriaLabel(exitCriteria) : null,
      ...miniAttention.map((warning) => warning.why ?? warning.label),
    ]
      .filter(Boolean)
      .join(' — ')
    return (
      <div
        ref={tileRef}
        {...dragProps}
        {...cardKeyboard(item, locked || inert, onOpen, onContextMenu)}
        aria-label={filterDimmed ? `${reading} — does not match the active filters` : reading}
        data-filter-dimmed={filterDimmed ? '' : undefined}
        data-card-id={item.id}
        data-card-detail="compact"
        data-card-initiative={wide ? '' : undefined}
        data-card-blocked={blocked ? '' : undefined}
        data-card-exit-criteria={exitCriteriaState}
        data-pick-root={connectRoot ? '' : undefined}
        onClick={openOnClick}
        onContextMenu={openOnContextMenu}
        // The row is a reading too: hovering or focusing it opens the same layer as a Mini tile,
        // and a press hides it before the row acts so it does not linger over the panel.
        onMouseEnter={inert ? undefined : () => {
          hoverAllowed.current = true
          setHovered(true)
        }}
        onMouseLeave={inert ? undefined : () => {
          hoverAllowed.current = true
          setHovered(false)
        }}
        onFocus={inert ? undefined : () => {
          if (hoverAllowed.current) setHovered(true)
        }}
        onBlur={inert ? undefined : closeHover}
        onPointerDownCapture={() => {
          hoverAllowed.current = false
          setHovered(false)
        }}
        onKeyDownCapture={(e) => {
          if (e.key === 'Enter' || e.key === ' ') closeHover()
        }}
        className={cn(
          // A container, for two reasons. Its inline size is contained, so a title that does not
          // wrap cannot push its own width up through the column's min-content and widen the whole
          // flow; and the row can ask how wide it is, so a narrow one gives its words to the title
          // and keeps the due day as a toned icon.
          'group @container relative flex min-h-compact-row w-full items-center gap-1.5 overflow-hidden rounded-md border pr-1.5 text-left shadow-xs pointer-coarse:min-h-[40px]',
          settleCls,
          compactHasIcon || blocked || wide ? 'pl-0' : 'pl-1.5',
          cardSurface,
          cardEdges,
          blockedWashCls,
          focusRing,
          draggable && !locked && !inert && LIFTABLE,
          locked || inert
            ? 'cursor-default'
            : cn(
                'cursor-pointer hover:shadow-sm',
                blocked ? 'hover:border-rose-500' : summary.done ? 'hover:border-green-300' : 'hover:border-slate-400',
              ),
          selectionCls,
          lockCls,
          dimCls,
          dropTarget && 'ring-2 ring-indigo-500',
          connectRootCls,
        )}
      >
        {/* The left accent is the row's identity strip. Blockage takes priority over the type:
            a blocked row's accent is the rose Ban mark, while the type accent and its
            icon return only once the card is unblocked. */}
        {blocked ? (
          <CompactBlockedAccent />
        ) : compactTokens && compactIdentity && compactHasIcon ? (
          <CompactTypeAccent
            color={compactIdentity.color}
            icon={compactIdentity.icon!}
            attrs={compactIdentity.isCategory ? { 'data-card-category-accent': '' } : undefined}
          />
        ) : compactTokens ? (
          <span
            aria-hidden
            data-card-type-edge=""
            {...(compactIdentity?.isCategory ? { 'data-card-category-edge': '' } : {})}
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[4px]"
            style={{ backgroundColor: compactTokens.cap }}
          />
        ) : wide ? (
          <CompactInitiativeAccent />
        ) : null}
        {wide && (
          <span
            aria-hidden
            data-initiative-stack
            className={cn(
              'pointer-events-none absolute inset-x-1 bottom-0 h-0.5 rounded-b-[4px]',
              blocked ? 'bg-rose-200' : 'bg-indigo-200',
              initiativeInteractive && (blocked ? 'group-hover:bg-rose-300' : 'group-hover:bg-indigo-300'),
            )}
          />
        )}
        <span
          className={cn(
            'min-w-0 flex-1 truncate text-body font-semibold leading-tight',
            summary.done ? 'text-slate-700' : 'text-slate-900',
          )}
        >
          {item.title}
        </span>
        {held && (
          <span role="img" aria-label={`${held.holderName} has this card open`} className="inline-flex shrink-0 text-amber-600">
            <Lock size={11} />
          </span>
        )}
        {compactWarnings.length > 0 && (
          <span
            role="img"
            data-card-warning-summary={compactTone}
            aria-label={`${compactWarnings.length} warning${compactWarnings.length === 1 ? '' : 's'}`}
            className={cn('inline-flex shrink-0 items-center', compactTone === 'risk' ? 'text-rose-600' : 'text-amber-600')}
          >
            <TriangleAlert size={12} />
          </span>
        )}
        {/* Compact shows no exit-criteria chip: the row keeps its width for the title, state and
            warning; the accessible name and hover reading still carry the ticked/total counts. */}
        {compactPercent !== undefined && (
          <span
            className="shrink-0 text-meta font-bold leading-4 tabular-nums text-slate-600 data-[percent-tone=done]:text-emerald-700 data-[percent-tone=moving]:text-indigo-700"
            data-percent-tone={compactPercent >= 100 ? 'done' : compactPercent > 0 ? 'moving' : 'none'}
          >
            {compactPercent}%
          </span>
        )}
        {/* Everything on the row is one 16px line or smaller, so the row is its 24px floor and no
            mark decides its height. */}
        <DueChip
          item={item}
          complete={complete}
          className={cn(MARK, 'px-1 @[15rem]:px-1.5')}
          labelClassName="hidden @[15rem]:inline"
        />
        {assignees.length > 0 && (
          <span className="flex shrink-0 items-center gap-0.5">
            <PersonAvatar user={assignees[0]} gone={assignees[0].gone} small />
            {assignees.length > 1 && <span className="text-micro font-semibold leading-4 text-slate-600">+{assignees.length - 1}</span>}
          </span>
        )}
        {multi && <span className="pointer-events-none absolute inset-0 bg-indigo-500/15" aria-hidden />}
        {selectedWash('rounded-[5px]')}
        {hoverLayer()}
      </div>
    )
  }

  if (detail === 'mini') {
    // One status dot in the top-right corner: a blocker supersedes any warning on the tile.
    const warned = !blocked && miniAttention.some((warning) => warning.label !== 'Blocked')
    const initiativeColor = category?.color ?? INITIATIVE_IDENTITY_COLOR
    const initiativeTokens = cardTypeColors(initiativeColor)
    // The tile's accessible name is the same reading the hover layer gives a pointer: what it is,
    // what it rolls up to, who has it, and why it is marked.
    const label = [
      item.title,
      type.name,
      parent ? `Rolls up to ${parent.title}` : null,
      assignees.length > 0 ? `Assigned to ${assignees.map((person) => person.name).join(', ')}` : 'Unassigned',
      openDependencies ? `${openDependencies} open ${openDependencies === 1 ? 'dependency' : 'dependencies'}` : null,
      exitCriteria ? exitCriteriaLabel(exitCriteria) : null,
      ...miniAttention.map((warning) => warning.why ?? warning.label),
    ]
      .filter(Boolean)
      .join(' — ')
    return (
      <div
        ref={tileRef}
        {...dragProps}
        {...cardKeyboard(item, locked || inert, onOpen, onContextMenu)}
        aria-label={filterDimmed ? `${label} — does not match the active filters` : label}
        data-filter-dimmed={filterDimmed ? '' : undefined}
        title={filterDimmed ? 'Does not match the active filters' : undefined}
        data-card-id={item.id}
        data-card-detail="mini"
        data-card-initiative={wide ? '' : undefined}
        data-card-blocked={blocked ? '' : undefined}
        data-card-exit-criteria={exitCriteriaState}
        data-card-warning={warned ? '' : undefined}
        data-pick-root={connectRoot ? '' : undefined}
        onClick={openOnClick}
        onContextMenu={openOnContextMenu}
        // A pointer over the tile is a reader asking what it is; a press is a reader acting on
        // it, so the layer goes first and does not reappear until the pointer has left.
        onMouseEnter={inert ? undefined : () => {
          hoverAllowed.current = true
          setHovered(true)
        }}
        onMouseLeave={inert ? undefined : () => {
          hoverAllowed.current = true
          setHovered(false)
        }}
        onFocus={inert ? undefined : () => {
          if (hoverAllowed.current) setHovered(true)
        }}
        onBlur={inert ? undefined : closeHover}
        // Capture, so the tile's own press-to-lift handler still runs.
        onPointerDownCapture={() => {
          hoverAllowed.current = false
          setHovered(false)
        }}
        onKeyDownCapture={(e) => {
          if (e.key === 'Enter' || e.key === ' ') closeHover()
        }}
        className={cn(
          'relative h-6 w-6 shrink-0 rounded-md',
          settleCls,
          !wide && 'border-2',
          focusRing,
          draggable && !locked && !inert && LIFTABLE,
          locked || inert ? 'cursor-default' : 'cursor-pointer hover:brightness-95',
          selectionCls,
          lockCls,
          dimCls,
          dropTarget && 'ring-2 ring-indigo-500',
          connectRootCls,
        )}
        style={wide ? undefined : { backgroundColor: tintOn(type.color, 0.28), borderColor: type.color }}
      >
        {wide && (
          <>
            <span
              aria-hidden
              data-initiative-stack
              className={cn(
                'pointer-events-none absolute inset-x-1 bottom-0 top-2 rounded-b-[5px] border border-t-0',
                blocked ? 'border-rose-300 bg-rose-200' : 'border-indigo-300 bg-indigo-100',
              )}
            />
            <span
              aria-hidden
              data-initiative-tile
              className={cn(
                'pointer-events-none absolute inset-x-0 top-0 bottom-1 rounded-md border-2',
                selectedFocus && 'border-indigo-600',
              )}
              style={{
                backgroundColor: tintOn(initiativeColor, 0.28),
                ...(selectedFocus ? {} : { borderColor: initiativeColor }),
              }}
            />
            <span
              aria-hidden
              data-initiative-glyph
              className="pointer-events-none absolute inset-x-0 top-0 bottom-1 flex items-center justify-center"
              style={{ color: initiativeTokens.icon }}
            >
              <Target size={12} strokeWidth={2.25} />
            </span>
          </>
        )}
        {(blocked || warned) && (
          <span
            data-card-marker={blocked ? 'blocked' : 'warning'}
            className={cn(
              'absolute -right-1 -top-1 h-2 w-2 rounded-full ring-2 ring-surface',
              blocked ? 'bg-solid-rose-600' : 'bg-solid-amber-500',
            )}
          />
        )}
        {multi && <span className="pointer-events-none absolute inset-0 rounded-[4px] bg-indigo-500/20" aria-hidden />}
        {selectedWash('rounded-[4px]')}

        {hoverLayer()}
      </div>
    )
  }

  if (wide) {
    // An initiative wears its own shape rather than the card's Soft Tint + Cap: a rounded card
    // with a stacked sheet beneath it, an uppercase INITIATIVE label and a cards count, while a
    // chosen category keeps its soft-tint band. A rollup is a statement about the work below: an
    // initiative with nothing below it has no percentage and no bar.
    const stages = summary.rollupStages && summary.rollupStages.total > 0 ? summary.rollupStages : undefined
    const pct = stages ? summary.rollupPercent : undefined
    const pips = [...(symbols ?? [])].sort((a, b) => PROGRESS_STAGE_ORDER.indexOf(a.bucket) - PROGRESS_STAGE_ORDER.indexOf(b.bucket))
    const MAX_PIPS = 12
    const footBand =
      Boolean(item.dueDate) || Boolean(summary.done) || hasExternalLink(item) || assignees.length > 0 || Boolean(tags?.length)
    const wideStatus = blocked ? (
      <span className={BLOCKED_BADGE}>Blocked</span>
    ) : !complete && lateStart ? (
      <span data-card-warning-badges className="flex">
        <WarningBadge
          label="Late start"
          why={`Its planned start (${lateStart}) passed and it has not started`}
        />
      </span>
    ) : null
    const widePriority = <PriorityMark priority={item.priority} blocked={blocked} borderColor={category ? cardTypeColors(category.color).headerBorder : undefined} />
    const wideHeld = held ? (
      <span
        title={`${held.holderName} has this card open. You can read it and move it.`}
        aria-label={`${held.holderName} has this card open`}
        className="text-amber-600"
      >
        <Lock size={12} />
      </span>
    ) : null
    const wideHeaderRight =
      wideHeld || wideStatus || item.priority ? (
        <>
          {wideHeld}
          {wideStatus}
          {widePriority}
        </>
      ) : undefined
    const wideDependency = showConnections ? (
      <DependencyCount
        count={complete ? 0 : openDependencies}
        items={openDependencyItems}
        onOpen={openDependenciesDoor}
        always={summary.childCount > 0 || Boolean(hasDependencies)}
        open={connectionsOpen}
      />
    ) : null
    const wideHasDependency =
      showConnections && Boolean(complete ? 0 : openDependencies || (summary.childCount > 0 || hasDependencies))

    return (
      <div
        {...dragProps}
        {...cardKeyboard(item, locked || inert, onOpen, onContextMenu)}
        aria-label={filterDimmed ? `${item.title} — does not match the active filters` : item.title}
        data-filter-dimmed={filterDimmed ? '' : undefined}
        title={filterDimmed ? 'Does not match the active filters' : undefined}
        data-card-id={item.id}
        data-card-detail="full"
        data-card-initiative=""
        data-card-blocked={blocked ? '' : undefined}
        data-card-exit-criteria={exitCriteriaState}
        data-pick-root={connectRoot ? '' : undefined}
        onContextMenu={(e) => {
          if (inert) {
            e.preventDefault()
            e.stopPropagation()
            return
          }
          if (locked || !onContextMenu) return
          e.preventDefault()
          e.stopPropagation()
          onContextMenu(item.id, e.clientX, e.clientY)
        }}
        onClick={(e) => {
          e.stopPropagation()
          if (locked || inert) return
          if (e.shiftKey && onMultiSelect) onMultiSelect(item.id)
          else onOpen(item.id)
        }}
        className={cn(
          '@container group relative flex w-full flex-col pb-1.5 text-left',
          settleCls,
          'outline-none',
          draggable && !locked && !inert && LIFTABLE,
          locked || inert ? 'cursor-default' : 'cursor-pointer',
          selectedFocus ? 'z-10' : selectionCls,
          lockCls,
          dimCls,
          dropTarget && 'rounded-xl ring-2 ring-indigo-500',
          connectRootCls,
        )}
      >
        {/* The stacked sheet beneath the card gives an initiative its own silhouette. It stays
            out of the way while selected so the inset selection frame stands on the card alone. */}
        {!selectedFocus && (
          <span
            aria-hidden
            data-initiative-stack
            className={cn(
              'pointer-events-none absolute inset-x-2 bottom-0 top-3 rounded-b-xl border border-t-0',
              blocked ? 'border-rose-200 bg-rose-100' : 'border-indigo-200 bg-indigo-50',
              initiativeStackHover,
            )}
          />
        )}
        <div
          data-initiative-card
          className={cn(
            'relative z-10 flex w-full flex-col overflow-hidden rounded-xl border text-left shadow-sm',
            cardSurface,
            cardEdges,
            blockedWashCls,
            initiativeCardHover,
            !selectedFocus && WIDE_FOCUS_RING,
            selectedFocus &&
              cn(
                SELECTED_FRAME,
                'border-indigo-600 shadow-[0_12px_26px_-10px_rgba(79,70,229,0.5)] hover:border-indigo-600 hover:shadow-[0_12px_26px_-10px_rgba(79,70,229,0.5)]',
              ),
          )}
        >
          {category && (
            <CardHeader
              label={category.name}
              color={category.color}
              icon={initiativeCategoryIconKey(category)}
              role="Category"
              blocked={blocked}
              selected={selectedFocus}
              right={wideHeaderRight}
              tight
            />
          )}
          <div data-card-initiative-header className="flex min-h-[20px] items-center gap-1.5 px-1.5 pt-1">
            <span
              data-card-initiative-label
              className={cn(
                'inline-flex shrink-0 items-center gap-1 text-micro font-bold uppercase tracking-wider',
                blocked ? 'text-rose-700' : 'text-indigo-600',
              )}
            >
              <Target size={13} aria-hidden /> Initiative
            </span>
            <span className="ml-auto flex shrink-0 items-center gap-1">
              {stages && (
                <span
                  data-initiative-card-count
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md border px-1 py-0 text-micro font-semibold tabular-nums',
                    blocked ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-indigo-200 bg-indigo-50/70 text-indigo-700',
                  )}
                >
                  <Layers size={11} aria-hidden /> {stages.done}/{stages.total} cards
                </span>
              )}
              {!category && wideHeaderRight && (
                <span data-card-header-actions className="flex shrink-0 items-center gap-1">
                  {wideHeaderRight}
                </span>
              )}
            </span>
          </div>

          <div data-card-body className="flex flex-1 flex-col gap-1 px-1.5 pb-1 pt-1">
            <div className="flex items-start gap-1.5">
              <span className={cn('min-w-0 flex-1 line-clamp-3 break-words text-title font-semibold leading-snug', summary.done ? 'text-slate-700' : 'text-slate-900')}>
                {item.title}
              </span>
            </div>

            {(parent || wideHasDependency) && (
              <div data-card-lineage className="flex min-w-0 items-center justify-between gap-1">
                {parent ? <RollupLine parent={parent} blocked={blocked} /> : null}
                {wideHasDependency && <span className="ml-auto shrink-0">{wideDependency}</span>}
              </div>
            )}

            {(pips.length > 0 || pct !== undefined) && (
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-micro leading-4 text-slate-600">
                {pips.length > 0 ? (
                  <span data-child-pips className="flex items-center gap-1">
                    {pips.slice(0, MAX_PIPS).map((p) => (
                      <ChildPip key={p.id} symbol={p} onOpen={onOpenChild ?? onOpen} users={users} />
                    ))}
                    {pips.length > MAX_PIPS && <span className="font-semibold text-slate-600">+{pips.length - MAX_PIPS}</span>}
                  </span>
                ) : null}
                {pct !== undefined && (
                  <span className="ml-auto flex shrink-0 items-center gap-1.5">
                    <span
                      className="text-meta font-bold leading-4 tabular-nums text-slate-600 data-[percent-tone=done]:text-emerald-700 data-[percent-tone=moving]:text-indigo-700"
                      data-percent-tone={pct >= 100 ? 'done' : pct > 0 ? 'moving' : 'none'}
                      title="Share of the work below that is done"
                    >
                      {pct}%
                    </span>
                  </span>
                )}
              </div>
            )}
            {stages && <StageProgressBar counts={stages} discrete />}

            {summary.checklist && summary.checklist.total > 0 && (
              <div className="flex items-center gap-1.5">
                <span
                  className="flex shrink-0 items-center gap-1 text-meta font-semibold text-slate-700"
                  title={`Sub-tasks: ${summary.checklist.done} of ${summary.checklist.total} done`}
                >
                  <ListChecks size={13} className="shrink-0 text-slate-600" />
                  {summary.checklist.done} / {summary.checklist.total} sub-tasks
                </span>
                <span
                  className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-200"
                  title={`${Math.round((summary.checklist.done / summary.checklist.total) * 100)}% of the sub-tasks done`}
                >
                  <span
                    className="motion-progress-seg block h-full"
                    style={{
                      width: `${Math.round((summary.checklist.done / summary.checklist.total) * 100)}%`,
                      backgroundColor: summary.checklist.done === summary.checklist.total ? STAGE_STACK.done : STAGE_STACK.inProgress,
                    }}
                  />
                </span>
              </div>
            )}

            {blockedAlert}
          </div>

          {footBand && (
            <div
              data-card-footer
              className={cn(
                'mt-auto flex items-center justify-between gap-1.5 border-t px-1.5 pb-1 pt-1',
                blocked ? 'border-rose-200 bg-rose-50' : 'border-slate-100 bg-surface',
              )}
            >
              <div className="flex min-w-0 flex-wrap items-center gap-1">
                <TagChips tags={tags} />
                <DueChip item={item} complete={complete} className={FOOT_CHIP} />
                {summary.done && <DoneStamp fresh={justDone} />}
              </div>
              {(hasExternalLink(item) || assignees.length > 0) && (
                <div data-card-footer-end className="flex min-w-0 shrink-0 items-center gap-1">
                  <ExternalLinkChip item={item} disabled={inert} />
                  <CardPeople people={assignees} />
                </div>
              )}
            </div>
          )}
          {multi && <span className="pointer-events-none absolute inset-0 z-20 bg-indigo-500/15" aria-hidden />}
          {selectedWash('rounded-[11px]')}
        </div>
      </div>
    )
  }

  const warningNodes: ReactNode[] = []
  if (!blocked) {
    if (rolledUpBlocked) warningNodes.push(rolledUpBlocked)
    if (!complete && lateStart) {
      warningNodes.push(
        <WarningBadge
          key="late-start"
          label="Late start"
          why={`Its planned start (${lateStart}) passed and it has not started`}
        />,
      )
    }
    if (!complete && summary.unowned) {
      warningNodes.push(<UnownedBadge key="unowned" why="It is in progress and nobody is assigned" />)
    }
    if (lateSubCount > 0) {
      warningNodes.push(
        <WarningBadge
          key="late-subtasks"
          label={`${lateSubCount} late sub-task${lateSubCount === 1 ? '' : 's'}`}
          why={`${lateSubCount} open sub-task${lateSubCount === 1 ? ' is' : 's are'} past ${lateSubCount === 1 ? 'its' : 'their'} due date${lateSubCount === 1 ? '' : 's'}`}
        />,
      )
    }
  }
  const headerStatus = blocked ? <span className={BLOCKED_BADGE}>Blocked</span> : (warningNodes[0] ?? null)
  const extraWarnings = blocked ? [] : warningNodes.slice(1)
  const headerPriority = (
    <PriorityMark
      priority={item.priority}
      blocked={blocked && type.id !== NONE_TYPE_ID}
      borderColor={type.id !== NONE_TYPE_ID ? cardTypeColors(type.color).headerBorder : undefined}
    />
  )
  // A type None card with nothing else in the header except its priority gets no empty 26px
  // strip above the title: the priority square moves to the title row's top-right corner.
  const priorityInTitleRow = type.id === NONE_TYPE_ID && !held && !headerStatus && Boolean(item.priority)
  const hasHeaderRight = Boolean(held) || Boolean(headerStatus) || Boolean(item.priority && !priorityInTitleRow)
  const headerRight = hasHeaderRight ? (
    <>
      {held && (
        <span
          title={`${held.holderName} has this card open. You can read it and move it.`}
          aria-label={`${held.holderName} has this card open`}
          className="text-amber-600"
        >
          <Lock size={12} />
        </span>
      )}
      {headerStatus}
      {!priorityInTitleRow && headerPriority}
    </>
  ) : undefined
  const hasDependencyDoor = showConnections && Boolean(complete ? 0 : openDependencies)
  const hasMetaRow = Boolean(tags?.length) || checklistTotal > 0

  return (
    <div
      {...dragProps}
      {...cardKeyboard(item, locked || inert, onOpen, onContextMenu)}
      aria-label={filterDimmed ? `${item.title} — does not match the active filters` : item.title}
      data-filter-dimmed={filterDimmed ? '' : undefined}
      title={filterDimmed ? 'Does not match the active filters' : undefined}
      data-card-id={item.id}
      data-card-detail="full"
      data-card-blocked={blocked ? '' : undefined}
      data-card-exit-criteria={exitCriteriaState}
      data-pick-root={connectRoot ? '' : undefined}
      onClick={(e) => {
        e.stopPropagation()
        if (locked || inert) return
        if (e.shiftKey && onMultiSelect) onMultiSelect(item.id)
        else onOpen(item.id)
      }}
      onContextMenu={(e) => {
        if (inert) {
          e.preventDefault()
          e.stopPropagation()
          return
        }
        if (locked || !onContextMenu) return
        e.preventDefault()
        e.stopPropagation()
        onContextMenu(item.id, e.clientX, e.clientY)
      }}
      className={cn(
        // Flat and quiet: a hairline border and white surface. The type is a band across the top
        // in its own colour; what is loud on a card is its state, not its type. No floor: the card
        // is as tall as what it says, so a card with little to say is short.
        'group relative flex w-full flex-col overflow-hidden rounded-lg border text-left shadow-sm',
        settleCls,
        cardSurface,
        cardEdges,
        blockedWashCls,
        focusRing,
        draggable && !locked && !inert && LIFTABLE,
        locked || inert
          ? 'cursor-default'
          : cn(
              'cursor-pointer hover:shadow-md',
              blocked ? 'hover:border-rose-500' : summary.done ? 'hover:border-green-300' : 'hover:border-slate-400',
            ),
        selectionCls,
        lockCls,
        dimCls,
        connectRootCls,
      )}
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* The Soft Tint + Cap type header: a 3px cap over the tinted strip, with the status and
            priority marks at the right. A type None card with marks gets a bare header row so
            its priority still sits at the top-right; with neither it starts at the title. */}
        {type.id !== NONE_TYPE_ID ? (
          <CardHeader
            label={type.name}
            color={type.color}
            icon={issueTypeIconKey(type)}
            role="Type"
            blocked={blocked}
            selected={selectedFocus}
            right={headerRight}
            attrs={{ 'data-card-type-band': '' }}
            tight
          />
        ) : headerRight ? (
          <CardHeader right={headerRight} tight />
        ) : null}

        {/* The body: title, parent and dependency pill, blocker callout, secondary warnings and
            the tags / progress / assignees row. */}
        <div data-card-body className="flex flex-1 flex-col gap-0.5 px-1.5 pb-1 pt-1">
          <div data-card-title-row className="flex items-start gap-1.5">
            <div className={cn('min-w-0 flex-1 line-clamp-2 break-words text-title font-semibold leading-snug', summary.done ? 'text-slate-700' : 'text-slate-900')}>
              {item.title}
            </div>
            {priorityInTitleRow && <span className="shrink-0">{headerPriority}</span>}
          </div>

          {(parent || hasDependencyDoor) && (
            <div data-card-lineage className="flex min-w-0 items-center justify-between gap-1">
              {parent ? <RollupLine parent={parent} blocked={blocked} /> : null}
              {hasDependencyDoor && (
                <span className="ml-auto shrink-0">
                  <DependencyCount
                    count={complete ? 0 : openDependencies}
                    items={openDependencyItems}
                    onOpen={openDependenciesDoor}
                    open={connectionsOpen}
                    showLabel
                  />
                </span>
              )}
            </div>
          )}

          {blockedAlert}

          {extraWarnings.length > 0 && (
            <div data-card-secondary-warnings className="flex flex-wrap items-center gap-1">
              {extraWarnings.map((node, index) => (
                <Fragment key={index}>{node}</Fragment>
              ))}
            </div>
          )}

          {hasMetaRow && (
            <div data-card-meta-row className="flex items-center gap-1">
              <div className="flex min-w-0 flex-wrap items-center gap-1">
                <TagChips tags={tags} />
                {checklistTotal > 0 && (
                  <ChecklistPill done={checklistDone} total={checklistTotal} pct={checklistPct} />
                )}
              </div>
            </div>
          )}
        </div>

        <CardFooter
          item={item}
          complete={complete}
          done={Boolean(summary.done)}
          doneFresh={justDone}
          ageDays={summary.ageDays}
          aged={aged}
          checklistDone={checklistDone}
          checklistTotal={checklistTotal}
          checklistPct={checklistPct}
          assignees={assignees}
          tags={tags}
          split
          blocked={blocked}
        />
        {exitCriteria && (
          <ExitCriteriaChecklist
            criteria={exitCriteria.items}
            progress={exitCriteria}
            showSources={Boolean(exitCriteria.nested)}
            blocked={blocked}
            onToggle={
              onToggleCriterion && !locked && !inert ? (criterionId) => onToggleCriterion(item.id, criterionId) : undefined
            }
            onMultiSelect={onMultiSelect && !locked && !inert ? () => onMultiSelect(item.id) : undefined}
          />
        )}
        {dependencyLinks && <DependencyLinks links={dependencyLinks} blocked={blocked} onOpen={openLink} />}
      </div>
      {multi && <span className="pointer-events-none absolute inset-0 bg-indigo-500/15" aria-hidden />}
      {selectedWash('rounded-[7px]')}
    </div>
  )
}

/**
 * The fields a pip draws, compared one at a time. The nested readings (people, tags, warnings, the
 * child's own work below) are part of the symbol, so a change to any of them redraws the pip.
 */
function symbolEqual(a: CardSymbol, b: CardSymbol): boolean {
  if (a.id !== b.id || a.bucket !== b.bucket || a.title !== b.title) return false
  if (a.type?.id !== b.type?.id || a.type?.name !== b.type?.name || a.type?.color !== b.type?.color || a.type?.icon !== b.type?.icon) return false
  if (a.category?.id !== b.category?.id || a.category?.name !== b.category?.name || a.category?.color !== b.category?.color || a.category?.icon !== b.category?.icon) return false
  if (a.dueDate !== b.dueDate || a.priority !== b.priority || a.blocked !== b.blocked || a.warned !== b.warned) return false
  if (a.blockedReason !== b.blockedReason || a.boardName !== b.boardName || a.flowName !== b.flowName || a.laneName !== b.laneName) return false
  if (a.assigneeIds?.length !== b.assigneeIds?.length || a.assigneeIds?.some((id, i) => id !== b.assigneeIds![i])) return false
  if (a.tags?.length !== b.tags?.length || a.tags?.some((tag, i) => tag.id !== b.tags![i].id || tag.name !== b.tags![i].name || tag.color !== b.tags![i].color || tag.icon !== b.tags![i].icon)) return false
  if (
    a.warnings?.length !== b.warnings?.length ||
    a.warnings?.some((warning, i) => warning.label !== b.warnings![i].label || warning.why !== b.warnings![i].why || warning.tone !== b.warnings![i].tone)
  ) return false
  if (a.below?.total !== b.below?.total || a.below?.percent !== b.below?.percent) return false
  return true
}

/**
 * When a card can be skipped.
 *
 * A board re-renders every card it draws whenever anything about the board changes — a filter, a
 * selection, a lane's WIP — and with two hundred cards on screen that is two hundred React
 * commits, which is where the time goes (measured: React's commit phase, not the derivations).
 * Most of those cards are unchanged, and this says so by comparing everything a card draws.
 *
 * The callbacks are deliberately *not* compared. That is safe because the only ones that could
 * go stale — the drag gesture and where it lands — read the newest state through a ref rather
 * than through their own closure (see `dragRef` in BoardCanvas). Everything else is a store
 * action, which never changes.
 */
export function cardPropsEqual(a: Props, b: Props): boolean {
  // An item is immutable: the store replaces it rather than mutating it, so a new reference is
  // a real change and the same reference is not.
  if (a.item !== b.item || a.type !== b.type || a.users !== b.users || a.detail !== b.detail) return false
  if (a.wide !== b.wide || a.blockedTone !== b.blockedTone) return false
  if (a.arriving !== b.arriving || a.freshDone !== b.freshDone) return false
  if (a.draggable !== b.draggable || a.locked !== b.locked) return false
  if (a.selected !== b.selected || a.boundary !== b.boundary || a.multi !== b.multi || a.dimmed !== b.dimmed || a.filterDimmed !== b.filterDimmed) return false
  if (a.inert !== b.inert || a.connectRoot !== b.connectRoot) return false
  if (a.openDependencies !== b.openDependencies) return false
  // The array is rebuilt each render; the items in it are the stable references that matter.
  const depsA = a.openDependencyItems ?? []
  const depsB = b.openDependencyItems ?? []
  if (depsA.length !== depsB.length || depsA.some((item, i) => item !== depsB[i])) return false
  if (!dependencyLinksEqual(a.dependencyLinks, b.dependencyLinks)) return false
  if (a.connectionsOpen !== b.connectionsOpen) return false
  if (a.hasDependencies !== b.hasDependencies) return false
  if (a.showConnections !== b.showConnections) return false
  if (a.lateStart !== b.lateStart) return false
  if (a.dropTarget !== b.dropTarget) return false
  if (a.parent?.id !== b.parent?.id || a.parent?.title !== b.parent?.title) return false
  if (a.category?.id !== b.category?.id || a.category?.name !== b.category?.name || a.category?.color !== b.category?.color || a.category?.icon !== b.category?.icon) return false
  if (a.tags?.length !== b.tags?.length) return false
  if (a.tags && b.tags && a.tags.some((t, i) => t.id !== b.tags![i].id || t.name !== b.tags![i].name || t.color !== b.tags![i].color || t.icon !== b.tags![i].icon)) return false
  if (a.symbols?.length !== b.symbols?.length) return false
  // A symbol now carries the child's own reading — people, dates, placement — so a change to the
  // child has to redraw the initiative's pips, not only a change to its title or stage.
  if (a.symbols && b.symbols && a.symbols.some((symbol, i) => !symbolEqual(symbol, b.symbols![i]))) return false
  if (a.flags?.length !== b.flags?.length) return false
  if (a.flags && b.flags && a.flags.some((f, i) => f.flag !== b.flags![i].flag || f.label !== b.flags![i].label || f.tone !== b.flags![i].tone)) return false
  return summaryEqual(a.summary, b.summary)
}

const linkListEqual = (a: CardLinks['dependencies'], b: CardLinks['dependencies']) =>
  a === b ||
  (a.length === b.length &&
    a.every(
      (link, index) =>
        link.id === b[index].id &&
        link.title === b[index].title &&
        link.stage === b[index].stage &&
        link.away === b[index].away &&
        link.blocked === b[index].blocked &&
        link.blockedReason === b[index].blockedReason,
    ))

const dependencyLinksEqual = (a?: CardLinks, b?: CardLinks) =>
  a === b ||
  (Boolean(a) &&
    Boolean(b) &&
    linkListEqual(a!.dependencies, b!.dependencies) &&
    linkListEqual(a!.dependents, b!.dependents))

const criteriaEqual = (
  a: CardSummary['exitCriteria'],
  b: CardSummary['exitCriteria'],
): boolean =>
  a === b ||
  (Boolean(a) &&
    Boolean(b) &&
    a!.done === b!.done &&
    a!.total === b!.total &&
    Boolean(a!.nested) === Boolean(b!.nested) &&
    a!.items.length === b!.items.length &&
    a!.items.every((criterion, index) => {
      const other = b!.items[index]
      return (
        criterion.id === other.id &&
        criterion.text === other.text &&
        criterion.done === other.done &&
        criterion.laneId === other.laneId &&
        criterion.laneName === other.laneName
      )
    }))

const summaryEqual = (a: CardSummary, b: CardSummary) =>
  a.childCount === b.childCount &&
  a.blockedBelow === b.blockedBelow &&
  a.openDescendants === b.openDescendants &&
  a.rollupPercent === b.rollupPercent &&
  a.unowned === b.unowned &&
  a.rollupStages?.total === b.rollupStages?.total &&
  a.rollupStages?.backlog === b.rollupStages?.backlog &&
  a.rollupStages?.committed === b.rollupStages?.committed &&
  a.rollupStages?.inProgress === b.rollupStages?.inProgress &&
  a.rollupStages?.done === b.rollupStages?.done &&
  a.done === b.done &&
  a.ageDays === b.ageDays &&
  a.checklist?.done === b.checklist?.done &&
  a.checklist?.total === b.checklist?.total &&
  criteriaEqual(a.exitCriteria, b.exitCriteria)


/** A card that does not re-render when nothing about it changed. See `cardPropsEqual`. */
export const Card = memo(CardBase, cardPropsEqual)
