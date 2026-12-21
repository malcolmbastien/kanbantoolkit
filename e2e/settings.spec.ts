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
  await dialog.getByRole('tab', { name: 'Export', exact: true }).click()
  const exportPanel = dialog.locator('#board-settings-panel-export')
  await expect(exportPanel.getByText('Export', { exact: true })).toBeVisible()
  await expect(exportPanel.getByRole('button', { name: 'Export CSV' })).toBeVisible()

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
  // The button's own box is the hit target: pressing just outside it, on the properties ground,
  // must not open the menu or dismiss the drawer.
  const typeButton = panel.getByRole('button', { name: 'Type: Bug' })
  const box = (await typeButton.boundingBox())!
  await page.mouse.click(box.x + box.width + 8, box.y + box.height / 2)
  await expect(panel.getByRole('listbox', { name: 'Type' })).toHaveCount(0)
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Type: Bug' }).click()
  await expect(panel.getByRole('option', { name: /Bug/ }).locator('[data-type-icon]')).toBeVisible()
})

test('a type’s icon is chosen and cleared in Board settings, under Cards', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const dialog = page.locator('[data-board-settings]')
  await dialog.getByRole('tab', { name: 'Cards' }).click()

  // The seeded types carry glyphs beside their names in the list, and the creation forms
  // wait behind their buttons, placeholders and all. Scoped to the Cards panel: the hidden
  // Tags panel carries its own seeded tag glyphs in the same dialog.
  const cardsPanel = dialog.locator('#board-settings-panel-cards')
  await expect(cardsPanel.locator('[data-type-icon]')).toHaveCount(5)
  await expect(cardsPanel.getByRole('button', { name: 'New card type' })).toBeVisible()
  await expect(cardsPanel.getByText('Initiative kinds', { exact: true })).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: 'New initiative kind' })).toHaveCount(0)
  await expect(dialog.getByPlaceholder('Define a new card type…')).toHaveCount(0)

  // The icon takes the colour dot's place in the list: the bug glyph is rose, with no circle.
  const bugRow = dialog.getByTitle('Edit Bug').locator('..')
  await expect(bugRow.locator('[data-type-icon]')).toHaveCSS('color', 'rgb(244, 63, 94)')
  await expect(bugRow.locator('[data-type-swatch]')).toHaveCount(0)

  // Editing Bug and clearing its icon takes the glyph out of the list. The icon sits in a
  // popover like the colour swatches: the trigger states the choice, Escape closes only the
  // panel, and the dialog stays open with the trigger focused.
  await dialog.getByTitle('Edit Bug').click()
  const trigger = dialog.getByRole('button', { name: /Bug type:/ })
  await trigger.click()
  const bugIcons = dialog.getByRole('group', { name: 'Bug type icon' })
  await expect(bugIcons).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(bugIcons).toHaveCount(0)
  await expect(dialog).toBeVisible()
  await expect(trigger).toBeFocused()

  await trigger.click()
  await bugIcons.getByRole('button', { name: 'No icon' }).click()
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(cardsPanel.locator('[data-type-icon]')).toHaveCount(4)
  // With the glyph gone, the list falls back to the type's colour dot.
  const dotRow = dialog.getByTitle('Edit Bug').locator('..')
  await expect(dotRow.locator('[data-type-swatch]')).toHaveCSS('background-color', 'rgb(244, 63, 94)')
  await expect(dotRow.locator('[data-type-icon]')).toHaveCount(0)
  // With the glyph gone, the card face shows the name alone — no empty slot where it sat.
  await expect(page.locator('[data-card-id="st-signup-validation"] [data-type-icon-slot]')).toHaveCount(0)
  await expect(page.locator('[data-card-id="st-signup-validation"]')).toContainText('Bug')

  // Picking another glyph puts one back beside the name.
  await dialog.getByTitle('Edit Bug').click()
  await dialog.getByRole('button', { name: /Bug type:/ }).click()
  await dialog.getByRole('group', { name: 'Bug type icon' }).getByRole('button', { name: 'Feature icon' }).click()
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(cardsPanel.locator('[data-type-icon]')).toHaveCount(5)

  await dialog.getByRole('button', { name: 'Close board settings' }).click()
  await expect(page.locator('[data-card-id="st-signup-validation"] [data-type-icon]')).toBeVisible()
})

