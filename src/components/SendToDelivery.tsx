import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight } from 'lucide-react'
import { commitTargets } from '@/domain/commit'
import { useStore } from '@/store'

export interface SendOption {
  id: string
  title: string
}

/**
 * The Ready to commit column's hand-off action: sends one of its options into a delivery flow.
 * One option goes straight to the destination picker (or commits when the board has one target);
 * several offer a short menu on the button itself.
 */
export function SendToDelivery({ boardId, options }: { boardId: string; options: readonly SendOption[] }) {
  const commitOption = useStore((s) => s.commitOption)
  const openCommitPicker = useStore((s) => s.openCommitPicker)
  const boards = useStore((s) => s.boards)
  const flows = useStore((s) => s.flows)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [menu, setMenu] = useState<{ left: number; top: number; width: number } | null>(null)

  useEffect(() => {
    if (!menu) return
    const close = () => setMenu(null)
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return
      close()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      close()
      buttonRef.current?.focus()
    }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [menu])

  const send = (itemId: string) => {
    setMenu(null)
    const targets = commitTargets(flows, boards.find((entry) => entry.id === boardId))
    if (targets.length === 1) commitOption(itemId, boardId, targets[0].id)
    else openCommitPicker(itemId, boardId)
  }

  const openMenu = () => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (!rect) return
    const width = Math.min(288, window.innerWidth - 16)
    const height = Math.min(240, 38 + options.length * 34)
    const left = Math.max(8, Math.min(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - 8))
    const top = rect.bottom + 6 + height <= window.innerHeight - 8 ? rect.bottom + 6 : Math.max(8, rect.top - height - 6)
    setMenu({ left, top, width })
  }

  const disabled = options.length === 0

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        data-send-to-delivery=""
        disabled={disabled}
        aria-haspopup={options.length > 1 ? 'menu' : undefined}
        aria-expanded={options.length > 1 ? Boolean(menu) : undefined}
        title={disabled ? 'Move an option into Ready to commit before sending it to Delivery' : 'Send an option to a delivery flow'}
        onClick={() => {
          if (options.length === 1) send(options[0].id)
          else if (menu) setMenu(null)
          else openMenu()
        }}
        className="tap mx-auto mt-1 flex min-h-[32px] w-fit items-center justify-center gap-1.5 rounded-lg border border-indigo-300 bg-surface px-3 text-meta font-semibold text-indigo-800 transition hover:border-indigo-400 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-45 pointer-coarse:min-h-[44px]"
      >
        Send to Delivery <ArrowRight size={14} aria-hidden />
      </button>
      {menu &&
        options.length > 1 &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label="Send an option to Delivery"
            data-send-to-delivery-menu=""
            style={{ left: menu.left, top: menu.top, width: menu.width }}
            className="fixed z-50 max-h-60 max-w-[calc(100vw-16px)] overflow-y-auto rounded-lg border border-slate-200 bg-surface p-1 text-slate-800 shadow-xl"
          >
            <p className="px-2 py-1 text-micro font-semibold uppercase tracking-wide text-slate-500">Send which option?</p>
            {options.map((option) => (
              <button
                key={option.id}
                type="button"
                role="menuitem"
                onClick={() => send(option.id)}
                className="tap flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-meta text-slate-800 transition hover:bg-indigo-50"
              >
                <span className="min-w-0 flex-1 truncate">{option.title}</span>
                <ArrowRight size={13} aria-hidden className="shrink-0 text-indigo-600" />
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  )
}
