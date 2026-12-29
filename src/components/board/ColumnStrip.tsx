import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle } from 'lucide-react'
import type { StripColumn } from '@/domain/columnStrip'
import { WIP_PILL } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { stillScrolling } from '@/lib/useStillScroll'
import { useHandheld } from '@/lib/viewport'
import { useStore } from '@/store'

/**
 * The strip of a flow's columns, on a handheld screen.
 *
 * A phone shows one column of a flow at a time, so a reader needs to know which column this is and
 * what else there is — the strip names every column with its count, marks the one in view, and
 * takes the reader to any other with one tap. It is wayfinding, not decoration: one compact row in
 * the flow's sticky header, so a column's name stays in sight deep in a long column.
 *
 * The flow draws its own columns and knows their counts; the header is drawn by whoever holds the
 * flow. The two meet through a *scope*: the header leaves a slot (`StripSlot`) and the flow fills it
 * (`FlowStrip`), so neither has to know how the other is built, and a flow drawn without a header —
 * a strategy map's groups — simply has no strip.
 */

interface Slot {
  el: HTMLElement
  /** The flow's name as its header says it: the strip is "Columns of <name>". */
  name: string
}

const SlotContext = createContext<{ slot: Slot | null; setSlot: (slot: Slot | null) => void } | null>(null)

