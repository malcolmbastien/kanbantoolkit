import { expect, test } from '@playwright/test'
import { openOverviewDetails } from './support'

/**
 * A portfolio's risk reading.
 *
 * The strategy map's flows answer what serves what; the master-detail inspector's rail and
 * focused detail answer where the risk is. It is derived like every other reading, so the demo's
 * deliberately unserved objective is visible as a coverage gap, and a rail item is a way into the
 * focused detail.
 */
test('the portfolio inspector shows each objective and its coverage without a glance table', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await expect(page.locator('[data-portfolio-heatmap]')).toHaveCount(0)
  await expect(page.getByText('Portfolio at a glance')).toHaveCount(0)
  const inspector = page.locator('[data-portfolio-inspector]')
  await expect(inspector).toBeVisible()
  const rail = inspector.locator('[data-objective-rail]')
  await expect(rail.locator('[data-objective-rail-item]')).toHaveCount(3)

  // The demo leaves one objective with no initiative mapped: the focused detail names the gap
  // rather than drawing 0%, and its rail entry says No coverage.
  await rail.locator('[data-objective-rail-item="obj-reliability"]').click()
  const gap = page.locator('[data-objective-id="obj-reliability"]')
  await expect(rail.locator('[data-objective-rail-item="obj-reliability"]')).toContainText('No coverage')
  await expect(gap).toContainText('No initiative is mapped to this objective.')
  await expect(gap.locator('[data-objective-health-tile]')).toHaveCount(0)
  await expect(gap.locator('[data-objective-progress-tile]')).toHaveCount(0)
  await expect(gap.locator('[role="progressbar"]')).toHaveCount(0)

  // Choosing another rail item swaps the focused detail panel.
  await rail.locator('[data-objective-rail-item="obj-activation"]').click()
  const activation = page.locator('[data-objective-id="obj-activation"]')
  await expect(activation).toContainText('Grow activation')
  await expect(activation).toContainText('Signup completion 85%')
  await expect(activation).toContainText('Trial to paid 12%')
  await expect(activation).toContainText('Recurring revenue engine')
  await rail.locator('[data-objective-rail-item="obj-efficiency"]').click()
  await expect(activation).toHaveCount(0)
  await expect(page.locator('[data-objective-id="obj-efficiency"]')).toContainText('Reduce cost to serve')
})

test('a portfolio board omits level-of-detail controls', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await expect(page.locator('[data-portfolio-inspector]')).toBeVisible()
  const bar = page.locator('[data-board-toolbar]')
  await expect(bar).toBeVisible()
  await expect(bar.locator('[data-detail-dial]')).toHaveCount(0)
  await expect(bar.getByRole('button', { name: /^Detail:/ })).toHaveCount(0)
  await expect(page.getByRole('radiogroup', { name: 'Level of detail' })).toHaveCount(0)
})

test('an objective with a description labels it above the paragraph', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await page.getByRole('button', { name: 'Edit objectives' }).click()
  const editor = page.locator('[data-objective-id="obj-activation"]')
  await editor.getByLabel('Description of Grow activation').fill('A sentence about the outcome.')
  await page.getByRole('button', { name: 'Save', exact: true }).click()

  const detail = page.locator('[data-objective-id="obj-activation"]')
  const staticInfo = detail.locator('[data-objective-static]')
  await expect(staticInfo).toContainText('Description')
  await expect(staticInfo).toContainText('A sentence about the outcome.')
  await expect(staticInfo).toContainText('Key results')
  const description = staticInfo.getByText('Description', { exact: true })
  const paragraph = staticInfo.getByText('A sentence about the outcome.')
  const descriptionBox = (await description.boundingBox())!
  const paragraphBox = (await paragraph.boundingBox())!
  expect(paragraphBox.y).toBeGreaterThanOrEqual(descriptionBox.y + descriptionBox.height - 1)
})

test('mapped initiative rows align their columns across initiatives', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  const card = page.locator('[data-objective-id="obj-activation"]')
  await expect(card).toBeVisible()
  await card.getByRole('button', { name: 'Map an initiative' }).click()
  await page.getByLabel('Search initiatives').fill('Enterprise trust')
  await page.locator('[data-item-picker]').getByRole('option', { name: /Enterprise trust/ }).click()
  const rows = card.locator('[data-objective-initiative-list] [data-inspector-initiative]')
  await expect(rows).toHaveCount(2)
  // Each column starts at the same x in every row: the badge, title, origin, bar, percent,
  // status and avatar line up like the mock-up.
  for (const selector of [
    '[data-inspector-stage-badge]',
    '[data-card-id]',
    '[data-inspector-origin]',
    '[data-inspector-progress]',
    '[data-inspector-percent]',
    '[data-inspector-status]',
    '[data-inspector-avatar]',
  ]) {
    const xs = await rows
      .locator(selector)
      .evaluateAll((elements) => elements.map((element) => Math.round(element.getBoundingClientRect().x)))
    await expect(xs, selector).toHaveLength(2)
    expect(new Set(xs).size, `${selector} aligns across rows`).toBe(1)
  }
})

