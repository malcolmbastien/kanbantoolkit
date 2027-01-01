import { expect, test } from '@playwright/test'

test('a period is a record with a window, and an objective is committed for it', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await expect(page.locator('[data-portfolio-inspector]')).toBeVisible()

  // Periods are managed in their own window beside Edit objectives, not as controls on the board.
  await page.getByRole('button', { name: 'Periods', exact: true }).click()
  const periodsDialog = page.locator('[data-periods-dialog]')
  await expect(periodsDialog).toBeVisible()
  await periodsDialog.getByRole('button', { name: 'New period' }).click()
  await periodsDialog.getByLabel('New period', { exact: true }).fill('FY27 Q1')
  await periodsDialog.getByLabel('New period start').fill('2027-01-01')
  await periodsDialog.getByLabel('New period end').fill('2027-03-31')
  await periodsDialog.getByRole('button', { name: 'Create period' }).click()
  await expect(periodsDialog.getByLabel('New period start')).toHaveCount(0)

  // Changing the window is an explicit act in the Periods window, behind Edit period.
  const createdRow = periodsDialog.locator('[data-period-row]').filter({ hasText: 'FY27 Q1' })
  await expect(createdRow).toBeVisible()
  await createdRow.getByRole('button', { name: 'Edit period FY27 Q1' }).click()
  await expect(periodsDialog.getByLabel('Period start')).toHaveValue('2027-01-01')
  await expect(periodsDialog.getByLabel('Period end')).toHaveValue('2027-03-31')
  await periodsDialog.getByLabel('Edit period name').fill('FY27 Q1 revised')
  await periodsDialog.getByLabel('Period end').fill('2027-03-30')
  await periodsDialog.getByRole('button', { name: 'Save period' }).click()
  const revisedRow = periodsDialog.locator('[data-period-row]').filter({ hasText: 'FY27 Q1 revised' })
  await expect(revisedRow).toBeVisible()
  await periodsDialog.getByRole('button', { name: 'Done' }).click()
  await expect(periodsDialog).toHaveCount(0)

  // The read summary has one wide period picker, showing the name above its dates with no
  // management buttons competing with it.
  const summary = page.locator('[data-portfolio-period-summary]')
  const summaryPicker = summary.locator('[data-period-picker]')
  await expect(summaryPicker).toBeVisible()
  expect((await summaryPicker.boundingBox())!.width).toBeGreaterThanOrEqual(250)
  await expect(summary.getByRole('button', { name: 'New period' })).toHaveCount(0)
  await expect(summary.getByRole('button', { name: 'Edit period' })).toHaveCount(0)
  await expect(summary.getByRole('button', { name: 'Delete period' })).toHaveCount(0)
  await summaryPicker.click()
  const periodMenu = page.locator('[data-period-picker-panel]')
  const revisedOption = periodMenu.locator('[data-period-option]').filter({ hasText: 'FY27 Q1 revised' })
  await expect(revisedOption.locator('[data-period-option-name]')).toHaveText('FY27 Q1 revised')
  await expect(revisedOption.locator('[data-period-option-range]')).toContainText('2027')
  const optionName = (await revisedOption.locator('[data-period-option-name]').boundingBox())!
  const optionRange = (await revisedOption.locator('[data-period-option-range]').boundingBox())!
  expect(optionRange.y).toBeGreaterThan(optionName.y)
  await revisedOption.click()
  await expect(summaryPicker.locator('[data-period-picker-name]')).toHaveText('FY27 Q1 revised')
  await expect(summaryPicker.locator('[data-period-picker-range]')).toContainText('2027')

  await page.getByRole('button', { name: 'Edit objectives' }).click()

  // Edit objectives stays in the main UI: the summary and inspector remain, Save / Cancel replace
  // the secondary-bar actions, and no separate editor screen opens.
  await expect(page.locator('[data-objective-editor-dialog]')).toHaveCount(0)
  await expect(summary).toBeVisible()
  await expect(page.locator('[data-period-toolbar]')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Periods', exact: true })).toHaveCount(0)
  await expect(page.locator('[data-period-header]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Done' })).toHaveCount(0)

  // There is no commitment cap or over-limit warning on the objective editor.
  await expect(page.getByText(/of 5 this period|over the commitment limit/i)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'New period' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Edit period' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Delete period' })).toHaveCount(0)

  await page.getByPlaceholder(/New objective in/).fill('A new period outcome')
  await page.getByRole('button', { name: 'New objective' }).click()
  const newObjective = page.locator('[data-objective-id]')
  await expect(newObjective.getByLabel('Title of A new period outcome')).toHaveValue('A new period outcome')
  await expect(newObjective).toContainText('Objective name')
  await expect(newObjective).toContainText('Description')
  await expect(newObjective).toContainText('Key results')

  // An objective says what it means in its own words, and the words survive the reload.
  const description = newObjective.getByLabel('Description of A new period outcome')
  await description.fill('A sentence about the outcome.')
  await expect(description).toHaveValue('A sentence about the outcome.')

  // Save commits the objective/period draft; only then does a reload keep it.
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeEnabled()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.reload()
  await expect(page.locator('[data-portfolio-inspector]')).toBeVisible()

  // The period survives the reload as a record — its name and its window — and its committed
  // objective opens in the editor again.
  await page.getByRole('button', { name: 'Periods', exact: true }).click()
  const reopened = page.locator('[data-periods-dialog]')
  const persisted = reopened.locator('[data-period-row]').filter({ hasText: 'FY27 Q1 revised' })
  await expect(persisted).toContainText('1 objective committed')
  await persisted.getByRole('button', { name: 'Edit period FY27 Q1 revised' }).click()
  await expect(reopened.getByLabel('Period start')).toHaveValue('2027-01-01')
  await expect(reopened.getByLabel('Period end')).toHaveValue('2027-03-30')
  await reopened.getByRole('button', { name: 'Cancel', exact: true }).click()
  await reopened.getByRole('button', { name: 'Done' }).click()

  await page.getByRole('button', { name: 'Edit objectives' }).click()
  await summaryPicker.click()
  const reloadedOption = page.locator('[data-period-picker-panel] [data-period-option]').filter({ hasText: 'FY27 Q1 revised' })
  await expect(reloadedOption).toHaveCount(1)
  await reloadedOption.click()
  await expect(summaryPicker.locator('[data-period-picker-name]')).toHaveText('FY27 Q1 revised')
  await expect(page.getByLabel('Title of A new period outcome')).toHaveValue('A new period outcome')
  await expect(page.getByLabel('Description of A new period outcome')).toHaveValue('A sentence about the outcome.')
})

