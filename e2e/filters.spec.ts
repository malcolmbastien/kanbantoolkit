import { expect, test } from '@playwright/test'
import { addCardTo, addExtraPeople, openBoard } from './support'

/**
 * A filter is a reading, not always an erasure.
 *
 * Dim keeps the rest of the board in view and only recedes it; Hide is the old narrowed board.
 * Counts and WIP still describe the whole lane either way.
 */
test('a filter is cleared from the floating notice without losing the board', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  await page.getByPlaceholder(/Title or description contains/).fill('Migrate')
  await page.getByTitle('Close filters').click()

  const bar = page.locator('[data-board-toolbar]')
  const notice = page.locator('[data-filter-notice]')
  await expect(bar.getByRole('button', { name: 'Clear filters' })).toHaveCount(0)
  await expect(notice).toBeVisible()
  await expect(page.locator('[data-filter-dimmed]')).not.toHaveCount(0)
  await notice.getByRole('button', { name: 'Clear filters' }).click()
  await expect(notice).toHaveCount(0)
  await expect(page.locator('[data-filter-dimmed]')).toHaveCount(0)
})

test('clicking the board dismisses the filter drawer', async ({ page }) => {
  await openBoard(page)
  const filters = page.getByRole('button', { name: 'Filters', exact: true })
  await filters.click()
  const panel = page.locator('[data-filters-panel]')
  await expect(panel).toBeVisible()

  // A press inside the drawer belongs to the drawer.
  await panel.getByRole('heading', { name: 'Card filters' }).click()
  await expect(panel).toBeVisible()

  // A press on the board's ground closes it, just like an open card's drawer.
  await page.locator('[data-workflow="cards"]').first().click({ position: { x: 4, y: 4 } })
  await expect(panel).toHaveCount(0)
  await expect(filters).toHaveAttribute('aria-expanded', 'false')
})

test('the Filters chevron opens quick status filters from the secondary bar', async ({ page }) => {
  await openBoard(page)
  const control = page.locator('[data-filters-control]')
  const main = control.locator('[data-filters-toggle]')
  const quick = control.locator('[data-quick-filters-toggle]')
  await expect(control).toBeVisible()
  await expect(main).toHaveText('Filters')
  await expect(quick).toHaveAttribute('aria-haspopup', 'menu')
  await expect(quick).toHaveAttribute('aria-expanded', 'false')

  await quick.click()
  const menu = page.locator('[data-quick-filters-menu]')
  await expect(menu).toBeVisible()
  await expect(menu).toHaveAttribute('aria-label', 'Quick filters')
  await expect(quick).toHaveAttribute('aria-expanded', 'true')
  const menuBox = (await menu.boundingBox())!
  const viewport = page.viewportSize()!
  expect(menuBox.x).toBeGreaterThanOrEqual(0)
  expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(viewport.width)
  expect(menuBox.y).toBeGreaterThanOrEqual(0)
  expect(menuBox.y + menuBox.height).toBeLessThanOrEqual(viewport.height)

  const names = ['Blocked', 'Overdue', 'Due soon', 'Late start', 'Unowned']
  for (const name of names) {
    const item = menu.getByRole('menuitemcheckbox', { name, exact: true })
    await expect(item).toBeVisible()
    await expect(item).toHaveAttribute('aria-checked', 'false')
  }
  const blocked = menu.getByRole('menuitemcheckbox', { name: 'Blocked', exact: true })
  await expect(blocked).toBeFocused()
  const late = menu.getByRole('menuitemcheckbox', { name: 'Late start', exact: true })

  // Toggling one quick filter applies it and leaves the menu open for another.
  await late.click()
  await expect(late).toHaveAttribute('aria-checked', 'true')
  await expect(menu).toBeVisible()
  await expect(page.locator('[data-card-id="st-invoice-numbering"]')).not.toHaveAttribute('data-filter-dimmed', '')
  await expect(page.locator('[data-card-id="st-usage-billing"]')).toHaveAttribute('data-filter-dimmed', '')
  const unowned = menu.getByRole('menuitemcheckbox', { name: 'Unowned', exact: true })
  await unowned.click()
  await expect(unowned).toHaveAttribute('aria-checked', 'true')
  await expect(menu).toBeVisible()

  // Escape closes the menu and gives focus back to the chevron.
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await expect(quick).toHaveAttribute('aria-expanded', 'false')
  await expect(quick).toBeFocused()

  // The drawer reads the same filter state as the quick menu.
  await main.click()
  const drawer = page.locator('[data-filters-panel]')
  await expect(drawer).toBeVisible()
  await expect(drawer.getByRole('checkbox', { name: /Late start/ })).toBeChecked()
  await expect(drawer.getByRole('checkbox', { name: /Unowned/ })).toBeChecked()
})

