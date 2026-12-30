import { expect, test } from '@playwright/test'
import { addCardTo, openInstanceBoard } from './support'

/**
 * Files: every attachment in the workspace, read-only. The view lists files from the server,
 * joins them to their card and board, and offers only reading a file, opening its work, and
 * copying its download link. File management stays on the card.
 */

const ORIGIN = 'http://localhost:4184'
const ADA = { email: 'ada.lovelace@example.com', name: 'Ada Lovelace' }

test.setTimeout(120_000)

test('a card file appears in Files, where you can search, copy its link and open its work', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN })
  await openInstanceBoard(page, ORIGIN, 'Team Atlas', ADA)
  await addCardTo(page, 'Committed')

  const card = page.locator('[data-workflow="cards"] [data-card-id]').first()
  const cardId = (await card.getAttribute('data-card-id')) ?? ''
  expect(cardId).not.toBe('')

  const uploaded = await page.request.post(`${ORIGIN}/api/workspace/items/${cardId}/attachments`, {
    multipart: {
      file: {
        name: 'launch-notes.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('%PDF-1.4 launch notes'),
      },
    },
  })
  expect(uploaded.status()).toBe(201)
  const file = (await uploaded.json()) as { id: string; itemId: string }

  await page.goto(`${ORIGIN}/app?view=files`)
  await expect(page.getByRole('heading', { name: 'Files', exact: true })).toBeVisible()
  await expect(page.getByText('2 files').or(page.getByText('1 file')).first()).toBeVisible()
  const rail = page.locator('[data-home-rail]')
  await expect(rail.getByRole('button', { name: 'Files', exact: true })).toHaveAttribute('aria-current', 'page')
  await expect(rail.getByRole('button', { name: /^Today/ })).toBeVisible()

  const row = page.locator(`[data-file-row="${file.id}"]`)
  await expect(row).toBeVisible()
  await expect(row).toContainText('launch-notes.pdf')
  await expect(row).toContainText('PDF')
  await expect(row).toContainText('New card')
  await expect(row).toContainText('Team Atlas')

  // This is a reading, not a file manager: no upload, rename or delete controls exist here.
  await expect(page.locator('[data-files-view]').getByRole('button', { name: /upload|rename|delete/i })).toHaveCount(0)

  // Search matches the file name, card title or board, and always has a way out.
  await page.getByLabel('Search files').fill('launch')
  await expect(row).toBeVisible()
  await page.getByLabel('Search files').fill('nothing matches this')
  await expect(page.locator('[data-file-row]')).toHaveCount(0)
  await expect(page.locator('[data-files-empty-search]')).toBeVisible()
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(row).toBeVisible()

  // Copy link copies the absolute download route for this file.
  await row.locator(`[data-file-copy="${file.id}"]`).click()
  await expect(row).toContainText('Copied')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${ORIGIN}/api/workspace/attachments/${file.id}`)

  // The card button opens the card on its board.
  await row.locator(`[data-file-card="${cardId}"]`).click()
  await expect(page.locator('[data-item-panel]')).toHaveAttribute('aria-label', 'Card details: New card')
  await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible()

  // The board button opens the board itself.
  await page.goto(`${ORIGIN}/app?view=files`)
  const boardButton = page.locator(`[data-file-row="${file.id}"] [data-file-board]`).first()
  await expect(boardButton).toContainText('Team Atlas')
  await boardButton.click()
  await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible()
})

test('the static demo explains that Files needs a server and offers no upload', async ({ page }) => {
  await page.goto('/app?view=files')
  await expect(page.getByRole('heading', { name: 'Files', exact: true })).toBeVisible()
  await expect(page.locator('[data-title-icon="files"] svg')).toHaveClass(/lucide-paperclip/)
  await expect(page.locator('[data-files-view] header')).toContainText('Every file uploaded to a card across the workspace.')
  await expect(page.locator('[data-files-view]')).not.toContainText('Read a file, open its card or board, or copy its link.')
  await expect(page.locator('[data-files-unavailable]')).toContainText('Files need a server')
  await expect(page.locator('[data-files-view]').getByRole('button', { name: /upload/i })).toHaveCount(0)
})