test('the objectives editor shows names, descriptions and key results', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await page.getByRole('button', { name: 'Edit objectives' }).click()
  const detail = page.locator('[data-objective-id]')
  await expect(detail).toContainText('Objective name')
  await expect(detail.getByLabel('Title of Grow activation')).toHaveValue('Grow activation')
  await expect(detail).toContainText('Description')
  await expect(detail.getByLabel('Description of Grow activation')).toBeVisible()
  await expect(detail).toContainText('Key results')
  await expect(detail.getByLabel('Key result Signup completion 85%', { exact: true })).toHaveValue('Signup completion 85%')

  // Reading dashboards, status, mapped initiatives, flows and period headers are stripped away.
  await expect(page.locator('[data-objective-editor-dialog]')).toHaveCount(0)
  await expect(detail.locator('[data-objective-warning]')).toHaveCount(0)
  await expect(detail.locator('[data-objective-initiatives]')).toHaveCount(0)
  await expect(detail.locator('[data-period-header]')).toHaveCount(0)
  await expect(detail.getByRole('button', { name: 'Map an initiative' })).toHaveCount(0)
  await expect(detail.getByText('Recurring revenue engine')).toHaveCount(0)
  // Objectives no longer carry an editable lifecycle status; their period is the timing.
  await expect(page.getByRole('button', { name: /^Status of / })).toHaveCount(0)
  await expect(detail).not.toContainText('Active')
})

