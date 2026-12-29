import type { CSSProperties } from 'react'
import {
  Accessibility,
  BookOpen,
  Bot,
  Brain,
  Bug,
  CalendarDays,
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
  Package,
  Rocket,
  Scale,
  Search,
  Shield,
  ShoppingCart,
  Sparkles,
  SquareCheck,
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
import { typeIconKey, type WorkTypeIconFallback } from '@/domain/typeIcons'
import { cn } from '@/lib/utils'

/** The curated keys (`domain/typeIcons.ts`) as the glyphs the client draws. */
const GLYPHS: Record<string, LucideIcon> = {
  bug: Bug,
  'book-open': BookOpen,
  'list-checks': ListChecks,
  'square-check': SquareCheck,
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
  fallback,
  size = 12,
  strokeWidth,
  className,
  style,
  reserve = false,
}: {
  /** The type's stored key, when it carries one. */
  icon: string | undefined
  /** Draw this category's default glyph when the stored key is absent or unknown. */
  fallback?: WorkTypeIconFallback
  size?: number
  /** Match a heavier display context such as a workflow header. */
  strokeWidth?: number
  className?: string
  /** Usually the type's own colour, so the glyph reads as part of the label. */
  style?: CSSProperties
  /** Hold the glyph's width when there is none, so the name beside it stays aligned. */
  reserve?: boolean
}) {
  const key = typeIconKey(icon, fallback)
  const Glyph = key ? GLYPHS[key] : undefined
  if (!Glyph) {
    return reserve ? (
      <span data-type-icon-slot aria-hidden className={cn('inline-flex shrink-0 items-center', className)} style={{ width: size, height: size }} />
    ) : null
  }
  return (
    <span data-type-icon aria-hidden className={cn('inline-flex shrink-0 items-center', className)} style={style}>
      <Glyph size={size} strokeWidth={strokeWidth} />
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
  fallback,
  color,
  size = 12,
  className,
  dotClassName = 'h-2.5 w-2.5',
  dotColor,
  dotStyle,
  swatch,
}: {
  icon: string | undefined
  /** Card types and initiative categories draw their default glyph instead of a colour dot. */
  fallback?: WorkTypeIconFallback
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
  const key = typeIconKey(icon, fallback)
  if (key) {
    return <TypeIcon icon={key} size={size} className={className} style={{ color }} />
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
