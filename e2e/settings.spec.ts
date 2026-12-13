import { expect, test } from '@playwright/test'
import { openBoard } from './support'

/**
 * A board's CSV export belongs with the board's settings, not among the controls a reader uses to
 * read and move the work.
 */
test('a board exports its cards from Board settings, not the working toolbar', async ({ page }) => {
  await openBoard(page)
  await expect(page.getByRole('button', { name: 'Export CSV' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const dialog = page.locator('[data-board-settings]')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByText('Export', { exact: true })).toBeVisible()

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: 'Export CSV' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('team-atlas-cards.csv')

  await dialog.getByRole('button', { name: 'Close board settings' }).click()
  await expect(dialog).toHaveCount(0)
  // The working bar still carries the board's reading controls.
  await expect(page.getByRole('button', { name: 'Filters' })).toBeVisible()
})

test('a card type’s icon stands beside its name on the card and in the type menu', async ({ page }) => {
  await openBoard(page)

  // The seeded Bug type carries the bug glyph: on the card's own chip…
  const bug = page.locator('[data-card-id="st-signup-validation"]')
  await expect(bug.locator('[data-type-icon]')).toBeVisible()
  await expect(bug).toContainText('Bug')

  // …in the drawer's type button, and again beside Bug in the open menu.
  await bug.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel.locator('[data-type-icon]')).toHaveCount(1)
  await panel.getByRole('button', { name: 'Type: Bug' }).click()
  await expect(panel.getByRole('option', { name: /Bug/ }).locator('[data-type-icon]')).toBeVisible()
})

test('a type’s icon is chosen and cleared in Board settings, under Cards', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const dialog = page.locator('[data-board-settings]')
  await dialog.getByRole('tab', { name: 'Cards' }).click()

  // The seeded types carry glyphs beside their names in the list.
  await expect(dialog.locator('[data-type-icon]')).toHaveCount(5)

  // Editing Bug and clearing its icon takes the glyph out of the list. The selector appears
  // twice in the dialog — for the type being edited and for a new one — so scope to Bug's group.
  await dialog.getByTitle('Edit Bug').click()
  const bugIcons = dialog.getByRole('group', { name: 'Bug type icon' })
  await bugIcons.getByRole('button', { name: 'No icon' }).click()
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(dialog.locator('[data-type-icon]')).toHaveCount(4)

  // Picking another glyph puts one back beside the name.
  await dialog.getByTitle('Edit Bug').click()
  await dialog.getByRole('group', { name: 'Bug type icon' }).getByRole('button', { name: 'Feature icon' }).click()
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(dialog.locator('[data-type-icon]')).toHaveCount(5)

  await dialog.getByRole('button', { name: 'Close board settings' }).click()
  await expect(page.locator('[data-card-id="st-signup-validation"] [data-type-icon]')).toBeVisible()
})