test('an open quick filter menu hides the floating active-filter notice', async ({ page }) => {
  await openBoard(page)
  const quick = page.locator('[data-quick-filters-toggle]')
  const menu = page.locator('[data-quick-filters-menu]')
  const notice = page.locator('[data-filter-notice]')
  const total = await page.locator('[data-workflow="cards"] [data-card-id]').count()

  await quick.click()
  await menu.getByRole('menuitemcheckbox', { name: 'Overdue', exact: true }).click()
  await expect(menu).toBeVisible()
  await expect(notice).toHaveCount(0)

  // The notice stays out of the menu's way while another quick choice is made.
  await menu.getByRole('menuitemcheckbox', { name: 'Blocked', exact: true }).click()
  await expect(menu).toBeVisible()
  await expect(notice).toHaveCount(0)

  // Closing the menu lets the notice return once with the count for the active filters.
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await expect(notice).toBeVisible()
  await expect(notice).toContainText('Filters active')
  await expect(notice).toContainText(`of ${total} cards`)
  await notice.getByRole('button', { name: 'Clear filters' }).click()
  await expect(notice).toHaveCount(0)
})

test('the secondary bar has no Clear filters button and the notice floats top-centre', async ({ page }) => {
  await openBoard(page)
  const quick = page.locator('[data-quick-filters-toggle]')
  const filtersButton = page.locator('[data-filters-toggle]')
  const menu = page.locator('[data-quick-filters-menu]')
  const notice = page.locator('[data-filter-notice]')
  const bar = page.locator('[data-board-toolbar]')
  const before = (await filtersButton.boundingBox())!

  await quick.click()
  const menuBefore = (await menu.boundingBox())!
  await menu.getByRole('menuitemcheckbox', { name: 'Overdue', exact: true }).click()

  // No secondary-bar Clear filters appears, so Filters and its open menu keep their positions.
  await expect(bar.getByRole('button', { name: 'Clear filters' })).toHaveCount(0)
  const after = (await filtersButton.boundingBox())!
  expect(Math.abs(after.x - before.x), 'the Filters button stays put').toBeLessThanOrEqual(1)
  const menuAfter = (await menu.boundingBox())!
  expect(Math.abs(menuAfter.x - menuBefore.x), 'the quick menu stays anchored').toBeLessThanOrEqual(1)
  expect(Math.abs(menuAfter.y - menuBefore.y)).toBeLessThanOrEqual(1)
  await expect(notice).toHaveCount(0)

  // Closing the menu shows the notice centred at the top of the board.
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await expect(notice).toBeVisible()
  const placement = await notice.evaluate((el) => {
    const parent = el.parentElement!.getBoundingClientRect()
    const rect = el.getBoundingClientRect()
    return {
      centerDelta: Math.abs(rect.left + rect.width / 2 - (parent.left + parent.width / 2)),
      topGap: rect.top - parent.top,
      inBounds: rect.left >= parent.left - 0.5 && rect.right <= parent.right + 0.5,
    }
  })
  expect(placement.centerDelta, 'the notice is centred over the board').toBeLessThanOrEqual(1.5)
  expect(placement.topGap).toBeGreaterThanOrEqual(8)
  expect(placement.topGap).toBeLessThanOrEqual(16)
  expect(placement.inBounds).toBe(true)

  await notice.getByRole('button', { name: 'Clear filters' }).click()
  await expect(notice).toHaveCount(0)
  const final = (await filtersButton.boundingBox())!
  expect(Math.abs(final.x - before.x), 'Filters still sits where it started').toBeLessThanOrEqual(1)
})

