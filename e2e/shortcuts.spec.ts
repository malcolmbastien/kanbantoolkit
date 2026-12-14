import { expect, test } from '@playwright/test'
import { openBoard } from './support'

/**
 * The keyboard has a page of its own.
 *
 * `?` opens it from the board, the palette reaches it by name, and neither steals the character
 * from a field somebody is typing in. Escape closes it and gives the focus back — the same contract
 * every other dialog keeps.
 */
test('? opens the sheet, traps the keyboard and gives it back', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-signup-rebuild"]')
  await card.focus()

  await page.keyboard.press('Shift+Slash')
  const sheet = page.locator('[data-shortcuts-sheet]')
  await expect(sheet).toBeVisible()
  await expect(sheet).toContainText('Keyboard shortcuts')
  await expect(sheet).toContainText('Command palette')
  await expect(sheet).toContainText('Search the workspace')
  await expect(sheet).toContainText('Card drawer')
  await expect(sheet).toContainText('Ctrl+K on Windows and Linux')
  await expect(sheet.locator(':focus')).toHaveCount(1)

  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  await expect(card).toBeFocused()
})

test('the toolbar opens the sheet without the keyboard', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Keyboard shortcuts', exact: true }).click()
  const sheet = page.locator('[data-shortcuts-sheet]')
  await expect(sheet).toBeVisible()
  await expect(sheet).toContainText('Keyboard shortcuts')
  await page.getByRole('button', { name: 'Close keyboard shortcuts' }).click()
  await expect(sheet).toHaveCount(0)
})

test('the search box wears the command palette shortcut', async ({ page }) => {
  await openBoard(page)
  const search = page.getByPlaceholder('Search the workspace…')
  await expect(search).toBeVisible()
  await expect(page.locator('kbd', { hasText: 'Ctrl' })).toBeVisible()
  await expect(page.locator('kbd', { hasText: 'K' })).toBeVisible()
  // Wide enough for the helper text and the shortcut together, not one truncating the other.
  expect((await search.boundingBox())!.width).toBeGreaterThanOrEqual(200)
})

test('? in a field is a question mark, not a request for the sheet', async ({ page }) => {
  await openBoard(page)
  const search = page.getByPlaceholder('Search the workspace…')
  await search.click()
  await search.press('?')
  await expect(search).toHaveValue('?')
  await expect(page.locator('[data-shortcuts-sheet]')).toHaveCount(0)
})

test('the palette opens the sheet by name', async ({ page }) => {
  await openBoard(page)
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('Control+k')
  const query = page.getByLabel('Command palette query')
  await expect(query).toBeVisible()
  await query.fill('keyboard shortcuts')
  await expect(
    page.getByRole('dialog', { name: 'Command palette' }).getByRole('button', { name: /Keyboard shortcuts/ }),
  ).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-shortcuts-sheet]')).toBeVisible()
  await expect(page.getByLabel('Command palette query')).toHaveCount(0)
})
