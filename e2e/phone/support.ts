import type { CDPSession, Page } from '@playwright/test'

/**
 * What the phone specs share: the audits every screen must pass, and touch input that is real.
 *
 * The audits run in the page and return one readable line per offender, so a failing assertion
 * names the control. The touch helpers go through the DevTools protocol rather than
 * `page.touchscreen` (which can only tap): `Input.dispatchTouchEvent` makes Chromium scroll as a
 * phone does and send `pointerType: 'touch'`, which is what the board's gestures listen for.
 */

export type Point = { x: number; y: number }

/** A board's address. Atlas is the demo's team board. */
export const board = (id = 'b-atlas'): string => `/app?board=${id}`

/**
 * Controls drawn under the touch floor: 44 × 44 CSS px, or 24 × 24 inside a card and inside an
 * element marked `data-dense`. Hidden, `sr-only` and fully clipped controls do not count, and a
 * native checkbox or radio is fine when the label around it is at least 44 px tall.
 */
export function smallTargets(page: Page, opts: { within?: string } = {}): Promise<string[]> {
  return page.evaluate((within) => {
    const CONTROLS = [
      'button',
      'a[href]',
      'input:not([type=hidden])',
      'select',
      'textarea',
      'summary',
      '[role=button]',
      '[role=radio]',
      '[role=tab]',
      '[role=menuitem]',
      '[role=menuitemradio]',
      '[role=option]',
      '[role=checkbox]',
    ].join(',')
    const roots = within ? [...document.querySelectorAll(within)] : [document.documentElement]
    const seen = new Set<Element>()
    const found: string[] = []
    const cuts = (v: string) => v === 'hidden' || v === 'clip'

    // Cut off by an ancestor that clips without a way to scroll in: it cannot be pressed at all.
    const clipped = (rect: DOMRect, el: Element): boolean => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        const style = getComputedStyle(p)
        if (!cuts(style.overflowX) && !cuts(style.overflowY)) continue
        const box = p.getBoundingClientRect()
        const outX = cuts(style.overflowX) && (rect.right <= box.left || rect.left >= box.right)
        const outY = cuts(style.overflowY) && (rect.bottom <= box.top || rect.top >= box.bottom)
        if (outX || outY) return true
      }
      return false
    }

    for (const root of roots) {
      for (const el of root.querySelectorAll(CONTROLS)) {
        if (seen.has(el)) continue
        seen.add(el)
        if (el.closest('.sr-only')) continue
        if (!el.checkVisibility({ checkVisibilityCSS: true })) continue
        const rect = el.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) continue
        if (clipped(rect, el)) continue
        if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) {
          const label = el.labels?.[0] ?? el.closest('label')
          if (label && label.getBoundingClientRect().height >= 44) continue
        }
        const floor = el.closest('[data-card-id], [data-dense]') ? 24 : 44
        if (rect.width >= floor - 0.5 && rect.height >= floor - 0.5) continue
        const role = el.getAttribute('role')
        const name = (
          el.getAttribute('aria-label') ||
          el.textContent?.trim() ||
          el.getAttribute('title') ||
          el.getAttribute('placeholder') ||
          ''
        )
          .replace(/\s+/g, ' ')
          .slice(0, 40)
        found.push(
          `${el.tagName.toLowerCase()}${role ? `[role=${role}]` : ''} "${name}" ${Math.round(rect.width)}x${Math.round(rect.height)} (floor ${floor}) at ${Math.round(rect.left)},${Math.round(rect.top)}`,
        )
      }
    }
    return found
  }, opts.within ?? null)
}

/** Fields drawn under 16 px: a phone's browser zooms into those when they take focus. */
export function smallFields(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const FIELDS =
      'input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([type=reset]):not([type=file]):not([type=image]):not([type=color]), textarea, select, [contenteditable]:not([contenteditable=false])'
    const found: string[] = []
    for (const el of document.querySelectorAll(FIELDS)) {
      if (el.closest('.sr-only')) continue
      if (!el.checkVisibility({ checkVisibilityCSS: true })) continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      const size = parseFloat(getComputedStyle(el).fontSize)
      if (size >= 16) continue
      const name = (el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.textContent?.trim() || '').slice(0, 40)
      found.push(`${el.tagName.toLowerCase()} "${name}" ${size}px`)
    }
    return found
  })
}

/** How far the page reaches past the window's right edge, in CSS px. Zero or less is fine. */
export function pageOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
}

const sessions = new WeakMap<Page, Promise<CDPSession>>()

function session(page: Page): Promise<CDPSession> {
  let found = sessions.get(page)
  if (!found) {
    found = page.context().newCDPSession(page)
    sessions.set(page, found)
  }
  return found
}

async function touch(page: Page, type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', at?: Point): Promise<void> {
  const cdp = await session(page)
  await cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: at ? [{ x: at.x, y: at.y, id: 1 }] : [],
  })
}

/** Press and keep the finger down for `ms`, then lift: a long press. */
export async function hold(page: Page, at: Point, ms: number): Promise<void> {
  await touch(page, 'touchStart', at)
  await page.waitForTimeout(ms)
  await touch(page, 'touchEnd')
}

/**
 * Press and hold for `ms`, move a little, and have the browser cancel the touch instead of the
 * finger lifting: what a system gesture, an incoming call or a lost capture does to a press.
 */
export async function holdThenCancel(page: Page, at: Point, ms: number): Promise<void> {
  await touch(page, 'touchStart', at)
  await page.waitForTimeout(ms)
  await touch(page, 'touchMove', { x: at.x + 20, y: at.y })
  await page.waitForTimeout(50)
  await touch(page, 'touchCancel')
}

/** Move a finger that is already down from one point to another in `steps` equal moves. */
async function slide(page: Page, from: Point, to: Point, steps: number): Promise<void> {
  for (let i = 1; i <= steps; i++) {
    await touch(page, 'touchMove', {
      x: from.x + ((to.x - from.x) * i) / steps,
      y: from.y + ((to.y - from.y) * i) / steps,
    })
    await page.waitForTimeout(16)
  }
}

/**
 * Press, hold for `holdMs` (default 600, longer than any hold-to-lift delay), move to the target in
 * `steps` equal moves, stay there for `dwellMs`, then lift. With `holdMs: 0` the browser may take
 * the moves over as a scroll, which is what a swipe is. With `release`, the finger moves on from the
 * target to that point after the dwell and lifts there: a card held at an edge, then put down.
 */
export async function touchDrag(
  page: Page,
  from: Point,
  to: Point,
  opts: { holdMs?: number; steps?: number; dwellMs?: number; release?: Point } = {},
): Promise<void> {
  const { holdMs = 600, steps = 12, dwellMs = 100, release } = opts
  await touch(page, 'touchStart', from)
  if (holdMs > 0) await page.waitForTimeout(holdMs)
  await slide(page, from, to, steps)
  if (dwellMs > 0) await page.waitForTimeout(dwellMs)
  if (release) {
    await slide(page, to, release, steps)
    await page.waitForTimeout(100)
  }
  await touch(page, 'touchEnd')
}

/** A quick flick from one point to another, which the browser turns into a scroll. */
export function swipe(page: Page, from: Point, to: Point, opts: { steps?: number } = {}): Promise<void> {
  return touchDrag(page, from, to, { holdMs: 0, steps: opts.steps ?? 10, dwellMs: 0 })
}
