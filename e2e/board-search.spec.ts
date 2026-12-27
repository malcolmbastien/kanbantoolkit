import { expect, test, type Page } from '@playwright/test'
import { addExtraPeople, openBoard } from './support'

/** Match one option by its label, ignoring the matching-item count appended for readers. */
function optionName(label: string): RegExp {
  return new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s|$)`)
}

/** Pick a value from one of the Search view's styled filter menus. */
async function pickFilter(page: Page, field: string, option: string) {
  await page.getByRole('button', { name: `Filter by ${field}` }).click()
  await page
    .getByRole('listbox', { name: `${field[0]!.toUpperCase()}${field.slice(1)} filter options` })
    .getByRole('option', { name: optionName(option) })
    .click()
}

/**
 * The board's Search view.
 *
 * The top bar is a jump; this is the review table. It searches the board's own live work, reuses
 * the board's filters, and opens a row in the drawer without taking the result set away. The query
 * is the place's own: back, forward and a shared link all restore the words.
 */

test('the board search reads the work, its metadata and the filters', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Search', exact: true }).click()

  const view = page.locator('[data-board-search]')
  await expect(view).toBeVisible()
  await expect(page).toHaveURL(/view=search/)

  const input = page.locator('[data-board-search-input]')
  await input.fill('signup')

  const row = view.locator('[data-search-row="st-signup-rebuild"]')
  await expect(row).toBeVisible()
  await expect(row).toContainText('Rebuild the signup form')
  await expect(row).toContainText('User Story')
  await expect(row).toContainText('In Progress')
  await expect(row.locator('[aria-label="Priority: High"]')).toBeVisible()
  await expect(view.getByRole('status').first()).toContainText('result')
  await expect(view.getByRole('status').first()).toContainText('for “signup”')
  await expect(view.locator('select[aria-label="Sort search results"]')).toHaveCount(0)

  // The board's own filters narrow the same result set.
  await pickFilter(page, 'type', 'Bug')
  await expect(view.locator('[data-search-row="st-signup-validation"]')).toBeVisible()
  await expect(view.locator('[data-search-row="st-signup-rebuild"]')).toHaveCount(0)

  // A stage narrows it too, and a filter that leaves nothing says so.
  await view.getByRole('group', { name: 'Stage' }).getByRole('button', { name: 'Done' }).click()
  await expect(view.locator('[data-search-empty]')).toContainText('No results for')
  await expect(view.locator('[data-search-empty]')).toContainText('Try clearing a filter')

  // Clear filters clears the query and every filter, not just the ones below the query.
  await view.getByRole('button', { name: 'Clear filters' }).click()
  await expect(input).toHaveValue('')
  await expect(view.locator('[data-search-row="st-signup-rebuild"]')).toBeVisible()

  // A person narrows it too. The person filter searches the workspace and keeps the pick as a
  // removable chip instead of listing everyone permanently.
  await expect(page.getByLabel('Filter by person')).toHaveCount(0)
  const person = view.getByRole('combobox', { name: 'Add a person to the search filter' })
  await person.fill('Riley')
  await view.getByRole('listbox', { name: 'People in this workspace' }).getByRole('option', { name: 'Riley Kim' }).click()
  await expect(view.locator('[data-search-assignee="u-rk"]')).toContainText('Riley Kim')
  await expect(view.locator('[data-search-row="st-signup-rebuild"]')).toBeVisible()
  await expect(view.locator('[data-search-row="st-signup-validation"]')).toHaveCount(0)
  await view.getByRole('button', { name: 'Clear filters' }).click()
  await expect(view.locator('[data-search-assignee]')).toHaveCount(0)
  await expect(view.locator('[data-search-row="st-signup-validation"]')).toBeVisible()

  // A row is a way in: the card opens beside the search, which stays where it was.
  await input.fill('signup')
  await view.locator('[data-search-row="st-signup-rebuild"] [data-search-open]').click()
  await expect(page.locator('[data-item-panel]')).toBeVisible()
  await expect(page.getByLabel('Title')).toHaveValue('Rebuild the signup form')
  await expect(view).toBeVisible()
  expect(page.url()).toContain('view=search')
  expect(page.url()).toContain('q=signup')
})

test('the Search results table splits Type and Name so titles align', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const view = page.locator('[data-board-search]')
  const table = view.getByRole('table', { name: /Live items/ })
  await expect(table.getByRole('columnheader')).toHaveText([
    'Type',
    'Name',
    'Status',
    'People',
    'Priority',
    'Due',
    'Created',
    'Tags',
  ])
  await expect(table.getByRole('columnheader', { name: 'Item' })).toHaveCount(0)

  // Rows whose type labels have different widths still start their titles on one edge.
  const rows = [
    view.locator('[data-search-row="st-signup-rebuild"]'),
    view.locator('[data-search-row="st-signup-validation"]'),
    view.locator('[data-search-row="init-billing"]'),
    view.locator('[data-search-row="st-pricing-cache"]'),
  ]
  for (const row of rows) await expect(row).toBeVisible()
  await expect(rows[0].locator('td').first()).toHaveText('User Story')
  await expect(rows[1].locator('td').first()).toHaveText('Bug')
  await expect(rows[2].locator('td').first()).toHaveText('Initiative')
  await expect(rows[3].locator('td').first()).toHaveText('Task')
  const boxes = await Promise.all(
    rows.map(async (row) => ({
      type: (await row.locator('td').first().locator('span').first().boundingBox())!,
      name: (await row.locator('[data-search-open]').boundingBox())!,
    })),
  )
  for (const key of ['type', 'name'] as const) {
    const xs = boxes.map((box) => box[key].x)
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThanOrEqual(1)
  }

  // A match excerpt sits under the title in the Name cell, and the title still opens the card.
  await view.locator('[data-board-search-input]').fill('acceptance')
  const matchRow = view.locator('[data-search-row="st-signup-rebuild"]')
  await expect(matchRow.locator('td').nth(1).locator('[data-search-match-text]')).toContainText('Acceptance')
  await matchRow.locator('[data-search-open]').click()
  await expect(page.locator('[data-item-panel]')).toBeVisible()
  await expect(page.getByLabel('Title')).toHaveValue('Rebuild the signup form')
})

test('Search results keep Due to due dates and Blocked in the Status column', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const view = page.locator('[data-board-search]')
  await expect(view.locator('tbody')).not.toContainText(/in lane/)

  // A card with no due date shows a dash in Due, not its lane age.
  const noDue = view.locator('[data-search-row="st-signup-rebuild"]')
  await expect(noDue.locator('td').nth(5)).toHaveText('—')
  await expect(noDue).not.toContainText('in lane')

  // Blocked belongs in Status, not next to the title in Name.
  const blocked = view.locator('[data-search-row="st-enterprise-sso"]')
  await expect(blocked.locator('td').nth(1)).not.toContainText('Blocked')
  await expect(blocked.locator('td').nth(2).getByText('Blocked', { exact: true })).toBeVisible()

  // An overdue due chip stays on one line.
  const overdue = view.locator('[data-due="overdue"]').first()
  await expect(overdue).toBeVisible()
  await expect(overdue).toHaveCSS('white-space', 'nowrap')
})

test('the Search person filter searches a large directory and composes with Unassigned', async ({ page }) => {
  await page.goto('/app?board=b-atlas')
  // Add a crowd to the browser's workspace, then reload so the Search filters see the directory.
  await addExtraPeople(page)
  await page.goto('/app?board=b-atlas&view=search')
  const view = page.locator('[data-board-search]')
  const filters = page.locator('#board-search-filters')
  await expect(filters).toBeVisible()
  const picker = filters.getByRole('combobox', { name: 'Add a person to the search filter' })

  await picker.fill('Extra Person')
  const listbox = view.getByRole('listbox', { name: 'People in this workspace' })
  await expect(listbox.getByRole('option')).toHaveCount(20)
  await expect(view.locator('[data-picker-more]')).toContainText('10 more')

  // Narrowing reaches the extra person; choosing adds a removable chip and closes the list.
  await picker.fill('Extra Person 00')
  await expect(listbox.getByRole('option')).toHaveCount(1)
  await listbox.getByRole('option', { name: 'Extra Person 00' }).click()
  await expect(filters.locator('[data-search-assignee="u-extra-0"]')).toContainText('Extra Person 00')
  await expect(listbox).toHaveCount(0)
  await expect(filters).toContainText('Filters active')

  // Unassigned combines with the picked person; removing the chip leaves Unassigned active.
  const unassigned = filters.getByRole('checkbox', { name: 'Unassigned' })
  await unassigned.check()
  await expect(filters).toContainText('Filters active')
  await filters.getByRole('button', { name: 'Remove Extra Person 00 from the assignee filter' }).click()
  await expect(filters.locator('[data-search-assignee]')).toHaveCount(0)
  await expect(unassigned).toBeChecked()
  await filters.getByRole('button', { name: 'Clear filters' }).click()
  await expect(unassigned).not.toBeChecked()
  await expect(filters).toContainText('No filters')
})

test('the Search filter block uses the same saved views as the Card filters drawer', async ({ page }) => {
  await openBoard(page)
  // Save a preset in the drawer, then close it.
  await page.locator('[data-filters-toggle]').click()
  const drawer = page.locator('[data-filters-panel]')
  await drawer.getByRole('checkbox', { name: 'Bug', exact: true }).check()
  await drawer.getByRole('button', { name: 'Save current view' }).click()
  await drawer.getByPlaceholder('Name this view').fill('Bug work')
  await drawer.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(drawer.locator('[data-saved-filter]').filter({ hasText: 'Bug work' })).toHaveAttribute('data-saved-filter-active', '')
  await page.getByTitle('Close filters').click()

  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const view = page.locator('[data-board-search]')
  const filters = page.locator('#board-search-filters')
  await view.locator('[data-board-search-input]').fill('signup')
  await expect(filters.locator('[data-saved-filter]')).toHaveCount(0)
  const savedButton = filters.getByRole('button', { name: 'Saved views' })
  await savedButton.click()
  const savedPanel = page.getByRole('group', { name: 'Saved views' })
  const savedRow = () => savedPanel.locator('[data-saved-filter]').filter({ hasText: 'Bug work' })
  await expect(savedRow()).toBeVisible()

  // Applying the same preset from Search narrows the results and closes the menu.
  await savedRow().getByRole('button', { name: 'Bug work', exact: true }).click()
  await expect(savedPanel).toHaveCount(0)
  await expect(view.locator('[data-search-row="st-signup-validation"]')).toBeVisible()
  await expect(view.locator('[data-search-row="st-signup-rebuild"]')).toHaveCount(0)
  await expect(savedButton).toContainText('Bug work')
  await expect(savedButton).toHaveAttribute('aria-label', 'Saved views: Bug work')
  await expect(filters).not.toContainText('Saved view:')
  await expect(filters).not.toContainText(/\b\d+ filters?\b/)

  // The reopened menu marks the applied row active.
  await savedButton.click()
  await expect(savedRow()).toHaveAttribute('data-saved-filter-active', '')
  await expect(savedRow().locator('[data-saved-filter-active-label]')).toHaveText('Active')
  await page.keyboard.press('Escape')
  await expect(savedPanel).toHaveCount(0)

  // Clear deactivates without deleting the saved entry.
  await filters.getByRole('button', { name: 'Clear filters' }).click()
  await expect(view.locator('[data-search-row="st-signup-rebuild"]')).toBeVisible()
  await savedButton.click()
  await expect(savedRow()).not.toHaveAttribute('data-saved-filter-active', '')
  await expect(savedRow()).toContainText('Bug work')

  // Deleting the active saved view clears the active filters it stood for.
  await savedRow().getByRole('button', { name: 'Bug work', exact: true }).click()
  await expect(savedPanel).toHaveCount(0)
  await expect(savedButton).toHaveAttribute('aria-label', 'Saved views: Bug work')
  await savedButton.click()
  await savedRow().getByRole('button', { name: 'Delete saved view Bug work' }).click()
  const confirm = page.locator('[data-confirm-dialog]')
  await expect(confirm.getByRole('dialog', { name: 'Delete the saved view “Bug work”?' })).toBeVisible()
  await expect(confirm).toContainText('clears the active filters')
  await confirm.getByRole('button', { name: 'Delete saved view' }).click()
  await expect(filters).toContainText('No filters')
  await expect(savedButton).toHaveAttribute('aria-label', 'Saved views')
  await savedButton.click()
  await expect(savedPanel.locator('[data-saved-filter]').filter({ hasText: 'Bug work' })).toHaveCount(0)
  await expect(view.locator('[data-search-row="st-signup-validation"]')).toBeVisible()
})

test('deleting the active saved view clears Search filters, stage and query', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const view = page.locator('[data-board-search]')
  const filters = page.locator('#board-search-filters')
  const input = view.locator('[data-board-search-input]')
  const savedButton = filters.getByRole('button', { name: 'Saved views' })
  const panel = page.getByRole('group', { name: 'Saved views' })

  // Save a text + type set, then a separate type-only set.
  await input.fill('signup')
  await pickFilter(page, 'type', 'Bug')
  await savedButton.click()
  await panel.getByRole('button', { name: 'Save current view' }).click()
  await panel.getByPlaceholder('Name this view').fill('Signup bugs')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()
  await page.keyboard.press('Escape')
  await filters.getByRole('button', { name: 'Clear filters' }).click()
  await input.fill('')
  await pickFilter(page, 'type', 'User Story')
  await savedButton.click()
  await panel.getByRole('button', { name: 'Save current view' }).click()
  await panel.getByPlaceholder('Name this view').fill('Story only')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()
  await page.keyboard.press('Escape')

  // Apply the first set and narrow its stage; the second one is inactive.
  await savedButton.click()
  const rowFor = (name: string) => panel.locator('[data-saved-filter]').filter({ hasText: name })
  await rowFor('Signup bugs').getByRole('button', { name: 'Signup bugs', exact: true }).click()
  await expect(input).toHaveValue('signup')
  await view.getByRole('group', { name: 'Stage' }).getByRole('button', { name: 'Done' }).click()
  const confirm = page.locator('[data-confirm-dialog]')

  await savedButton.click()
  await rowFor('Story only').getByRole('button', { name: 'Delete saved view Story only' }).click()
  await expect(confirm).toContainText('stay as they are')
  await confirm.getByRole('button', { name: 'Delete saved view' }).click()
  await expect(input).toHaveValue('signup')
  await expect(savedButton).toHaveAttribute('aria-label', 'Saved views: Signup bugs')
  await expect(view.getByRole('group', { name: 'Stage' }).getByRole('button', { name: 'Done' })).toHaveAttribute('aria-pressed', 'true')

  await savedButton.click()
  await rowFor('Signup bugs').getByRole('button', { name: 'Delete saved view Signup bugs' }).click()
  await expect(confirm).toContainText('clears the active filters')
  await confirm.getByRole('button', { name: 'Delete saved view' }).click()
  await expect(input).toHaveValue('')
  await expect(filters).toContainText('No filters')
  await expect(view.getByRole('group', { name: 'Stage' }).getByRole('button', { name: 'Done' })).toHaveAttribute('aria-pressed', 'false')
})

test('a saved view keeps the Search text alongside the property filters', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const view = page.locator('[data-board-search]')
  const filters = page.locator('#board-search-filters')
  const input = view.locator('[data-board-search-input]')
  const savedButton = filters.getByRole('button', { name: 'Saved views' })
  const panel = page.getByRole('group', { name: 'Saved views' })

  await input.fill('signup')
  // A query alone is savable text.
  await savedButton.click()
  await expect(panel.getByRole('button', { name: 'Save current view' })).toBeEnabled()
  await panel.getByRole('button', { name: 'Save current view' }).click()
  await panel.getByPlaceholder('Name this view').fill('Signup words')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(panel.locator('[data-saved-filter]').filter({ hasText: 'Signup words' })).toBeVisible()
  await page.keyboard.press('Escape')

  // Save the query and a property filter together, then clear and apply the saved set.
  await pickFilter(page, 'type', 'Bug')
  await savedButton.click()
  await panel.getByRole('button', { name: 'Save current view' }).click()
  await panel.getByPlaceholder('Name this view').fill('Signup bugs')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(panel.locator('[data-saved-filter]').filter({ hasText: 'Signup bugs' })).toHaveAttribute(
    'data-saved-filter-active',
    '',
  )
  await page.keyboard.press('Escape')

  await input.fill('billing')
  await filters.getByRole('button', { name: 'Clear filters' }).click()
  await savedButton.click()
  await panel
    .locator('[data-saved-filter]')
    .filter({ hasText: 'Signup bugs' })
    .getByRole('button', { name: 'Signup bugs', exact: true })
    .click()
  await expect(input).toHaveValue('signup')
  await expect(savedButton).toHaveAttribute('aria-label', 'Saved views: Signup bugs')
  await expect(view.locator('[data-search-row="st-signup-validation"]')).toBeVisible()
  await expect(view.locator('[data-search-row="st-signup-rebuild"]')).toHaveCount(0)

  // The same saved set restores its text and property filter in the drawer.
  await page.getByRole('button', { name: 'Board', exact: true }).click()
  await page.locator('[data-filters-toggle]').click()
  const drawer = page.locator('[data-filters-panel]')
  await drawer
    .locator('[data-saved-filter]')
    .filter({ hasText: 'Signup bugs' })
    .getByRole('button', { name: 'Signup bugs', exact: true })
    .click()
  await expect(drawer.getByPlaceholder(/Title or description contains/)).toHaveValue('signup')
  await expect(drawer.getByRole('checkbox', { name: 'Bug', exact: true })).toBeChecked()
})

test('a saved view can be updated from the Search view', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const view = page.locator('[data-board-search]')
  const filters = page.locator('#board-search-filters')
  const input = view.locator('[data-board-search-input]')
  const savedButton = filters.getByRole('button', { name: 'Saved views' })
  const panel = page.getByRole('group', { name: 'Saved views' })

  await input.fill('billing')
  await pickFilter(page, 'type', 'User Story')
  await savedButton.click()
  await panel.getByRole('button', { name: 'Save current view' }).click()
  await panel.getByPlaceholder('Name this view').fill('Billing stories')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()
  await page.keyboard.press('Escape')
  const row = () => panel.locator('[data-saved-filter]').filter({ hasText: 'Billing stories' })

  // Change both text and property filter, then update the existing saved view in place.
  await input.fill('invoice')
  await pickFilter(page, 'type', 'Bug')
  await savedButton.click()
  await row().getByRole('button', { name: 'Update saved view Billing stories' }).click()
  await expect(row()).toHaveAttribute('data-saved-filter-active', '')
  await expect(panel.locator('[data-saved-filter]').filter({ hasText: 'Billing stories' })).toHaveCount(1)
  await page.keyboard.press('Escape')

  await input.fill('unrelated')
  await savedButton.click()
  await row().getByRole('button', { name: 'Billing stories', exact: true }).click()
  await expect(input).toHaveValue('invoice')
  await expect(filters.getByRole('button', { name: 'Filter by type: Bug' })).toBeVisible()
  await expect(savedButton).toHaveAttribute('aria-label', 'Saved views: Billing stories')
})

test('the search filters are grouped, aligned and clear from their header', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const filters = page.locator('#board-search-filters')
  await expect(filters).toBeVisible()
  const heading = filters.getByRole('heading', { name: 'Filters' })
  await expect(heading).toBeVisible()
  await expect(filters).toContainText('No filters')
  const headingBox = (await heading.boundingBox())!

  // The query field lives in the same filter block as the properties, not in a separate card.
  const input = filters.locator('[data-board-search-input]')
  await expect(input).toBeVisible()
  const searchBox = (await input.boundingBox())!
  expect(searchBox.y).toBeGreaterThan(headingBox.y + headingBox.height)

  // Saved views sits above the query field, in its own row below the header.
  const savedButton = filters.getByRole('button', { name: 'Saved views' })
  const savedBox = (await savedButton.boundingBox())!
  expect(savedBox.y).toBeGreaterThan(headingBox.y + headingBox.height)
  expect(savedBox.y + savedBox.height).toBeLessThanOrEqual(searchBox.y)

  // The eight fields share one equal-width row on a wide window.
  const fields = filters.locator('[data-search-filter]')
  await expect(fields).toHaveCount(8)
  await expect(filters.locator('select[aria-label^="Filter by"]')).toHaveCount(3)
  for (const field of ['type', 'priority', 'tag', 'initiative']) {
    await expect(filters.getByRole('button', { name: `Filter by ${field}` })).toBeVisible()
  }
  await expect(filters.getByLabel('Filter by time in lane')).toBeVisible()
  await expect(filters.getByLabel('Filter by created')).toBeVisible()
  await expect(filters.getByLabel('Filter by last updated')).toBeVisible()
  const boxes = await fields.evaluateAll((elements) =>
    elements.map((element) => {
      const rect = element.getBoundingClientRect()
      return { y: Math.round(rect.y), width: Math.round(rect.width), bottom: rect.bottom }
    }),
  )
  expect(new Set(boxes.map((box) => box.y)).size).toBe(1)
  expect(Math.max(...boxes.map((box) => box.width)) - Math.min(...boxes.map((box) => box.width))).toBeLessThanOrEqual(1)

  // Stage and signals are their own labelled rows below the fields, not squeezed beside them.
  const stage = filters.getByRole('group', { name: 'Stage' })
  const signals = filters.getByRole('group', { name: 'Signals' })
  await expect(stage).toBeVisible()
  await expect(signals).toBeVisible()
  const fieldsBottom = Math.max(...boxes.map((box) => box.bottom))
  const [stageBox, signalsBox] = await Promise.all([stage.boundingBox(), signals.boundingBox()])
  expect(stageBox!.y).toBeGreaterThan(fieldsBottom)
  expect(signalsBox!.y).toBeGreaterThan(stageBox!.y)

  // Clear filters sits in the filter header once a filter is active, beside the status text.
  await pickFilter(page, 'type', 'Bug')
  await expect(filters).toContainText('Filters active')
  const status = filters.locator('[data-search-filter-status]')
  const clear = filters.getByRole('button', { name: 'Clear filters' })
  await expect(clear).toBeVisible()
  const statusBox = (await status.boundingBox())!
  const clearBox = (await clear.boundingBox())!
  expect(clearBox.x - (statusBox.x + statusBox.width)).toBeLessThanOrEqual(12)
  await clear.click()
  await expect(filters).toContainText('No filters')
  await expect(clear).toHaveCount(0)

  // The Created field applies the same date-created filter.
  await page.getByLabel('Filter by created').selectOption('7')
  await expect(filters).toContainText('Filters active')
  await filters.getByRole('button', { name: 'Clear filters' }).click()
  await expect(filters).toContainText('No filters')

  // The Last updated field applies the same update-age filter.
  await page.getByLabel('Filter by last updated').selectOption('7')
  await expect(filters).toContainText('Filters active')
  await filters.getByRole('button', { name: 'Clear filters' }).click()
  await expect(filters).toContainText('No filters')

  // A query is a filter too: Clear filters sits above the query field and clears it.
  await input.fill('signup')
  await expect(filters).toContainText('Filters active')
  const clearQuery = filters.getByRole('button', { name: 'Clear filters' })
  const clearQueryBox = (await clearQuery.boundingBox())!
  const queryBox = (await input.boundingBox())!
  expect(clearQueryBox.y).toBeLessThan(queryBox.y)
  await clearQuery.click()
  await expect(input).toHaveValue('')
  await expect(filters).toContainText('No filters')
  await expect(filters.getByRole('button', { name: 'Clear filters' })).toHaveCount(0)
})

test('the Search filter options wear their card, initiative, priority and tag styling', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const filters = page.locator('#board-search-filters')

  // Card types carry their vocabulary colour/icon (None keeps the bare minus).
  await filters.getByRole('button', { name: 'Filter by type' }).click()
  const typeOptions = page.getByRole('listbox', { name: 'Type filter options' })
  const bug = typeOptions.getByRole('option', { name: optionName('Bug') })
  await expect(bug.locator('[data-type-icon]')).toHaveCSS('color', 'rgb(244, 63, 94)')
  await expect(typeOptions.getByRole('option', { name: optionName('None') }).locator('svg')).toHaveCount(1)
  await bug.click()
  await expect(filters.getByRole('button', { name: 'Filter by type' }).locator('[data-type-icon]')).toHaveCSS(
    'color',
    'rgb(244, 63, 94)',
  )

  // Priorities carry their chevron and tone.
  await filters.getByRole('button', { name: 'Filter by priority' }).click()
  const priorityOptions = page.getByRole('listbox', { name: 'Priority filter options' })
  const urgent = priorityOptions.getByRole('option', { name: optionName('Urgent') })
  await expect(urgent.locator('[data-priority-icon] svg')).toHaveClass(/text-rose-700/)
  await urgent.click()
  await expect(filters.getByRole('button', { name: 'Filter by priority' }).locator('[data-priority-icon] svg')).toHaveClass(
    /text-rose-700/,
  )

  // Tags carry their icon in colour or their colour dot.
  await filters.getByRole('button', { name: 'Filter by tag' }).click()
  const tagOptions = page.getByRole('listbox', { name: 'Tag filter options' })
  await expect(tagOptions.getByRole('option', { name: optionName('security') }).locator('[data-type-icon]')).toHaveCSS(
    'color',
    'rgb(244, 63, 94)',
  )
  await expect(tagOptions.getByRole('option', { name: optionName('customer-facing') }).locator('[data-tag-swatch]')).toBeVisible()
  await tagOptions.getByRole('option', { name: optionName('security') }).click()

  // Initiatives carry their kind, falling back to the Initiative type's default rocket icon.
  await filters.getByRole('button', { name: 'Filter by initiative' }).click()
  const initiativeOptions = page.getByRole('listbox', { name: 'Initiative filter options' })
  const signup = initiativeOptions.getByRole('option', { name: optionName('Signup redesign') })
  await expect(signup.locator('[data-type-icon]')).toHaveCSS('color', 'rgb(99, 102, 241)')
  await expect(signup.locator('[data-type-icon] svg')).toHaveClass(/lucide-rocket/)
  await expect(signup.locator('[data-type-swatch]')).toHaveCount(0)
  await signup.click()
  await expect(filters).toContainText('Filters active')

  // A kind defined on a portfolio board replaces the fallback with the kind's own colour.
  await page.goto('/app?board=b-portfolio&view=search')
  const portfolioFilters = page.locator('#board-search-filters')
  await portfolioFilters.getByRole('button', { name: 'Filter by initiative' }).click()
  const journey = page
    .getByRole('listbox', { name: 'Initiative filter options' })
    .getByRole('option', { name: optionName('Onboarding journey') })
  await expect(journey.locator('[data-type-icon]')).toHaveCSS('color', 'rgb(14, 165, 233)')
  await expect(journey.locator('[data-type-icon] svg')).toHaveClass(/lucide-rocket/)
  await expect(journey.locator('[data-type-swatch]')).toHaveCount(0)
})

test('Search filter dropdowns show how many matching items each choice holds', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const view = page.locator('[data-board-search]')
  const filters = page.locator('#board-search-filters')
  const rows = view.locator('tbody tr')
  const groupByType = () =>
    rows.evaluateAll((trs) => {
      const counts: Record<string, number> = {}
      for (const tr of trs) {
        const type = tr.querySelector('td')?.textContent?.trim() ?? ''
        counts[type] = (counts[type] ?? 0) + 1
      }
      return counts
    })
  const typeButton = filters.getByRole('button', { name: 'Filter by type' })
  const typeOptions = page.getByRole('listbox', { name: 'Type filter options' })
  const optionCount = async (list: typeof typeOptions, label: string) =>
    Number(
      (await list.getByRole('option', { name: optionName(label) }).locator('[data-search-option-count]').innerText())
        .replace(/\D/g, ''),
    )

  await expect(rows.first()).toBeVisible()
  const total = await rows.count()
  const byType = await groupByType()
  expect(byType['User Story']).toBeGreaterThan(0)
  expect(byType['Task']).toBeGreaterThan(0)

  await typeButton.click()
  expect(await optionCount(typeOptions, 'All types')).toBe(total)
  for (const [type, count] of Object.entries(byType)) {
    expect(await optionCount(typeOptions, type)).toBe(count)
  }
  // Sub-task is not a Search choice.
  await expect(typeOptions.getByRole('option', { name: optionName('Sub-task') })).toHaveCount(0)

  // Selecting User Story ignores Type for its own counts, so Task still reports its group count.
  await typeOptions.getByRole('option', { name: optionName('User Story') }).click()
  await expect(rows.first()).toBeVisible()
  await typeButton.click()
  await expect(typeOptions.getByRole('option', { name: optionName('User Story') })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  expect(await optionCount(typeOptions, 'All types')).toBe(total)
  expect(await optionCount(typeOptions, 'Task')).toBe(byType['Task'])
  // The selected check mark sits in a reserved slot, so every count still ends at one right edge.
  const countRights = await typeOptions.locator('[data-search-option-count]').evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().right),
  )
  expect(Math.max(...countRights) - Math.min(...countRights)).toBeLessThanOrEqual(1)
  await page.keyboard.press('Escape')
  await filters.getByRole('button', { name: 'Clear filters' }).click()

  // Counts follow the current query, and a group with no matches reads 0.
  await view.locator('[data-board-search-input]').fill('signup')
  await expect(view.locator('[data-search-row="st-signup-rebuild"]')).toBeVisible()
  const queryTotal = await rows.count()
  const queryTypes = await groupByType()
  await typeButton.click()
  expect(await optionCount(typeOptions, 'All types')).toBe(queryTotal)
  for (const [type, count] of Object.entries(queryTypes)) {
    expect(await optionCount(typeOptions, type)).toBe(count)
  }
  const absent = Object.keys(byType).find((type) => !(type in queryTypes))
  expect(absent).toBeTruthy()
  expect(await optionCount(typeOptions, absent!)).toBe(0)
  await page.keyboard.press('Escape')

  // Every other dropdown carries counts too: menus, the person picker and the native selects.
  for (const [label, anyLabel] of [
    ['priority', 'Any priority'],
    ['tag', 'Any tag'],
    ['initiative', 'Any initiative'],
  ] as const) {
    await filters.getByRole('button', { name: `Filter by ${label}` }).click()
    const options = page.getByRole('listbox', { name: `${label[0]!.toUpperCase()}${label.slice(1)} filter options` })
    expect(await optionCount(options, anyLabel)).toBe(queryTotal)
    await page.keyboard.press('Escape')
  }
  const person = filters.getByRole('combobox', { name: 'Add a person to the search filter' })
  await person.focus()
  await expect(
    view.getByRole('listbox', { name: 'People in this workspace' }).getByRole('option').first().locator('[data-picker-count]'),
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByLabel('Filter by time in lane').locator('option').first()).toContainText(`Any time in lane (${queryTotal})`)
  await expect(page.getByLabel('Filter by created').locator('option').first()).toContainText(`Any time (${queryTotal})`)
  await expect(page.getByLabel('Filter by last updated').locator('option').first()).toContainText(`Any time (${queryTotal})`)
})

test('saved views show how many live items they match in Search', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const view = page.locator('[data-board-search]')
  const filters = page.locator('#board-search-filters')
  const input = view.locator('[data-board-search-input]')
  const savedButton = filters.getByRole('button', { name: 'Saved views' })
  const panel = page.getByRole('group', { name: 'Saved views' })
  const rowFor = (name: string) => panel.locator('[data-saved-filter]').filter({ hasText: name })

  // Save a query + type set and read its count against the matching rows.
  await input.fill('signup')
  await pickFilter(page, 'type', 'Bug')
  await savedButton.click()
  await panel.getByRole('button', { name: 'Save current view' }).click()
  await panel.getByPlaceholder('Name this view').fill('Signup bugs')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()
  const matched = await view.locator('tbody tr').count()
  expect(matched).toBeGreaterThan(0)
  const count = rowFor('Signup bugs').locator('[data-saved-filter-count]')
  await expect(count).toHaveAttribute('data-saved-filter-count', String(matched))

  // Changing the current query and filters leaves the saved set's own count steady.
  await page.keyboard.press('Escape')
  await input.fill('billing')
  await pickFilter(page, 'type', 'Task')
  await savedButton.click()
  await expect(count).toHaveAttribute('data-saved-filter-count', String(matched))

  // Applying the saved set restores its query, type and matching row count.
  await rowFor('Signup bugs').getByRole('button', { name: 'Signup bugs', exact: true }).click()
  await expect(input).toHaveValue('signup')
  await expect(savedButton).toHaveAttribute('aria-label', 'Saved views: Signup bugs')
  await expect(view.locator('tbody tr')).toHaveCount(matched)
  await savedButton.click()
  await expect(count).toHaveAttribute('data-saved-filter-count', String(matched))

  // A saved set matching nothing reads 0.
  await page.keyboard.press('Escape')
  await filters.getByRole('button', { name: 'Clear filters' }).click()
  await input.fill('no-such-word-anywhere')
  await savedButton.click()
  await panel.getByRole('button', { name: 'Save current view' }).click()
  await panel.getByPlaceholder('Name this view').fill('Empty set')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(rowFor('Empty set').locator('[data-saved-filter-count]')).toHaveAttribute(
    'data-saved-filter-count',
    '0',
  )
})

test('the global finder hands its words to the board search, and history restores them', async ({ page }) => {
  await openBoard(page)
  const global = page.getByLabel('Search the workspace')
  await global.fill('signup')

  const bridge = page.locator('[data-board-search-bridge]')
  await expect(bridge).toContainText('Search this board for “signup”')
  await bridge.click()

  const view = page.locator('[data-board-search]')
  await expect(view).toBeVisible()
  await expect(page.locator('[data-board-search-input]')).toHaveValue('signup')
  await expect(page).toHaveURL(/view=search.*q=signup/)

  // Back returns to the board, forward to the words.
  await page.goBack()
  await expect(view).toHaveCount(0)
  await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible()
  await page.goForward()
  await expect(view).toBeVisible()
  await expect(page.locator('[data-board-search-input]')).toHaveValue('signup')
})

test('navigating between board views clears active filters and the Search query', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-filters-toggle]').click()
  const drawer = page.locator('[data-filters-panel]')
  await drawer.getByRole('checkbox', { name: /Late start/ }).check()
  await drawer.getByPlaceholder(/Title or description contains/).fill('Migrate')
  await page.getByTitle('Close filters').click()

  // Board filters and text do not follow into Search.
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const view = page.locator('[data-board-search]')
  const searchFilters = page.locator('#board-search-filters')
  const input = view.locator('[data-board-search-input]')
  await expect(view).toBeVisible()
  await expect(input).toHaveValue('')
  await expect(searchFilters).toContainText('No filters')
  await expect(view.locator('[data-board-search-summary]')).toHaveCount(0)

  // Search query and filters do not follow back to the Board.
  await input.fill('signup')
  await pickFilter(page, 'type', 'Bug')
  await expect(searchFilters).toContainText('Filters active')
  await page.getByRole('button', { name: 'Board', exact: true }).click()
  await expect(view).toHaveCount(0)
  await page.locator('[data-filters-toggle]').click()
  const panel = page.locator('[data-filters-panel]')
  await expect(panel.locator('[data-filter-active-bar]')).toHaveCount(0)
  await expect(panel.getByRole('checkbox', { name: /Late start/ })).not.toBeChecked()
  await expect(panel.getByPlaceholder(/Title or description contains/)).toHaveValue('')
  await page.getByTitle('Close filters').click()

  // Moving through another top-nav section clears filters and the Search query too.
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(input).toHaveValue('')
  await expect(searchFilters).toContainText('No filters')
  await input.fill('signup')
  await page.getByRole('button', { name: 'Dashboard' }).click()
  await expect(page.getByRole('button', { name: 'Dashboard' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(input).toHaveValue('')
  await expect(searchFilters).toContainText('No filters')

  // Returning to Board after another section is clean as well.
  await page.getByRole('button', { name: 'Board', exact: true }).click()
  await page.locator('[data-filters-toggle]').click()
  const drawerAgain = page.locator('[data-filters-panel]')
  await expect(drawerAgain.locator('[data-filter-active-bar]')).toHaveCount(0)
  await expect(drawerAgain.getByPlaceholder(/Title or description contains/)).toHaveValue('')
})

test('no query lists live work without a summary, and no matches or archived work are said honestly', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=search')
  const view = page.locator('[data-board-search]')
  await expect(view).toBeVisible()

  // No query is the board's review list: live items, no summary and no match excerpts.
  await expect(view.locator('[data-search-row="st-signup-rebuild"]')).toBeVisible()
  await expect(view.locator('[data-board-search-summary]')).toHaveCount(0)
  await expect(view.locator('[data-search-match-text]')).toHaveCount(0)
  await expect(view.locator('[data-search-empty]')).toHaveCount(0)
  await expect(view.locator('[data-search-page]')).toContainText('Page 1 of')

  // The same filters still narrow the default list, and an empty result says so.
  await pickFilter(page, 'type', 'Bug')
  await expect(view.locator('[data-search-row="st-signup-validation"]')).toBeVisible()
  await expect(view.locator('[data-search-row="st-signup-rebuild"]')).toHaveCount(0)
  await view.getByRole('button', { name: 'Clear filters' }).click()
  await expect(view.locator('[data-search-row="st-signup-rebuild"]')).toBeVisible()

  const input = page.locator('[data-board-search-input]')
  await input.fill('no-such-word-anywhere')
  await expect(view.locator('[data-search-empty]')).toContainText('No results for “no-such-word-anywhere”')

  // A delivered card filed in the Archive is still searchable there, not here.
  await input.fill('signup payload')
  await expect(view.locator('[data-search-empty]')).toContainText('No results for “signup payload”')
})

test('the Search layout does not shift when the vertical scrollbar appears', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await openBoard(page)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const view = page.locator('[data-board-search]')
  const input = view.locator('[data-board-search-input]')
  const card = view.locator('#board-search-filters')
  const tableWrap = view.locator('table').locator('..')
  const boxes = async () => ({
    input: (await input.boundingBox())!,
    card: (await card.boundingBox())!,
    table: (await tableWrap.boundingBox())!,
  })

  // A short query leaves no vertical overflow; clearing it brings back the full scrolling list.
  await input.fill('signup')
  await expect(view.locator('[data-search-row="st-signup-rebuild"]')).toBeVisible()
  await expect.poll(() => view.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(false)
  const short = await boxes()

  await input.fill('')
  await expect(view.locator('[data-search-row="st-signup-rebuild"]')).toBeVisible()
  await expect.poll(() => view.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true)
  const full = await boxes()
  for (const key of ['input', 'card', 'table'] as const) {
    expect(Math.abs(full[key].x - short[key].x), `${key} x`).toBeLessThanOrEqual(1)
    expect(Math.abs(full[key].width - short[key].width), `${key} width`).toBeLessThanOrEqual(1)
  }

  // Narrowing back to a short list keeps the same alignment.
  await input.fill('signup')
  await expect.poll(() => view.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(false)
  const narrowed = await boxes()
  for (const key of ['input', 'card', 'table'] as const) {
    expect(Math.abs(narrowed[key].x - full[key].x), `${key} x back`).toBeLessThanOrEqual(1)
    expect(Math.abs(narrowed[key].width - full[key].width), `${key} width back`).toBeLessThanOrEqual(1)
  }
})

test('a thousand-card board stays responsive', async ({ page }) => {
  await page.goto('/app?stress=1000&view=search&q=e')
  const view = page.locator('[data-board-search]')
  // The build and stress-board setup can take a few seconds on a busy CI worker; the interaction
  // time is measured below, where typing has to settle inside four seconds.
  await expect(view).toBeVisible({ timeout: 15_000 })
  await expect(view.locator('[data-search-page]')).toContainText('Page 1 of')

  const input = page.locator('[data-board-search-input]')
  const started = Date.now()
  await input.fill('the')
  await expect(view.locator('[data-search-page]')).toContainText('Page 1 of')
  expect(Date.now() - started).toBeLessThan(4_000)
})


test('quick filters work alongside Search filters and the shared Search view restores them', async ({ page, browser, context }) => {
  const ORIGIN = 'http://localhost:4173'
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN })
  await openBoard(page)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  const view = page.locator('[data-board-search]')
  const filters = page.locator('#board-search-filters')
  const quick = filters.getByRole('group', { name: 'Quick filters' })
  const blocked = quick.getByRole('button', { name: 'Blocked' })
  const urgent = quick.getByRole('button', { name: 'Urgent' })
  await expect(blocked).toHaveAttribute('aria-pressed', 'false')
  await blocked.click()
  await expect(blocked).toHaveAttribute('aria-pressed', 'true')
  await expect(
    filters.getByRole('group', { name: 'Signals' }).getByRole('button', { name: 'Blocked' }),
  ).toHaveAttribute('aria-pressed', 'true')
  await urgent.click()
  await expect(urgent).toHaveAttribute('aria-pressed', 'true')
  await expect(blocked).toHaveAttribute('aria-pressed', 'true')
  await expect(filters).toContainText('Filters active')

  // Save a query + quick filter as a view, then share it from Search.
  await view.getByRole('button', { name: 'Clear filters' }).click()
  const input = view.locator('[data-board-search-input]')
  await input.fill('enterprise')
  await blocked.click()
  await expect(view.locator('[data-search-row="st-enterprise-sso"]')).toBeVisible()
  await filters.getByRole('button', { name: 'Saved views' }).click()
  const savedPanel = page.getByRole('group', { name: 'Saved views' })
  await savedPanel.getByRole('button', { name: 'Save current view' }).click()
  await savedPanel.getByPlaceholder('Name this view').fill('Enterprise blockers')
  await savedPanel.getByRole('button', { name: 'Save', exact: true }).click()
  const row = savedPanel.locator('[data-saved-filter]').filter({ hasText: 'Enterprise blockers' })
  await expect(row).toHaveAttribute('data-saved-filter-active', '')
  await row.getByRole('button', { name: 'Copy link to saved view Enterprise blockers' }).click()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toContain('view=search')
  expect(link).toContain('q=enterprise')
  expect(link).toContain('viewState=')

  // A browser with no saved entry opens the same query, filter and view.
  const fresh = await browser.newContext()
  const other = await fresh.newPage()
  await other.goto(link)
  const otherView = other.locator('[data-board-search]')
  await expect(otherView).toBeVisible()
  await expect(otherView.locator('[data-board-search-input]')).toHaveValue('enterprise')
  const otherFilters = other.locator('#board-search-filters')
  const otherBlocked = otherFilters.getByRole('group', { name: 'Quick filters' }).getByRole('button', { name: 'Blocked' })
  await expect(otherBlocked).toHaveAttribute('aria-pressed', 'true')
  await expect(otherView.locator('[data-search-row="st-enterprise-sso"]')).toBeVisible()
  await fresh.close()
})
