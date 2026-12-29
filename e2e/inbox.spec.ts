import { expect, test, type Page } from '@playwright/test'
import { cardsIn, dropAtEnd, openBoard, openOverviewDetails } from './support'

/**
 * The bell, from the card to the inbox.
 *
 * A watch is one person's interest in one piece of work, so the test does what a person does:
 * watch the card, leave its earlier history out, move it themselves and see nothing, then see a
 * teammate's move as exactly one new row — one that opens the card where it lives.
 */

async function openFirstCommittedCard(page: Page): Promise<{ id: string; title: string }> {
  const [id] = await cardsIn(page, 'Committed')
  await page.locator(`[data-card-id="${id}"]`).click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  const label = (await panel.getAttribute('aria-label')) ?? ''
  return { id, title: label.replace(/^Card details:\s*/, '') }
}

const closeDrawer = (page: Page) => page.getByRole('button', { name: 'Close' }).click()

test('a teammate’s watched move is one inbox row, but the reader’s own move is not', async ({ page }) => {
  await bePerson(page, 'Maya Blake')
  await openBoard(page)
  const { id, title } = await openFirstCommittedCard(page)

  // The drawer's bell is the watch. It is not a write to the card, so it is offered to a Viewer too.
  await page.getByRole('button', { name: 'Watch this item' }).click()
  await expect(page.getByRole('button', { name: 'Watching — stop watching this item' })).toBeVisible()
  await closeDrawer(page)

  // A watch starts now: the card's history is not the news this person asked for.
  await expect(page.locator('[data-inbox-unread]')).toHaveCount(0)

  // Maya moves the card herself: the inbox is about what happened to her work, not what she did.
  await dropAtEnd(page, id, 'Done')
  await expect(page.locator('[data-inbox-unread]')).toHaveCount(0)
  await page.locator('[data-inbox-trigger]').click()
  await expect(page.locator('[data-inbox-row="item.moved"]')).toHaveCount(0)
  await page.locator('[data-inbox-trigger]').click()

  // Riley moving the same watched card is news for Maya: one row that opens the card.
  await bePerson(page, 'Riley Kim')
  await openBoard(page)
  await dropAtEnd(page, id, 'Dev')
  await bePerson(page, 'Maya Blake')
  await expect(page.locator('[data-inbox-unread]')).toHaveText('1')
  await page.locator('[data-inbox-trigger]').click()
  const row = page.locator('[data-inbox-row="item.moved"]').first()
  await expect(row).toContainText(`Riley Kim moved ${title}`)
  await expect(row).toContainText('to Dev')

  // The row is a way into the work, not only a notice about it.
  await row.click()
  await expect(page.locator('[data-item-panel]')).toHaveAttribute('aria-label', `Card details: ${title}`)
})

test('the demo says where its watch list lives', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-inbox-trigger]').click()
  await expect(page.getByText('On the demo, the watch list and the inbox live in this browser.')).toBeVisible()
})

async function bePerson(page: Page, name: string): Promise<void> {
  await page.goto('/app?view=mywork')
  const myWork = page.locator('[data-my-work]')
  await expect(myWork).toBeVisible()
  await myWork.getByLabel('Whose work to show').selectOption({ label: name })
  await myWork.getByRole('button', { name: 'Close My work' }).click()
}

test('a comment mention reaches the mentioned person’s inbox without a watch', async ({ page }) => {
  await bePerson(page, 'Maya Blake')
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Comments', exact: true }).click()
  const note = panel.getByLabel('Write a comment')
  await note.fill('@Ri')
  const picker = panel.locator('[data-mention-picker]')
  await expect(picker).toBeVisible()
  await picker.getByRole('option', { name: /Riley Kim/ }).click()
  await note.pressSequentially('please review')
  await note.press('Enter')
  await closeDrawer(page)

  await bePerson(page, 'Riley Kim')
  await page.locator('[data-inbox-trigger]').click()
  const row = page.locator('[data-inbox-row="item.noted"]')
  await expect(row).toContainText('Maya Blake mentioned you in a comment on Rebuild the signup form')
})

test('assignment and removal reach the named person’s inbox', async ({ page }) => {
  await bePerson(page, 'Maya Blake')
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-validation"]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await openOverviewDetails(panel)
  const pick = panel.getByLabel('Add a person')
  await pick.click()
  await pick.fill('Riley')
  await panel.getByRole('option', { name: /Riley Kim/ }).click()
  await expect(panel.getByRole('button', { name: 'Remove Riley Kim' })).toBeVisible()
  await closeDrawer(page)

  await bePerson(page, 'Riley Kim')
  await page.locator('[data-inbox-trigger]').click()
  await expect(page.locator('[data-inbox-row="item.updated"]')).toContainText(
    'Maya Blake assigned you to Signup validation on retry',
  )

  await bePerson(page, 'Maya Blake')
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-validation"]').click()
  await openOverviewDetails(page.locator('[data-item-panel]'))
  await page.locator('[data-item-panel]').getByRole('button', { name: 'Remove Riley Kim' }).click()
  await closeDrawer(page)

  await bePerson(page, 'Riley Kim')
  await page.locator('[data-inbox-trigger]').click()
  await expect(page.locator('[data-inbox-row="item.updated"]').filter({ hasText: 'removed you' })).toContainText(
    'Maya Blake removed you from Signup validation on retry',
  )
})
