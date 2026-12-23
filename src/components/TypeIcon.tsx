import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import {
  Accessibility,
  BookOpen,
  Bot,
  Brain,
  Bug,
  CalendarDays,
  ChevronDown,
  Cloud,
  Database,
  Eye,
  FileText,
  Flag,
  FlaskConical,
  Globe,
  GraduationCap,
  Hammer,
  Heart,
  Layers,
  Leaf,
  Lightbulb,
  ListChecks,
  Lock,
  Mail,
  MessageCircle,
  Microscope,
  Minus,
  Package,
  Rocket,
  Scale,
  Search,
  Shield,
  ShoppingCart,
  Sparkles,
  Star,
  Target,
  Timer,
  TrendingUp,
  TriangleAlert,
  Truck,
  Users,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { isTypeIconKey, TYPE_ICON_OPTIONS } from '@/domain/typeIcons'
import { cn } from '@/lib/utils'

/** The curated keys (`domain/typeIcons.ts`) as the glyphs the client draws. */
const GLYPHS: Record<string, LucideIcon> = {
  bug: Bug,
  'book-open': BookOpen,
  'list-checks': ListChecks,
  'flask-conical': FlaskConical,
  'triangle-alert': TriangleAlert,
  wrench: Wrench,
  star: Star,
  lightbulb: Lightbulb,
  search: Search,
  'file-text': FileText,
  'trending-up': TrendingUp,
  layers: Layers,
  target: Target,
  zap: Zap,
  shield: Shield,
  flag: Flag,
  database: Database,
  cloud: Cloud,
  rocket: Rocket,
  heart: Heart,
  users: Users,
  hammer: Hammer,
  'graduation-cap': GraduationCap,
  scale: Scale,
  globe: Globe,
  lock: Lock,
  eye: Eye,
  'message-circle': MessageCircle,
  mail: Mail,
  'calendar-days': CalendarDays,
  timer: Timer,
  'shopping-cart': ShoppingCart,
  truck: Truck,
  package: Package,
  leaf: Leaf,
  microscope: Microscope,
  brain: Brain,
  bot: Bot,
  sparkles: Sparkles,
  accessibility: Accessibility,
}

/**
 * A vocabulary label's icon, beside its name.
 *
 * Absent or unknown draws nothing — no placeholder, no broken glyph — which is also the answer
 * for a workspace written by a build with a longer list: its label reads exactly as it did before.
 *
 * Where names are read in a list or a column of chips, `reserve` keeps an empty slot of the
 * glyph's width in its place, so a name with an icon and a name without one start at the same
 * x — alignment is the kind of thing a reader notices only when it wobbles.
 */
export function TypeIcon({
  icon,
  size = 12,
  className,
  style,
  reserve = false,
}: {
  /** The type's stored key, when it carries one. */
  icon: string | undefined
  size?: number
  className?: string
  /** Usually the type's own colour, so the glyph reads as part of the label. */
  style?: CSSProperties
  /** Hold the glyph's width when there is none, so the name beside it stays aligned. */
  reserve?: boolean
}) {
  const Glyph = icon ? GLYPHS[icon] : undefined
  if (!Glyph) {
    return reserve ? (
      <span data-type-icon-slot aria-hidden className={cn('inline-flex shrink-0 items-center', className)} style={{ width: size, height: size }} />
    ) : null
  }
  return (
    <span data-type-icon aria-hidden className={cn('inline-flex shrink-0 items-center', className)} style={style}>
      <Glyph size={size} />
    </span>
  )
}

/**
 * The one mark a vocabulary label wears: its icon in its colour when it has one, otherwise its
 * colour as a dot. Never both — the two are alternative drawings of the same identity, not a
 * glyph and its decoration.
 */
export function VocabularyMark({
  icon,
  color,
  size = 12,
  className,
  dotClassName = 'h-2.5 w-2.5',
  dotColor,
  dotStyle,
  swatch,
}: {
  icon: string | undefined
  /** The vocabulary entry's own colour: the icon ink, or the dot's fill. */
  color: string
  size?: number
  className?: string
  /** The fallback dot's size/shape classes when there is no icon. */
  dotClassName?: string
  /** A separate dot fill, for a soft-tinted list swatch. */
  dotColor?: string
  dotStyle?: CSSProperties
  /** Keeps the legacy swatch marker on the fallback dot for tests and styling hooks. */
  swatch?: 'type' | 'tag'
}) {
  if (isTypeIconKey(icon)) {
    return <TypeIcon icon={icon} size={size} className={className} style={{ color }} />
  }
  return (
    <span
      aria-hidden
      data-type-swatch={swatch === 'type' ? '' : undefined}
      data-tag-swatch={swatch === 'tag' ? '' : undefined}
      className={cn('inline-block shrink-0 rounded-full', dotClassName, className)}
      style={{ backgroundColor: dotColor ?? color, ...dotStyle }}
    />
  )
}

/** The panel's own size, so it can be kept inside the window it opens in. */
const WIDTH = 190
const HEIGHT = 252

/**
 * The icon choice for a card type, initiative kind or tag: none, or one glyph from the curated set,
 * behind a popover.
 *
 * The trigger states the current choice — the glyph in the type's colour, or the dash that
 * already means "no icon" elsewhere — and the panel follows it in the DOM, as `ColorSwatches`
 * does, so the two pickers beside each other behave as one idea. The panel is fixed rather than
 * absolute for the same reason the colour panel is: it opens inside the settings dialog's
 * scrolling panel, and a popover laid out in that flow would be clipped by it. Escape is the
 * panel's, heard in the capture phase before the dialog's own Escape trap, and leaves the
 * trigger focused.
 */
export function TypeIconSelect({
  value,
  onChange,
  label,
  accent,
  size = 'md',
}: {
  /** The chosen key, or nothing when the type carries no icon. */
  value: string | undefined
  onChange: (value: string | undefined) => void
  /** What the icon belongs to, for the trigger's and panel's own names. */
  label: string
  /** The type's colour, which the chosen glyph previews in. */
  accent?: string
  size?: 'sm' | 'md'
}) {
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState<{ left: number; top: number } | null>(null)
  const panelId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const current = TYPE_ICON_OPTIONS.find((option) => option.key === value)
  const CurrentGlyph = value ? GLYPHS[value] : undefined

  const show = () => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - WIDTH - 8)
    const below = rect.bottom + 4
    const top = below + HEIGHT > window.innerHeight - 8 ? Math.max(8, rect.top - HEIGHT - 4) : below
    setAt({ left, top })
    setOpen(true)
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
      setOpen(false)
      triggerRef.current?.focus()
    }
    const close = () => setOpen(false)
    document.addEventListener('mousedown', away)
    window.addEventListener('keydown', key, true)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => {
      document.removeEventListener('mousedown', away)
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [open])

  const choose = (next: string | undefined) => {
    onChange(next)
    setOpen(false)
    triggerRef.current?.focus()
  }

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
        data-type-icon-trigger={value ?? 'none'}
        onClick={() => (open ? setOpen(false) : show())}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={`${label}: ${current?.label ?? 'No icon'}`}
        title={label}
        style={CurrentGlyph && accent ? { color: accent } : undefined}
        className={cn(
          'flex items-center justify-center gap-0.5 rounded-md border border-slate-200 bg-surface transition hover:border-slate-300 hover:text-slate-700',
          !CurrentGlyph && 'text-slate-400',
          size === 'sm' ? 'h-6 w-6' : 'h-7 w-7',
        )}
      >
        {CurrentGlyph ? <CurrentGlyph size={size === 'sm' ? 12 : 13} /> : <Minus size={12} />}
        <ChevronDown size={9} aria-hidden className={cn('shrink-0', open && 'rotate-180', size === 'sm' && 'hidden')} />
      </button>

      {open && at && (
        <div
          ref={panelRef}
          id={panelId}
          data-picker-panel
          role="group"
          aria-label={`${label} icon`}
          style={{ left: at.left, top: at.top, width: WIDTH }}
          className="fixed z-[60] rounded-lg border border-slate-200 bg-surface p-2 shadow-xl"
        >
          <div className="grid grid-cols-6 gap-1.5">
            <button
              type="button"
              data-type-icon-option="none"
              aria-pressed={!value}
              aria-label="No icon"
              title="No icon"
              onClick={() => choose(undefined)}
              className={option(!value)}
            >
              <Minus size={13} />
            </button>
            {TYPE_ICON_OPTIONS.map((opt) => {
              const Glyph = GLYPHS[opt.key]
              const chosen = value === opt.key
              return (
                <button
                  key={opt.key}
                  type="button"
                  data-type-icon-option={opt.key}
                  aria-pressed={chosen}
                  aria-label={`${opt.label} icon`}
                  title={opt.label}
                  onClick={() => choose(opt.key)}
                  style={chosen && accent ? { color: accent } : undefined}
                  className={option(chosen)}
                >
                  {Glyph && <Glyph size={14} />}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </span>
  )
}