test('quick filters answer the keyboard and close on an outside click', async ({ page }) => {
  await openBoard(page)
  const quick = page.locator('[data-quick-filters-toggle]')
  await quick.focus()
  await page.keyboard.press('Enter')
  const menu = page.locator('[data-quick-filters-menu]')
  await expect(menu).toBeVisible()
  const blocked = menu.getByRole('menuitemcheckbox', { name: 'Blocked', exact: true })
  await expect(blocked).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(menu.getByRole('menuitemcheckbox', { name: 'Overdue', exact: true })).toBeFocused()
  await page.keyboard.press('End')
  await expect(menu.getByRole('menuitemcheckbox', { name: 'Unowned', exact: true })).toBeFocused()
  await page.keyboard.press('Home')
  await expect(blocked).toBeFocused()

  await page.mouse.click(600, 500)
  await expect(menu).toHaveCount(0)
  await expect(quick).toHaveAttribute('aria-expanded', 'false')
})

test('opening the quick filter menu while the drawer is open closes the drawer', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-filters-toggle]').click()
  await expect(page.locator('[data-filters-panel]')).toBeVisible()
  await page.locator('[data-quick-filters-toggle]').click()
  await expect(page.locator('[data-filters-panel]')).toHaveCount(0)
  await expect(page.locator('[data-quick-filters-menu]')).toBeVisible()
  await page.locator('[data-quick-filters-toggle]').click()
  await expect(page.locator('[data-quick-filters-menu]')).toHaveCount(0)
})

test('an active filter floats a notice with the shown count and a clear control on the board', async ({ page }) => {
  await openBoard(page)
  const notice = page.locator('[data-filter-notice]')
  const total = await page.locator('[data-workflow="cards"] [data-card-id]').count()
  await expect(notice).toHaveCount(0)

  await page.locator('[data-filters-toggle]').click()
  await page.getByRole('checkbox', { name: /Late start/ }).check()
  // With the filter drawer open, its own active-filter bar is the one place that speaks; no floating duplicate.
  await expect(page.locator('[data-filter-active-bar]')).toBeVisible()
  await expect(notice).toHaveCount(0)

  // Closing the filter drawer puts the notice on the board, naming the narrow set.
  await page.getByTitle('Close filters').click()
  await expect(page.locator('[data-filters-panel]')).toHaveCount(0)
  await expect(notice).toBeVisible()
  await expect(notice).toContainText('Filters active')
  await expect(notice).toContainText(`Showing 1 of ${total} cards`)
  await expect(notice).toContainText(`${total - 1} dimmed`)
  await expect(notice.locator('[data-filter-count]')).toHaveText(`Showing 1 of ${total} cards · ${total - 1} dimmed`)
  // The Filters control is a control only: no number of active filter categories.
  await expect(page.locator('[data-filters-toggle]')).toHaveText('Filters')
  await expect(page.locator('[data-filter-active-count]')).toHaveCount(0)

  // Opening the drawer hides the notice again; Hide drops the dimmed suffix on the board.
  await page.locator('[data-filters-toggle]').click()
  await expect(notice).toHaveCount(0)
  await page.getByRole('button', { name: 'Hide' }).click()
  await expect(notice).toHaveCount(0)
  await page.getByTitle('Close filters').click()
  await expect(notice.locator('[data-filter-count]')).toHaveText(`Showing 1 of ${total} cards`)
  await notice.getByRole('button', { name: 'Clear filters' }).click()
  await expect(notice).toHaveCount(0)
  await expect(page.locator('[data-filter-dimmed]')).toHaveCount(0)
  await expect(page.locator('[data-filter-clear]')).toHaveCount(0)
})

