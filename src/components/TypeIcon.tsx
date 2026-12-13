import type { CSSProperties } from 'react'
import {
  BookOpen,
  Bug,
  FileText,
  Flag,
  FlaskConical,
  Layers,
  Lightbulb,
  ListChecks,
  Minus,
  Search,
  Shield,
  Star,
  Target,
  TrendingUp,
  TriangleAlert,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { TYPE_ICON_OPTIONS } from '@/domain/typeIcons'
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
}

/**
 * A card type's icon, beside its name.
 *
 * Absent or unknown draws nothing — no placeholder, no broken glyph — which is also the answer
 * for a workspace written by a build with a longer list: its label reads exactly as it did before.
 */
export function TypeIcon({
  icon,
  size = 12,
  className,
  style,
}: {
  /** The type's stored key, when it carries one. */
  icon: string | undefined
  size?: number
  className?: string
  /** Usually the type's own colour, so the glyph reads as part of the label. */
  style?: CSSProperties
}) {
  const Glyph = icon ? GLYPHS[icon] : undefined
  if (!Glyph) return null
  return (
    <span data-type-icon aria-hidden className={cn('inline-flex shrink-0 items-center', className)} style={style}>
      <Glyph size={size} />
    </span>
  )
}

/**
 * The icon choice for a card type: none, or one glyph from the curated set.
 *
 * Rendered inline rather than as a popover — the settings dialog already scrolls, and the type
 * edit row is opened deliberately — with the chosen glyph reading in the type's colour. Clearing
 * is the **None** button, which is what an absent icon already means everywhere else.
 */
export function TypeIconSelect({
  value,
  onChange,
  label,
  accent,
}: {
  /** The chosen key, or nothing when the type carries no icon. */
  value: string | undefined
  onChange: (value: string | undefined) => void
  /** What the icon belongs to, for the group's own name. */
  label: string
  /** The type's colour, which the chosen glyph previews in. */
  accent?: string
}) {
  const button = (chosen: boolean) =>
    cn(
      'grid h-6 w-6 shrink-0 place-items-center rounded border bg-white transition hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500',
      chosen ? 'border-indigo-600 ring-2 ring-indigo-600/40' : 'border-slate-200 text-slate-500',
    )
  return (
    <span className="flex flex-wrap items-center gap-1" role="group" aria-label={`${label} icon`}>
      <span className="mr-0.5 text-micro font-semibold uppercase tracking-wide text-slate-500">Icon</span>
      <button
        type="button"
        data-type-icon-option="none"
        aria-pressed={!value}
        aria-label="No icon"
        title="No icon"
        onClick={() => onChange(undefined)}
        className={button(!value)}
      >
        <Minus size={12} />
      </button>
      {TYPE_ICON_OPTIONS.map((option) => {
        const Glyph = GLYPHS[option.key]
        const chosen = value === option.key
        return (
          <button
            key={option.key}
            type="button"
            data-type-icon-option={option.key}
            aria-pressed={chosen}
            aria-label={`${option.label} icon`}
            title={option.label}
            onClick={() => onChange(option.key)}
            style={chosen && accent ? { color: accent } : undefined}
            className={button(chosen)}
          >
            {Glyph && <Glyph size={13} />}
          </button>
        )
      })}
    </span>
  )
}
