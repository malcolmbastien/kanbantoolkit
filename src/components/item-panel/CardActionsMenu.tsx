import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react'
import { cn } from '@/lib/utils'

export interface CardAction {
  key: string
  label: string
  icon: ReactNode
  onSelect: () => void
  title?: string
  disabled?: boolean
  danger?: boolean
  warning?: boolean
}

/**
 * The card drawer's More menu: a small pop-up anchored to its trigger rather than an expanding
 * section inside the header. Opening it never moves the panel beneath it.
 */
export function CardActionsMenu({
  anchorRef,
  open,
  onClose,
  actions,
  note,
}: {
  anchorRef: RefObject<HTMLButtonElement | null>
  open: boolean
  onClose: () => void
  actions: CardAction[]
  /** Why an omitted or disabled action is unavailable, said in words. */
  note?: string
}) {
  const menuRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useLayoutEffect(() => {
    if (!open) return
    const trigger = anchorRef.current?.getBoundingClientRect()
    const menu = menuRef.current
    if (!trigger || !menu) return
    const width = menu.offsetWidth
    const height = menu.offsetHeight
    const margin = 8
    const left = Math.max(margin, Math.min(trigger.right - width, window.innerWidth - width - margin))
    const below = trigger.bottom + 4
    const top = below + height <= window.innerHeight - margin ? below : Math.max(margin, trigger.top - height - 4)
    setPos((prev) => (prev && prev.top === top && prev.left === left ? prev : { top, left }))
  })

  useEffect(() => {
    if (!open) return
    const close = (restoreFocus = false) => {
      closeRef.current()
      setPos(null)
      if (restoreFocus) anchorRef.current?.focus()
    }
    const away = (event: MouseEvent) => {
      const target = event.target as Node
      if (menuRef.current?.contains(target) || anchorRef.current?.contains(target)) return
      close()
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      // The menu's Escape, not the drawer's: heard in the capture phase and stopped.
      event.preventDefault()
      event.stopPropagation()
      close(true)
    }
    const onScroll = (event: Event) => {
      if (menuRef.current?.contains(event.target as Node)) return
      close()
    }
    const onResize = () => close()
    document.addEventListener('mousedown', away)
    window.addEventListener('keydown', escape, true)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('mousedown', away)
      window.removeEventListener('keydown', escape, true)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onResize)
    }
  }, [anchorRef, open])

  useEffect(() => {
    if (!open || !pos) return
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus()
  }, [open, pos])

  if (!open) return null

  const close = (restoreFocus = false) => {
    onClose()
    setPos(null)
    if (restoreFocus) anchorRef.current?.focus()
  }

  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Tab') {
      event.preventDefault()
      close(true)
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    const nodes = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [])]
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

  return (
    <div
      ref={menuRef}
      data-item-more-menu
      role="menu"
      aria-label="Card actions"
      onKeyDown={onMenuKeyDown}
      style={pos ? { top: pos.top, left: pos.left } : { top: 0, left: 0, visibility: 'hidden' }}
      className="fixed z-50 w-44 max-w-[calc(100vw-1rem)] overflow-hidden rounded-lg border border-slate-200 bg-surface py-1 shadow-2xl"
    >
      {actions.map((action) => (
        <button
          key={action.key}
          type="button"
          role="menuitem"
          disabled={action.disabled}
          title={action.title}
          onClick={() => {
            close(true)
            action.onSelect()
          }}
          className={cn(
            'tap flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-meta transition',
            action.disabled
              ? 'cursor-not-allowed text-slate-400'
              : action.danger
                ? 'text-rose-600 hover:bg-rose-50'
                : action.warning
                  ? 'text-amber-800 hover:bg-amber-50'
                  : 'text-slate-700 hover:bg-slate-100',
          )}
        >
          <span className="shrink-0">{action.icon}</span>
          {action.label}
        </button>
      ))}
      {note && (
        <p className="mt-1 border-t border-slate-100 px-2.5 pb-0.5 pt-1.5 text-micro leading-snug text-slate-500">
          {note}
        </p>
      )}
    </div>
  )
}
