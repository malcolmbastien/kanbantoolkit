import { expect, test } from '@playwright/test'
import { openOverviewDetails } from './support'

/**
 * An initiative's Hierarchy reading.
 *
 * The tab reads the detailed view of the progress bar — the items' progress, the planned and
 * actual window the work supports — and lists the direct children whole. Risks and warnings live
 * in the drawer's warning summary, not as a second filter over the children.
 */

async function hierarchyOf(page: import('@playwright/test').Page, url: string) {
  await page.goto(url)
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()
  return panel
}

test('an initiative reads progress and planned dates above its children', async ({ page }) => {
  const panel = await hierarchyOf(page, '/app?board=b-atlas&item=init-billing')

  // The tab ends after mentions; it does not repeat the boards the item is placed on.
  await expect(panel.getByRole('heading', { name: 'On these boards' })).toHaveCount(0)
  await expect(panel.getByText('Not on any board yet.')).toHaveCount(0)

  const progress = panel.locator('[data-hierarchy-progress]')
  await expect(progress).toContainText('0%')
  await expect(progress).toContainText('0 of 4 done')
  await expect(progress).not.toContainText('items below it')
  await expect(progress).not.toContainText('Waiting')
  await expect(progress).not.toContainText('Finished')
  await expect(panel.locator('[data-hierarchy-stage="committed"]')).toContainText('2')
  await expect(panel.locator('[data-hierarchy-stage="inProgress"]')).toContainText('2')
  await expect(panel.locator('[data-hierarchy-stage="done"]')).toContainText('0')

  // The bar is the card face's bar: done → in progress → committed, in the same stacked-stage
  // palette the Cumulative Flow diagram uses.
  const bar = progress.locator('[data-stage-progress]')
  await expect(bar).toBeVisible()
  expect(
    await bar.locator('[data-stage-segment]').evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('data-stage-segment')),
    ),
  ).toEqual(['inProgress', 'committed'])
  // The stages keep the root columns' segment tones in both themes — In Progress indigo,
  // Committed slate — and the same palette is shared with the Flow view's Cumulative Flow diagram.
  expect(
    await bar
      .locator('[data-stage-segment]')
      .evaluateAll((elements) => elements.map((element) => getComputedStyle(element).backgroundColor)),
  ).toEqual(['rgb(99, 102, 241)', 'rgb(148, 163, 184)'])

  // Progress below is only the detailed progress reading: no warning chips, no filter group.
  await expect(panel.locator('[data-hierarchy-flag]')).toHaveCount(0)
  await expect(panel.locator('[aria-label="Work below needing attention"]')).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'All children' })).toHaveCount(0)

  const progressHeading = (await panel.getByRole('heading', { name: 'Progress below' }).boundingBox())!
  const plannedHeading = (await panel.getByRole('heading', { name: 'Planned dates' }).boundingBox())!
  const childrenHeading = (await panel.getByRole('heading', { name: 'Breaks down into' }).boundingBox())!
  const everyoneHeading = (await panel.getByRole('heading', { name: 'Everyone involved' }).boundingBox())!
  expect(progressHeading.y).toBeLessThan(plannedHeading.y)
  expect(plannedHeading.y).toBeLessThan(childrenHeading.y)
  expect(childrenHeading.y).toBeLessThan(everyoneHeading.y)

  // The plan is the items' target window, beside the initiative's own. Actual dates appear only
  // because the demo's move history supports them. The heading carries no dated-count filler.
  await expect(panel.getByText(/\d+ of \d+ dated/)).toHaveCount(0)
  const plan = panel.locator('[data-hierarchy-plan]')
  await expect(plan).toContainText('Planned start')
  await expect(plan).toContainText('Oct 5')
  await expect(plan).toContainText('Feb 28')
  await expect(plan).toContainText('Nov 29')
  await expect(plan).toContainText('Actual start')
  await expect(plan).toContainText('Oct 4')
  await expect(plan).toContainText('Not finished')

  // The child list is the direct children, flat in stage order, each with its current-status
  // badge. Like a chain row, the title leads with the issue type beneath it, not a type badge.
  const children = panel.locator('[data-hierarchy-children] > [data-hierarchy-child]')
  await expect(children).toHaveCount(5)
  expect(await children.locator('[data-child-status]').allTextContents()).toEqual([
    'Ideas',
    'Committed',
    'Committed',
    'In Progress',
    'In Progress',
  ])
  const child = children.filter({ hasText: 'Add usage-based billing events' }).first()
  const childTitleButton = child.getByRole('button', { name: 'Add usage-based billing events' })
  const childTitle = (await childTitleButton.boundingBox())!
  expect(await childTitleButton.evaluate((el) => getComputedStyle(el).cursor)).toBe('pointer')
  expect(await child.evaluate((el) => getComputedStyle(el).cursor)).toBe('pointer')
  const childKind = child.locator('[data-child-kind]')
  await expect(childKind).toHaveText('User Story')
  const childKindBox = (await childKind.boundingBox())!
  expect(childKindBox.y, 'the issue type sits beneath the title').toBeGreaterThanOrEqual(childTitle.y + childTitle.height - 1)
  expect(Math.abs(childKindBox.x - childTitle.x), 'title and type align at the left edge').toBeLessThanOrEqual(1)
  expect(await childKind.evaluate((el) => getComputedStyle(el).textTransform)).toBe('none')
  await expect(panel.getByRole('button', { name: 'Retire the legacy coupon service' })).toBeVisible()

  // Relationships reads records and counts without supplementary explanations.
  for (const extra of [
    'Planned dates are the items',
    'Actual dates appear only when the move history can support them',
    'A link records a dependency',
    'The link is made from the card that waits',
    'Type # in the description to reference a card',
    'No other card mentions this one yet',
    'Card mentions are context, not a hierarchy or a dependency',
  ]) {
    await expect(panel).not.toContainText(extra)
  }
})

