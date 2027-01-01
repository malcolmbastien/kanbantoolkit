import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  BetweenHorizontalStart,
  BetweenVerticalStart,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Columns3,
  CopyPlus,
  LayoutPanelTop,
  Plus,
  Rows3,
  Settings,
  Trash2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { SplitOrientation } from '@/domain/types'

/**
 * The lane-editing controls, shared by both workflows and the template editor.
 *
 * They used to be two implementations with two icon sets — the cards workflow on glyphs and the
 * initiatives workflow on different ones — so the same action looked like two different actions
 * depending on which workflow you happened to be editing. One component, one pair of controls.
 *
 * The pair is joined rather than separate: these are one toolbar over one lane, and a row of
 * individually-boxed buttons reads as a row of unrelated things.
 */
export function CtlGroup({ children }: { children: React.ReactNode }) {
  return (
    <div data-lane-controls className="flex items-center overflow-hidden rounded-md bg-slate-200 ring-1 ring-slate-300/70">
      {children}
    </div>
  )
}

export function LaneCtl({
  children,
  onClick,
  title,
  active,
  disabled,
  btnRef,
  menuExpanded,
}: {
  children: React.ReactNode
  onClick: () => void
  title: string
  active?: boolean
  disabled?: boolean
  btnRef?: React.Ref<HTMLButtonElement>
  /** Set on a menu trigger so the button says its menu state and that it controls one. */
  menuExpanded?: boolean
}) {
  return (
    <button
      type="button"
      ref={btnRef}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      {...(menuExpanded !== undefined ? { 'aria-haspopup': 'menu' as const, 'aria-expanded': menuExpanded } : {})}
      className={cn(
        'grid h-5 w-5 place-items-center transition',
        disabled
          ? 'cursor-not-allowed text-slate-400'
          : active
            ? 'bg-solid-indigo-600 text-white'
            : 'text-slate-600 hover:bg-slate-300 hover:text-slate-900',
      )}
    >
      {children}
    </button>
  )
}

interface LayoutAction {
  key: string
  label: string
  icon: React.ReactNode
  onClick: () => void
  disabled?: boolean
  /** Shown on hover, and the reason a disabled action cannot be pressed. */
  title?: string
  dividerBefore?: boolean
  /** A destructive action: rose ink and hover ground. */
  danger?: boolean
}

function LayoutOption({ action, onChoose }: { action: LayoutAction; onChoose: () => void }) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={action.disabled}
      title={action.title}
      onClick={onChoose}
      className={cn(
        'tap flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-meta transition',
        action.disabled
          ? action.danger
            ? 'cursor-not-allowed text-rose-400'
            : 'cursor-not-allowed text-slate-400'
          : action.danger
            ? 'text-rose-700 hover:bg-rose-50 hover:text-rose-800'
            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900',
      )}
    >
      <span
        className={cn(
          'grid h-3.5 w-3.5 shrink-0 place-items-center',
          action.disabled
            ? action.danger
              ? 'text-rose-300'
              : 'text-slate-300'
            : action.danger
              ? 'text-rose-600'
              : 'text-slate-500',
        )}
      >
        {action.icon}
      </span>
      <span className="min-w-0 flex-1 truncate">{action.label}</span>
    </button>
  )
}

/**
 * The lane's two controls in Edit layout, in order:
 *
 * - **Layout options** opens a menu holding every structural action the lane allows.
 * - **Column properties** opens the settings popover for the lane's own fields.
 *
 * The cards flow, the initiatives flow and the template editor all render this component, so the
 * controls and the rules they follow cannot drift between surfaces.
 */
