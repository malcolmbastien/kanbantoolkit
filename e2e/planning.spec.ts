import { expect, test } from '@playwright/test'
import { chooseBoardView, openBoard } from './support'

/**
 * Initiative planning: what the board can commit to, which open initiative needs attention, and
 * what its recorded delivery history says. Planning reads calendar months and lead-time samples,
 * keeping archived
 * delivered initiatives in the sample.
 */

const PLANNING = '/app?board=b-atlas&view=planning'

test('a team board offers Planning, with its historical delivery and open scope', async ({ page }) => {
  await openBoard(page)
  await chooseBoardView(page, 'Planning')
  await expect(page).toHaveURL(/view=planning/)

  const view = page.locator('[data-planning-view]')
  await expect(view).toBeVisible()
  await expect(view.locator('[data-planning-section-tab="plan"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(view.locator('[data-planning-history]')).toContainText(/delivered in the last 12 months/)
  await expect(view.locator('[data-planning-stat="Open"] [data-planning-stat-value]')).toHaveText('3')
  await expect(view.locator('[data-planning-stat="Delivered"] [data-planning-stat-value]')).toHaveText('6')
  await expect(view.locator('[data-planning-stat="Delivery time"] [data-planning-stat-value]')).toHaveText(/\d+(\.\d+)?d/)
  await expect(view.locator('[data-planning-stat="Oldest open"] [data-planning-stat-value]')).toHaveText(/\d+(\.\d+)?d/)

  // The glossary names the clocks that cannot be confused, behind a Definitions control rather
  // than as a permanent block at the top of the screen.
  const glossary = view.locator('[data-planning-glossary]')
  await expect(glossary).toHaveCount(0)
  await expect(view.locator('[data-planning-definitions]')).not.toHaveAttribute('title', /.*/)
  await expect(view.locator('[data-panel-info="Forecast"]')).not.toHaveAttribute('title', /.*/)
  await view.locator('[data-planning-definitions]').click()
  await expect(glossary).toBeVisible()
  for (const term of ['Committed', 'Delivered', 'Delivery time', 'Forecasts']) {
    await expect(glossary.getByText(term, { exact: true })).toBeVisible()
  }
  await page.keyboard.press('Escape')

  // The open list carries stage, progress, target date and a historical finish reference.
  await view.locator('[data-planning-section-tab="open"]').click()
  const open = view.locator('[data-planning-open-row]')
  await expect(open).toHaveCount(3)
  const signup = view.locator('[data-planning-open-row="init-signup-redesign"]')
  await expect(signup).toContainText('Signup redesign')
  await expect(signup.locator('[data-status-level]')).toHaveText('In Progress')
  await expect(signup.locator('[data-planning-open-progress]')).toContainText(/\d+ of \d+ done/)
  await expect(signup.locator('[data-planning-likely-finish]')).toContainText(/p50 |Likely by|Past p50|Past p85/)
  await expect(signup.locator('[data-planning-target-date]')).not.toBeEmpty()
  await expect(signup.locator('[data-planning-risk-status]')).toBeVisible()
  await signup.locator('[data-row-title]').click()
  await expect(page.locator('[data-item-panel]')).toBeVisible()
  await expect(page.locator('[data-item-panel]')).toHaveAttribute('aria-label', /Signup redesign/)
})

test('Planning sections are tabs in the URL', async ({ page }) => {
  await page.goto(PLANNING)
  const view = page.locator('[data-planning-view]')

  await expect(view.locator('[data-planning-section="plan"]')).toBeVisible()
  await expect(view.locator('[data-planning-section="open"]')).toHaveCount(0)
  await view.locator('[data-planning-section-tab="open"]').click()
  await expect(page).toHaveURL(/section=open/)
  await expect(view.locator('[data-planning-section="open"]')).toBeVisible()
  await page.reload()
  await expect(page.locator('[data-planning-section-tab="open"]')).toHaveAttribute('aria-pressed', 'true')

  await page.locator('[data-planning-section-tab="history"]').click()
  await expect(page).toHaveURL(/section=history/)
  await page.reload()
  await expect(page.locator('[data-planning-section-tab="history"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-planning-section="history"]')).toBeVisible()

  await page.goto(`${PLANNING}&section=nonsense`)
  await expect(page.locator('[data-planning-section-tab="plan"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page).not.toHaveURL(/section=/)
})

test('the range is a reading of its own, in calendar months, and lives in the URL', async ({ page }) => {
  await page.goto(`${PLANNING}&months=6`)
  const view = page.locator('[data-planning-view]')
  await expect(view.getByLabel('Range')).toHaveValue('6')
  // Six calendar months hold the newest deliveries, not the whole year.
  await expect(view.locator('[data-planning-stat="Delivered"] [data-planning-stat-value]')).toHaveText('6')
  await expect(view.locator('[data-planning-history]')).toContainText(/delivered in the last 6 months/)
  await view.locator('[data-planning-section-tab="history"]').click()
  await expect(view.locator('[data-planning-month]')).toHaveCount(6)

  await view.getByLabel('Range').selectOption('12')
  await expect(page).not.toHaveURL(/months=/)
  await expect(view.locator('[data-planning-stat="Delivered"] [data-planning-stat-value]')).toHaveText('6')

  await view.getByLabel('Range').selectOption('all')
  await expect(page).toHaveURL(/months=all/)
  await expect(view.locator('[data-planning-stat="Delivered"] [data-planning-stat-value]')).toHaveText('6')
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
  await expect(whenNote).toContainText(/5,000 trials over 6 delivered initiatives/)
  await expect(whenNote).toContainText('dependencies are not modelled')
  await expect(whenNote).toContainText('Durations are sampled from that history')
  await page.keyboard.press('Escape')

  const capacity = view.locator('[data-planning-capacity]')
  await expect(capacity).toContainText(/At least \d+ initiatives?/)
  await expect(capacity).toContainText(/85% confidence by/)
  await expect(capacity.locator('[data-planning-capacity-at="p50"]')).toContainText(/\d+/)
  await expect(capacity.locator('[data-planning-capacity-at="p95"]')).toContainText(/\d+/)
  await expect(capacity).not.toContainText('5,000 trials')
  await view.locator('[data-planning-capacity-info]').click()
  await expect(view.locator('[data-planning-capacity-note]')).toContainText(/5,000 trials over 6 delivered initiatives/)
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

test('the forecast scope can be narrowed, cleared and restored', async ({ page }) => {
  await page.goto(PLANNING)
  const view = page.locator('[data-planning-view]')
  const summary = view.locator('[data-planning-scope-summary]')
  await expect(summary).toContainText('3 of 3 open')

  // The picker stays folded by default, so there are no checkboxes until a person asks.
  await expect(view.getByRole('checkbox')).toHaveCount(0)
  await view.locator('[data-planning-scope-toggle]').click()
  const picker = view.locator('[data-planning-scope-picker]')
  await expect(picker).toBeVisible()
  const boxes = picker.getByRole('checkbox')
  await expect(boxes).toHaveCount(3)

  await boxes.first().uncheck()
  await expect(summary).toContainText('2 of 3 open')
  await expect(view.locator('[data-planning-when-scope]')).toContainText('2 open initiatives')

  await picker.getByRole('button', { name: 'Clear' }).click()
  await expect(summary).toContainText('0 of 3 open')
  await expect(view.locator('[data-planning-when-refusal]')).toContainText('No open initiatives in this scope')

  await picker.getByRole('button', { name: 'Select all' }).click()
  await expect(summary).toContainText('3 of 3 open')
  await expect(view.locator('[data-planning-when-refusal]')).toHaveCount(0)
  await picker.getByRole('button', { name: 'Done' }).click()
  await expect(picker).toHaveCount(0)
})

test('Plan shows the target timeline, target-date risk and planning gaps', async ({ page }) => {
  await page.goto(PLANNING)
  const view = page.locator('[data-planning-view]')
  await expect(view.locator('[data-panel="Target timeline"]')).toBeVisible()
  const months = view.locator('[data-planning-target-month]')
  await expect(months).toHaveCount(6)
  await expect(months.first()).toContainText('targeted')
  await expect(months.first()).toContainText('finish p85')
  const targetedCounts = await view
    .locator('[data-planning-target-demand]')
    .evaluateAll((els) => els.map((el) => Number(el.getAttribute('data-planning-target-demand'))))
  expect(targetedCounts.some((count) => count > 0)).toBe(true)
  const forecastCounts = await view
    .locator('[data-planning-forecast-finish]')
    .evaluateAll((els) => els.map((el) => Number(el.getAttribute('data-planning-forecast-finish'))))
  expect(forecastCounts.some((count) => count > 0)).toBe(true)
  await expect(view.locator('[data-planning-capacity-context]')).toContainText('open now')
  await expect(view.locator('[data-planning-unscheduled]')).toContainText('committed open')

  const risk = view.locator('[data-panel="Target-date risk"]')
  await expect(risk.locator('[data-planning-risk]')).toHaveCount(5)
  await expect(risk.locator('[data-planning-risk-count]')).not.toHaveCount(0)
  await expect(risk).toContainText('On track')

  const gaps = view.locator('[data-panel="Planning gaps"]')
  await expect(gaps).toBeVisible()
  expect(await gaps.locator('[data-planning-gap]').count()).toBeGreaterThan(0)
})

test('the category filter and delivery scope are readings on a program board', async ({ page }) => {
  await page.goto('/app?board=b-portfolio&view=planning')
  const view = page.locator('[data-planning-view]')
  await expect(view).toBeVisible()
  await expect(view.locator('[data-planning-stat="Delivered"] [data-planning-stat-value]')).toHaveText('4')

  const category = view.getByLabel('Initiative category')
  const workstream = await category.locator('option', { hasText: 'Workstream' }).getAttribute('value')
  expect(workstream).toBeTruthy()
  await category.selectOption(workstream!)
  await expect(page).toHaveURL(new RegExp('category=' + (workstream as string)))
  await expect(view.locator('[data-planning-stat="Delivered"] [data-planning-stat-value]')).toHaveText('2')
  await view.locator('[data-planning-section-tab="history"]').click()
  await expect(view.locator('[data-planning-delivered-row]')).toHaveCount(2)
  await page.reload()
  await expect(page.getByLabel('Initiative category')).toHaveValue(workstream as string)

  // Discovery work is outside delivery planning: there is no Backlog scope control and every
  // delivery initiative is read as committed open scope.
  await page.goto('/app?board=b-nova&view=planning')
  const nova = page.locator('[data-planning-view]')
  await expect(nova.locator('[data-planning-stat="In Backlog"]')).toHaveCount(0)
  await expect(nova.getByRole('checkbox')).toHaveCount(0)
  await expect(nova.locator('[data-planning-when-scope]')).toContainText('5 open initiatives')
})

test('Open initiatives shows risk rows, age by stage and commitments against deliveries', async ({ page }) => {
  await page.goto(PLANNING)
  const view = page.locator('[data-planning-view]')
  await view.locator('[data-planning-section-tab="open"]').click()
  await expect(view.locator('[data-planning-open-row]')).toHaveCount(3)
  await expect(view.locator('[data-planning-open-row][data-planning-target-date]')).toHaveCount(0)
  await expect(view.locator('[data-planning-target-date]')).toHaveCount(3)
  await expect(view.locator('[data-planning-risk-status]')).toHaveCount(3)

  const sort = view.getByLabel('Sort open initiatives')
  await sort.selectOption('risk')
  await sort.selectOption('oldest')
  await sort.selectOption('target')

  const age = view.locator('[data-planning-age-chart]')
  await expect(age).toBeVisible()
  await expect(age.locator('[data-planning-age-stage]')).toHaveCount(2)
  const ageCard = age.locator('[data-planning-age-card]').first()
  if ((await ageCard.count()) > 0) {
    for (const stage of ['committed', 'inProgress']) {
      const plot = age.locator(`[data-planning-age-plot="${stage}"]`)
      const plotBox = (await plot.boundingBox())!
      const boxes = await plot.locator('[data-planning-age-card]').evaluateAll((els) =>
        els.map((el) => {
          const box = el.getBoundingClientRect()
          return { top: box.top, bottom: box.bottom }
        }),
      )
      for (const box of boxes) {
        expect(box.top).toBeGreaterThanOrEqual(plotBox.y - 0.5)
        expect(box.bottom).toBeLessThanOrEqual(plotBox.y + plotBox.height + 0.5)
      }
    }
    const label = (await ageCard.getAttribute('aria-label')) ?? ''
    const title = label.split(' (')[0]
    await ageCard.click()
    await expect(page.locator('[data-item-panel]')).toBeVisible()
    expect(await page.locator('[data-item-panel]').getAttribute('aria-label')).toContain(title)
  }

  const net = view.locator('[data-planning-net-flow]')
  await expect(net).toBeVisible()
  await expect(net.locator('[data-planning-net]')).toHaveCount(12)
  await expect(net.locator('[data-planning-open-series]')).toBeVisible()
})

test('delivered history stays clickable and archived work stays in the sample', async ({ page }) => {
  await page.goto(PLANNING)
  const view = page.locator('[data-planning-view]')
  await view.locator('[data-planning-section-tab="history"]').click()
  await expect(view.locator('[data-planning-delivered-row]')).toHaveCount(6)
  const row = view.locator('[data-planning-delivered-row="init-hist-checkout"]')
  await expect(row).toContainText('Self-serve checkout')
  await expect(row.locator('[data-planning-delivered-date]')).toContainText(/Delivered \w+ \d+/)
  await expect(row.locator('[data-planning-delivered-span]')).toContainText(/\d+(\.\d+)?d delivery/)

  // Charts name their periods, keep their explanations on demand and keep numbers in a fold.
  await expect(view.locator('[data-planning-month]')).toHaveCount(12)
  await view.locator('[data-panel-info="Delivery throughput"]').click()
  await expect(view.locator('[data-panel-note="Delivery throughput"]')).toContainText(
    'delivered across 12 months',
  )
  await page.keyboard.press('Escape')
  await expect(view.locator('[data-planning-throughput-details] tbody tr')).toHaveCount(12)
  await view.locator('[data-planning-delivery-distribution]').waitFor()
  await view.locator('[data-planning-throughput-details] summary').click()
  await expect(view.locator('[data-planning-throughput-details] tbody tr').first()).toBeVisible()
  await view.locator('[data-planning-delivery-details] summary').click()
  await expect(view.locator('[data-planning-delivery-details] tbody tr').first()).toBeVisible()

  // Delivery time by period draws a box for periods with deliveries and keeps the median/p85 lines.
  const trend = view.locator('[data-planning-delivery-trend]')
  await expect(trend).toBeVisible()
  await expect(trend.locator('[data-planning-delivery-box]').first()).toBeVisible()
  await expect(trend.locator('[data-planning-delivery-median]')).toBeVisible()
  await expect(trend.locator('[data-planning-delivery-p85]')).toBeVisible()

  await row.locator('[data-row-title]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel).toHaveAttribute('aria-label', /Self-serve checkout/)
  await expect(panel.getByLabel('Title')).toBeDisabled()
})

test('a window with no delivered history says so instead of forecasting', async ({ page }) => {
  // Commercial has one delivered outcome, older than six months; the six-month view therefore
  // shows the empty history and refusal rather than forcing a forecast on a thin sample.
  await page.goto('/app?board=b-lob&view=planning&months=6')
  const view = page.locator('[data-planning-view]')
  await expect(view).toBeVisible()
  await view.locator('[data-planning-section-tab="history"]').click()
  await expect(view.locator('[data-planning-throughput-empty]')).toBeVisible()
  await view.locator('[data-planning-section-tab="plan"]').click()
  await expect(view.locator('[data-planning-when-refusal]')).toContainText('No initiatives delivered in this window')
  await expect(view.locator('[data-planning-capacity-refusal]')).toContainText('No initiatives delivered in this window')
  await expect(view.locator('[data-planning-when] [data-planning-when-date]')).toHaveCount(0)
})

test('a portfolio reads its strategy map, and a planning link lands there with no empty view', async ({ page }) => {
  await page.goto('/app?board=b-strategy&view=planning')
  await expect(page.locator('[data-portfolio-inspector]')).toBeVisible()
  await expect(page.locator('[data-planning-view]')).toHaveCount(0)
  await expect(page).not.toHaveURL(/view=planning/)
})
