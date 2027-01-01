import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, Minus } from 'lucide-react'
import { VOCABULARY_SWATCHES } from '@/lib/colors'
import { isTypeIconKey, typeIconKey, TYPE_ICON_OPTIONS, type WorkTypeIconFallback } from '@/domain/typeIcons'
import { cn } from '@/lib/utils'
import { TypeIcon, VocabularyMark } from './TypeIcon'

/** The panel's own size, so it can be kept inside the window it opens in. */
const PANEL_W = 216
const PANEL_H = 452
const PANEL_H_WITH_NAME = 512

/**
 * One appearance control for a colour and an optional icon.
 *
 * The trigger is the entry's own mark (or the header's mark for a workflow). Pressing it opens a
 * single fixed panel with the shared colour presets and the curated icon choices, so the two
 * choices are made in one visit. Choosing updates immediately and keeps the panel open; Escape,
 * an outside press, scrolling or a resize closes it.
 */
export function AppearancePicker({
  color,
  icon,
  fallback,
  label,
  onChangeColor,
  onChangeIcon,
  buttonLabel,
  buttonTitle = 'Edit appearance',
  buttonClassName,
  buttonAttrs,
  name,
  onRename,
  children,
}: {
  color: string
  icon?: string
  fallback?: WorkTypeIconFallback
  /** What the appearance belongs to, used for the trigger's name and the panel's groups. */
  label: string
  onChangeColor: (color: string) => void
  onChangeIcon: (icon: string | undefined) => void
  /** The trigger's accessible name. */
  buttonLabel: string
  buttonTitle?: string
  buttonClassName?: string | ((open: boolean) => string)
  buttonAttrs?: Record<string, string | undefined>
  /** The current name, committed with Enter or blur when `onRename` is given. */
  name?: string
  onRename?: (name: string) => void
  children: (state: { color: string; icon: string | undefined; open: boolean }) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState<{ left: number; top: number; maxHeight: number } | null>(null)
  const [nameDraft, setNameDraft] = useState(name ?? '')
  const nameCancelled = useRef(false)
  const panelId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  // A click can scroll its trigger into view just as the panel opens; that scroll belongs to the
  // act of opening, not to dismissing the panel.
  const openedAt = useRef(0)
  const valid = isTypeIconKey(icon)
  const effective = typeIconKey(icon, fallback)
  const resetLabel = fallback ? 'Default icon' : 'No icon'
  const defaultGlyph = fallback ? typeIconKey(undefined, fallback) : undefined

  const show = () => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const panelHeight = onRename ? PANEL_H_WITH_NAME : PANEL_H
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - PANEL_W - 8)
    const below = rect.bottom + 4
    const fitsBelow = below + panelHeight <= window.innerHeight - 8
    const fitsAbove = rect.top - panelHeight - 4 >= 8
    const top = fitsBelow
      ? below
      : fitsAbove
        ? rect.top - panelHeight - 4
        : Math.max(8, window.innerHeight - panelHeight - 8)
    const maxHeight = Math.max(160, window.innerHeight - 16)
    if (onRename) {
      setNameDraft(name ?? '')
      nameCancelled.current = false
    }
    setAt({ left, top, maxHeight })
    openedAt.current = Date.now()
    setOpen(true)
  }
  const commitName = () => {
    const next = nameDraft.trim()
    if (!next) {
      setNameDraft(name ?? '')
      return
    }
    if (onRename && next !== name) onRename(next)
  }

  useEffect(() => {
    if (!open) return
    const away = (event: MouseEvent) => {
      if (panelRef.current?.contains(event.target as Node) || triggerRef.current?.contains(event.target as Node)) return
      setOpen(false)
    }
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      nameCancelled.current = true
      setOpen(false)
      triggerRef.current?.focus()
    }
    const close = () => setOpen(false)
    const onScroll = (event: Event) => {
      // The panel's own scroll bar and wheel are the panel's business; only a scroll elsewhere
      // moves the trigger away from a fixed popover.
      const target = event.target
      if (target instanceof Node && panelRef.current?.contains(target)) return
      if (Date.now() - openedAt.current < 200) return
      setOpen(false)
    }
    document.addEventListener('mousedown', away)
    window.addEventListener('keydown', key, true)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      document.removeEventListener('mousedown', away)
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [open])

  // Wheel inside the panel never scrolls the board behind it or bubbles into a dismiss. When the
  // panel itself can scroll, it scrolls; at either end the wheel is stopped rather than chained.
  useEffect(() => {
    if (!open) return
    const el = panelRef.current
    if (!el) return
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return
      const canScroll = el.scrollHeight > el.clientHeight + 1
      if (!canScroll) {
        event.preventDefault()
        return
      }
      const atTop = el.scrollTop <= 0 && event.deltaY < 0
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1 && event.deltaY > 0
      if (atTop || atBottom) event.preventDefault()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [open])

  const option = (chosen: boolean) =>
    cn(
      'grid h-7 place-items-center rounded border bg-surface transition hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500',
      chosen ? 'border-indigo-600 ring-2 ring-indigo-600/40' : 'border-slate-200 text-slate-500',
    )

  return (
    <span className="relative inline-flex shrink-0">
      <button
        ref={triggerRef}
        type="button"
        {...buttonAttrs}
        onClick={() => (open ? setOpen(false) : show())}
        aria-label={buttonLabel}
        title={buttonTitle}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className={typeof buttonClassName === 'function' ? buttonClassName(open) : buttonClassName}
      >
        {children({ color, icon: effective, open })}
      </button>

      {open && at && (
        <div
          ref={panelRef}
          id={panelId}
          data-picker-panel
          data-appearance-panel=""
          role="group"
          aria-label={`${label} appearance`}
          style={{ left: at.left, top: at.top, width: PANEL_W, maxHeight: at.maxHeight }}
          className="motion-menu fixed z-[60] overflow-y-auto rounded-lg border border-slate-200 bg-surface p-2 shadow-xl"
        >
          {onRename && (
            <div className="mb-2">
              <label htmlFor={`${panelId}-name`} className="mb-1 block px-0.5 text-micro font-bold uppercase tracking-wide text-slate-500">
                Name
              </label>
              <input
                id={`${panelId}-name`}
                value={nameDraft}
                onChange={(event) => setNameDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    commitName()
                  }
                }}
                onBlur={() => {
                  if (nameCancelled.current) {
                    nameCancelled.current = false
                    return
                  }
                  commitName()
                }}
                aria-label={`${label} name`}
                placeholder="Workflow name"
                className="w-full rounded border border-slate-200 px-1.5 py-1 text-body text-slate-800 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-indigo-400"
              />
            </div>
          )}
          <div role="group" aria-label={`${label} colour presets`}>
            <div className="mb-1 px-0.5 text-micro font-bold uppercase tracking-wide text-slate-500">Colour</div>
            <div data-dense className="grid grid-cols-6 gap-1.5">
              {VOCABULARY_SWATCHES.map((swatch) => {
                const chosen = swatch.value.toLowerCase() === color.toLowerCase()
                return (
                  <button
                    key={swatch.value}
                    type="button"
                    aria-pressed={chosen}
                    aria-label={swatch.name}
                    title={swatch.name}
                    onClick={() => onChangeColor(swatch.value)}
                    style={{ backgroundColor: swatch.value }}
                    className={cn(
                      'grid h-7 w-7 place-items-center rounded-full transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900',
                      chosen && 'ring-2 ring-slate-900 ring-offset-2 ring-offset-white',
                    )}
                  >
                    {chosen && <Check size={12} className="text-white drop-shadow" aria-hidden />}
                  </button>
                )
              })}
            </div>
          </div>
          <div role="group" aria-label={`${label} icon`} className="mt-2 border-t border-slate-100 pt-2">
            <div className="mb-1 px-0.5 text-micro font-bold uppercase tracking-wide text-slate-500">Icon</div>
            <div data-dense className="grid grid-cols-6 gap-1.5">
              <button
                type="button"
                data-type-icon-option={fallback ? 'default' : 'none'}
                aria-pressed={!valid}
                aria-label={resetLabel}
                title={resetLabel}
                onClick={() => onChangeIcon(undefined)}
                style={fallback && !valid ? { color } : undefined}
                className={option(!valid)}
              >
                {defaultGlyph ? <TypeIcon icon={defaultGlyph} size={14} /> : <Minus size={13} />}
              </button>
              {TYPE_ICON_OPTIONS.map((opt) => {
                const chosen = valid && icon === opt.key
                return (
                  <button
                    key={opt.key}
                    type="button"
                    data-type-icon-option={opt.key}
                    aria-pressed={chosen}
                    aria-label={`${opt.label} icon`}
                    title={opt.label}
                    onClick={() => onChangeIcon(opt.key)}
                    style={chosen ? { color } : undefined}
                    className={option(chosen)}
                  >
                    <TypeIcon icon={opt.key} size={14} />
                  </button>
                )
              })}
            </div>
          </div>
          <div className="mt-2 flex justify-end border-t border-slate-100 pt-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                triggerRef.current?.focus()
              }}
              className="rounded-md bg-solid-indigo-600 px-2.5 py-1 text-meta font-medium text-white transition hover:bg-solid-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </span>
  )
}

