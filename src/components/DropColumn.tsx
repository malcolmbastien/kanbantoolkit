import { Fragment } from 'react'
import { DropGap } from './DropGap'
import { cn } from '@/lib/utils'

/**
 * A lane's cards, and the gap a lifted card would land in.
 *
 * There is a single insertion point, not a target per card. The pointer resolves to the *gap*
 * the card would land in, and that gap is shown as a placeholder — so "below A" and "above B"
 * are one place and look like one place, and the lane itself never lights up as a second,
 * competing target.
 *
 * The lane is not a drop target of its own: the board owns the drag, and finds the lane by its
 * `data-lane-id`. This only draws what the board decides.
 *
 * The initiatives workflow drops into a cell of its own section, and a cell's initiatives are
 * a rank a person orders — so its drag shows this same gap, and the drop writes the position.
 * The gesture is shared — `useCardLift` — and only where the card lands differs.
 */
export function DropColumn({
  laneId,
  items,
  draggingId,
  draggingIds,
  draggingHeight,
  at,
  refusal = null,
  footer,
  dense = false,
  tight = false,
  contained = false,
}: {
  laneId: string
  /** The cards in this lane, in order. A group labels the section each card belongs under. */
  items: Array<{ id: string; node: React.ReactNode; group?: { key: string; label: string } }>
  /** The card in the air, if any — lifted out, so the lane previews where the drop lands. */
  draggingId?: string | null
  /** The whole group being carried: a selection lifts together, not only the grabbed card. */
  draggingIds?: readonly string[]
  /**
   * The lifted card's height, so the gap is its shape rather than a guess at one. Its width is
   * not needed: a card fills whatever lane it lands in, and the gap does the same.
   */
  draggingHeight?: number | null
  /** The gap currently shown in this lane, if any. */
  at?: number | null
  /** The card in the air would land here, but moving forward out of its cell is blocked by unticked criteria. */
  refusal?: string | null
  footer?: React.ReactNode
  /** Mini detail: the cards are tiles, arranged in a wrapping grid rather than a column. */
  dense?: boolean
  /** Compact detail: one-line cards stacked closer together, with a lower empty floor. */
  tight?: boolean
  /**
   * At Mini on a wide window the column's width comes from its header, not its tiles: size
   * containment keeps the wrapped grid of tiles from pushing the column wider.
   */
  contained?: boolean
}) {
  // The lifted card has left the lane — it is drawn in the air by DragLayer — so the gap is
  // counted among the cards that are left, which is the list a drop lands in. A group drag takes
  // the whole selection out of the lane, because that is what will land as one block.
  const carried = new Set(draggingIds && draggingIds.length > 0 ? draggingIds : draggingId ? [draggingId] : [])
  const remaining = carried.size > 0 ? items.filter((i) => !carried.has(i.id)) : items
  const groupCounts = new Map<string, number>()
  for (const item of remaining) {
    if (!item.group) continue
    groupCounts.set(item.group.key, (groupCounts.get(item.group.key) ?? 0) + 1)
  }
  const seenGroup = { key: undefined as string | undefined }

  // A shadow, not a box: the lifted card is the thing you are holding, so what it leaves
  // behind is the shape it will occupy — recessed, the way a shadow is, and the card's own
  // size, so a tall card does not leave a short shadow.
  const refused = Boolean(refusal)
  const placeholder = <DropGap height={draggingHeight ?? undefined} compact={dense} refusal={refusal ?? undefined} />

  return (
    <div
      data-lane-id={laneId}
      data-drop-refusal={refused ? '' : undefined}
      style={contained ? { contain: 'inline-size' } : undefined}
      className={cn(
        dense
          ? 'flex min-h-cell-floor-mini flex-1 flex-row flex-wrap content-start gap-1 p-1 transition'
          : tight
            ? 'flex min-h-cell-floor-tight flex-1 flex-col gap-card-gap-tight p-1 transition'
            : 'flex min-h-cell-floor flex-1 flex-col gap-card-gap p-1 transition',
        refused && 'cursor-not-allowed',
      )}
    >
      {remaining.map((item, i) => {
        const heading = item.group && item.group.key !== seenGroup.key ? item.group : undefined
        if (item.group) seenGroup.key = item.group.key
        else seenGroup.key = undefined
        return (
          <Fragment key={item.id}>
            {heading && (
              <div
                data-card-group={heading.key}
                className="flex w-full items-center gap-1.5 px-1 pt-1 text-micro font-semibold uppercase tracking-wide text-slate-500 first:pt-0"
              >
                <span className="min-w-0 truncate">{heading.label}</span>
                <span className="rounded-full bg-slate-100 px-1.5 py-px text-micro tabular-nums text-slate-600">
                  {groupCounts.get(heading.key) ?? 0}
                </span>
              </div>
            )}
            {at === i ? placeholder : null}
            {item.node}
          </Fragment>
        )
      })}
      {typeof at === 'number' && at >= remaining.length ? placeholder : null}
      {footer}
    </div>
  )
}
