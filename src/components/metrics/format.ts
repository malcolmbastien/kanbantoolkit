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
  le1: '≤1 day',
  le7: '≤7 days',
  le14: '≤14 days',
  gt14: '>14 days',
}
export const WIP_AGE_ACCENTS: Record<WipAgeBucket, string> = {
  le1: '#c7d2fe',
  le7: '#818cf8',
  le14: '#6366f1',
  gt14: '#4338ca',
}

/** Days, quiet: a whole number, or one decimal for an in-between median. */
export const days = (n: number | undefined) => (n === undefined ? '—' : `${Number.isInteger(n) ? n : n.toFixed(1)}d`)
/** A confidence, with a decimal only when the day-first input produced one. */
export const shareLabel = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}%`
export const shortDate = (at: number) => new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
export const calendarDate = (at: number | undefined) =>
  at === undefined
    ? '—'
    : new Date(at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