test('objectives reorder within their period, and the order survives a reload', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await page.getByRole('button', { name: 'Edit objectives' }).click()

  const order = () =>
    page.locator('[data-objective-rail-item]').evaluateAll((items) => items.map((item) => item.getAttribute('data-objective-rail-item')))
  await expect(page.locator('[data-objective-rail-item]')).toHaveCount(3)
  expect(await order()).toEqual(['obj-activation', 'obj-reliability', 'obj-efficiency'])

  // Select Reduce cost to serve and move it up; the rail order follows the draft immediately.
  await page.locator('[data-objective-rail-item="obj-efficiency"]').click()
  const controls = page.locator('[data-objective-edit-controls]')
  await expect(controls).toContainText('Move up')
  await expect(controls).toContainText('Move down')
  await expect(controls).toContainText('Delete')
  const deleteButton = controls.getByRole('button', { name: 'Delete Reduce cost to serve' })
  await expect(deleteButton).toHaveClass(/bg-rose-50/)
  await expect(deleteButton).toHaveClass(/text-rose-700/)
  await page.getByRole('button', { name: 'Move Reduce cost to serve up' }).click()
  expect(await order()).toEqual(['obj-efficiency', 'obj-activation', 'obj-reliability'])
  await expect(page.getByRole('button', { name: 'Move Reduce cost to serve up' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Move Reduce cost to serve down' })).toBeEnabled()

  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.reload()
  await expect(page.locator('[data-portfolio-inspector]')).toBeVisible()
  await expect
    .poll(() =>
      page.locator('[data-objective-rail-item]').evaluateAll((items) => items.map((item) => item.getAttribute('data-objective-rail-item'))),
    )
    .toEqual(['obj-efficiency', 'obj-activation', 'obj-reliability'])
  await page.getByRole('button', { name: 'Edit objectives' }).click()
  await expect(page.locator('[data-objective-rail-item]')).toHaveCount(3)
  expect(await order()).toEqual(['obj-efficiency', 'obj-activation', 'obj-reliability'])
})

test('moving the edited top objective down keeps that objective selected', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await page.getByRole('button', { name: 'Edit objectives' }).click()

  // Start on the top objective without touching the rail, then move it down.
  await expect(page.locator('[data-objective-id="obj-activation"]')).toBeVisible()
  const order = () =>
    page
      .locator('[data-objective-rail-item]')
      .evaluateAll((items) => items.map((item) => item.getAttribute('data-objective-rail-item')))
  const before = await order()
  expect(before[0]).toBe('obj-activation')
  await page.getByRole('button', { name: 'Move Grow activation down' }).click()

  const after = await order()
  expect(after.indexOf('obj-activation')).toBe(1)
  // The active selection follows the moved objective instead of staying on the top row.
  await expect(page.locator('[data-objective-rail-item="obj-activation"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-objective-rail-item="obj-reliability"]')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('[data-objective-id]')).toHaveCount(1)
  await expect(page.locator('[data-objective-id="obj-activation"]')).toBeVisible()
})

test('edit objectives adds a key result and deletes an objective in place', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await page.getByRole('button', { name: 'Edit objectives' }).click()

  const activation = page.locator('[data-objective-id="obj-activation"]')
  await activation.getByPlaceholder('Add a key result…').fill('A probe key result')
  await activation.getByRole('button', { name: 'Add' }).click()
  await expect
    .poll(() => activation.locator('input').evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value)))
    .toContain('A probe key result')

  await page.locator('[data-objective-rail-item="obj-reliability"]').click()
  const reliability = page.locator('[data-objective-id="obj-reliability"]')
  // Mapping is a read-mode act: the editor no longer offers Map an initiative.
  await expect(reliability.getByRole('button', { name: 'Map an initiative' })).toHaveCount(0)
  await reliability.getByRole('button', { name: 'Delete Improve reliability' }).click()
  await expect(page.locator('[data-objective-rail-item="obj-reliability"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.locator('[data-objective-rail-item="obj-reliability"]')).toHaveCount(0)
  await page.locator('[data-objective-rail-item="obj-activation"]').click()
  await expect(page.locator('[data-objective-id="obj-activation"]')).toContainText('A probe key result')
})