test('choices with no current card stay selectable, can be saved, and still filter status', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  const panel = page.locator('[data-filters-panel]')
  // No filter means no count header or active-filter bar at all.
  await expect(panel.locator('[data-filter-active-bar]')).toHaveCount(0)
  await expect(panel).not.toContainText('cards on this board')

  // A type and a priority the board defines but no active card wears stay selectable, so a
  // filter can be made for work that has not arrived yet.
  const epic = panel.getByRole('checkbox', { name: 'Epic' })
  await expect(epic).toBeEnabled()
  expect(await epic.evaluate((el) => el.closest('label')?.className)).not.toContain('opacity-40')
  await epic.check()
  const low = panel.getByRole('checkbox', { name: 'Low' })
  await expect(low).toBeEnabled()
  await low.check()
  await expect(panel.locator('[data-filter-active-bar]')).toContainText('0 of')
  await panel.getByRole('button', { name: 'Save current filters' }).click()
  await panel.getByPlaceholder('Name these filters').fill('Future epic low')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()
  const future = panel.locator('[data-saved-filter]').filter({ hasText: 'Future epic low' })
  await expect(future).toHaveAttribute('data-saved-filter-active', '')
  await panel.locator('[data-filter-active-bar]').getByRole('button', { name: 'Clear filters' }).click()
  await expect(future).not.toHaveAttribute('data-saved-filter-active', '')
  await expect(panel.locator('[data-filter-active-bar]')).toHaveCount(0)

  // Late start is a status filter, and the seeded board has one card that carries it.
  const late = page.getByRole('checkbox', { name: /Late start/ })
  await expect(late).toBeEnabled()
  await late.check()
  const summary = panel.locator('[data-filter-active-bar]')
  await expect(summary).toContainText('Filters active')
  await expect(summary).toContainText('1 of')

  const lateCard = page.locator('[data-card-id="st-invoice-numbering"]')
  const other = page.locator('[data-card-id="st-usage-billing"]')
  await expect(lateCard).not.toHaveAttribute('data-filter-dimmed', '')
  await expect(other).toHaveAttribute('data-filter-dimmed', '')

  // Unowned is the ownership warning: In Progress and nobody assigned. The card says so too.
  await late.uncheck()
  const unowned = page.getByRole('checkbox', { name: /Unowned/ })
  await expect(unowned).toBeEnabled()
  await unowned.check()
  const ownerless = page.locator('[data-card-id="st-pricing-cache"]')
  await expect(ownerless).not.toHaveAttribute('data-filter-dimmed', '')
  await expect(ownerless).toContainText('Unowned')
  // A tag and a warning are different shapes and marks: a tag is a pill with a tag icon, a
  // warning is a rounded badge with a triangle.
  const tag = ownerless.getByTitle('Tag: tech-debt')
  await expect(tag).toHaveClass(/rounded-full/)
  await expect(tag.locator('svg')).toHaveCount(1)
  const warning = ownerless.getByTitle('It is in progress and nobody is assigned')
  await expect(warning).toContainText('Unowned')
  await expect(warning).not.toHaveClass(/rounded-full/)
  await expect(warning.locator('svg')).toHaveCount(1)
  await expect(other).toHaveAttribute('data-filter-dimmed', '')
})

test('the assignee filter searches people instead of listing everyone', async ({ page }) => {
  await openBoard(page)
  // Add a crowd to the browser's workspace, then reload so the filter sees the large directory.
  await addExtraPeople(page)
  await openBoard(page)
  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  const panel = page.locator('[data-filters-panel]')

  // People are not a permanent checklist in the drawer.
  await expect(panel.getByRole('checkbox', { name: /Maya Blake|Extra Person 00/ })).toHaveCount(0)
  const picker = panel.getByRole('combobox', { name: 'Add an assignee to the filter' })
  await picker.fill('Extra Person')
  const listbox = page.getByRole('listbox', { name: 'People in this workspace' })
  await expect(listbox.getByRole('option')).toHaveCount(20)
  await expect(page.locator('[data-picker-more]')).toContainText('10 more')

  // Narrowing finds one; choosing adds a removable chip and activates the filter.
  await picker.fill('Extra Person 00')
  await expect(listbox.getByRole('option')).toHaveCount(1)
  await listbox.getByRole('option', { name: 'Extra Person 00' }).click()
  await expect(panel.locator('[data-filter-assignee="u-extra-0"]')).toContainText('Extra Person 00')
  await expect(panel.locator('[data-filter-active-bar]')).toContainText('Filters active')

  // The field opens again for another pick and closes after one, so Unassigned stays reachable.
  await picker.fill('Maya')
  await listbox.getByRole('option', { name: 'Maya Blake' }).click()
  await expect(panel.locator('[data-filter-assignee="u-mb"]')).toContainText('Maya Blake')
  await expect(listbox).toHaveCount(0)
  const unassigned = panel.getByRole('checkbox', { name: 'Unassigned' })
  await unassigned.check()
  await expect(panel.locator('[data-filter-active-bar]')).toBeVisible()

  // Chips remove people without clearing the filter; Clear filters resets the rest.
  await panel.getByRole('button', { name: 'Remove Extra Person 00 from the assignee filter' }).click()
  await expect(panel.locator('[data-filter-assignee="u-extra-0"]')).toHaveCount(0)
  await expect(panel.locator('[data-filter-assignee="u-mb"]')).toBeVisible()
  await panel.getByRole('button', { name: 'Remove Maya Blake from the assignee filter' }).click()
  await expect(panel.locator('[data-filter-assignee]')).toHaveCount(0)
  await expect(unassigned).toBeChecked()
  await panel.locator('[data-filter-active-bar]').getByRole('button', { name: 'Clear filters' }).click()
  await expect(unassigned).not.toBeChecked()
  await expect(panel.locator('[data-filter-active-bar]')).toHaveCount(0)
})