test('a tag’s icon stands beside its name, and is picked in Board settings', async ({ page }) => {
  await openBoard(page)

  // The seeded security tag carries the shield: on the card face's tag chip…
  const securityChip = page.locator('[data-card-id="st-enterprise-sso"] [title="Tag: security"]')
  await expect(securityChip.locator('[data-type-icon]')).toBeVisible()
  await expect(securityChip).toContainText('security')

  // …and beside its name in the drawer's tag picker, on a card that does not wear it yet, in
  // its rose colour with no colour dot beside it.
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const panel = page.locator('[data-item-panel]')
  await panel.getByRole('combobox', { name: 'Add a tag' }).click()
  const securityOption = panel.getByRole('option', { name: /security/ })
  await expect(securityOption.locator('[data-type-icon]')).toHaveCSS('color', 'rgb(244, 63, 94)')
  await expect(securityOption.locator('[data-tag-swatch]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')

  // Editing a tag works like editing a type: behind the pencil, committed only on Save.
  // A rename abandoned with Cancel never reaches the card.
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const dialog = page.locator('[data-board-settings]')
  await dialog.getByRole('tab', { name: 'Tags' }).click()
  // The read row already shows the shield in the tag's rose, with no colour dot.
  const tagRow = dialog.getByTitle('Edit security').locator('..')
  await expect(tagRow.locator('[data-type-icon]')).toHaveCSS('color', 'rgb(244, 63, 94)')
  await expect(tagRow.locator('[data-tag-swatch]')).toHaveCount(0)
  await dialog.getByTitle('Edit security').click()
  await dialog.getByLabel('security name').fill('renamed security')
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(dialog.getByText('security', { exact: true })).toBeVisible()
  await expect(securityChip).toContainText('security')

  // Clearing the tag's icon — inside the edit row, saved — falls back to the generic mark.
  await dialog.getByTitle('Edit security').click()
  const trigger = dialog.getByRole('button', { name: /security tag:/ })
  await trigger.click()
  await dialog.getByRole('group', { name: 'security tag icon' }).getByRole('button', { name: 'No icon' }).click()
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  // The list row falls back to the tag's rose dot when its glyph is cleared.
  const dotRow = dialog.getByTitle('Edit security').locator('..')
  await expect(dotRow.locator('[data-tag-swatch]')).toHaveCSS('background-color', 'rgb(244, 63, 94)')
  await expect(dotRow.locator('[data-type-icon]')).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Close board settings' }).click()
  await expect(securityChip.locator('[data-type-icon]')).toHaveCount(0)
  await expect(securityChip).toContainText('security')

  // Picking a glyph puts one back beside the name.
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  await dialog.getByRole('tab', { name: 'Tags' }).click()
  await dialog.getByTitle('Edit security').click()
  await dialog.getByRole('button', { name: /security tag:/ }).click()
  await dialog.getByRole('group', { name: 'security tag icon' }).getByRole('button', { name: 'Feature icon' }).click()
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await dialog.getByRole('button', { name: 'Close board settings' }).click()
  await expect(securityChip.locator('[data-type-icon]')).toBeVisible()
})

test('a tag in use can be deleted from Board settings, and leaves every card', async ({ page }) => {
  await openBoard(page)
  const securityChip = page.locator('[data-card-id="st-enterprise-sso"] [title="Tag: security"]')
  await expect(securityChip).toBeVisible()

  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const dialog = page.locator('[data-board-settings]')
  await dialog.getByRole('tab', { name: 'Tags' }).click()
  await dialog.getByTitle('Remove security').click()

  // The warning names the consequence — and cancelling it changes nothing.
  const confirm = page.getByRole('dialog', { name: 'Delete the "security" tag?' })
  await expect(confirm).toBeVisible()
  await expect(confirm).toContainText('removes it from all of them')
  await confirm.getByRole('button', { name: 'Cancel' }).click()
  await expect(securityChip).toBeVisible()

  await dialog.getByTitle('Remove security').click()
  await page.getByRole('dialog', { name: 'Delete the "security" tag?' }).getByRole('button', { name: 'Delete tag' }).click()
  await dialog.getByRole('button', { name: 'Close board settings' }).click()

  // The definition is gone, the card is not: it simply no longer wears the tag.
  await expect(securityChip).toHaveCount(0)
  await expect(page.locator('[data-card-id="st-enterprise-sso"]')).toContainText('Enterprise SSO')
})

test('a new tag is created from behind the New tag button', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const dialog = page.locator('[data-board-settings]')
  await dialog.getByRole('tab', { name: 'Tags' }).click()

  // The form waits behind its button, like the card-type and kind forms do.
  await expect(dialog.getByRole('button', { name: 'New tag' })).toBeVisible()
  await expect(dialog.getByPlaceholder('Define a new tag…')).toHaveCount(0)

  await dialog.getByRole('button', { name: 'New tag' }).click()
  const field = dialog.getByPlaceholder('Define a new tag…')
  await expect(field).toBeVisible()
  await expect(field).toBeFocused()
  await field.fill('Probe tag')
  await dialog.getByRole('button', { name: 'Add tag' }).click()

  // Created, and the form has closed itself again.
  await expect(dialog.getByText('Probe tag', { exact: true })).toBeVisible()
  await expect(dialog.getByPlaceholder('Define a new tag…')).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: 'New tag' })).toBeVisible()
})
