import { expect, test, type Page } from '@playwright/test'
import { lane, openBoard } from './support'

const ORIGIN = 'http://localhost:4173'
const STORE_KEY = 'kanbantoolkit-state-v3'

async function setCurrentPerson(page: Page, userId: string): Promise<void> {
  await page.waitForFunction((key) => Boolean(localStorage.getItem(key)), STORE_KEY)
  const changed = await page.evaluate(
    ({ key, id }) => {
      const raw = localStorage.getItem(key)
      if (!raw) return false
      const stored = JSON.parse(raw) as { state?: { meUserId?: string } }
      if (!stored.state) return false
      stored.state.meUserId = id
      localStorage.setItem(key, JSON.stringify(stored))
      return true
    },
    { key: STORE_KEY, id: userId },
  )
  expect(changed).toBe(true)
  await page.reload()
}

async function priorityRanks(page: Page, laneName: string): Promise<number[]> {
  return lane(page, laneName)
    .locator('[data-card-id]:not([data-card-initiative])')
    .evaluateAll((elements) => {
      const order = ['Urgent', 'High', 'Medium', 'Low']
      return elements.map((element) => {
        const label = element.querySelector('[aria-label^="Priority: "]')?.getAttribute('aria-label') ?? ''
        const index = order.indexOf(label.replace('Priority: ', ''))
        return index < 0 ? order.length : index
      })
    })
}

test('quick filters toggle their facet additively in the Card filters drawer', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-filters-toggle]').click()
  const panel = page.locator('[data-filters-panel]')
  const quick = panel.getByRole('group', { name: 'Quick filters' })
  const blocked = quick.getByRole('button', { name: 'Blocked' })
  const urgent = quick.getByRole('button', { name: 'Urgent' })
  const unassigned = quick.getByRole('button', { name: 'Unassigned' })
  const mine = quick.getByRole('button', { name: 'My items' })

  // With no current person My items is offered but disabled, and says what it needs.
  await expect(mine).toBeDisabled()
  await expect(panel.locator('[data-quick-filter-mine-hint]')).toContainText('Set who you are')

  await expect(blocked).toHaveAttribute('aria-pressed', 'false')
  await blocked.click()
  await expect(blocked).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.getByRole('checkbox', { name: /Blocked/ })).toBeChecked()
  await expect(panel.locator('[data-filter-active-bar]')).toContainText('Filters active')

  // Each chip toggles only its own facet; earlier choices stay on.
  await urgent.click()
  await expect(urgent).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.getByRole('checkbox', { name: 'Urgent' })).toBeChecked()
  await unassigned.click()
  await expect(unassigned).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.getByRole('checkbox', { name: 'Unassigned' })).toBeChecked()
  await expect(blocked).toHaveAttribute('aria-pressed', 'true')

  await urgent.click()
  await expect(urgent).toHaveAttribute('aria-pressed', 'false')
  await expect(panel.getByRole('checkbox', { name: 'Urgent' })).not.toBeChecked()
  await expect(blocked).toHaveAttribute('aria-pressed', 'true')
  await expect(unassigned).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.getByRole('checkbox', { name: /Blocked/ })).toBeChecked()
  await expect(panel.getByRole('checkbox', { name: 'Unassigned' })).toBeChecked()
})

test('My items adds the current person to the assignee union without dropping other filters', async ({ page }) => {
  await openBoard(page)
  await setCurrentPerson(page, 'u-mb')
  await expect(lane(page, 'Committed')).toBeVisible()
  await page.locator('[data-filters-toggle]').click()
  const panel = page.locator('[data-filters-panel]')
  const quick = panel.getByRole('group', { name: 'Quick filters' })
  const mine = quick.getByRole('button', { name: 'My items' })
  await expect(mine).toBeEnabled()
  await expect(panel.locator('[data-quick-filter-mine-hint]')).toHaveCount(0)

  await quick.getByRole('button', { name: 'Urgent' }).click()
  await mine.click()
  await expect(mine).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.locator('[data-filter-assignee="u-mb"]')).toContainText('Maya Blake')
  await expect(panel.getByRole('checkbox', { name: 'Urgent' })).toBeChecked()

  // Removing My items removes only Maya; the priority filter stays.
  await mine.click()
  await expect(mine).toHaveAttribute('aria-pressed', 'false')
  await expect(panel.locator('[data-filter-assignee="u-mb"]')).toHaveCount(0)
  await expect(panel.getByRole('checkbox', { name: 'Urgent' })).toBeChecked()
})

