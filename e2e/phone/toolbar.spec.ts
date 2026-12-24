import { expect, test, type Page } from '@playwright/test'
import { board, smallTargets } from './support'

/**
 * The board's toolbar on a handheld screen: one row. The board's state on the left, then the
 * detail level, the filters with their count, and everything else under one Board actions sheet.
 * A wide window keeps the bar and the four-segment dial it had.
 */

const toolbar = (page: Page) => page.locator('[data-board-toolbar]')
const detail = (page: Page) => page.getByRole('button', { name: /^Detail: / })

async function openAtlas(page: Page, id = 'b-atlas'): Promise<void> {
  await page.goto(board(id))
  await expect(toolbar(page)).toBeVisible()
  await page.waitForLoadState('networkidle')
}

test('one row', async ({ page }) => {
  for (const size of [
    { width: 390, height: 844 },
    { width: 360, height: 740 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(size)
    await openAtlas(page)
    const box = (await toolbar(page).boundingBox())!
    expect(box.height, `${size.width} × ${size.height}`).toBeLessThanOrEqual(56)
    const { scroll, client } = await toolbar(page).evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }))
    expect(scroll, 'nothing runs off its end').toBeLessThanOrEqual(client)
  }
})

test('the detail level', async ({ page }) => {
  await openAtlas(page)
  await expect(detail(page)).toHaveAccessibleName('Detail: Full')
  await expect(detail(page)).toContainText('Full')
  await detail(page).tap()

  const sheet = page.getByRole('dialog', { name: 'Detail' })
  await expect(sheet).toBeVisible()
  const items = sheet.getByRole('menuitemradio')
  await expect(items).toHaveCount(4)
  expect(await items.locator('[data-sheet-label]').allTextContents()).toEqual(['Mini', 'Compact', 'Summary', 'Full'])
  await expect(sheet.getByRole('menuitemradio', { name: /^Full/ })).toHaveAttribute('aria-checked', 'true')
  await expect(sheet.getByRole('menuitemradio', { name: /^Compact/ })).toContainText('One line per card')

  await sheet.getByRole('menuitemradio', { name: /^Compact/ }).tap()
  await expect(sheet).toHaveCount(0)
  await expect(detail(page)).toHaveAccessibleName('Detail: Compact')
  await expect(page.locator('[data-card-detail="compact"]').first()).toBeVisible()
})

test('board actions', async ({ page }) => {
  await openAtlas(page)
  await page.getByRole('button', { name: 'Board actions' }).tap()
  const sheet = page.getByRole('dialog', { name: 'Board actions' })
  await expect(sheet).toBeVisible()
  await expect(sheet.getByRole('menuitem', { name: /^Connections/ })).toContainText(/Off|On/)
  await expect(sheet.getByRole('menuitem', { name: /^Archive done/ })).toHaveCount(0)
  await expect(sheet.getByRole('menuitem', { name: /^Activity/ })).toBeVisible()
  await expect(sheet.getByRole('menuitem', { name: /^Clear filters/ })).toHaveCount(0)

  // Connections says what it will be after the tap, and the sheet says it next time.
  await sheet.getByRole('menuitem', { name: /^Connections/ }).tap()
  await expect(sheet).toHaveCount(0)
  await page.getByRole('button', { name: 'Board actions' }).tap()
  await expect(sheet.getByRole('menuitem', { name: /^Connections/ })).toContainText('On')
  await sheet.getByRole('menuitem', { name: /^Activity/ }).tap()
  await expect(page.locator('[data-panel="activity"]')).toBeVisible()
})

test('the filter control and notice', async ({ page }) => {
  await openAtlas(page)
  const filters = page.locator('[data-filters-toggle]')
  await filters.tap()
  const panel = page.locator('[data-panel="filters"]')
  await expect(panel).toBeVisible()
  await panel.getByRole('checkbox', { name: 'User Story' }).check()
  await panel.getByRole('button', { name: 'Close', exact: true }).tap()
  await expect(panel).toHaveCount(0)
  // The Filters control stays a control, with no count badge.
  await expect(filters).toHaveText('Filters')

  // The board carries the floating notice too, with a finger-sized Clear control.
  const notice = page.locator('[data-filter-notice]')
  await expect(notice).toBeVisible()
  await expect(notice).toContainText('Filters active')
  await expect(notice).toContainText(/Showing \d+ of \d+ cards/)
  await expect(page.locator('[data-filter-active-count]')).toHaveCount(0)
  expect(await smallTargets(page, { within: '[data-filter-notice]' })).toEqual([])

  // With a filter on, the sheet offers to clear it.
  await page.getByRole('button', { name: 'Board actions' }).tap()
  await page.getByRole('menuitem', { name: /^Clear filters/ }).tap()
  await expect(filters).toHaveText('Filters')
  await expect(notice).toHaveCount(0)
})

test('targets', async ({ page }) => {
  await openAtlas(page)
  expect(await smallTargets(page, { within: '[data-board-toolbar]' })).toEqual([])
})

test('saved filters open from the toolbar in a menu sheet', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await openAtlas(page)
  await page.locator('[data-filters-toggle]').tap()
  const panel = page.locator('[data-panel="filters"]')
  await panel.getByRole('checkbox', { name: /Late start/ }).check()
  await panel.getByPlaceholder('Name these filters').fill('Late starters')
  await panel.getByRole('button', { name: 'Save', exact: true }).tap()
  await panel.getByRole('button', { name: 'Close', exact: true }).tap()

  const saved = page.locator('[data-saved-filters-toggle]')
  await expect(saved).toBeVisible()
  await expect(saved).toHaveAccessibleName('Saved filters')
  expect(await smallTargets(page, { within: '[data-board-toolbar]' })).toEqual([])
  const { scroll, client } = await toolbar(page).evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }))
  expect(scroll).toBeLessThanOrEqual(client)
  await saved.tap()
  const sheet = page.getByRole('dialog', { name: 'Saved filters' })
  await expect(sheet).toBeVisible()
  const preset = sheet.getByRole('menuitemradio', { name: 'Late starters' })
  await expect(preset).toHaveAttribute('aria-checked', 'true')
  await sheet.getByRole('menuitem', { name: /Manage filters/ }).tap()
  await expect(sheet).toHaveCount(0)
  await expect(panel).toBeVisible()
})

test('a program board follows the same rule', async ({ page }) => {
  await openAtlas(page, 'b-lob')
  const box = (await toolbar(page).boundingBox())!
  expect(box.height).toBeLessThanOrEqual(56)
  await expect(detail(page)).toBeVisible()
  await page.getByRole('button', { name: 'Board actions' }).tap()
  await expect(page.getByRole('dialog', { name: 'Board actions' }).getByRole('menuitem', { name: /^Connections/ })).toBeVisible()
  await page.getByRole('dialog', { name: 'Board actions' }).getByRole('button', { name: 'Close' }).tap()
  expect(await smallTargets(page, { within: '[data-board-toolbar]' })).toEqual([])
})

test('a wide window keeps the dial', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await openAtlas(page)
  for (const name of ['Mini', 'Compact', 'Summary', 'Full']) {
    await expect(page.getByRole('radio', { name, exact: true })).toBeVisible()
  }
  await expect(detail(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Board actions' })).toHaveCount(0)
})
