import { expect, test } from '@playwright/test'

test('a programme board names each linked band as another board’s initiatives flow', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  await expect(page.getByText('Linked boards', { exact: true })).toBeVisible()

  // The section header counts the boards rolling up here without repeating the band label;
  // each band says whose flow it is without calling the cards read-only — they open and edit here.
  await expect(page.getByText('2 boards roll up here', { exact: true })).toBeVisible()
  await expect(page.getByText(/each in its own initiatives flow/)).toHaveCount(0)
  const bands = page.getByText('Initiatives flow', { exact: true })
  await expect(bands).toHaveCount(2)
  await expect(bands.first()).toHaveAttribute('title', /Viewing .+’s initiatives flow from its own board/)

  // The way to change a linked band's work is its own board, named by the action.
  await page.getByRole('button', { name: 'Open board' }).first().click()
  await expect(page.getByRole('button', { name: /^Team / })).toBeVisible()
})

test('a programme keeps the connections door on its own flow and drops it from linked bands', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  const own = page.locator('[data-workflow="initiatives"]').first()
  await expect(own.locator('[data-card-id]').first()).toBeVisible()
  await expect(own.locator('[data-open-connections]').first()).toBeVisible()

  const band = page.locator('[data-linked-board]').first()
  await expect(band.locator('[data-card-id]').first()).toBeVisible()
  await expect(band.locator('[data-open-connections]')).toHaveCount(0)
})

test('a linked band keeps the initiative kind banner', async ({ page }) => {
  await page.goto('/app?board=b-lob')
  await expect(page.getByText('Linked boards', { exact: true })).toBeVisible()

  // Growth value stream is viewed here in its own flow, but its initiatives keep the kinds its
  // own board gave them: the band is that board's flow, not a copy of it.
  const band = page.locator('[data-linked-board="b-portfolio"]')
  await expect(band.getByLabel('Kind: Workstream').first()).toBeVisible()
})

test('a programme board links a board from the foot of the board, in edit mode', async ({ page }) => {
  await page.goto('/app?board=b-delivery')

  // Reading a programme is not the place to change what it aggregates. The link is a design
  // action, so it is offered with the others, at the foot of the board.
  await expect(page.getByRole('button', { name: 'Link a board' })).toHaveCount(0)
  await expect(page.getByTitle('Unlink this board')).toHaveCount(0)
  await page.getByRole('button', { name: 'Edit layout' }).click()
  const trigger = page.getByRole('button', { name: 'Link a board' })
  await expect(trigger).toBeVisible()
  // Unlinking is the other half of the design, so it appears with it — one per linked band.
  await expect(page.getByTitle('Unlink this board')).toHaveCount(2)
  await trigger.click()

  const dialog = page.locator('[data-link-board-dialog]')
  await expect(dialog).toBeVisible()

  // The menu names the board and its type, with the badge that carries the type's colour and icon.
  const row = dialog.locator('[data-link-board="b-lob"]')
  await expect(row).toContainText('Digital line of business')
  const badge = row.getByTitle('Board type: Program')
  await expect(badge).toBeVisible()
  await expect(badge.locator('svg')).toHaveCount(1)

  await row.click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('Digital line of business', { exact: true })).toBeVisible()
})

test('Set parent on a programme board can choose an initiative in a linked band', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  const own = page.locator('[data-workflow="initiatives"]').first().locator('[data-card-id="init-checkout"]')
  const band = page.locator('[data-linked-board="b-atlas"] [data-card-id="init-signup-redesign"]')
  await own.click({ button: 'right' })
  await page.locator('[data-card-menu][role="menu"]').first().getByText('Set parent…').click()
  await expect(page.locator('[data-parent-pick]')).toBeVisible()

  // A linked band's initiative is a valid parent candidate, not dimmed because it lives elsewhere.
  await expect(band).not.toHaveClass(/opacity-40/)
  await band.click()

  // The click forms the link, closes the pick, and opens no drawer.
  await expect(page.locator('[data-parent-pick]')).toHaveCount(0)
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  await expect(own).toContainText('Signup redesign')
})
