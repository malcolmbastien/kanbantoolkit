import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, SlidersHorizontal } from 'lucide-react'
import type { CardFilters } from '@/domain/filters'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'

/** The status filters the secondary bar's quick menu offers beside the full filter drawer. */
const QUICK_FILTERS = [
  { key: 'blocked', label: 'Blocked', hint: 'Explicitly blocked cards' },
  { key: 'overdue', label: 'Overdue', hint: 'Past due date, not done' },
  { key: 'dueSoon', label: 'Due soon', hint: 'Due date within a week, not done' },
  { key: 'lateStart', label: 'Late start', hint: 'Planned start passed, not begun' },
  { key: 'unowned', label: 'Unowned', hint: 'In progress with no owner' },
] as const

type QuickFilterKey = (typeof QUICK_FILTERS)[number]['key']

interface Props {
  /** Design mode closes the drawer controls and the quick menu with them. */
  editMode: boolean
  /** The compact bar keeps the icon alone; the button's accessible name stays Filters. */
  showLabel?: boolean
  iconSize?: number
  /** Lets the board hide its floating active-filter notice while the quick menu covers it. */
  onQuickOpenChange?: (open: boolean) => void
}

/**
 * The Filters control in the board's secondary bar: one split control whose main button opens
 * the filter drawer and whose chevron opens a small quick menu of the common status filters.
 * The menu is a fixed, anchored popover, so the bar's overflow and backdrop never clip it.
 */
