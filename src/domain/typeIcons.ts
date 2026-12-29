/**
 * The icons a card type may carry, as keys.
 *
 * A type is a label three ways at once — its name, its colour, and this optional glyph beside the
 * name — so a board can be scanned by shape as well as hue. The vocabulary is curated and short:
 * the words teams actually name their types. The keys are pure data shared by both runtimes — the
 * settings picker renders them through Lucide on the client, and the server's vocabulary
 * validation admits exactly these keys, so a stored icon can never name a glyph nothing can draw.
 * An absent or unknown key is not an error anywhere: it simply draws nothing.
 */

export interface TypeIconOption {
  /** The stored key, and the glyph's own name in the picker. */
  key: string
  label: string
}

export const TYPE_ICON_OPTIONS: readonly TypeIconOption[] = [
  { key: 'bug', label: 'Bug' },
  { key: 'book-open', label: 'Story' },
  { key: 'list-checks', label: 'Task' },
  { key: 'square-check', label: 'Card' },
  { key: 'flask-conical', label: 'Spike' },
  { key: 'triangle-alert', label: 'Incident' },
  { key: 'wrench', label: 'Chore' },
  { key: 'star', label: 'Feature' },
  { key: 'lightbulb', label: 'Idea' },
  { key: 'search', label: 'Research' },
  { key: 'file-text', label: 'Documentation' },
  { key: 'trending-up', label: 'Improvement' },
  { key: 'layers', label: 'Epic' },
  { key: 'target', label: 'Goal' },
  { key: 'zap', label: 'Performance' },
  { key: 'shield', label: 'Security' },
  { key: 'flag', label: 'Milestone' },
  { key: 'database', label: 'Data' },
  { key: 'cloud', label: 'Cloud' },
  { key: 'rocket', label: 'Launch' },
  { key: 'heart', label: 'Care' },
  { key: 'users', label: 'People' },
  { key: 'hammer', label: 'Build' },
  { key: 'graduation-cap', label: 'Learning' },
  { key: 'scale', label: 'Legal' },
  { key: 'globe', label: 'Web' },
  { key: 'lock', label: 'Locked' },
  { key: 'eye', label: 'Watch' },
  { key: 'message-circle', label: 'Message' },
  { key: 'mail', label: 'Email' },
  { key: 'calendar-days', label: 'Calendar' },
  { key: 'timer', label: 'Timed' },
  { key: 'shopping-cart', label: 'Commerce' },
  { key: 'truck', label: 'Logistics' },
  { key: 'package', label: 'Delivery' },
  { key: 'leaf', label: 'Leaf' },
  { key: 'microscope', label: 'Lab' },
  { key: 'brain', label: 'AI' },
  { key: 'bot', label: 'Automation' },
  { key: 'sparkles', label: 'Enhancement' },
  { key: 'accessibility', label: 'Accessibility' },
]

export const TYPE_ICON_KEYS: readonly string[] = TYPE_ICON_OPTIONS.map((option) => option.key)

/** Whether a stored (or incoming) value names a glyph in the curated set. */
export function isTypeIconKey(value: unknown): value is string {
  return typeof value === 'string' && TYPE_ICON_KEYS.includes(value)
}

/**
 * The glyph a card type or initiative category wears when no valid icon is stored. A work type
 * keeps its colour and name and always draws a mark; the default is what makes an iconless type
 * read as a card (a check in a square) or an initiative (a rocket) instead of a plain dot.
 */
export const DEFAULT_CARD_TYPE_ICON = 'square-check'
export const DEFAULT_INITIATIVE_CATEGORY_ICON = 'rocket'
export type WorkTypeIconFallback = 'card' | 'initiative'

/**
 * A stored icon when it names a curated glyph, else the category's default icon when the surface
 * belongs to a card type or an initiative category. Tags, flows and other optional marks pass no
 * fallback and keep their dot or absence.
 */
export function typeIconKey(value: unknown, fallback?: WorkTypeIconFallback): string | undefined {
  if (isTypeIconKey(value)) return value
  if (fallback === 'card') return DEFAULT_CARD_TYPE_ICON
  if (fallback === 'initiative') return DEFAULT_INITIATIVE_CATEGORY_ICON
  return undefined
}

/** The icon for a category: its own valid icon or the initiative default. */
export function initiativeCategoryIconKey(category: { icon?: string }): string {
  return typeIconKey(category.icon, 'initiative')!
}

/** The icon for an issue type: a card type's default, or the Initiative type's own default. */
export function issueTypeIconKey(type: { name: string; icon?: string }): string {
  return typeIconKey(type.icon, type.name === 'Initiative' ? 'initiative' : 'card')!
}


/** A workflow's mark icon: its own valid icon, or the Card/Initiative default for its kind. */
export function flowIconKey(flow: { kind: 'cards' | 'initiatives' | 'discovery'; icon?: string }): string {
  if (flow.kind === 'discovery') return typeIconKey(flow.icon, 'card') ?? 'lightbulb'
  return typeIconKey(flow.icon, flow.kind === 'initiatives' ? 'initiative' : 'card')!
}
