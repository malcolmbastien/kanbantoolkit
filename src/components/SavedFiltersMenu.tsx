import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { Bookmark, Check, SlidersHorizontal } from 'lucide-react'
import { savedFiltersForBoard, sameFilters, type SavedFilter } from '@/domain/filters'
import { useStore } from '@/store'
import { usePhone } from '@/lib/viewport'
import { cn } from '@/lib/utils'
import { closeThen, Sheet, SheetItem } from './Sheet'

interface MenuPosition {
  left: number
  width: number
  top?: number
  bottom?: number
  maxHeight: number
}

/** The quiet tag a saved filter from before presets were per board wears. */
function sharedChip() {
  return (
    <span
      className="shrink-0 rounded-md bg-slate-100 px-1 text-micro text-slate-600"
      title="Saved before presets were per board, so it shows on every board"
    >
      shared
    </span>
  )
}

/**
 * Quick access to the saved filters that apply to this board, beside the Filters control.
 *
 * The button appears only when the board has at least one preset to apply; the menu switches
 * between them without opening the drawer, while **Manage filters…** opens the drawer for saving
 * and deleting. It is a view of the same saved filters, not a second store.
 */
export function SavedFiltersMenu({
  boardId,
  showLabel,
  disabled = false,
}: {
  boardId: string
  /** Keep the words on a wide bar; narrow bars show the bookmark alone. */
  showLabel: boolean
  disabled?: boolean
}) {
  const savedFilters = useStore((s) => s.savedFilters)
  const filters = useStore((s) => s.filters)
  const applySavedFilter = useStore((s) => s.applySavedFilter)
  const toggleFilters = useStore((s) => s.toggleFilters)
  const phone = usePhone()
  const available = savedFiltersForBoard(savedFilters, boardId)
  const activeId = available.find((s) => sameFilters(s.filters, filters))?.id

  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<MenuPosition>()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const menuOpen = open && available.length > 0 && !disabled

  const close = (refocus = false) => {
    setOpen(false)
    if (refocus) triggerRef.current?.focus()
  }

  useEffect(() => {
    setOpen(false)
  }, [boardId])

  useEffect(() => {
    if (disabled || available.length === 0) setOpen(false)
  }, [disabled, available.length])

  useEffect(() => {
    if (!menuOpen || phone) return
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return
      close()
    }
    const onScroll = (event: Event) => {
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
  }, [menuOpen, phone])

  // Put focus inside the menu on open: the active preset when one matches, otherwise the first.
  useEffect(() => {
    if (!menuOpen || phone) return
    requestAnimationFrame(() => {
      const target =
        panelRef.current?.querySelector<HTMLElement>('[data-saved-filter-active]') ??
        panelRef.current?.querySelector<HTMLElement>('[role^="menuitem"]')
      target?.focus()
    })
  }, [menuOpen, phone])

  const openPanel = () => {
    if (disabled || available.length === 0) return
    if (phone) {
      setOpen(true)
      return
    }
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const width = Math.min(280, window.innerWidth - 16)
    const left = Math.min(Math.max(8, rect.right - width), window.innerWidth - width - 8)
    const roomBelow = window.innerHeight - rect.bottom - 8
    const roomAbove = rect.top - 8
    const wanted = Math.min(300, 44 + available.length * 32 + 40)
    const below = roomBelow >= wanted || roomBelow >= roomAbove
    setPosition(
      below
        ? { left, width, top: rect.bottom + 4, maxHeight: Math.max(120, Math.min(360, roomBelow)) }
        : { left, width, bottom: window.innerHeight - rect.top + 4, maxHeight: Math.max(120, Math.min(360, roomAbove)) },
    )
    setOpen(true)
  }

  const openDrawer = () => {
    if (!useStore.getState().showFilters) toggleFilters()
  }

  const apply = (saved: SavedFilter) => {
    applySavedFilter(saved.id)
    close(true)
  }

  const manage = () => {
    if (phone) {
      closeThen(() => setOpen(false), openDrawer)
      return
    }
    setOpen(false)
    openDrawer()
  }

  const onTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!menuOpen) openPanel()
    } else if (event.key === 'Escape' && menuOpen) {
      event.preventDefault()
      close(true)
    }
  }

  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
      return
    }
    if (event.key === 'Tab') {
      close()
      return
    }
    const items = [...(panelRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])]
    if (items.length === 0) return
    const current = items.indexOf(document.activeElement as HTMLElement)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      items[current < 0 ? 0 : (current + 1) % items.length]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      items[current < 0 ? items.length - 1 : (current - 1 + items.length) % items.length]?.focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      items[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      items[items.length - 1]?.focus()
    }
  }

  if (available.length === 0) return null

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        data-saved-filters-toggle
        aria-label="Saved filters"
        aria-haspopup={phone ? 'dialog' : 'menu'}
        aria-expanded={menuOpen}
        disabled={disabled}
        title={disabled ? 'Finish editing to apply a saved filter' : 'Apply a saved filter'}
        onClick={() => (menuOpen ? close(true) : openPanel())}
        onKeyDown={onTriggerKeyDown}
        className="tap group flex shrink-0 items-center justify-center disabled:pointer-events-none disabled:opacity-40"
      >
        <span
          className={cn(
            'flex h-6 items-center gap-1 rounded-md border px-2 font-medium transition',
            menuOpen ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-surface text-slate-600 hover:text-slate-900',
          )}
        >
          <Bookmark size={13} aria-hidden /> {showLabel && <span>Saved filters</span>}
        </span>
      </button>
      {phone && (
        <Sheet open={menuOpen} onClose={() => close()} title="Saved filters" menu>
          {available.map((saved) => (
            <SheetItem
              key={saved.id}
              label={saved.name}
              trailing={saved.boardId ? undefined : sharedChip()}
              checked={saved.id === activeId}
              onSelect={() => apply(saved)}
            />
          ))}
          <SheetItem
            icon={<SlidersHorizontal size={18} aria-hidden />}
            label="Manage filters…"
            hint="Save and delete presets in the Card filters drawer"
            onSelect={manage}
          />
        </Sheet>
      )}
      {!phone &&
        menuOpen &&
        position &&
        createPortal(
          <div
            ref={panelRef}
            data-saved-filters-menu
            role="menu"
            aria-label="Saved filters"
            onKeyDown={onMenuKeyDown}
            className="fixed z-[60] flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-surface py-1 shadow-xl"
            style={{
              left: position.left,
              width: position.width,
              maxHeight: position.maxHeight,
              ...(position.top !== undefined ? { top: position.top } : { bottom: position.bottom }),
            }}
          >
            <div className="min-h-0 flex-1 overflow-y-auto py-0.5">
              {available.map((saved) => {
                const active = saved.id === activeId
                return (
                  <button
                    key={saved.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    data-saved-filter-menu-item={saved.id}
                    data-saved-filter-active={active ? '' : undefined}
                    onClick={() => apply(saved)}
                    className={cn(
                      'tap flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta transition hover:bg-slate-50',
                      active ? 'font-semibold text-indigo-800' : 'text-slate-700',
                    )}
                  >
                    {active && <Check size={13} aria-hidden className="shrink-0 text-indigo-600" />}
                    <span className="min-w-0 flex-1 truncate">{saved.name}</span>
                    {!saved.boardId && sharedChip()}
                  </button>
                )
              })}
            </div>
            <button
              type="button"
              role="menuitem"
              data-saved-filters-manage
              onClick={manage}
              title="Open Card filters to save or delete presets"
              className="tap flex w-full shrink-0 items-center gap-2 border-t border-slate-100 px-2.5 py-1.5 text-left text-meta font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <SlidersHorizontal size={13} aria-hidden /> Manage filters…
            </button>
          </div>,
          document.body,
        )}
    </>
  )
}