test('card filters leave the other workflows whole, and say so', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  await expect(page.getByText('Card filters', { exact: true })).toBeVisible()

  await page.getByPlaceholder(/Title or description contains/).fill('Migrate')
  // The cards workflow narrows; the initiatives and external work remain as context, marked.
  const initiatives = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Initiatives workflow' }) })
  await expect(initiatives.locator('[data-not-filtered]')).toBeVisible()
  await expect(page.locator('[data-workflow="boundary"] [data-not-filtered]')).toBeVisible()

  // Clearing the card filter removes the marker: nothing is being excluded any more.
  await page.getByPlaceholder(/Title or description contains/).fill('')
  await expect(initiatives.locator('[data-not-filtered]')).toHaveCount(0)
  await expect(page.locator('[data-workflow="boundary"] [data-not-filtered]')).toHaveCount(0)
})

test('opening Filters from an open card replaces the drawer with the filter panel', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-workflow="cards"] [data-card-id]').first().click()
  await expect(page.locator('[data-item-panel]')).toBeVisible()
  const cardWidth = (await page.locator('[data-item-panel]').boundingBox())?.width

  // The filter toggle is excluded from the drawer's outside-click close, so the press does not
  // dismiss the drawer and move the button out from under the pointer before the click lands.
  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  await expect(page.getByPlaceholder(/Title or description contains/)).toBeVisible()
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  // It replaces the drawer in the same column, at the same width.
  expect((await page.locator('[data-filters-panel]').boundingBox())?.width).toBe(cardWidth)
})

test('non-matching cards dim by default, and Hide narrows the board', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Filters', exact: true }).click()

  const modes = page.getByRole('group', { name: 'Filter mode' })
  await expect(modes.getByRole('button', { name: 'Dim' })).toHaveAttribute('aria-pressed', 'true')
  await expect(modes.getByRole('button', { name: 'Hide' })).toHaveAttribute('aria-pressed', 'false')

  await page.getByPlaceholder(/Title or description contains/).fill('Migrate')
  const summary = page.locator('[data-filter-active-bar]')
  await expect(summary).toContainText('dimmed')
  await expect(summary).toContainText('of')

  // A card outside the filter is still on the board, and says so without being removed.
  const other = page.locator('[data-workflow="cards"] [data-card-id]').filter({ hasText: 'Add usage-based billing events' })
  await expect(other).toBeVisible()
  await expect(other).toHaveAttribute('data-filter-dimmed', '')
  await expect(other).toHaveAttribute('aria-label', /does not match the active filters/)

  // Hide takes it away; Dim brings it back.
  await modes.getByRole('button', { name: 'Hide' }).click()
  await expect(other).toHaveCount(0)
  await expect(summary).toContainText('Showing')
  await modes.getByRole('button', { name: 'Dim' }).click()
  await expect(other).toBeVisible()
  await expect(other).toHaveAttribute('data-filter-dimmed', '')

  // Dim cards are context only: they cannot open, select, take the menu or move until cleared.
  await expect(other).toHaveAttribute('tabindex', '-1')
  await page.getByTitle('Close filters').click()
  await other.click()
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  await other.click({ modifiers: ['Shift'] })
  await expect(page.locator('[data-bulk-actions]')).toHaveCount(0)
  await other.click({ button: 'right' })
  await expect(page.locator('[data-card-menu]')).toHaveCount(0)
  // Clearing the filter makes it a card again.
  const notice = page.locator('[data-filter-notice]')
  await notice.getByRole('button', { name: 'Clear filters' }).click()
  await expect(other).not.toHaveAttribute('data-filter-dimmed', '')
  await expect(other).toHaveAttribute('tabindex', '0')
  await other.click()
  await expect(page.locator('[data-item-panel]')).toBeVisible()
  await expect(page.getByLabel('Title')).toHaveValue('Add usage-based billing events')
})

