import { expect, test, type Locator, type Page } from '@playwright/test'
import { cardsIn, openOverviewDetails } from '../support'
import { board, hold, holdThenCancel, smallTargets, swipe, touchDrag, type Point } from './support'

/**
 * Moving a card by touch. Before a hold the browser owns the gesture, so a swipe that starts on a
 * card scrolls; a card held still for a moment lifts, and from then on it follows the finger. Held
 * at a flow's edge it pages the flow; let go where it was lifted it opens its menu. The menu and the
 * card panel move a card to a named column without a drag, and selection works by tap.
 */

const STORE_KEY = 'kanbantoolkit-state-v3'

const cardsScroller = (page: Page) => page.locator('section[data-flow-name="Cards"] [data-flow-scroll]')
const card = (page: Page, id: string) => page.locator(`[data-card-id="${id}"]`).first()
const sheet = (page: Page) => page.locator('[data-sheet]')
const panel = (page: Page) => page.locator('[data-panel="card"]')
const bulkBar = (page: Page) => page.locator('[data-bulk-actions]')

/** Open Atlas at Summary, with any change to the stored board made before it loads. */
async function openAtlas(page: Page, change: { enforcement?: 'justify' } = {}): Promise<void> {
  await page.goto(board())
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()
  await page.evaluate(
    ({ key, enforcement }) => {
      const stored = JSON.parse(localStorage.getItem(key)!)
      stored.state.boardDetail = { ...stored.state.boardDetail, 'b-atlas': 'summary' }
      if (enforcement) {
        stored.state.boards = stored.state.boards.map((b: { id: string }) =>
          b.id === 'b-atlas' ? { ...b, wipEnforcement: enforcement } : b,
        )
      }
      localStorage.setItem(key, JSON.stringify(stored))
    },
    { key: STORE_KEY, enforcement: change.enforcement },
  )
  await page.reload()
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()
  await page.waitForLoadState('networkidle')
}

async function centre(locator: Locator): Promise<Point> {
  const box = (await locator.boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + Math.min(box.height / 2, 24) }
}

/** The page column a card sits in. */
function columnOf(page: Page, id: string): Promise<string | undefined> {
  return card(page, id).evaluate((el) => el.closest<HTMLElement>('[data-column-id]')?.dataset.columnId)
}

/** A point inside the part of a column that is on screen, at a height. */
async function inColumn(page: Page, name: string, y: number): Promise<Point> {
  const box = (await page
    .locator('section[data-flow-name="Cards"] [data-column-id]')
    .filter({ has: page.locator('[data-lane-header]', { hasText: name }) })
    .first()
    .boundingBox())!
  const width = page.viewportSize()!.width
  return { x: Math.min(box.x + 16, width - 8), y }
}

async function openMenu(page: Page, id: string): Promise<void> {
  await hold(page, await centre(card(page, id)), 600)
  await expect(sheet(page)).toBeVisible()
}

test('a swipe on a card scrolls', async ({ page }) => {
  await openAtlas(page)
  const [first] = await cardsIn(page, 'Committed')
  const before = await cardsScroller(page).evaluate((el) => el.scrollLeft)
  const from = await centre(card(page, first))
  await swipe(page, from, { x: from.x - 200, y: from.y })
  await expect.poll(() => cardsScroller(page).evaluate((el) => el.scrollLeft)).toBeGreaterThan(before)
  expect(await cardsIn(page, 'Committed')).toContain(first)
  await expect(sheet(page)).toHaveCount(0)
  await expect(panel(page)).toHaveCount(0)
})

test('a tap opens the card', async ({ page }) => {
  await openAtlas(page)
  const [first] = await cardsIn(page, 'Committed')
  await card(page, first).tap({ position: { x: 12, y: 12 } })
  await expect(panel(page)).toBeVisible()
  await expect(sheet(page)).toHaveCount(0)
})

test('press, hold and drag', async ({ page }) => {
  await openAtlas(page)
  const [first] = await cardsIn(page, 'Committed')
  const from = await centre(card(page, first))
  await touchDrag(page, from, await inColumn(page, 'Dev', from.y), { holdMs: 500 })
  await expect.poll(() => cardsIn(page, 'Dev')).toContain(first)
  expect(await cardsIn(page, 'Committed')).not.toContain(first)
  // A drop is not a tap: the card did not open, and no menu came up.
  await expect(panel(page)).toHaveCount(0)
  await expect(sheet(page)).toHaveCount(0)
})

