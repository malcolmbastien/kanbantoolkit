/** Shared wording for warnings that name a particular issue rather than only a count. */

/** A named item in a warning reason that a surface can turn into a way to open it. */
export interface WarningReference {
  id: string
  title: string
}

export const quoted = (title: string): string => `“${title}”`
export const quotedList = (titles: readonly string[]): string => titles.map(quoted).join(', ')

/** The clause after "it" or "below": waits on one named item, or a counted list. */
export function waitsOnPhrase(titles: readonly string[]): string {
  if (titles.length === 1) return `waits on ${quoted(titles[0])} — not done yet`
  if (titles.length === 0) return 'waits on work that is not done yet'
  return `waits on ${titles.length} items that are not done: ${quotedList(titles)}`
}

/** A standalone sentence for a card's own waiting warning. */
export function waitingReason(titles: readonly string[]): string {
  const phrase = waitsOnPhrase(titles)
  return `${phrase[0]?.toUpperCase() ?? ''}${phrase.slice(1)}`
}
