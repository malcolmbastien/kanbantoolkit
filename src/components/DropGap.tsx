import { Ban } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * The recessed shape a lift leaves behind.
 *
 * Full width, because that is what a card is: a card fills its lane. The gap used to carry the
 * *dragged* card's own width, which was right only while the pointer stayed in the lane it came
 * from — columns are sized by what is in them, so the moment a drag crossed into a narrower or a
 * wider column the shadow was the wrong shape for the place it was offering.
 *
 * The height is still the card's own, and that is the measurement the gap is really about: an
 * initiative carrying a parent label and a blocked row is taller than a plain card, and a card
 * wearing a checklist is taller still.
 *
 * Both surfaces draw it — the cards workflow's lanes and the initiatives workflow's cells — so
 * there is one answer to what a lift leaves behind, rather than two that can drift apart.
 */
export function DropGap({
  height,
  compact = false,
  refusal,
}: {
  height?: number
  compact?: boolean
  /** The refusal shown while the pointer is over this place: the move is known to be blocked. */
  refusal?: string
}) {
  if (compact) {
    // The Mini level's shadow is a tile, because the thing that will land there is a tile.
    return (
      <div
        data-drop-placeholder
        data-drop-blocked={refusal ? '' : undefined}
        title={refusal}
        role={refusal ? 'img' : undefined}
        aria-label={refusal ? `Move blocked: ${refusal}` : undefined}
        className={cn(
          'grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 border-dashed',
          refusal ? 'border-rose-500 bg-rose-50 text-rose-700' : 'border-indigo-400 bg-indigo-50',
        )}
      >
        {refusal && <Ban size={12} strokeWidth={2.5} aria-hidden />}
      </div>
    )
  }
  if (refusal) {
    return (
      <div
        data-drop-placeholder
        data-drop-blocked
        title={refusal}
        className="flex w-full shrink-0 items-center overflow-hidden rounded-md border-2 border-dashed border-rose-400 bg-rose-50 text-rose-800 shadow-[inset_0_2px_6px_rgba(244,63,94,0.10)]"
        style={height === undefined ? { minHeight: 48 } : { height }}
      >
        <div className="flex min-w-0 items-center gap-1.5 px-2">
          <Ban size={15} strokeWidth={2.5} className="shrink-0 text-rose-600" aria-hidden />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-meta font-semibold leading-snug">Exit criteria open</span>
            <span className="truncate text-micro font-medium leading-snug text-rose-700">{refusal}</span>
          </span>
        </div>
      </div>
    )
  }
  return (
    <div
      data-drop-placeholder
      className={cn(
        'w-full shrink-0 rounded-md bg-slate-900/[0.08] shadow-[inset_0_2px_6px_rgba(15,23,42,0.12)] ring-1 ring-inset ring-slate-900/10',
        // The lift always knows the card's height; this is only so the shape stays sane if a
        // measurement ever goes missing.
        height === undefined && 'min-h-cell-floor',
      )}
      style={height === undefined ? undefined : { height }}
    />
  )
}
