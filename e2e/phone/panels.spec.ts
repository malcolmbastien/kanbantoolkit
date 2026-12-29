import { expect, test, type Locator, type Page } from '@playwright/test'
import { openOverviewDetails } from '../support'
import { board, smallFields, smallTargets } from './support'

/**
 * On a handheld screen the card panel, the filters, the board's activity and My work are layers
 * that cover the screen rather than columns that squeeze the board to nothing. Each is a dialog with
 * a Close in a header nothing is drawn over, and the board behind it cannot be reached until it goes.
 */

/** The demo card with a parent, a checklist, an assignee and a lane age. */
const CARD = 'st-signup-rebuild'
const CARD_TITLE = 'Rebuild the signup form'

const panel = (page: Page, name: 'card' | 'filters' | 'activity' | 'mywork') => page.locator(`[data-panel="${name}"]`)

async function openAtlas(page: Page): Promise<void> {
  await page.goto(board())
  await expect(page.locator('[data-board-scroll]')).toBeVisible()
  await page.waitForLoadState('networkidle')
}

/** The box of a locator, rounded, against the window's. */
async function coversWindow(page: Page, locator: Locator): Promise<void> {
  const box = (await locator.boundingBox())!
  const size = page.viewportSize()!
  expect({ x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height) }).toEqual({
    x: 0,
    y: 0,
    width: size.width,
    height: size.height,
  })
}

/** Whether the element is the one a finger would hit at its own centre. */
function onTop(locator: Locator): Promise<boolean> {
  return locator.evaluate((el) => {
    const rect = el.getBoundingClientRect()
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
    return hit !== null && (hit === el || el.contains(hit))
  })
}

/** Whether the element, or one of its ancestors, is inert. */
function isInert(locator: Locator): Promise<boolean> {
  return locator.evaluate((el) => el.closest('[inert]') !== null)
}

async function openCard(page: Page, id = CARD): Promise<Locator> {
  await page.goto(`/app?board=b-atlas&item=${id}`)
  const card = panel(page, 'card')
  await expect(card).toBeVisible()
  return card
}

test('a card covers the screen', async ({ page }) => {
  await openAtlas(page)
  // Tap the card's top edge, above its checklist line: the type chip and title row.
  await page.locator(`[data-card-id="${CARD}"]`).tap({ position: { x: 12, y: 12 } })
  const card = panel(page, 'card')
  await expect(card).toBeVisible()
  await coversWindow(page, card)
  await expect(page.getByRole('dialog', { name: `Card details: ${CARD_TITLE}` })).toBeVisible()

  const close = card.getByRole('button', { name: 'Close', exact: true })
  await expect(close).toBeVisible()
  expect(await onTop(close), 'Close is not covered').toBe(true)
  expect(await onTop(card.locator('[data-panel-type]')), 'the type chip is not covered').toBe(true)
  expect(await onTop(card.getByLabel('Title')), 'the title is not covered').toBe(true)
  // Focus has gone into the panel.
  expect(await page.evaluate(() => document.activeElement?.closest('[data-panel]') !== null)).toBe(true)
})

test('the board cannot be reached', async ({ page }) => {
  await openAtlas(page)
  const scroller = page.locator('[data-board-scroll]')
  await scroller.evaluate((el) => el.scrollTo({ top: 240 }))
  const before = await scroller.evaluate((el) => el.scrollTop)
  expect(before).toBeGreaterThan(0)

  // A card that is in view where the board now stands: tapping one above it would scroll it back.
  const at = await scroller.evaluate((el) => {
    const view = el.getBoundingClientRect()
    for (const card of el.querySelectorAll('[data-card-id]')) {
      const box = card.getBoundingClientRect()
      // In view both ways: a flow pages its columns on a phone, so the next one is mostly off screen.
      const across = box.left >= view.left && box.left + 24 <= view.right
      if (!(across && box.top > view.top + 8 && box.top + 24 < view.bottom)) continue
      // A card partly under a sticky header or clipped at its column's edge is in the box but not
      // what the finger would hit; tap a point that actually belongs to the card.
      const x = box.left + 12
      const y = box.top + 12
      if (document.elementFromPoint(x, y)?.closest('[data-card-id]') === card) return { x, y }
    }
    return null
  })
  expect(at, 'a card in view').not.toBeNull()
  await page.touchscreen.tap(at!.x, at!.y)
  const card = panel(page, 'card')
  await expect(card).toBeVisible()

  expect(await isInert(page.locator('main')), 'main is inert').toBe(true)
  expect(await isInert(page.locator('[data-top-bar]')), 'the top bar is inert').toBe(true)
  expect(await isInert(page.locator('[data-view-bar]')), 'the view bar is inert').toBe(true)
  expect(await isInert(card), 'the panel itself is not').toBe(false)

  // A press anywhere in the panel leaves it open: the desktop's "press outside closes" is not here.
  await card.getByRole('button', { name: 'Comments', exact: true }).tap()
  await expect(card).toBeVisible()

  await card.getByRole('button', { name: 'Close', exact: true }).tap()
  await expect(card).toHaveCount(0)
  expect(await isInert(page.locator('main'))).toBe(false)
  expect(await isInert(page.locator('[data-top-bar]'))).toBe(false)
  expect(await scroller.evaluate((el) => el.scrollTop)).toBe(before)
  // The caret goes back to the card that opened the panel.
  expect(await page.evaluate(() => document.activeElement?.closest('[data-card-id]') !== null)).toBe(true)
})

