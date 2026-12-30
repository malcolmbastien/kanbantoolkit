import { expect, test } from '@playwright/test'
import { board, pageOverflow, smallFields, smallTargets } from './support'

async function openAtlas(page: import('@playwright/test').Page) {
  await page.goto(board())
  await expect(page.locator('[data-board-picker]')).toBeVisible()
  await page.waitForLoadState('networkidle')
}

test('the Work map is under More on a phone and opens as a read-only list', async ({ page }) => {
  await openAtlas(page)
  await page.getByRole('button', { name: 'More actions' }).tap()
  const sheet = page.locator('[data-sheet]')
  await expect(sheet.getByRole('menuitem', { name: /^Work map/ })).toBeVisible()
  await sheet.getByRole('menuitem', { name: /^Work map/ }).tap()
  await expect(page).toHaveURL(/board=b-atlas&view=workmap/)
  const workmap = page.locator('[data-workmap]')
  await expect(workmap).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Who’s working on what?' })).toBeVisible()
  await expect(workmap.locator('[data-workmap-list]')).toBeVisible()
  await expect(workmap.locator('[data-workmap-canvas]')).toHaveCount(0)

  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
  expect(await smallTargets(page, { within: '[data-workmap]' })).toEqual([])
  expect(await smallFields(page)).toEqual([])
  await expect(page.getByRole('searchbox', { name: 'Find a person or group' })).toBeVisible()

  // Selecting Discovery on the phone shows the same per-person option breakdown in the inspector.
  await workmap.locator('[data-workmap-list-discovery] button').first().tap()
  const inspector = workmap.locator('[data-workmap-inspector]')
  await expect(inspector).toContainText('Add usage-based billing events')
  await expect(inspector).toContainText('Instrument the trial funnel')
  await expect(inspector).toContainText('Split the pricing experiment framework')
  expect(await smallTargets(page, { within: '[data-workmap]' })).toEqual([])
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})

test('the Work map switches to the graph and keeps touch controls usable', async ({ page }) => {
  await page.goto(`${board()}&view=workmap`)
  const workmap = page.locator('[data-workmap]')
  await expect(workmap).toBeVisible()
  await workmap.getByRole('button', { name: 'Map', exact: true }).tap()
  const canvas = workmap.locator('[data-workmap-canvas]')
  await expect(canvas).toBeVisible()
  await expect(workmap.locator('[data-workmap-node="work"]')).toHaveCount(4)
  await expect(workmap.locator('[data-workmap-node="discovery"]')).toHaveCount(1)
  await expect(workmap.locator('[data-workmap-node="person"]')).toHaveCount(4)

  // A touch selects a person and updates the inspector; the canvas is usable without moving
  // the page sideways.
  await workmap.locator('[data-workmap-node="person"][data-workmap-person="u-lm"]').tap()
  await expect(workmap.locator('[data-workmap-inspector]')).toContainText('Lena Moreau')
  await expect(workmap.locator('[data-workmap-node="person"][data-workmap-person="u-lm"]')).toHaveAttribute('aria-pressed', 'true')

  // Zoom and fit controls are finger-sized and stay in the window.
  const zoomIn = workmap.getByRole('button', { name: 'Zoom in' })
  const fit = workmap.getByRole('button', { name: 'Fit map' })
  await expect(zoomIn).toBeVisible()
  await zoomIn.tap()
  await fit.tap()
  expect(await smallTargets(page, { within: '[data-workmap]' })).toEqual([])
  expect(await smallFields(page)).toEqual([])
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)

  // A list remains one tap away, and selecting an initiative shows Everyone involved below the
  // list with finger-sized person controls.
  await workmap.getByRole('button', { name: 'List', exact: true }).tap()
  const list = workmap.locator('[data-workmap-list]')
  await expect(list).toBeVisible()
  await list.locator('[data-workmap-list-work="init-billing"] button').first().tap()
  const inspector = workmap.locator('[data-workmap-inspector]')
  await expect(inspector).toContainText('Everyone involved')
  await expect(inspector).toContainText('Retire the legacy coupon service')
  expect(await smallTargets(page, { within: '[data-workmap]' })).toEqual([])
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})


test('a program Work map opens as a team-level list on a phone without people', async ({ page }) => {
  await page.goto('/app?board=b-delivery&view=workmap')
  const workmap = page.locator('[data-workmap]')
  await expect(workmap).toBeVisible()
  await expect(page.getByRole('heading', { name: 'How teams connect to this program' })).toBeVisible()
  await expect(workmap.locator('[data-workmap-list]')).toBeVisible()
  await expect(workmap.locator('[data-workmap-canvas]')).toHaveCount(0)
  await expect(workmap.locator('[data-program-workmap-list-initiative]')).toHaveCount(2)
  await expect(workmap.locator('[data-program-workmap-list-team="b-atlas"]').first()).toContainText('Team Atlas')
  await expect(workmap).not.toContainText('Maya Blake')

  await workmap.locator('[data-program-workmap-list-open="init-checkout"]').click()
  const inspector = workmap.locator('[data-workmap-inspector]')
  await expect(inspector).toContainText('Checkout & billing')
  await expect(inspector).toContainText('Team Atlas')
  expect(await smallTargets(page, { within: '[data-workmap]' })).toEqual([])
  expect(await smallFields(page)).toEqual([])
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)

  await workmap.getByRole('button', { name: 'Map', exact: true }).tap()
  const canvas = workmap.locator('[data-workmap-canvas]')
  await expect(canvas).toBeVisible()
  await expect(workmap.locator('[data-workmap-node="initiative"]')).toHaveCount(2)
  await expect(workmap.locator('[data-workmap-node="team"]')).toHaveCount(2)
  await expect(workmap.locator('[data-workmap-node="person"]')).toHaveCount(0)
  await workmap.locator('[data-workmap-node="team"][data-workmap-team="b-nova"]').tap()
  await expect(inspector).toContainText('Team Nova')
  expect(await smallTargets(page, { within: '[data-workmap]' })).toEqual([])
  expect(await smallFields(page)).toEqual([])
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})