test('objective cards carry the same health, progress and reasons as the rail', async ({ page }) => {
  await page.goto('/app?board=b-strategy')

  // The top summary speaks about the focused period and always shows its temporal reading.
  const summary = page.locator('[data-portfolio-period-summary]')
  await expect(summary).toBeVisible()
  await expect(summary.locator('[data-period-summary-cap]')).toHaveCount(0)
  await expect(summary.locator('[data-period-phase]')).toHaveAttribute('data-period-phase', /^(past|active|upcoming|undated)$/)
  await expect(summary.locator('[data-period-time]')).not.toHaveText('')
  // The period's progress bar is a bounded glance bar, not a page-wide rule.
  const periodBar = (await summary.getByRole('progressbar').boundingBox())!
  expect(periodBar.width).toBeLessThan(160)
  // The period card no longer carries the objective-health dashboard; objective, key-result and
  // initiative-mapped counts stay in the glance and map below.
  await expect(summary.locator('[data-period-count]')).toHaveCount(0)
  await expect(summary).not.toContainText('Initiatives mapped')
  await expect(summary.locator('[data-period-dashboard]')).toHaveCount(0)

  // Master-detail: a uniform rail on the left and one focused detail panel on the right. Objective
  // health lives in the rail above the objective list, not over the selected detail card.
  const inspector = page.locator('[data-portfolio-inspector]')
  const rail = inspector.locator('[data-objective-rail]')
  const dashboard = rail.locator('[data-period-dashboard]')
  await expect(dashboard).toBeVisible()
  const railColumnBox = (await rail.boundingBox())!
  const dashboardBox = (await dashboard.boundingBox())!
  const detail = inspector.locator('[data-objective-detail]')
  const detailColumnBox = (await detail.boundingBox())!
  expect(Math.abs(dashboardBox.x - railColumnBox.x), 'health sits in the left rail column').toBeLessThanOrEqual(1)
  expect(dashboardBox.y).toBeGreaterThanOrEqual(railColumnBox.y - 1)
  expect(dashboardBox.x + dashboardBox.width).toBeLessThanOrEqual(detailColumnBox.x)
  // Health is four equal status tiles rather than one cell of grouped tags.
  await expect(dashboard.locator('[data-period-health-summary]')).toContainText('Objective health')
  await expect(dashboard.locator('[data-period-health-summary] [data-period-health]')).toHaveCount(4)
  for (const key of ['onTrack', 'watch', 'atRisk', 'unserved']) {
    await expect(dashboard.locator(`[data-period-health="${key}"] [data-period-health-count]`)).toHaveText(/^\d+$/)
  }
  await expect(dashboard.locator('[data-period-health="atRisk"] [data-period-health-count]')).toHaveText('2')

  const railItems = rail.locator('[data-objective-rail-item]')
  await expect(railItems).toHaveCount(3)
  const railHeights = await railItems.evaluateAll((items) =>
    items.map((item) => Math.round(item.getBoundingClientRect().height)),
  )
  expect(new Set(railHeights).size).toBe(1)
  const railActivation = rail.locator('[data-objective-rail-item="obj-activation"]')
  await expect(railActivation).toContainText('At risk')
  await expect(railActivation).toContainText('9% · 1/11 done')
  await expect(railActivation).toContainText('1 Initiative')
  await expect(railActivation.locator('[data-stage-progress]')).toBeVisible()
  await expect(railActivation.locator('[data-stage-segment]')).toHaveCount(4)
  await expect(railActivation).not.toContainText('Mapped initiatives')
  const detailPanel = inspector.locator('[data-objective-detail]')
  await expect(detailPanel).toHaveCount(1)
  const railBox = (await rail.boundingBox())!
  const detailBox = (await detailPanel.boundingBox())!
  expect(detailBox.x).toBeGreaterThanOrEqual(railBox.x + railBox.width - 1)

  // Selecting each rail item focuses its detail; the rail carries the reading and the focused
  // detail keeps no repeated warning callout.
  for (const id of ['obj-activation', 'obj-efficiency', 'obj-reliability']) {
    const item = rail.locator(`[data-objective-rail-item="${id}"]`)
    await item.click()
    await expect(item).toHaveAttribute('aria-pressed', 'true')
    const detail = page.locator(`[data-objective-id="${id}"]`)
    await expect(detail).toHaveCount(1)
    await expect(detail.locator('[data-objective-health-callout]')).toHaveCount(0)
  }

  // At risk is named on the selected objective's detail card, with the work and rule behind it.
  await rail.locator('[data-objective-rail-item="obj-activation"]').click()
  const activationCard = page.locator('[data-objective-id="obj-activation"]')
  // Portfolio cards carry no top accent cap; their border stays a uniform 1px hairline.
  await expect(activationCard.locator('[data-objective-cap]')).toHaveCount(0)
  const cardEdges = await activationCard.evaluate((element) => {
    const style = getComputedStyle(element)
    return { left: style.borderLeftWidth, top: style.borderTopWidth }
  })
  expect(cardEdges.left).toBe(cardEdges.top)
  // No Health tile, warning callout or detailed Progress card is drawn in the focused detail.
  await expect(activationCard.locator('[data-objective-health-tile]')).toHaveCount(0)
  await expect(activationCard.locator('[data-objective-progress-tile]')).toHaveCount(0)
  await expect(activationCard.locator('[data-objective-progress-card]')).toHaveCount(0)
  await expect(activationCard.locator('[data-objective-health-callout]')).toHaveCount(0)
  await expect(activationCard.locator('[data-objective-warning]')).toHaveCount(0)

  // Static objective information leads the focused detail, then the mapped initiatives.
  const staticInfo = activationCard.locator('[data-objective-static]')
  await expect(staticInfo).toBeVisible()
  await expect(staticInfo).toContainText('Signup completion 85%')
  await expect(staticInfo).toContainText('Trial to paid 12%')
  const initiatives = activationCard.locator('[data-objective-initiatives]')
  await expect(initiatives).toBeVisible()
  const staticBox = (await staticInfo.boundingBox())!
  const initiativesBox = (await initiatives.boundingBox())!
  expect(initiativesBox.y).toBeGreaterThanOrEqual(staticBox.y + staticBox.height - 1)
  await expect(initiatives).toContainText('Mapped initiatives (1)')
  await expect(initiatives).not.toContainText('Click any row')
  await expect(initiatives.locator('[data-objective-connect]')).toHaveCount(1)
  // One row per initiative, not status-grouped sections; each row carries its own stage badge,
  // origin, progress, derived status and assignee face.
  const list = activationCard.locator('[data-objective-initiative-list]')
  await expect(list.locator('[data-inspector-stage]')).toHaveCount(0)
  const initiativeRow = list.locator('[data-inspector-initiative="init-revenue"]')
  await expect(initiativeRow).toHaveAttribute('data-inspector-initiative-stage', 'inProgress')
  await expect(initiativeRow).toContainText('In Progress')
  await expect(initiativeRow.locator('[data-inspector-stage-badge]')).toHaveCSS('white-space', 'nowrap')
  await expect(initiativeRow).toContainText('Recurring revenue engine')
  await expect(initiativeRow).toContainText('Digital line of business')
  await expect(initiativeRow).toContainText(/\d+%/)
  await expect(initiativeRow).toContainText(/\d+ warnings?/)
  await expect(initiativeRow.getByRole('progressbar', { name: /Recurring revenue engine work progress/ })).toHaveAttribute(
    'aria-valuenow',
    /\d+/,
  )
  await expect(initiativeRow.locator('[data-card-id="init-revenue"]')).toBeVisible()
  // Clicking the row reveals the rolled-up issue detail, band origin and plain-English findings.
  await initiativeRow.getByText(/\d+ warnings?/).click()
  const rollup = initiativeRow.locator('[data-inspector-rollup]')
  await expect(rollup).toBeVisible()
  await expect(rollup).toContainText('Work below with warnings')
  await expect(rollup).not.toContainText('Issues with warnings')
  await expect(rollup).not.toContainText('Issue rollup')
  await expect(rollup).not.toContainText('1 of 11 done')
  // The rollup does not repeat the initiative's own board origin; issue rows keep theirs.
  await expect(rollup).not.toContainText('Digital line of business')
  await expect(rollup).not.toContainText('Program')
  // Findings name the specific issues with warnings and offer a direct link to each one's board.
  const blockedIssue = rollup.locator('[data-inspector-issue="st-coupon-retire"]')
  await expect(blockedIssue).toContainText('Retire the legacy coupon service')
  await expect(blockedIssue).toContainText('Blocked')
  await expect(blockedIssue.locator('[data-open-in-board="st-coupon-retire"]')).toContainText('Retire the legacy coupon service')
  await expect(rollup.locator('[data-inspector-issue="st-pricing-cache"]')).toContainText('Cache the pricing catalogue')
  await expect(rollup.locator('[data-inspector-issue="st-invoice-numbering"]')).toContainText('Migrate invoice numbering')
  await expect(rollup.locator('[data-inspector-issue="st-pricing-experiment"]')).toContainText(
    'Split the pricing experiment framework',
  )
  await expect(rollup.locator('[data-inspector-issue-list]')).not.toContainText('1 card')
  // The row count names the warning findings the expanded rollup shows: each specific issue plus
  // each general finding.
  const ownWarnings = await rollup.locator('[data-inspector-own-risks] > li').count()
  const issueWarnings = await rollup.locator('[data-inspector-issue]').count()
  const generalWarnings = await rollup.locator('[data-inspector-general-risks] > li').count()
  await expect(initiativeRow).toContainText(`${ownWarnings + issueWarnings + generalWarnings} warnings`)
  // Findings about the whole subtree keep their summary line under a normal-case heading.
  const overall = rollup.locator('[data-inspector-general-section]')
  await expect(overall).toContainText('General warnings')
  await expect(overall.getByText('General warnings')).toHaveCSS('text-transform', 'none')
  await expect(rollup).not.toContainText('Overall work below')
  await expect(rollup.locator('[data-inspector-general-risks]')).toContainText(/Stale/)
  await initiativeRow.getByRole('button', { name: /Collapse warnings for Recurring revenue engine/ }).click()
  await expect(rollup).toHaveCount(0)

  // An objective nothing serves says No coverage on its rail item and draws no reading tiles or
  // empty progress bar in its focused detail.
  await rail.locator('[data-objective-rail-item="obj-reliability"]').click()
  const reliability = page.locator('[data-objective-id="obj-reliability"]')
  await expect(rail.locator('[data-objective-rail-item="obj-reliability"]')).toContainText('No coverage')
  await expect(reliability).toContainText('No initiative is mapped to this objective.')
  await expect(reliability.locator('[data-objective-health-tile]')).toHaveCount(0)
  await expect(reliability.locator('[data-objective-progress-card]')).toHaveCount(0)
  await expect(reliability.locator('[data-objective-progress-tile]')).toHaveCount(0)
  await expect(reliability.locator('[role="progressbar"]')).toHaveCount(0)
})