test('filters, activity and my work cover the screen', async ({ page }) => {
  await openAtlas(page)

  await page.locator('[data-filters-toggle]').tap()
  const filters = panel(page, 'filters')
  await expect(filters).toBeVisible()
  await coversWindow(page, filters)
  await expect(page.getByRole('dialog', { name: 'Card filters' })).toBeVisible()
  expect(await isInert(page.locator('main'))).toBe(true)
  expect(await onTop(filters.getByRole('button', { name: 'Close', exact: true }))).toBe(true)
  await filters.getByRole('button', { name: 'Close', exact: true }).tap()
  await expect(filters).toHaveCount(0)

  await page.getByRole('button', { name: 'Board actions' }).tap()
  await page.getByRole('menuitem', { name: /^Activity/ }).tap()
  const activity = panel(page, 'activity')
  await expect(activity).toBeVisible()
  await coversWindow(page, activity)
  expect(await onTop(activity.getByRole('button', { name: 'Close', exact: true }))).toBe(true)
  await activity.getByRole('button', { name: 'Close', exact: true }).tap()
  await expect(activity).toHaveCount(0)

  await page.getByRole('button', { name: 'More actions' }).tap()
  await page.getByRole('menuitem', { name: 'My work' }).tap()
  const mywork = panel(page, 'mywork')
  await expect(mywork).toBeVisible()
  await coversWindow(page, mywork)
  expect(await isInert(page.locator('[data-top-bar]'))).toBe(true)
  expect(await onTop(mywork.getByRole('button', { name: 'Close', exact: true }))).toBe(true)
  await mywork.getByRole('button', { name: 'Close', exact: true }).tap()
  await expect(mywork).toHaveCount(0)
  expect(await isInert(page.locator('main'))).toBe(false)
})

test('a card opened from my work covers it, and Close returns to it', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=mywork')
  const mywork = panel(page, 'mywork')
  await expect(mywork).toBeVisible()
  await mywork.getByLabel('Whose work to show').selectOption({ label: 'Maya Blake' })
  const row = mywork.locator('[data-my-work-item]').first()
  await row.tap()

  const card = panel(page, 'card')
  await expect(card).toBeVisible()
  await coversWindow(page, card)
  expect(await onTop(card.getByRole('button', { name: 'Close', exact: true }))).toBe(true)
  expect(await isInert(mywork), 'my work is behind the card').toBe(true)

  await card.getByRole('button', { name: 'Close', exact: true }).tap()
  await expect(card).toHaveCount(0)
  await expect(mywork).toBeVisible()
  expect(await isInert(mywork)).toBe(false)
  expect(await onTop(mywork.getByRole('button', { name: 'Close', exact: true }))).toBe(true)
})

test('a phone on its side', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  const card = await openCard(page)
  await coversWindow(page, card)
  expect(await onTop(card.getByRole('button', { name: 'Close', exact: true }))).toBe(true)
  expect(await isInert(page.locator('main'))).toBe(true)
})

