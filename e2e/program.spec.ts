import { expect, test, type Page } from '@playwright/test'
import { chooseBoardAction, dragCardTo } from './support'

/** Link Team Atlas's Support cards workflow into the delivery program from Board settings. */
async function linkSupport(page: Page) {
  await page.goto('/app?board=b-delivery')
  await chooseBoardAction(page, 'Board settings')
  const dialog = page.locator('[data-board-settings]')
  await dialog.getByRole('tab', { name: 'Boards', exact: true }).click()
  await dialog.locator('[data-settings-workflow="flow-b-atlas-support"] input').check()
  await dialog.getByRole('button', { name: 'Close board settings' }).click()
  return page.locator('[data-linked-workflow="flow-b-atlas-support"]')
}

/** The drop column of one named lane inside a linked workflow band. */
function linkedLane(band: ReturnType<Page['locator']>, name: string) {
  return band.locator('[data-lane-cell]').filter({ hasText: name }).last().locator('[data-lane-id]')
}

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

test('the programme’s own initiatives workflow is the primary band over linked workflows', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  const own = page.locator('[data-program-primary-workflow]')
  await expect(own).toBeVisible()
  await expect(own.locator('[data-flow-header]')).toHaveClass(/bg-sky-100/)
  const linked = page.locator('[data-program-linked-workflows]')
  await expect(linked).toBeVisible()
  await expect(linked.locator('[data-linked-workflow]')).toHaveCount(2)

  const ownHeading = own.locator('[data-flow-header] h2')
  const linkedHeader = linked.locator('[data-flow-header]').first()
  await expect(linkedHeader).toHaveClass(/min-h-7/)
  await expect(linkedHeader).toHaveCSS('position', 'static')
  const ownSize = await ownHeading.evaluate((element) => parseFloat(getComputedStyle(element).fontSize))
  const linkedSize = await linkedHeader
    .locator('h2')
    .evaluate((element) => parseFloat(getComputedStyle(element).fontSize))
  expect(ownSize).toBeGreaterThan(linkedSize)

  // The program's own initiatives columns keep their deeper stage tint; linked bands keep the
  // lighter cards-flow columns, so a linked initiatives workflow reads as a secondary reading.
  const ownInProgress = own.locator('[data-lane-header]').filter({ hasText: 'IN PROGRESS' }).first()
  await expect(ownInProgress).toHaveClass(/bg-initiative-inprogress-header/)
  const linkedInProgress = linked
    .locator('[data-linked-workflow="flow-b-atlas-initiatives"] [data-lane-header]')
    .filter({ hasText: 'IN PROGRESS' })
    .first()
  await expect(linkedInProgress).toHaveClass(/bg-indigo-200/)

  // A linked cards workflow wears the same quiet band as a linked initiatives workflow.
  const cardBand = await linkSupport(page)
  await expect(cardBand.locator('[data-flow-header]')).toHaveClass(/min-h-7/)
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

test('a program board reads cross-board connections while a linked-band card opens read-only', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  const band = page.locator('[data-linked-workflow="flow-b-nova-initiatives"]')
  const card = band.locator('[data-card-id="init-lakehouse"]')
  await expect(card).toBeVisible()
  await card.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  const notice = panel.locator('[data-panel-offboard]')
  await expect(notice).toHaveAttribute('data-panel-offboard-context', 'linked')
  await expect(notice).toHaveAttribute('data-panel-offboard-readonly', '')
  await expect(notice.locator('[data-panel-offboard-lock]')).toContainText('Read-only')
  await expect(notice.locator('[data-panel-offboard-lock] svg')).toHaveCount(1)
  await expect(notice).toContainText('This card is on Team Nova')
  await expect(notice.locator('[data-panel-offboard-detail]')).toHaveText(
    'Shown here in a linked workflow on Product Delivery. Open it on Team Nova to edit.',
  )
  await expect(panel.getByLabel('Title')).toBeDisabled()
  const connections = panel.getByRole('button', { name: 'Connections', exact: true })
  await expect(connections).toBeDisabled()
  await expect(connections).toHaveAttribute('title', 'Open this card on Team Nova to view its connections')
  await panel.getByRole('button', { name: 'Close' }).click()

  // The program's board-wide lens still draws its own initiative connected across the band.
  await page.getByRole('button', { name: 'Connections', exact: true }).click()
  const crossBoard = page.locator(
    '[data-connection-link][data-connection-from="init-data"][data-connection-to="init-lakehouse"]',
  )
  await expect(crossBoard).toHaveCount(1)
  await expect(crossBoard.locator('path')).toBeVisible()
  await page.getByRole('button', { name: 'Connections', exact: true }).click()
  await expect(page.locator('[data-connection-link]')).toHaveCount(0)
})