test('board view controls sort, group, change detail and tighten density', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-filters-toggle]').click()
  const panel = page.locator('[data-filters-panel]')

  await panel.getByLabel('Card detail').selectOption('summary')
  await expect(page.locator('[data-workflow="cards"] [data-card-id]').first()).toHaveAttribute(
    'data-card-detail',
    'summary',
  )

  await panel.getByLabel('Sort cards').selectOption('priority')
  await expect(panel.getByLabel('Sort cards')).toHaveValue('priority')
  const ranks = await priorityRanks(page, 'Committed')
  expect(ranks.length).toBeGreaterThan(1)
  expect(ranks).toEqual([...ranks].sort((a, b) => a - b))

  await panel.getByLabel('Group cards').selectOption('priority')
  await expect(panel.getByLabel('Group cards')).toHaveValue('priority')
  const headings = (await lane(page, 'Committed').locator('[data-card-group]').allTextContents()).map((text) =>
    text.trim().replace(/\s*\d+$/, ''),
  )
  expect(headings.length).toBeGreaterThan(0)
  const groupOrder = ['Urgent', 'High', 'Medium', 'Low', 'No priority']
  const indices = headings.map((heading) => groupOrder.indexOf(heading))
  expect(indices.every((value) => value >= 0)).toBe(true)
  expect(indices).toEqual([...indices].sort((a, b) => a - b))

  const board = page.locator('[data-board-density]').first()
  const padding = () =>
    board.evaluate((element) => getComputedStyle(element).getPropertyValue('--spacing-card-pad').trim())
  await expect(board).toHaveAttribute('data-board-density', 'comfortable')
  expect(await padding()).toBe('8px')
  await panel.getByRole('group', { name: 'Density' }).getByRole('button', { name: 'Compact' }).click()
  await expect(board).toHaveAttribute('data-board-density', 'compact')
  expect(await padding()).toBe('6px')

  // The choices stay per board across a reload.
  await page.reload()
  await expect(lane(page, 'Committed')).toBeVisible()
  await expect(page.locator('[data-board-density]').first()).toHaveAttribute('data-board-density', 'compact')
  await page.locator('[data-filters-toggle]').click()
  const again = page.locator('[data-filters-panel]')
  await expect(again.getByLabel('Card detail')).toHaveValue('summary')
  await expect(again.getByLabel('Sort cards')).toHaveValue('priority')
  await expect(again.getByLabel('Group cards')).toHaveValue('priority')
})

