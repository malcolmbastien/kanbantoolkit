import { expect, test, type Page } from '@playwright/test'
import { cardsIn, openBoard } from './support'

/**
 * The palette's verbs, on the card in hand.
 *
 * The palette navigates by default; these tests ask it to act. Every verb goes through the same
 * store action the button uses, so the assertions are about the board afterwards — an assignee on
 * the card, a refusal in the board's own words — not about a toast that could say anything.
 */

/** The demo's identity, set the way a person sets it (the picker in My work). */
async function beMaya(page: Page): Promise<void> {
  await page.goto('/app?view=mywork')
  await page.getByLabel('Whose work to show').selectOption({ label: 'Maya Blake' })
  await page.getByRole('button', { name: 'Close My work' }).click()
}

async function palette(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('Control+k')
  await expect(page.getByLabel('Command palette query')).toBeVisible()
}

test('a card is assigned to me from the palette, and the chip is on the card', async ({ page }) => {
  await openBoard(page)
  await beMaya(page)

  const [id] = await cardsIn(page, 'Committed')
  await page.locator(`[data-card-id="${id}"]`).click()
  await palette(page)
  await page.getByLabel('Command palette query').fill('assign to me')
  await page.keyboard.press('Enter')

  // The board's announcement surface says what happened, and the card carries the person.
  await expect(page.locator('[data-announcer]')).toContainText('assigned to you')
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.locator(`[data-card-id="${id}"] [title="Maya Blake"]`)).toBeVisible()
})

test('blocking from the palette asks for a reason, and the card carries it', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-pricing-cache"]').click()
  await palette(page)
  await page.getByLabel('Command palette query').fill('block')
  await page.keyboard.press('Enter')

  // The palette's box becomes the question rather than opening a second dialog.
  const reason = page.getByLabel('Why is Cache the pricing catalogue blocked?')
  await expect(reason).toBeVisible()
  await reason.fill('Needs a pricing decision')
  await page.keyboard.press('Enter')

  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.locator('[data-card-id="st-pricing-cache"]')).toContainText('Blocked')
  await expect(page.locator('[data-card-id="st-pricing-cache"]')).toContainText('Needs a pricing decision')
})

test('a move into a full block column is refused with the board’s own words', async ({ page }) => {
  await openBoard(page)

  // Make Atlas refuse a full lane, and make its Done cell full. Written through the persisted
  // workspace because this is a board *setting*, not something a palette test should click through.
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as { state?: Record<string, unknown> } & Record<string, unknown>
    const state = (parsed.state ?? parsed) as {
      boards: Array<{ id: string; wipEnforcement?: string }>
      flows: Array<{ id: string; boardId: string; kind: string; order: number }>
      lanes: Array<{ id: string; boardId: string; flowId: string; name: string; wipLimit?: number }>
    }
    const board = state.boards.find((candidate) => candidate.id === 'b-atlas')
    const flow = state.flows.find(
      (candidate) => candidate.boardId === 'b-atlas' && candidate.kind === 'cards' && candidate.order === 0,
    )
    const done = state.lanes.find(
      (candidate) => candidate.boardId === 'b-atlas' && candidate.flowId === flow?.id && candidate.name === 'Done',
    )
    if (!board || !done) return false
    board.wipEnforcement = 'block'
    done.wipLimit = 1
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)
  await page.goto('/app?board=b-atlas')
  await expect(page.locator('[data-workflow="cards"] [data-card-id]').first()).toBeVisible()

  const [id] = await cardsIn(page, 'Committed')
  await page.locator(`[data-card-id="${id}"]`).click()
  await palette(page)
  await page.getByLabel('Command palette query').fill('move to done')
  await page.keyboard.press('Enter')

  // The move rule is the store's, and its sentence is the one a drag would have heard.
  await expect(page.locator('[data-announcer]')).toContainText('was not moved')
  await expect(page.locator('[data-announcer]')).toContainText('at its limit of 1')
  await expect(page.locator(`[data-card-id="${id}"]`)).toBeVisible()
})

test('nothing is offered that the board would refuse', async ({ page }) => {
  await openBoard(page)
  await beMaya(page)

  // Maya is already on this card, so "Assign to me" is not a verb it has.
  await page.locator('[data-card-id="st-signup-validation"]').click()
  await palette(page)
  await page.getByLabel('Command palette query').fill('assign')
  await expect(page.getByRole('button', { name: /^Assign to me/ })).toHaveCount(0)
  await page.keyboard.press('Escape')

  // An initiative's section is derived from its work, so it has no "move to Done".
  await page.locator('[data-card-id="init-signup-redesign"]').click()
  await palette(page)
  await page.getByLabel('Command palette query').fill('move to done')
  await expect(page.getByRole('button', { name: /^Move to Done/ })).toHaveCount(0)
})
test('dismissing the palette leaves a selected initiative with only its selection frame', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="init-billing"]')
  await card.click()
  await expect(page.locator('[data-item-panel]')).toBeVisible()
  await palette(page)
  await page.keyboard.press('Escape')
  await expect(page.getByLabel('Command palette query')).toHaveCount(0)
  await expect(card).toBeFocused()
  // The outer stack wrapper draws no square focus ring; the rounded selection outline stays.
  expect(await card.evaluate((el) => getComputedStyle(el).boxShadow)).toBe('none')
  const face = card.locator('[data-initiative-card]')
  await expect(face).toHaveCSS('outline-width', '3px')
  await expect(face).toHaveCSS('outline-style', 'solid')
})

