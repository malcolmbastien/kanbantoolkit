import { describe, expect, it } from 'vitest'
import { HOLD_MS, SLOP_PX, holdElapsed, move, press, release } from './touchLift'

describe('a press by touch', () => {
  it('held in place and let go is the menu', () => {
    const p = holdElapsed(press(100, 100, 0))
    expect(p.phase).toBe('lifted')
    expect(release(p)).toBe('menu')
  })

  it('held, then moved far, is a drop', () => {
    let p = press(100, 100, 0)
    p = move(p, 104, 100, 100)
    expect(p.phase).toBe('pressed')
    p = holdElapsed(p)
    p = move(p, 160, 100, 500)
    expect(p.phase).toBe('moved')
    expect(release(p)).toBe('drop')
  })

  it('moved beyond the slop before the hold is a scroll, and never lifts', () => {
    let p = press(100, 100, 0)
    p = move(p, 130, 100, 100)
    expect(p.phase).toBe('abandoned')
    p = holdElapsed(p)
    expect(p.phase).toBe('abandoned')
    expect(release(p)).toBe('none')
  })

  it('let go early is a tap', () => {
    const p = press(100, 100, 0)
    // Released at 200 ms: the hold never elapsed.
    expect(release(p)).toBe('tap')
  })

  it('a small wobble after the lift is still the menu', () => {
    let p = holdElapsed(press(100, 100, 0))
    p = move(p, 106, 100, 450)
    expect(p.phase).toBe('lifted')
    expect(release(p)).toBe('menu')
  })

  it('a move that arrives after the hold time, still within the slop, lifts', () => {
    // The timer is only a wake-up: what lifts is time held in place.
    const p = move(press(100, 100, 0), 103, 100, HOLD_MS + 10)
    expect(p.phase).toBe('lifted')
  })

  it('the slop is a radius, not a box', () => {
    const p = move(press(0, 0, 0), SLOP_PX * 0.8, SLOP_PX * 0.8, 50)
    expect(p.phase).toBe('abandoned')
  })

  it('once moved, it stays a drag even back where it started', () => {
    let p = holdElapsed(press(100, 100, 0))
    p = move(p, 200, 100, 500)
    p = move(p, 100, 100, 600)
    expect(release(p)).toBe('drop')
  })
})
