import { expect, test } from '@playwright/test'

test('an In Progress status pill stays on one line', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=dashboard')
  await expect(page.getByRole('columnheader', { name: 'Status' }).first()).toBeVisible()

  const pill = page.locator('td').getByText('In Progress', { exact: true }).first()
  await expect(pill).toBeVisible()
  // The cell is narrow; without nowrap the two words break and the pill grows into a block.
  await expect(pill).toHaveCSS('white-space', 'nowrap')
  // Pale ground, dark label: a status is read at a glance, not squinted at.
  await expect(pill).toHaveClass(/bg-indigo-50/)
  await expect(pill).toHaveClass(/text-indigo-800/)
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

  // Eight signals and the default view: nine on one row where the card can hold nine cells.
  await page.setViewportSize({ width: 1300, height: 900 })
  await page.goto('/app?board=b-atlas&view=dashboard')
  await expect(tiles).toHaveCount(9)
  expect(new Set((await boxes()).map((box) => box.top)).size, 'all nine on one row').toBe(1)

  // Every label stays on one line inside its tile, including "Late sub-task", so the counts align.
  const fit = await tiles.evaluateAll((els) =>
    els.map((el) => {
      const label = el.querySelector<HTMLElement>(':scope > span')!
      const count = el.querySelectorAll<HTMLElement>(':scope > span')[1]!
      const style = getComputedStyle(el)
      const content =
        el.getBoundingClientRect().width - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight)
      return {
        label: label.getBoundingClientRect().width,
        content,
        labelHeight: Math.round(label.getBoundingClientRect().height),
        countTop: Math.round(count.getBoundingClientRect().top),
      }
    }),
  )
  expect(new Set(fit.map((tile) => tile.labelHeight)).size, 'every label is one line').toBe(1)
  expect(new Set(fit.map((tile) => tile.countTop)).size, 'every count lines up').toBe(1)
  for (const tile of fit) expect(tile.label).toBeLessThanOrEqual(tile.content + 0.5)

  // Below that, three to a row: nine divides by three, so the grid's gap ground is never left
  // showing as an empty cell at any width.
  await page.setViewportSize({ width: 1000, height: 900 })
  await expect.poll(async () => new Set((await boxes()).map((box) => box.top)).size, 'three rows of three').toBe(3)
  await page.setViewportSize({ width: 700, height: 900 })
  await expect.poll(async () => new Set((await boxes()).map((box) => box.top)).size, 'three rows of three').toBe(3)
  const narrow = await boxes()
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

test('a program dashboard separates its own initiatives from linked attention', async ({ page }) => {
  await page.goto('/app?board=b-delivery&view=dashboard')
  await expect(page.getByText(/The initiatives this board tracks/)).toBeVisible()
  // A program holds no cards; in their place, the linked boards' initiatives are summarised.
  await expect(page.getByRole('heading', { name: 'Linked work' })).toBeVisible()
  await expect(page.getByText('Initiatives from the boards this program links.')).toBeVisible()
  const linkedWork = page.locator('[data-linked-work-board]')
  await expect(linkedWork).toHaveCount(2)
  await expect(linkedWork.filter({ hasText: 'Team Atlas' })).toBeVisible()
  await expect(linkedWork.filter({ hasText: 'Team Nova' })).toBeVisible()
  // Linked work summary keeps to status counts; an attention count belongs to the board's own
  // dashboard, whose Needs attention reads that board's population.
  await expect(linkedWork.filter({ hasText: /need(s)? attention/i })).toHaveCount(0)
  await expect(page.getByText('Cards per column, and how long they have sat there.')).toHaveCount(0)

  const own = page
    .locator('table')
    .filter({ has: page.getByRole('columnheader', { name: 'Initiative' }) })
    .first()
  await expect(own.locator('[data-item-row="init-checkout"]')).toBeVisible()
  await expect(own.locator('[data-item-row="init-data"]')).toBeVisible()

  const attention = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Needs attention' }) })
  await expect(attention.locator('[data-attention-tile="all"]')).toContainText('All linked')
  await expect(attention.getByRole('columnheader', { name: 'Initiative' })).toBeVisible()
  // The program's own initiatives are not repeated as linked work.
  await expect(attention.locator('[data-item-row="init-checkout"]')).toHaveCount(0)
  await expect(attention.locator('[data-item-row="init-data"]')).toHaveCount(0)

  // The linked rows say which board they came from, and include the linked initiative that needs a look.
  await expect(attention.locator('[data-attention-board]').first()).toHaveText(/Team (Atlas|Nova)/)
  await expect(attention).toContainText('Team Atlas')
  await expect(attention).toContainText('Team Nova')
  await expect(attention.locator('[data-item-row="init-signup-redesign"]')).toBeVisible()

  // Linked initiatives carry the same status pill as the Initiatives table, not plain text.
  const trialStatus = attention.locator('[data-item-row="init-trial"] [data-attention-status="committed"]')
  await expect(trialStatus).toHaveText('Committed')
  await expect(trialStatus).toHaveClass(/bg-slate-100/)
})

