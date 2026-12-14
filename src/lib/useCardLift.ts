import { useEffect, useRef, useState } from 'react'
import { HOLD_MS, holdElapsed, move as touchMove, press, release } from '@/domain/touchLift'
import { edgeScroll } from './edgeScroll'
import { whenLiftLost } from './liftEnd'
import { matches } from './viewport'

/**
 * The card in the air. Carried in state rather than in a `dataTransfer`, because the surface
 * draws the lifted card itself and a pointer drag has no `dataTransfer` to read from.
 */
export interface CardDrag {
  itemId: string
  /** The card's markup, captured at the moment of the lift. */
  html: string
  width: number
  height: number
  /** Where inside the card it was grabbed, so the lifted card does not jump to the cursor. */
  grabX: number
  grabY: number
  /** The pointer, kept up to date as the drag moves. */
  x: number
  y: number
}

/**
 * A touch listener the browser has to wait for, kept on the window while a board that lifts cards
 * by touch is on screen.
 *
 * A browser decides when a finger goes down whether it may scroll without asking the page. The lift
 * comes later, and the listener that stops the scroll is only added then — too late to be asked,
 * unless one was already there. This one does nothing itself; it is what makes the later one count.
 * Only where there is a finger to lift with, so a mouse-only desktop scrolls as it always did.
 */
let armed = 0
const noop = () => {}
function armTouch(): () => void {
  if (!matches('(any-pointer: coarse)')) return () => {}
  if (armed++ === 0) window.addEventListener('touchmove', noop, { passive: false })
  return () => {
    if (--armed === 0) window.removeEventListener('touchmove', noop)
  }
}

/**
 * Lifting a card with the pointer, for any surface that draws one.
 *
 * With the pointer rather than the browser's drag-and-drop, because a native drag is cancelled
 * the moment its source element leaves the document — and taking the card out of its lane is the
 * whole point of the lift. One implementation, so a card on either surface behaves the same way:
 * it is a press that has moved, so a press that stays put is still a click, and the click that
 * follows a drag is swallowed rather than opening the thing you just put down.
 *
 * A finger is not a mouse, and the pointer's own type says which one pressed — not the size of the
 * window, so a laptop with a touch screen gets both. A mouse lifts once it has moved a few pixels.
 * A finger or a pen lifts only when it has been held still (`src/domain/touchLift.ts`): until then
 * the browser owns the press, so a swipe that starts on a card scrolls. Let go where it lifted, a
 * held card asks for its menu (`onHoldRelease`).
 *
 * Held at a flow's side or the board's top or bottom, a card in the air scrolls what is under it
 * (`edgeScroll`), by mouse or by touch, and the drop target is worked out again after each scroll.
 *
 * The hook owns the lift and the gesture. Where the card *lands* is the caller's, because that
 * is the one thing the two surfaces do not agree about — a card drops at a position in a lane, an
 * initiative into a cell of its own section.
 */
