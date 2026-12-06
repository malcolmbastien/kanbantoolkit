import { expect, test } from '@playwright/test'

test('an In Progress status pill stays on one line', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=dashboard')
  await expect(page.getByRole('columnheader', { name: 'Status' }).first()).toBeVisible()

  const pill = page.locator('td').getByText('In Progress', { exact: true }).first()
  await expect(pill).toBeVisible()
  // The cell is narrow; without nowrap the two words break and the pill grows into a block.
  await expect(pill).toHaveCSS('white-space', 'nowrap')
  // Pale ground, dark label: a status is read at a glance, not squinted at.
  await expect(pill).toHaveClass(/bg-violet-50/)
  await expect(pill).toHaveClass(/text-violet-800/)
  const box = await pill.boundingBox()
  expect(box).not.toBeNull()
  expect(box!.height).toBeLessThan(24)
})

test('the attention tiles fill every row, and All issues is the way back', async ({ page }) => {
  const tiles = page.locator('[data-attention-tile]')
  const boxes = () =>
    tiles.evaluateAll((els) =>
      els.map((el) => {
        const box = el.getBoundingClientRect()
        return { top: Math.round(box.top), width: Math.round(box.width) }
      }),
    )

  // Seven signals and the default view: eight on one row where the card can hold eight cells.
  await page.setViewportSize({ width: 1300, height: 900 })
  await page.goto('/app?board=b-atlas&view=dashboard')
  await expect(tiles).toHaveCount(8)
  expect(new Set((await boxes()).map((box) => box.top)).size, 'all eight on one row').toBe(1)

  // A middle width gives two rows of four, and narrow gives four pairs: eight divides evenly, so
  // the grid's gap ground is never left showing as an empty cell.
  await page.setViewportSize({ width: 1000, height: 900 })
  await page.waitForTimeout(200)
  expect(new Set((await boxes()).map((box) => box.top)).size, 'two rows of four').toBe(2)
  await page.setViewportSize({ width: 700, height: 900 })
  await page.waitForTimeout(200)
  const narrow = await boxes()
  expect(new Set(narrow.map((box) => box.top)).size, 'four pairs').toBe(4)
  expect(new Set(narrow.map((box) => box.width)).size, 'every cell is the same width').toBe(1)

  // All issues is the default and the way back from any signal filter.
  const all = page.locator('[data-attention-tile="all"]')
  await expect(all).toHaveAttribute('aria-pressed', 'true')
  await page.locator('[data-attention-tile="blocked"]').click()
  await expect(all).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('[data-attention-summary]')).toContainText('Blocked')
  await all.click()
  await expect(all).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-attention-summary]')).toContainText('need a look')
})

test('Needs attention shows priority, and the urgent work leads', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=dashboard')
  const attention = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Needs attention' }) })
  await expect(attention.getByRole('columnheader', { name: 'Priority' })).toBeVisible()
  await expect(attention.locator('[data-priority="urgent"]').first()).toContainText('Urgent')

  const rows = attention.locator('tbody tr[data-item-row]')
  await expect(rows.first().locator('[data-priority]')).toHaveAttribute('data-priority', 'urgent')
  // Status is the lowest-level column, not the whole lane path: the dashboard is read away from
  // the board, so its ancestors would be context the reader cannot see.
  const sso = rows.filter({ hasText: 'Add SSO for enterprise tenants' })
  await expect(sso.locator('td').nth(2)).toHaveText('Dev')
  // Not Started work with no owner is not a finding; In Progress work is.
  const notStarted = rows.filter({ hasText: 'Migrate invoice numbering' })
  await expect(notStarted).not.toContainText('Unowned')
})

test('attention card titles share a left edge under their type', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=dashboard')
  const attention = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Needs attention' }) })
  const titles = attention.locator('[data-attention-title]')
  await expect(titles.first()).toBeVisible()
  const lefts = await titles.evaluateAll((elements) =>
    elements.map((element) => Math.round(element.getBoundingClientRect().left)),
  )
  expect(new Set(lefts).size, 'every title starts in the same column').toBe(1)
})

test('the initiatives table has a section header of its own', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=dashboard')

  // The page reads as three answers — Time in column, Initiatives, Needs attention — rather than
  // a board header followed by an unexplained table.
  const heading = page.getByRole('heading', { name: 'Initiatives', exact: true })
  await expect(heading).toBeVisible()
  await expect(page.getByText('Rolled up from the work below')).toBeVisible()

  const status = page.getByRole('columnheader', { name: 'Status' }).first()
  const head = (await heading.boundingBox())!
  const column = (await status.boundingBox())!
  expect(column.y, 'the table sits under its header').toBeGreaterThan(head.y)
})

