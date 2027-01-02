import { expect, test } from '@playwright/test'
import { chooseBoardAction, openBoard } from './support'

/**
 * Filing work away has two words and one behaviour.
 *
 * A card whose work is done is *archived*; a delivery card still in play is *cancelled*, which drops
 * it from the board without claiming it was finished. Both leave the board the same way, both are
 * in the board's archive, and both come back the same way — the difference is what the work *was*,
 * and the archive keeps exactly that and not the column it happened to sit in.
 */

/** Open a card's panel and its more-actions row. */
async function openMore(page: import('@playwright/test').Page, cardId: string) {
  await page.locator(`[data-card-id="${cardId}"]`).click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'More', exact: true }).click()
  return panel
}

test('a delivery card in play is cancelled, and the archive says so without keeping its column', async ({ page }) => {
  await openBoard(page)

  // The card menu says the same word: one act, named by what the work is.
  await page.locator('[data-card-id="st-invoice-numbering"]').click({ button: 'right' })
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  await expect(menu.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible()
  await expect(menu.getByRole('button', { name: 'Archive', exact: true })).toHaveCount(0)
  await expect(menu.getByRole('button', { name: 'Discard', exact: true })).toHaveCount(0)
  await page.keyboard.press('Escape')

  // A delivery card in Committed: there is nothing to archive, so the panel offers the honest word
  // for delivery work — Cancel, never Discard.
  const panel = await openMore(page, 'st-invoice-numbering')
  await expect(panel.getByRole('menuitem', { name: 'Cancel', exact: true })).toBeVisible()
  await expect(panel.getByRole('menuitem', { name: 'Archive', exact: true })).toHaveCount(0)
  await expect(panel.getByRole('menuitem', { name: 'Discard', exact: true })).toHaveCount(0)
  await panel.getByRole('menuitem', { name: 'Cancel', exact: true }).click()
  const confirm = page.locator('[data-confirm-dialog]')
  await expect(confirm.getByRole('button', { name: 'Keep', exact: true })).toBeVisible()
  await confirm.getByLabel(/Why are you cancelling it/).fill('Superseded by the new invoice flow')
  await confirm.getByRole('button', { name: 'Cancel', exact: true }).click()

  // It leaves the board…
  await expect(page.locator('[data-card-id="st-invoice-numbering"]')).toHaveCount(0)

  // …and the archive holds it as Cancelled, with no column status beside it.
  await page.goto('/app?board=b-atlas&view=archive')
  const row = page.locator('tr', { hasText: 'Migrate invoice numbering' })
  await expect(row).toBeVisible()
  await expect(row.getByText('Cancelled')).toBeVisible()
  await expect(row.getByText('Discarded')).toHaveCount(0)
  await expect(row.getByText('Committed')).toHaveCount(0)

  // A row is a way into the item, not only a line in a table.
  await row.click()
  const drawer = page.locator('[data-item-panel]')
  await expect(drawer).toBeVisible()
  expect(await drawer.getAttribute('aria-label')).toContain('Migrate invoice numbering')

  // The drawer is read-only in the archive.
  await expect(drawer.getByLabel('Title')).toBeDisabled()
  await expect(drawer.getByText(/read-only until you restore it/)).toBeVisible()
  await expect(drawer.getByRole('button', { name: 'Mark blocked' })).toHaveCount(0)
  // Read-only fields, but the one action that brings it back is still there.
  await expect(drawer.getByRole('button', { name: 'Restore' })).toBeVisible()
  // The optional reason travels with the cancellation into the record.
  await drawer.getByRole('button', { name: 'Flow & History' }).click()
  await expect(drawer.getByText('Cancelled — Superseded by the new invoice flow')).toBeVisible()

  // Pressing on another row is not a click on the backdrop: the drawer must not close before the
  // row's own click opens the next item.
  const other = page.locator('tr', { hasText: 'Rate limit messaging' })
  await expect(other).toBeVisible()
  await other.dispatchEvent('mousedown')
  await expect(drawer).toBeVisible()
  expect(await drawer.getAttribute('aria-label')).toContain('Migrate invoice numbering')
  await other.click()
  await expect(drawer).toHaveAttribute('aria-label', /Rate limit messaging/)

  await page.keyboard.press('Escape')
  await expect(drawer).toHaveCount(0)
})

test('a cancelled child stays in the drawer, not as a warning on the initiative card', async ({ page }) => {
  await openBoard(page)

  // A card under Billing migration: cancelling it is allowed, and does not trap the initiative in
  // an impossible completion.
  await page.locator('[data-card-id="st-invoice-numbering"]').click()
  const childPanel = page.locator('[data-item-panel]')
  await childPanel.getByRole('button', { name: 'More', exact: true }).click()
  await childPanel.getByRole('menuitem', { name: 'Cancel', exact: true }).click()
  await page.locator('[data-confirm-dialog]').getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.locator('[data-card-id="st-invoice-numbering"]')).toHaveCount(0)
  await page.keyboard.press('Escape')

  // The parent stays live without wearing the count on its face.
  const initiative = page.locator('[data-workflow="initiatives"] [data-card-id="init-billing"]')
  await expect(initiative).toBeVisible()
  await expect(initiative).not.toContainText('1 cancelled')

  // The drawer still holds the decision: the warning names it, and Hierarchy names the card.
  await initiative.click()
  const drawer = page.locator('[data-item-panel]')
  await expect(drawer).toHaveAttribute('aria-label', 'Card details: Billing migration')
  await expect(drawer.getByText('1 cancelled')).toBeVisible()
  await drawer.getByRole('button', { name: 'Relationships', exact: true }).click()
  const cancelledChild = drawer.locator('[data-hierarchy-child="st-invoice-numbering"]')
  await expect(cancelledChild.getByRole('button', { name: 'Migrate invoice numbering' })).toBeVisible()
  await expect(cancelledChild.getByText('cancelled', { exact: true })).toBeVisible()
})