test('the palette navigates workspace places, categories and labels from anywhere', async ({ page }) => {
  await openBoard(page)
  const dialog = page.getByRole('dialog', { name: 'Command palette' })
  const query = page.getByLabel('Command palette query')

  await palette(page)
  await query.fill('today')
  await dialog.locator('[data-palette-entry="action:today"]').click()
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
  await expect(page).toHaveURL(/view=today/)

  // Board views are offered only while a board is on screen.
  await page.keyboard.press('Control+k')
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('[data-palette-entry^="view:"]')).toHaveCount(0)
  await query.fill('files')
  await dialog.locator('[data-palette-entry="action:files"]').click()
  await expect(page.getByRole('heading', { name: 'Files', exact: true })).toBeVisible()
  await expect(page).toHaveURL(/view=files/)

  await page.keyboard.press('Control+k')
  await expect(query).toBeVisible()
  await query.fill('workspace home')
  await dialog.locator('[data-palette-entry="action:workspace-home"]').click()
  await expect(page.getByRole('heading', { name: 'Workspace Home' })).toBeVisible()

  await page.keyboard.press('Control+k')
  await expect(query).toBeVisible()
  await query.fill('Engineering')
  await dialog.locator('[data-palette-entry="category:cat-engineering"]').click()
  await expect(page.locator('[data-home-title]')).toHaveText('Engineering')
  await expect(page).toHaveURL(/category=cat-engineering/)

  await page.keyboard.press('Control+k')
  await expect(query).toBeVisible()
  await query.fill('Customer-facing')
  await dialog.locator('[data-palette-entry="label:label-customer-facing"]').click()
  await expect(page.locator('[data-home-title]')).toHaveText('Customer-facing')
  await expect(page).toHaveURL(/label=label-customer-facing/)
})

test('on a board the palette navigates every view and the Discovery and Delivery flows', async ({ page }) => {
  await openBoard(page)
  const dialog = page.getByRole('dialog', { name: 'Command palette' })
  const query = page.getByLabel('Command palette query')

  // Board type hints are title case in the palette.
  await palette(page)
  await query.fill('Team Atlas')
  await expect(dialog.locator('[data-palette-entry="board:b-atlas"]')).toContainText('Team board')
  await query.fill('Product Delivery')
  await expect(dialog.locator('[data-palette-entry="board:b-delivery"]')).toContainText('Program board')
  await query.fill('Company Strategy')
  await expect(dialog.locator('[data-palette-entry="board:b-strategy"]')).toContainText('Portfolio board')
  await page.keyboard.press('Escape')

  const views: Array<{ id: string; label: string; url: RegExp }> = [
    { id: 'discovery', label: 'Discovery', url: /view=discovery/ },
    { id: 'board', label: 'Delivery', url: /board=b-atlas/ },
    { id: 'dashboard', label: 'Dashboard', url: /view=dashboard/ },
    { id: 'timeline', label: 'Timeline', url: /view=timeline/ },
    { id: 'planning', label: 'Planning', url: /view=planning/ },
    { id: 'flow', label: 'Flow', url: /view=flow/ },
    { id: 'workmap', label: 'Work map', url: /view=workmap/ },
    { id: 'archive', label: 'Archive', url: /view=archive/ },
    { id: 'search', label: 'Search', url: /view=search/ },
  ]

  for (const view of views) {
    await palette(page)
    await query.fill(view.label)
    const entry = dialog.locator(`[data-palette-entry="view:${view.id}"]`)
    await expect(entry, view.label).toBeVisible()
    await entry.click()
    await expect(page).toHaveURL(view.url)
    if (view.id === 'discovery') await expect(page.locator('[data-discovery-view]')).toBeVisible()
    if (view.id === 'board') await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible()
  }
})
test('palette entries wear a type icon and left-side type label', async ({ page }) => {
  await openBoard(page)
  await palette(page)
  const dialog = page.getByRole('dialog', { name: 'Command palette' })
  const query = page.getByLabel('Command palette query')
  const cases = [
    { id: 'board:b-atlas', query: 'Team Atlas', kind: 'Board', icon: 'lucide-square-kanban' },
    { id: 'item:st-enterprise-sso', query: 'Add SSO for enterprise tenants', kind: 'Card', icon: 'lucide-square-check' },
    { id: 'action:today', query: 'Today', kind: 'Place', icon: 'lucide-house' },
    { id: 'action:shortcuts', query: 'Keyboard shortcuts', kind: 'Action', icon: 'lucide-command' },
    { id: 'view:discovery', query: 'Discovery', kind: 'View', icon: 'lucide-eye' },
    { id: 'category:cat-engineering', query: 'Engineering', kind: 'Category', icon: 'lucide-building-2' },
    { id: 'label:label-customer-facing', query: 'Customer-facing', kind: 'Label', icon: 'lucide-tag' },
  ]

  for (const item of cases) {
    await query.fill(item.query)
    const entry = dialog.locator(`[data-palette-entry="${item.id}"]`)
    await expect(entry, item.id).toBeVisible()
    await expect(entry.locator('[data-palette-kind-label]'), item.id).toHaveText(item.kind)
    await expect(entry.locator('svg').first(), item.id).toHaveClass(new RegExp(item.icon))
    const iconBox = (await entry.locator('svg').first().boundingBox())!
    const kindBox = (await entry.locator('[data-palette-kind-label]').boundingBox())!
    const labelBox = (await entry.locator('[data-palette-label]').boundingBox())!
    expect(iconBox.x, item.id).toBeLessThan(kindBox.x)
    expect(kindBox.x + kindBox.width, item.id).toBeLessThanOrEqual(labelBox.x + 1)
    const nameWeight = await entry.locator('[data-palette-label]').evaluate((el) => Number(getComputedStyle(el).fontWeight))
    const kindWeight = await entry.locator('[data-palette-kind-label]').evaluate((el) => Number(getComputedStyle(el).fontWeight))
    expect(nameWeight, item.id).toBeGreaterThan(kindWeight)
  }
})