test('Cancel discards objective edits, and periods are managed in the Periods window', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await expect(page.locator('[data-portfolio-inspector]')).toBeVisible()

  // The board summary only picks which period is displayed; the Periods window owns management.
  const summary = page.locator('[data-portfolio-period-summary]')
  const summaryPicker = summary.locator('[data-period-picker]')
  await expect(summaryPicker).toBeVisible()
  await expect(summary.getByRole('button', { name: 'New period' })).toHaveCount(0)
  await expect(summary.getByRole('button', { name: 'Edit period' })).toHaveCount(0)
  await expect(summary.getByRole('button', { name: 'Delete period' })).toHaveCount(0)
  expect((await summaryPicker.boundingBox())!.width).toBeGreaterThanOrEqual(250)
  await expect(summaryPicker.locator('[data-period-picker-name]')).toHaveText('FY26 Q4')
  await expect(summaryPicker.locator('[data-period-picker-range]')).toContainText('2026')

  await page.getByRole('button', { name: 'Periods', exact: true }).click()
  const dialog = page.locator('[data-periods-dialog]')
  await expect(dialog).toBeVisible()

  // Delete period is always in the same place; it is disabled for a period with committed work
  // and says why, instead of disappearing.
  const existing = dialog.locator('[data-period-row]').filter({ hasText: 'FY26 Q4' })
  await expect(existing).toContainText('3 objectives committed')
  await expect(existing.getByRole('button', { name: 'Delete period FY26 Q4' })).toBeVisible()
  await expect(existing.getByRole('button', { name: 'Delete period FY26 Q4' })).toBeDisabled()

  // A new empty period can be named and then deleted from the same window.
  await dialog.getByRole('button', { name: 'New period' }).click()
  await dialog.getByLabel('New period', { exact: true }).fill('FY27 direct')
  await dialog.getByLabel('New period start').fill('2027-01-01')
  await dialog.getByLabel('New period end').fill('2027-03-31')
  await dialog.getByRole('button', { name: 'Create period' }).click()
  const created = dialog.locator('[data-period-row]').filter({ hasText: 'FY27 direct' })
  await expect(created).toContainText('No objectives committed')
  await expect(created.getByRole('button', { name: 'Delete period FY27 direct' })).toBeEnabled()
  await dialog.getByRole('button', { name: 'Done' }).click()

  // Switching the displayed period stays on the board through the wide period picker, whose
  // name and dates are on separate lines.
  await summaryPicker.click()
  const menu = page.locator('[data-period-picker-panel]')
  const directOption = menu.locator('[data-period-option]').filter({ hasText: 'FY27 direct' })
  await expect(directOption.locator('[data-period-option-name]')).toHaveText('FY27 direct')
  await expect(directOption.locator('[data-period-option-range]')).toContainText('2027')
  const nameBox = (await directOption.locator('[data-period-option-name]').boundingBox())!
  const rangeBox = (await directOption.locator('[data-period-option-range]').boundingBox())!
  expect(rangeBox.y).toBeGreaterThan(nameBox.y)
  await directOption.click()
  await expect(summaryPicker.locator('[data-period-picker-name]')).toHaveText('FY27 direct')
  await expect(summaryPicker.locator('[data-period-picker-range]')).toContainText('2027')

  // Deleting the empty period from the window falls the board back to the focused period.
  await page.getByRole('button', { name: 'Periods', exact: true }).click()
  const deleteDialog = page.locator('[data-periods-dialog]')
  await deleteDialog
    .locator('[data-period-row]')
    .filter({ hasText: 'FY27 direct' })
    .getByRole('button', { name: 'Delete period FY27 direct' })
    .click()
  await expect(deleteDialog.locator('[data-period-row]').filter({ hasText: 'FY27 direct' })).toHaveCount(0)

  // Renaming and redating the existing period also happens here without entering Edit objectives.
  const oldRow = deleteDialog.locator('[data-period-row]').filter({ hasText: 'FY26 Q4' })
  await oldRow.getByRole('button', { name: 'Edit period FY26 Q4' }).click()
  await deleteDialog.getByLabel('Edit period name').fill('FY26 Q4 revised')
  await deleteDialog.getByRole('button', { name: 'Save period' }).click()
  await expect(deleteDialog.locator('[data-period-row]').filter({ hasText: 'FY26 Q4 revised' })).toBeVisible()
  await deleteDialog.getByRole('button', { name: 'Done' }).click()
  await expect(summaryPicker.locator('[data-period-picker-name]')).toHaveText('FY26 Q4 revised')
  await expect(page.getByRole('button', { name: 'Edit objectives' })).toBeVisible()

  // Objective edits stay in a main-board draft until Save; Cancel puts the original reading back.
  await page.getByRole('button', { name: 'Edit objectives' }).click()
  const activation = page.locator('[data-objective-id="obj-activation"]')
  await activation.getByLabel('Title of Grow activation').fill('A draft title')
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeEnabled()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Edit objectives' })).toBeVisible()
  await expect(page.locator('[data-objective-id="obj-activation"]')).toContainText('Grow activation')
  await expect(page.getByText('A draft title')).toHaveCount(0)
})