test('portfolio typography steps down from the detail title to meta labels', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  const detail = page.locator('[data-objective-id="obj-activation"]')
  await expect(detail).toBeVisible()
  const title = detail.locator('[data-objective-detail-title]')
  await expect(title).toHaveCSS('font-size', '18px')
  await expect(title).toHaveCSS('font-weight', '700')

  const railTitle = page.locator('[data-objective-rail-item="obj-activation"] [data-objective-rail-title]')
  await expect(railTitle).toHaveCSS('font-size', '15px')
  await expect(railTitle).toHaveCSS('font-weight', '700')

  const mappedTitle = detail.locator('[data-objective-initiative-list] [data-card-id="init-revenue"]')
  await expect(mappedTitle).toHaveCSS('font-size', '13px')
  await expect(mappedTitle).toHaveCSS('font-weight', '700')

  // Prose is a step lighter than titles but still medium weight at body size.
  const keyResult = detail.locator('[data-objective-static] ul li').first()
  await expect(keyResult).toHaveCSS('font-size', '13px')
  await expect(keyResult).toHaveCSS('font-weight', '500')
  await expect(detail.locator('[data-objective-static] .text-micro').first()).toHaveCSS('font-weight', '700')
})

test('issues with warnings align their columns and read as compact rows', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  const row = page.locator('[data-inspector-initiative="init-revenue"]')
  await row.getByRole('button', { name: /Expand warnings for Recurring revenue engine/ }).click()
  const issues = row.locator('[data-inspector-issue]')
  await expect(issues.first()).toBeVisible()
  expect(await issues.count()).toBeGreaterThan(1)

  // The warning chips always occupy the same first column, so every issue title starts at the
  // same x no matter how many warnings it carries.
  const titleLefts = await issues
    .locator('[data-card-id]')
    .evaluateAll((elements) => elements.map((element) => Math.round(element.getBoundingClientRect().left)))
  expect(new Set(titleLefts).size, 'issue titles share a left edge').toBe(1)
  const warningLefts = await issues
    .evaluateAll((elements) =>
      elements.map((element) => {
        const chip = element.querySelector('[data-inspector-issue-warning]')
        return chip ? Math.round(chip.getBoundingClientRect().left) : -1
      }),
    )
  expect(new Set(warningLefts).size, 'warning chips share a left edge').toBe(1)

  // A shared issue board is named once in the section heading, not repeated on every row.
  const sectionOrigin = row.locator('[data-inspector-issue-section-origin]')
  await expect(sectionOrigin).toHaveCount(1)
  await expect(sectionOrigin).toContainText('Team Atlas')
  await expect(issues.locator('[data-inspector-issue-origin]')).toHaveCount(0)
  // Each issue title is the link to its board; no separate Open in board action sits beside it.
  const links = issues.locator('[data-open-in-board]')
  await expect(links).toHaveCount(await issues.count())
  await expect(issues.getByRole('button', { name: /Open in board/ })).toHaveCount(0)

  // Rows stay one compact line rather than stretching to the old 28px pitch.
  const heights = await issues.evaluateAll((elements) => elements.map((element) => Math.round(element.getBoundingClientRect().height)))
  expect(Math.max(...heights), 'warning issue rows stay compact').toBeLessThanOrEqual(22)

  // Wider glyph metrics on another runner must not wrap the warning column onto a second line.
  await page.addStyleTag({ content: '[data-inspector-issue] * { letter-spacing: 0.08em; word-spacing: 0.12em; }' })
  const stressed = await issues.evaluateAll((elements) => elements.map((element) => Math.round(element.getBoundingClientRect().height)))
  expect(Math.max(...stressed), 'warning issue rows tolerate wider font metrics').toBeLessThanOrEqual(22)
})

