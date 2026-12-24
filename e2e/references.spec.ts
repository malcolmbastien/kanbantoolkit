import { expect, test, type Page } from '@playwright/test'
import { openBoard, openOverviewDetails } from './support'

/**
 * Inline references in a card's description: `@` tags a teammate and `#` references another card.
 *
 * The chips live in the description's own markdown and follow the target's current label. Card
 * references are derived in both directions in Relationships; a description tag reaches the tagged
 * person's My work.
 */

async function openCard(page: Page, id: string): Promise<ReturnType<Page['locator']>> {
  await page.locator(`[data-card-id="${id}"]`).click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  return panel
}

async function replaceDescription(page: Page, panel: ReturnType<Page['locator']>, text: string): Promise<void> {
  const editor = panel.getByRole('textbox', { name: 'Description' })
  await editor.click()
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')
  await page.keyboard.type(text)
}

test('a description tags a teammate with @, and the tag comes back in My work', async ({ page }) => {
  await openBoard(page)
  await openCard(page, 'st-signup-rebuild')
  const panel = page.locator('[data-item-panel]')

  await replaceDescription(page, panel, 'Ask @Ri')
  const picker = page.locator('[data-reference-picker][data-reference-kind="user"]')
  await expect(picker).toBeVisible()
  await picker.getByRole('option', { name: /Riley Kim/ }).click()
  await expect(panel.getByRole('textbox', { name: 'Description' }).locator('[data-user-mention]')).toHaveText('@Riley Kim')
  await page.keyboard.type('to review.')

  await panel.getByRole('button', { name: 'Close' }).click()
  await page.goto('/app?view=mywork')
  const myWork = page.locator('[data-my-work]')
  await expect(myWork).toBeVisible()
  await myWork.getByLabel('Whose work to show').selectOption('u-rk')

  const mentions = myWork.locator('[data-my-work-mentions]')
  await expect(mentions).toBeVisible()
  const row = mentions.locator('[data-my-work-mention]').filter({ hasText: 'Rebuild the signup form' })
  await expect(row).toContainText('Ask @Riley Kim to review.')
  await expect(row.locator('[data-my-work-mention-author]')).toHaveText('Description')
  await expect(row).toHaveAttribute('data-my-work-mention-source', 'description')

  // Opening a description tag lands on the card's Overview, not its Comments.
  await row.click()
  const drawer = page.locator('[data-item-panel]')
  await expect(drawer).toBeVisible()
  await expect(drawer.getByRole('button', { name: 'Overview', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(drawer.getByRole('textbox', { name: 'Description' }).locator('[data-user-mention]')).toHaveText('@Riley Kim')
})

test('a description references a card with #, follows a rename, and derives mentions both ways', async ({ page }) => {
  await openBoard(page)
  await openCard(page, 'st-signup-rebuild')
  const panel = page.locator('[data-item-panel]')

  // `#` opens the searchable picker at once, offers active cards only, and Escape closes it
  // without closing the drawer or changing what has been typed.
  const editor = panel.getByRole('textbox', { name: 'Description' })
  await replaceDescription(page, panel, '#')
  const picker = page.locator('[data-reference-picker][data-reference-kind="card"]')
  await expect(picker).toBeVisible()
  await expect(picker.getByRole('option').first()).toBeVisible()
  await page.keyboard.type('Pay')
  await expect(picker.getByRole('option', { name: /Payment retries on soft decline/ })).toBeVisible()
  await expect(picker.getByRole('option', { name: /Rebuild the signup form/ })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(picker).toHaveCount(0)
  await expect(panel).toBeVisible()
  await page.keyboard.type(' plain')
  await expect(editor).toContainText('#Pay plain')

  // Archived cards are not offered, and a card is still not offered to itself.
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')
  await page.keyboard.type('#Rate limit')
  await expect(picker).toHaveCount(0)
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')
  await page.keyboard.type('#Rebuild')
  await expect(picker).toHaveCount(0)
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')
  await page.keyboard.type('Blocks #Pay')
  await expect(picker).toBeVisible()
  await expect(picker.getByRole('option', { name: /Rebuild the signup form/ })).toHaveCount(0)
  await picker.getByRole('option', { name: /Payment retries on soft decline/ }).click()
  const chip = editor.locator('[data-card-ref]')
  await expect(chip.locator('[data-card-ref-icon]')).toBeVisible()
  await expect(chip.locator('[data-card-ref-title]')).toHaveText('Payment retries on soft decline')
  await expect(chip.locator('[data-card-ref-status]')).toHaveText('In Progress')
  await expect(chip.locator('[data-card-ref-status]')).toHaveAttribute('data-card-ref-status', 'inProgress')

  // The chip is a way into the referenced card.
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()
  const mentions = panel.getByRole('heading', { name: 'Card mentions', exact: true }).locator('..').locator('..')
  await expect(mentions).toContainText('Mentions')
  await expect(mentions).toContainText('Payment retries on soft decline')

  await panel.getByRole('button', { name: 'Overview', exact: true }).click()
  await editor.locator('[data-card-ref]').click()
  await expect(panel).toHaveAttribute('aria-label', 'Card details: Payment retries on soft decline')

  // Rename the referenced card. Its description chip in the source card follows the new title.
  await panel.getByLabel('Title').fill('Payment retries on hard decline')
  await panel.getByRole('button', { name: 'Close' }).click()
  await openCard(page, 'st-signup-rebuild')
  const renamedChip = panel.getByRole('textbox', { name: 'Description' }).locator('[data-card-ref]')
  await expect(renamedChip.locator('[data-card-ref-title]')).toHaveText('Payment retries on hard decline')
  await expect(renamedChip.locator('[data-card-ref-status]')).toHaveText('In Progress')
  await panel.getByRole('button', { name: 'Close' }).click()

  // The target's Relationships face lists the card whose description mentions it, with the
  // sentence as context, and the row opens the source card.
  await openCard(page, 'st-payment-retries')
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()
  const backlinks = panel.getByRole('heading', { name: 'Card mentions', exact: true }).locator('..').locator('..')
  await expect(backlinks).toContainText('Mentioned by')
  await expect(backlinks).toContainText('Rebuild the signup form')
  await expect(backlinks.locator('[data-reference-context]')).toContainText('Blocks #Payment retries on hard decline')
  await backlinks.getByRole('button', { name: /Rebuild the signup form/ }).click()
  await expect(panel).toHaveAttribute('aria-label', 'Card details: Rebuild the signup form')
})

test('the # picker starts with this board and searches the workspace once typing begins', async ({ page }) => {
  await openBoard(page)
  await openCard(page, 'st-signup-rebuild')
  const panel = page.locator('[data-item-panel]')
  const editor = panel.getByRole('textbox', { name: 'Description' })

  await replaceDescription(page, panel, '#')
  const picker = page.locator('[data-reference-picker][data-reference-kind="card"]')
  await expect(picker).toBeVisible()
  // Default suggestions are the active issues on Team Atlas, excluding this card and other boards.
  await expect(picker.getByRole('option', { name: /Payment retries on soft decline/ })).toBeVisible()
  await expect(picker.getByRole('option', { name: /SCIM provisioning spike/ })).toHaveCount(0)
  await expect(picker.getByRole('option', { name: /Rebuild the signup form/ })).toHaveCount(0)

  // Typing searches the whole workspace, so work on Team Nova is offered too.
  await page.keyboard.type('SCIM')
  await expect(picker.getByRole('option', { name: /SCIM provisioning spike/ })).toBeVisible()
  await picker.getByRole('option', { name: /SCIM provisioning spike/ }).click()
  await expect(editor.locator('[data-card-ref]')).toHaveText(/SCIM provisioning spike/)
})

test('a card mention chip shows its card mark and follows the target’s current status', async ({ page }) => {
  await openBoard(page)
  await openCard(page, 'st-signup-rebuild')
  const panel = page.locator('[data-item-panel]')
  const editor = panel.getByRole('textbox', { name: 'Description' })

  await replaceDescription(page, panel, 'Follow #Pay')
  const picker = page.locator('[data-reference-picker][data-reference-kind="card"]')
  await picker.getByRole('option', { name: /Payment retries on soft decline/ }).click()
  await page.keyboard.type('#Migrate')
  await picker.getByRole('option', { name: /Migrate invoice numbering/ }).click()

  const chips = editor.locator('[data-card-ref]')
  await expect(chips).toHaveCount(2)
  for (const chip of [chips.nth(0), chips.nth(1)]) {
    await expect(chip.locator('[data-card-ref-icon]')).toBeVisible()
    await expect(chip.locator('[data-card-ref-status]')).toBeVisible()
  }
  await expect(chips.nth(0).locator('[data-card-ref-title]')).toHaveText('Payment retries on soft decline')
  await expect(chips.nth(0).locator('[data-card-ref-status]')).toHaveText('In Progress')
  await expect(chips.nth(0).locator('[data-card-ref-status]')).toHaveClass(/bg-violet-100/)
  await expect(chips.nth(1).locator('[data-card-ref-title]')).toHaveText('Migrate invoice numbering')
  await expect(chips.nth(1).locator('[data-card-ref-status]')).toHaveText('Not Started')
  await expect(chips.nth(1).locator('[data-card-ref-status]')).toHaveClass(/bg-blue-100/)

  // Moving the referenced card updates the status badge the next time the source is read.
  await chips.nth(0).click()
  await expect(panel).toHaveAttribute('aria-label', 'Card details: Payment retries on soft decline')
  await openOverviewDetails(panel)
  await panel.getByRole('button', { name: /^Column:/ }).click()
  await panel.getByRole('option', { name: 'Done', exact: true }).click()
  await panel.getByRole('button', { name: 'Close' }).click()

  await openCard(page, 'st-signup-rebuild')
  const moved = panel.getByRole('textbox', { name: 'Description' }).locator('[data-card-ref]').nth(0)
  await expect(moved.locator('[data-card-ref-title]')).toHaveText('Payment retries on soft decline')
  await expect(moved.locator('[data-card-ref-status]')).toHaveText('Done')
  await expect(moved.locator('[data-card-ref-status]')).toHaveClass(/bg-emerald-100/)
})
