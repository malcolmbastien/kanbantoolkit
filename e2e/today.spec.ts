import { expect, test } from '@playwright/test'
import { chooseBoardView, dropAtEnd, openBoard } from './support'

/**
 * Today: the workspace's daily reading. It is derived from the demo's cards, watches and local
 * recent-board history; it stores no new dashboard fields.
 */
test('Today shows the personal pulse, my work, watched updates and recent boards', async ({ page }) => {
  await page.goto('/app?view=today')
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
  await expect(page.locator('[data-title-icon="today"] svg')).toHaveClass(/lucide-calendar-check/)
  await expect(page).toHaveURL(/view=today/)
  const rail = page.locator('[data-home-rail]')
  await expect(rail).toBeVisible()
  await expect(rail.getByRole('navigation', { name: 'Workspace home sections' }).getByRole('button', { name: 'Today' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(page.locator('[data-today-stat="high"]')).toContainText('High Priority')
  await expect(page.locator('[data-today-stat="open"]')).toContainText('Open issues')
  await expect(page.getByText('Open cards', { exact: true })).toHaveCount(0)
  await expect(page.getByText('All issues', { exact: true })).toHaveCount(0)
  await expect(page.locator('[data-today-stat="overdue"]')).toBeVisible()
  await expect(page.locator('[data-today-stat="blocked"]')).toBeVisible()

  // Today is personal: only My work, watched updates and recent boards. The broad workspace
  // Deadlines and Boards needing attention panels are gone.
  await expect(page.getByRole('heading', { name: 'My work' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Deadlines' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Boards needing attention' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Watched updates' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Recent boards' })).toBeVisible()
  // The header and helper rows stay concise: no tagline, signal instruction or extra explanation.
  for (const removed of [
    'Your assigned and watched work in one reading.',
    'Pick a signal to narrow the list.',
    'by planned start',
  ]) {
    await expect(page.getByText(removed)).toHaveCount(0)
  }
  // Recent boards leads the view, so busier sections never push it off the bottom.
  const recentHeading = (await page.getByRole('heading', { name: 'Recent boards' }).boundingBox())!
  const myWorkHeading = (await page.getByRole('heading', { name: 'My work' }).boundingBox())!
  expect(recentHeading.y).toBeLessThan(myWorkHeading.y)

  // The demo picker sets whose work is shown; there is no Upcoming/Overdue/Completed tab row.
  await page.getByLabel('Whose work to show').selectOption({ label: 'Maya Blake' })
  await expect(page.locator('[data-today-my-tab]')).toHaveCount(0)
  await expect(page.getByRole('tablist', { name: 'My work groups' })).toHaveCount(0)
  await expect(page.locator('[data-today-item]')).not.toHaveCount(0)
  const openCount = await page.locator('[data-today-item]').count()
  await expect(rail.locator('[data-today-rail-all]')).toHaveText(String(openCount))
  const urgentCount = await page.locator('[data-today-item]').evaluateAll(
    (rows) => rows.filter((row) => row.querySelector('[data-today-signal="overdue"], [data-today-signal="blocked"]')).length,
  )
  const railDivider = rail.locator('[data-today-rail-divider]')
  if (urgentCount > 0) {
    const allBox = (await rail.locator('[data-today-rail-all]').boundingBox())!
    const dividerBox = (await railDivider.boundingBox())!
    const urgentBox = (await rail.locator('[data-today-rail-urgent]').boundingBox())!
    await expect(rail.locator('[data-today-rail-urgent]')).toHaveText(String(urgentCount))
    expect(allBox.x + allBox.width).toBeLessThanOrEqual(dividerBox.x)
    expect(dividerBox.x + dividerBox.width).toBeLessThanOrEqual(urgentBox.x)
  } else {
    await expect(rail.locator('[data-today-rail-urgent]')).toHaveCount(0)
    await expect(railDivider).toHaveCount(0)
  }
  // Type badges reserve no empty icon slot: labels without an icon sit flush after the badge pad.
  await expect(page.locator('[data-today-view] [data-type-icon-slot]')).toHaveCount(0)
  const openIssues = page.locator('[data-today-stat="open"]')
  await expect(openIssues).toBeVisible()
  await expect(openIssues).toContainText('Open issues')
  await expect(openIssues.locator('[data-today-stat-value]')).toHaveText(String(openCount))
  await expect(openIssues).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-attention-summary]')).toContainText(`Open issues · ${openCount} item`)
  await expect(page.locator('[data-today-my-table] thead')).not.toContainText('Start')
  await expect(page.locator('[data-today-my-table] thead')).toContainText('Item')
  await expect(page.locator('[data-today-my-table] thead')).toContainText('Priority')
  await expect(page.locator('[data-today-my-table] thead')).toContainText('Status')
  await expect(page.locator('[data-today-my-table] thead')).toContainText('Due')
  await expect(page.locator('[data-today-my-table] thead')).toContainText('Signals')
  await expect(page.locator('[data-today-my-table] [data-today-start]')).toHaveCount(0)

  // High Priority replaces the old Open cards tile and counts both urgent and high priority work.
  const highPriority = page.locator('[data-today-stat="high"]')
  const highCount = await page.locator('[data-today-item]').evaluateAll((rows) =>
    rows.filter((row) => {
      const priority = row.querySelector('[data-priority]')?.getAttribute('data-priority')
      return priority === 'urgent' || priority === 'high'
    }).length,
  )
  expect(highCount).toBeGreaterThan(0)
  await expect(highPriority.locator('[data-today-stat-value]')).toHaveText(String(highCount))
  // High Priority carries a soft warm accent distinct from the neutral Open issues cell and the red warnings.
  await expect(highPriority.locator('svg').first()).toHaveClass(/text-orange-700/)
  const highBg = await highPriority.evaluate((element) => getComputedStyle(element).backgroundColor)
  const openBg = await openIssues.evaluate((element) => getComputedStyle(element).backgroundColor)
  const overdueBg = await page.locator('[data-today-stat="overdue"]').evaluate((element) => getComputedStyle(element).backgroundColor)
  expect(highBg).not.toBe(openBg)
  expect(highBg).not.toBe(overdueBg)
  await highPriority.click()
  await expect(highPriority).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-today-my-filter="high"]')).toBeVisible()
  await expect(page.locator('[data-today-my-filter]')).toContainText('High Priority')
  await expect(page.locator('[data-today-item]')).toHaveCount(highCount)
  const priorities = await page
    .locator('[data-today-item] [data-priority]')
    .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-priority')))
  expect(priorities).toHaveLength(highCount)
  expect(priorities.every((priority) => priority === 'urgent' || priority === 'high')).toBe(true)
  await openIssues.click()
  await expect(openIssues).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-today-item]')).toHaveCount(openCount)

  // A pulse card narrows the My work table; the count and list agree, and Open issues or Clear
  // filter restores the full open-work list.
  const overdue = page.locator('[data-today-stat="overdue"]')
  const overdueCount = Number(await overdue.locator('[data-today-stat-value]').innerText())
  await overdue.click()
  await expect(overdue).toHaveAttribute('aria-pressed', 'true')
  await expect(openIssues).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('[data-today-my-filter="overdue"]')).toBeVisible()
  await expect(page.locator('[data-today-my-filter]')).toContainText('Overdue')
  await expect(page.locator('[data-today-item]')).toHaveCount(overdueCount)
  await openIssues.click()
  await expect(openIssues).toHaveAttribute('aria-pressed', 'true')
  await expect(overdue).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('[data-today-my-filter]')).toHaveCount(0)
  await expect(page.locator('[data-today-item]')).toHaveCount(openCount)
  await overdue.click()
  await page.getByRole('button', { name: 'Clear filter' }).click()
  await expect(overdue).toHaveAttribute('aria-pressed', 'false')
  await expect(openIssues).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-today-my-filter]')).toHaveCount(0)
  await expect(page.locator('[data-today-item]')).toHaveCount(openCount)
  await expect(page.locator('[data-attention-summary]')).toContainText('Open issues')

  // Today is not a top-bar workspace view; the logo still returns to Workspace Home.
  await expect(page.locator('[data-workspace-nav]')).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Workspace views' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Kanban Toolkit' }).click()
  await expect(page.getByRole('heading', { name: 'Workspace Home' })).toBeVisible()
})

