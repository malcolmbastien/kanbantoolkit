import { expect, test, type Page } from '@playwright/test'
import { board, hold, pageOverflow, smallFields, smallTargets, swipe, touchDrag } from './support'

/**
 * The ground every phone screen stands on: nothing scrolls sideways, a field does not make the
 * browser zoom, the type steps are the phone's, and the touch input the later specs rely on is
 * real touch input.
 */

const VIEWS = [
  '/app',
  board(),
  `${board()}&view=discovery`,
  `${board()}&view=end-to-end`,
  `${board()}&view=dashboard`,
  `${board()}&view=timeline`,
  `${board()}&view=planning`,
  `${board()}&view=flow`,
  '/app?board=b-delivery&view=flow',
  `${board()}&view=archive`,
  `${board()}&view=search`,
]

for (const width of [390, 360]) {
  test(`the page does not scroll sideways at ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const url of VIEWS) {
      await page.goto(url)
      await page.waitForLoadState('networkidle')
      expect(await pageOverflow(page), url).toBeLessThanOrEqual(0)
    }
  })
}

test('a field does not zoom', async ({ page }) => {
  await page.goto(board())
  await page.locator('[data-card-id="st-invoice-numbering"]').first().click()
  await expect(page.getByRole('textbox').first()).toBeVisible()
  expect(await smallFields(page)).toEqual([])
})

const LIGHT_GROUND = '#e2e8f0'

const themeColours = (page: Page) =>
  page.locator('meta[name="theme-color"]').evaluateAll((metas) => metas.map((m) => m.getAttribute('content')))

test('the theme colour follows the theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/app')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect.poll(async () => (await themeColours(page)).every((c) => c !== '#ffffff' && c !== LIGHT_GROUND)).toBe(true)
  const dark = await themeColours(page)
  expect(dark.length).toBeGreaterThan(0)
  expect(new Set(dark).size).toBe(1)

  await page.evaluate(() => localStorage.setItem('kanbantoolkit-theme', 'light'))
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect.poll(() => themeColours(page)).toEqual(Array(dark.length).fill(LIGHT_GROUND))
})

test('the phone type scale', async ({ page }) => {
  const meta = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--text-meta').trim())
  await page.goto('/app')
  expect(await meta()).toBe('13px')
  await page.setViewportSize({ width: 1280, height: 800 })
  expect(await meta()).toBe('12px')
})

test('the touch audit finds a small control and passes a large one', async ({ page }) => {
  await page.goto('/app')
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div id="probe"><button style="width:20px;height:20px">s</button><button style="width:48px;height:48px">b</button></div>',
    )
  })
  const small = await smallTargets(page, { within: '#probe' })
  expect(small).toHaveLength(1)
  expect(small[0]).toContain('"s"')
})

type Seen = { type: string; kind: string; x: number; y: number }

/** Record pointer events, so input from a helper can be told from a mouse's. */
async function record(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __pointers: Seen[] }
    w.__pointers = []
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
      document.addEventListener(
        type,
        (e) => {
          const p = e as PointerEvent
          w.__pointers.push({ type, kind: p.pointerType, x: p.clientX, y: p.clientY })
        },
        true,
      )
    }
  })
}

const pointers = (page: Page) => page.evaluate(() => (window as unknown as { __pointers: Seen[] }).__pointers)

test('swipe scrolls as a phone does', async ({ page }) => {
  await page.goto(`${board()}&view=dashboard`)
  await page.waitForLoadState('networkidle')
  // A vertical scroller with something to scroll: the page itself or an element inside it.
  const at = await page.evaluate(() => {
    const el = [...document.querySelectorAll<HTMLElement>('*')].find((e) => {
      const style = getComputedStyle(e)
      return /auto|scroll/.test(style.overflowY) && e.scrollHeight > e.clientHeight + 40 && e.clientHeight > 200
    })
    if (!el) throw new Error('nothing on this screen scrolls vertically')
    el.setAttribute('data-test-scroller', '')
    const rect = el.getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.75 }
  })
  const top = () => page.locator('[data-test-scroller]').evaluate((el) => el.scrollTop)
  expect(await top()).toBe(0)
  await swipe(page, at, { x: at.x, y: at.y - 250 })
  await expect.poll(top).toBeGreaterThan(0)
})

test('hold is a touch press that stays down', async ({ page }) => {
  await page.goto('/app')
  await page.waitForLoadState('networkidle')
  await record(page)
  const started = Date.now()
  await hold(page, { x: 195, y: 400 }, 400)
  expect(Date.now() - started).toBeGreaterThanOrEqual(400)
  const seen = await pointers(page)
  expect(seen.find((p) => p.type === 'pointerdown')?.kind).toBe('touch')
  expect(seen.some((p) => p.type === 'pointerup' || p.type === 'pointercancel')).toBe(true)
})

test('touchDrag moves a held finger', async ({ page }) => {
  await page.goto('/app')
  await page.waitForLoadState('networkidle')
  // A surface that takes no scroll, so the browser leaves the moves to the page.
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div id="pad" style="position:fixed;inset:0;z-index:9999;touch-action:none"></div>',
    )
  })
  await record(page)
  await touchDrag(page, { x: 100, y: 300 }, { x: 300, y: 500 }, { holdMs: 200 })
  const seen = await pointers(page)
  expect(seen.filter((p) => p.type === 'pointerdown').map((p) => p.kind)).toEqual(['touch'])
  const moves = seen.filter((p) => p.type === 'pointermove')
  expect(moves.length).toBeGreaterThan(3)
  expect(moves.every((p) => p.kind === 'touch')).toBe(true)
  expect(Math.round(moves[moves.length - 1].x)).toBe(300)
  expect(Math.round(moves[moves.length - 1].y)).toBe(500)
  expect(seen[seen.length - 1].type).toBe('pointerup')
})
