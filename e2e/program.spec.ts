import { expect, test } from '@playwright/test'

test('a programme board names each linked band as another board’s initiatives flow', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  await expect(page.getByText('Linked workflows', { exact: true })).toBeVisible()

  // The section header counts the workflows rolling up here without repeating the band label;
  // each band says whose flow it is without calling the cards read-only — they open and edit here.
  await expect(page.getByText('2 workflows roll up here', { exact: true })).toBeVisible()
  await expect(page.getByText(/each in its own initiatives flow/)).toHaveCount(0)
  const labels = page.locator('[data-linked-workflow-label]')
  await expect(labels).toHaveCount(2)
  await expect(labels.first()).toHaveText('Initiatives flow')
  await expect(labels.first()).toHaveAttribute('title', /Viewing .+’s initiatives flow from its own board/)

  // The workflow reads as part of the board's own heading, not a separate badge.
  const header = page.locator('[data-linked-workflow="flow-b-atlas-initiatives"] h2').first()
  await expect(header).toContainText('Team Atlas')
  await expect(header).toContainText('Initiatives flow')

  // The way to change a linked band's work is its own board, named by the action.
  await page.getByRole('button', { name: 'Open board' }).first().click()
  await expect(page.getByRole('button', { name: /^Team / })).toBeVisible()
})

test('a programme keeps the connections door on its own flow and drops it from linked bands', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  const own = page.locator('[data-workflow="initiatives"]').first()
  await expect(own.locator('[data-card-id]').first()).toBeVisible()
  await expect(own.locator('[data-open-connections]').first()).toBeVisible()

  const band = page.locator('[data-linked-workflow]').first()
  await expect(band.locator('[data-card-id]').first()).toBeVisible()
  await expect(band.locator('[data-open-connections]')).toHaveCount(0)
})

test('a linked band keeps the initiative kind banner', async ({ page }) => {
  await page.goto('/app?board=b-lob')
  await expect(page.getByText('Linked workflows', { exact: true })).toBeVisible()

  // Growth value stream is viewed here in its own flow, but its initiatives keep the kinds its
  // own board gave them: the band is that board's flow, not a copy of it.
  const band = page.locator('[data-linked-workflow="flow-b-portfolio-initiatives"]')
  await expect(band.getByLabel('Kind: Workstream').first()).toBeVisible()
})

test('a programme board links a workflow from the foot of the board, in edit mode', async ({ page }) => {
  await page.goto('/app?board=b-delivery')

  // Reading a programme is not the place to change what it aggregates. The link is a design
  // action, so it is offered with the others, at the foot of the board.
  await expect(page.getByRole('button', { name: 'Link a workflow' })).toHaveCount(0)
  await expect(page.getByTitle('Unlink this workflow')).toHaveCount(0)
  await page.getByRole('button', { name: 'Edit layout' }).click()
  const trigger = page.getByRole('button', { name: 'Link a workflow' })
  await expect(trigger).toBeVisible()
  // Unlinking is the other half of the design, so it appears with it — one per linked band.
  await expect(page.getByTitle('Unlink this workflow')).toHaveCount(2)
  await trigger.click()

  const dialog = page.locator('[data-link-board-dialog]')
  await expect(dialog).toBeVisible()

  // The first part chooses a board: its name, type badge and the workflows still open to link.
  const board = dialog.locator('[data-link-board="b-lob"]')
  await expect(board).toContainText('Digital line of business')
  await expect(board).toContainText('1 workflow available')
  const badge = board.getByTitle('Board type: Program')
  await expect(badge).toBeVisible()
  await expect(badge.locator('svg')).toHaveCount(1)
  await expect(dialog.locator('[data-link-workflow]')).toHaveCount(0)
  await board.click()

  // The second part chooses one of that board's workflows.
  const row = dialog.locator('[data-link-workflow="flow-b-lob-initiatives"]')
  await expect(row).toContainText('Initiatives')
  await expect(row).toContainText('Initiatives flow')
  await row.click()
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('[data-linked-workflow="flow-b-lob-initiatives"]')).toContainText(
    'Digital line of business',
  )
})

test('the link picker searches boards first, then scopes workflows to the chosen board, and can go back', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  await page.getByRole('button', { name: 'Edit layout' }).click()
  await page.getByRole('button', { name: 'Link a workflow' }).click()
  const dialog = page.locator('[data-link-board-dialog]')
  await expect(dialog).toBeVisible()

  const findBoard = dialog.getByRole('textbox', { name: 'Find a board' })
  await findBoard.fill('Nova')
  await expect(dialog.locator('[data-link-board]')).toHaveCount(1)
  await expect(dialog.locator('[data-link-board="b-nova"]')).toContainText('Team Nova')
  await findBoard.fill('')
  await dialog.locator('[data-link-board="b-atlas"]').click()

  // Only Team Atlas's remaining workflows are offered; its initiatives flow is already linked.
  await expect(dialog).toContainText('Choose a workflow from Team Atlas')
  await expect(dialog.locator('[data-link-workflow]')).toHaveCount(2)
  await expect(dialog.locator('[data-link-workflow="flow-b-atlas-cards"]')).toBeVisible()
  await expect(dialog.locator('[data-link-workflow="flow-b-atlas-support"]')).toBeVisible()
  await expect(dialog.locator('[data-link-workflow="flow-b-atlas-initiatives"]')).toHaveCount(0)

  await dialog.getByRole('button', { name: 'Back to boards' }).click()
  await expect(dialog.getByRole('textbox', { name: 'Find a board' })).toBeVisible()
  await expect(dialog.locator('[data-link-board="b-atlas"]')).toBeVisible()
  await expect(dialog.locator('[data-link-workflow]')).toHaveCount(0)
})

