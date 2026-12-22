import { expect, test } from '@playwright/test'

/**
 * An initiative's Hierarchy reading.
 *
 * The tab is no longer only a list of what sits below: it reads the items' progress, the risks
 * those same items carry, and the planned and actual window the work supports. The child list
 * stays the direct children, and a flag narrows it to the branch that carries it.
 */

async function hierarchyOf(page: import('@playwright/test').Page, url: string) {
  await page.goto(url)
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()
  return panel
}

test('an initiative reads its progress and risks above its children, with planned dates after them', async ({ page }) => {
  const panel = await hierarchyOf(page, '/app?board=b-atlas&item=init-billing')

  const progress = panel.locator('[data-hierarchy-progress]')
  await expect(progress).toContainText('0%')
  await expect(progress).toContainText('0 of 5 done')
  await expect(progress).toContainText('5 items below it')
  await expect(progress).toContainText('Waiting 3 · Working 2 · Finished 0')
  await expect(panel.locator('[data-hierarchy-stage="backlog"]')).toContainText('1')
  await expect(panel.locator('[data-hierarchy-stage="notStarted"]')).toContainText('2')
  await expect(panel.locator('[data-hierarchy-stage="inProgress"]')).toContainText('2')
  await expect(panel.locator('[data-hierarchy-stage="done"]')).toContainText('0')

  // The bar is the card face's bar: done → in progress → not started → backlog, in the same
  // stacked-stage palette the Cumulative Flow diagram uses.
  const bar = progress.locator('[data-stage-progress]')
  await expect(bar).toBeVisible()
  expect(
    await bar.locator('[data-stage-segment]').evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('data-stage-segment')),
    ),
  ).toEqual(['inProgress', 'notStarted', 'backlog'])
  // The stages keep the root columns' hues in both themes; the same palette is shared with the
  // Flow view's Cumulative Flow diagram.
  expect(
    await bar.locator('[data-stage-segment]').evaluateAll((elements) => elements.map((element) => (element as HTMLElement).style.backgroundColor)),
  ).toEqual(['rgb(167, 139, 250)', 'rgb(96, 165, 250)', 'rgb(148, 163, 184)'])

  // The flags are the work below, with the rules' own words and the count in the text.
  for (const flag of ['blocked', 'unowned', 'overdue', 'dueSoon', 'lateStart', 'uncommitted']) {
    await expect(panel.locator(`[data-hierarchy-flag="${flag}"]`)).toBeVisible()
  }
  await expect(panel.getByText('Needs attention', { exact: true })).toHaveCount(0)
  // The demo's oldest open item is 11 days into its lane, under the 14-day staleness threshold.
  await expect(panel.locator('[data-hierarchy-flag="stale"]')).toHaveCount(0)
  const blockedChip = panel.locator('[data-hierarchy-flag="blocked"]')
  await expect(blockedChip).toContainText('1 blocked')

  // The risk chips sit directly above the child list they narrow; planned dates follow the children.
  const progressHeading = (await panel.getByRole('heading', { name: 'Progress below' }).boundingBox())!
  const childrenHeading = (await panel.getByRole('heading', { name: 'Breaks down into' }).boundingBox())!
  const plannedHeading = (await panel.getByRole('heading', { name: 'Planned dates' }).boundingBox())!
  const blockedBox = (await blockedChip.boundingBox())!
  expect(progressHeading.y).toBeLessThan(blockedBox.y)
  expect(blockedBox.y + blockedBox.height).toBeLessThanOrEqual(childrenHeading.y)
  expect(childrenHeading.y).toBeLessThan(plannedHeading.y)

  // The plan is the items' target window, beside the initiative's own. Actual dates appear only
  // because the demo's move history supports them.
  await expect(panel.getByText('4 of 5 dated')).toBeVisible()
  const plan = panel.locator('[data-hierarchy-plan]')
  await expect(plan).toContainText('Planned start')
  await expect(plan).toContainText('Oct 5')
  await expect(plan).toContainText('Feb 28')
  await expect(plan).toContainText('Nov 29')
  await expect(plan).toContainText('Actual start')
  await expect(plan).toContainText('Oct 1')
  await expect(plan).toContainText('Not finished')

  // The child list is the direct children, flat in stage order, each with its current-status badge.
  const children = panel.locator('[data-hierarchy-children] > [data-hierarchy-child]')
  await expect(children).toHaveCount(5)
  expect(await children.locator('[data-child-status]').allTextContents()).toEqual([
    'Backlog',
    'Not Started',
    'Not Started',
    'In Progress',
    'In Progress',
  ])
  await expect(panel.getByRole('button', { name: 'Retire the legacy coupon service' })).toBeVisible()
})

test('a flag narrows the child list, and All children restores it', async ({ page }) => {
  const panel = await hierarchyOf(page, '/app?board=b-atlas&item=init-billing')
  const blocked = panel.locator('[data-hierarchy-flag="blocked"]')
  await expect(blocked).toHaveAttribute('aria-pressed', 'false')

  await blocked.click()
  await expect(blocked).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.locator('[data-hierarchy-child]')).toHaveCount(1)
  await expect(panel.locator('[data-hierarchy-child="st-coupon-retire"]')).toBeVisible()
  await expect(panel.getByRole('button', { name: 'All children' })).toBeVisible()

  await panel.getByRole('button', { name: 'All children' }).click()
  await expect(blocked).toHaveAttribute('aria-pressed', 'false')
  await expect(panel.locator('[data-hierarchy-child]')).toHaveCount(5)

  // A child row is a way into that card, in the same drawer.
  await panel.getByRole('button', { name: 'Retire the legacy coupon service' }).click()
  const reopened = page.locator('[data-item-panel]')
  await expect(reopened).toHaveAttribute('aria-label', /Retire the legacy coupon service/)
  await expect(reopened.getByLabel('Title')).toHaveValue('Retire the legacy coupon service')
})

test('Add a dependency sits under Depends on, before Waiting on this', async ({ page }) => {
  const panel = await hierarchyOf(page, '/app?board=b-nova&item=st-cost-attribution')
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
  await expect(card.getByRole('heading', { name: 'Roll up into' })).toBeVisible()
  await expect(card.locator('[data-objective-chain]')).toContainText('Rebuild the signup form')
  // Only an initiative can be a parent, so a card never breaks down into anything.
  await expect(card.getByRole('heading', { name: 'Breaks down into' })).toHaveCount(0)
  await expect(card.getByRole('heading', { name: 'Dependencies' })).toBeVisible()
})
