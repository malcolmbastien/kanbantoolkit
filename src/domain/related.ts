import type { Item } from './types'

/**
 * The cards related to one card, read from either side.
 *
 * A relation is stored on one card (`relatedIds`) but means the same to both, so a card that
 * another card names is related to it too. The answer lists each card once, never the card itself,
 * and skips ids no card carries. Nothing here affects status, rollup, WIP or a dependency: a
 * relation is a pointer, not a rule.
 */
export function relatedOf(itemId: string, items: Item[]): string[] {
  const known = new Set(items.map((item) => item.id))
  const found = new Set<string>()
  for (const item of items) {
    if (item.id === itemId) {
      for (const id of item.relatedIds ?? []) found.add(id)
    } else if (item.relatedIds?.includes(itemId)) {
      found.add(item.id)
    }
  }
  found.delete(itemId)
  return [...found].filter((id) => known.has(id))
}
