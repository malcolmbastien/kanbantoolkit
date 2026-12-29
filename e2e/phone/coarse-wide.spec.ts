import { expect, test, type Page } from '@playwright/test'
import { openOverviewDetails } from '../support'
import { board, hold, pageOverflow, smallTargets, type Point } from './support'

/**
 * A coarse pointer is not a narrow window. A phone on its side (844 × 390) and a tablet (1024 × 768)
 * draw the wide bar and, on the tablet, the multi-column board — and every control there is still
 * pressed by a finger, so the touch floor holds there too. A phone on its side also has its notch at
 * a side and its home indicator at the foot, and the shell keeps clear of both.
 */

const STORE_KEY = 'kanbantoolkit-state-v3'
const menu = (page: Page) => page.locator('[data-card-menu][role="menu"]').first()

/** Atlas at Summary, so a card is a card rather than a Mini tile. */
async function openAtlas(page: Page, url = board()): Promise<void> {
  await page.goto(board())
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()
  await page.evaluate((key) => {
    const stored = JSON.parse(localStorage.getItem(key)!)
    stored.state.boardDetail = { ...stored.state.boardDetail, 'b-atlas': 'summary' }
    localStorage.setItem(key, JSON.stringify(stored))
  }, STORE_KEY)
  await page.goto(url)
  await expect(page.locator('[data-top-bar]')).toBeVisible()
  await page.waitForLoadState('networkidle')
}

/** Hold the first Committed card still and let go: on a wide layout its menu opens as a popover. */
async function holdForMenu(page: Page): Promise<void> {
  const card = page.locator('[data-card-id]:not([data-card-initiative])').first()
  await card.scrollIntoViewIfNeeded()
  const box = (await card.boundingBox())!
  const at: Point = { x: box.x + box.width / 2, y: box.y + Math.min(box.height / 2, 24) }
  await hold(page, at, 600)
  await expect(menu(page)).toBeVisible()
}

/** Every control of the top bar sits inside the window, none on top of another. */
async function barFits(page: Page): Promise<void> {
  const boxes = await page.locator('[data-top-bar]').evaluate((bar) => {
    const width = window.innerWidth
    const nav = bar.querySelector('[data-board-nav]')
    return [...bar.querySelectorAll<HTMLElement>('button, input, a[href]')]
      .filter((el) => el.checkVisibility() && !el.closest('.sr-only'))
      // The views may scroll inside their own strip; that strip is what must fit.
      .filter((el) => !nav || !nav.contains(el) || el === nav.querySelector('[data-board-picker]'))
      .map((el) => {
        const r = el.getBoundingClientRect()
        return { left: r.left, right: r.right, width }
      })
  })
  for (const box of boxes) {
    expect(box.left).toBeGreaterThanOrEqual(0)
    expect(box.right).toBeLessThanOrEqual(box.width)
  }
  const sorted = [...boxes].sort((a, b) => a.left - b.left)
  for (let i = 1; i < sorted.length; i++) expect(sorted[i].left).toBeGreaterThanOrEqual(sorted[i - 1].right - 0.5)
}

test.describe('a phone on its side', () => {
  test.use({ viewport: { width: 844, height: 390 } })

  test('every control is a finger wide', async ({ page }) => {
    await openAtlas(page)
    expect(await smallTargets(page)).toEqual([])
    expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
    await barFits(page)

    await holdForMenu(page)
    expect(await smallTargets(page)).toEqual([])
  })

  test("the card panel's Column list is a finger tall", async ({ page }) => {
    await openAtlas(page, `${board()}&item=st-signup-rebuild`)
    const card = page.locator('[data-panel="card"]')
    await openOverviewDetails(card)
    await page.getByRole('button', { name: /^Column: / }).tap()
    await expect(page.getByRole('listbox', { name: 'Column' })).toBeVisible()
    expect(await smallTargets(page)).toEqual([])
  })
})

test.describe('a tablet', () => {
  test.use({ viewport: { width: 1024, height: 768 } })

  test('the bars and the card menu are a finger wide', async ({ page }) => {
    await openAtlas(page)
    expect(await smallTargets(page, { within: '[data-top-bar]' })).toEqual([])
    expect(await smallTargets(page, { within: '[data-board-toolbar]' })).toEqual([])
    await barFits(page)

    await holdForMenu(page)
    expect(await smallTargets(page, { within: '[data-card-menu]' })).toEqual([])
  })
})

/** Is a box inside the window? */
function inside(page: Page, box: { x: number; y: number; width: number; height: number }): boolean {
  const size = page.viewportSize()!
  return box.x >= 0 && box.y >= 0 && box.x + box.width <= size.width + 0.5 && box.y + box.height <= size.height + 0.5
}

for (const size of [
  { width: 1024, height: 768 },
  { width: 844, height: 390 },
]) {
  test(`the card menu of a card low on the screen stays in the window at ${size.width} × ${size.height}`, async ({ page }) => {
    await page.setViewportSize(size)
    await openAtlas(page)
    // Bring a Committed card of the cards flow to the lower part of the screen, then hold it.
    const card = page.locator('section[data-flow-name="Cards"] [data-card-id]:not([data-card-initiative])').first()
    await card.evaluate((el) => {
      const scroller = el.closest<HTMLElement>('[data-board-scroll]')!
      scroller.scrollTop += el.getBoundingClientRect().top - (window.innerHeight - 90)
    })
    const box = (await card.boundingBox())!
    expect(box.y).toBeGreaterThan(size.height / 2)
    await hold(page, { x: box.x + box.width / 2, y: box.y + 20 }, 600)
    await expect(menu(page)).toBeVisible()
    expect(inside(page, (await menu(page).boundingBox())!)).toBe(true)

    const last = menu(page).getByRole('button', { name: 'Delete' })
    await last.scrollIntoViewIfNeeded()
    expect(inside(page, (await last.boundingBox())!)).toBe(true)

    await menu(page).getByRole('button', { name: /^Priority/ }).tap()
    const flyout = page.locator('[data-card-flyout]')
    await expect(flyout).toBeVisible()
    expect(inside(page, (await flyout.boundingBox())!)).toBe(true)
  })
}