test('the child list is always whole and opens a child', async ({ page }) => {
  const panel = await hierarchyOf(page, '/app?board=b-atlas&item=init-billing')
  await expect(panel.locator('[data-hierarchy-flag]')).toHaveCount(0)
  await expect(panel.locator('[data-hierarchy-child]')).toHaveCount(5)
  await expect(panel.getByRole('button', { name: 'All children' })).toHaveCount(0)

  // A child row is a way into that card, in the same drawer.
  await panel.getByRole('button', { name: 'Retire the legacy coupon service' }).click()
  const reopened = page.locator('[data-item-panel]')
  await expect(reopened).toHaveAttribute('aria-label', /Retire the legacy coupon service/)
  await expect(reopened.getByLabel('Title')).toHaveValue('Retire the legacy coupon service')
})

test('a child on another board links to that board and opens it there', async ({ page }) => {
  const panel = await hierarchyOf(page, '/app?board=b-lob&item=init-selfserve')
  const checkout = panel.locator('[data-hierarchy-child="init-checkout"]')
  await expect(checkout.locator('[data-board-target]')).toContainText('Product Delivery')
  await expect(checkout.locator('[data-board-target] svg')).toBeVisible()

  // The whole row is the link, not only the title.
  await checkout.locator('[data-child-status]').click()
  await expect(page).toHaveURL(/board=b-delivery/)
  await expect(page).toHaveURL(/item=init-checkout/)
  const opened = page.locator('[data-item-panel]')
  await expect(opened).toHaveAttribute('aria-label', 'Card details: Checkout & billing')
  await expect(opened.locator('[data-panel-offboard]')).toHaveCount(0)
})

test('Add a dependency sits under Depends on, before Waiting on this', async ({ page }) => {
  const panel = await hierarchyOf(page, '/app?board=b-nova&item=st-error-budget')
  const add = panel.getByRole('button', { name: 'Add a dependency' })
  await add.scrollIntoViewIfNeeded()
  const dependsOn = panel.getByText('Depends on', { exact: true })
  const waitingOn = panel.getByText('Waiting on this', { exact: true })
  const addBox = (await add.boundingBox())!
  const dependsBox = (await dependsOn.boundingBox())!
  const waitingBox = (await waitingOn.boundingBox())!
  expect(dependsBox.y).toBeLessThan(addBox.y)
  expect(addBox.y + addBox.height).toBeLessThanOrEqual(waitingBox.y)
})