test('a programme links a team cards workflow and draws it read-only', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  await page.getByRole('button', { name: 'Edit layout' }).click()
  await page.getByRole('button', { name: 'Link a workflow' }).click()
  const dialog = page.locator('[data-link-board-dialog]')
  await expect(dialog).toBeVisible()

  // After choosing the board, workflow search narrows that board's workflows.
  await dialog.locator('[data-link-board="b-atlas"]').click()
  await dialog.getByRole('textbox', { name: 'Find a workflow' }).fill('Support')
  const row = dialog.locator('[data-link-workflow="flow-b-atlas-support"]')
  await expect(row).toBeVisible()
  await expect(row).toContainText('Support')
  await expect(row).toContainText('Cards flow')
  await row.click()
  await expect(dialog).toHaveCount(0)

  const band = page.locator('[data-linked-workflow="flow-b-atlas-support"]')
  await expect(band).toHaveCount(1)
  await expect(band).toContainText('Support workflow')
  await expect(page.getByText('3 workflows roll up here', { exact: true })).toBeVisible()
  // Its own lanes and cards, not the board's initiatives or its other cards flow.
  await expect(band.locator('[data-card-id="st-reproduce-report"]')).toBeVisible()
  await expect(band.locator('[data-card-id="init-signup-redesign"]')).toHaveCount(0)

  // Cards open in the drawer here; moving them stays on the owning board.
  await band.locator('[data-card-id="st-reproduce-report"]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Reproduce the customer report')
  await panel.getByRole('button', { name: 'Close' }).click()

  // Unlinking removes only that workflow's band.
  await band.getByTitle('Unlink this workflow').click()
  await expect(page.locator('[data-linked-workflow="flow-b-atlas-support"]')).toHaveCount(0)
  await expect(page.locator('[data-linked-workflow="flow-b-atlas-initiatives"]')).toHaveCount(1)
  await expect(page.locator('[data-linked-workflow="flow-b-nova-initiatives"]')).toHaveCount(1)
  await expect(page.getByText('2 workflows roll up here', { exact: true })).toBeVisible()
})

test('Board settings lists and toggles linked workflows without disturbing the others', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  let dialog = page.locator('[data-board-settings]')
  await dialog.getByRole('tab', { name: 'Boards', exact: true }).click()
  let panel = dialog.locator('#board-settings-panel-boards')
  await expect(panel.getByText('Linked workflows', { exact: true })).toBeVisible()
  await expect(panel.locator('[data-settings-workflow="flow-b-atlas-initiatives"] input')).toBeChecked()
  await expect(panel.locator('[data-settings-workflow="flow-b-nova-initiatives"] input')).toBeChecked()

  // A team board offers every cards flow separately, alongside its initiatives flow.
  const support = panel.locator('[data-settings-workflow="flow-b-atlas-support"]')
  await expect(support).toContainText('Team Atlas')
  await expect(support).toContainText('Support workflow')
  await support.locator('input').check()
  await expect(panel.locator('[data-settings-workflow="flow-b-atlas-support"] input')).toBeChecked()
  await dialog.getByRole('button', { name: 'Close board settings' }).click()
  await expect(page.locator('[data-linked-workflow="flow-b-atlas-support"]')).toHaveCount(1)

  // Unchecking the initiatives workflow leaves the cards workflow and the other board linked.
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  dialog = page.locator('[data-board-settings]')
  await dialog.getByRole('tab', { name: 'Boards', exact: true }).click()
  panel = dialog.locator('#board-settings-panel-boards')
  await panel.locator('[data-settings-workflow="flow-b-atlas-initiatives"] input').uncheck()
  await dialog.getByRole('button', { name: 'Close board settings' }).click()
  await expect(page.locator('[data-linked-workflow="flow-b-atlas-initiatives"]')).toHaveCount(0)
  await expect(page.locator('[data-linked-workflow="flow-b-atlas-support"]')).toHaveCount(1)
  await expect(page.locator('[data-linked-workflow="flow-b-nova-initiatives"]')).toHaveCount(1)
})

test('Set parent on a programme board can choose an initiative in a linked band', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  const own = page.locator('[data-workflow="initiatives"]').first().locator('[data-card-id="init-checkout"]')
  const band = page.locator(
    '[data-linked-workflow="flow-b-atlas-initiatives"] [data-card-id="init-signup-redesign"]',
  )
  await own.click({ button: 'right' })
  await page.locator('[data-card-menu][role="menu"]').first().getByText('Set parent…').click()
  await expect(page.locator('[data-parent-pick]')).toBeVisible()

  // A linked band's initiative is a valid parent candidate, not dimmed because it lives elsewhere.
  await expect(band).not.toHaveClass(/opacity-40/)
  await band.click()

  // The click forms the link, closes the pick, and opens no drawer.
  await expect(page.locator('[data-parent-pick]')).toHaveCount(0)
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  await expect(own).toContainText('Signup redesign')
})