test('each board’s archive lists only the work filed from that board', async ({ page }) => {
  // The demo has an archived delivery on each team board.
  await page.goto('/app?board=b-atlas&view=archive')
  await expect(page.getByText('Team Atlas archive')).toBeVisible()
  await expect(page.locator('tr', { hasText: 'Rate limit messaging' })).toBeVisible()
  await expect(page.locator('tr', { hasText: 'Export the register as CSV' })).toHaveCount(0)

  await page.goto('/app?board=b-nova&view=archive')
  await expect(page.getByText('Team Nova archive')).toBeVisible()
  await expect(page.locator('tr', { hasText: 'Export the register as CSV' })).toBeVisible()
  await expect(page.locator('tr', { hasText: 'Rate limit messaging' })).toHaveCount(0)
})

test('an archived initiative is read-only and raises no warnings', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="init-billing"]').first().click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel.getByText(/^\d+ warnings?$/)).toBeVisible()

  // Cancel it: it leaves play, and its warnings leave with it. Because it has cards below it,
  // the cancellation asks first and names the cascade.
  await panel.getByRole('button', { name: 'More', exact: true }).click()
  await panel.getByRole('menuitem', { name: 'Cancel', exact: true }).click()
  const confirm = page.locator('[data-confirm-dialog]')
  await expect(confirm).toBeVisible()
  await expect(confirm).toContainText('also files')
  await expect(confirm).toContainText('below it')
  await confirm.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(panel.getByText(/^\d+ warnings?$/)).toHaveCount(0)
  await expect(panel.getByLabel('Title')).toBeDisabled()
  await expect(panel.getByText(/read-only until you restore it/)).toBeVisible()

  await page.keyboard.press('Escape')
  await page.goto('/app?board=b-atlas&view=archive')
  const row = page.locator('tr', { hasText: 'Billing migration' })
  await expect(row).toBeVisible()
  await row.click()
  const drawer = page.locator('[data-item-panel]')
  await expect(drawer).toBeVisible()
  await expect(drawer.getByText(/^\d+ warnings?$/)).toHaveCount(0)
  await expect(drawer.getByLabel('Title')).toBeDisabled()
})

test('done work is archived, and restoring it puts the card back in play', async ({ page }) => {
  await openBoard(page)

  // The board's Done cell: finished work, so the offer is Archive.
  const panel = await openMore(page, 'st-signup-screens')
  await expect(panel.getByRole('menuitem', { name: 'Archive', exact: true })).toBeVisible()
  await expect(panel.getByRole('menuitem', { name: 'Cancel' })).toHaveCount(0)
  await expect(panel.getByRole('menuitem', { name: 'Discard' })).toHaveCount(0)
  await panel.getByRole('menuitem', { name: 'Archive', exact: true }).click()

  await expect(page.locator('[data-card-id="st-signup-screens"]')).toHaveCount(0)

  await page.goto('/app?board=b-atlas&view=archive')
  const row = page.locator('tr', { hasText: 'Design the signup screens' })
  await expect(row).toBeVisible()
  await expect(row.getByText('Completed')).toBeVisible()

  // Restored, it is back on its board and the archive's verdict is gone with the filing.
  await row.getByRole('button', { name: /Restore/ }).click()
  await expect(row).toHaveCount(0)
  // Restoring is its own action; the row's drawer does not open behind it.
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  await openBoard(page)
  await expect(page.locator('[data-card-id="st-signup-screens"]')).toHaveCount(1)
})

test('the Done column header archives that flow’s finished cards', async ({ page }) => {
  await openBoard(page)

  // A cards flow's top-level Done header owns the action, and its name carries the count.
  const firstFlow = page.locator('[data-workflow="cards"]').first()
  const button = firstFlow.locator('[data-archive-done]')
  await expect(button).toHaveAccessibleName('Archive 1 done card')
  await expect(page.locator('[data-workflow="initiatives"] [data-archive-done]')).toHaveCount(0)
  await button.click()

  const confirm = page.locator('[data-confirm-dialog]')
  await expect(confirm).toBeVisible()
  await expect(confirm).toContainText('Archive 1 done card?')
  await expect(confirm.getByLabel(/Note|reason/i)).toHaveCount(0)
  await confirm.getByRole('button', { name: 'Archive', exact: true }).click()

  // The card leaves the column and the action disappears while the column is empty.
  await expect(page.locator('[data-card-id="st-signup-screens"]')).toHaveCount(0)
  await expect(button).toHaveCount(0)

  // The Archive holds it as Completed.
  await page.goto('/app?board=b-atlas&view=archive')
  const row = page.locator('tr', { hasText: 'Design the signup screens' })
  await expect(row).toBeVisible()
  await expect(row.getByText('Completed')).toBeVisible()
})

test('finished work has no auto-archive setting and stays on the board', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=archive')
  await expect(page.getByText('Team Atlas archive')).toBeVisible()
  await expect(page.getByLabel('Auto-archive Done after')).toHaveCount(0)

  await openBoard(page)
  await expect(page.locator('[data-card-id="st-signup-screens"]')).toHaveCount(1)
  await page.reload()
  await expect(page.locator('[data-card-id="st-signup-screens"]')).toHaveCount(1)

  await chooseBoardAction(page, 'Board settings')
  const dialog = page.locator('[data-board-settings]')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByLabel('Auto-archive Done after')).toHaveCount(0)
})
