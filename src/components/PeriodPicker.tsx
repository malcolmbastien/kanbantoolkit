import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import { periodsInOrder } from '@/domain/periods'
import { periodRangeLabel } from '@/lib/periodRange'
import { cn } from '@/lib/utils'
import type { Period } from '@/domain/types'

interface PanelPosition {
  left: number
  width: number
  top?: number
  bottom?: number
}

/**
 * The period picker: a dropdown wide enough to read each period's name above its own window.
 *
 * A native select lays every option out on one line and lets the browser truncate the rest, so a
 * period's name and dates could not both be read at once. This menu draws the name on its first
 * line and the dates on its second, and the trigger repeats that reading for the selected period.
 */
export function PeriodPicker({
  periods,
  value,
  onChange,
  label = 'Period',
  className,
}: {
  periods: Period[]
  value: string
  onChange: (id: string) => void
  label?: string
  className?: string
}) {
  const ordered = periodsInOrder(periods)
  const current = ordered.find((period) => period.id === value) ?? ordered[0]
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(() => Math.max(0, ordered.findIndex((period) => period.id === current?.id)))
  const [position, setPosition] = useState<PanelPosition>()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const openedAt = useRef(0)

  const close = (refocus = false) => {
    setOpen(false)
    if (refocus) triggerRef.current?.focus()
  }

  const openPanel = () => {
    const trigger = triggerRef.current
    if (!trigger || ordered.length === 0) return
    const rect = trigger.getBoundingClientRect()
    const width = Math.min(Math.max(rect.width, 360), window.innerWidth - 16)
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8)
    const room = Math.min(ordered.length * 52 + 12, 340)
    const below = window.innerHeight - rect.bottom
    const above = rect.top
    setPosition(
      below < room && above > below
        ? { left, width, bottom: window.innerHeight - rect.top + 4 }
        : { left, width, top: rect.bottom + 4 },
    )
    setActive(Math.max(0, ordered.findIndex((period) => period.id === current?.id)))
    setOpen(true)
    openedAt.current = Date.now()
  }

  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return
      close()
    }
    const onScroll = (event: Event) => {
      if (Date.now() - openedAt.current < 200) return
      if (panelRef.current?.contains(event.target as Node)) return
      close()
    }
    const onResize = () => close()
    document.addEventListener('mousedown', onDown)
    document.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  if (ordered.length === 0) {
    return (
      <button
        type="button"
        data-period-picker
        disabled
        aria-label={label}
        className={cn(
          'flex min-h-[34px] w-80 max-w-full items-center rounded-md border border-slate-200 bg-surface px-2 py-1 text-left text-body font-medium text-slate-500 opacity-60 pointer-coarse:min-h-11',
          className,
        )}
      >
        No periods yet
      </button>
    )
  }

  const choose = (id: string) => {
    onChange(id)
    close(true)
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) openPanel()
      else setActive((index) => Math.min(index + 1, ordered.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) openPanel()
      else setActive((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (open) {
        const option = ordered[active]
        if (option) choose(option.id)
      } else openPanel()
    } else if (event.key === 'Escape') {
      if (open) {
        event.preventDefault()
        event.stopPropagation()
        close(true)
      }
    } else if (event.key === 'Tab') {
      close()
    }
  }

  const range = current ? periodRangeLabel(current) : undefined

  return (
    <div className={cn('max-w-full', className)}>
      <button
        ref={triggerRef}
        type="button"
        data-period-picker
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? close(true) : openPanel())}
        onKeyDown={onKeyDown}
        className="flex min-h-[34px] w-80 max-w-full items-center gap-2 rounded-md border border-slate-200 bg-surface px-2 py-1 text-left transition hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-violet-300 pointer-coarse:min-h-11"
      >
        <span className="min-w-0 flex-1">
          <span className="sr-only">{label}: </span>
          <span data-period-picker-name className="block whitespace-normal break-words text-body font-semibold leading-tight text-slate-900">
            {current?.name}
          </span>
          <span data-period-picker-range className="block whitespace-normal break-words text-micro font-medium leading-snug text-slate-600">
            {range ?? 'No window set'}
          </span>
        </span>
        <ChevronDown
          size={13}
          aria-hidden
          className={cn('shrink-0 text-slate-400 transition', open && 'rotate-180')}
        />
      </button>

      {open &&
        position &&
        createPortal(
          <div
            ref={panelRef}
            data-period-picker-panel
            role="listbox"
            aria-label={label}
            className="motion-menu fixed z-[60] overflow-hidden rounded-lg border border-slate-200 bg-surface py-1 shadow-xl"
            style={{
              left: position.left,
              width: position.width,
              ...(position.top !== undefined ? { top: position.top } : { bottom: position.bottom }),
            }}
          >
            {ordered.map((period, index) => {
              const optionRange = periodRangeLabel(period)
              const selected = period.id === current?.id
              return (
                <button
                  key={period.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-period-option={period.id}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(period.id)}
                  className={cn(
                    'flex w-full items-start gap-2 px-2.5 py-2 text-left transition',
                    index === active ? 'bg-violet-50' : 'hover:bg-slate-50',
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span data-period-option-name className="block whitespace-normal break-words text-body font-semibold leading-snug text-slate-800">
                      {period.name}
                    </span>
                    <span data-period-option-range className="mt-0.5 block whitespace-normal break-words text-micro font-medium leading-snug text-slate-600">
                      {optionRange ?? 'No window set'}
                    </span>
                  </span>
                  {selected && <Check size={13} aria-hidden className="mt-0.5 shrink-0 text-violet-600" />}
                </button>
              )
            })}
          </div>,
          document.body,
        )}
    </div>
  )
}
