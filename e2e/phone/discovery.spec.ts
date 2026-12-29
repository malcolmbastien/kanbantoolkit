import { expect, test } from '@playwright/test'
import { board, pageOverflow, smallFields, smallTargets } from './support'

/** Discovery is reachable from the phone's view bar with no overflow, and End-to-end is not listed there. */
test('Discovery is a phone view and New creates an option in Ideas', async ({ page }) => {
  await page.goto(board())
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()
  const nav = page.getByRole('navigation', { name: 'Views' })
  await expect(nav.getByRole('button', { name: 'Discovery', exact: true })).toBeVisible()
  await expect(nav.getByRole('button', { name: 'Delivery', exact: true })).toBeVisible()
  await expect(nav.getByRole('button', { name: 'End-to-end', exact: true })).toHaveCount(0)

  await nav.getByRole('button', { name: 'Discovery', exact: true }).tap()
  await expect(page).toHaveURL(/view=discovery/)
  await expect(page.locator('[data-discovery-view]')).toBeVisible()
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
  expect(await smallTargets(page, { within: '[data-top-bar]' })).toEqual([])
  expect(await smallFields(page)).toEqual([])

  await page.getByRole('button', { name: 'New', exact: true }).tap()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('New option')
  await panel.getByRole('button', { name: 'Close' }).tap()
  await expect(panel).toHaveCount(0)
  await expect(page.locator('[data-workflow="cards"] [data-card-id]').filter({ hasText: 'New option' })).toBeVisible()

  // End-to-end is no longer offered in the view controls; its explicit link still opens read-only.
  await page.goto(`${board()}&view=end-to-end`)
  const view = page.locator('[data-end-to-end-view]')
  await expect(view).toBeVisible()
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
  await expect(view.getByRole('button', { name: 'Option', exact: true })).toHaveCount(0)
  expect(await smallTargets(page)).toEqual([])
  await view.locator('[data-end-to-end-item="st-usage-billing"]').tap()
  const item = page.locator('[data-item-panel]')
  await expect(item).toBeVisible()
  await expect(item.locator('[data-panel-readonly]')).toBeVisible()
  expect(await smallFields(page)).toEqual([])
})