test('a column that is not on screen', async ({ page }) => {
  await openAtlas(page)
  const width = page.viewportSize()!.width
  const offscreen = await cardsScroller(page).evaluate((el, w) => {
    return [...el.querySelectorAll<HTMLElement>('[data-column-id]')]
      .filter((column) => column.getBoundingClientRect().left >= w)
      .map((column) => column.dataset.columnId!)
  }, width)
  expect(offscreen.length).toBeGreaterThan(0)

  const [first] = await cardsIn(page, 'Committed')
  const from = await centre(card(page, first))
  await touchDrag(page, from, { x: width - 20, y: from.y }, { dwellMs: 1400, release: { x: width / 2, y: from.y } })
  await expect.poll(() => columnOf(page, first)).not.toBe(undefined)
  expect(offscreen).toContain(await columnOf(page, first))
})

test('a refused move is still refused', async ({ page }) => {
  // The first refusal `wip.spec.ts` asserts with a mouse: a full lane asks for a reason, and
  // cancelling it leaves every card where it was.
  await openAtlas(page, { enforcement: 'justify' })
  await page.evaluate(() => {
    const stored = JSON.parse(localStorage.getItem('kanbantoolkit-state-v3')!)
    const state = stored.state
    const flow = state.flows.find((f: { boardId: string; name: string }) => f.boardId === 'b-atlas' && f.name === 'Cards')
    const dev = state.lanes.find((l: { flowId: string; name: string }) => l.flowId === flow.id && l.name === 'Dev')
    dev.wipLimit = 1
    localStorage.setItem('kanbantoolkit-state-v3', JSON.stringify(stored))
  })
  await page.reload()
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()
  await page.waitForLoadState('networkidle')
  const committed = await cardsIn(page, 'Committed')
  const target = await cardsIn(page, 'Dev')
  const from = await centre(card(page, committed[0]))
  await touchDrag(page, from, await inColumn(page, 'Dev', from.y))
  const dialog = page.locator('[data-reason-dialog]')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancel' }).tap()
  await expect(dialog).toHaveCount(0)
  expect(await cardsIn(page, 'Committed')).toEqual(committed)
  expect(await cardsIn(page, 'Dev')).toEqual(target)
})

for (const lost of [false, true]) {
  test(`a lift the browser cancels ends${lost ? ', even when its pointer never hears of it' : ''}`, async ({ page }) => {
    await openAtlas(page)
    if (lost) {
      // A capture lost, or a tab put away mid-drag: the touch is cancelled, and no pointer event says so.
      await page.evaluate(() => window.addEventListener('pointercancel', (e) => e.stopImmediatePropagation(), true))
    }
    const [first] = await cardsIn(page, 'Committed')
    await holdThenCancel(page, await centre(card(page, first)), 600)

    // The card is back in its column, nothing is in the air, and no menu or panel came up.
    await expect.poll(() => cardsIn(page, 'Committed')).toContain(first)
    await expect(page.locator('[data-drag-layer]')).toHaveCount(0)
    await expect(sheet(page)).toHaveCount(0)
    await expect(panel(page)).toHaveCount(0)

    // And a finger scrolls the flow again.
    const before = await cardsScroller(page).evaluate((el) => el.scrollLeft)
    const from = await centre(card(page, first))
    await swipe(page, from, { x: from.x - 200, y: from.y })
    await expect.poll(() => cardsScroller(page).evaluate((el) => el.scrollLeft)).toBeGreaterThan(before)
  })
}

test('the menu by touch', async ({ page }) => {
  await openAtlas(page)
  const [first] = await cardsIn(page, 'Committed')
  const title = (await card(page, first).getAttribute('aria-label'))!
  await openMenu(page, first)
  await expect(sheet(page)).toHaveAccessibleName(title)
  const items = sheet(page).getByRole('menuitem')
  await expect(items.first()).toHaveText(/^Move to/)
  await expect(sheet(page).getByRole('menuitem', { name: 'Select' })).toBeVisible()
  // The hold opened the menu, not the card.
  await expect(panel(page)).toHaveCount(0)
  expect(await smallTargets(page, { within: '[data-sheet]' })).toEqual([])
})