export function LaneEditControls({
  isLeafCell,
  top,
  orientation,
  horizontal,
  canMovePrev,
  canMoveNext,
  onMove,
  onSplit,
  onAdd,
  onFlip,
  onInsert,
  onDuplicate,
  onRemove,
  canRemove = true,
  removeReason,
  onSettings,
  settingsActive,
  settingsBtnRef,
}: {
  /** A leaf (cell) splits; a split gains a lane — the board's own vocabulary. */
  isLeafCell: boolean
  /** A top-level typed column is fixed in place — never moved, inserted after, duplicated or removed. */
  top: boolean
  /** The lane's own arrangement, for the "Add column" / "Add row" wording. */
  orientation?: SplitOrientation
  /** Whether the *parent* arranges its children as columns — it decides move and sibling wording. */
  horizontal: boolean
  canMovePrev: boolean
  canMoveNext: boolean
  onMove: (delta: number) => void
  onSplit: (orientation: SplitOrientation) => void
  onAdd: () => void
  onFlip: () => void
  onInsert: () => void
  onDuplicate: () => void
  onRemove: () => void
  /** False when the lane may not be removed — a cards lane with work in it. */
  canRemove?: boolean
  /** Why removal is refused, said on the disabled Remove lane item. */
  removeReason?: string
  /** Open or close the properties popover. */
  onSettings: (open: boolean) => void
  settingsActive: boolean
  settingsBtnRef: React.Ref<HTMLButtonElement>
}) {
  const [layoutOpen, setLayoutOpen] = useState(false)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  const layoutBtnRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // The menu is fixed-positioned against the trigger and stays inside the window. Close it when
  // the page moves beneath it, and give Escape the same job as every other small layer.
  useLayoutEffect(() => {
    if (!layoutOpen) return
    const trigger = layoutBtnRef.current?.getBoundingClientRect()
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
    if (!layoutOpen) return
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (menuRef.current?.contains(target) || layoutBtnRef.current?.contains(target)) return
      setLayoutOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setLayoutOpen(false)
      layoutBtnRef.current?.focus()
    }
    const onScroll = (event: Event) => {
      if (menuRef.current?.contains(event.target as Node)) return
      setLayoutOpen(false)
    }
    const onResize = () => setLayoutOpen(false)
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', onResize)
    }
  }, [layoutOpen])

  // Move the caret to the first action once the menu is measured and on screen.
  useEffect(() => {
    if (!layoutOpen || !pos) return
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus()
  }, [layoutOpen, pos])

  const onMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Tab') {
      setLayoutOpen(false)
      layoutBtnRef.current?.focus()
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const nodes = [...(menuRef.current?.querySelectorAll<HTMLElement>('button[role="menuitem"]:not([disabled])') ?? [])]
    if (nodes.length === 0) return
    const current = nodes.indexOf(document.activeElement as HTMLElement)
    const next =
      event.key === 'ArrowDown'
        ? (current + 1) % nodes.length
        : (current - 1 + nodes.length) % nodes.length
    nodes[next]?.focus()
  }

  const actions: LayoutAction[] = []
  if (isLeafCell) {
    actions.push(
      {
        key: 'split-columns',
        label: 'Split into columns',
        icon: <Columns3 size={12} />,
        onClick: () => onSplit('columns'),
      },
      {
        key: 'split-rows',
        label: 'Split into rows',
        icon: <Rows3 size={12} />,
        onClick: () => onSplit('rows'),
      },
    )
  } else {
    const addRow = (orientation ?? 'columns') === 'rows'
    actions.push(
      {
        key: 'add',
        label: addRow ? 'Add row' : 'Add column',
        icon: <Plus size={12} />,
        onClick: onAdd,
      },
      {
        key: 'flip',
        label: 'Flip columns ↔ rows',
        icon: <ArrowLeftRight size={12} />,
        onClick: onFlip,
      },
    )
  }

  if (!top) {
    actions.push(
      {
        key: 'move-prev',
        label: horizontal ? 'Move left' : 'Move up',
        icon: horizontal ? <ChevronLeft size={12} /> : <ChevronUp size={12} />,
        onClick: () => onMove(-1),
        disabled: !canMovePrev,
        title: canMovePrev ? undefined : horizontal ? 'Already the first column' : 'Already the first row',
        dividerBefore: true,
      },
      {
        key: 'move-next',
        label: horizontal ? 'Move right' : 'Move down',
        icon: horizontal ? <ChevronRight size={12} /> : <ChevronDown size={12} />,
        onClick: () => onMove(1),
        disabled: !canMoveNext,
        title: canMoveNext ? undefined : horizontal ? 'Already the last column' : 'Already the last row',
      },
      {
        key: 'insert',
        label: horizontal ? 'Insert column after' : 'Insert row after',
        icon: horizontal ? <BetweenVerticalStart size={12} /> : <BetweenHorizontalStart size={12} />,
        onClick: onInsert,
      },
      {
        key: 'duplicate',
        label: horizontal ? 'Duplicate column' : 'Duplicate row',
        icon: <CopyPlus size={12} />,
        onClick: onDuplicate,
      },
      {
        key: 'remove',
        label: 'Remove lane',
        icon: <Trash2 size={12} />,
        onClick: onRemove,
        disabled: !canRemove,
        title: canRemove ? undefined : removeReason ?? 'This lane cannot be removed',
        dividerBefore: true,
        danger: true,
      },
    )
  }

  return (
    <>
      <CtlGroup>
        <LaneCtl
          btnRef={layoutBtnRef}
          active={layoutOpen}
          title="Layout options"
          menuExpanded={layoutOpen}
          onClick={() => {
            if (layoutOpen) {
              setLayoutOpen(false)
              return
            }
            if (settingsActive) onSettings(false)
            setPos(null)
            setLayoutOpen(true)
          }}
        >
          <LayoutPanelTop size={12} />
        </LaneCtl>
        <LaneCtl
          btnRef={settingsBtnRef}
          active={settingsActive}
          title="Column properties"
          onClick={() => {
            setLayoutOpen(false)
            onSettings(!settingsActive)
          }}
        >
          <Settings size={12} />
        </LaneCtl>
      </CtlGroup>
      {layoutOpen && (
        <div
          ref={menuRef}
          data-layout-menu
          role="menu"
          aria-label="Layout options"
          onKeyDown={onMenuKeyDown}
          style={pos ? { top: pos.top, left: pos.left } : { top: 0, left: 0, visibility: 'hidden' }}
          className="motion-menu fixed z-50 max-h-[min(26rem,calc(100vh-1rem))] w-60 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-lg border border-slate-200 bg-surface py-1 shadow-2xl"
        >
          {actions.map((action) => (
            <Fragment key={action.key}>
              {action.dividerBefore && <div role="separator" className="my-1 h-px bg-slate-200" />}
              <LayoutOption
                action={action}
                onChoose={() => {
                  setLayoutOpen(false)
                  action.onClick()
                }}
              />
            </Fragment>
          ))}
        </div>
      )}
    </>
  )
}
