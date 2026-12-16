import { expect, test } from '@playwright/test'
import { laneRegion, openBoard } from './support'

test('a cell can list exit criteria and a card ticks them', async ({ page }) => {
  await openBoard(page)
  const backlog = laneRegion(page, 'Backlog')
  const card = backlog.locator('[data-card-id]').first()

  // The cell lists none, so the card drawer offers no section.
  await card.click({ position: { x: 40, y: 30 } })
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.getByText('Exit criteria', { exact: true })).toHaveCount(0)
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toHaveCount(0)

  // Add a criterion in the cell's lane settings and save the design.
  await page.getByRole('button', { name: 'Edit layout' }).click()
  await backlog.getByRole('button', { name: 'Name, WIP limit and policy' }).click()
  const settings = page.locator('[data-lane-settings]')
  await expect(settings.getByText('Items must complete these steps before moving forward.')).toBeVisible()
  await settings.getByLabel('New exit criterion').fill('Ready for review')
  await settings.getByRole('button', { name: 'Add exit criterion' }).click()
  await expect(settings.getByRole('textbox', { name: 'Exit criterion 1', exact: true })).toHaveValue('Ready for review')
  await settings.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Save' }).click()

  // The card in that cell lists the criterion and can tick it; the tick survives a reload.
  await card.click({ position: { x: 40, y: 30 } })
  await expect(panel.getByText('Exit criteria', { exact: true })).toBeVisible()
  const tick = panel.getByRole('button', { name: 'Ready for review' })
  await expect(tick).toHaveAttribute('aria-pressed', 'false')
  await tick.click()
  await expect(tick).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.getByText('1 of 1 done', { exact: true })).toBeVisible()

  await page.reload()
  await expect(laneRegion(page, 'Backlog')).toBeVisible()
  await laneRegion(page, 'Backlog').locator('[data-card-id]').first().click({ position: { x: 40, y: 30 } })
  await expect(panel.getByRole('button', { name: 'Ready for review' })).toHaveAttribute('aria-pressed', 'true')
})