test('a hold just past the lift opens the menu, and the tap the browser sends after it does not close it', async ({ page }) => {
  // Released after the lift but before the browser's own long press: the browser still calls the
  // press a tap, and its click must not land on the veil the menu just put under the finger.
  await openAtlas(page)
  const [first] = await cardsIn(page, 'Committed')
  await hold(page, await centre(card(page, first)), 420)
  await page.waitForTimeout(400)
  await expect(sheet(page)).toBeVisible()
  await expect(panel(page)).toHaveCount(0)
})

test('moving without dragging', async ({ page }) => {
  await openAtlas(page)
  const [first] = await cardsIn(page, 'Committed')
  const title = (await card(page, first).getAttribute('aria-label'))!
  await openMenu(page, first)
  await sheet(page).getByRole('menuitem', { name: /^Move to/ }).tap()
  await expect(sheet(page)).toHaveAccessibleName('Move to')
  await expect(sheet(page).getByRole('menuitemradio', { name: 'Committed' })).toHaveAttribute('aria-checked', 'true')
  expect(await smallTargets(page, { within: '[data-sheet]' })).toEqual([])

  // Back returns to the menu.
  await sheet(page).getByRole('button', { name: 'Back' }).tap()
  await expect(sheet(page)).toHaveAccessibleName(title)

  await sheet(page).getByRole('menuitem', { name: /^Move to/ }).tap()
  await sheet(page).getByRole('menuitemradio', { name: 'Done' }).tap()
  await expect(sheet(page)).toHaveCount(0)
  await expect.poll(() => cardsIn(page, 'Done')).toContain(first)
})

test('moving from the card panel', async ({ page }) => {
  await openAtlas(page)
  const [first] = await cardsIn(page, 'Committed')
  await card(page, first).tap({ position: { x: 12, y: 12 } })
  await expect(panel(page)).toBeVisible()
  await openOverviewDetails(panel(page))
  const control = panel(page).getByRole('button', { name: /^Column/ })
  await expect(control).toContainText('Committed')
  await control.tap()
  await expect(sheet(page)).toBeVisible()
  await sheet(page).getByRole('menuitemradio', { name: /^In Progress/ }).first().tap()
  await expect(sheet(page)).toHaveCount(0)
  await expect(control).toContainText('In Progress')
  await expect.poll(() => cardsIn(page, 'Dev')).toContain(first)
})

test('selecting two cards', async ({ page }) => {
  await openAtlas(page)
  const [first, second] = await cardsIn(page, 'Committed')
  await openMenu(page, first)
  await sheet(page).getByRole('menuitem', { name: 'Select' }).tap()
  await expect(sheet(page)).toHaveCount(0)
  await expect(bulkBar(page)).toContainText('1 selected')

  await card(page, second).tap({ position: { x: 12, y: 12 } })
  await expect(bulkBar(page)).toContainText('2 selected')
  await expect(panel(page)).toHaveCount(0)

  // A second tap takes a card out again.
  await card(page, second).tap({ position: { x: 12, y: 12 } })
  await expect(bulkBar(page)).toContainText('1 selected')
  await card(page, second).tap({ position: { x: 12, y: 12 } })
  await expect(bulkBar(page)).toContainText('2 selected')

  await bulkBar(page).getByRole('button', { name: 'Done' }).tap()
  await expect(bulkBar(page)).toHaveCount(0)
  await card(page, first).tap({ position: { x: 12, y: 12 } })
  await expect(panel(page)).toBeVisible()
})

