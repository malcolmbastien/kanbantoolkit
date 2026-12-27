/** Presentation readers for an objective's key-result statements and period target label. */

export interface KeyResultDisplay {
  statement: string
  target?: string
}

// A numeric target at the end of a statement: "Signup completion 85%", "Cost per tenant −25%",
// "Activation rate +10pp", "Infra spend / ARR <8%". Only percentages and percentage points are
// treated as targets, so a title ending in a year or an ordinary number stays whole.
const TARGET_AT_END = /\s+((?:[<>≤≥~]|[+\-−–])?\s?\d+(?:[.,]\d+)?\s?(?:%|pp))$/u

export function splitKeyResultTitle(title: string): KeyResultDisplay {
  const trimmed = title.trim()
  const match = trimmed.match(TARGET_AT_END)
  if (!match || match.index === undefined || match.index === 0) return { statement: trimmed }
  return {
    statement: trimmed.slice(0, match.index).trim(),
    target: match[1].trim().replace(/\s+/g, ' ').replace(/[−–]/g, '-'),
  }
}