test('a saved view restores its filters, layout and filter mode, and shows when modified', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-filters-toggle]').click()
  const panel = page.locator('[data-filters-panel]')
  await panel.getByRole('group', { name: 'Quick filters' }).getByRole('button', { name: 'Blocked' }).click()
  await panel.getByLabel('Card detail').selectOption('summary')
  await panel.getByLabel('Sort cards').selectOption('priority')
  await panel.getByLabel('Group cards').selectOption('type')
  await panel.getByRole('group', { name: 'Density' }).getByRole('button', { name: 'Compact' }).click()
  await panel.getByRole('group', { name: 'Filter mode' }).getByRole('button', { name: 'Hide' }).click()

  await panel.getByRole('button', { name: 'Save current view' }).click()
  await panel.getByPlaceholder('Name this view').fill('Blocked compact')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()
  const row = panel.locator('[data-saved-filter]').filter({ hasText: 'Blocked compact' })
  await expect(row).toHaveAttribute('data-saved-filter-active', '')
  await expect(panel.locator('[data-filter-active-bar]')).toContainText('Saved view')
  await expect(panel.locator('[data-filter-active-bar]')).toContainText('Blocked compact')

  // Changing a reading choice makes the saved view no longer match, even though the filter does.
  await panel.getByLabel('Card detail').selectOption('full')
  await expect(row).not.toHaveAttribute('data-saved-filter-active', '')
  await expect(panel.locator('[data-filter-active-bar]')).toContainText('Filters active')

  // Clear, then apply the saved view: every choice comes back.
  await panel.locator('[data-filter-active-bar]').getByRole('button', { name: 'Clear filters' }).click()
  await expect(panel.locator('[data-filter-active-bar]')).toHaveCount(0)
  await row.getByRole('button', { name: 'Blocked compact', exact: true }).click()
  await expect(row).toHaveAttribute('data-saved-filter-active', '')
  await expect(panel.getByRole('checkbox', { name: /Blocked/ })).toBeChecked()
  await expect(panel.getByLabel('Card detail')).toHaveValue('summary')
  await expect(panel.getByLabel('Sort cards')).toHaveValue('priority')
  await expect(panel.getByLabel('Group cards')).toHaveValue('type')
  await expect(panel.getByRole('group', { name: 'Density' }).getByRole('button', { name: 'Compact' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(panel.getByRole('group', { name: 'Filter mode' }).getByRole('button', { name: 'Hide' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.locator('[data-board-density]').first()).toHaveAttribute('data-board-density', 'compact')
  await expect(page.locator('[data-workflow="cards"] [data-card-id]').first()).toHaveAttribute(
    'data-card-detail',
    'summary',
  )

  // A reload keeps the board reading choices and the saved entry.
  await page.reload()
  await expect(lane(page, 'Committed')).toBeVisible()
  await expect(page.locator('[data-board-density]').first()).toHaveAttribute('data-board-density', 'compact')
  await page.locator('[data-filters-toggle]').click()
  const again = page.locator('[data-filters-panel]')
  await expect(again.locator('[data-saved-filter]').filter({ hasText: 'Blocked compact' })).toBeVisible()
  await expect(again.getByLabel('Card detail')).toHaveValue('summary')
})

test('the share link recreates a whole view in a browser with nothing saved', async ({ page, browser, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN })
  await openBoard(page)
  await page.locator('[data-filters-toggle]').click()
  const panel = page.locator('[data-filters-panel]')
  await panel.getByRole('group', { name: 'Quick filters' }).getByRole('button', { name: 'Blocked' }).click()
  await panel.getByLabel('Card detail').selectOption('summary')
  await panel.getByLabel('Sort cards').selectOption('priority')
  await panel.getByLabel('Group cards').selectOption('type')
  await panel.getByRole('group', { name: 'Density' }).getByRole('button', { name: 'Compact' }).click()
  await panel.getByRole('group', { name: 'Filter mode' }).getByRole('button', { name: 'Hide' }).click()
  await panel.getByRole('button', { name: 'Save current view' }).click()
  await panel.getByPlaceholder('Name this view').fill('Shared blockers')
  await panel.getByRole('button', { name: 'Save', exact: true }).click()

  const row = panel.locator('[data-saved-filter]').filter({ hasText: 'Shared blockers' })
  await row.getByRole('button', { name: 'Copy link to saved view Shared blockers' }).click()
  await expect(panel.locator('[data-saved-view-copied]')).toContainText('Link copied')
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toContain(`${ORIGIN}/app?board=b-atlas`)
  expect(link).toContain('viewState=')

  // The current-view control copies the same kind of self-contained link without saving.
  await panel.getByRole('button', { name: 'Copy link to this view' }).click()
  const currentLink = await page.evaluate(() => navigator.clipboard.readText())
  expect(currentLink).toContain('viewState=')

  // A fresh browser has no saved view; the link still recreates the filters and layout.
  const fresh = await browser.newContext()
  const other = await fresh.newPage()
  await other.goto(link)
  await expect(lane(other, 'Committed')).toBeVisible()
  expect(new URL(other.url()).searchParams.get('viewState')).toBeNull()
  await expect(other.locator('[data-board-density]').first()).toHaveAttribute('data-board-density', 'compact')
  await expect(other.locator('[data-workflow="cards"] [data-card-id]').first()).toHaveAttribute(
    'data-card-detail',
    'summary',
  )
  await other.locator('[data-filters-toggle]').click()
  const otherPanel = other.locator('[data-filters-panel]')
  await expect(otherPanel.getByRole('checkbox', { name: /Blocked/ })).toBeChecked()
  await expect(otherPanel.getByLabel('Sort cards')).toHaveValue('priority')
  await expect(otherPanel.getByLabel('Group cards')).toHaveValue('type')
  await expect(otherPanel.getByRole('group', { name: 'Density' }).getByRole('button', { name: 'Compact' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(
    otherPanel.getByRole('group', { name: 'Filter mode' }).getByRole('button', { name: 'Hide' }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(otherPanel.locator('[data-saved-filter]')).toHaveCount(0)
  await fresh.close()
})
