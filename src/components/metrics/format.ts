/**
 * The numbers and dates a flow reading prints.
 *
 * Shared by the page and its charts so a median, a confidence and a day are written the same way
 * wherever they appear (task 270).
 */

import type { WipAgeBucket } from '@/domain/metrics'

export const DAY_MS = 86_400_000

/** The confidences offered as one-click readings; any other value is custom. */
export const SERVICE_PRESETS = [50, 85, 90, 95] as const

/** The WIP age bands, youngest first, with the labels and tones the chart uses. */
export const WIP_AGE_ORDER: WipAgeBucket[] = ['le1', 'le7', 'le14', 'gt14']
export const WIP_AGE_LABELS: Record<WipAgeBucket, string> = {
  le1: '≤1d',
  le7: '2–7d',
  le14: '8–14d',
  gt14: '>14d',
}
export const WIP_AGE_ACCENTS: Record<WipAgeBucket, string> = {
  le1: 'var(--color-indigo-200)',
  le7: 'var(--color-indigo-400)',
  le14: 'var(--color-amber-400)',
  gt14: 'var(--color-rose-500)',
}

/** Days, quiet: a whole number, or one decimal for an in-between median. */
export const days = (n: number | undefined) => (n === undefined ? '—' : `${Number.isInteger(n) ? n : n.toFixed(1)}d`)
/** A confidence, with a decimal only when the day-first input produced one. */
export const shareLabel = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}%`
export const shortDate = (at: number) => new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
export const monthShort = (at: number) =>
  new Date(at).toLocaleDateString(undefined, { month: 'short', year: '2-digit' })
export const calendarDate = (at: number | undefined) =>
  at === undefined
    ? '—'
    : new Date(at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