test("a tablet's column headers keep their words", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  // Atlas at Full: the widest cards, so the columns are as narrow as they get beside each other.
  await page.goto(board())
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()
  await page.evaluate((key) => {
    const stored = JSON.parse(localStorage.getItem(key)!)
    const detail = { ...stored.state.boardDetail }
    delete detail['b-atlas']
    stored.state.boardDetail = detail
    localStorage.setItem(key, JSON.stringify(stored))
  }, STORE_KEY)
  await page.goto(board())
  await expect(page.locator('[data-top-bar]')).toBeVisible()
  await page.waitForLoadState('networkidle')

  const heads = page.locator('section[data-flow-name="Cards"] [data-lane-header]')
  expect(await heads.count()).toBeGreaterThan(3)
  // Every header on the board: the cards flow's columns and the initiatives flow's sections.
  const names = await page.locator('[data-board-scroll] [data-lane-header]').evaluateAll((els) =>
    els
      .map((head) => head.querySelector<HTMLElement>(':scope > .grid > :nth-child(2)'))
      .filter((name): name is HTMLElement => !!name && name.checkVisibility() && name.textContent!.trim() !== '')
      .map((name) => {
        const text = name.textContent!.trim()
        const words = text.split(/\s+/)
        // A word laid out on two lines has two boxes: that is a word broken inside itself.
        const text$ = name.firstChild!
        const split: string[] = []
        let from = 0
        for (const word of words) {
          const at = text$.textContent!.indexOf(word, from)
          from = at + word.length
          const range = document.createRange()
          range.setStart(text$, at)
          range.setEnd(text$, from)
          if (range.getClientRects().length > 1) split.push(word)
        }
        const range = document.createRange()
        range.selectNodeContents(name)
        return {
          text,
          split,
          lines: range.getClientRects().length,
          words: words.length,
          wide: name.scrollWidth - name.clientWidth,
          tall: name.scrollHeight - name.clientHeight,
        }
      }),
  )
  expect(names.length).toBeGreaterThan(3)
  for (const name of names) {
    expect(name, name.text).toMatchObject({ split: [], wide: 0, tall: 0 })
    expect(name.lines, name.text).toBeLessThanOrEqual(name.words)
  }

  // The column over its limit is still the solid rose shelf, and still says how many.
  const over = page.locator('section[data-flow-name="Cards"] [data-lane-header][data-wip="over"]').first()
  await expect(over).toBeVisible()
  const ground = await over.evaluate((el) => getComputedStyle(el).backgroundColor)
  // Solid: a colour with no alpha of its own (`oklch(… / 0.6)` or `rgba(…)` would be a wash).
  expect(ground).toMatch(/^(oklch|rgb)\([^/]*\)$/)
  await expect(over.locator('[data-lane-count]')).toBeVisible()
  await expect(over.locator('[data-lane-count]')).toHaveText(/\d+\/\d+/)
})

/**
 * The screen's own edges, as a notched phone reports them. The DevTools protocol sets the insets
 * `env(safe-area-inset-*)` reads, so the app is measured with the values a phone would give it.
 */
async function insets(page: Page, edges: { top?: number; right?: number; bottom?: number; left?: number }): Promise<void> {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { top: edges.top ?? 0, right: edges.right ?? 0, bottom: edges.bottom ?? 0, left: edges.left ?? 0 },
  })
}

test('on its side, the shell keeps clear of the notch and the home indicator', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await insets(page, { left: 47, right: 47, bottom: 21 })
  await openAtlas(page)
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--safe-left'))).toBe('47px')

  const controls = page.locator('[data-top-bar] button:visible, [data-top-bar] input:visible')
  const first = (await controls.first().boundingBox())!
  const last = (await controls.last().boundingBox())!
  expect(first.x).toBeGreaterThanOrEqual(47)
  expect(last.x + last.width).toBeLessThanOrEqual(844 - 47)

  const column = (await page.locator('[data-board-scroll] [data-column-id]').first().boundingBox())!
  expect(column.x).toBeGreaterThanOrEqual(47)
  const scroller = (await page.locator('[data-board-scroll]').boundingBox())!
  expect(scroller.y + scroller.height).toBeLessThanOrEqual(390 - 21)
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})

test("upright, the view bar's items sit above the home indicator", async ({ page }) => {
  await insets(page, { top: 47, bottom: 34 })
  await openAtlas(page)
  const items = page.locator('nav[data-view-bar] button')
  expect(await items.count()).toBeGreaterThan(0)
  for (const item of await items.all()) {
    const box = (await item.boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(844 - 34)
  }
  const bar = (await page.locator('[data-top-bar]').boundingBox())!
  const firstControl = (await page.locator('[data-top-bar] button').first().boundingBox())!
  expect(bar.y).toBe(0)
  expect(firstControl.y).toBeGreaterThanOrEqual(47)
})
