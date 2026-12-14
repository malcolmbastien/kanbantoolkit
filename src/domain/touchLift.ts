/**
 * What a finger on a card means, decided from where it is and how long it has been there.
 *
 * A mouse lifts a card the moment it moves; a finger cannot, because a finger that moves is how a
 * phone scrolls. So a press by touch is nothing yet: the browser owns it, and a press that travels
 * beyond the slop before the hold is up was a scroll and never lifts. A press held within the slop
 * for the hold lifts the card. Lifted, it is a drag once it leaves the slop, and a press let go
 * without leaving it asked for the card's menu. A press let go before the hold was a tap.
 *
 * Pure, so the gesture can be read without a browser: the hook feeds it the pointer and the clock.
 */

/** How long a finger must stay put to lift a card. */
export const HOLD_MS = 350
/** How far a finger may wander, in CSS px, and still be holding still. */
export const SLOP_PX = 10

export type TouchPhase = 'pressed' | 'lifted' | 'moved' | 'abandoned'

export interface TouchPress {
  phase: TouchPhase
  x0: number
  y0: number
  t0: number
}

export function press(x: number, y: number, t: number): TouchPress {
  return { phase: 'pressed', x0: x, y0: y, t0: t }
}

const beyond = (p: TouchPress, x: number, y: number) => Math.hypot(x - p.x0, y - p.y0) > SLOP_PX

/**
 * A move at time t. Before the hold: beyond the slop abandons (the browser scrolls); within it, a
 * move that arrives once the hold is up lifts — the timer is only a wake-up, the hold is the time.
 * After the lift: beyond the slop it is a drag, and a drag stays one wherever it goes.
 */
export function move(p: TouchPress, x: number, y: number, t: number): TouchPress {
  if (p.phase === 'pressed') {
    if (beyond(p, x, y)) return { ...p, phase: 'abandoned' }
    return t - p.t0 >= HOLD_MS ? holdElapsed(p) : p
  }
  if (p.phase === 'lifted' && beyond(p, x, y)) return { ...p, phase: 'moved' }
  return p
}

/** The hold timer firing: lifts a press that is still within the slop. */
export function holdElapsed(p: TouchPress): TouchPress {
  return p.phase === 'pressed' ? { ...p, phase: 'lifted' } : p
}

export type Release = 'tap' | 'menu' | 'drop' | 'none'

/** pressed → 'tap'; lifted and never moved → 'menu'; moved → 'drop'; abandoned → 'none'. */
export function release(p: TouchPress): Release {
  switch (p.phase) {
    case 'pressed':
      return 'tap'
    case 'lifted':
      return 'menu'
    case 'moved':
      return 'drop'
    case 'abandoned':
      return 'none'
  }
}