test('a warning section omits the board when it matches the mapped initiative', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await page.waitForFunction(() => Boolean(localStorage.getItem('kanbantoolkit-state-v3')))
  await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const stored = JSON.parse(localStorage.getItem(key)!) as {
      state: { edges: Array<{ id: string; kind: string; from: string; to: string }> }
    }
    stored.state.edges.push({ id: 'e-test-billing-map', kind: 'attribution', from: 'obj-activation', to: 'init-billing' })
    localStorage.setItem(key, JSON.stringify(stored))
  })
  await page.reload()
  const row = page.locator('[data-objective-id="obj-activation"] [data-inspector-initiative="init-billing"]')
  await expect(row).toBeVisible()
  await expect(row.locator('[data-inspector-origin]')).toContainText('Team Atlas')
  await row.getByRole('button', { name: /Expand warnings for Billing migration/ }).click()
  const issues = row.locator('[data-inspector-issue]')
  await expect(issues.first()).toBeVisible()
  await expect(row.locator('[data-inspector-issue-section-origin]')).toHaveCount(0)
  await expect(issues.locator('[data-inspector-issue-origin]')).toHaveCount(0)
  await expect(issues.first().locator('[data-card-id][data-open-in-board]')).toBeVisible()
})

test('rolled-up issue titles open the issue on its origin board', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  const row = page.locator('[data-inspector-initiative="init-revenue"]')
  await row.getByRole('button', { name: /Expand warnings for Recurring revenue engine/ }).click()
  const issue = row.locator('[data-inspector-issue="st-coupon-retire"]')
  const link = issue.locator('[data-card-id="st-coupon-retire"]')
  await expect(link).toContainText('Retire the legacy coupon service')
  const issueTitle = link.locator('span')
  await expect(issueTitle).toBeVisible()
  expect(await issueTitle.evaluate((el) => el.scrollWidth > el.clientWidth + 1), 'issue title is not clipped').toBe(false)
  await link.click()
  await expect(page).toHaveURL(/board=b-atlas/)
  await expect(page.locator('[data-portfolio-inspector]')).toHaveCount(0)
  const issuePanel = page.locator('[data-item-panel]')
  await expect(issuePanel).toBeVisible()
  await expect(issuePanel.getByLabel('Title')).toHaveValue('Retire the legacy coupon service')
})