test('a coordination dashboard filters its initiatives instead of listing them twice', async ({ page }) => {
  await page.goto('/app?board=b-strategy&view=dashboard')
  const attention = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Needs attention' }) })

  // The band is a filter over the Initiatives table, not a second table of the same rows.
  await expect(attention.getByRole('table')).toHaveCount(0)
  const all = attention.locator('[data-attention-tile="all"]')
  await expect(all).toContainText('All warnings')
  await expect(all).not.toHaveAttribute('aria-pressed', 'true')

  const rows = page
    .locator('table')
    .filter({ has: page.getByRole('columnheader', { name: 'Initiative' }) })
    .locator('tbody tr[data-item-row]')
  // The default table is every mapped initiative; both mapped outcomes carry a warning.
  await expect(rows).toHaveCount(2)

  // All warnings means every initiative that carries any warning, not every initiative.
  await all.click()
  await expect(all).toHaveAttribute('aria-pressed', 'true')
  await expect(rows).toHaveCount(2)
  await expect(page.locator('[data-attention-summary]')).toContainText('All warnings')
  await expect(page.locator('[data-attention-summary]')).toContainText('2 of 2 initiatives')

  await all.click()
  await expect(rows).toHaveCount(2)

  const blocked = attention.locator('[data-attention-tile="blocked"]')
  await blocked.click()
  await expect(rows).toHaveCount(1)
  await expect(page.locator('[data-attention-summary]')).toContainText('Blocked')
  await expect(page.locator('[data-attention-summary]')).toContainText('1 of 2 initiatives')

  await blocked.click()
  await expect(rows).toHaveCount(2)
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
  // The attention table uses the same stage pill as the Initiatives table, even when the row
  // names a more specific lane like Dev.
  const statusPill = sso.locator('[data-attention-status="inProgress"]')
  await expect(statusPill).toHaveText('Dev')
  await expect(statusPill).toHaveClass(/bg-indigo-50/)
  // Committed work with no owner is not a finding; In Progress work is.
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

test('a team dashboard keeps its section headers free of explanatory filler', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=dashboard')
  for (const heading of ['Time in column', 'Needs attention', 'Initiatives']) {
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
  }
  for (const filler of [
    'Cards per column, and how long they have sat there.',
    'Every initiative this board reads, with its work rolled up, its plan, its due date and its health.',
    'Unfinished work on this board. Pick a signal to narrow the list.',
  ]) {
    await expect(page.getByText(filler)).toHaveCount(0)
  }
})

test('Time in column fills every flow row and reads Discovery beside delivery', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 })
  await page.goto('/app?board=b-atlas&view=dashboard')
  const section = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Time in column' }) })
  const flows = section.locator('[data-column-flow]')
  await expect(flows).toHaveCount(3)
  await expect(flows.first()).toContainText('Discovery')

  // Every flow has one filled cell per top-level column — no blank fourth cell showing the gap ground.
  for (const flow of await flows.all()) {
    const cells = flow.locator('[data-column-cell]')
    await expect(cells).toHaveCount(3)
    const grid = flow.locator('[data-column-grid]')
    const tracks = await grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length)
    expect(tracks).toBe(3)
    const [gridBox, firstBox, lastBox] = [
      await grid.boundingBox(),
      await cells.first().boundingBox(),
      await cells.last().boundingBox(),
    ]
    expect(Math.abs(firstBox!.x - gridBox!.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(lastBox!.x + lastBox!.width - (gridBox!.x + gridBox!.width))).toBeLessThanOrEqual(1)
  }

  // Discovery reads as its own flow: Ideas, Explore and Ready to commit with option counts and ages,
  // plus a summary of open options, ready-to-commit options and the oldest option.
  const discovery = section.locator('[data-column-flow="flow-b-atlas-discovery"]')
  const summary = discovery.locator('[data-discovery-summary]')
  await expect(summary).toContainText('3 open options')
  await expect(summary).toContainText('0 ready to commit')
  await expect(summary).toContainText(/oldest \d+d/)
  const cells = discovery.locator('[data-column-cell]')
  for (const name of ['Ideas', 'Explore', 'Ready to commit']) {
    await expect(cells.filter({ hasText: name })).toHaveCount(1)
  }
  await expect(cells.first()).toContainText(/options/)
  const cards = section.locator('[data-column-flow="flow-b-atlas-cards"]')
  await expect(cards.locator('[data-column-cell]').first()).toContainText(/cards/)

  // The Initiatives table and Needs attention remain delivery-only: no discovery option enters them.
  const options = ['Add usage-based billing events', 'Split the pricing experiment framework', 'Instrument the trial funnel']
  for (const title of options) {
    await expect(page.locator('[data-item-row]').filter({ hasText: title })).toHaveCount(0)
    await expect(page.locator('[data-attention-tile]').filter({ hasText: title })).toHaveCount(0)
  }
  await expect(page.getByRole('heading', { name: 'Initiatives', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Needs attention', exact: true })).toBeVisible()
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
  // Discovery options beneath an initiative never raise a delivery health warning.
  await expect(warnings.locator('[data-health-warning="uncommitted"]')).toHaveCount(0)
})

test('the initiatives table does not repeat the child pips', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=dashboard')
  const row = page.locator('[data-item-row="init-revenue"]')

  // Progress is the Work progress column and issues are the Health column; the initiative cell
  // keeps the child count, not a second set of pips.
  await expect(row.locator('[data-child-pip]')).toHaveCount(0)
  await expect(row.locator('td').first()).toContainText('1 child initiative')
})

