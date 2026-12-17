import { createPortal } from 'react-dom'
import { Ban } from 'lucide-react'

/**
 * The card in the air.
 *
 * Rendered into the document body rather than into the lane, so it is never clipped by the
 * board's scrolling or rounded corners and always sits above everything. It is the card's own
 * markup, captured when it was lifted, so what you drag is what you were holding.
 *
 * The lift is what tells you the card has left the board: it sits slightly turned and casts a
 * real shadow, and the lane it came from has already closed up behind it. A refusal rides on this
 * layer too, above or below the card, so the explanation can never be hidden underneath it.
 */
export function DragLayer({
  html,
  x,
  y,
  grabX,
  grabY,
  width,
  height,
  count = 1,
  refusal,
}: {
  html: string
  x: number
  y: number
  grabX: number
  grabY: number
  width: number
  height: number
  /** How many cards the gesture is carrying. More than one shows a stack and a count. */
  count?: number
  /** Why the lane under the card refuses the move, kept above or below the card so it stays readable. */
  refusal?: string | null
}) {
  const group = count > 1
  const hintAbove = y - grabY > 72
  const hintRight = x > (typeof window === 'undefined' ? 0 : window.innerWidth) / 2
  return createPortal(
    <div
      data-drag-layer
      className="pointer-events-none fixed z-[100]"
      style={{ left: x - grabX, top: y - grabY, width, height }}
    >
      {refusal && (
        <div
          data-drag-refusal
          style={{
            ...(hintAbove ? { bottom: height + 8 } : { top: height + 8 }),
            ...(hintRight ? { right: 0 } : { left: 0 }),
          }}
          className="absolute z-10 flex w-max max-w-[min(20rem,calc(100vw-1rem))] items-start gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-meta text-rose-900 shadow-xl"
        >
          <Ban size={14} strokeWidth={2.5} aria-hidden className="mt-0.5 shrink-0 text-rose-700" />
          <span className="min-w-0">
            <span className="block text-micro font-semibold uppercase tracking-wide text-rose-800">Exit criteria open</span>
            <span className="block break-words text-micro leading-snug text-rose-900">{refusal}</span>
          </span>
        </div>
      )}
      {/* Two quiet cards behind the one in hand: the gesture is carrying a group, not a card. */}
      {group && (
        <>
          <span
            aria-hidden
            className="absolute inset-0 rounded-md border border-indigo-200 bg-surface shadow-lg"
            style={{ transform: 'translate(8px, 8px) rotate(4deg)' }}
          />
          <span
            aria-hidden
            className="absolute inset-0 rounded-md border border-indigo-200 bg-surface shadow-md"
            style={{ transform: 'translate(4px, 4px) rotate(3deg)' }}
          />
        </>
      )}
      <div
        className="relative origin-top-left rotate-2 rounded-md drop-shadow-2xl"
        style={{ width, height }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {group && (
        <span
          data-drag-count
          aria-hidden
          className="absolute -right-2 -top-2 grid h-6 min-w-6 place-items-center rounded-full bg-solid-indigo-600 px-1.5 text-micro font-bold tabular-nums text-white shadow-md ring-2 ring-surface"
        >
          {count}
        </span>
      )}
    </div>,
    document.body,
  )
}
