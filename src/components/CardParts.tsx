/**
 * The small, self-contained marks a card wears.
 *
 * These were private functions inside `Card.tsx`, where a 1,700-line file made every change to a
 * footer badge a change to the card's render path. They take plain props and depend on nothing in
 * the card's state, so they live here: the card composes them, and a test or another surface can
 * read the same shape without importing the card (task 270).
 */

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Ban, Check, ClipboardCheck, Link2, ListChecks, Tag as TagIcon, Target, TriangleAlert } from 'lucide-react'
import { externalLabelOf, safeExternalUrl } from '@/domain/externalLink'
import type { CriteriaProgress, CriterionState } from '@/domain/exitCriteria'
import type { CardLink, CardLinks } from '@/domain/boardModel'
import { NONE_TYPE_ID, initiativeCategoryById, tagById } from '@/domain/board'
import { STAGE_LABELS } from '@/domain/lanes'
import { indexIssueTypes } from '@/domain/lookups'
import { peopleOf } from '@/domain/users'
import type { Board, InitiativeCategory, IssueType, Item, Tag, User } from '@/domain/types'
import { BUCKET_DOT, cardTypeColors, FLAG_BADGE, FLAG_BADGE_SHAPE, softChipColors, STAGE_STACK, stageChip, tintOn, UNOWNED_STATUS_STYLE } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { initiativeCategoryIconKey, isTypeIconKey, issueTypeIconKey, typeIconKey } from '@/domain/typeIcons'
import { TypeIcon, VocabularyMark } from './TypeIcon'
import { PersonAvatar } from './PersonAvatar'
import { PriorityBadge } from './PriorityBadge'
import { DueChip } from './DueChip'
import type { CardSymbol } from './Card'

/**
 * The two heights a card's small marks come in.
 *
 * `MARK` is one 16px line with no padding of its own. It is the height of everything in a header's
 * row — the type, Blocked, a warning, the dependency count — so the row is 16px whatever it holds
 * and the title below starts at the same place on every card; a Summary foot and a Compact row
 * hold their date at the same height. `FOOT_CHIP` is a Full card's foot: 18px, a pixel of air above
 * and below the same line, beside 20px faces. Both come after the mark's `text-micro` in `cn`,
 * because a size merged after a line-height drops it.
 */
export const MARK = 'py-0 leading-4'
export const FOOT_CHIP = 'py-px leading-4'

/**
 * The richer reading behind a card face's small reference — a child pip or a dependency link row.
 *
 * The panel is fixed against the viewport so a board or card scroller cannot clip it, and it takes
 * no pointer events; moving off the reference closes it. It is visual only (`aria-hidden`): the
 * reference's own accessible label carries the same facts for a screen reader.
 */
