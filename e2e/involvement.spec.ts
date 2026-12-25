import { expect, test, type Page } from '@playwright/test'

/**
 * The Relationships tab's aggregate reading of who is behind an initiative.
 *
 * It is one plain list, not a map: direct assignees and people on work below appear once, carrying
 * the work they are assigned to, and unassigned leaf work is gathered at the end. The list is
 * derived from the same assignments and decomposition edges the rest of the drawer reads.
 */

async function relationshipsOf(page: Page, url: string) {
  await page.goto(url)
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()
  return panel
}

test('Everyone involved lists each person once with their work and unassigned work', async ({ page }) => {
  const panel = await relationshipsOf(page, '/app?board=b-atlas&item=init-billing')
  const involved = panel.locator('[data-initiative-involved-section="init-billing"]')
  await expect(involved).toBeVisible()
  await expect(involved.getByRole('heading', { name: 'Everyone involved' })).toBeVisible()
  await expect(involved).not.toContainText('Direct')
  await expect(involved).not.toContainText('Via cards')

  // It sits directly after Breaks down into, as a plain list with no controls of its own.
  const breaksBox = (await panel.getByRole('heading', { name: 'Breaks down into' }).boundingBox())!
  const involvedBox = (await involved.getByRole('heading', { name: 'Everyone involved' }).boundingBox())!
  expect(involvedBox.y).toBeGreaterThan(breaksBox.y)
  await expect(involved.locator('button, [role="group"]')).toHaveCount(0)

  const people = involved.locator('[data-involved-person]')
  await expect(people).toHaveCount(2)
  expect(
    await people.evaluateAll((rows) => rows.map((row) => row.getAttribute('data-involved-person'))),
  ).toEqual(['u-ds', 'u-mb'])

  const diego = involved.locator('[data-involved-person="u-ds"]')
  expect(
    await diego
      .locator('[data-involved-work]')
      .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-involved-work'))),
  ).toEqual(['st-coupon-retire', 'st-payment-retries', 'st-usage-billing'])
  await expect(diego).toContainText('Retire the legacy coupon service')
  await expect(diego.locator('[data-involved-work="st-coupon-retire"]')).toContainText('Not Started')

  // Maya is on a shared card only, so she appears once with that card beneath her.
  const maya = involved.locator('[data-involved-person="u-mb"]')
  expect(
    await maya
      .locator('[data-involved-work]')
      .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-involved-work'))),
  ).toEqual(['st-payment-retries'])

  // The cards with nobody assigned are gathered under Unassigned, not as people.
  const unassigned = involved.locator('[data-involved-unassigned]')
  await expect(unassigned).toContainText('Unassigned')
  expect(
    await unassigned
      .locator('[data-involved-work]')
      .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-involved-work'))),
  ).toEqual(['st-invoice-numbering', 'st-pricing-cache'])
})

test('work below a nested initiative also contributes its people to Everyone involved', async ({ page }) => {
  const panel = await relationshipsOf(page, '/app?board=b-atlas&item=init-journey')
  const involved = panel.locator('[data-initiative-involved-section="init-journey"]')
  await expect(involved).toBeVisible()
  // Riley and Lena are reached through nested initiatives and their cards.
  await expect(involved).not.toContainText('Direct')
  await expect(involved).not.toContainText('Via cards')
  const riley = involved.locator('[data-involved-person="u-rk"]')
  await expect(riley.locator('[data-involved-work="st-signup-rebuild"]')).toBeVisible()
  await expect(involved.locator('[data-involved-person="u-lm"] [data-involved-work="st-trial-eligibility"]')).toBeVisible()
})

test('a card has no Everyone involved section', async ({ page }) => {
  const panel = await relationshipsOf(page, '/app?board=b-atlas&item=st-signup-rebuild')
  await expect(panel.locator('[data-initiative-involved-section]')).toHaveCount(0)
  await expect(panel.getByRole('heading', { name: 'Everyone involved' })).toHaveCount(0)
})

test('an initiative with no assignments says nobody is involved yet', async ({ page }) => {
  await page.goto('/app?board=b-nova')
  await expect(page.locator('[data-card-id="init-data-quality"]')).toBeVisible()
  await page.waitForFunction(() => {
    try {
      const raw = localStorage.getItem('kanbantoolkit-state-v3')
      if (!raw) return false
      const parsed = JSON.parse(raw) as { state?: { items?: Array<{ id: string }> } }
      return Boolean(parsed.state?.items?.some((item) => item.id === 'init-data-quality'))
    } catch {
      return false
    }
  })
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: { items?: Array<{ id: string; assignees?: string[] }> }
    }
    const item = parsed.state?.items?.find((entry) => entry.id === 'init-data-quality')
    if (!item) return false
    item.assignees = []
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)

  const panel = await relationshipsOf(page, '/app?board=b-nova&item=init-data-quality')
  const involved = panel.locator('[data-initiative-involved-section="init-data-quality"]')
  await expect(involved).toBeVisible()
  await expect(involved.locator('[data-involved-empty]')).toContainText(
    'Nobody is assigned to this initiative or to the work below it yet.',
  )
  await expect(involved.locator('[data-involved-person]')).toHaveCount(0)
})