/** One flow's header and body: the strip the body draws lands in the header's slot. */
export function StripScope({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<Slot | null>(null)
  const value = useMemo(() => ({ slot, setSlot }), [slot])
  return <SlotContext.Provider value={value}>{children}</SlotContext.Provider>
}

/** The header's place for the strip. Takes no room while it is empty — always, in a wide window. */
export function StripSlot({ name }: { name: string }) {
  const scope = useContext(SlotContext)
  const setSlot = scope?.setSlot
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  useLayoutEffect(() => {
    if (!setSlot) return
    setSlot(el ? { el, name } : null)
    return () => setSlot(null)
  }, [setSlot, el, name])
  if (!scope) return null
  return <div ref={setEl} data-strip-slot className="min-w-0 basis-full empty:hidden short:order-1 short:min-w-1/2 short:basis-0 short:grow" />
}

/**
 * A flow's strip, drawn into its header's slot on a handheld screen. Nothing at all in a wide
 * window, outside a scope, or when the flow is not paging (Mini, where every column is in view).
 */
export function FlowStrip(props: { columns: StripColumn[]; scroller: RefObject<HTMLElement | null>; paging: boolean; discovery?: boolean }) {
  const scope = useContext(SlotContext)
  const handheld = useHandheld()
  if (!scope?.slot || !handheld || !props.paging || props.columns.length === 0) return null
  return createPortal(
    <ColumnStrip name={scope.slot.name} columns={props.columns} scroller={props.scroller} discovery={props.discovery} />,
    scope.slot.el,
  )
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

/** The scroll position that puts a column's left edge at the scroller's own (its scroll padding included). */
function leftOf(scroller: HTMLElement, column: HTMLElement): number {
  const pad = parseFloat(getComputedStyle(scroller).scrollPaddingLeft) || 0
  return scroller.scrollLeft + (column.getBoundingClientRect().left - scroller.getBoundingClientRect().left) - pad
}

const columnEl = (scroller: HTMLElement, id: string) =>
  scroller.querySelector<HTMLElement>(`[data-column-id="${CSS.escape(id)}"]`)

export function ColumnStrip({
  name,
  columns,
  scroller,
  discovery = false,
}: {
  name: string
  columns: StripColumn[]
  scroller: RefObject<HTMLElement | null>
  discovery?: boolean
}) {
  const collapsed = useStore((s) => s.collapsedLanes)
  const toggleCollapse = useStore((s) => s.toggleCollapse)
  const navRef = useRef<HTMLElement>(null)
  const [current, setCurrent] = useState<string | null>(columns[0]?.id ?? null)
  // A column a reader asked for. The column nearest the left edge is the current one — except at the
  // end of a flow, where the last column cannot reach the edge and a tap on it must still be honoured.
  const pinned = useRef<string | null>(null)
  const ids = columns.map((c) => c.id).join('|')

  // The strip arrives a render after the flow (it waits for the header's slot), and the board's
  // scroll keeper would read the row it adds to the header as content moving under the reader and
  // scroll the board to compensate. It is the page settling, not the reader's place moving.
  useLayoutEffect(() => stillScrolling(), [])

  /**
   * Which column is in view, read once the flow is still: the visible column whose left edge is
   * nearest the scroller's. Read at rest rather than on every crossing, so a smooth scroll that
   * passes three columns does not mark each of them on its way.
   */
  const settle = useCallback((visible: ReadonlySet<HTMLElement>) => {
    const el = scroller.current
    if (!el) return
    const pad = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0
    const edge = el.getBoundingClientRect().left + pad
    const port = el.getBoundingClientRect()
    if (pinned.current) {
      const target = columnEl(el, pinned.current)
      const box = target?.getBoundingClientRect()
      if (box && box.left >= port.left - 1 && box.right <= port.right + 1) {
        setCurrent(pinned.current)
        return
      }
      pinned.current = null
    }
    const pool = visible.size > 0 ? [...visible] : [...el.querySelectorAll<HTMLElement>('[data-column-id]')]
    let best: HTMLElement | null = null
    let distance = Infinity
    for (const column of pool) {
      const d = Math.abs(column.getBoundingClientRect().left - edge)
      if (d < distance) {
        distance = d
        best = column
      }
    }
    if (best?.dataset.columnId) setCurrent(best.dataset.columnId)
  }, [scroller])

  // The columns in view, kept by an observer rooted on the flow's own scroller; the choice among
  // them waits for the scroll to end.
  useEffect(() => {
    const el = scroller.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const visible = new Set<HTMLElement>()
    let timer = 0
    const later = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => settle(visible), 90)
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const target = entry.target as HTMLElement
          if (entry.isIntersecting) visible.add(target)
          else visible.delete(target)
        }
        later()
      },
      { root: el, threshold: [0, 0.5, 1] },
    )
    for (const column of el.querySelectorAll<HTMLElement>('[data-column-id]')) observer.observe(column)
    const now = () => {
      window.clearTimeout(timer)
      settle(visible)
    }
    // A finger on the flow is the reader taking over: a column asked for earlier no longer holds.
    const release = () => {
      pinned.current = null
    }
    el.addEventListener('scroll', later, { passive: true })
    el.addEventListener('scrollend', now)
    el.addEventListener('touchstart', release, { passive: true })
    el.addEventListener('wheel', release, { passive: true })
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
      el.removeEventListener('scroll', later)
      el.removeEventListener('scrollend', now)
      el.removeEventListener('touchstart', release)
      el.removeEventListener('wheel', release)
    }
    // `ids` and `collapsed` change which elements are columns and how wide they are.
  }, [scroller, settle, ids, collapsed])

  // The current column's name stays in the strip's own view.
  useEffect(() => {
    const nav = navRef.current
    const button = current ? nav?.querySelector<HTMLElement>(`[data-strip-id="${CSS.escape(current)}"]`) : null
    if (!nav || !button) return
    const port = nav.getBoundingClientRect()
    const box = button.getBoundingClientRect()
    if (box.left >= port.left && box.right <= port.right) return
    const left = nav.scrollLeft + (box.left - port.left) - (port.width - box.width) / 2
    nav.scrollTo({ left, behavior: reducedMotion() ? 'auto' : 'smooth' })
  }, [current])

  const go = (id: string) => {
    const el = scroller.current
    if (!el) return
    pinned.current = id
    setCurrent(id)
    const bring = () => {
      const column = columnEl(el, id)
      if (column) el.scrollTo({ left: leftOf(el, column), behavior: reducedMotion() ? 'auto' : 'smooth' })
    }
    if (collapsed[id] === true) {
      // A folded column is reached by opening it: it becomes a page, and then the flow goes there.
      toggleCollapse(id)
      requestAnimationFrame(() => requestAnimationFrame(bring))
    } else bring()
  }

  return (
    <nav
      ref={navRef}
      aria-label={`Columns of ${name}`}
      data-column-strip
      className="-mx-1.5 flex overflow-x-auto overscroll-x-contain border-t border-slate-200/70 px-0.5 [scrollbar-width:none] short:mx-0 short:border-t-0 short:border-l [&::-webkit-scrollbar]:hidden"
    >
      {columns.map((column) => {
        const here = column.id === current
        const over = column.state === 'over'
        const crowded = over && discovery
        const at = column.state === 'at'
        const discoveryAt = at && discovery
        const count = `${column.count}${column.limit !== null ? `/${column.limit}` : ''}`
        const load =
          column.limit !== null ? `${column.count} of ${column.limit}` : `${column.count}`
        return (
          <button
            key={column.id}
            type="button"
            data-strip-id={column.id}
            data-wip={column.state === 'ok' ? undefined : column.state}
            aria-current={here ? 'true' : undefined}
            aria-label={`${column.name} — ${load}${crowded ? ', crowded' : over ? ', over its limit' : at ? ', at its limit' : ''}`}
            onClick={() => go(column.id)}
            className="tap group flex shrink-0 items-center justify-center px-0.5 focus-visible:outline-none"
          >
            <span
              className={cn(
                'flex h-7 max-w-[14rem] items-center gap-1.5 rounded-full px-2.5 text-meta font-medium transition group-focus-visible:ring-2 group-focus-visible:ring-indigo-500',
                crowded
                  ? 'bg-violet-100 text-violet-900 ring-1 ring-violet-300'
                  : over
                    ? 'bg-solid-rose-600 text-white'
                    : here
                      ? 'bg-solid-indigo-600 text-white'
                      : 'text-slate-600 group-hover:bg-slate-100 group-hover:text-slate-900',
                // The current column over its limit keeps the alarm's colour and gains the edge.
                over && here && !crowded && 'ring-2 ring-slate-900 ring-offset-1 ring-offset-white',
                crowded && here && 'ring-2 ring-violet-400 ring-offset-1 ring-offset-surface',
              )}
            >
              {over && !crowded && <AlertTriangle data-wip-mark size={12} aria-hidden className="shrink-0 text-[#fde047]" />}
              <span data-strip-name className={cn('min-w-0 truncate', (here || over) && 'font-semibold')}>
                {column.name}
              </span>
              <span
                data-strip-count
                className={cn(
                  'shrink-0 rounded-full px-1.5 text-micro font-semibold leading-4 tabular-nums',
                  crowded
                    ? 'bg-surface/80 text-violet-900 ring-1 ring-violet-300'
                    : over || here
                      ? at
                        ? discoveryAt
                          ? 'bg-surface/80 text-slate-700 ring-1 ring-slate-300'
                          : WIP_PILL.at
                        : 'bg-white/20 text-white'
                      : at
                        ? discoveryAt
                          ? 'bg-surface/80 text-slate-700 ring-1 ring-slate-300'
                          : WIP_PILL.at
                        : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
                )}
              >
                {count}
              </span>
            </span>
          </button>
        )
      })}
    </nav>
  )
}
