import { expect, test } from '@playwright/test'
import { cardsIn, lane, laneRegion, openBoard } from './support'

/**
 * Multi-select is a card group, not a filter on the board.
 *
 * The cards outside the group stay as they are — they are the next thing a reader may shift-click,
 * not things the board has ruled out. And the assignee suggestion list belongs above the fixed bulk
 * bar, not below the bottom of the screen.
 */

test('dragging one card moves the whole selection, and keeps the selection', async ({ page }) => {
  await openBoard(page)
  const first = page.locator('[data-card-id="st-signup-rebuild"]')
  const second = page.locator('[data-card-id="st-signup-validation"]')
  await first.click({ modifiers: ['Shift'] })
  await second.click({ modifiers: ['Shift'] })
  const bulk = page.locator('[data-bulk-actions]')
  await expect(bulk).toContainText('2 selected')

  await first.scrollIntoViewIfNeeded()
  const from = await first.boundingBox()
  const to = await lane(page, 'Done').boundingBox()
  if (!from || !to) throw new Error('The group drag has no box to travel between.')
  await page.mouse.move(from.x + from.width / 2, from.y + 18)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + to.height - 10, { steps: 12 })

  // The graphic says a group is in the air, not one card.
  await expect(page.locator('[data-drag-layer]')).toHaveCount(1)
  await expect(page.locator('[data-drag-count]')).toHaveText('2')

  await page.mouse.up()

  // Both cards landed, in the order the group was carried: the grabbed card first.
  const done = await cardsIn(page, 'Done')
  expect(done).toContain('st-signup-rebuild')
  expect(done).toContain('st-signup-validation')
  expect(done.slice(-2)).toEqual(['st-signup-rebuild', 'st-signup-validation'])
  // The gesture moved cards, not opened one, and the selection is still there for the next verb.
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  await expect(bulk).toContainText('2 selected')
})

test('bulk triage sets priority, tags and target dates for the whole selection', async ({ page }) => {
  await openBoard(page)
  const first = page.locator('[data-card-id="st-signup-rebuild"]')
  const second = page.locator('[data-card-id="st-signup-validation"]')

  await first.click({ modifiers: ['Shift'] })
  await second.click({ modifiers: ['Shift'] })
  const bulk = page.locator('[data-bulk-actions]')
  await expect(bulk).toContainText('2 selected')
  // The bar groups its actions instead of presenting one continuous row.
  await expect(bulk.locator('[data-bulk-group]')).toHaveCount(4)
  for (const group of ['Move', 'Triage', 'Organize', 'File']) {
    await expect(bulk.locator('[data-bulk-group]').getByRole('heading', { name: group, exact: true })).toBeVisible()
  }
  await expect(bulk.getByRole('button', { name: 'Delete', exact: true })).toBeVisible()

  const priorityTrigger = bulk.getByLabel('Set priority for selected cards')
  await priorityTrigger.click()
  const priorityMenu = page.getByRole('listbox', { name: 'Set priority for selected cards' })
  // None is bare in the menu too: no dash, icon or coloured mark beside it.
  await expect(priorityMenu.getByRole('option', { name: 'None' }).locator('svg')).toHaveCount(0)
  // Escape closes the menu alone, leaving the selection active.
  await page.keyboard.press('Escape')
  await expect(priorityMenu).toHaveCount(0)
  await expect(bulk).toContainText('2 selected')
  await priorityTrigger.click()
  const high = priorityMenu.getByRole('option', { name: 'High' })
  await expect(high.locator('[data-priority-icon]')).toBeVisible()
  await high.click()
  await expect(priorityTrigger).toContainText('High')

  const tagTrigger = bulk.getByLabel('Add a tag to selected cards')
  await tagTrigger.click()
  const tagMenu = page.getByRole('listbox', { name: 'Add a tag to selected cards' })
  const security = tagMenu.getByRole('option', { name: 'security' })
  await expect(security.locator('[data-type-icon]')).toHaveCSS('color', 'rgb(244, 63, 94)')
  await expect(security.locator('[data-tag-swatch]')).toHaveCount(0)
  await security.click()
  await expect(tagTrigger).toContainText('security')
  await expect(tagTrigger.locator('[data-type-icon]')).toHaveCSS('color', 'rgb(244, 63, 94)')
  await expect(tagTrigger.locator('[data-tag-swatch]')).toHaveCount(0)

  await bulk.getByLabel('Target start for selected cards').fill('2026-11-02')
  await bulk.getByLabel('Target end for selected cards').fill('2026-11-27')
  await expect(bulk.getByLabel('Target start for selected cards')).toHaveValue('2026-11-02')
  await expect(bulk.getByLabel('Target end for selected cards')).toHaveValue('2026-11-27')
  // A start after the existing end refuses the batch without changing either card.
  await bulk.getByLabel('Target start for selected cards').fill('2026-12-01')
  await expect(bulk.locator('[data-date-error]')).toContainText('Target start can’t be after target end')
  await bulk.getByLabel('Target start for selected cards').fill('2026-11-02')
  await expect(bulk.locator('[data-date-error]')).toHaveCount(0)
  // An end before the start is refused the same way.
  await bulk.getByLabel('Target end for selected cards').fill('2026-10-01')
  await expect(bulk.locator('[data-date-error]')).toContainText('Target end can’t be before target start')
  await bulk.getByLabel('Target end for selected cards').fill('2026-11-27')
  await expect(bulk.locator('[data-date-error]')).toHaveCount(0)

  await bulk.getByLabel('Due date for selected cards').fill('2026-11-15')
  await expect(bulk.getByLabel('Target start for selected cards')).toHaveValue('2026-11-02')
  await expect(bulk.getByLabel('Target end for selected cards')).toHaveValue('2026-11-27')
  await expect(bulk.getByLabel('Due date for selected cards')).toHaveValue('2026-11-15')

  await bulk.getByTitle('Clear the selection (Esc)').click()
  await first.click()
  let panel = page.locator('[data-item-panel]')
  await expect(panel.locator('label', { hasText: 'Priority' }).locator('button').first()).toContainText('High')
  await expect(panel).toContainText('security')
  await expect(panel.getByLabel('Target start', { exact: true })).toHaveValue('2026-11-02')
  await expect(panel.getByLabel('Target end', { exact: true })).toHaveValue('2026-11-27')
  await expect(panel.getByLabel('Due date', { exact: true })).toHaveValue('2026-11-15')
  await panel.getByRole('button', { name: 'Close' }).click()

  await second.click()
  panel = page.locator('[data-item-panel]')
  await expect(panel.locator('label', { hasText: 'Priority' }).locator('button').first()).toContainText('High')
  await expect(panel).toContainText('security')
  await expect(panel.getByLabel('Target start', { exact: true })).toHaveValue('2026-11-02')
  await expect(panel.getByLabel('Target end', { exact: true })).toHaveValue('2026-11-27')
  await expect(panel.getByLabel('Due date', { exact: true })).toHaveValue('2026-11-15')
})

