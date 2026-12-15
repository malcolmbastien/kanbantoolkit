import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { whenLiftLost } from './liftEnd'

/** A touch event as the browser sends it: `touches` are the fingers still on the screen. */
function touchEvent(type: 'touchend' | 'touchcancel', fingersLeft = 0): Event {
  const event = new Event(type)
  Object.defineProperty(event, 'touches', { value: { length: fingersLeft } })
  return event
}

function fakePage(): EventTarget & { visibilityState: DocumentVisibilityState } {
  return Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState })
}

describe('whenLiftLost', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('ends the press when the browser cancels the touch, after the pointer has had its turn', () => {
    const win = new EventTarget()
    const end = vi.fn()
    whenLiftLost([win], fakePage(), end)
    win.dispatchEvent(touchEvent('touchcancel'))
    expect(end).not.toHaveBeenCalled()
    vi.runAllTimers()
    expect(end).toHaveBeenCalledTimes(1)
  })

  it('ends the press when the last finger leaves, and only then', () => {
    const win = new EventTarget()
    const end = vi.fn()
    whenLiftLost([win], fakePage(), end)
    win.dispatchEvent(touchEvent('touchend', 1))
    vi.runAllTimers()
    expect(end).not.toHaveBeenCalled()
    win.dispatchEvent(touchEvent('touchend', 0))
    vi.runAllTimers()
    expect(end).toHaveBeenCalledTimes(1)
  })

  it('hears the touch on the card as well as on the window, and ends once', () => {
    const win = new EventTarget()
    const card = new EventTarget()
    const end = vi.fn()
    whenLiftLost([card, win], fakePage(), end)
    card.dispatchEvent(touchEvent('touchcancel'))
    win.dispatchEvent(touchEvent('touchcancel'))
    vi.runAllTimers()
    expect(end).toHaveBeenCalledTimes(1)
  })

  it('ends the press when the page is hidden, not when it is shown', () => {
    const page = fakePage()
    const end = vi.fn()
    whenLiftLost([new EventTarget()], page, end)
    page.dispatchEvent(new Event('visibilitychange'))
    expect(end).not.toHaveBeenCalled()
    page.visibilityState = 'hidden'
    page.dispatchEvent(new Event('visibilitychange'))
    expect(end).toHaveBeenCalledTimes(1)
  })

  it('stops listening, and drops an end still waiting, once the press is over', () => {
    const win = new EventTarget()
    const page = fakePage()
    const end = vi.fn()
    const stop = whenLiftLost([win], page, end)
    win.dispatchEvent(touchEvent('touchcancel'))
    stop()
    vi.runAllTimers()
    win.dispatchEvent(touchEvent('touchend'))
    page.visibilityState = 'hidden'
    page.dispatchEvent(new Event('visibilitychange'))
    vi.runAllTimers()
    expect(end).not.toHaveBeenCalled()
  })
})