test('the period summary shows time left now and marks past, active and upcoming periods', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await expect(page.locator('[data-portfolio-inspector]')).toBeVisible()
  await page.waitForFunction(() => Boolean(localStorage.getItem('kanbantoolkit-state-v3')))

  const iso = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)
  const periods = [
    { id: 'p-past-probe', name: 'Past quarter', start: iso(-30), end: iso(-2) },
    { id: 'p-active-probe', name: 'Active quarter', start: iso(-5), end: iso(5) },
    { id: 'p-next-probe', name: 'Next quarter', start: iso(2), end: iso(20) },
  ]
  await page.evaluate((periods) => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) throw new Error('The workspace did not seed.')
    const stored = JSON.parse(raw) as {
      state?: {
        periods?: Array<{ id: string; name: string; start?: string; end?: string }>
        objectives?: Array<{ id: string; periodId: string }>
      }
    }
    if (!stored.state) throw new Error('The workspace has no state.')
    stored.state.periods = periods
    const mapping: Record<string, string> = {
      'obj-activation': 'p-active-probe',
      'obj-efficiency': 'p-past-probe',
      'obj-reliability': 'p-next-probe',
    }
    stored.state.objectives = (stored.state.objectives ?? []).map((objective) => ({
      ...objective,
      periodId: mapping[objective.id] ?? objective.periodId,
    }))
    localStorage.setItem(key, JSON.stringify(stored))
  }, periods)

  await page.reload()
  const summary = page.locator('[data-portfolio-period-summary]')
  await expect(summary).toBeVisible()
  await expect(summary).toContainText('Current period')
  await expect(summary).toContainText('Active quarter')
  await expect(summary.locator('[data-period-phase="active"]')).toHaveText('Active')
  await expect(summary.locator('[data-period-time]')).toContainText(/\d+ days? left|Ends today/)
  const dashboard = page.locator('[data-period-dashboard]')
  await expect(summary.locator('[data-period-count]')).toHaveCount(0)
  await expect(dashboard.locator('[data-period-health="atRisk"] [data-period-health-count]')).toHaveText('1')

  // The selected period is the only objective set the inspector shows. The focus label sits
  // above the picker and shares its left edge instead of reserving a gap beside it.
  const picker = summary.locator('[data-period-picker]')
  const pickerBox = (await picker.boundingBox())!
  const focusLabelBox = (await summary.locator('[data-period-focus-label]').boundingBox())!
  expect(focusLabelBox.y + focusLabelBox.height).toBeLessThanOrEqual(pickerBox.y + 1)
  expect(Math.abs(focusLabelBox.x - pickerBox.x)).toBeLessThanOrEqual(1)
  const pickerX = Math.round(pickerBox.x)
  await expect(page.locator('[data-objective-rail-item]')).toHaveCount(1)
  await expect(page.locator('[data-objective-rail-item="obj-activation"]')).toBeVisible()
  await expect(page.locator('[data-objective-id]')).toHaveCount(1)
  await expect(page.locator('[data-objective-id="obj-activation"]')).toBeVisible()

  const pickPeriod = async (name: string) => {
    await picker.click()
    await page
      .locator('[data-period-picker-panel] [data-period-option]')
      .filter({ hasText: name })
      .click()
    await expect(picker.locator('[data-period-picker-name]')).toHaveText(name)
  }

  await pickPeriod('Past quarter')
  expect(Math.round((await picker.boundingBox())!.x), 'the picker keeps its x position').toBe(pickerX)
  await expect(summary.locator('[data-period-phase="past"]')).toHaveText('Past')
  await expect(summary.locator('[data-period-time]')).toContainText(/Ended \d+ days ago/)
  await expect(page.locator('[data-objective-rail-item]')).toHaveCount(1)
  await expect(page.locator('[data-objective-rail-item="obj-efficiency"]')).toBeVisible()
  await expect(page.locator('[data-objective-id="obj-efficiency"]')).toBeVisible()

  await pickPeriod('Next quarter')
  expect(Math.round((await picker.boundingBox())!.x), 'the picker keeps its x position').toBe(pickerX)
  await expect(summary.locator('[data-period-phase="upcoming"]')).toHaveText('Upcoming')
  await expect(summary.locator('[data-period-time]')).toContainText(/Starts in \d+ days|Starts tomorrow/)
  await expect(page.locator('[data-objective-rail-item]')).toHaveCount(1)
  await expect(page.locator('[data-objective-rail-item="obj-reliability"]')).toBeVisible()
  await expect(page.locator('[data-objective-id="obj-reliability"]')).toBeVisible()
})

test('a portfolio maps eligible initiatives directly and explains nested candidates', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await page.locator('[data-objective-rail-item="obj-reliability"]').click()
  const group = page.locator('[data-objective-id="obj-reliability"]')
  await expect(group).toContainText('No initiative is mapped to this objective.')

  // The portfolio edits objective attribution only: the decomposition edges are the same before
  // and after every mapping act.
  await page.waitForFunction(() => Boolean(localStorage.getItem('kanbantoolkit-state-v3')))
  const decompositionEdges = () =>
    page.evaluate(() => {
      const raw = localStorage.getItem('kanbantoolkit-state-v3')
      if (!raw) return []
      const stored = JSON.parse(raw) as {
        state?: { edges?: Array<{ kind: string; from: string; to: string }> }
      }
      return (stored.state?.edges ?? [])
        .filter((edge) => edge.kind === 'decomposition')
        .map((edge) => `${edge.from}>${edge.to}`)
        .sort()
    })
  const parentsBefore = await decompositionEdges()
  expect(parentsBefore.length).toBeGreaterThan(0)

  await group.getByRole('button', { name: 'Map an initiative' }).click()
  const picker = page.locator('[data-item-picker]')
  await expect(picker.locator('[data-item-picker-note]')).toContainText('Nested initiatives inherit')

  // A nested initiative is found by search but explained and disabled rather than silently absent.
  await page.getByLabel('Search initiatives').fill('Identity platform')
  const nested = picker.locator('[data-item-picker-unavailable="init-identity"]')
  await expect(nested).toBeVisible()
  await expect(nested).toContainText('Nested under Enterprise trust — map Enterprise trust instead')
  await expect(nested).toHaveAttribute('aria-disabled', 'true')

  // Its top-level root is eligible and maps directly from the portfolio.
  await page.getByLabel('Search initiatives').fill('Enterprise trust')
  await picker.getByRole('option', { name: /Enterprise trust/ }).click()
  await expect(group).toContainText('Mapped initiatives (1)')
  await expect(group.locator('[data-card-id="init-trust"]')).toBeVisible()
  await expect(group).not.toContainText('No initiative is mapped to this objective.')
  expect(await decompositionEdges()).toEqual(parentsBefore)

  // The same initiative is now disabled in the picker with the reason it cannot be chosen again.
  await group.getByRole('button', { name: 'Map an initiative' }).click()
  await page.getByLabel('Search initiatives').fill('Enterprise trust')
  const already = picker.locator('[data-item-picker-unavailable="init-trust"]')
  await expect(already).toContainText('Already mapped to this objective')
  await expect(already).toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('Escape')
  await expect(picker).toHaveCount(0)

  await page.reload()
  await page.locator('[data-objective-rail-item="obj-reliability"]').click()
  const reloaded = page.locator('[data-objective-id="obj-reliability"]')
  await expect(reloaded).toContainText('Mapped initiatives (1)')
  await expect(reloaded.locator('[data-card-id="init-trust"]')).toBeVisible()
  expect(await decompositionEdges()).toEqual(parentsBefore)

  // The connected work is read in the objective's flow below, not repeated as a pill list beside
  // the picker; there are no little unmap buttons either. Its sidebar Parent selector changes or
  // clears the objective, and no parent relationship is touched.
  await expect(reloaded.locator('[data-objective-mapped]')).toHaveCount(0)
  await expect(reloaded.locator('[data-objective-connect]')).toHaveCount(1)
  await expect(reloaded.getByRole('button', { name: /^Remove / })).toHaveCount(0)
  // The portfolio board opens no card drawer; the initiative's board origin is the way to its
  // own board, where its Parent selector can clear the objective.
  await reloaded.locator('[data-open-in-board="init-trust"]').click()
  await expect(page).toHaveURL(/board=b-portfolio/)
  await expect(page.locator('[data-portfolio-inspector]')).toHaveCount(0)
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Enterprise trust')
  await openOverviewDetails(panel)
  const parent = panel.locator('[data-parent-picker]')
  await expect(parent).toHaveAccessibleName(/^Parent: Improve reliability/)
  await parent.click()
  await page.getByRole('listbox', { name: 'Choose a parent' }).locator('[data-parent-option="none"]').click()
  await expect(parent).toHaveAccessibleName('Choose a parent')
  await panel.getByRole('button', { name: 'Close' }).click()

  await page.goto('/app?board=b-strategy')
  await page.locator('[data-objective-rail-item="obj-reliability"]').click()
  await expect(page.locator('[data-objective-id="obj-reliability"]')).toContainText('No initiative is mapped to this objective.')
  expect(await decompositionEdges()).toEqual(parentsBefore)
})