test('a card group leaves the other cards selectable, and the assignee list opens upward', async ({ page }) => {
  await openBoard(page)
  const first = page.locator('[data-card-id="st-signup-rebuild"]')
  const second = page.locator('[data-card-id="st-signup-validation"]')

  await first.click({ modifiers: ['Shift'] })
  const bulk = page.locator('[data-bulk-actions]')
  await expect(bulk).toContainText('1 selected')
  // The card not in the group is still a normal, selectable card.
  await expect(second).not.toHaveClass(/opacity-40/)

  // An initiative is not a card and cannot join the group: it recedes, and pressing it neither
  // opens its drawer nor changes the selection.
  const initiative = page.locator('[data-workflow="initiatives"] [data-card-id="init-billing"]')
  await expect(initiative).toHaveClass(/opacity-40/)
  await initiative.click()
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  await expect(bulk).toContainText('1 selected')

  await second.click({ modifiers: ['Shift'] })
  await expect(bulk).toContainText('2 selected')

  // The fixed bar sits at the bottom, so the people list must flip above its field rather than
  // continue off the viewport.
  const assign = page.getByRole('combobox', { name: 'Add a person to the selected cards' })
  await assign.click()
  const list = page.getByRole('listbox', { name: 'People in this workspace' })
  await expect(list).toBeVisible()
  const field = await assign.boundingBox()
  const menu = await list.boundingBox()
  expect(field).not.toBeNull()
  expect(menu).not.toBeNull()
  expect(menu!.y + menu!.height).toBeLessThanOrEqual(field!.y)
  expect(menu!.y).toBeGreaterThanOrEqual(0)
})

test('the wide card menu does not offer Select; Shift-click starts a selection', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-signup-rebuild"]')
  await card.click({ button: 'right' })
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  await expect(menu).toBeVisible()
  await expect(menu.getByText('Select', { exact: true })).toHaveCount(0)

  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await card.click({ modifiers: ['Shift'] })
  await expect(page.locator('[data-bulk-actions]')).toContainText('1 selected')
})

test('the bulk bar deletes selected discovery options permanently', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=discovery')
  const ideas = laneRegion(page, 'Ideas', 'Discovery')
  const options = ideas.locator('[data-card-id]')
  // The seeded board has options; make sure there are two to select.
  while ((await options.count()) < 2) {
    await page.getByRole('button', { name: 'Option', exact: true }).click()
    const panel = page.locator('[data-item-panel]')
    await expect(panel).toBeVisible()
    await panel.getByRole('button', { name: 'Close' }).click()
    await expect(panel).toHaveCount(0)
  }
  const ids = await options.evaluateAll((cards) =>
    cards.slice(0, 2).map((card) => card.getAttribute('data-card-id') ?? ''),
  )
  await ideas.locator(`[data-card-id="${ids[0]}"]`).click({ modifiers: ['Shift'] })
  await ideas.locator(`[data-card-id="${ids[1]}"]`).click({ modifiers: ['Shift'] })
  const bulk = page.locator('[data-bulk-actions]')
  await expect(bulk).toContainText('2 selected')
  await bulk.getByRole('button', { name: 'Delete', exact: true }).click()
  const confirm = page.locator('[data-confirm-dialog]')
  await expect(confirm).toContainText('Delete 2 options?')
  await confirm.getByRole('button', { name: 'Delete 2', exact: true }).click()
  await expect(bulk).toHaveCount(0)
  await expect(ideas.locator(`[data-card-id="${ids[0]}"]`)).toHaveCount(0)
  await expect(ideas.locator(`[data-card-id="${ids[1]}"]`)).toHaveCount(0)
})

