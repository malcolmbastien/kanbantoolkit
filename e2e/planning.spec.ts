import { expect, test } from '@playwright/test'
import { openBoard } from './support'

/**
 * Initiative planning: the board's historical initiative delivery and the two Monte Carlo
 * questions a team plans a quarter with. Slower than card Flow and read from four-week periods,
 * with archived delivered initiatives kept in the sample.
 */

const PLANNING = '/app?board=b-atlas&view=planning'

test('a team board offers Planning, with its historical delivery and open scope', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Planning', exact: true }).click()
  await expect(page).toHaveURL(/view=planning/)

  const view = page.locator('[data-planning-view]')
  await expect(view).toBeVisible()
  await expect(view.locator('[data-planning-history]')).toContainText(/delivered in 12 4-week periods/)
  await expect(view.locator('[data-planning-stat="Open"] [data-planning-stat-value]')).toHaveText('3')
  await expect(view.locator('[data-planning-stat="In Backlog"] [data-planning-stat-value]')).toHaveText('0')
  await expect(view.locator('[data-planning-stat="Delivered"] [data-planning-stat-value]')).toHaveText('9')
  await expect(view.locator('[data-planning-stat="Delivery time"] [data-planning-stat-value]')).toHaveText(/\d+(\.\d+)?d/)
  await expect(view.locator('[data-planning-stat="Oldest open"] [data-planning-stat-value]')).toHaveText(/\d+(\.\d+)?d/)

  // The glossary names the clocks that cannot be confused, behind a Definitions control rather
  // than as a permanent block at the top of the screen.
  const glossary = view.locator('[data-planning-glossary]')
  await expect(glossary).toHaveCount(0)
  await expect(view.locator('[data-planning-definitions]')).not.toHaveAttribute('title', /.*/)
  await expect(view.locator('[data-panel-info="Open initiatives"]')).not.toHaveAttribute('title', /.*/)
  await view.locator('[data-planning-definitions]').click()
  await expect(glossary).toBeVisible()
  for (const term of ['Committed', 'Delivered', 'Delivery time', 'Forecasts']) {
    await expect(glossary.getByText(term, { exact: true })).toBeVisible()
  }
  await page.keyboard.press('Escape')

  // The open list carries stage, progress and a historical finish reference.
  const open = view.locator('[data-planning-open-row]')
  await expect(open).toHaveCount(3)
  const signup = view.locator('[data-planning-open-row="init-signup-redesign"]')
  await expect(signup).toContainText('Signup redesign')
  await expect(signup.locator('[data-status-level]')).toHaveText('In Progress')
  await expect(signup.locator('[data-planning-open-progress]')).toContainText(/\d+ of \d+ done/)
  await expect(signup.locator('[data-planning-likely-finish]')).toContainText(/Likely by|Past p50|Past p85/)
  await signup.locator('[data-row-title]').click()
  await expect(page.locator('[data-item-panel]')).toBeVisible()
  await expect(page.locator('[data-item-panel]')).toHaveAttribute('aria-label', /Signup redesign/)
})

test('the range is a reading of its own, in four-week periods, and lives in the URL', async ({ page }) => {
  await page.goto(`${PLANNING}&periods=6`)
  const view = page.locator('[data-planning-view]')
  await expect(view.getByLabel('Range')).toHaveValue('6')
  // Six periods (~half a year) hold the newest seven deliveries, not all nine.
  await expect(view.locator('[data-planning-stat="Delivered"] [data-planning-stat-value]')).toHaveText('7')
  await expect(view.locator('[data-planning-history]')).toContainText(/delivered in 6 4-week periods/)
  await expect(view.locator('[data-planning-period]')).toHaveCount(6)

  await view.getByLabel('Range').selectOption('12')
  await expect(page).not.toHaveURL(/periods=/)
  await expect(view.locator('[data-planning-stat="Delivered"] [data-planning-stat-value]')).toHaveText('9')

  await view.getByLabel('Range').selectOption('all')
  await expect(page).toHaveURL(/periods=all/)
  await expect(view.locator('[data-planning-stat="Delivered"] [data-planning-stat-value]')).toHaveText('9')
  await page.reload()
  await expect(page.getByLabel('Range')).toHaveValue('all')
})

test('the forecasts answer both planning questions and name their assumptions', async ({ page }) => {
  await page.goto(PLANNING)
  const view = page.locator('[data-planning-view]')

  const when = view.locator('[data-planning-when]')
  await expect(when.locator('[data-planning-when-scope]')).toContainText('3 open initiatives')
  await expect(when.locator('[data-planning-when-date="p85"]')).toContainText(/\d{4}/)
  await expect(when.locator('[data-planning-when-date="p50"]')).toContainText(/\d{4}/)
  await expect(when.locator('[data-planning-when-date="p95"]')).toContainText(/\d{4}/)
  // The trial assumptions are tucked behind the card's info control, not printed as a long
  // always-visible note in the card.
  await expect(when).not.toContainText('5,000 trials')
  await view.locator('[data-planning-when-info]').click()
  const whenNote = view.locator('[data-planning-when-note]')
  await expect(whenNote).toContainText(/5,000 trials over 12 4-week periods/)
  await expect(whenNote).toContainText('dependencies are not modelled')
  await page.keyboard.press('Escape')

  const capacity = view.locator('[data-planning-capacity]')
  await expect(capacity).toContainText(/At least \d+ initiatives?/)
  await expect(capacity).toContainText(/85% confidence by/)
  await expect(capacity.locator('[data-planning-capacity-at="p50"]')).toContainText(/\d+/)
  await expect(capacity.locator('[data-planning-capacity-at="p95"]')).toContainText(/\d+/)
  await expect(capacity).not.toContainText('5,000 trials')
  await view.locator('[data-planning-capacity-info]').click()
  await expect(view.locator('[data-planning-capacity-note]')).toContainText(/5,000 trials over 12 4-week periods/)
  await page.keyboard.press('Escape')

  // The planned count changes the chance statement, and the date is a real input.
  const planned = capacity.getByLabel('Planned initiatives')
  await planned.fill('4')
  await expect(capacity.locator('[data-planning-capacity-share]')).toContainText('delivering at least 4')
  await capacity.getByLabel('Plan by date').fill('2027-03-31')
  await expect(capacity.locator('[data-planning-capacity-refusal]')).toHaveCount(0)
  await capacity.getByLabel('Plan by date').fill('2026-01-01')
  await expect(capacity.locator('[data-planning-capacity-refusal]')).toContainText('Choose a date after today')
})

