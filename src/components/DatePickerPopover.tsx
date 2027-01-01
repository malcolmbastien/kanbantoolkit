import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useDialogFocus } from '@/lib/useDialogFocus'

/** The panel's own size, so it can be kept inside the window it opens in. */
const WIDTH = 264
const HEIGHT = 296

interface AnchorRect {
  left: number
  right: number
  top: number
  bottom: number
}

const pad = (n: number) => String(n).padStart(2, '0')
const isoOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const parseIso = (iso: string | undefined): Date | undefined => {
  if (!iso) return undefined
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return undefined
  return new Date(y, m - 1, d)
}

/**
 * A one-month calendar, rendered by the app so it can promise what a native picker cannot:
 * that it stays inside the viewport wherever the button that opened it sits.
 *
 * The native picker's popup is anchored by the browser to the input's rect and is not clamped —
 * from a 24px icon button in the drawer's bottom-right corner it renders mostly off-screen.
 * This panel instead follows the swatch panels' placement grammar: fixed, right-aligned to the
 * trigger, clamped into the window and flipped above when below would overflow. Dismissal is
 * theirs too — outside press, scroll and resize close it, Escape is heard in the capture phase
 * (and stopped, so the drawer behind it survives) and returns focus to the trigger.
 */
export function DatePickerPopover({
  anchor,
  value,
  label,
  triggerRef,
  onPick,
  onClose,
}: {
  /** The trigger's rect, as captured when it was pressed. */
  anchor: AnchorRect
  /** The current day as `YYYY-MM-DD`, when one is set. */
  value: string | undefined
  /** What the picker is for, as the panel's own name. */
  label: string
  /**
   * The button that opened it. A press on it is the toggle that closes the panel (the
   * caller's click handler owns that), so it is excluded from the outside-press dismissal —
   * otherwise the press would close here and the following click reopen.
   */
  triggerRef?: RefObject<HTMLButtonElement | null>
  /** Choose a day, or clear it with `undefined`. The caller closes by unmounting. */
  onPick: (iso: string | undefined) => void
  /** Dismiss without choosing (Escape, outside press, scroll, resize). */
  onClose: () => void
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const today = useMemo(() => new Date(), [])
  const initial = parseIso(value) ?? today
  const [view, setView] = useState({ year: initial.getFullYear(), month: initial.getMonth() })

  const at = useMemo(() => {
    const left = Math.min(Math.max(8, anchor.right - WIDTH), window.innerWidth - WIDTH - 8)
    const below = anchor.bottom + 4
    const top = below + HEIGHT > window.innerHeight - 8 ? Math.max(8, anchor.top - HEIGHT - 4) : below
    return { left, top }
  }, [anchor])

  // The shared dialog trap owns Escape and the caret: Tab cycles inside the panel, Escape
  // closes only this surface, and closing returns focus to the button that opened it.
  useDialogFocus(panelRef, onClose, true, '[data-picker-initial]')

  useEffect(() => {
    const away = (event: MouseEvent) => {
      if (panelRef.current?.contains(event.target as Node) || triggerRef?.current?.contains(event.target as Node)) return
      onClose()
    }
    // No scroll listener, unlike the swatch panels: this panel is clamped into the viewport
    // wherever the trigger sits, so scrolling the drawer underneath it detaches nothing —
    // and the scroll that brought the entry into view must not read as a dismissal.
    const close = () => onClose()
    document.addEventListener('mousedown', away)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('mousedown', away)
      window.removeEventListener('resize', close)
    }
  }, [onClose])

  const pick = (iso: string | undefined) => {
    onPick(iso)
    onClose()
  }

  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate()
  const firstWeekday = new Date(view.year, view.month, 1).getDay()
  const todayIso = isoOf(today)
  const initialIso = (() => {
    const chosen = parseIso(value)
    if (chosen && chosen.getFullYear() === view.year && chosen.getMonth() === view.month) return value
    return today.getFullYear() === view.year && today.getMonth() === view.month ? todayIso : null
  })()
  const move = (delta: number) => {
    const next = new Date(view.year, view.month + delta, 1)
    setView({ year: next.getFullYear(), month: next.getMonth() })
  }

  const dayButton = (day: number) => {
    const date = new Date(view.year, view.month, day)
    const iso = isoOf(date)
    const chosen = iso === value
    return (
      <button
        key={iso}
        type="button"
        data-picker-initial={iso === initialIso ? '' : undefined}
        aria-label={date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
        aria-pressed={chosen}
        onClick={() => pick(iso)}
        className={cn(
          'grid h-8 place-items-center rounded-full text-meta transition focus-visible:outline-2 focus-visible:outline-indigo-500',
          chosen
            ? 'bg-solid-indigo-600 font-semibold text-white'
            : 'text-slate-700 hover:bg-slate-100',
          !chosen && iso === todayIso && 'ring-1 ring-inset ring-indigo-400',
        )}
      >
        {day}
      </button>
    )
  }

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      style={{ left: at.left, top: at.top, width: WIDTH }}
      className="motion-menu fixed z-[60] rounded-lg border border-slate-300 bg-surface p-3 shadow-xl"
    >
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => move(-1)}
          className="grid h-7 w-7 place-items-center rounded text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <ChevronLeft size={15} />
        </button>
        <span className="text-meta font-semibold text-slate-800">
          {new Date(view.year, view.month, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
        </span>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => move(1)}
          className="grid h-7 w-7 place-items-center rounded text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <ChevronRight size={15} />
        </button>
      </div>

      <div className="mt-2 grid grid-cols-7 text-center text-micro font-semibold uppercase tracking-wide text-slate-400" aria-hidden>
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-0.5">
        {Array.from({ length: firstWeekday }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => dayButton(i + 1))}
      </div>

      <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
        <button
          type="button"
          disabled={!value}
          onClick={() => pick(undefined)}
          className="rounded px-1.5 py-1 text-meta font-medium text-rose-600 transition hover:bg-rose-50 disabled:pointer-events-none disabled:opacity-40"
        >
          Clear date
        </button>
        <button
          type="button"
          onClick={() => pick(todayIso)}
          className="rounded px-1.5 py-1 text-meta font-medium text-slate-600 transition hover:bg-slate-100"
        >
          Today
        </button>
      </div>
    </div>
  )
}