test('an initiative row shows its board category when one is set', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=dashboard')
  const attention = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Needs attention' }) })
  const category = attention.locator('[data-attention-category]').first()
  await expect(category).toBeVisible()
  await expect(category).toHaveText('Workstream')
})

test('a discovery option carries no parent delivery warning', async ({ page }) => {
  await page.goto('/app?board=b-nova&item=st-cost-attribution')
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()

  // Discovery work is outside delivery health: its parent initiative raises no warning about it.
  await expect(panel.locator('[data-parent-warnings]')).toHaveCount(0)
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

  // The Target label keeps clear of its calendar mark instead of pressing against it.
  const labelRight = await target.locator(':scope > span').nth(0).evaluate((el) => {
    const range = document.createRange()
    range.selectNodeContents(el)
    return range.getBoundingClientRect().right
  })
  const iconBox = (await target.locator(':scope > span').nth(1).locator('svg').boundingBox())!
  expect(iconBox.x - labelRight, 'Target has room before its calendar icon').toBeGreaterThanOrEqual(8)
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

test('an initiative’s own past planned start is a Late start in Health and the drawer', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=dashboard')
  await expect(page.locator('[data-item-row="init-trial"]')).toBeVisible()

  // Give committed Trial experience a past planned start, a passed promise before its planned
  // finish, so its own warnings can be compared with the Health column.
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as { state?: { items?: Array<Record<string, unknown>> } }
    const item = parsed.state?.items?.find((entry) => entry.id === 'init-trial')
    if (!item) return false
    const iso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)
    item.targetStartDate = iso(-10)
    item.targetEndDate = iso(30)
    item.dueDate = iso(-2)
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)
  await page.reload()

  const row = page.locator('[data-item-row="init-trial"]')
  await expect(row.locator('[data-health-level]')).toHaveText(/At risk|Watch/i)
  await expect(row.locator('[data-health-warning="ownLateStart"]')).toContainText('Late start')
  await expect(row.locator('[data-health-warning="ownOverdue"]')).toContainText('Overdue')
  await expect(row.locator('[data-health-warning="ownDueBeforeTarget"]')).toContainText('Due before target')

  await row.locator('td').first().click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  const [healthLabels, drawerLabels] = await Promise.all([
    row.locator('[data-health-warning]').evaluateAll((nodes) =>
      nodes.map((node) => node.textContent?.trim() ?? '').sort(),
    ),
    panel.locator('[data-card-warnings] [data-initiative-warning-label]').evaluateAll((labels) =>
      labels.map((label) => label.textContent?.trim() ?? '').sort(),
    ),
  ])
  expect(drawerLabels).toContain('Late start')
  expect(drawerLabels).toEqual(healthLabels)
})

test('every warning in an initiative drawer is in the dashboard Health column', async ({ page }) => {
  for (const boardId of ['b-atlas', 'b-lob', 'b-nova']) {
    await page.goto(`/app?board=${boardId}&view=dashboard`)
    const table = page
      .locator('table')
      .filter({ has: page.getByRole('columnheader', { name: 'Work progress' }) })
      .first()
    await expect(table).toBeVisible()
    const rows = table.locator('tbody tr[data-item-row]')
    await expect(rows.first()).toBeVisible()
    const ids = await rows.evaluateAll((entries) => entries.map((entry) => entry.getAttribute('data-item-row') ?? ''))
    expect(ids.length, boardId).toBeGreaterThan(0)
    for (const id of ids) {
      const row = page.locator(`[data-item-row="${id}"]`).filter({ has: page.locator('[data-health-level]') }).first()
      const healthLabels = await row.locator('[data-health-warning]').evaluateAll((nodes) =>
        nodes.map((node) => node.textContent?.trim() ?? '').sort(),
      )
      await row.locator('td').first().click()
      const panel = page.locator('[data-item-panel]')
      await expect(panel).toBeVisible()
      const drawerLabels = await panel.locator('[data-card-warnings] [data-initiative-warning-label]').evaluateAll((labels) =>
        labels.map((label) => label.textContent?.trim() ?? '').sort(),
      )
      expect(drawerLabels, `${boardId}/${id}`).toEqual(healthLabels)
      await page.keyboard.press('Escape')
      await expect(panel).toHaveCount(0)
    }
  }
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
