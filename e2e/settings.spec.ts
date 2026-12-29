import { expect, test } from '@playwright/test'
import { openBoard, openOverviewDetails } from './support'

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
  await expect(page.getByRole('button', { name: 'Filters', exact: true })).toBeVisible()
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
  await openOverviewDetails(panel)
  await expect(panel.locator('[data-overview-fields] [data-type-icon]')).toHaveCount(1)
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
  await expect(cardsPanel.getByText('Initiative categories', { exact: true })).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: 'New initiative category' })).toHaveCount(0)
  await expect(dialog.getByPlaceholder('Define a new card type…')).toHaveCount(0)

  // The icon takes the colour dot's place in the list: the bug glyph is rose, with no circle.
  const bugRow = dialog.getByTitle('Edit Bug').locator('..')
  await expect(bugRow.locator('[data-type-icon]')).toHaveCSS('color', 'rgb(244, 63, 94)')
  await expect(bugRow.locator('[data-type-swatch]')).toHaveCount(0)

  // Editing Bug opens one combined colour and icon popup from its own mark. Escape closes only
  // the panel, and the dialog stays open with the trigger focused.
  await dialog.getByTitle('Edit Bug').click()
  const trigger = dialog.getByRole('button', { name: 'Edit Bug type appearance' })
  await trigger.click()
  const bugIcons = dialog.getByRole('group', { name: 'Bug type icon' })
  const bugColours = dialog.getByRole('group', { name: 'Bug type colour presets' })
  await expect(bugIcons).toBeVisible()
  await expect(bugColours.getByRole('button')).toHaveCount(18)
  await page.keyboard.press('Escape')
  await expect(bugIcons).toHaveCount(0)
  await expect(dialog).toBeVisible()
  await expect(trigger).toBeFocused()

  await trigger.click()
  await bugIcons.getByRole('button', { name: 'Default icon' }).click()
  await expect(bugIcons).toBeVisible()
  await page.keyboard.press('Escape')
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  // With no custom glyph, every card type still carries a mark: the default Card glyph in the
  // type's own colour, never a plain dot.
  await expect(cardsPanel.locator('[data-type-icon]')).toHaveCount(5)
  const defaultRow = dialog.getByTitle('Edit Bug').locator('..')
  await expect(defaultRow.locator('[data-type-icon]')).toHaveCSS('color', 'rgb(244, 63, 94)')
  await expect(defaultRow.locator('[data-type-icon] svg')).toHaveClass(/lucide-square-check/)
  await expect(defaultRow.locator('[data-type-swatch]')).toHaveCount(0)
  await expect(page.locator('[data-card-id="st-signup-validation"] [data-type-icon]')).toBeVisible()
  await expect(page.locator('[data-card-id="st-signup-validation"]')).toContainText('Bug')

  // Picking another glyph puts one back beside the name.
  await dialog.getByTitle('Edit Bug').click()
  await dialog.getByRole('button', { name: 'Edit Bug type appearance' }).click()
  await dialog.getByRole('group', { name: 'Bug type icon' }).getByRole('button', { name: 'Feature icon' }).click()
  await page.keyboard.press('Escape')
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(cardsPanel.locator('[data-type-icon]')).toHaveCount(5)

  await dialog.getByRole('button', { name: 'Close board settings' }).click()
  await expect(page.locator('[data-card-id="st-signup-validation"] [data-type-icon]')).toBeVisible()
})