test('date created filters by age since the card was made', async ({ page }) => {
  await openBoard(page)
  // A new card is created now; seeded work on the board is older than a week.
  await addCardTo(page, 'Backlog')
  const fresh = page.locator('[data-workflow="cards"] [data-card-id]').filter({ hasText: 'New card' }).last()
  await expect(fresh).toBeVisible()
  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  const panel = page.locator('[data-filters-panel]')
  const section = panel.locator('section').filter({ hasText: 'Date created' })
  await section.getByRole('button', { name: '7+ days old' }).click()
  await expect(fresh).toHaveAttribute('data-filter-dimmed', '')
  const old = page.locator('[data-card-id="st-signup-rebuild"]')
  await expect(old).not.toHaveAttribute('data-filter-dimmed', '')
  await expect(panel.locator('[data-filter-active-bar]')).toContainText('cards match')
  // Saving it keeps the created choice.
  await panel.getByRole('button', { name: 'Save current filters' }).click()
  await panel.getByPlaceholder('Name these filters').fill('Older than a week')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(panel.locator('[data-saved-filter]').filter({ hasText: 'Older than a week' })).toHaveAttribute('data-saved-filter-active', '')
})

test('last updated filters by days since the card last changed, not by creation', async ({ page }) => {
  await openBoard(page)
  // A new card is changed now; seeded work on the board last changed long before a week ago.
  await addCardTo(page, 'Backlog')
  const changedRecently = page.locator('[data-workflow="cards"] [data-card-id]').filter({ hasText: 'New card' }).last()
  const unchanged = page.locator('[data-card-id="st-signup-rebuild"]')
  await expect(changedRecently).toBeVisible()
  await expect(unchanged).toBeVisible()
  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  const panel = page.locator('[data-filters-panel]')
  const section = panel.locator('section').filter({ hasText: 'Last updated' })
  await expect(section).toBeVisible()
  await section.getByRole('button', { name: '7+ days old' }).click()
  await expect(changedRecently).toHaveAttribute('data-filter-dimmed', '')
  await expect(unchanged).not.toHaveAttribute('data-filter-dimmed', '')
  await expect(panel.locator('[data-filter-active-bar]')).toContainText('cards match')

  // Saving it keeps the last-updated choice.
  await panel.getByRole('button', { name: 'Save current filters' }).click()
  await panel.getByPlaceholder('Name these filters').fill('Untouched a week')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(panel.locator('[data-saved-filter]').filter({ hasText: 'Untouched a week' })).toHaveAttribute(
    'data-saved-filter-active',
    '',
  )
})

test('the saved-filter name field appears only after choosing to save', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-filters-toggle]').click()
  const panel = page.locator('[data-filters-panel]')
  const start = panel.getByRole('button', { name: 'Save current filters' })
  await expect(start).toBeDisabled()
  await expect(panel.getByPlaceholder('Name these filters')).toHaveCount(0)

  await panel.getByRole('checkbox', { name: /Late start/ }).check()
  await expect(start).toBeEnabled()
  await start.click()
  const name = panel.getByPlaceholder('Name these filters')
  await expect(name).toBeVisible()
  await expect(name).toBeFocused()
  await name.fill('Temp')
  await panel.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(name).toHaveCount(0)
  await expect(start).toBeVisible()

  await start.click()
  await panel.getByPlaceholder('Name these filters').fill('Late starters')
  await panel.getByPlaceholder('Name these filters').press('Enter')
  await expect(name).toHaveCount(0)
  await expect(panel.locator('[data-saved-filter]').filter({ hasText: 'Late starters' })).toBeVisible()
})