test('a My work row opens the drawer on Today while Open goes to the board', async ({ page }) => {
  await page.goto('/app?view=today')
  await page.getByLabel('Whose work to show').selectOption({ label: 'Maya Blake' })
  const row = page.locator('[data-today-item]').first()
  const itemId = (await row.getAttribute('data-today-item')) ?? ''
  const title = (await row.locator('td button').first().innerText()).trim()
  expect(itemId).not.toBe('')
  expect(title).not.toBe('')

  // A row's ordinary cells open the side drawer without leaving Today.
  await row.locator('td').nth(1).click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel).toHaveAttribute('aria-label', `Card details: ${title}`)
  await expect(page.locator('[data-today-view]')).toBeVisible()
  await expect(page).toHaveURL(/view=today/)
  await expect(page).toHaveURL(new RegExp(`item=${itemId}`))

  // Pressing another row switches the open drawer without dismissing it on mousedown.
  const second = page.locator('[data-today-item]').nth(1)
  const secondId = (await second.getAttribute('data-today-item')) ?? ''
  const secondTitle = (await second.locator('td button').first().innerText()).trim()
  await second.locator('td').nth(1).hover()
  await page.mouse.down()
  await expect(panel).toBeVisible()
  await expect(panel).toHaveAttribute('aria-label', `Card details: ${title}`)
  await page.mouse.up()
  await expect(panel).toBeVisible()
  await expect(panel).toHaveAttribute('aria-label', `Card details: ${secondTitle}`)
  await expect(page).toHaveURL(new RegExp(`item=${secondId}`))
  await expect(page.locator('[data-today-view]')).toBeVisible()
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toHaveCount(0)

  // The title is part of the row too, so it opens the same drawer.
  await row.locator('td button').first().click()
  await expect(panel).toBeVisible()
  await expect(page).toHaveURL(/view=today/)
  await panel.getByRole('button', { name: 'Close' }).click()

  // The row's Open button is the way to the board.
  await row.getByRole('button', { name: /^Open / }).click()
  await expect(page.locator('[data-workflow]').first()).toBeVisible()
  await expect(page.locator('[data-today-view]')).toHaveCount(0)
  await expect(panel).toHaveAttribute('aria-label', `Card details: ${title}`)
})