test('a linked band keeps the initiative category banner', async ({ page }) => {
  await page.goto('/app?board=b-lob')
  await expect(page.getByText('Linked workflows', { exact: true })).toBeVisible()

  // Growth value stream is viewed here in its own flow, and its initiatives keep the categories its
  // own board gave them: the band is that board's flow, not a copy of it.
  const band = page.locator('[data-linked-workflow="flow-b-portfolio-initiatives"]')
  await expect(band.getByLabel('Category: Workstream').first()).toBeVisible()
  await expect(band.locator('[data-initiative-stack]').first()).toBeVisible()
})

test('a programme board links a workflow from the foot of the board, in edit mode', async ({ page }) => {
  await page.goto('/app?board=b-delivery')

  // Reading a programme is not the place to change what it aggregates. The link is a design
  // action, so it is offered with the others, at the foot of the board.
  await expect(page.getByRole('button', { name: 'Link a workflow' })).toHaveCount(0)
  await expect(page.getByTitle('Unlink this workflow')).toHaveCount(0)
  await chooseBoardAction(page, 'Edit layout')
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

test('a linked cards workflow is editable from the program board', async ({ page }) => {
  const band = await linkSupport(page)
  await band.scrollIntoViewIfNeeded()
  await expect(band.locator('[data-card-id="st-reproduce-report"]')).toBeVisible()

  // A card moves between the linked workflow's lanes through the owning board's move seam.
  const done = await linkedLane(band, 'Done').boundingBox()
  await dragCardTo(page, 'st-reproduce-report', {
    x: done!.x + done!.width / 2,
    y: done!.y + done!.height - 10,
  })
  await expect(
    linkedLane(band, 'Done').locator('[data-card-id="st-reproduce-report"]'),
  ).toBeVisible()

  // The card menu acts on the source board: its flows and lanes are the team's, not the program's.
  const queued = band.locator('[data-card-id="st-triage-request"]')
  await queued.click({ button: 'right' })
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  await menu.getByRole('button', { name: 'Move to lane' }).hover()
  const flyout = page.locator('[data-card-flyout]')
  await expect(flyout.getByRole('group', { name: 'Support' })).toBeVisible()
  await flyout.getByRole('group', { name: 'Support' }).getByRole('button', { name: 'In Progress' }).click()
  await expect(
    linkedLane(band, 'In Progress').locator('[data-card-id="st-triage-request"]'),
  ).toBeVisible()

  // New work can be added from the linked workflow's own Committed column.
  await band.getByRole('button', { name: 'Add card to Committed' }).click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('New card')
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(linkedLane(band, 'Committed').locator('[data-card-id]')).toHaveCount(1)
  await expect(linkedLane(band, 'Committed')).toContainText('New card')

  // A card opened from the band is read-only until it opens on Team Atlas.
  await band.locator('[data-card-id="st-triage-request"]').click()
  await expect(page.locator('[data-item-panel] [data-panel-offboard]')).toContainText('This card is on Team Atlas')
  await expect(page.locator('[data-item-panel]').getByLabel('Title')).toBeDisabled()
  await page.locator('[data-item-panel]').getByRole('button', { name: 'Close' }).click()

  // Moves, added work and menu edits survive a reload.
  await page.reload()
  const reloaded = page.locator('[data-linked-workflow="flow-b-atlas-support"]')
  await expect(reloaded.locator('[data-card-id="st-reproduce-report"]')).toBeVisible()
  await expect(
    linkedLane(reloaded, 'In Progress').locator('[data-card-id="st-triage-request"]'),
  ).toBeVisible()
})

test('a linked cards workflow’s lanes are editable in Edit layout and save to its board', async ({ page }) => {
  const band = await linkSupport(page)
  await chooseBoardAction(page, 'Edit layout')
  await band.scrollIntoViewIfNeeded()
  await page.waitForTimeout(100)

  // The band's workflow appearance and lane design controls are available here.
  await expect(band.getByRole('button', { name: 'Edit Support appearance' })).toBeVisible()
  const committed = band.locator('[data-lane-cell]').filter({ hasText: 'Committed' }).last()
  await committed.getByRole('button', { name: 'Layout options' }).click()
  await page.getByRole('menuitem', { name: 'Split into columns', exact: true }).click()
  await expect(band.getByText('Column 1', { exact: true })).toBeVisible()
  await expect(band.getByText('Column 2', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Save' }).click()

  await page.reload()
  const saved = page.locator('[data-linked-workflow="flow-b-atlas-support"]')
  await expect(saved.getByText('Column 1', { exact: true })).toBeVisible()
  await expect(saved.getByText('Column 2', { exact: true })).toBeVisible()
})

test('the link picker searches boards first, then scopes workflows to the chosen board, and can go back', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  await chooseBoardAction(page, 'Edit layout')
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

test('a programme links a team cards workflow and edits it from the band', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  await chooseBoardAction(page, 'Edit layout')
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
  await page.getByRole('button', { name: 'Save' }).click()

  const band = page.locator('[data-linked-workflow="flow-b-atlas-support"]')
  await expect(band).toHaveCount(1)
  await expect(band).toContainText('Support workflow')
  await expect(page.getByText('3 workflows roll up here', { exact: true })).toBeVisible()
  // Its own lanes and cards, not the board's initiatives or its other cards flow.
  await expect(band.locator('[data-card-id="st-reproduce-report"]')).toBeVisible()
  await expect(band.locator('[data-card-id="init-signup-redesign"]')).toHaveCount(0)

  // A card opened from the band opens read-only until the reader opens its own board.
  await band.locator('[data-card-id="st-reproduce-report"]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.locator('[data-panel-offboard]')).toHaveAttribute('data-panel-offboard-context', 'linked')
  await expect(panel.locator('[data-panel-offboard]')).toHaveAttribute('data-panel-offboard-readonly', '')
  await expect(panel.locator('[data-panel-offboard]')).toContainText('This card is on Team Atlas')
  await expect(panel.getByLabel('Title')).toHaveValue('Reproduce the customer report')
  await expect(panel.getByLabel('Title')).toBeDisabled()
  await panel.getByRole('button', { name: 'Close' }).click()

  // Unlinking removes only that workflow's band.
  await chooseBoardAction(page, 'Edit layout')
  await band.getByTitle('Unlink this workflow').click()
  await expect(page.locator('[data-linked-workflow="flow-b-atlas-support"]')).toHaveCount(0)
  await expect(page.locator('[data-linked-workflow="flow-b-atlas-initiatives"]')).toHaveCount(1)
  await expect(page.locator('[data-linked-workflow="flow-b-nova-initiatives"]')).toHaveCount(1)
  await expect(page.getByText('2 workflows roll up here', { exact: true })).toBeVisible()
})

test('Board settings on a program board omits WIP limit enforcement', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  await chooseBoardAction(page, 'Board settings')
  const dialog = page.locator('[data-board-settings]')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('tab', { name: 'General', exact: true })).toHaveAttribute('aria-selected', 'true')
  await expect(dialog.getByLabel('Title')).toHaveValue('Product Delivery')
  await expect(dialog.getByLabel('Description')).toBeVisible()
  // A program makes no cards flow of its own; linked cards bands keep their owning board's WIP policy.
  await expect(dialog.getByLabel('WIP limit enforcement')).toHaveCount(0)
  await expect(dialog.locator('#board-wip')).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: /Save as template/ })).toBeVisible()
  await dialog.getByRole('tab', { name: 'Boards', exact: true }).click()
  await expect(dialog.getByText('Linked workflows', { exact: true })).toBeVisible()
})