test('a saved filter can be updated in place from the drawer', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-filters-toggle]').click()
  const panel = page.locator('[data-filters-panel]')
  await panel.getByRole('checkbox', { name: /Late start/ }).check()
  await panel.getByRole('button', { name: 'Save current filters' }).click()
  await panel.getByPlaceholder('Name these filters').fill('Watch list')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()
  const row = panel.locator('[data-saved-filter]').filter({ hasText: 'Watch list' })
  const update = row.getByRole('button', { name: 'Update saved filter Watch list' })
  const bar = panel.locator('[data-filter-active-bar]')

  await panel.getByRole('checkbox', { name: /Late start/ }).uncheck()
  await panel.getByRole('checkbox', { name: /Unowned/ }).check()
  await expect(row).not.toHaveAttribute('data-saved-filter-active', '')
  await expect(bar).toContainText('Filters active')
  await update.click()
  await expect(row).toHaveAttribute('data-saved-filter-active', '')
  await expect(bar).toContainText('Saved filter')
  await expect(bar.locator('[data-filter-active-name]')).toContainText('Watch list')

  await bar.getByRole('button', { name: 'Clear filters' }).click()
  await expect(row).not.toHaveAttribute('data-saved-filter-active', '')
  await expect(update).toBeDisabled()
  await row.getByRole('button', { name: 'Watch list', exact: true }).click()
  await expect(panel.getByRole('checkbox', { name: /Unowned/ })).toBeChecked()
  await expect(panel.getByRole('checkbox', { name: /Late start/ })).not.toBeChecked()
})

test('an active saved filter is clearly marked and can be cleared without deleting it', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-filters-toggle]').click()
  const panel = page.locator('[data-filters-panel]')
  await panel.getByRole('checkbox', { name: /Late start/ }).check()
  await panel.getByRole('button', { name: 'Save current filters' }).click()
  await panel.getByPlaceholder('Name these filters').fill('Late starters')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()

  const row = panel.locator('[data-saved-filter]').filter({ hasText: 'Late starters' })
  const bar = panel.locator('[data-filter-active-bar]')
  await expect(row).toHaveAttribute('data-saved-filter-active', '')
  await expect(row.locator('[data-saved-filter-active-label]')).toHaveText('Active')
  await expect(bar).toContainText('Saved filter')
  await expect(bar.locator('[data-filter-active-name]')).toContainText('Late starters')
  await expect(bar.getByRole('button', { name: 'Clear filters' })).toBeVisible()

  // The bar's Clear turns the filter off without deleting the saved entry, and the bar goes away.
  await bar.getByRole('button', { name: 'Clear filters' }).click()
  await expect(row).not.toHaveAttribute('data-saved-filter-active', '')
  await expect(row.locator('[data-saved-filter-active-label]')).toHaveCount(0)
  await expect(row).toContainText('Late starters')
  await expect(page.locator('[data-filter-notice]')).toHaveCount(0)
  await expect(panel.locator('[data-filter-active-bar]')).toHaveCount(0)
  await expect(panel).not.toContainText('cards on this board')

  // Applying it marks the row again; deleting is a separate trash action behind confirmation.
  await row.getByRole('button', { name: 'Late starters', exact: true }).click()
  await expect(row).toHaveAttribute('data-saved-filter-active', '')
  await expect(bar).toContainText('Saved filter')
  await row.getByRole('button', { name: 'Delete saved filter Late starters' }).click()
  const confirm = page.locator('[data-confirm-dialog]')
  await expect(confirm.getByRole('dialog', { name: 'Delete the saved filter “Late starters”?' })).toBeVisible()
  await expect(confirm).toContainText('clears the active filters')
  await confirm.getByRole('button', { name: 'Cancel' }).click()
  await expect(row).toHaveCount(1)
  await expect(row).toHaveAttribute('data-saved-filter-active', '')
  await expect(bar).toBeVisible()

  await row.getByRole('button', { name: 'Delete saved filter Late starters' }).click()
  await confirm.getByRole('button', { name: 'Delete saved filter' }).click()
  await expect(row).toHaveCount(0)
  // Deleting the active saved filter clears the filters it stood for.
  await expect(bar).toHaveCount(0)
  await expect(panel.getByRole('checkbox', { name: /Late start/ })).not.toBeChecked()
  await expect(page.locator('[data-filter-notice]')).toHaveCount(0)

  // Deleting an inactive set leaves the active filters alone.
  await panel.getByRole('checkbox', { name: /Unowned/ }).check()
  await panel.getByRole('button', { name: 'Save current filters' }).click()
  await panel.getByPlaceholder('Name these filters').fill('Unowned late')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()
  const other = panel.locator('[data-saved-filter]').filter({ hasText: 'Unowned late' })
  await expect(other).toHaveAttribute('data-saved-filter-active', '')
  await panel.getByRole('checkbox', { name: /Late start/ }).check()
  await expect(other).not.toHaveAttribute('data-saved-filter-active', '')
  await other.getByRole('button', { name: 'Delete saved filter Unowned late' }).click()
  await expect(confirm).toContainText('stay as they are')
  await confirm.getByRole('button', { name: 'Delete saved filter' }).click()
  await expect(other).toHaveCount(0)
  await expect(panel.getByRole('checkbox', { name: /Late start/ })).toBeChecked()
  await expect(panel.getByRole('checkbox', { name: /Unowned/ })).toBeChecked()
})