export function useCardLift({
  onMove,
  onDrop,
  onHoldRelease,
}: {
  /**
   * The pointer, while a card is in the air — the caller resolves what is under it. The lifted
   * card's id and height ride along because the listener is registered once, at pointerdown: a
   * callback that read `lift` through its own closure would see null for the whole drag, and the
   * gap a lift leaves is the card's own shape.
   */
  onMove?: (itemId: string, x: number, y: number, height: number) => void
  onDrop: (itemId: string, x: number, y: number) => void
  /** A card held by touch and let go without moving: the card's menu, at the finger. */
  onHoldRelease?: (itemId: string, x: number, y: number) => void
}) {
  const [lift, setLift] = useState<CardDrag | null>(null)
  // A press that became a drag must not also be a click, or the card would open its panel the
  // moment it was put down.
  const justDragged = useRef(false)

  useEffect(armTouch, [])

  const snapshot = (el: HTMLElement, itemId: string, rect: DOMRect, grabX: number, grabY: number, x: number, y: number): CardDrag => ({
    itemId,
    // A snapshot, so the card in the air is the card rather than an impression of it.
    html: el.outerHTML,
    width: rect.width,
    height: rect.height,
    grabX,
    grabY,
    x,
    y,
  })

  /** Swallow the click that follows a gesture, for as long as one could still arrive. */
  const settle = (ms: number) => {
    justDragged.current = true
    setTimeout(() => {
      justDragged.current = false
    }, ms)
  }

  const startMouse = (e: React.PointerEvent, itemId: string) => {
    const el = e.currentTarget as HTMLElement
    const rect = el.getBoundingClientRect()
    const grabX = e.clientX - rect.left
    const grabY = e.clientY - rect.top
    const origin = { x: e.clientX, y: e.clientY }
    let last = origin
    let dragging = false
    const edges = edgeScroll(() => onMove?.(itemId, last.x, last.y, rect.height))

    const move = (ev: PointerEvent) => {
      last = { x: ev.clientX, y: ev.clientY }
      if (!dragging) {
        // A press is not a drag until it has moved.
        if (Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y) < 5) return
        dragging = true
        setLift(snapshot(el, itemId, rect, grabX, grabY, ev.clientX, ev.clientY))
      }
      setLift((d) => (d ? { ...d, x: ev.clientX, y: ev.clientY } : d))
      onMove?.(itemId, ev.clientX, ev.clientY, rect.height)
      edges.update(ev.clientX, ev.clientY)
    }

    const finish = (ev: PointerEvent, put: boolean) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      edges.stop()
      if (!dragging) return
      if (put) onDrop(itemId, ev.clientX, ev.clientY)
      setLift(null)
      // The click that follows this press arrives in the same turn.
      settle(0)
    }
    const up = (ev: PointerEvent) => finish(ev, true)
    const cancel = (ev: PointerEvent) => finish(ev, false)

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
  }

  const startTouch = (e: React.PointerEvent, itemId: string) => {
    const el = e.currentTarget as HTMLElement
    const pointerId = e.pointerId
    const rect = el.getBoundingClientRect()
    const grabX = e.clientX - rect.left
    const grabY = e.clientY - rect.top
    let gesture = press(e.clientX, e.clientY, performance.now())
    let last = { x: e.clientX, y: e.clientY }
    const edges = edgeScroll(() => onMove?.(itemId, last.x, last.y, rect.height))

    // While the finger is down nothing on the card is selected and no callout appears: a hold is
    // how a phone selects text, and here it is how a card is lifted.
    const style = el.style
    const before = { select: style.userSelect, webkit: style.webkitUserSelect }
    style.userSelect = 'none'
    style.webkitUserSelect = 'none'
    // The browser's menu for a long press is not the card's: the card's own opens on release. This
    // press's own listener, so that one press ending cannot take away the next one's.
    const noMenu = (event: Event) => {
      event.preventDefault()
      event.stopPropagation()
    }
    window.addEventListener('contextmenu', noMenu, true)

    // Cancels the browser's own answer to this touch: its scroll, and the click and mouse events
    // after it. This press's own function, so a second finger's press ending takes away its own block
    // and never this one's.
    const hush = (event: Event) => {
      if (event.cancelable) event.preventDefault()
    }

    // The finger's last word, once the card has lifted. A browser that still calls a short hold a
    // tap sends a click after it, and the click would land on whatever the lift put under the
    // finger — the menu's veil, or the card that was just put down. Cancelling the touch's end is
    // what stops that click; it is taken off as soon as it has been heard, so the next tap is a tap.
    const targets: EventTarget[] = [el, window]
    const ended = (event: Event) => {
      hush(event)
      for (const target of targets) target.removeEventListener('touchend', ended)
    }

    const takeOff = () => {
      setLift(snapshot(el, itemId, rect, grabX, grabY, last.x, last.y))
      // The card is in the hand: say so to the hand as well as the eye.
      if (typeof navigator.vibrate === 'function') navigator.vibrate(10)
      // From here on the finger moves the card, not the page. The card is taken out of its lane
      // as it lifts, and a touch keeps aiming at the element it began on even once that has left
      // the document — so the card itself listens as well as the window.
      for (const target of targets) {
        target.addEventListener('touchmove', hush, { passive: false })
        target.addEventListener('touchend', ended, { passive: false })
      }
      onMove?.(itemId, last.x, last.y, rect.height)
      edges.update(last.x, last.y)
    }

    const timer = window.setTimeout(() => {
      const next = holdElapsed(gesture)
      if (next.phase === gesture.phase) return
      gesture = next
      takeOff()
    }, HOLD_MS)

    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      last = { x: ev.clientX, y: ev.clientY }
      const was = gesture.phase
      gesture = touchMove(gesture, ev.clientX, ev.clientY, performance.now())
      if (gesture.phase === 'abandoned') {
        // A scroll: the browser has it, and the card was never lifted.
        finish()
        return
      }
      if (was === 'pressed' && gesture.phase === 'lifted') takeOff()
      if (gesture.phase === 'pressed') return
      setLift((d) => (d ? { ...d, x: ev.clientX, y: ev.clientY } : d))
      onMove?.(itemId, ev.clientX, ev.clientY, rect.height)
      edges.update(ev.clientX, ev.clientY)
    }

    // Called by the pointer's end and by every fallback for it, so the second call does nothing.
    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      stopFallbacks()
      window.clearTimeout(timer)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      edges.stop()
      for (const target of targets) target.removeEventListener('touchmove', hush)
      // The touch ends just after its pointer does: its listener waits for it. A pen sends none,
      // so it does not wait long.
      setTimeout(() => {
        for (const target of targets) target.removeEventListener('touchend', ended)
      }, 100)
      style.userSelect = before.select
      style.webkitUserSelect = before.webkit
      // A phone may send its own long-press menu after the finger is up; it is still not wanted.
      setTimeout(() => window.removeEventListener('contextmenu', noMenu, true), 600)
      if (gesture.phase === 'lifted' || gesture.phase === 'moved') setLift(null)
    }

    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      const outcome = release(gesture)
      finish()
      if (outcome === 'drop') onDrop(itemId, ev.clientX, ev.clientY)
      else if (outcome === 'menu') onHoldRelease?.(itemId, ev.clientX, ev.clientY)
      // A tap is a click and opens the card; after a drop or a menu, a click that slips through
      // must not open it as well.
      if (outcome === 'drop' || outcome === 'menu') settle(400)
    }
    const cancel = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return
      finish()
    }

    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    // If neither pointer event ever arrives, the touch's own end or the page being hidden puts the
    // card back, rather than leaving it in the air and the page unable to scroll.
    const stopFallbacks = whenLiftLost(targets, document, finish)
  }

  const start = (e: React.PointerEvent, itemId: string) => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') startTouch(e, itemId)
    else startMouse(e, itemId)
  }

  return { lift, start, justDragged }
}
