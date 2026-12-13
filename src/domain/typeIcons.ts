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
