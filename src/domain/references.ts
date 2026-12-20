import type { Item, Placement } from './types'

/**
 * Inline references in a card description: a teammate tagged with `@` and another card tagged
 * with `#`.
 *
 * Both are stored in the description's own markdown as private links — `[Label](user:<id>)` and
 * `[Label](card:<id>)` — so the description stays one string to sync, export and search, while the
 * stable id is what lets a chip follow a rename and what derives backlinks. The label is a fallback
 * for a deleted target and for exporters that read the markdown as plain links.
 */

export type ReferenceKind = 'card' | 'user'

export interface ReferenceToken {
  kind: ReferenceKind
  id: string
  label: string
  start: number
  end: number
}

/** A lookup used by a renderer or search to print an id as the target's current label. */
export interface ReferenceResolvers {
  card?: (id: string) => string | undefined
  user?: (id: string) => string | undefined
}

/** What an `@` or `#` before the caret is offering, and where the token begins. */
export interface ReferenceQuery {
  kind: ReferenceKind
  start: number
  query: string
}

/** Text that may sit before `@` or `#` without being glued to a word or address. */
const BEFORE = /[\s([{"'`]/

/** A label inside `[...]`: backslash escapes only the two characters that would end it. */
export function escapeReferenceLabel(value: string): string {
  return value
    .replace(/\s*\n\s*/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
}

export function unescapeReferenceLabel(value: string): string {
  return value.replace(/\\([\\[\]])/g, '$1')
}

/** The markdown a card chip is stored as. */
export function cardReferenceMarkdown(id: string, title: string): string {
  return `[${escapeReferenceLabel(title)}](card:${encodeURIComponent(id)})`
}

/** The markdown a teammate tag is stored as. */
export function userMentionMarkdown(id: string, name: string): string {
  return `[${escapeReferenceLabel(name)}](user:${encodeURIComponent(id)})`
}

/** Whether a markdown link target is one of our private reference schemes, and what it names. */
export function parseReferenceTarget(target: string): { kind: ReferenceKind; id: string } | undefined {
  const colon = target.indexOf(':')
  if (colon < 0) return undefined
  const scheme = target.slice(0, colon)
  if (scheme !== 'card' && scheme !== 'user') return undefined
  try {
    const id = decodeURIComponent(target.slice(colon + 1))
    return id ? { kind: scheme, id } : undefined
  } catch {
    return undefined
  }
}

/**
 * Every reference in a markdown string, in order.
 *
 * Fenced and inline code are literal: a token written inside backticks is not a reference, even
 * when it is spelled exactly like one.
 */
export function referenceTokens(markdown: string): ReferenceToken[] {
  const tokens: ReferenceToken[] = []
  const pattern = /```[\s\S]*?```|`[^`\n]*`|\[((?:\\.|[^\]\\])+)\]\((card|user):([^)\s]+)\)/g
  let match: RegExpExecArray | null
  while ((match = pattern.exec(markdown))) {
    // The code alternatives have no capture groups for the link: leave their contents alone.
    if (match[2] === undefined) continue
    const kind = match[2] as ReferenceKind
    let id: string
    try {
      id = decodeURIComponent(match[3])
    } catch {
      continue
    }
    if (!id) continue
    tokens.push({
      kind,
      id,
      label: unescapeReferenceLabel(match[1] ?? ''),
      start: match.index,
      end: match.index + match[0].length,
    })
  }
  return tokens
}

/** Distinct card ids a description references, in order of first appearance. */
export function referencedCardIds(markdown: string): string[] {
  const ids: string[] = []
  for (const token of referenceTokens(markdown)) {
    if (token.kind === 'card' && !ids.includes(token.id)) ids.push(token.id)
  }
  return ids
}

/** Distinct teammate ids a description tags, in order of first appearance. */
export function referencedUserIds(markdown: string): string[] {
  const ids: string[] = []
  for (const token of referenceTokens(markdown)) {
    if (token.kind === 'user' && !ids.includes(token.id)) ids.push(token.id)
  }
  return ids
}

/** The reference trigger being typed at `caret` in one text block, if there is one. */
export function referenceQueryAt(text: string, caret: number): ReferenceQuery | undefined {
  const upto = text.slice(0, caret)
  let start = -1
  for (let i = upto.length - 1; i >= 0; i--) {
    if (upto[i] === '@' || upto[i] === '#') {
      start = i
      break
    }
  }
  if (start < 0) return undefined
  if (start > 0 && !BEFORE.test(upto[start - 1])) return undefined
  const kind: ReferenceKind = upto[start] === '@' ? 'user' : 'card'
  const query = upto.slice(start + 1)
  if (query.includes('@') || query.includes('#') || /[\n\r]/.test(query)) return undefined
  return { kind, start, query }
}

/** The active cards a `#` picker should offer for a query, in title order. */
export function cardReferenceMatches(
  items: readonly Item[],
  placements: readonly Placement[],
  options: { query: string; currentItemId?: string; boardId?: string },
): Item[] {
  const needle = options.query.trim().toLowerCase()
  const boardId = options.boardId ?? placements.find((p) => p.itemId === options.currentItemId)?.boardId
  const onBoard = new Set(
    boardId ? placements.filter((placement) => placement.boardId === boardId).map((placement) => placement.itemId) : [],
  )
  return items
    .filter((item) => item.id !== options.currentItemId && !item.archived)
    .filter((item) => item.title.toLowerCase().includes(needle))
    .filter((item) => needle.length > 0 || onBoard.has(item.id))
    .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id))
}

/**
 * A description as search and excerpts read it: reference links become the `#Title` / `@Name`
 * chips show, using the current target label when a resolver knows it and the stored label
 * otherwise. Other markdown is left exactly as stored.
 */
export function displayReferences(markdown: string, resolvers?: ReferenceResolvers): string {
  const pattern = /```[\s\S]*?```|`[^`\n]*`|\[((?:\\.|[^\]\\])+)\]\((card|user):([^)\s]+)\)/g
  return markdown.replace(pattern, (whole, label: string | undefined, scheme: string | undefined, encoded: string | undefined) => {
    if (scheme === undefined || encoded === undefined) return whole
    const kind = scheme as ReferenceKind
    let id: string
    try {
      id = decodeURIComponent(encoded)
    } catch {
      return whole
    }
    const fallback = unescapeReferenceLabel(label ?? '')
    const current = kind === 'card' ? resolvers?.card?.(id) : resolvers?.user?.(id)
    return `${kind === 'card' ? '#' : '@'}${current ?? fallback}`
  })
}

/** One sentence-like line for a backlink or a My work snippet, with markdown kept readable. */
export function referenceContext(
  markdown: string,
  kind: ReferenceKind,
  id: string,
  resolvers?: ReferenceResolvers,
): string | undefined {
  for (const line of markdown.split('\n')) {
    if (!referenceTokens(line).some((token) => token.kind === kind && token.id === id)) continue
    const text = displayReferences(line, resolvers)
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[*`~]+/g, '')
      .replace(/^\s{0,3}(#{1,6}\s+|[-+*]\s+|\d+\.\s+|>\s*)/, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (!text) continue
    return text.length > 160 ? `${text.slice(0, 159).trimEnd()}…` : text
  }
  return undefined
}

export interface ReferenceReading {
  /** Cards named in this card's own description, in first-appearance order. */
  references: Item[]
  /** Cards whose descriptions name this card, with the line that does, sorted by title. */
  referencedBy: Array<{ item: Item; context?: string }>
}

/**
 * The card mentions around one item: what its description references, and what references it.
 * Derived from the descriptions themselves, so no copied link row can drift or outlive a deletion.
 */
export function cardReferenceReading(
  source: Item,
  items: readonly Item[],
  resolvers?: ReferenceResolvers,
): ReferenceReading {
  const byId = new Map(items.map((item) => [item.id, item]))
  const references: Item[] = []
  const seen = new Set<string>()
  for (const token of referenceTokens(source.description ?? '')) {
    if (token.kind !== 'card' || token.id === source.id || seen.has(token.id)) continue
    const target = byId.get(token.id)
    if (!target) continue
    seen.add(token.id)
    references.push(target)
  }
  const referencedBy: ReferenceReading['referencedBy'] = []
  for (const item of items) {
    if (item.id === source.id) continue
    const description = item.description ?? ''
    if (!referenceTokens(description).some((token) => token.kind === 'card' && token.id === source.id)) continue
    const context = referenceContext(description, 'card', source.id, resolvers)
    referencedBy.push({ item, ...(context ? { context } : {}) })
  }
  referencedBy.sort((a, b) => a.item.title.localeCompare(b.item.title) || a.item.id.localeCompare(b.item.id))
  return { references, referencedBy }
}