test('a selection survives changing column', async ({ page }) => {
  // One column is on screen at a time, so the strip, a swipe and a column's header are how a second
  // card is reached: none of them is a press "outside" that ends the selection.
  await openAtlas(page)
  const strip = page.locator('section[data-flow-name="Cards"] nav[data-column-strip]')
  const pill = (name: string) =>
    strip.getByRole('button').filter({ has: page.locator('[data-strip-name]', { hasText: new RegExp(`^${name}$`) }) })
  const [first] = await cardsIn(page, 'Committed')
  await openMenu(page, first)
  await sheet(page).getByRole('menuitem', { name: 'Select' }).tap()
  await expect(bulkBar(page)).toContainText('1 selected')

  // A tap on a column's header and on the flow's header.
  const header = page.locator('section[data-flow-name="Cards"] [data-column-id]').first().locator('[data-lane-header]').first()
  const headerBox = (await header.boundingBox())!
  await page.touchscreen.tap(headerBox.x + headerBox.width / 2, headerBox.y + headerBox.height / 2)
  await expect(bulkBar(page)).toContainText('1 selected')
  const flowHeader = page.locator('section[data-flow-name="Cards"] [data-flow-header]').first()
  const flowBox = (await flowHeader.boundingBox())!
  await page.touchscreen.tap(flowBox.x + flowBox.width / 2, flowBox.y + 6)
  await expect(bulkBar(page)).toContainText('1 selected')

  // A swipe between columns.
  const from = await centre(card(page, first))
  await swipe(page, from, { x: from.x - 200, y: from.y })
  await expect.poll(() => cardsScroller(page).evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
  await expect(bulkBar(page)).toContainText('1 selected')

  // The strip, to another column, and a card there.
  await pill('Done').tap()
  await expect(pill('Done')).toHaveAttribute('aria-current', 'true')
  await expect(bulkBar(page)).toContainText('1 selected')
  const [other] = await cardsIn(page, 'Done')
  await expect.poll(() => card(page, other).evaluate((el) => {
    const box = el.getBoundingClientRect()
    return box.left >= 0 && box.right <= window.innerWidth
  })).toBe(true)
  await card(page, other).tap({ position: { x: 12, y: 12 } })
  await expect(bulkBar(page)).toContainText('2 selected')
  await expect(panel(page)).toHaveCount(0)

  await bulkBar(page).getByRole('button', { name: 'Done' }).tap()
  await expect(bulkBar(page)).toHaveCount(0)
})

test('the bulk bar', async ({ page }) => {
  await openAtlas(page)
  const [first, second] = await cardsIn(page, 'Committed')
  await openMenu(page, first)
  await sheet(page).getByRole('menuitem', { name: 'Select' }).tap()
  await card(page, second).tap({ position: { x: 12, y: 12 } })
  await expect(bulkBar(page)).toContainText('2 selected')

  const bar = (await bulkBar(page).boundingBox())!
  const views = (await page.locator('nav[data-view-bar]').boundingBox())!
  expect(bar.y + bar.height).toBeLessThanOrEqual(views.y)
  expect(bar.height).toBeLessThanOrEqual(112)
  expect(await smallTargets(page, { within: '[data-bulk-actions]' })).toEqual([])

  // The actions that do not fit the bar are one tap away, in a sheet named for the selection.
  await bulkBar(page).getByRole('button', { name: 'Actions' }).tap()
  await expect(sheet(page)).toHaveAccessibleName('2 selected')
  await expect(sheet(page).getByTitle('Move every selected card to a lane')).toBeVisible()
  await expect(sheet(page).getByRole('button', { name: /Cancel|Discard|Archive/ })).toBeVisible()
  await expect(sheet(page).getByRole('button', { name: 'Delete' })).toBeVisible()
  expect(await smallTargets(page, { within: '[data-sheet]' })).toEqual([])
})

test('touch without a small screen', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await openAtlas(page)
  const [first, second] = await cardsIn(page, 'Committed')

  // A finger: hold, then drag onto the next leaf column of the multi-column canvas.
  const from = await centre(card(page, first))
  const target = (await page.locator('section[data-flow-name="Cards"] [data-lane-cell]').filter({ hasText: 'Dev' }).last().locator('[data-lane-id]').boundingBox())!
  await touchDrag(page, from, { x: target.x + target.width / 2, y: target.y + 20 })
  await expect.poll(() => cardsIn(page, 'Dev')).toContain(first)

  // A mouse on the same page: no hold, a drag after a few pixels, as on any desktop.
  const start = await centre(card(page, second))
  const lane = (await page.locator('section[data-flow-name="Cards"] [data-lane-cell]').filter({ hasText: 'Dev' }).last().locator('[data-lane-id]').boundingBox())!
  expect(Math.abs(lane.x + 20 - start.x)).toBeGreaterThanOrEqual(80)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x + 10, start.y, { steps: 2 })
  await page.mouse.move(lane.x + 20, lane.y + 20, { steps: 8 })
  await page.mouse.up()
  await expect.poll(() => cardsIn(page, 'Dev')).toContain(second)
})
