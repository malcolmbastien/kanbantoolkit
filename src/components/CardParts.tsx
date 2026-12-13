/**
 * The small, self-contained marks a card wears.
 *
 * These were private functions inside `Card.tsx`, where a 1,700-line file made every change to a
 * footer badge a change to the card's render path. They take plain props and depend on nothing in
 * the card's state, so they live here: the card composes them, and a test or another surface can
 * read the same shape without importing the card (task 270).
 */

import { Check, Link2, Tag as TagIcon, TriangleAlert } from 'lucide-react'
import { externalLabelOf, safeExternalUrl } from '@/domain/externalLink'
import type { InitiativeType, Item, Tag } from '@/domain/types'
import { chipColors, FLAG_BADGE, FLAG_BADGE_SHAPE, softChipColors, tintOn } from '@/lib/colors'
import { cn } from '@/lib/utils'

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
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-micro font-bold text-emerald-800 ring-1 ring-emerald-200"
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
    <span className={cn(FLAG_BADGE_SHAPE, FLAG_BADGE[tone], 'inline-flex w-fit items-center gap-1')} title={why}>
      <TriangleAlert size={10} className="shrink-0" aria-hidden />
      {label}
    </span>
  )
}

/**
 * The card's own colour, as a narrow strip down its left edge.
 *
 * A mark the team chose, drawn only when there is one. It says nothing about state: the rose rail of
 * a blocked card and the type stripe on the top edge keep their own meaning.
 */
export function ColorStrip({ color }: { color: string | undefined }) {
  if (!color) return null
  return (
    <span
      aria-hidden
      data-card-colour={color}
      className="pointer-events-none absolute inset-y-0 left-0 z-10 w-1"
      style={{ backgroundColor: `#${color}` }}
    />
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
      className="flex w-full items-center gap-1.5 px-2.5 py-1 text-micro font-bold uppercase tracking-wide"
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
            className="inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-px text-micro font-medium"
            style={{ backgroundColor: chip.background, color: chip.color, borderColor: tintOn(t.color, 0.32) }}
            title={`Tag: ${t.name}`}
          >
            <TagIcon size={9} className="shrink-0 opacity-70" aria-hidden />
            {t.name}
          </span>
        )
      })}
      {rest > 0 && (
        <span className="shrink-0 text-micro font-medium text-slate-600" title={tags.map((t) => t.name).join(', ')}>
          +{rest}
        </span>
      )}
    </>
  )
}

/**
 * The link a card points at elsewhere, as one chip.
 *
 * The label is what a reader scans; the address is what the browser opens. A URL that is not http
 * or https never becomes a chip — `safeExternalUrl` is the same rule the server stored it under.
 */
export function ExternalLinkChip({ item }: { item: Item }) {
  const url = safeExternalUrl(item.externalUrl)
  const label = externalLabelOf(item)
  if (!url || !label) return null
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer noopener"
      draggable={false}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      title={`${label} — opens in a new tab`}
      className="flex min-w-0 shrink items-center gap-1 rounded bg-white px-1.5 py-0.5 text-micro font-semibold text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-50"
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