test('a discovery option has no parent or Dependencies controls', async ({ page }) => {
  const panel = await hierarchyOf(page, '/app?board=b-nova&item=st-cost-attribution')
  await expect(panel.getByRole('heading', { name: 'Dependencies' })).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Add a dependency' })).toHaveCount(0)
  await panel.getByRole('button', { name: 'Overview', exact: true }).click()
  await openOverviewDetails(panel)
  await expect(panel.locator('[data-field="Parent"]')).toHaveCount(0)
  await expect(panel.locator('[data-parent-picker]')).toHaveCount(0)
})

test('a parented item shows its parent once, with aligned board links, and edits it from Overview', async ({ page }) => {
  const panel = await hierarchyOf(page, '/app?board=b-atlas&item=st-enterprise-sso')

  // The parent appears only in the chain; no Parent section or edit control lives here.
  await expect(panel.getByRole('heading', { name: 'Rolls up to' })).toBeVisible()
  await expect(panel.getByRole('heading', { name: 'Parent' })).toHaveCount(0)
  await expect(panel.getByText('Enterprise SSO', { exact: true })).toHaveCount(1)
  await expect(panel.getByRole('button', { name: 'Change parent' })).toHaveCount(0)
  const links = panel.locator('button:has([data-chain-arrow]) [data-board-target]')
  await expect(links).toHaveCount(2)
  const rightEdges = await links.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().right)))
  expect(Math.abs(rightEdges[0] - rightEdges[1]), 'all ancestor board links end at the same right edge').toBeLessThanOrEqual(1)

  // The parent is edited in Overview, below Priority, with the current parent named.
  await panel.getByRole('button', { name: 'Overview', exact: true }).click()
  await openOverviewDetails(panel)
  const picker = panel.locator('[data-parent-picker]')
  await expect(picker).toHaveAccessibleName(/^Parent: Enterprise SSO/)
  await picker.click()
  const list = page.getByRole('listbox', { name: 'Choose a parent' })
  await expect(list.getByRole('group', { name: 'Objectives' })).toHaveCount(0)
  await expect(list.locator('[data-parent-option^="objective:"]')).toHaveCount(0)
  await list.locator('[data-parent-option="initiative:init-trial"]').click()
  await expect(picker).toHaveAccessibleName(/^Parent: Trial experience/)
})

test('the parent chain shows an upward trail and leaves a None type blank', async ({ page }) => {
  const panel = await hierarchyOf(page, '/app?board=b-atlas&item=st-enterprise-sso')
  const arrows = panel.locator('[data-chain-arrow]')
  await expect(arrows).toHaveCount(3)
  await expect(arrows.first()).toHaveAttribute('aria-hidden', 'true')
  await expect(arrows.first().locator('svg')).toBeVisible()

  // Set the current card to the built-in None type, then return to the chain.
  await panel.getByRole('button', { name: 'Overview', exact: true }).click()
  await openOverviewDetails(panel)
  await panel.getByRole('button', { name: /^Type:/ }).click()
  await panel.getByRole('option', { name: 'None' }).click()
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()

  const self = panel.locator('[data-chain-self]')
  await expect(self).toHaveText('Add SSO for enterprise tenants')
  await expect(self).not.toContainText('None')
})

test('an initiative with nothing below it says so, and a card has no breaks-down-into section', async ({ page }) => {
  const empty = await hierarchyOf(page, '/app?board=b-nova&item=init-data-quality')
  await expect(empty.locator('[data-hierarchy-empty]')).toContainText('Nothing below it yet')
  await expect(empty.locator('[data-hierarchy-progress]')).toHaveCount(0)
  await expect(empty.getByText('Nothing under this yet', { exact: false })).toBeVisible()

  const card = await hierarchyOf(page, '/app?board=b-atlas&item=st-signup-rebuild')
  await expect(card.locator('[data-hierarchy-progress]')).toHaveCount(0)
  await expect(card.locator('[data-hierarchy-plan]')).toHaveCount(0)
  await expect(card.getByRole('heading', { name: 'Rolls up to' })).toBeVisible()
  await expect(card.locator('[data-objective-chain]')).toContainText('Rebuild the signup form')
  // Only an initiative can be a parent, so a card never breaks down into anything.
  await expect(card.getByRole('heading', { name: 'Breaks down into' })).toHaveCount(0)
  await expect(card.getByRole('heading', { name: 'Dependencies' })).toBeVisible()
})
