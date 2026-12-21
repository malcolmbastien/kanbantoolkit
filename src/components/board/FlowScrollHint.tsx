import { useLayoutEffect, useState, type RefObject } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Edges {
  left: boolean
  right: boolean
}

/**
 * Whether a horizontal scroller has more content beyond either edge.
 *
 * Read from the scroller itself, on a frame, so a row's hint follows a wheel, a swipe, a fold
 * that narrows a column or a window resize, and only re-renders when an edge changes.
 */
function useScrollEdges(scrollerRef: RefObject<HTMLElement | null>): Edges {
  const [edges, setEdges] = useState<Edges>({ left: false, right: false })

  useLayoutEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    let frame = 0
    const read = () => {
      frame = 0
      const left = el.scrollLeft > 1
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
      setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }))
    }
    const schedule = () => {
      if (frame) return
      frame = requestAnimationFrame(read)
    }
    read()
    el.addEventListener('scroll', schedule, { passive: true })

    let resize: ResizeObserver | undefined
    if (typeof ResizeObserver !== 'undefined') {
      resize = new ResizeObserver(schedule)
      resize.observe(el)
      for (const child of Array.from(el.children)) resize.observe(child)
    }
    let list: MutationObserver | undefined
    if (typeof MutationObserver !== 'undefined') {
      list = new MutationObserver(() => {
        if (resize) {
          resize.disconnect()
          resize.observe(el)
          for (const child of Array.from(el.children)) resize.observe(child)
        }
        schedule()
      })
      list.observe(el, { childList: true })
    }
    window.addEventListener('resize', schedule)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      el.removeEventListener('scroll', schedule)
      resize?.disconnect()
      list?.disconnect()
      window.removeEventListener('resize', schedule)
    }
  }, [scrollerRef])

  return edges
}

function EdgeHint({ side }: { side: 'left' | 'right' }) {
  const right = side === 'right'
  return (
    <div
      data-flow-hint={side}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-y-0 z-10 flex w-16 items-center handheld:hidden',
        right ? 'right-0 justify-end pr-1' : 'left-0 justify-start pl-1',
      )}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: right
            ? 'linear-gradient(to left, var(--color-board-ground), transparent)'
            : 'linear-gradient(to right, var(--color-board-ground), transparent)',
        }}
      />
      <span
        data-flow-hint-signal
        className="relative grid h-8 w-8 shrink-0 place-items-center rounded-full border border-slate-300/80 bg-surface text-slate-700 shadow-md"
      >
        {right ? (
          <ChevronRight size={15} strokeWidth={2.25} aria-hidden />
        ) : (
          <ChevronLeft size={15} strokeWidth={2.25} aria-hidden />
        )}
      </span>
    </div>
  )
}

/**
 * A quiet hint at the edge of a workflow row when columns continue past it.
 *
 * The cards canvas, initiatives flow and boundary workflow each render this beside their own
 * horizontal scroller. It is visual only — the scroller keeps every pointer and scrolling
 * behaviour — and on a handheld screen the header's column strip already names every column, so
 * the overlay waits for a wider reading. The chevron signal is centered vertically on the row.
 */
export function FlowScrollHint({ scrollerRef }: { scrollerRef: RefObject<HTMLElement | null> }) {
  const edges = useScrollEdges(scrollerRef)
  if (!edges.left && !edges.right) return null
  return (
    <>
      {edges.left && <EdgeHint side="left" />}
      {edges.right && <EdgeHint side="right" />}
    </>
  )
}