test('Today and Files are reachable from the workspace dashboard, the rail and the command palette', async ({ page }) => {
  await openBoard(page)
  await expect(page.locator('[data-workspace-nav]')).toHaveCount(0)

  // A board's Dashboard is not the door: Workspace Home is.
  await chooseBoardView(page, 'Dashboard')
  await expect(page.locator('[data-dashboard-view]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Kanban Toolkit' }).click()
  await expect(page.getByRole('heading', { name: 'Workspace Home' })).toBeVisible()
  const views = page.locator('[data-home-rail]').getByRole('navigation', { name: 'Workspace home sections' })
  await expect(views).toBeVisible()
  await expect(page.locator('[data-home-actions]').getByRole('button', { name: /^(Today|Files)/ })).toHaveCount(0)
  const todayLink = views.getByRole('button', { name: 'Today' })
  const filesLink = views.getByRole('button', { name: 'Files' })
  await expect(todayLink).toBeVisible()
  await expect(filesLink).toBeVisible()
  await todayLink.click()
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
  await expect(page.locator('[data-workspace-nav]')).toHaveCount(0)

  await page.getByRole('button', { name: 'Kanban Toolkit' }).click()
  await expect(page.getByRole('heading', { name: 'Workspace Home' })).toBeVisible()
  await filesLink.click()
  await expect(page.getByRole('heading', { name: 'Files', exact: true })).toBeVisible()
  await expect(page.locator('[data-workspace-nav]')).toHaveCount(0)

  // The command palette also reaches Today, Files and Workspace Home.
  await page.keyboard.press('Control+k')
  const palette = page.getByRole('dialog', { name: 'Command palette' })
  const query = palette.getByLabel('Command palette query')
  await expect(query).toBeVisible()
  await query.fill('Today')
  await palette.locator('[data-palette-entry="action:today"]').click()
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()

  await page.keyboard.press('Control+k')
  await expect(query).toBeVisible()
  await query.fill('Files')
  await palette.locator('[data-palette-entry="action:files"]').click()
  await expect(page.getByRole('heading', { name: 'Files', exact: true })).toBeVisible()

  await page.keyboard.press('Control+k')
  await expect(query).toBeVisible()
  await query.fill('Workspace Home')
  await palette.locator('[data-palette-entry="action:workspace-home"]').click()
  await expect(page.getByRole('heading', { name: 'Workspace Home' })).toBeVisible()
})