test('saved filters show how many cards each saved set matches', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-filters-toggle]').click()
  const panel = page.locator('[data-filters-panel]')
  const bar = panel.locator('[data-filter-active-bar]')
  await panel.getByRole('checkbox', { name: /Late start/ }).check()
  const matched = Number((await bar.locator('[data-filter-count]').innerText()).match(/(\d+)/)![1])
  expect(matched).toBeGreaterThan(0)

  await panel.getByRole('button', { name: 'Save current filters' }).click()
  await panel.getByPlaceholder('Name these filters').fill('Late starters')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()
  const row = panel.locator('[data-saved-filter]').filter({ hasText: 'Late starters' })
  const count = row.locator('[data-saved-filter-count]')
  await expect(count).toHaveAttribute('data-saved-filter-count', String(matched))

  // Changing the live filters leaves the saved set's own count steady; applying restores it.
  await panel.getByRole('checkbox', { name: /Unowned/ }).check()
  await expect(row).not.toHaveAttribute('data-saved-filter-active', '')
  await expect(count).toHaveAttribute('data-saved-filter-count', String(matched))
  await row.getByRole('button', { name: 'Late starters', exact: true }).click()
  await expect(row).toHaveAttribute('data-saved-filter-active', '')
  await expect(bar.locator('[data-filter-count]')).toContainText(`${matched} of`)

  // Updating the saved set to one that matches nothing shows 0.
  await panel.getByRole('checkbox', { name: /Late start/ }).uncheck()
  await panel.getByRole('checkbox', { name: 'Epic' }).check()
  await expect(bar.locator('[data-filter-count]')).toContainText('0 of')
  await row.getByRole('button', { name: 'Update saved filter Late starters' }).click()
  await expect(count).toHaveAttribute('data-saved-filter-count', '0')
})

test('the active-filter bar stays pinned while the filter drawer scrolls', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-filters-toggle]').click()
  const panel = page.locator('[data-filters-panel]')
  await expect(panel.locator('[data-filter-active-bar]')).toHaveCount(0)
  await expect(panel).not.toContainText('cards on this board')

  await panel.getByRole('checkbox', { name: /Late start/ }).check()
  const bar = panel.locator('[data-filter-active-bar]')
  await expect(bar).toBeVisible()
  await expect(bar).toContainText('Filters active')
  const before = (await bar.boundingBox())!
  const scroll = panel.locator('[data-filters-scroll]')
  await scroll.evaluate((el) => el.scrollTo({ top: el.scrollHeight }))
  await expect.poll(() => scroll.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  await expect(bar).toBeVisible()
  const after = (await bar.boundingBox())!
  expect(Math.round(after.y)).toBe(Math.round(before.y))

  await bar.getByRole('button', { name: 'Clear filters' }).click()
  await expect(bar).toHaveCount(0)
})