export function FiltersControl({ editMode, showLabel = true, iconSize = 12, onQuickOpenChange }: Props) {
  const boardId = useStore((s) => s.boardId)
  const showFilters = useStore((s) => s.showFilters)
  const toggleFilters = useStore((s) => s.toggleFilters)
  const filters = useStore((s) => s.filters)
  const setFilters = useStore((s) => s.setFilters)
  const [quickOpen, setQuickOpen] = useState(false)
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null)
  const chevronRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const closeRef = useRef<(restoreFocus?: boolean) => void>(() => {})
  const quickActive = QUICK_FILTERS.some(({ key }) => filters[key])

  // Hide the board's floating notice while the menu is open, before the browser paints the menu
  // over it; unmounting (for example when the toolbar switches layout) releases the notice too.
  useLayoutEffect(() => {
    onQuickOpenChange?.(quickOpen)
  }, [quickOpen, onQuickOpenChange])
  useEffect(() => () => onQuickOpenChange?.(false), [onQuickOpenChange])

  closeRef.current = (restoreFocus = false) => {
    setQuickOpen(false)
    setPosition(null)
    if (restoreFocus) chevronRef.current?.focus()
  }

  useLayoutEffect(() => {
    if (!quickOpen) return
    const trigger = chevronRef.current?.getBoundingClientRect()
    const menu = menuRef.current
    if (!trigger || !menu) return
    const width = menu.offsetWidth
    const height = menu.offsetHeight
    const margin = 8
    const left = Math.max(margin, Math.min(trigger.right - width, window.innerWidth - width - margin))
    const below = trigger.bottom + 4
    const top = below + height <= window.innerHeight - margin ? below : Math.max(margin, trigger.top - height - 4)
    setPosition((prev) => (prev && prev.top === top && prev.left === left ? prev : { top, left }))
  }, [quickOpen])

  useEffect(() => {
    if (!quickOpen) return
    const away = (event: MouseEvent) => {
      const target = event.target as Node
      if (menuRef.current?.contains(target) || chevronRef.current?.contains(target)) return
      // The secondary bar's Clear filters control clears on click, not on press. Leave the menu
      // up through mousedown so closing it and clearing the filters land together, with no flash
      // of the floating notice between the two.
      if (target instanceof Element && target.closest('[data-filter-clear]')) return
      closeRef.current()
    }
    const clearClick = (event: MouseEvent) => {
      const target = event.target
      if (target instanceof Element && target.closest('[data-filter-clear]')) closeRef.current()
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      closeRef.current(true)
    }
    const onScroll = (event: Event) => {
      if (menuRef.current?.contains(event.target as Node)) return
      closeRef.current()
    }
    const onResize = () => closeRef.current()
    document.addEventListener('mousedown', away)
    document.addEventListener('click', clearClick)
    window.addEventListener('keydown', escape, true)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('mousedown', away)
      document.removeEventListener('click', clearClick)
      window.removeEventListener('keydown', escape, true)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onResize)
    }
  }, [quickOpen])

  useEffect(() => {
    if (!quickOpen || !position) return
    menuRef.current?.querySelector<HTMLElement>('[role="menuitemcheckbox"]')?.focus()
  }, [quickOpen, position])

  useEffect(() => {
    if (editMode || showFilters) closeRef.current()
  }, [editMode, showFilters])

  useEffect(() => {
    closeRef.current()
  }, [boardId])

  const openQuick = () => {
    if (quickOpen) {
      closeRef.current()
      return
    }
    if (showFilters) toggleFilters()
    setQuickOpen(true)
  }

  const toggleQuick = (key: QuickFilterKey, checked: boolean) => {
    const next: Partial<CardFilters> = {}
    next[key] = !checked
    setFilters(next)
  }

  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Tab') {
      event.preventDefault()
      closeRef.current(true)
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    const nodes = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]') ?? [])]
    if (nodes.length === 0) return
    const current = nodes.indexOf(document.activeElement as HTMLElement)
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? nodes.length - 1
          : event.key === 'ArrowDown'
            ? (current + 1) % nodes.length
            : (current - 1 + nodes.length) % nodes.length
    nodes[next]?.focus()
  }

  const controlActive = showFilters || quickOpen || quickActive

  return (
    <div data-filters-control className="flex shrink-0 items-stretch">
      <button
        type="button"
        onClick={() => {
          closeRef.current()
          toggleFilters()
        }}
        data-filters-toggle
        disabled={editMode}
        aria-expanded={showFilters}
        aria-label="Filters"
        title="Narrow the cards on this board"
        className={cn(
          'tap flex h-6 shrink-0 items-center justify-center gap-1 rounded-l-md border border-r-0 px-2 font-medium transition disabled:pointer-events-none disabled:opacity-40',
          showFilters
            ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
            : 'border-slate-200 bg-surface text-slate-600 hover:text-slate-900',
        )}
      >
        <SlidersHorizontal size={iconSize} aria-hidden />
        {showLabel && <span>Filters</span>}
      </button>
      <button
        ref={chevronRef}
        type="button"
        onClick={openQuick}
        data-quick-filters-toggle
        disabled={editMode}
        aria-haspopup="menu"
        aria-expanded={quickOpen}
        aria-controls={quickOpen ? menuId : undefined}
        aria-label="Quick filters"
        title="Quick filters — blocked, overdue, due soon, late start and unowned"
        className={cn(
          'tap flex h-6 w-5 shrink-0 items-center justify-center rounded-r-md border px-1 font-medium transition disabled:pointer-events-none disabled:opacity-40',
          controlActive
            ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
            : 'border-slate-200 bg-surface text-slate-600 hover:text-slate-900',
        )}
      >
        <ChevronDown size={12} aria-hidden className={cn('transition', quickOpen && 'rotate-180')} />
      </button>

      {quickOpen &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            data-quick-filters-menu
            role="menu"
            aria-label="Quick filters"
            onKeyDown={onMenuKeyDown}
            style={position ? { top: position.top, left: position.left } : { top: 0, left: 0, visibility: 'hidden' }}
            className="fixed z-[60] w-52 max-w-[calc(100vw-1rem)] overflow-hidden rounded-lg border border-slate-200 bg-surface py-1 shadow-2xl"
          >
            <p className="px-2.5 pb-0.5 pt-1 text-micro font-semibold uppercase tracking-wide text-slate-500">
              Quick filters
            </p>
            {QUICK_FILTERS.map((item) => {
              const checked = filters[item.key]
              return (
                <button
                  key={item.key}
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={checked}
                  data-quick-filter={item.key}
                  title={item.hint}
                  onClick={() => toggleQuick(item.key, checked)}
                  className={cn(
                    'tap flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta transition',
                    checked ? 'bg-indigo-50 font-medium text-indigo-800' : 'text-slate-700 hover:bg-slate-100',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'grid h-4 w-4 shrink-0 place-items-center rounded border transition',
                      checked ? 'border-indigo-600 bg-solid-indigo-600 text-white' : 'border-slate-300 bg-surface',
                    )}
                  >
                    {checked && <Check size={11} />}
                  </span>
                  <span className="flex-1">{item.label}</span>
                </button>
              )
            })}
          </div>,
          document.body,
        )}
    </div>
  )
}
