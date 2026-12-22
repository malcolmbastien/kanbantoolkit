/**
 * The small, self-contained marks a card wears.
 *
 * These were private functions inside `Card.tsx`, where a 1,700-line file made every change to a
 * footer badge a change to the card's render path. They take plain props and depend on nothing in
 * the card's state, so they live here: the card composes them, and a test or another surface can
 * read the same shape without importing the card (task 270).
 */

import { Check, ClipboardCheck, Link2, Tag as TagIcon, TriangleAlert } from 'lucide-react'
import { externalLabelOf, safeExternalUrl } from '@/domain/externalLink'
import type { CriteriaProgress, CriterionState } from '@/domain/exitCriteria'
import type { InitiativeType, Item, Tag } from '@/domain/types'
import { chipColors, FLAG_BADGE, FLAG_BADGE_SHAPE, softChipColors, tintOn } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { isTypeIconKey } from '@/domain/typeIcons'
import { TypeIcon } from './TypeIcon'
import { PersonAvatar } from './PersonAvatar'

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

/** The accessible sentence for a card's exit-criteria progress, in the same words everywhere. */
export function exitCriteriaLabel(progress: CriteriaProgress): string {
  const remaining = Math.max(0, progress.total - progress.done)
  if (remaining === 0) return `Exit criteria ${progress.done} of ${progress.total} ticked — ready to move on`
  return `Exit criteria ${progress.done} of ${progress.total} ticked — ${remaining} remaining before this card can move forward`
}

/**
 * A card's progress through its cell's exit criteria: the gate a reader needs to see before
 * wondering why a drag bounced. Amber while any criterion is unticked; emerald once all are done.
 * `compact` keeps only the icon and counts where the row is one line; the title and the card's
 * accessible reading carry the words.
 */
export function ExitCriteriaChip({
  progress,
  compact = false,
  className,
}: {
  progress?: CriteriaProgress
  compact?: boolean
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
      {compact ? (
        <span className="font-semibold tabular-nums">
          {progress.done}/{progress.total}
        </span>
      ) : (
        <>
          <span>Exit criteria</span>
          <span className="font-semibold tabular-nums">
            {progress.done}/{progress.total}
          </span>
        </>
      )}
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
    <span className={cn('flex shrink-0 items-center', small ? '-space-x-1' : '-space-x-0.5')}>
      {people.slice(0, 3).map((person) => (
        <PersonAvatar
          key={person.id}
          user={person}
          gone={person.gone}
          small={small}
          className={small ? 'ring-1 ring-surface' : 'h-5 w-5 ring-2 ring-surface'}
        />
      ))}
      {people.length > 3 && (
        <span
          className={cn(
            'grid place-items-center rounded-full bg-slate-200 text-micro font-semibold text-slate-600 ring-surface',
            small ? 'h-4 w-4 ring-1' : 'h-5 w-5 ring-2',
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
export function DoneStamp() {
  return (
    <span
      className={cn('inline-flex shrink-0 select-none items-center gap-1 rounded-full bg-emerald-100 px-2 text-micro font-bold text-emerald-800 ring-1 ring-emerald-200', FOOT_CHIP)}
      title="Everything below this is finished"
    >
      <Check size={11} strokeWidth={3} /> Done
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

/**
 * The initiative's kind, as a band across the top.
 *
 * **A header is drawn only when there is something to put in it.** An initiative wearing no kind
 * has no band — not a band saying "No kind" — because a header for an absence is a header for
 * nothing, and the app says the same thing everywhere else about a label nobody set.
 */
export function KindBand({ kind }: { kind: InitiativeType }) {
  const chip = chipColors(kind.color)
  return (
    <div
      style={{ backgroundColor: chip.background, color: chip.color }}
      className="flex w-full select-none items-center gap-1.5 px-card-pad py-0.5 text-micro font-bold uppercase leading-4 tracking-wide"
      title={`Kind: ${kind.name}`}
      aria-label={`Kind: ${kind.name}`}
    >
      <span className="min-w-0 flex-1 truncate">{kind.name}</span>
    </div>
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
            className="inline-flex shrink-0 select-none items-center gap-1 rounded-full border px-1.5 text-micro font-medium leading-4"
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
      className="mt-px max-w-[48%] shrink-0 select-none truncate rounded-md bg-slate-100 px-1.5 py-px text-micro font-medium leading-4 text-slate-600 ring-1 ring-slate-200"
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
      className={cn('border-t border-slate-200 bg-surface px-card-pad py-1.5', className)}
    >
      <div className="flex items-center gap-1.5 text-micro font-semibold">
        <ClipboardCheck size={12} className={cn('shrink-0', complete ? 'text-emerald-700' : 'text-amber-700')} aria-hidden />
        <span className={complete ? 'text-emerald-800' : 'text-amber-900'}>Exit criteria</span>
        <span
          className={cn(
            'ml-auto rounded px-1.5 py-px tabular-nums ring-1',
            complete ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-amber-50 text-amber-900 ring-amber-200',
          )}
        >
          {progress.done}/{progress.total}
        </span>
      </div>
      <ul className="mt-1 space-y-0.5">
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
                'flex w-full items-start gap-1.5 rounded-md px-1 py-0.5 text-left text-meta leading-snug transition pointer-coarse:min-h-6',
                onToggle ? 'hover:bg-slate-50' : 'cursor-default',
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
          'flex min-w-0 shrink items-center gap-1 rounded-md bg-surface px-1.5 text-micro font-semibold text-slate-500 ring-1 ring-slate-200',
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
        'relative flex min-w-0 shrink items-center gap-1 rounded-md bg-surface px-1.5 text-micro font-semibold text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-50',
        'after:absolute after:inset-x-0 after:-inset-y-[3px]',
        FOOT_CHIP,
      )}
    >
      <Link2 size={11} className="shrink-0" />
      <span className="max-w-[9rem] truncate">{label}</span>
    </a>
  )
}

/**
 * The foot of a card: one band at the bottom for the facts a reader acts on.
 *
 * The promise, the link, the checklist, the finished stamp and the people sit there, so the same
 * information is found in the same place on every card, at every detail level. The band is opaque —
 * the drag layer renders the card's own markup, and a translucent card shows the lane through it
 * the moment it is lifted — and it is one step deeper than the card's own surface, so a blocked
 * card's foot is rose and a done card's is a shade of grey.
 */
export function footerSurface(blocked: boolean, done: boolean): string {
  if (blocked) return 'border-rose-200 bg-rose-100'
  return done ? 'border-slate-200 bg-slate-100' : 'border-slate-200 bg-slate-50'
}