test('the Dates column names the plan and the promise separately', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=dashboard')

  const row = page.locator('[data-item-row="init-signup-redesign"]')
  const target = row.locator('[data-date="target"]')
  const due = row.locator('[data-date="due"]')

  // The plan reaches December; the promise was November, and that is why the row is late.
  await expect(target).toContainText('Target')
  await expect(target).toContainText('Dec 31, 2026')
  await expect(due).toContainText('Due')
  await expect(due).toContainText('Nov 4, 2026')
  await expect(due).toContainText(/overdue/)

  // Neither line stands in for the other.
  expect(await target.innerText()).not.toContain('Nov 4, 2026')
  expect(await due.innerText()).not.toContain('Dec 31, 2026')
})

test('health separates the level from the warnings behind it', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=dashboard')
  const row = page.locator('[data-item-row="init-revenue"]')
  const level = row.locator('[data-health-level]')
  await expect(level).toHaveText(/At risk/i)
  await expect(level).toHaveClass(/uppercase/)
  const warnings = row.locator('[data-health-warnings]')
  await expect(warnings).toBeVisible()
  await expect(warnings.locator('[data-health-warning]')).not.toHaveCount(0)
  await expect(warnings.getByText('1 blocked')).toBeVisible()
  // A reason that names particular cards names them, so the reader can see the work it means.
  await expect(warnings.locator('[data-health-warning="uncommitted"]')).toHaveAttribute(
    'title',
    /Split the pricing experiment framework/,
  )
})

test('the initiatives table does not repeat the child pips', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=dashboard')
  const row = page.locator('[data-item-row="init-revenue"]')

  // Progress is the Work progress column and issues are the Health column; the initiative cell
  // keeps the child count, not a second set of pips.
  await expect(row.locator('[data-child-pip]')).toHaveCount(0)
  await expect(row.locator('td').first()).toContainText('1 child initiative')
})

test('a parent initiative warning is visible on the child card', async ({ page }) => {
  await page.goto('/app?board=b-nova&item=st-cost-attribution')
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()

  // The initiative says one card below is still in Backlog; opening that card now says the same.
  const parentWarnings = panel.locator('[data-parent-warnings]')
  await expect(parentWarnings).toBeVisible()
  await expect(parentWarnings).toContainText('1 backlog')
  await expect(parentWarnings).toContainText('still in Backlog while this initiative is committed')
})

test('the target range shares the due value column and never breaks a date', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=dashboard')
  const row = page.locator('[data-item-row="init-revenue"]')
  const target = row.locator('[data-date="target"]')
  const due = row.locator('[data-date="due"]')

  const parts = target.locator('[data-date-part]')
  await expect(parts).toHaveCount(2)
  for (const part of await parts.all()) {
    const box = (await part.boundingBox())!
    expect(box.height, 'a date stays on one line').toBeLessThan(20)
  }
  // Both rows are the same three-track grid, so their values begin at the same left edge.
  const targetValue = target.locator(':scope > span').nth(2)
  const dueValue = due.locator(':scope > span').nth(2)
  const [targetBox, dueBox] = [await targetValue.boundingBox(), await dueValue.boundingBox()]
  expect(Math.round(targetBox!.x)).toBe(Math.round(dueBox!.x))
})

test('an overdue due date keeps its promise and its note on one line', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=dashboard')
  // No seeded initiative is overdue, so move this one's promise into the past the way other
  // specs change demo state: edit the persisted slice, then reload to derive the new reading.
  // The demo seeds into localStorage on boot, which can land after `goto` returns; wait for the
  // item to exist before asking to change it.
  await page.waitForFunction(() => {
    try {
      const raw = localStorage.getItem('kanbantoolkit-state-v3')
      if (!raw) return false
      const parsed = JSON.parse(raw) as { state?: { items?: Array<{ id: string }> } }
      return Boolean(parsed.state?.items?.some((item) => item.id === 'init-signup-redesign'))
    } catch {
      return false
    }
  })
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as { state?: { items?: Array<{ id: string; dueDate?: string }> } }
    const item = parsed.state?.items?.find((i) => i.id === 'init-signup-redesign')
    if (!item) return false
    item.dueDate = new Date(Date.now() - 10 * 86_400_000).toISOString().slice(0, 10)
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)
  await page.reload()

  const due = page.locator('[data-item-row="init-signup-redesign"] [data-date="due"]')
  await expect(due).toContainText(/overdue/)
  const value = due.locator(':scope > span').nth(2)
  const box = (await value.boundingBox())!
  expect(box.height, 'the date and its overdue note share one line').toBeLessThan(20)
})

test('the status level and the health level start on the same line', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=dashboard')
  const row = page.locator('[data-item-row="init-revenue"]')
  // This row has a warning line under its health level — the case where the two pills drifted.
  await expect(row.locator('[data-health-warnings]')).toBeVisible()
  const status = (await row.locator('[data-status-level]').boundingBox())!
  const health = (await row.locator('[data-health-level]').boundingBox())!
  expect(Math.abs(status.y - health.y)).toBeLessThan(2)
})
