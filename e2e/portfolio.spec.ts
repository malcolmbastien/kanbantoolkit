import { expect, test } from '@playwright/test'
import { openOverviewDetails } from './support'

/**
 * A portfolio's risk at a glance.
 *
 * The strategy map's flows answer what serves what; the heatmap above them answers where the risk
 * is. It is derived like every other reading, so the demo's deliberately unserved objective is
 * visible as a coverage gap, and a row is a way into the flow below it.
 */
test('the portfolio heatmap shows coverage, health and a way into each objective', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  const heatmap = page.locator('[data-portfolio-heatmap]')
  await expect(heatmap).toBeVisible()
  await expect(heatmap).toContainText('Portfolio at a glance')
  await expect(heatmap.locator('[data-portfolio-row]')).toHaveCount(3)

  // The demo leaves one objective with no initiative mapped: the heatmap names the gap rather than
  // drawing 0%.
  const gap = heatmap.locator('[data-portfolio-row][data-risk="unserved"]')
  await expect(gap).toHaveCount(1)
  await expect(gap).toContainText('Improve reliability')
  await expect(gap).toContainText('None mapped')

  // An objective has no target date of its own: the date reading is the period's window, and the
  // health pill is said once rather than repeated as a legend.
  await expect(heatmap.locator('thead')).not.toContainText('Target')
  await expect(heatmap).toContainText('FY26 Q4')

  // An outcome that lives on a programme board is drawn in the objective's flow: the portfolio
  // holds no initiatives of its own — it reads the link.
  await expect(page.locator('[data-objective-group="Grow activation"]')).toContainText('Recurring revenue engine')

  // A row's objective is a door into the flow below, not only a label.
  await heatmap.getByRole('button', { name: 'Grow activation' }).click()
  await expect(page.locator('#objective-obj-activation')).toBeInViewport()
})

test('a portfolio maps eligible initiatives directly and explains nested candidates', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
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
  await expect(group).toContainText('1 mapped')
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
  const reloaded = page.locator('[data-objective-id="obj-reliability"]')
  await expect(reloaded).toContainText('1 mapped')
  await expect(reloaded.locator('[data-card-id="init-trust"]')).toBeVisible()
  expect(await decompositionEdges()).toEqual(parentsBefore)

  // The portfolio card offers no little unmap buttons; the mapped initiative's sidebar Parent
  // selector is where its objective is changed or cleared. No parent relationship is touched.
  await expect(reloaded.locator('[data-objective-mapped] button')).toHaveCount(0)
  await expect(reloaded.getByRole('button', { name: /^Remove / })).toHaveCount(0)
  await reloaded.locator('[data-card-id="init-trust"]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await openOverviewDetails(panel)
  const parent = panel.locator('[data-parent-picker]')
  await expect(parent).toHaveAccessibleName(/^Parent: Improve reliability/)
  await parent.click()
  await page.getByRole('listbox', { name: 'Choose a parent' }).locator('[data-parent-option="none"]').click()
  await expect(parent).toHaveAccessibleName('Choose a parent')
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(reloaded).toContainText('No initiative is mapped to this objective.')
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

  // It is counted, drawn in the objective's flow and named in the mapped list, without being
  // on the portfolio board.
  await expect(group.getByText('2 mapped')).toBeVisible()
  await expect(group.locator('[data-objective-mapped]')).toContainText('New initiative')
  await expect(group.locator('[data-card-id]').filter({ hasText: 'New initiative' }).first()).toBeVisible()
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

test('a portfolio offers no Connections button in the bar or a drawer', async ({ page }) => {
  await page.goto('/app?board=b-strategy')
  await expect(page.locator('[data-board-toolbar]').getByRole('button', { name: 'Connections', exact: true })).toHaveCount(0)

  // A mapped outcome, drawn in its objective's flow but living on a programme board.
  await page.locator('[data-objective-group="Grow activation"] [data-card-id="init-revenue"]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.locator('[data-item-connections]')).toHaveCount(0)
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