test('objectives belong to one period and can be moved or copied into the next period', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  const summary = page.locator('[data-portfolio-period-summary]')
  await expect(summary).toBeVisible()

  await page.getByRole('button', { name: 'Periods', exact: true }).click()
  const periods = page.locator('[data-periods-dialog]')
  await periods.getByRole('button', { name: 'New period' }).click()
  await periods.getByLabel('New period', { exact: true }).fill('FY27 Q2')
  await periods.getByLabel('New period start').fill('2027-04-01')
  await periods.getByLabel('New period end').fill('2027-06-30')
  await periods.getByRole('button', { name: 'Create period' }).click()
  await periods.getByRole('button', { name: 'Done' }).click()

  // Once a future period exists the map's focus may be the upcoming one; select FY26 Q4 explicitly
  // so this test keeps exercising Q4's objectives regardless of the calendar.
  await summary.locator('[data-period-picker]').click()
  await page
    .locator('[data-period-picker-panel] [data-period-option]')
    .filter({ hasText: 'FY26 Q4' })
    .click()
  await expect(summary.locator('[data-period-picker-name]')).toHaveText('FY26 Q4')

  await page.getByRole('button', { name: 'Edit objectives' }).click()
  // Editing keeps the chosen period and shows its objective rail.
  await expect(page.locator('[data-objective-rail-item]')).toHaveCount(3)

  // Copy activation into the next period; its title, description and key results come across,
  // while attribution stays with the original objective because an initiative serves one outcome.
  await page.locator('[data-objective-rail-item="obj-activation"]').click()
  const activation = page.locator('[data-objective-id="obj-activation"]')
  await activation.locator('[data-objective-period-options] summary').click()
  await activation.getByRole('button', { name: 'Copy to next period' }).click()

  // Move reliability to FY27 Q2 with the objective's own period picker.
  await page.locator('[data-objective-rail-item="obj-reliability"]').click()
  const reliability = page.locator('[data-objective-id="obj-reliability"]')
  await reliability.locator('[data-objective-period-options] summary').click()
  await reliability.locator('[data-period-picker]').click()
  await page
    .locator('[data-period-picker-panel] [data-period-option]')
    .filter({ hasText: 'FY27 Q2' })
    .click()
  await expect(page.locator('[data-objective-rail-item="obj-reliability"]')).toHaveCount(0)
  await expect(page.locator('[data-objective-rail-item]')).toHaveCount(2)

  // Switch the period picker in the main summary to see the target period's rail.
  await summary.locator('[data-period-picker]').click()
  await page
    .locator('[data-period-picker-panel] [data-period-option]')
    .filter({ hasText: 'FY27 Q2' })
    .click()
  await expect(page.locator('[data-objective-rail-item]')).toHaveCount(2)
  await expect(page.locator('[data-objective-rail-item="obj-reliability"]')).toBeVisible()
  const copiedRail = page.locator('[data-objective-rail-item]').filter({ hasText: 'Grow activation' })
  await expect(copiedRail).toHaveCount(1)
  await copiedRail.click()
  const copied = page.locator('[data-objective-id]')
  await expect(copied.getByLabel('Key result Signup completion 85%', { exact: true })).toHaveValue('Signup completion 85%')

  // Saving keeps the chosen period, with only its objectives in the inspector; switching back
  // shows the source period's remaining set.
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(summary.locator('[data-period-picker-name]')).toHaveText('FY27 Q2')
  await expect(page.locator('[data-objective-rail-item]')).toHaveCount(2)
  await expect(page.locator('[data-objective-rail-item="obj-reliability"]')).toBeVisible()

  await summary.locator('[data-period-picker]').click()
  await page
    .locator('[data-period-picker-panel] [data-period-option]')
    .filter({ hasText: 'FY26 Q4' })
    .click()
  await expect(summary.locator('[data-period-picker-name]')).toHaveText('FY26 Q4')
  await expect(page.locator('[data-objective-rail-item]')).toHaveCount(2)
  await expect(page.locator('[data-objective-rail-item="obj-activation"]')).toBeVisible()
  await expect(page.locator('[data-objective-rail-item="obj-efficiency"]')).toBeVisible()
  await expect(page.locator('[data-objective-rail-item="obj-reliability"]')).toHaveCount(0)
})

test('Escape discards the objective draft and returns to reading', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await page.getByRole('button', { name: 'Edit objectives' }).click()
  const detail = page.locator('[data-objective-id]')
  await detail.getByLabel('Title of Grow activation').fill('An escape draft')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Edit objectives' })).toBeVisible()
  await expect(page.locator('[data-objective-id="obj-activation"]')).toContainText('Grow activation')
  await expect(page.getByText('An escape draft')).toHaveCount(0)
})

test('Edit objectives edits the main board without opening another screen', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  const summary = page.locator('[data-portfolio-period-summary]')
  await expect(summary).toBeVisible()
  await page.getByRole('button', { name: 'Edit objectives' }).click()
  await expect(page.locator('[data-objective-editor-dialog]')).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(summary).toBeVisible()
  await expect(page.locator('[data-portfolio-inspector]')).toBeVisible()
  const detail = page.locator('[data-objective-id="obj-activation"]')
  await detail.getByLabel('Title of Grow activation').fill('A main-board draft')
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeEnabled()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(detail).toContainText('Grow activation')
  await expect(page.getByText('A main-board draft')).toHaveCount(0)
})
