import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, CornerLeftUp, Search, Target, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ParentOption {
  /** `objective:<id>` or `initiative:<id>`. */
  value: string
  kind: 'objective' | 'initiative'
  title: string
  /** The reading that tells what it is: Objective · period · board, or Initiative · category · board. */
  meta: string
  disabled?: boolean
  disabledReason?: string
}

interface PanelPosition {
  left: number
  width: number
  top?: number
  bottom?: number
}

/**
 * The parent selector: a searchable dropdown over both objectives and initiatives, with what
 * each choice is and where it lives. It replaces the old two-step native select and the separate
 * objective picker.
 */
export function ParentPicker({
  value,
  options,
  onChange,
  className,
}: {
  value: string | null
  options: ParentOption[]
  onChange: (value: string | null) => void
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [position, setPosition] = useState<PanelPosition>()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const openedAt = useRef(0)
  const listId = useId()

  const current = value ? options.find((option) => option.value === value) : undefined
  const needle = query.trim().toLowerCase()
  const filtered = needle
    ? options.filter((option) => `${option.title} ${option.meta}`.toLowerCase().includes(needle))
    : options
  const objectives = filtered.filter((option) => option.kind === 'objective')
  const initiatives = filtered.filter((option) => option.kind === 'initiative')
  const rows = filtered
  const currentRow = rows.length === 0 ? -1 : Math.min(active, rows.length - 1)

  const close = (refocus = false) => {
    setOpen(false)
    setQuery('')
    if (refocus) triggerRef.current?.focus()
  }

  const openPanel = () => {
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const width = Math.min(380, window.innerWidth - 16)
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8)
    const room = 360
    const below = window.innerHeight - rect.bottom
    const above = rect.top
    setPosition(
      below < room && above > below
        ? { left, width, bottom: window.innerHeight - rect.top + 6 }
        : { left, width, top: rect.bottom + 6 },
    )
    setQuery('')
    setActive(Math.max(0, options.findIndex((option) => !option.disabled)))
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
      const target = event.target
      if (!(target instanceof Node)) return
      let node: Node | null = triggerRef.current
      while (node) {
        if (node === target) {
          close()
          return
        }
        node = node.parentNode
      }
    }
    const onResize = () => close()
    document.addEventListener('mousedown', onDown)
    document.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onResize)
    const focus = requestAnimationFrame(() => inputRef.current?.focus())
    return () => {
      cancelAnimationFrame(focus)
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  const choose = (next: string | null) => {
    onChange(next)
    close()
  }

  const moveActive = (step: number) => {
    if (rows.length === 0) return
    let index = currentRow
    for (let tries = 0; tries < rows.length; tries++) {
      index = (index + step + rows.length) % rows.length
      if (!rows[index]?.disabled) {
        setActive(index)
        return
      }
    }
  }

  const onSearchKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveActive(1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveActive(-1)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const option = rows[currentRow]
      if (option && !option.disabled) choose(option.value)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close(true)
    } else if (event.key === 'Tab') {
      close(true)
    }
  }

  const optionButton = (option: ParentOption) => {
    const selected = value === option.value
    const index = rows.indexOf(option)
    return (
      <button
        key={option.value}
        id={`${listId}-${option.value}`}
        type="button"
        role="option"
        aria-selected={selected}
        aria-disabled={option.disabled || undefined}
        disabled={option.disabled}
        tabIndex={-1}
        data-parent-option={option.value}
        onMouseEnter={() => {
          if (!option.disabled) setActive(index)
        }}
        onClick={() => {
          if (!option.disabled) choose(option.value)
        }}
        className={cn(
          'flex w-full items-start gap-2 px-2.5 py-1.5 text-left transition',
          option.disabled
            ? 'cursor-not-allowed opacity-55'
            : index === currentRow
              ? 'bg-indigo-50'
              : 'hover:bg-slate-100',
        )}
      >
        {option.kind === 'objective' ? (
          <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-indigo-50 text-indigo-600">
            <Target size={13} aria-hidden />
          </span>
        ) : (
          <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-500">
            <CornerLeftUp size={13} aria-hidden />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-meta font-medium text-slate-800">{option.title}</span>
          <span className="mt-0.5 block truncate text-micro text-slate-600">{option.meta}</span>
          {option.disabled && option.disabledReason && (
            <span className="mt-0.5 block text-micro leading-snug text-amber-700">{option.disabledReason}</span>
          )}
        </span>
        {selected && <Check size={13} className="mt-1 shrink-0 text-indigo-600" aria-hidden />}
      </button>
    )
  }

  const group = (label: string, items: ParentOption[]) =>
    items.length > 0 ? (
      <div key={label} role="group" aria-label={label}>
        <p className="px-2.5 pb-0.5 pt-2 text-micro font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        {items.map(optionButton)}
      </div>
    ) : null

  return (
    <div className={cn('relative', className)}>
      <button
        ref={triggerRef}
        type="button"
        data-parent-picker
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? close(true) : openPanel())}
        className="flex min-h-[34px] w-full items-center gap-1.5 rounded-lg border border-slate-200 bg-surface px-2 py-1.5 text-left text-meta transition hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400 pointer-coarse:min-h-11"
      >
        {current ? (
          <>
            <span className="sr-only">Parent: </span>
            {current.kind === 'objective' ? (
              <Target size={13} className="shrink-0 text-indigo-600" aria-hidden />
            ) : (
              <CornerLeftUp size={13} className="shrink-0 text-slate-400" aria-hidden />
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-slate-800">{current.title}</span>
              <span className="block truncate text-micro text-slate-600">{current.meta}</span>
            </span>
          </>
        ) : (
          <span className="min-w-0 flex-1 text-slate-500">Choose a parent</span>
        )}
        <ChevronDown size={12} className={cn('ml-auto shrink-0 text-slate-400 transition', open && 'rotate-180')} aria-hidden />
      </button>

      {open &&
        position &&
        createPortal(
          <div
            ref={panelRef}
            data-parent-picker-panel
            className="motion-menu fixed z-[60] overflow-hidden rounded-lg border border-slate-200 bg-surface shadow-xl"
            style={{
              left: position.left,
              width: position.width,
              ...(position.top !== undefined ? { top: position.top } : { bottom: position.bottom }),
            }}
          >
            <div className="flex items-center gap-1.5 border-b border-slate-100 px-2.5 py-2">
              <Search size={13} className="shrink-0 text-slate-400" aria-hidden />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => {
                  const next = event.target.value
                  setQuery(next)
                  const term = next.trim().toLowerCase()
                  const nextRows = term
                    ? options.filter((option) => `${option.title} ${option.meta}`.toLowerCase().includes(term))
                    : options
                  setActive(Math.max(0, nextRows.findIndex((option) => !option.disabled)))
                }}
                onKeyDown={onSearchKeyDown}
                placeholder="Search initiatives and objectives…"
                aria-label="Search parents"
                role="combobox"
                aria-expanded
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={currentRow >= 0 ? `${listId}-${rows[currentRow].value}` : undefined}
                className="min-w-0 flex-1 bg-transparent text-meta text-slate-700 placeholder:text-slate-400 outline-none"
              />
            </div>
            <div id={listId} role="listbox" aria-label="Choose a parent" className="max-h-80 overflow-y-auto py-1">
              {!needle && (
                <button
                  type="button"
                  role="option"
                  aria-selected={!value}
                  data-parent-option="none"
                  onClick={() => choose(null)}
                  className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta text-slate-600 transition hover:bg-slate-100"
                >
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-400">
                    <X size={12} aria-hidden />
                  </span>
                  <span className="flex-1">No parent</span>
                  {!value && <Check size={13} className="shrink-0 text-indigo-600" aria-hidden />}
                </button>
              )}
              {filtered.length === 0 ? (
                <p className="px-3 py-2 text-meta text-slate-600">No initiative or objective matches.</p>
              ) : (
                <>
                  {group('Objectives', objectives)}
                  {group('Initiatives', initiatives)}
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