test('Board settings lists and toggles linked workflows without disturbing the others', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  await chooseBoardAction(page, 'Board settings')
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
  await chooseBoardAction(page, 'Board settings')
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

test('a program Flow compares linked initiatives workflows at a high level', async ({ page }) => {
  await page.goto('/app?board=b-delivery&view=flow')
  const flow = page.locator('[data-program-flow-view]')
  await expect(flow).toBeVisible()
  await expect(flow.getByRole('heading', { name: 'Initiatives workflows' })).toBeVisible()
  await expect(flow.locator('[data-program-flow-workflow]')).toHaveCount(2)

  const atlas = flow.locator('[data-program-flow-workflow="flow-b-atlas-initiatives"]')
  await expect(atlas).toContainText('Team Atlas · Initiatives flow')
  await expect(atlas.locator('[data-program-flow-stat="Open"] [data-program-flow-stat-value]')).toHaveText('3')
  await expect(atlas.locator('[data-program-flow-stat="Delivered"] [data-program-flow-stat-value]')).toHaveText('4')
  await expect(atlas.locator('[data-program-flow-stat="Oldest open"]')).toContainText('Signup redesign')
  await expect(atlas.locator('[data-program-flow-stat="Delivery time"] [data-program-flow-stat-value]')).toHaveText(/\d+d/)

  const nova = flow.locator('[data-program-flow-workflow="flow-b-nova-initiatives"]')
  await expect(nova).toContainText('Team Nova · Initiatives flow')
  await expect(nova.locator('[data-program-flow-stat="Open"] [data-program-flow-stat-value]')).toHaveText('5')
  await expect(nova.locator('[data-program-flow-stat="Delivered"] [data-program-flow-stat-value]')).toHaveText('0')
  await expect(nova.locator('[data-program-flow-stat="Delivery time"] [data-program-flow-stat-value]')).toHaveText('—')

  // The overview carries no team board's detailed charts or CSV export.
  await expect(flow.locator('[data-flow-scatter]')).toHaveCount(0)
  await expect(flow.locator('[data-flow-week]')).toHaveCount(0)
  await expect(flow.getByRole('button', { name: /Export CSV/ })).toHaveCount(0)

  // The shared window is part of the link and reloads the same reading.
  await flow.getByLabel('Range').selectOption('4')
  await expect(page).toHaveURL(/range=4/)
  await expect(atlas.locator('[data-program-flow-stat="Delivered"] [data-program-flow-stat-value]')).not.toHaveText('4')
  await page.reload()
  await expect(flow.getByLabel('Range')).toHaveValue('4')
  await expect(flow.locator('[data-program-flow-workflow="flow-b-atlas-initiatives"]')).toBeVisible()

  // Definitions stay behind the same on-demand control.
  await expect(flow.locator('[data-program-flow-glossary]')).toHaveCount(0)
  await flow.getByRole('button', { name: /Definitions/ }).click()
  await expect(flow.locator('[data-program-flow-glossary]')).toContainText('Cards workflows')
})

test('a linked cards workflow joins the program Flow overview beside initiative workflows', async ({ page }) => {
  await linkSupport(page)
  await page.goto('/app?board=b-delivery&view=flow')
  const flow = page.locator('[data-program-flow-view]')
  await expect(flow.getByRole('heading', { name: 'Cards workflows' })).toBeVisible()

  const support = flow.locator('[data-program-flow-workflow="flow-b-atlas-support"]')
  await expect(support).toContainText('Team Atlas · Support workflow')
  await expect(support.locator('[data-program-flow-stat="In flight"] [data-program-flow-stat-value]')).toHaveText('2')
  await expect(support.locator('[data-program-flow-stat="Delivered"] [data-program-flow-stat-value]')).toHaveText('1')
  await expect(support.locator('[data-program-flow-stat="Lead time"] [data-program-flow-stat-value]')).toHaveText('2.4d')
  await expect(support.locator('[data-program-flow-stat="Flow efficiency"] [data-program-flow-stat-value]')).toHaveText('100%')

  // The cards reading does not absorb or replace the linked initiatives workflows.
  await expect(flow.getByRole('heading', { name: 'Initiatives workflows' })).toBeVisible()
  await expect(flow.locator('[data-program-flow-workflow="flow-b-atlas-initiatives"]')).toBeVisible()
  await expect(flow.locator('[data-program-flow-workflow="flow-b-nova-initiatives"]')).toBeVisible()

  await page.reload()
  await expect(page.locator('[data-program-flow-workflow="flow-b-atlas-support"]')).toBeVisible()
})