test('an initiative on a team board links to a portfolio objective', async ({ page }) => {
  // A team's own outcome: a root initiative, so it can serve an objective. Nothing about it is
  // placed on the portfolio — the link names the outcome, it does not move the work.
  await page.goto('/app?board=b-atlas')
  await page.getByRole('button', { name: 'Initiative', exact: true }).click()
  await expect(page.getByText('New initiative').first()).toBeVisible()

  await page.goto('/app?board=b-strategy')
  const group = page.locator('[data-objective-group="Grow activation"]')
  await expect(group).toBeVisible()
  // The picker is a compact trigger and a searchable panel on the objective itself, not a select
  // the width of the page and not hidden behind Edit objectives.
  await group.getByRole('button', { name: 'Map an initiative' }).click()
  await page.getByLabel('Search initiatives').fill('Team Atlas')
  const option = page.getByRole('option', { name: /New initiative/ })
  // The board names where the work lives, because it is not this one.
  await expect(option).toContainText('Team Atlas')
  await option.click()

  // It is counted and drawn in the objective's flow, without a second mapped-initiative list
  // beside the picker and without being on the portfolio board itself.
  await expect(group.getByText('Mapped initiatives (2)')).toBeVisible()
  await expect(group.locator('[data-objective-mapped]')).toHaveCount(0)
  await expect(group.locator('[data-card-id]').filter({ hasText: 'New initiative' }).first()).toBeVisible()

  // A quiet initiative has nothing to expand: no chevron, no rollup and no filler message.
  const quiet = group.locator('[data-inspector-initiative]').filter({ hasText: 'New initiative' })
  await expect(quiet.getByRole('button', { name: /warnings? for/i })).toHaveCount(0)
  await expect(quiet).not.toContainText('No issues with warnings')
  await quiet.click()
  await expect(quiet.locator('[data-inspector-rollup]')).toHaveCount(0)
})

test('initiative-owned warnings read separately from connected issue warnings', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await page.waitForFunction(() => Boolean(localStorage.getItem('kanbantoolkit-state-v3')))
  await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) throw new Error('The workspace did not seed.')
    const stored = JSON.parse(raw) as { state?: { items?: Array<{ id: string; dueDate?: string }> } }
    const item = stored.state?.items?.find((entry) => entry.id === 'init-revenue')
    if (!item) throw new Error('The mapped initiative is missing.')
    item.dueDate = '2020-01-01'
    localStorage.setItem(key, JSON.stringify(stored))
  })
  await page.reload()
  const row = page.locator('[data-inspector-initiative="init-revenue"]')
  await row.getByRole('button', { name: /Expand warnings for Recurring revenue engine/ }).click()
  const rollup = row.locator('[data-inspector-rollup]')
  const own = rollup.locator('[data-inspector-own-warnings]')
  const issues = rollup.locator('[data-inspector-issue-section]')
  await expect(own).toBeVisible()
  await expect(own).toContainText('Initiative warnings')
  await expect(own.locator('[data-inspector-own-warning="ownOverdue"]')).toContainText('Overdue')
  await expect(issues).toBeVisible()
  await expect(issues).toContainText('Work below with warnings')
  const ownBox = (await own.boundingBox())!
  const issuesBox = (await issues.boundingBox())!
  expect(ownBox.y + ownBox.height).toBeLessThanOrEqual(issuesBox.y + 1)
  // The initiative's own warning is not repeated as a connected-card issue row.
  await expect(rollup.locator('[data-inspector-issue-list] [data-inspector-issue-warning="ownOverdue"]')).toHaveCount(0)
})

test('an objective on a program initiative’s lineage opens its portfolio board', async ({ page }) => {
  await page.goto('/app?board=b-lob')
  const card = page.locator('[data-workflow="initiatives"] [data-card-id="init-revenue"]')
  await expect(card).toBeVisible()
  await card.click()
  const panel = page.locator('[data-item-panel]')
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()

  // The row names where it goes and is a way in from a board that does not hold objectives.
  const objective = panel.locator('[data-lineage-objective="obj-activation"]')
  await expect(objective).toBeEnabled()
  await expect(objective).toContainText('Grow activation')
  await expect(objective).toContainText('Company Strategy')
  await objective.click()

  await expect(page).toHaveURL(/board=b-strategy/)
  await expect(panel).toHaveCount(0)
  await expect(page.locator('#objective-obj-activation')).toBeInViewport()
})

test('a portfolio does not put connections doors on its cards', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await expect(page.locator('[data-card-id]').first()).toBeVisible()
  await expect(page.locator('[data-open-connections]')).toHaveCount(0)
})