test('the kind filter and Backlog scope are readings on a program board', async ({ page }) => {
  await page.goto('/app?board=b-portfolio&view=planning')
  const view = page.locator('[data-planning-view]')
  await expect(view).toBeVisible()
  await expect(view.locator('[data-planning-stat="Delivered"] [data-planning-stat-value]')).toHaveText('6')

  const kind = view.getByLabel('Initiative kind')
  const workstream = await kind.locator('option', { hasText: 'Workstream' }).getAttribute('value')
  expect(workstream).toBeTruthy()
  await kind.selectOption(workstream!)
  await expect(page).toHaveURL(new RegExp('kind=' + (workstream as string)))
  await expect(view.locator('[data-planning-stat="Delivered"] [data-planning-stat-value]')).toHaveText('3')
  await expect(view.locator('[data-planning-delivered-row]')).toHaveCount(3)
  await page.reload()
  await expect(page.getByLabel('Initiative kind')).toHaveValue(workstream as string)

  // The shared scope control adds the one backlog initiative to the open forecast.
  await page.goto('/app?board=b-nova&view=planning')
  const nova = page.locator('[data-planning-view]')
  await expect(nova.locator('[data-planning-stat="In Backlog"] [data-planning-stat-value]')).toHaveText('1')
  const scope = nova.getByRole('checkbox')
  await expect(scope).toBeEnabled()
  await expect(nova.locator('[data-planning-when-scope]')).toContainText('4 open initiatives')
  await scope.check()
  await expect(nova.locator('[data-planning-when-scope]')).toContainText('5 open initiatives')
})

test('delivered history stays clickable and archived work stays in the sample', async ({ page }) => {
  await page.goto(PLANNING)
  const view = page.locator('[data-planning-view]')
  await expect(view.locator('[data-planning-delivered-row]')).toHaveCount(9)
  const row = view.locator('[data-planning-delivered-row="init-hist-checkout"]')
  await expect(row).toContainText('Self-serve checkout')
  await expect(row.locator('[data-planning-delivered-date]')).toContainText(/Delivered \w+ \d+/)
  await expect(row.locator('[data-planning-delivered-span]')).toContainText(/\d+(\.\d+)?d delivery/)

  // A chart names its periods and its kinds, keeps its long explanation on demand, and keeps
  // the numbers in a fold.
  await expect(view.locator('[data-planning-period]')).toHaveCount(12)
  await view.locator('[data-panel-info="Delivery throughput"]').click()
  await expect(view.locator('[data-panel-note="Delivery throughput"]')).toContainText(
    'delivered across 12 4-week periods',
  )
  await page.keyboard.press('Escape')
  await expect(view.locator('[data-planning-throughput-details] tbody tr')).toHaveCount(12)
  await view.locator('[data-planning-delivery-distribution]').waitFor()
  await view.locator('[data-planning-throughput-details] summary').click()
  await expect(view.locator('[data-planning-throughput-details] tbody tr').first()).toBeVisible()
  await view.locator('[data-planning-delivery-details] summary').click()
  await expect(view.locator('[data-planning-delivery-details] tbody tr').first()).toBeVisible()

  await row.locator('[data-row-title]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel).toHaveAttribute('aria-label', /Self-serve checkout/)
  await expect(panel.getByLabel('Title')).toBeDisabled()
})

test('a board with no delivered history says so instead of forecasting', async ({ page }) => {
  await page.goto('/app?board=b-nova&view=planning')
  const view = page.locator('[data-planning-view]')
  await expect(view).toBeVisible()
  await expect(view.locator('[data-planning-throughput-empty]')).toBeVisible()
  await expect(view.locator('[data-planning-when-refusal]')).toContainText('No initiatives delivered in this window')
  await expect(view.locator('[data-planning-capacity-refusal]')).toContainText('No initiatives delivered in this window')
  await expect(view.locator('[data-planning-when] [data-planning-when-date]')).toHaveCount(0)
})

test('a portfolio reads its strategy map, and a planning link lands there with no empty view', async ({ page }) => {
  await page.goto('/app?board=b-strategy&view=planning')
  await expect(page.getByRole('heading', { name: 'Portfolio at a glance' })).toBeVisible()
  await expect(page.locator('[data-planning-view]')).toHaveCount(0)
  await expect(page).not.toHaveURL(/view=planning/)
})