/**
 * A vocabulary entry's mark as its combined colour and icon control, for Board settings, templates
 * and creation rows. Card types and initiative categories show their chosen or default glyph; a tag
 * shows its chosen icon or its colour dot.
 */
export function VocabularyAppearancePicker({
  color,
  icon,
  fallback,
  label,
  onChangeColor,
  onChangeIcon,
  size = 'md',
}: {
  color: string
  icon?: string
  fallback?: WorkTypeIconFallback
  label: string
  onChangeColor: (color: string) => void
  onChangeIcon: (icon: string | undefined) => void
  size?: 'sm' | 'md'
}) {
  const effective = typeIconKey(icon, fallback)
  const markSize = size === 'sm' ? 12 : 14
  return (
    <AppearancePicker
      color={color}
      icon={icon}
      fallback={fallback}
      label={label}
      onChangeColor={onChangeColor}
      onChangeIcon={onChangeIcon}
      buttonLabel={`Edit ${label} appearance`}
      buttonTitle="Edit colour and icon"
      buttonAttrs={{ 'data-color': color, 'data-type-icon-trigger': effective ?? 'none' }}
      buttonClassName={(open) =>
        cn(
          'flex shrink-0 items-center justify-center gap-0.5 rounded-md border border-slate-200 bg-surface text-slate-500 transition hover:border-slate-300 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500',
          size === 'sm' ? 'h-6 w-7' : 'h-7 w-8',
          open && 'border-indigo-400 bg-indigo-50/60',
        )
      }
    >
      {({ color: current, open }) => (
        <>
          <VocabularyMark
            icon={icon}
            fallback={fallback}
            color={current}
            size={markSize}
            dotClassName={size === 'sm' ? 'h-2 w-2' : 'h-2.5 w-2.5'}
          />
          <ChevronDown size={9} aria-hidden className={cn('shrink-0 transition', open && 'rotate-180')} />
        </>
      )}
    </AppearancePicker>
  )
}