test('a portfolio offers no Connections button and opens no card drawer', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await expect(page.locator('[data-board-toolbar]').getByRole('button', { name: 'Connections', exact: true })).toHaveCount(0)

  const row = page.locator('[data-inspector-initiative="init-revenue"]')
  await row.locator('[data-card-id="init-revenue"]').click()
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  await expect(page).toHaveURL(/board=b-strategy/)
  await expect(row.locator('[data-inspector-rollup]')).toBeVisible()
  await expect(page.locator('[data-item-connections]')).toHaveCount(0)

  // The mapped initiative's board origin is the way to its own board if the reader wants it.
  await expect(row.locator('[data-open-in-board="init-revenue"]')).toBeVisible()
  await row.locator('[data-open-in-board="init-revenue"]').click()
  await expect(page).toHaveURL(/board=b-lob/)
  await expect(page.locator('[data-portfolio-inspector]')).toHaveCount(0)
  const opened = page.locator('[data-item-panel]')
  await expect(opened).toBeVisible()
  await expect(opened.getByLabel('Title')).toHaveValue('Recurring revenue engine')

  // Even a URL naming an item keeps the portfolio board free of the card drawer.
  await page.goto('/app?board=b-strategy&item=init-revenue')
  await expect(page.locator('[data-portfolio-inspector]')).toBeVisible()
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
})

test('a portfolio draws no connection strings between the initiatives it renders', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await expect(page.locator('[data-card-id="init-revenue"]')).toBeVisible()

  // Give two root outcomes a dependency. Neither card is placed on the portfolio — both are
  // drawn in its strategy map — but the portfolio still never offers or draws the lens.
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: { links?: Array<{ id: string; from: string; to: string }> }
    }
    const links = parsed.state?.links
    if (!links) return false
    links.push({ id: 'lnk-portfolio-check', from: 'init-revenue', to: 'init-margin' })
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)

  await page.reload()
  await expect(page.locator('[data-card-id="init-revenue"]')).toBeVisible()
  await expect(page.locator('[data-connections-toggle]')).toHaveCount(0)
  await expect(page.locator('[data-connection-kind]')).toHaveCount(0)
})

test('a portfolio board offers only General settings and no linked workflows', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const dialog = page.locator('[data-board-settings]')
  await expect(dialog).toBeVisible()

  // A portfolio links no workflows: its settings are its identity alone.
  await expect(dialog.getByRole('tab')).toHaveText(['General'])
  await expect(dialog.getByRole('tab', { name: 'Boards', exact: true })).toHaveCount(0)
  await expect(dialog.getByText('Linked workflows', { exact: true })).toHaveCount(0)

  // A portfolio reads work rather than holding it: it has no cards columns of its own, carries no
  // card vocabulary, and has no design for a template to keep.
  for (const section of ['Card types', 'Initiative kinds', 'Tags', 'WIP limit enforcement', 'Template']) {
    await expect(dialog.getByText(section, { exact: true })).toHaveCount(0)
  }
  await expect(dialog.getByText('New cards land in')).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: /Save as template/ })).toHaveCount(0)

  // What it keeps: the board's own identity.
  await expect(dialog.getByLabel('Title')).toHaveValue('Company Strategy')
})

test('a portfolio card menu does not offer the hierarchy edit', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  const card = page.locator('[data-objective-group="Grow activation"] [data-card-id]').first()
  await expect(card).toBeVisible()
  await card.click({ button: 'right' })
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  await expect(menu).toBeVisible()
  await expect(menu.getByText('Set parent…')).toHaveCount(0)
})

test('the portfolio Search page reads objectives, key results and periods instead of cards', async ({ page }) => {
  await page.goto('/app?board=b-strategy&view=search')
  const view = page.locator('[data-portfolio-search]')
  await expect(view).toBeVisible()
  await expect(page.locator('[data-board-search]')).toHaveCount(1)
  await expect(view.locator('#board-search-filters')).toHaveCount(0)
  await expect(view.getByRole('button', { name: /Filter by type/i })).toHaveCount(0)

  const table = view.getByRole('table', { name: /Objectives on Company Strategy/ })
  await expect(table).toBeVisible()
  await expect(table.getByRole('columnheader')).toHaveText([
    'Objective',
    'Key results',
    'Period',
    'Progress',
    'Health',
    'Initiatives',
  ])
  await expect(view.locator('[data-portfolio-search-row]')).toHaveCount(3)

  const activation = view.locator('[data-portfolio-search-row="obj-activation"]')
  await expect(activation).toContainText('Grow activation')
  await expect(activation).toContainText('Signup completion 85%')
  await expect(activation).toContainText('Trial to paid 12%')
  await expect(activation).toContainText('FY26 Q4')
  await expect(activation).toContainText('At risk')
  await expect(activation).toContainText('1 initiative')

  const input = view.locator('[data-portfolio-search-input]')
  await input.fill('Trial to paid')
  await expect(view.locator('[data-portfolio-search-row]')).toHaveCount(1)
  await expect(view.locator('[data-portfolio-search-summary]')).toContainText('1 result for “Trial to paid”')
  await expect(activation.locator('[data-portfolio-search-match-text]')).toContainText('Key result')

  await input.fill('Recurring revenue engine')
  await expect(view.locator('[data-portfolio-search-row="obj-activation"]')).toHaveCount(1)
  await expect(view.locator('[data-portfolio-search-match-text]')).toContainText('Initiative')

  await input.fill('FY26 Q4')
  await expect(view.locator('[data-portfolio-search-summary]')).toContainText('3 results for “FY26 Q4”')
  await expect(view.locator('[data-portfolio-search-row]')).toHaveCount(3)

  await view.getByRole('button', { name: 'Clear filters' }).click()
  await expect(input).toHaveValue('')
  const health = view.getByRole('group', { name: 'Health' })
  await health.getByRole('button', { name: /No coverage/ }).click()
  await expect(view.locator('[data-portfolio-search-row]')).toHaveCount(1)
  await expect(view.locator('[data-portfolio-search-row="obj-reliability"]')).toBeVisible()
  await expect(view.locator('[data-portfolio-search-row="obj-activation"]')).toHaveCount(0)

  // A result returns to the board with that objective focused and selected in the rail.
  await view.locator('[data-portfolio-search-row="obj-reliability"] [data-portfolio-search-open]').click()
  await expect(page).toHaveURL(/\/app\?board=b-strategy$/)
  await expect(page.locator('[data-portfolio-inspector]')).toBeVisible()
  await expect(page.locator('[data-objective-rail-item="obj-reliability"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-objective-id="obj-reliability"]')).toBeVisible()
})


