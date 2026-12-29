import { expect, test } from '@playwright/test'
import { openBoard } from './support'

/**
 * A flyout belongs beside the row that opened it.
 *
 * It used to be placed as if every submenu needed most of the screen, so on a card near the
 * bottom a short date field jumped to the top of the menu and a priority list opened far above its
 * row. The flyout is now measured after it renders: it stays with the row when its content fits,
 * lifts only as far as it must when it does not, and scrolls only when the viewport itself is too
 * short to hold it.
 */
test('the target-start picker stays with its row', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 500 })
  await openBoard(page)

  await page.locator('[data-card-id="st-invoice-numbering"]').click({ button: 'right' })
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  const row = menu.getByRole('button', { name: 'Target start' })
  await expect(row).toBeVisible()
  await row.hover()

  const flyout = page.locator('[data-card-flyout]')
  await expect(flyout).toBeVisible()
  const rowBox = await row.boundingBox()
  const flyoutBox = await flyout.boundingBox()
  expect(rowBox).not.toBeNull()
  expect(flyoutBox).not.toBeNull()
  // The flyout opens at the row, not at a height guessed from a long menu's needs.
  expect(Math.abs(flyoutBox!.y - rowBox!.y)).toBeLessThanOrEqual(8)
  // A field shorter than the viewport has nothing to scroll, so no scrollbar.
  expect(await flyout.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(false)
})

test('the target date control refuses a backwards window and stays open to correct it', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 500 })
  await openBoard(page)
  await page.locator('[data-card-id="st-enterprise-sso"]').click({ button: 'right' })
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  await menu.getByRole('button', { name: 'Target start' }).hover()

  const flyout = page.locator('[data-card-flyout]')
  const input = flyout.getByLabel('Target start')
  await input.fill('2999-01-01')
  await flyout.getByRole('button', { name: 'Set', exact: true }).click()
  await expect(flyout).toBeVisible()
  await expect(flyout.locator('[data-date-error]')).toContainText('Target start can’t be after target end')
  await expect(input).toHaveValue('2999-01-01')
})

test('a long flyout on a card at the bottom stays by its row and inside the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 500 })
  await openBoard(page)

  await page.locator('[data-card-id="st-invoice-numbering"]').click({ button: 'right' })
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  const row = menu.getByRole('button', { name: 'Priority' })
  await expect(row).toBeVisible()
  await row.hover()

  const flyout = page.locator('[data-card-flyout]')
  await expect(flyout).toBeVisible()
  const rowBox = await row.boundingBox()
  const flyoutBox = await flyout.boundingBox()
  expect(rowBox).not.toBeNull()
  expect(flyoutBox).not.toBeNull()

  // It lifts only enough to fit, rather than jumping to the top of the screen.
  expect(Math.abs(flyoutBox!.y - rowBox!.y)).toBeLessThanOrEqual(40)
  // And no part of it is left off the bottom of the viewport.
  expect(flyoutBox!.y).toBeGreaterThanOrEqual(0)
  expect(flyoutBox!.y + flyoutBox!.height).toBeLessThanOrEqual(500)
  // Its height is its content plus its border, so it ends without a scrollbar of its own edge.
  expect(await flyout.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(false)
})

test('the priority and type menus keep None bare', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click({ button: 'right' })
  const menu = page.locator('[data-card-menu][role="menu"]').first()

  await menu.getByRole('button', { name: 'Priority' }).hover()
  const priorityNone = page.locator('[data-card-flyout]').getByRole('button', { name: 'None', exact: true })
  await expect(priorityNone).toBeVisible()
  await expect(priorityNone.locator('svg')).toHaveCount(0)

  await menu.getByRole('button', { name: 'Type' }).hover()
  const typeNone = page.locator('[data-card-flyout]').getByRole('button', { name: 'None', exact: true })
  await expect(typeNone).toBeVisible()
  await expect(typeNone.locator('svg')).toHaveCount(0)
})

test('the type list carries each type’s icon beside its name', async ({ page }) => {
  await openBoard(page)

  // The seeded Bug type carries the bug glyph on its card; the context menu's Type list is
  // another type menu, so the same icon stands beside Bug there, in the type's colour.
  await page.locator('[data-card-id="st-signup-validation"]').click({ button: 'right' })
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  await menu.getByRole('button', { name: 'Type' }).hover()

  const flyout = page.locator('[data-card-flyout]')
  await expect(flyout).toBeVisible()
  const bug = flyout.getByRole('button', { name: /Bug/ }).locator('[data-type-icon]')
  await expect(bug).toBeVisible()
  await expect(bug).toHaveCSS('color', 'rgb(244, 63, 94)')
  // Every seeded type carries a glyph; it takes the dot's place, so no row shows both.
  await expect(flyout.locator('[data-type-icon]')).toHaveCount(5)
  await expect(flyout.locator('[data-type-swatch]')).toHaveCount(0)
  await expect(flyout.locator('[data-type-icon-slot]')).toHaveCount(0)
})
