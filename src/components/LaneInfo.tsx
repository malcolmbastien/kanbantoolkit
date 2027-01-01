import { useRef, useState } from 'react'
import { Info } from 'lucide-react'
import { useTapToggle } from '@/lib/useTapToggle'
import type { ExitCriterion } from '@/domain/types'
import { cn } from '@/lib/utils'

/**
 * A lane's info, revealed by hovering (or focusing) the info icon in the lane header: its policy
 * and, below it, the exit criteria the cell lists. Positioned `fixed` so the lane's rounded
 * clipping can't cut it off.
 */
export function LaneInfo({
  policy,
  criteria = [],
  tone,
}: {
  policy?: string
  criteria?: ExitCriterion[]
  /** The header's control ink, or the stage's offset shade for the lane's column. */
  tone?: string
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null)

  const place = () => {
    const r = ref.current?.getBoundingClientRect()
    if (r) setPos({ top: r.bottom + 4, right: Math.max(8, window.innerWidth - r.right) })
  }
  const tap = useTapToggle(ref, pos !== null, (open) => (open ? place() : setPos(null)))
  // Hover and focus are a mouse's and a keyboard's; while a finger is in charge the tap decides.
  const show = () => {
    if (!tap.byTouch()) place()
  }
  const hide = () => {
    if (!tap.byTouch()) setPos(null)
  }

  return (
    <>
      <button
        ref={ref}
        type="button"
        onMouseEnter={show}
        onFocus={show}
        onMouseLeave={hide}
        onBlur={hide}
        onPointerEnter={tap.onPointerEnter}
        onPointerDown={tap.onPointerDown}
        onClick={(e) => {
          e.stopPropagation()
          tap.onClick()
        }}
        className={cn(
          'tap grid h-6 w-6 shrink-0 place-items-center rounded-md transition',
          tone ?? 'text-slate-600 hover:bg-slate-200 hover:text-slate-800',
        )}
        title="Lane info"
        aria-label="Lane info"
      >
        <Info size={15} strokeWidth={2.25} />
      </button>
      {pos && (
        <div
          role="tooltip"
          style={{ top: pos.top, right: pos.right }}
          className="motion-menu fixed z-50 max-h-[min(24rem,calc(100vh-4rem))] w-64 overflow-y-auto rounded-md border border-slate-200 bg-surface px-2.5 py-2 text-meta leading-relaxed text-slate-700 shadow-xl"
        >
          {policy && (
            <div data-lane-info-section="policy">
              <div className="mb-0.5 text-micro font-bold uppercase tracking-wide text-slate-600">Policy</div>
              <p className="whitespace-pre-wrap">{policy}</p>
            </div>
          )}
          {criteria.length > 0 && (
            <div data-lane-info-section="exit-criteria" className={cn(policy && 'mt-2 border-t border-slate-200 pt-2')}>
              <div className="mb-0.5 text-micro font-bold uppercase tracking-wide text-slate-600">Exit criteria</div>
              <ul className="list-disc space-y-0.5 pl-4">
                {criteria.map((criterion) => (
                  <li key={criterion.id} className="whitespace-pre-wrap break-words">
                    {criterion.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </>
  )
}
