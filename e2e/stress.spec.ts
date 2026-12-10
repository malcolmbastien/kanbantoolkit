import { expect, test } from '@playwright/test'

/**
 * A large-board profile, run on purpose rather than on every push.
 *
 *   PERF=1 npx playwright test e2e/stress.spec.ts --project=chromium --reporter=line
 *
 * It is not a benchmark with a threshold: it draws the stress board at Full, reports how long the
 * board took to become usable, how many cards were drawn and the navigation timing, and fails only
 * when the board never arrives. The numbers go in a task or a pull request; `docs/performance.md`
 * says which readings matter and what decision they inform.
 */
test('5,000 cards at Full: report the load, do not gate it', async ({ page }) => {
  test.skip(!process.env.PERF, 'set PERF=1 to run the large-board profile')
  test.setTimeout(180_000)
  const started = Date.now()
  await page.goto('/app?board=stress-board&stress=5000')
  await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible({ timeout: 120_000 })
  await page.getByRole('radio', { name: 'Full' }).click()
  await expect(page.locator('[data-card-detail="full"]').first()).toBeVisible({ timeout: 120_000 })
  const interactive = Date.now() - started
  const cards = await page.locator('[data-card-detail="full"]:not([data-card-initiative])').count()
  const timing = await page.evaluate(() => {
    const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    return entry ? Math.round(entry.domContentLoadedEventEnd) : undefined
  })
  console.log(`stress 5000 Full: usable in ${interactive} ms, ${cards} cards drawn, DOMContentLoaded ${timing ?? '—'} ms`)
  // The generator includes initiatives and filed-away work; the board draws the cards it renders.
  expect(cards).toBeGreaterThan(500)
})