test('the screen turns', async ({ page }) => {
  const card = await openCard(page)
  const title = card.getByLabel('Title')
  await expect(title).toHaveValue(CARD_TITLE)

  for (const size of [
    { width: 844, height: 390 },
    { width: 1280, height: 800 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size)
    await expect(title, `${size.width} × ${size.height}`).toHaveValue(CARD_TITLE)
    if (size.width === 1280) {
      // A column beside the board again, and the board is in reach.
      const box = (await card.boundingBox())!
      expect(box.width).toBeLessThanOrEqual(460)
      expect(Math.round(box.x + box.width)).toBe(1280)
      await expect(page.locator('[data-board-scroll]')).toBeVisible()
      const boardBox = (await page.locator('main').boundingBox())!
      expect(boardBox.width).toBeGreaterThan(600)
      expect(await isInert(page.locator('main'))).toBe(false)
      await expect(card).not.toHaveAttribute('role', 'dialog')
    } else {
      await coversWindow(page, card)
      expect(await isInert(page.locator('main'))).toBe(true)
      await expect(card).toHaveAttribute('role', 'dialog')
    }
  }
})

test("a checklist item's controls", async ({ page }) => {
  const card = await openCard(page)
  const row = card.locator('[data-checklist-entry]').first()
  await expect(row).toBeVisible()
  for (const control of [row.getByRole('button', { name: /^Remove / }), row.getByRole('button', { name: /^Person for / }), row.getByRole('button', { name: /^Due date for / })]) {
    await expect(control).toBeVisible()
    expect(await control.evaluate((el) => getComputedStyle(el).opacity)).toBe('1')
    const box = (await control.boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)
  }
})

test("the card panel's tabs stay one row", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const card = await openCard(page)
  const tabs = card.locator('[data-panel-tabs] button')
  await expect(tabs).toHaveCount(4)
  const tops = await tabs.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)))
  expect(new Set(tops).size, 'one row').toBe(1)
  // A label that breaks has one line box per line.
  const lines = await tabs.evaluateAll((els) =>
    els.map((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size
    }),
  )
  for (const count of lines) expect(count, 'no label breaks onto two lines').toBe(1)
  // A label wider than its tab runs into the next one: each tab holds its own words.
  const spill = await tabs.evaluateAll((els) => els.map((el) => el.scrollWidth - el.clientWidth))
  for (const over of spill) expect(over, 'no label spills out of its tab').toBeLessThanOrEqual(0)
})

test('the comment row clears the foot of the screen', async ({ page }) => {
  const card = await openCard(page)
  await card.getByRole('button', { name: 'Comments', exact: true }).tap()
  const field = card.getByLabel('Write a comment')
  await expect(field).toBeVisible()
  const box = (await field.boundingBox())!
  expect(box.y + box.height).toBeLessThanOrEqual(844)
  expect(await onTop(field)).toBe(true)
})

test('targets and fields', async ({ page }) => {
  const card = await openCard(page)
  for (const tab of ['Overview', 'Comments', 'Relationships', 'Flow & History']) {
    await card.getByRole('button', { name: tab, exact: true }).tap()
    if (tab === 'Overview') await openOverviewDetails(card)
    expect(await smallTargets(page, { within: '[data-panel="card"]' }), `card · ${tab}`).toEqual([])
    expect(await smallFields(page), `card · ${tab}`).toEqual([])
  }
  await card.getByRole('button', { name: 'Close', exact: true }).tap()

  await page.locator('[data-filters-toggle]').tap()
  await expect(panel(page, 'filters')).toBeVisible()
  expect(await smallTargets(page, { within: '[data-panel="filters"]' }), 'filters').toEqual([])
  expect(await smallFields(page), 'filters').toEqual([])
  await panel(page, 'filters').getByRole('button', { name: 'Close', exact: true }).tap()

  await page.getByRole('button', { name: 'Board actions' }).tap()
  await page.getByRole('menuitem', { name: /^Activity/ }).tap()
  await expect(panel(page, 'activity')).toBeVisible()
  expect(await smallTargets(page, { within: '[data-panel="activity"]' }), 'activity').toEqual([])
  expect(await smallFields(page), 'activity').toEqual([])
  await panel(page, 'activity').getByRole('button', { name: 'Close', exact: true }).tap()

  await page.goto('/app?board=b-atlas&view=mywork')
  const mywork = panel(page, 'mywork')
  await expect(mywork).toBeVisible()
  await mywork.getByLabel('Whose work to show').selectOption({ label: 'Maya Blake' })
  await expect(mywork.locator('[data-my-work-item]').first()).toBeVisible()
  expect(await smallTargets(page, { within: '[data-panel="mywork"]' }), 'my work').toEqual([])
  expect(await smallFields(page), 'my work').toEqual([])
})

/**
 * How much of a panel stays put when its content scrolls: scroll the panel's own scroller as far
 * as it goes, then walk down from the panel's top and stop at the first row where something moved
 * (or where the scroller itself shows through). Returns that height and how far it scrolled.
 */
