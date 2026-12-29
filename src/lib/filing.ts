import type { ConfirmRequest } from '@/store'

export type FilingKind = 'discard' | 'cancel' | 'archive'

/** The word a filing action offers and records. */
export function filingWord(kind: FilingKind): string {
  return kind === 'discard' ? 'Discard' : kind === 'cancel' ? 'Cancel' : 'Archive'
}

/**
 * The confirmation for filing work away. Delivery work is cancelled, a finished delivery item is
 * archived, and a discovery option is discarded; the optional note belongs to every unfinished
 * filing and the Cancel action dismisses with **Keep** so the two words never collide.
 */
export function filingConfirm({
  kind,
  count,
  below,
  name,
  mixed = false,
  onConfirm,
}: {
  kind: FilingKind
  count: number
  below: number
  name?: string
  mixed?: boolean
  onConfirm: (note?: string) => void
}): ConfirmRequest {
  const word = filingWord(kind)
  const items = count === 1 ? 'item' : 'items'
  const belowItems = below === 1 ? 'item' : 'items'
  const belowLine = `This also files ${below} ${belowItems} below${name ? ' it' : ''}. Finished work is archived; unfinished work is cancelled.`
  const body =
    kind === 'discard'
      ? below > 0
        ? `This also discards ${below} ${belowItems} below${name ? ' it' : ''}. Discarded options leave the discovery flow and are recorded as Discarded in the Archive.`
        : 'It leaves the discovery flow and is recorded as Discarded in the Archive. Its history stays, and you can restore it from the Archive.'
      : kind === 'cancel'
        ? below > 0
          ? belowLine
          : mixed
            ? 'Finished work is archived; unfinished work is cancelled. History stays, and you can restore it.'
            : 'The work is cancelled and recorded as Cancelled. History stays, and you can restore it.'
        : belowLine
  return {
    title: name ? `${word} “${name}”?` : `${word} ${count} ${items}?`,
    body,
    confirmLabel: word,
    dismissLabel: kind === 'cancel' ? 'Keep' : undefined,
    danger: kind !== 'archive',
    ...(kind !== 'archive'
      ? {
          note: {
            label:
              kind === 'discard'
                ? 'Why are you discarding it? (optional)'
                : 'Why are you cancelling it? (optional)',
            placeholder: 'e.g. No longer needed',
          },
        }
      : {}),
    onConfirm,
  }
}
