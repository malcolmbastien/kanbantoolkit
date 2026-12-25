import { useRef, useState, type ReactNode } from 'react'
import { Info } from 'lucide-react'
import { useTapToggle } from '@/lib/useTapToggle'
import { cn } from '@/lib/utils'

type DataAttributes = Record<`data-${string}`, string>

/**
 * A small info control whose explanation opens on hover, focus or a finger's tap.
 *
 * Flow and Planning keep their definitions and chart notes available without giving them a
 * permanent row of screen space: the trigger is one icon (or a short Definitions word), and the
 * note floats above the panel.
 */
export function InfoTip({
  label,
  buttonText,
  children,
  className,
  triggerData,
  tipData,
}: {
  label: string
  buttonText?: string
  children: ReactNode
  className?: string
  triggerData?: DataAttributes
  tipData?: DataAttributes
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number } | null>(null)

  const place = () => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    const width = Math.min(360, window.innerWidth - 16)
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8)
    const below = rect.bottom + 6
    const estimatedHeight = 260
    const flip = below + estimatedHeight > window.innerHeight - 8 && rect.top - estimatedHeight - 8 > 8
    setPos({
      left,
      width,
      ...(flip ? { bottom: window.innerHeight - rect.top + 6 } : { top: below }),
    })
  }
  const tap = useTapToggle(ref, pos !== null, (open) => (open ? place() : setPos(null)))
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
        {...triggerData}
        aria-label={buttonText ? `${buttonText}: ${label}` : label}
        aria-expanded={pos !== null}
        onMouseEnter={show}
        onFocus={show}
        onMouseLeave={hide}
        onBlur={hide}
        onPointerEnter={tap.onPointerEnter}
        onPointerDown={tap.onPointerDown}
        onClick={(event) => {
          event.stopPropagation()
          tap.onClick()
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return
          event.stopPropagation()
          setPos(null)
        }}
        className={cn(
          'tap inline-flex items-center justify-center gap-1 rounded-md text-micro font-medium text-slate-600 outline-none transition hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-indigo-400',
          buttonText ? 'border border-slate-200 bg-surface px-1.5 py-0.5' : 'h-5 w-5',
          className,
        )}
      >
        <Info size={buttonText ? 12 : 13} aria-hidden />
        {buttonText && <span>{buttonText}</span>}
      </button>
      {pos && (
        <div
          role="tooltip"
          data-info-tip={label}
          {...tipData}
          style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }}
          className="fixed z-50 max-h-[min(28rem,calc(100vh-2rem))] overflow-y-auto rounded-lg border border-slate-200 bg-surface p-3 text-meta leading-snug text-slate-700 shadow-xl"
        >
          {children}
        </div>
      )}
    </>
  )
}