function pinnedHeight(locator: Locator): Promise<{ pinned: number; scrolled: number }> {
  return locator.evaluate((root) => {
    const box = root.getBoundingClientRect()
    const xs = [0.25, 0.5, 0.75].map((f) => box.left + box.width * f)
    const ys: number[] = []
    for (let y = box.top + 1; y < box.bottom - 1; y += 2) ys.push(y)
    const scrolls = (el: Element) => {
      const style = getComputedStyle(el)
      return /(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1
    }
    const tops = new Map<Element, number>()
    for (const y of ys)
      for (const x of xs) {
        const hit = document.elementFromPoint(x, y)
        if (hit && root.contains(hit)) tops.set(hit, hit.getBoundingClientRect().top)
      }
    const scroller = [root, ...root.querySelectorAll('*')]
      .filter(scrolls)
      .sort((a, b) => b.scrollHeight - b.clientHeight - (a.scrollHeight - a.clientHeight))[0]
    if (!scroller) return { pinned: 0, scrolled: 0 }
    scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'instant' })
    const scrolled = scroller.scrollTop
    for (const y of ys) {
      for (const x of xs) {
        const hit = document.elementFromPoint(x, y)
        const still = hit !== null && root.contains(hit) && !scrolls(hit) && tops.get(hit) === hit.getBoundingClientRect().top
        if (!still) return { pinned: y - box.top, scrolled }
      }
    }
    return { pinned: box.height, scrolled }
  })
}

test('on a short screen only the row with Close stays pinned', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  const card = await openCard(page)
  const { pinned, scrolled } = await pinnedHeight(card)
  expect(scrolled, 'the body scrolled').toBeGreaterThan(0)
  expect(pinned, 'pinned header ≤ 40% of the window').toBeLessThanOrEqual(390 * 0.4)
  const close = card.getByRole('button', { name: 'Close', exact: true })
  await expect(close).toBeVisible()
  expect(await onTop(close), 'Close is on top after scrolling').toBe(true)
  await close.tap()
  await expect(card).toBeHidden()
})

test('the other panels keep a short pinned header on a short screen', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await openAtlas(page)
  await page.locator('[data-filters-toggle]').tap()
  const filters = panel(page, 'filters')
  await expect(filters).toBeVisible()
  expect((await pinnedHeight(filters)).pinned, 'filters').toBeLessThanOrEqual(390 * 0.4)
  await filters.getByRole('button', { name: 'Close', exact: true }).tap()
  await page.locator('[data-board-actions]').tap()
  await page.getByRole('menuitem', { name: /Activity/ }).tap()
  const activity = panel(page, 'activity')
  await expect(activity).toBeVisible()
  expect((await pinnedHeight(activity)).pinned, 'activity').toBeLessThanOrEqual(390 * 0.4)
  await page.goto('/app?board=b-atlas&view=mywork')
  const mine = panel(page, 'mywork')
  await expect(mine).toBeVisible()
  expect((await pinnedHeight(mine)).pinned, 'my work').toBeLessThanOrEqual(390 * 0.4)
})

test('a dialog opened from the card panel works above it', async ({ page }) => {
  const card = await openCard(page)
  await card.getByRole('button', { name: 'More', exact: true }).tap()
  // The card is in progress, so taking it off the board cancels it, which asks for a note.
  await card.getByRole('menuitem', { name: 'Cancel', exact: true }).tap()
  const dialog = page.locator('[data-confirm-dialog] [role="dialog"]')
  await expect(dialog).toBeVisible()
  expect(await onTop(dialog), 'the dialog is above the panel').toBe(true)
  const note = page.locator('[data-confirm-note]')
  expect(await onTop(note), 'its field is reachable').toBe(true)
  await note.tap()
  await note.fill('Superseded by the new flow')
  await expect(note).toHaveValue('Superseded by the new flow')
  await dialog.getByRole('button', { name: 'Keep' }).tap()
  await expect(dialog).toBeHidden()
  await expect(card).toBeVisible()
  await expect(card).toHaveAttribute('role', 'dialog')
})

test('Escape closes what is open inside the panel first, then the panel', async ({ page }) => {
  const card = await openCard(page)
  await openOverviewDetails(card)
  const people = card.getByRole('combobox', { name: 'Add a person' })
  await people.focus()
  await page.keyboard.type('a')
  const list = page.getByRole('listbox', { name: 'People in this workspace' })
  await expect(list).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(list).toBeHidden()
  await expect(card).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(card).toBeHidden()
  expect(await isInert(page.locator('main'))).toBe(false)
})

test("Escape closes the Column list before the panel, on a phone's side", async ({ page }) => {
  // 844 px wide is not a phone, so Column drops a list under itself rather than opening a sheet;
  // 390 px tall is handheld, so the panel is a dialog that also answers Escape.
  await page.setViewportSize({ width: 844, height: 390 })
  const card = await openCard(page)
  await openOverviewDetails(card)
  const column = card.getByRole('button', { name: /^Column: / })
  await column.tap()
  const list = page.getByRole('listbox', { name: 'Column' })
  await expect(list).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(list).toBeHidden()
  await expect(card).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(card).toBeHidden()
})
