import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Rows3 } from 'lucide-react'
import { Sheet, SheetItem } from './Sheet'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { usePhone } from '@/lib/viewport'
import {
  BOARD_DETAIL_HINT,
  BOARD_DETAIL_LABEL,
  BOARD_DETAIL_LEVELS,
  detailFor,
  nextDetail,
  type BoardDetail,
} from '@/domain/boardDetail'

/**
 * The board's Detail dial: Mini → Summary → Full.
 *
 * It sits in the board's secondary bar with the other board-scoped controls, not in the global
 * top bar: it commands the surface underneath it. Design mode draws Full and disables the dial;
 * the stored choice is untouched and returns when design mode ends.
 */
export function DetailDial({
  boardId,
  editMode,
  className,
}: {
  boardId: string
  editMode: boolean
  className?: string
}) {
  const boardDetail = useStore((s) => s.boardDetail)
  const setBoardDetail = useStore((s) => s.setBoardDetail)
  // Design mode draws Full whatever the choice: a Mini tile has no fields to compare across a
  // split. The stored choice comes back when design mode ends.
  const detail: BoardDetail = editMode ? 'full' : detailFor(boardDetail, boardId)
  const ref = useRef<HTMLDivElement>(null)

  /**
   * A radio group is one stop, and the arrows move the choice inside it; focus follows the choice
   * so a screen reader hears what changed rather than staying on a word no longer selected.
   */
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (editMode) return
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = nextDetail(detail, step)
    setBoardDetail(boardId, next)
    requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>(`[data-detail="${next}"]`)?.focus())
  }

  return (
    <div
      ref={ref}
      data-detail-dial
      role="radiogroup"
      aria-label="Level of detail"
      aria-disabled={editMode || undefined}
      onKeyDown={onKeyDown}
      className={cn('flex shrink-0 items-center gap-1.5', className)}
    >
      <span className="text-micro font-semibold uppercase tracking-wide text-slate-600">Detail</span>
      <div className="flex overflow-hidden rounded-md border border-slate-200 bg-surface">
        {BOARD_DETAIL_LEVELS.map((level) => (
          <button
            key={level}
            type="button"
            role="radio"
            aria-checked={detail === level}
            data-detail={level}
            disabled={editMode}
            tabIndex={detail === level ? 0 : -1}
            title={editMode ? 'Finish editing to change the level' : BOARD_DETAIL_HINT[level]}
            onClick={() => setBoardDetail(boardId, level)}
            className={cn(
              'tap border-r border-slate-200 px-2 py-0.5 text-meta font-medium last:border-r-0',
              detail === level ? 'bg-solid-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
              editMode && 'cursor-not-allowed opacity-60',
            )}
          >
            {BOARD_DETAIL_LABEL[level]}
          </button>
        ))}
      </div>
    </div>
  )
}

interface DetailPanelPosition {
  left: number
  width: number
  top?: number
  bottom?: number
}

/**
 * The compact detail control: one button naming the level. On a phone it opens a sheet from the
 * foot, where a thumb is; on a wide window it opens a small anchored menu beside the button, not a
 * full-width sheet that covers the board. Four segments do not fit a narrow toolbar, but the menu
 * keeps all four levels, their hints and the current tick.
 */
export function DetailButton({
  boardId,
  editMode,
  labelClassName,
}: {
  boardId: string
  editMode: boolean
  /** A container-responsive hook so a wide bar can keep the icon alone when the drawer narrows it. */
  labelClassName?: string
}) {
  const boardDetail = useStore((s) => s.boardDetail)
  const setBoardDetail = useStore((s) => s.setBoardDetail)
  const phone = usePhone()
  const detail: BoardDetail = editMode ? 'full' : detailFor(boardDetail, boardId)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(() => BOARD_DETAIL_LEVELS.indexOf(detail))
  const [position, setPosition] = useState<DetailPanelPosition>()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const label = BOARD_DETAIL_LABEL[detail]

  const close = (refocus = false) => {
    setOpen(false)
    if (refocus) triggerRef.current?.focus()
  }

  const openPanel = () => {
    setActive(BOARD_DETAIL_LEVELS.indexOf(detail))
    if (phone) {
      setOpen(true)
      return
    }
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const width = Math.min(320, window.innerWidth - 16)
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8)
    const room = 250
    const below = window.innerHeight - rect.bottom
    const above = rect.top
    setPosition(
      below < room && above > below
        ? { left, width, bottom: window.innerHeight - rect.top + 4 }
        : { left, width, top: rect.bottom + 4 },
    )
    setOpen(true)
  }

  useEffect(() => {
    if (!open || phone) return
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
  }, [open, phone])

  const choose = (level: BoardDetail) => {
    setBoardDetail(boardId, level)
    close(true)
  }

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (editMode) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) openPanel()
      else {
        const step = event.key === 'ArrowDown' ? 1 : -1
        setActive((index) => (index + step + BOARD_DETAIL_LEVELS.length) % BOARD_DETAIL_LEVELS.length)
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (open) choose(BOARD_DETAIL_LEVELS[active])
      else openPanel()
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      close(true)
    } else if (event.key === 'Tab' && open) {
      close()
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        data-detail-dial
        aria-label={`Detail: ${label}`}
        aria-haspopup={phone ? 'dialog' : 'listbox'}
        aria-expanded={open}
        disabled={editMode}
        title={editMode ? 'Finish editing to change the level' : 'Level of detail'}
        onClick={() => (open ? close(true) : openPanel())}
        onKeyDown={onKeyDown}
        className="tap group flex shrink-0 items-center justify-center disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="flex h-6 items-center gap-1 rounded-md border border-slate-200 bg-surface px-2 text-meta font-medium text-slate-700 transition group-hover:border-slate-300 group-hover:text-slate-900">
          <Rows3 size={14} aria-hidden className="text-slate-500" />
          <span className={labelClassName}>{label}</span>
          <ChevronDown size={12} aria-hidden className={cn('text-slate-500 transition', open && 'rotate-180')} />
        </span>
      </button>
      {phone && (
        <Sheet open={open} onClose={() => close()} title="Detail" menu>
          {BOARD_DETAIL_LEVELS.map((level) => (
            <SheetItem
              key={level}
              label={BOARD_DETAIL_LABEL[level]}
              hint={BOARD_DETAIL_HINT[level]}
              checked={detail === level}
              onSelect={() => {
                setBoardDetail(boardId, level)
                close()
              }}
            />
          ))}
        </Sheet>
      )}
      {!phone &&
        open &&
        position &&
        createPortal(
          <div
            ref={panelRef}
            data-detail-menu
            role="listbox"
            aria-label="Level of detail"
            className="motion-menu fixed z-[60] overflow-hidden rounded-lg border border-slate-200 bg-surface py-1 shadow-xl"
            style={{
              left: position.left,
              width: position.width,
              ...(position.top !== undefined ? { top: position.top } : { bottom: position.bottom }),
            }}
          >
            {BOARD_DETAIL_LEVELS.map((level, index) => (
              <button
                key={level}
                type="button"
                role="option"
                aria-selected={detail === level}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(level)}
                className={cn(
                  'flex w-full items-start gap-2 px-2.5 py-1.5 text-left transition',
                  index === active ? 'bg-slate-100' : 'hover:bg-slate-50',
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-meta font-medium text-slate-800">{BOARD_DETAIL_LABEL[level]}</span>
                  <span className="text-micro leading-snug text-slate-600">{BOARD_DETAIL_HINT[level]}</span>
                </span>
                {detail === level && <Check size={13} aria-hidden className="mt-0.5 shrink-0 text-indigo-600" />}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  )
}