test('objective static information adapts to description and key result presence', async ({ page }) => {
  const longDescription =
    'Increase self-serve activation by streamlining first-run onboarding, reducing friction in workspace setup, and guiding trial users to their first completed workflow within 48 hours of signup. Key focus areas this quarter include automated trial nudges, sample workspaces, and faster billing handoff.'
  await page.goto('/app?board=b-strategy')
  await expect(page.locator('[data-portfolio-inspector]')).toBeVisible()

  // Neither present: no static cards at all, and mapped initiatives remain.
  await page.locator('[data-objective-rail-item="obj-reliability"]').click()
  const reliability = page.locator('[data-objective-id="obj-reliability"]')
  await expect(reliability.locator('[data-objective-static]')).toHaveCount(0)
  await expect(reliability.locator('[data-objective-initiatives]')).toBeVisible()

  await page.evaluate(
    ({ key, long }: { key: string; long: string }) => {
      const stored = JSON.parse(localStorage.getItem(key)!) as {
        state: {
          objectives: Array<{ id: string; description?: string }>
          keyResults: Array<{ id: string; objectiveId: string; title: string }>
        }
      }
      stored.state.objectives.find((entry) => entry.id === 'obj-activation')!.description = long
      stored.state.objectives.find((entry) => entry.id === 'obj-reliability')!.description = long
      stored.state.keyResults.push({
        id: 'kr-infra',
        objectiveId: 'obj-efficiency',
        title: 'Infra spend / ARR < 8%',
      })
      localStorage.setItem(key, JSON.stringify(stored))
    },
    { key: 'kanbantoolkit-state-v3', long: longDescription },
  )
  await page.reload()
  await expect(page.locator('[data-portfolio-inspector]')).toBeVisible()

  // Both present: description and key results sit side by side, at the same height.
  await page.locator('[data-objective-rail-item="obj-activation"]').click()
  const activation = page.locator('[data-objective-id="obj-activation"]')
  const staticBoth = activation.locator('[data-objective-static]')
  const descriptionCard = staticBoth.locator('[data-objective-description-card]')
  const keyResultsCard = staticBoth.locator('[data-objective-key-results]')
  await expect(descriptionCard).toBeVisible()
  await expect(keyResultsCard).toBeVisible()
  const [descriptionBox, keyResultsBox] = await Promise.all([
    descriptionCard.boundingBox(),
    keyResultsCard.boundingBox(),
  ])
  expect(descriptionBox!.x + descriptionBox!.width).toBeLessThanOrEqual(keyResultsBox!.x)
  expect(Math.abs(descriptionBox!.y - keyResultsBox!.y), 'cards share a top edge').toBeLessThanOrEqual(1)
  expect(Math.abs(descriptionBox!.height - keyResultsBox!.height), 'cards share a row height').toBeLessThanOrEqual(1)
  await expect(keyResultsCard.locator('[data-objective-static]')).toHaveCount(0)
  await expect(keyResultsCard).toContainText('Key results')
  await expect(keyResultsCard).not.toContainText('Key results (2)')
  await expect(keyResultsCard.locator('[data-key-results-targets]')).toHaveCount(0)
  await expect(keyResultsCard).not.toContainText('Q4 targets')
  const activationKrs = keyResultsCard.locator('[data-key-result]')
  await expect(activationKrs).toHaveCount(2)
  await expect(activationKrs.first().locator('[data-key-result-target]')).toHaveText('85%')
  await expect(activationKrs.nth(1).locator('[data-key-result-target]')).toHaveText('12%')
  const stacked = await activationKrs.evaluateAll((elements) =>
    elements.map((element) => Math.round(element.getBoundingClientRect().top)),
  )
  expect(stacked[1]).toBeGreaterThan(stacked[0])
  const toggle = descriptionCard.locator('[data-description-toggle]')
  await expect(toggle).toContainText('Show more')
  await toggle.click()
  await expect(toggle).toContainText('Show less')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')

  // Description only: the card spans the full static width and keeps its toggle.
  await page.locator('[data-objective-rail-item="obj-reliability"]').click()
  const statOnly = page.locator('[data-objective-id="obj-reliability"] [data-objective-static]')
  await expect(statOnly.locator('[data-objective-key-results]')).toHaveCount(0)
  const onlyDescriptionBox = (await statOnly.locator('[data-objective-description-card]').boundingBox())!
  const statOnlyBox = (await statOnly.boundingBox())!
  expect(Math.abs(onlyDescriptionBox.width - statOnlyBox.width)).toBeLessThanOrEqual(1)

  // Key results only: the card spans the full width and tiles its three statements horizontally.
  await page.locator('[data-objective-rail-item="obj-efficiency"]').click()
  const efficiency = page.locator('[data-objective-id="obj-efficiency"]')
  const krOnly = efficiency.locator('[data-objective-static]')
  await expect(krOnly.locator('[data-objective-description-card]')).toHaveCount(0)
  const krCard = krOnly.locator('[data-objective-key-results]')
  const krCardBox = (await krCard.boundingBox())!
  const krStaticBox = (await krOnly.boundingBox())!
  expect(Math.abs(krCardBox.width - krStaticBox.width)).toBeLessThanOrEqual(1)
  const krs = krCard.locator('[data-key-result]')
  await expect(krs).toHaveCount(3)
  const boxes = await krs.evaluateAll((elements) =>
    elements.map((element) => {
      const box = element.getBoundingClientRect()
      return { x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.width) }
    }),
  )
  expect(new Set(boxes.map((box) => box.y)).size, 'key results share a row').toBe(1)
  expect(boxes[0].x).toBeLessThan(boxes[1].x)
  expect(boxes[1].x).toBeLessThan(boxes[2].x)
  await expect(krs.nth(0).locator('[data-key-result-target]')).toHaveText('78%')
  await expect(krs.nth(1).locator('[data-key-result-target]')).toHaveText('-25%')
  await expect(krs.nth(2).locator('[data-key-result-target]')).toHaveText('< 8%')
})