export function CardHoverPreview({
  symbol,
  anchor,
  users,
  kind = 'pip',
}: {
  symbol: CardSymbol
  anchor: DOMRect
  users?: User[]
  kind?: 'pip' | 'dependency'
}) {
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

  const row = (label: string, value: ReactNode) => (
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
      {...(kind === 'pip' ? { 'data-pip-preview': '' } : { 'data-card-link-preview': '' })}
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

/** The accessible sentence for a card's exit-criteria progress, in the same words everywhere. */
export function exitCriteriaLabel(progress: CriteriaProgress): string {
  const remaining = Math.max(0, progress.total - progress.done)
  if (remaining === 0) return `Exit criteria ${progress.done} of ${progress.total} ticked — ready to move on`
  return `Exit criteria ${progress.done} of ${progress.total} ticked — ${remaining} remaining before this card can move forward`
}

/**
 * A card's progress through its cell's exit criteria: the gate a reader needs to see before
 * wondering why a drag bounced. Amber while any criterion is unticked; emerald once all are done.
 * Summary wears it; Compact and Mini keep the counts in their accessible name and hover reading.
 */
export function ExitCriteriaChip({
  progress,
  className,
}: {
  progress?: CriteriaProgress
  className?: string
}) {
  if (!progress || progress.total === 0) return null
  const done = progress.done >= progress.total
  const title = exitCriteriaLabel(progress)
  return (
    <span
      data-exit-criteria={done ? 'done' : 'open'}
      title={title}
      className={cn(
        'flex shrink-0 select-none items-center gap-1 rounded-md px-1.5 text-micro font-medium ring-1',
        done ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-amber-50 text-amber-900 ring-amber-200',
        className,
      )}
    >
      <ClipboardCheck size={12} className={cn('shrink-0', done ? 'text-emerald-700' : 'text-amber-700')} aria-hidden />
      <span>Exit criteria</span>
      <span className="font-semibold tabular-nums">
        {progress.done}/{progress.total}
      </span>
    </span>
  )
}

/**
 * The people a card belongs to, as a short stack of faces: three, and a count of the rest.
 *
 * 20px on a Full card and 16px (`small`) at Summary. `PersonAvatar` is the drawer's and the
 * timeline's too, so its own sizes stay as they are and the card asks for its size here.
 */
export function CardPeople({
  people,
  small = false,
}: {
  people: Array<{ id: string; name: string; avatarUrl?: string; gone?: boolean }>
  small?: boolean
}) {
  if (people.length === 0) return null
  return (
    <span data-card-people className="flex shrink-0 items-center gap-1">
      {people.slice(0, 3).map((person) => (
        <PersonAvatar
          key={person.id}
          user={person}
          gone={person.gone}
          small={small}
          className={small ? undefined : 'h-6 w-6'}
        />
      ))}
      {people.length > 3 && (
        <span
          className={cn(
            'grid place-items-center rounded-full bg-slate-200 text-micro font-semibold text-slate-600',
            small ? 'h-4 w-4' : 'h-6 w-6',
          )}
          title={people.map((person) => person.name).join(', ')}
        >
          +{people.length - 3}
        </span>
      )}
    </span>
  )
}

/**
 * A finished thing, stamped.
 *
 * The rule behind it is `rollupOf(...).bucket === 'done'`, which is the same one the board
 * arranges its sections by — so the stamp can never disagree with the column it sits in, and it
 * never claims completion early: a parent with one leaf still open is not done, however much of
 * the rest of it is.
 *
 * One mark, and the card's own surface is left alone. A Done column is already tinted, and
 * re-tinting every card in it would make the most finished part of the board the loudest; a
 * watermark would eat into the legibility the type scale bought.
 */
export function DoneStamp({ fresh = false }: { fresh?: boolean }) {
  return (
    <span
      data-done-stamp
      className={cn(
        'inline-flex shrink-0 select-none items-center gap-1 rounded-full bg-emerald-100 px-1.5 text-micro font-bold text-emerald-800 ring-1 ring-emerald-200',
        FOOT_CHIP,
        fresh && 'motion-stamp',
      )}
      title="Everything below this is finished"
    >
      <svg viewBox="0 0 20 20" width="11" height="11" aria-hidden="true" className="shrink-0">
        <path
          className={fresh ? 'motion-stamp-check' : undefined}
          d="M4 10.2 8 14l8-8.5"
          pathLength="1"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      Done
    </span>
  )
}

/**
 * A warning, as a shape of its own.
 *
 * Tags are the board's vocabulary and wear a soft pill and a tag mark. A warning is a state the
 * card is in, so it wears a rounded badge with a small triangle — the shape says "look here"
 * before the words are read, and the hue says whether it is a risk or something to watch.
 */
export function WarningBadge({ label, why, tone = 'watch' }: { label: string; why: string; tone?: 'risk' | 'watch' }) {
  return (
    // The shape is the drawer's too (`FLAG_BADGE_SHAPE`), so the card lowers it here rather than
    // there: on a card the badge sits in the header's row of marks and takes that row's height.
    <span className={cn(FLAG_BADGE_SHAPE, FLAG_BADGE[tone], 'inline-flex w-fit select-none items-center gap-1', MARK)} title={why}>
      <TriangleAlert size={10} className="shrink-0" aria-hidden />
      {label}
    </span>
  )
}

/** The Unowned status pill, in the high-contrast amber wash the Soft Tint + Cap guide defines. */
export function UnownedBadge({ why }: { why: string }) {
  return (
    <span
      data-card-warning-badge="unowned"
      title={why}
      className="inline-flex shrink-0 select-none items-center gap-1 rounded-md border px-1.5 text-micro font-bold leading-4"
      style={UNOWNED_STATUS_STYLE}
    >
      <TriangleAlert size={10} className="shrink-0" aria-hidden />
      Unowned
    </span>
  )
}

/**
 * A card's identity header in the **Soft Tint + Cap** pattern: a full-width 3px saturated cap
 * over a softly tinted strip (~30px) with the type icon and uppercase label on the left, and the
 * status and priority marks on the right. The name wraps rather than truncating, and a card with
 * no type and no right-hand marks draws no header at all.
 *
 * An initiative's category, an external dependency card's type or category and a regular card's type
 * all use this one shape; `role` is only the accessible prefix and title. A blocked card gives up the
 * type palette for the blocked rose one: solid-rose-700 cap, rose-100 strip and rose-800 icon and
 * label ink, while keeping the type's glyph and name so its identity is still read. A selected
 * card keeps its cap in the selection frame's indigo without adding a marker to the strip.
 */
export function CardHeader({
  label,
  color,
  icon,
  role = 'Type',
  right,
  blocked = false,
  selected = false,
  attrs,
  size = 'full',
  tight = false,
}: {
  label?: string
  color?: string
  icon?: string
  role?: 'Type' | 'Category'
  right?: ReactNode
  blocked?: boolean
  /** The card is the current single selection; its cap takes the frame's indigo. */
  selected?: boolean
  attrs?: Record<string, string>
  /** Summary's strip is tighter than Full's; the cap stays the same. */
  size?: 'full' | 'summary'
  /** The Full card's dense spacing: the compact 24px strip instead of 28px. */
  tight?: boolean
}) {
  if (!label && !right) return null
  const tokens = label && color ? cardTypeColors(color) : null
  const blockedTint = Boolean(tokens && blocked)
  const iconKey = typeIconKey(icon, role === 'Category' ? 'initiative' : 'card')
  return (
    <div {...attrs} data-card-header>
      {tokens && (
        <span
          aria-hidden
          data-card-type-cap
          className={cn('block h-[3px] w-full', blockedTint && 'bg-solid-rose-700')}
          style={
            selected
              ? { backgroundColor: 'var(--color-indigo-600)' }
              : blockedTint
                ? undefined
                : { backgroundColor: tokens.cap }
          }
        />
      )}
      <div
        data-card-type-strip={tokens ? '' : undefined}
        className={cn(
          'flex w-full items-center',
          size === 'summary'
            ? 'min-h-[22px] gap-2 px-1.5 py-0'
            : tight
              ? 'min-h-[24px] gap-1.5 px-1.5 py-0'
              : 'min-h-[28px] gap-2 px-1.5 py-0.5',
          tokens ? 'justify-between border-b' : 'justify-end',
          blockedTint && 'border-rose-200 bg-rose-100',
        )}
        style={
          tokens && !blockedTint
            ? {
                backgroundColor: tokens.header,
                borderBottomColor: tokens.headerBorder,
              }
            : undefined
        }
      >
        {label && tokens ? (
          <span
            className={cn('flex min-w-0 items-center', tight ? 'gap-1' : 'gap-1.5')}
            title={`${role}: ${label}`}
            aria-label={`${role}: ${label}`}
          >
            {iconKey && (
              <TypeIcon
                icon={iconKey}
                size={15}
                className={blockedTint ? 'text-rose-800' : undefined}
                style={blockedTint ? undefined : { color: tokens.icon }}
              />
            )}
            <span
              className={cn(
                'min-w-0 break-words text-micro font-bold uppercase leading-4 tracking-wider',
                blockedTint && 'text-rose-800',
              )}
              style={blockedTint ? undefined : { color: tokens.text }}
            >
              {label}
            </span>
          </span>
        ) : null}
        {right && (
          <span data-card-header-actions className={cn('flex shrink-0 items-center', tight ? 'gap-1' : 'gap-1.5')}>
            {right}
          </span>
        )}
      </div>
    </div>
  )
}

/** An initiative's category header band. */
export function CategoryBand({ category }: { category: InitiativeCategory }) {
  return <CardHeader label={category.name} color={category.color} icon={category.icon} role="Category" />
}

/**
 * A Compact row's type accent: the 4px saturated cap on the left edge plus the soft-tinted
 * section that carries the type's coloured icon. It matches the Soft Tint + Cap header in a
 * vertical slice: the icon sits inside the coloured section, not loose on the white row.
 */
export function CompactTypeAccent({
  color,
  icon,
  attrs,
}: {
  color: string
  icon: string
  attrs?: Record<string, string>
}) {
  const tokens = cardTypeColors(color)
  return (
    <span
      {...attrs}
      aria-hidden
      data-card-type-accent
      className="relative flex w-6 shrink-0 items-center justify-center self-stretch border-r pl-1"
      style={{ backgroundColor: tokens.header, borderRightColor: tokens.headerBorder }}
    >
      <span
        aria-hidden
        data-card-type-edge
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[4px]"
        style={{ backgroundColor: tokens.cap }}
      />
      <span data-card-type-icon className="relative inline-flex shrink-0 items-center">
        <TypeIcon icon={icon} size={14} style={{ color: tokens.icon }} />
      </span>
    </span>
  )
}

/** The reserved initiative indigo used where a Mini or Compact initiative has no category colour. */
export const INITIATIVE_IDENTITY_COLOR = '#6366f1'

/**
 * A Compact initiative's own accent when it has no category: the same tinted slice and 4px cap
 * as a typed card, with the Target glyph from the Initiative label so it never disappears into a
 * plain row. Its category, when present, keeps the category's colour and icon instead.
 */
export function CompactInitiativeAccent() {
  const tokens = cardTypeColors(INITIATIVE_IDENTITY_COLOR)
  return (
    <span
      aria-hidden
      data-card-initiative-accent
      className="relative flex w-6 shrink-0 items-center justify-center self-stretch border-r pl-1"
      style={{ backgroundColor: tokens.header, borderRightColor: tokens.headerBorder }}
    >
      <span
        aria-hidden
        data-initiative-edge
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[4px]"
        style={{ backgroundColor: tokens.cap }}
      />
      <span data-initiative-icon className="relative inline-flex shrink-0 items-center">
        <Target size={14} strokeWidth={2.25} style={{ color: tokens.icon }} aria-hidden />
      </span>
    </span>
  )
}

/**
 * A Compact row's blocked accent: blockage takes priority over the type, so the left accent
 * itself is the blocked mark — the same 4px cap over a tinted slice, in a stronger rose with a
 * Ban glyph so it stands out from the row's rose-50 surface. The type stays in the row's
 * accessible name and hover reading; no separate Blocked pill takes space from the title.
 */
export function CompactBlockedAccent({ attrs }: { attrs?: Record<string, string> }) {
  return (
    <span
      {...attrs}
      aria-hidden
      data-card-blocked-accent
      className="relative flex w-6 shrink-0 items-center justify-center self-stretch border-r border-rose-300 bg-rose-200 pl-1"
    >
      <span
        aria-hidden
        data-card-blocked-edge
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[4px] bg-solid-rose-700"
      />
      <span data-card-blocked-icon className="relative inline-flex shrink-0 items-center text-rose-800">
        <Ban size={14} strokeWidth={2.25} />
      </span>
    </span>
  )
}


/**
 * An item's tags, on the card face.
 *
 * Quieter than everything else a card says, on purpose. A tag is the board's own vocabulary rather
 * than a fact about the work: it is not the type — the solid chip that says what this is — and it
 * is never a warning, so it wears a soft pill with a tag mark rather than the rounded triangle
 * badge a warning wears.
 *
 * A set, not a choice, so it is capped: three chips and a count of the rest, with the whole list
 * in the title. A card wearing eight tags is a card with nothing readable on it.
 */
export function TagChips({ tags }: { tags?: Tag[] }) {
  if (!tags || tags.length === 0) return null
  const shown = tags.slice(0, 3)
  const rest = tags.length - shown.length
  return (
    <>
      {shown.map((t) => {
        const chip = softChipColors(t.color)
        return (
          <span
            key={t.id}
            className="inline-flex shrink-0 select-none items-center gap-1 rounded-full border px-1 text-micro font-medium leading-4"
            style={{ backgroundColor: chip.background, color: chip.color, borderColor: tintOn(t.color, 0.32) }}
            title={`Tag: ${t.name}`}
          >
            {isTypeIconKey(t.icon) ? (
              <TypeIcon icon={t.icon} size={10} />
            ) : (
              <TagIcon size={10} className="shrink-0 opacity-70" aria-hidden />
            )}
            {t.name}
          </span>
        )
      })}
      {rest > 0 && (
        <span className="shrink-0 select-none text-micro font-medium leading-4 text-slate-600" title={tags.map((t) => t.name).join(', ')}>
          +{rest}
        </span>
      )}
    </>
  )
}

/**
 * The cell's exit criteria as a checklist on the Full card face, below the footer band.
 *
 * A row is a button in its own right: pressing it ticks the criterion rather than opening the card,
 * and it stops the pointer and key events at the card's own gesture seam. The header keeps the
 * same amber-to-emerald reading as the chip at Summary, with the counts and a title naming what
 * remains.
 */
/**
 * The lane that applies one criterion, shown only when a card inherits criteria from nested
 * columns. The visible words name the column; the title spells out that it is applying the gate.
 */
export function CriterionSource({ laneId, laneName }: { laneId: string; laneName: string }) {
  const name = laneName || 'Column'
  return (
    <span
      data-criterion-source={laneId}
      title={`Applied by ${name}`}
      className="mt-px max-w-[48%] shrink-0 select-none truncate rounded-md bg-slate-100 px-1 py-px text-micro font-medium leading-4 text-slate-600 ring-1 ring-slate-200"
    >
      via {name}
    </span>
  )
}

export function ExitCriteriaChecklist({
  criteria,
  progress,
  showSources = false,
  onToggle,
  onMultiSelect,
  blocked = false,
  className,
}: {
  criteria: CriterionState[]
  progress: CriteriaProgress
  /** Nested criteria name the lane that applies each one. */
  showSources?: boolean
  /** Absent on a read-only card: the rows then show their state without offering a tick. */
  onToggle?: (criterionId: string) => void
  /** Shift-click on a row is the card's own multi-select gesture, not a tick. */
  onMultiSelect?: () => void
  /** A blocked card's whole surface is rose-tinted, including this section. */
  blocked?: boolean
  className?: string
}) {
  if (criteria.length === 0) return null
  const complete = progress.done >= progress.total
  const title = exitCriteriaLabel(progress)
  return (
    <div
      data-card-exit-criteria-list
      data-exit-criteria={complete ? 'done' : 'open'}
      title={title}
      className={cn(
        'border-t px-1.5 pb-0.5 pt-0.5',
        blocked ? 'border-rose-200 bg-rose-50' : 'border-slate-100 bg-surface',
        className,
      )}
    >
      <div className="flex items-center gap-1 text-micro font-semibold">
        <ClipboardCheck size={12} className={cn('shrink-0', complete ? 'text-emerald-700' : 'text-amber-700')} aria-hidden />
        <span className={complete ? 'text-emerald-800' : 'text-amber-900'}>Exit criteria</span>
        <span
          className={cn(
            'ml-auto rounded px-1 py-px tabular-nums ring-1',
            complete ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-amber-50 text-amber-900 ring-amber-200',
          )}
        >
          {progress.done}/{progress.total}
        </span>
      </div>
      <ul className="mt-px space-y-px">
        {criteria.map((criterion) => (
          <li key={criterion.id}>
            <button
              type="button"
              data-criterion-id={criterion.id}
              data-criterion-done={criterion.done ? '' : undefined}
              aria-pressed={criterion.done}
              disabled={!onToggle && !onMultiSelect}
              title={`${criterion.done ? 'Untick' : 'Tick'} “${criterion.text}”${
                showSources && criterion.laneName ? ` — applied by ${criterion.laneName}` : ''
              }`}
              onClick={(e) => {
                e.stopPropagation()
                if (e.shiftKey && onMultiSelect) {
                  onMultiSelect()
                  return
                }
                onToggle?.(criterion.id)
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              className={cn(
                'flex w-full items-start gap-1 rounded-md px-1 py-px text-left text-meta leading-snug transition pointer-coarse:min-h-6',
                onToggle ? (blocked ? 'hover:bg-rose-100' : 'hover:bg-slate-50') : 'cursor-default',
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'mt-px flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border transition',
                  criterion.done ? 'border-emerald-600 bg-solid-emerald-600 text-white' : 'border-slate-300 bg-surface',
                )}
              >
                {criterion.done && <Check size={10} strokeWidth={3} />}
              </span>
              <span className={cn('min-w-0 flex-1 break-words', criterion.done ? 'text-slate-600 line-through' : 'text-slate-700')}>
                {criterion.text}
              </span>
              {showSources && criterion.laneName && <CriterionSource laneId={criterion.laneId} laneName={criterion.laneName} />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The facts behind one dependency link row's rich hover preview. */
function linkSymbol(link: CardLink, boards: Board[], issueTypes: IssueType[]): CardSymbol {
  const type = link.typeId ? indexIssueTypes(issueTypes).get(link.typeId) : undefined
  const category = link.initiativeCategoryId
    ? initiativeCategoryById(boards, link.initiativeCategoryId)
    : undefined
  const tags = (link.tagIds ?? [])
    .map((id) => tagById(boards, id))
    .filter((tag): tag is Tag => Boolean(tag))
  const boardName = link.boardId ? boards.find((board) => board.id === link.boardId)?.name : undefined
  return {
    id: link.id,
    bucket: link.stage,
    title: link.title,
    ...(type ? { type } : {}),
    ...(category ? { category } : {}),
    ...(link.assigneeIds ? { assigneeIds: link.assigneeIds } : {}),
    ...(link.dueDate ? { dueDate: link.dueDate } : {}),
    ...(link.priority ? { priority: link.priority } : {}),
    ...(tags.length ? { tags } : {}),
    ...(link.blocked ? { blocked: true } : {}),
    ...(link.blockedReason ? { blockedReason: link.blockedReason } : {}),
    ...(boardName ? { boardName } : {}),
    ...(link.laneName ? { laneName: link.laneName } : {}),
  }
}

function DependencyLinkRow({
  link,
  depends,
  blocked,
  onOpen,
  users,
  boards,
  issueTypes,
}: {
  link: CardLink
  depends: boolean
  blocked: boolean
  onOpen?: (itemId: string) => void
  users?: User[]
  boards: Board[]
  issueTypes: IssueType[]
}) {
  const [anchor, setAnchor] = useState<DOMRect | null>(null)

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

  const stage = STAGE_LABELS[link.stage]
  const symbol = anchor ? linkSymbol(link, boards, issueTypes) : undefined

  return (
    <li>
      <button
        type="button"
        data-card-link=""
        data-card-link-id={link.id}
        data-card-link-stage={link.stage}
        data-card-link-away={link.away ? '' : undefined}
        data-card-link-blocked={link.blocked ? 'true' : undefined}
        disabled={!onOpen}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'mouse') return
          setAnchor(event.currentTarget.getBoundingClientRect())
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') setAnchor(null)
        }}
        onClick={(event) => {
          setAnchor(null)
          event.stopPropagation()
          onOpen?.(link.id)
        }}
        onPointerDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
        }}
        className={cn(
          'flex w-full items-center gap-1.5 rounded-md border-l-2 py-1 pl-1.5 pr-1 text-left transition pointer-coarse:min-h-6',
          link.blocked ? 'border-rose-400' : depends ? 'border-amber-400' : 'border-indigo-400',
          blocked ? 'bg-rose-100' : 'bg-slate-50',
          onOpen ? (blocked ? 'cursor-pointer hover:bg-rose-200/70' : 'cursor-pointer hover:bg-slate-100') : 'cursor-default',
        )}
      >
        <span className="sr-only">Open </span>
        <span className="min-w-0 flex-1 break-words text-meta font-medium leading-snug text-slate-800">{link.title}</span>{' '}
        {link.blocked && (
          <>
            <span
              data-card-link-blocked-badge
              className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-rose-200 bg-surface px-1.5 py-px text-micro font-semibold text-rose-800"
            >
              <TriangleAlert size={10} aria-hidden /> Blocked
            </span>{' '}
          </>
        )}
        <span className={cn('shrink-0 whitespace-nowrap rounded-md px-1.5 py-px text-micro font-semibold', stageChip(link.stage))}>
          {stage}
        </span>
        {link.blocked && (
          <span className="sr-only">{link.blockedReason ? `, blocked: ${link.blockedReason}` : ', blocked'}</span>
        )}
        {link.away && <span className="sr-only"> on another board</span>}
      </button>
      {anchor && symbol && <CardHoverPreview symbol={symbol} anchor={anchor} users={users} kind="dependency" />}
    </li>
  )
}

/**
 * The dependency links touching a Full card, in both directions.
 *
 * A card that waits on work reads **Depends on** (what must finish first); work waiting on it
 * reads **Waiting on this**. Every non-archived link is named with its target's stage, not only
 * the open waits — the waiting count above is the live reading, while this section is the whole
 * relationship. A row is a way into the linked item: it opens that item on its own board, without
 * opening the card it is listed on. Locked or read-only cards keep the rows readable but inert.
 * Hovering a row opens a rich reading of the linked card in place of a native tooltip.
 */
export function DependencyLinks({
  links,
  blocked = false,
  onOpen,
  users,
  boards = [],
  issueTypes = [],
  className,
}: {
  links: CardLinks
  /** A blocked card's whole surface is rose-tinted, including this section. */
  blocked?: boolean
  /** Absent on a locked or read-only card: the rows show their reading without opening. */
  onOpen?: (itemId: string) => void
  users?: User[]
  boards?: Board[]
  issueTypes?: IssueType[]
  className?: string
}) {
  const total = links.dependencies.length + links.dependents.length
  if (total === 0) return null
  const groups = [
    { key: 'dependencies', title: 'Depends on', hint: 'must finish first', entries: links.dependencies },
    { key: 'dependents', title: 'Waiting on this', hint: 'waiting on this card', entries: links.dependents },
  ] as const
  return (
    <div
      data-card-links
      data-card-link-count={total}
      className={cn(
        'border-t px-1.5 pb-1 pt-1',
        blocked ? 'border-rose-200 bg-rose-50' : 'border-slate-100 bg-surface',
        className,
      )}
    >
      <p className={cn('flex items-center gap-1 text-micro font-semibold', blocked ? 'text-rose-900' : 'text-slate-800')}>
        <ArrowLeftRight size={12} className={cn('shrink-0', blocked ? 'text-rose-700' : 'text-slate-500')} aria-hidden />
        <span>Links ({total})</span>
      </p>
      <div className="mt-1 space-y-1">
        {groups.map((group) => {
          if (group.entries.length === 0) return null
          const depends = group.key === 'dependencies'
          return (
            <div key={group.key} data-card-link-group={group.key}>
              <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
                <span
                  aria-hidden
                  className={cn(
                    'grid h-4 w-4 shrink-0 place-items-center rounded-full',
                    depends ? 'bg-amber-100 text-amber-800' : 'bg-indigo-100 text-indigo-800',
                  )}
                >
                  {depends ? <ArrowDownLeft size={10} strokeWidth={2.5} /> : <ArrowUpRight size={10} strokeWidth={2.5} />}
                </span>
                <span className={cn('text-micro font-bold uppercase tracking-wide', depends ? 'text-amber-800' : 'text-indigo-800')}>
                  {group.title}
                </span>
                {group.hint && <span className="text-micro text-slate-600">{group.hint}</span>}
              </div>
              <ul className="mt-1 space-y-0.5">
                {group.entries.map((link) => (
                  <DependencyLinkRow
                    key={link.id}
                    link={link}
                    depends={depends}
                    blocked={blocked}
                    onOpen={onOpen}
                    users={users}
                    boards={boards}
                    issueTypes={issueTypes}
                  />
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * The link a card points at elsewhere, as one chip.
 *
 * The label is what a reader scans; the address is what the browser opens. A URL that is not http
 * or https never becomes a chip — `safeExternalUrl` is the same rule the server stored it under.
 */
export function ExternalLinkChip({ item, disabled = false }: { item: Item; disabled?: boolean }) {
  const url = safeExternalUrl(item.externalUrl)
  const label = externalLabelOf(item)
  if (!url || !label) return null
  if (disabled) {
    return (
      <span
        title={label}
        className={cn(
          'flex min-w-0 shrink items-center gap-1 rounded-md bg-surface px-1 text-micro font-semibold text-slate-600 ring-1 ring-slate-200',
          FOOT_CHIP,
        )}
      >
        <Link2 size={11} className="shrink-0" />
        <span className="max-w-[9rem] truncate">{label}</span>
      </span>
    )
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer noopener"
      draggable={false}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      title={`${label} — opens in a new tab`}
      // The chip is as low as the foot's other chips; the `after:` box is what a pointer presses,
      // and it keeps the link a 24px target inside the band's own padding.
      className={cn(
        'relative flex min-w-0 shrink items-center gap-1 rounded-md bg-surface px-1 text-micro font-semibold text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-50',
        'after:absolute after:inset-x-0 after:-inset-y-[3px]',
        FOOT_CHIP,
      )}
    >
      <Link2 size={11} className="shrink-0" />
      <span className="max-w-[9rem] truncate">{label}</span>
    </a>
  )
}

/** The sub-task progress pill, shared by the Full card's body row and an initiative's footer. */
export function ChecklistPill({
  done,
  total,
  pct,
  className,
}: {
  done: number
  total: number
  pct: number
  className?: string
}) {
  return (
    <span
      className={cn(
        'flex shrink-0 items-center gap-1 rounded-md bg-surface px-1 text-micro text-slate-600 ring-1 ring-slate-200',
        className,
      )}
      title={`Sub-tasks: ${done} of ${total} done`}
    >
      <ListChecks size={12} className="shrink-0 text-indigo-600" />
      <span className="font-semibold tabular-nums text-slate-700">
        {done}/{total}
      </span>
      <span className="h-1.5 w-10 overflow-hidden rounded-full bg-slate-200" title={`${pct}% of the sub-tasks done`}>
        <span
          className="motion-progress-seg block h-full rounded-full"
          style={{ width: `${pct}%`, backgroundColor: done === total ? STAGE_STACK.done : STAGE_STACK.inProgress }}
        />
      </span>
    </span>
  )
}

/**
 * The foot of a card: one band at the bottom for the facts a reader acts on.
 *
 * The promise, the link, the checklist, the finished stamp and the people sit there, so the same
 * information is found in the same place on every card, at every detail level. The band is opaque
 * and sits on the card's own surface with a quiet hairline; a blocked card's whole surface and foot
 * take the rose wash, separated by a rose-200 rule.
 */
export function footerSurface(blocked = false): string {
  return blocked ? 'border-rose-200 bg-rose-50' : 'border-slate-100 bg-surface'
}