test('a watched card is managed in the watched table, and its activity feed row opens the card', async ({ page }) => {
  await page.goto('/app?view=today')
  await expect(page.getByRole('heading', { name: 'Watched cards', exact: true })).toBeVisible()
  await expect(page.getByText('Watch a card from its Overview panel.', { exact: true })).toBeVisible()
  await expect(page.getByText('Watch a card or initiative.', { exact: true })).toBeVisible()
  await expect(page.getByText(/it will appear here so you can see and manage what you follow/)).toHaveCount(0)
  await expect(page.getByText(/activity on it will show up here/)).toHaveCount(0)
  await expect(page.locator('[data-today-watch-table]')).toHaveCount(0)

  await openBoard(page)
  const card = page.locator('[data-workflow="cards"] [data-card-id]').first()
  const id = (await card.getAttribute('data-card-id')) ?? ''
  expect(id).not.toBe('')
  await card.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Watch this item' }).click()
  const title = (await panel.getAttribute('aria-label'))?.replace(/^Card details:\s*/, '') ?? ''
  await panel.getByRole('button', { name: 'Close' }).click()

  await dropAtEnd(page, id, 'Done')
  await page.getByRole('button', { name: 'Kanban Toolkit' }).click()
  await expect(page.getByRole('heading', { name: 'Workspace Home' })).toBeVisible()
  await page.locator('[data-home-rail]').getByRole('button', { name: 'Today' }).click()
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()

  // The watched cards table lists the card plainly so the list can be seen and managed.
  const watchedTable = page.locator('[data-today-watch-table]')
  await expect(watchedTable).toBeVisible()
  await expect(watchedTable.locator('thead')).not.toContainText('Start')
  await expect(watchedTable.locator('[data-today-watched-start]')).toHaveCount(0)
  const watchedRow = watchedTable.locator(`[data-today-watched-card="${id}"]`)
  await expect(watchedRow).toContainText(title)
  await expect(watchedRow).toContainText('Team Atlas')
  await expect(watchedRow).toContainText('Done')

  // Watched updates read as an activity feed row — no inbox unread dots or Mark all read.
  const update = page.locator('[data-today-watch-row="item.moved"]').first()
  await expect(update).toContainText(`moved ${title}`)
  await expect(page.getByRole('button', { name: 'Mark all read' })).toHaveCount(0)
  await update.click()
  await expect(page.locator('[data-item-panel]')).toHaveAttribute('aria-label', `Card details: ${title}`)

  // Managing the list: Stop watching removes the card and its updates from Today.
  await page.locator('[data-item-panel]').getByRole('button', { name: 'Close' }).click()
  await page.goto('/app?view=today')
  await page.locator(`[data-today-unwatch="${id}"]`).click()
  await expect(page.locator(`[data-today-watched-card="${id}"]`)).toHaveCount(0)
  await expect(page.locator('[data-today-watch-row="item.moved"]')).toHaveCount(0)
})

test('Recent boards lists at most six boards with no header count or more row', async ({ page }) => {
  await page.goto('/app?view=today')
  await page.waitForFunction(() => {
    try {
      const raw = localStorage.getItem('kanbantoolkit-state-v3')
      return Boolean(raw && JSON.parse(raw).state?.boards?.length)
    } catch {
      return false
    }
  })
  const seeded = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state: {
        boards: Array<{ id: string; name: string; archived?: boolean }>
        recentBoards: Array<{ boardId: string; at: number }>
      }
    }
    const base = parsed.state.boards.find((board) => board.id === 'b-atlas')
    if (!base) return false
    // Seven valid recent boards, newest first: six fill Today, the seventh has no row or '+1'.
    const boards = [...parsed.state.boards, { ...base, id: 'b-extra', name: 'Extra Board' }]
    parsed.state.boards = boards
    parsed.state.recentBoards = boards
      .filter((board) => !board.archived)
      .slice(0, 7)
      .map((board, index) => ({ boardId: board.id, at: 100 - index }))
    localStorage.setItem(key, JSON.stringify(parsed))
    return parsed.state.recentBoards.length
  })
  expect(seeded).toBe(7)
  await page.reload()

  const panel = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Recent boards' }) })
    .first()
  await expect(panel.locator('[data-today-recent-board]')).toHaveCount(6)
  await expect(panel.locator('[data-today-count]')).toHaveCount(0)
  await expect(panel).not.toContainText(/more recent/i)
})

test('recent boards open from Today and are absent from Workspace Home', async ({ page }) => {
  await openBoard(page)
  await page.goto('/app?view=boards')
  await expect(page.locator('[data-recent-boards]')).toHaveCount(0)
  await page.goto('/app?view=today')
  const recent = page.locator('[data-today-recent-board="b-atlas"]')
  await expect(recent).toBeVisible()
  await expect(recent.locator('[data-board-kind="team"]')).toContainText('Team')
  const recentBox = (await recent.boundingBox())!
  const myWorkBox = (await page.locator('#today-my-work-title').boundingBox())!
  expect(recentBox.y).toBeLessThan(myWorkBox.y)
  await recent.click()
  await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible()
})
