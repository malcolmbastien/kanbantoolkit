import { useLayoutEffect, useState, type RefObject } from 'react'

/**
 * How much of the board's secondary bar fits at the moment.
 *
 * The bar's available width is the board's width — a side drawer takes its share without changing
 * the window — so the bar observes the board's own box rather than a viewport breakpoint. `full`
 * shows the Detail dial and every word; `compact` swaps the dial for its named button; `icons`
 * keeps the reading/design controls as icons with their tooltips and accessible names. The create
 * buttons always keep their words.
 */
export type BoardBarMode = 'full' | 'compact' | 'icons'

const FULL_MIN = 72 * 16
const COMPACT_MIN = 60 * 16

export function useBoardBarMode(ref: RefObject<HTMLElement | null>, boardId: string): BoardBarMode {
  const [mode, setMode] = useState<BoardBarMode>('full')
  useLayoutEffect(() => {
    const bar = ref.current
    if (!bar) return
    const measure = () => {
      const width = bar.getBoundingClientRect().width
      setMode(width >= FULL_MIN ? 'full' : width >= COMPACT_MIN ? 'compact' : 'icons')
    }
    measure()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(bar)
    window.addEventListener('resize', measure)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
    // Switching between a team board's own view and an aggregating board attaches or detaches the
    // root; the board id makes the observer follow the element that is actually on screen.
  }, [ref, boardId])
  return mode
}