test('an initiative category’s icon is chosen in Board settings and shows on its initiatives', async ({ page }) => {
  await page.goto('/app?board=b-portfolio')
  const card = page.locator('[data-workflow="initiatives"] [data-card-id="init-journey"]')
  await expect(card).toBeVisible()
  await expect(card.locator('[data-card-header]').getByLabel('Category: Workstream')).toBeVisible()
  // With no custom icon, the category wears the default Launch rocket in its category tone.
  await expect(card.locator('[data-card-header] [data-type-icon]')).toHaveCount(1)
  await expect(card.locator('[data-card-header] [data-type-icon] svg')).toHaveClass(/lucide-rocket/)

  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const dialog = page.locator('[data-board-settings]')
  await dialog.getByRole('tab', { name: 'Initiatives', exact: true }).click()
  const panel = dialog.locator('#board-settings-panel-initiatives')
  const trigger = panel.getByRole('button', { name: 'Edit Workstream category appearance' })
  await expect(trigger).toHaveAttribute('data-type-icon-trigger', 'rocket')
  await trigger.click()
  const icons = panel.getByRole('group', { name: 'Workstream category icon' })
  await expect(icons).toBeVisible()
  await icons.getByRole('button', { name: 'Feature icon' }).click()
  await expect(trigger).toHaveAttribute('data-type-icon-trigger', 'star')
  await expect(trigger.locator('[data-type-icon]')).toHaveCSS('color', 'rgb(14, 165, 233)')
  await expect(trigger.locator('svg').first()).toBeVisible()
  await expect(icons).toBeVisible()
  await page.keyboard.press('Escape')
  await dialog.getByRole('button', { name: 'Close board settings' }).click()

  const categoryIcon = card.locator('[data-card-header] [data-type-icon]')
  await expect(categoryIcon).toBeVisible()
  await expect(categoryIcon).toHaveCSS('color', 'rgb(3, 105, 161)')
  await expect(categoryIcon.locator('svg')).toHaveClass(/lucide-star/)

  // Compact shows the same coloured icon embedded in the category's tinted left accent slice.
  await page.getByRole('radio', { name: 'Compact' }).click()
  const compactAccent = card.locator('[data-card-category-accent]')
  await expect(compactAccent).toBeVisible()
  await expect(compactAccent).toHaveCSS('background-color', 'rgb(240, 249, 255)')
  await expect(compactAccent.locator('[data-card-type-edge]')).toBeVisible()
  await expect(compactAccent.locator('[data-card-type-icon] svg')).toHaveCSS('color', 'rgb(3, 105, 161)')
  await expect(card).toHaveAttribute('aria-label', /Onboarding journey.*Workstream/)
  // An initiative with no category draws no category accent or icon at Compact.
  const bare = page.locator('[data-workflow="initiatives"] [data-card-id="init-trust"]')
  await expect(bare.locator('[data-card-category-accent]')).toHaveCount(0)
  await expect(bare.locator('[data-card-type-edge]')).toHaveCount(0)
  await page.getByRole('radio', { name: 'Full' }).click()

  // The drawer's Category picker shows the icon in the field and every option.
  await card.click()
  const itemPanel = page.locator('[data-item-panel]')
  await openOverviewDetails(itemPanel)
  const categoryButton = itemPanel.getByRole('button', { name: 'Category: Workstream' })
  await expect(categoryButton.locator('[data-type-icon]')).toHaveCSS('color', 'rgb(14, 165, 233)')
  await categoryButton.click()
  const listbox = itemPanel.getByRole('listbox', { name: 'Category' })
  await expect(listbox.getByRole('option', { name: /Workstream/ }).locator('[data-type-icon]')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(itemPanel).toBeVisible()
  await itemPanel.getByRole('button', { name: 'Close' }).click()

  // Clearing the custom icon returns the category to its default rocket glyph.
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  await dialog.getByRole('tab', { name: 'Initiatives', exact: true }).click()
  const clearTrigger = panel.getByRole('button', { name: 'Edit Workstream category appearance' })
  await clearTrigger.click()
  await panel.getByRole('group', { name: 'Workstream category icon' }).getByRole('button', { name: 'Default icon' }).click()
  await expect(clearTrigger).toHaveAttribute('data-type-icon-trigger', 'rocket')
  await page.keyboard.press('Escape')
  await dialog.getByRole('button', { name: 'Close board settings' }).click()
  await expect(card.locator('[data-card-header] [data-type-icon] svg')).toHaveClass(/lucide-rocket/)
})

test('a new initiative category takes an icon from the creation row', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const dialog = page.locator('[data-board-settings]')
  await dialog.getByRole('tab', { name: 'Initiatives', exact: true }).click()
  const panel = dialog.locator('#board-settings-panel-initiatives')
  await panel.getByRole('button', { name: 'New initiative category' }).click()
  const newIcon = panel.getByRole('button', { name: 'Edit New category appearance' })
  await expect(newIcon).toHaveAttribute('data-type-icon-trigger', 'rocket')
  await newIcon.click()
  await panel.getByRole('group', { name: 'New category icon' }).getByRole('button', { name: 'Feature icon' }).click()
  await page.keyboard.press('Escape')
  await panel.getByPlaceholder('Define a new initiative category…').fill('Probe category')
  await panel.getByRole('button', { name: 'Add category' }).click()
  const trigger = panel.getByRole('button', { name: 'Edit Probe category category appearance' })
  await expect(trigger).toHaveAttribute('data-type-icon-trigger', 'star')
  await expect(trigger.locator('svg').first()).toBeVisible()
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
  await openOverviewDetails(panel)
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
  const trigger = dialog.getByRole('button', { name: 'Edit security tag appearance' })
  await trigger.click()
  await dialog.getByRole('group', { name: 'security tag icon' }).getByRole('button', { name: 'No icon' }).click()
  await page.keyboard.press('Escape')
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
  await dialog.getByRole('button', { name: 'Edit security tag appearance' }).click()
  await dialog.getByRole('group', { name: 'security tag icon' }).getByRole('button', { name: 'Feature icon' }).click()
  await page.keyboard.press('Escape')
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

  // The form waits behind its button, like the card-type form does.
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
