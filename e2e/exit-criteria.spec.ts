import { expect, test } from '@playwright/test'
import { cardsIn, dropAtEnd, laneRegion, openBoard } from './support'

test('a cell can list exit criteria, blocks a move while one is open, and a card ticks it', async ({ page }) => {
  await openBoard(page)
  const backlog = laneRegion(page, 'Backlog')
  const [cardId] = await cardsIn(page, 'Backlog')
  const card = page.locator(`[data-card-id="${cardId}"]`)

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

  // With the criterion still open the card cannot leave Backlog: it stays put and the refusal names
  // the cell and what is missing, the same way a WIP block speaks.
  await dropAtEnd(page, cardId, 'Done')
  await expect(page.locator('[data-announcer]')).toContainText('was not moved')
  await expect(page.locator('[data-announcer]')).toContainText('Backlog has 1 unticked exit criterion.')
  await expect.poll(() => cardsIn(page, 'Backlog')).toContain(cardId)
  await expect.poll(() => cardsIn(page, 'Done')).not.toContain(cardId)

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
  await page.locator(`[data-card-id="${cardId}"]`).click({ position: { x: 40, y: 30 } })
  await expect(panel.getByRole('button', { name: 'Ready for review' })).toHaveAttribute('aria-pressed', 'true')
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toHaveCount(0)

  // All criteria are ticked, so the card is free to leave the cell.
  await dropAtEnd(page, cardId, 'Done')
  await expect.poll(() => cardsIn(page, 'Done')).toContain(cardId)
  await expect.poll(() => cardsIn(page, 'Backlog')).not.toContain(cardId)
})
