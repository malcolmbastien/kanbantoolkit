import { expect, test } from '@playwright/test'
import { openBoard } from './support'

test('the manual opens as a two-column modal with an index, page and images', async ({ page }) => {
  await openBoard(page)
  const trigger = page.locator('[data-manual-trigger]')
  await trigger.click()
  const manual = page.getByRole('dialog', { name: 'Manual' })
  await expect(manual).toBeVisible()
  await expect(page.locator('[data-manual-backdrop]')).toBeVisible()
  await expect(page.locator('[data-manual-backdrop]')).toHaveClass(/bg-scrim/)
  await expect(manual.locator('[data-manual-search]')).toBeFocused()

  const nav = manual.getByRole('navigation', { name: 'Manual contents' })
  const content = manual.locator('[data-manual-content]')
  await expect(nav).toBeVisible()
  await expect(content).toBeVisible()
  const navBox = (await nav.boundingBox())!
  const contentBox = (await content.boundingBox())!
  expect(navBox.x + navBox.width).toBeLessThanOrEqual(contentBox.x + 1)

  await expect(manual.locator('[data-manual-page-title]')).toHaveText('Welcome to Kanban Toolkit')
  // Manual type is one step above the app's scale.
  await expect(manual.locator('[data-manual-page-title]')).toHaveCSS('font-size', '24px')
  await expect(manual.locator('[data-manual-content] article > p').first()).toHaveCSS('font-size', '15px')
  // The index scrolls without showing a transient scrollbar when the sidebar mounts.
  await expect(manual.locator('[data-manual-index-scroll]')).toHaveCSS('scrollbar-width', 'none')
  await expect(nav).toContainText('Getting started')
  await expect(nav).toContainText('Boards & work')
  await expect(nav).toContainText('Views & analysis')
  await expect(manual.locator('[data-manual-page="cards"]')).toBeVisible()
  const image = manual.locator('[data-manual-figure] img').first()
  await expect(image).toBeVisible()
  await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true)

  // Workspace Home's page shows Workspace Home, not a board screenshot.
  await manual.locator('[data-manual-page="workspace-home"]').click()
  await expect(manual.locator('[data-manual-page-title]')).toHaveText('Workspace Home')
  const homeImage = manual.locator('[data-manual-figure] img').first()
  await expect(homeImage).toHaveAttribute('alt', /two favourited boards/)
  await expect(homeImage).toHaveAttribute('src', /workspace-home/)

  // Escape closes it and returns the caret to the button that opened it.
  await page.keyboard.press('Escape')
  await expect(manual).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

test('manual pages interlink and filter the index', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-manual-trigger]').click()
  const manual = page.getByRole('dialog', { name: 'Manual' })
  const title = manual.locator('[data-manual-page-title]')

  await manual.locator('[data-manual-page="cards"]').click()
  await expect(title).toHaveText('Cards')
  await manual.locator('[data-manual-link="drawer"]').first().click()
  await expect(title).toHaveText('The card drawer')
  await expect(manual.locator('[data-manual-back]')).toHaveCount(0)
  await expect(manual.getByRole('button', { name: 'Back', exact: true })).toHaveCount(0)

  await manual.locator('[data-manual-search]').fill('monte carlo')
  await expect(manual.locator('[data-manual-page="planning"]')).toBeVisible()
  await expect(manual.locator('[data-manual-page="cards"]')).toHaveCount(0)
  await manual.locator('[data-manual-page="planning"]').click()
  await expect(title).toHaveText('Planning')
  await expect(manual.locator('[data-manual-figure] img')).toBeVisible()

  await manual.locator('[data-manual-search]').fill('no-such-topic')
  await expect(manual.getByText(/No topics match/)).toBeVisible()
})

test('the shortcut reference and the shortcut sheet agree', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-manual-trigger]').click()
  const manual = page.getByRole('dialog', { name: 'Manual' })
  await manual.locator('[data-manual-page="shortcuts"]').click()
  await expect(manual.locator('[data-manual-page-title]')).toHaveText('Keyboard shortcuts')
  await expect(manual.locator('kbd').first()).toBeVisible()
  await manual.getByRole('button', { name: 'Open the shortcut sheet' }).click()
  await expect(manual).toHaveCount(0)
  await expect(page.locator('[data-shortcuts-sheet]')).toBeVisible()
})

test('the command palette and a narrow More menu both open the manual', async ({ page }) => {
  await openBoard(page)
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('Control+k')
  await page.getByLabel('Command palette query').fill('Manual')
  await page.locator('[data-palette-entry="action:manual"]').click()
  const manual = page.getByRole('dialog', { name: 'Manual' })
  await expect(manual).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(manual).toHaveCount(0)

  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'More actions' }).click()
  await page.getByRole('dialog', { name: 'More' }).getByRole('menuitem', { name: 'Manual' }).click()
  await expect(manual).toBeVisible()
  await expect(manual.locator('[data-manual-page-title]')).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
  await manual.getByRole('button', { name: 'Close manual' }).click()
  await expect(manual).toHaveCount(0)
})
