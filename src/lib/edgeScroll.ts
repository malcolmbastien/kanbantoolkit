/**
 * The board moving under a card in the air when the card is held at its edge.
 *
 * On a phone a flow shows one column, so a column that is not on screen is only reachable if the
 * flow comes to the card: held within `FLOW_EDGE_PX` of a flow's side for `FLOW_DWELL_MS`, the flow
 * moves one column that way, and again for as long as the card stays. Near the top or bottom of the
 * board the board scrolls at a steady pace, so a flow below the fold can be reached too. A mouse gets
 * the same, because a wide board can be wider than its window.
 *
 * Every scroll changes what is under the card without the pointer moving, so `onScroll` is called
 * after each one: the caller works out the drop target again from where the pointer still is.
 */

/** How close to a flow's side a card must be held to page it. */
export const FLOW_EDGE_PX = 40
/** How long a card must stay there before the flow moves, and between moves. */
export const FLOW_DWELL_MS = 500
/** How close to the board's top or bottom a card makes it scroll. */
export const BOARD_EDGE_PX = 56
/** The board's pace while it scrolls under a card: px per frame, roughly 600 px a second. */
const BOARD_STEP_PX = 10
/** How long a card must rest at the board's top or bottom before it starts to scroll. */
const BOARD_DWELL_MS = 250

export interface EdgeScroll {
  /** The pointer has moved: start, keep or stop each scroll by where it now is. */
  update: (x: number, y: number) => void
  /** The card is down: no scroll outlives the gesture. */
  stop: () => void
}

/** The flow scroller whose band the pointer is in, counting the strip just outside its sides. */
function flowAt(x: number, y: number): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>('[data-flow-scroll]')) {
    const r = el.getBoundingClientRect()
    if (y < r.top || y > r.bottom) continue
    if (x < r.left - FLOW_EDGE_PX || x > r.right + FLOW_EDGE_PX) continue
    return el
  }
  return null
}

/** Which way a flow would page for a pointer at x: towards the side it is near, if it can go. */
function sideOf(el: HTMLElement, x: number): -1 | 0 | 1 {
  const r = el.getBoundingClientRect()
  // A scroller may reach past the window (a phone's flow bleeds into the page margin); its side is
  // where a finger can be.
  const left = Math.max(r.left, 0)
  const right = Math.min(r.right, window.innerWidth)
  if (x <= left + FLOW_EDGE_PX && el.scrollLeft > 0) return -1
  if (x >= right - FLOW_EDGE_PX && el.scrollLeft + el.clientWidth < el.scrollWidth - 1) return 1
  return 0
}

/**
 * Move a flow by one column: bring the next column's left edge to where the columns come to rest.
 * A flow whose columns are not marked moves by most of its width instead.
 */
function page(el: HTMLElement, dir: -1 | 1): void {
  const port = el.getBoundingClientRect()
  const padding = parseFloat(getComputedStyle(el).scrollPaddingLeft)
  const rest = port.left + (Number.isFinite(padding) ? padding : 0)
  const offsets = [...el.querySelectorAll<HTMLElement>('[data-column-id]')].map(
    (column) => column.getBoundingClientRect().left - rest,
  )
  const ahead = dir > 0 ? offsets.filter((d) => d > 1) : offsets.filter((d) => d < -1)
  const step = ahead.length > 0 ? (dir > 0 ? Math.min(...ahead) : Math.max(...ahead)) : dir * el.clientWidth * 0.8
  el.scrollLeft += step
}

/** Which way the board would scroll for a pointer at y, if it can. */
function boardDir(board: HTMLElement, y: number): -1 | 0 | 1 {
  const r = board.getBoundingClientRect()
  const top = Math.max(r.top, 0)
  const bottom = Math.min(r.bottom, window.innerHeight)
  if (y <= top + BOARD_EDGE_PX && board.scrollTop > 0) return -1
  if (y >= bottom - BOARD_EDGE_PX && board.scrollTop + board.clientHeight < board.scrollHeight - 1) return 1
  return 0
}

export function edgeScroll(onScroll: () => void): EdgeScroll {
  let side: { el: HTMLElement; dir: -1 | 1; timer: number } | null = null
  let vertical: { board: HTMLElement; dir: -1 | 1; frame: number; delay: number } | null = null
  let at = { x: 0, y: 0 }

  const stopSide = () => {
    if (side) window.clearInterval(side.timer)
    side = null
  }
  const stopVertical = () => {
    if (!vertical) return
    window.clearTimeout(vertical.delay)
    if (vertical.frame) window.cancelAnimationFrame(vertical.frame)
    vertical = null
  }

  const tick = () => {
    if (!vertical) return
    const dir = boardDir(vertical.board, at.y)
    if (dir !== vertical.dir) {
      stopVertical()
      return
    }
    vertical.board.scrollTop += dir * BOARD_STEP_PX
    onScroll()
    vertical.frame = window.requestAnimationFrame(tick)
  }

  return {
    update(x, y) {
      at = { x, y }

      const flow = flowAt(x, y)
      const dir = flow ? sideOf(flow, x) : 0
      if (!flow || dir === 0) stopSide()
      else if (!side || side.el !== flow || side.dir !== dir) {
        stopSide()
        const el = flow
        const timer = window.setInterval(() => {
          // The far end may have arrived since the last move: stop rather than push at it.
          if (sideOf(el, at.x) !== dir) {
            stopSide()
            return
          }
          page(el, dir)
          onScroll()
        }, FLOW_DWELL_MS)
        side = { el, dir, timer }
      }

      const board = document.querySelector<HTMLElement>('[data-board-scroll]')
      const vdir = board ? boardDir(board, y) : 0
      if (!board || vdir === 0) stopVertical()
      else if (!vertical || vertical.dir !== vdir) {
        stopVertical()
        const next = { board, dir: vdir, frame: 0, delay: 0 }
        // A short rest before moving: a quick drag across the board's edge must not scroll the
        // target out from under the drop point.
        next.delay = window.setTimeout(() => {
          if (vertical !== next) return
          next.delay = 0
          next.frame = window.requestAnimationFrame(tick)
        }, BOARD_DWELL_MS)
        vertical = next
      }
    },
    stop() {
      stopSide()
      stopVertical()
    },
  }
}
