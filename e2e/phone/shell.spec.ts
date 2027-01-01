import { expect, test, type Locator, type Page } from '@playwright/test'
import { board, pageOverflow, smallFields, smallTargets } from './support'
import { openBoardViews } from '../support'

/**
 * The shell in a narrow window: one row on top that names the board, the views at the foot of the
 * screen, and every menu of the bar as a sheet. The wide bar is not this file's business beyond the
 * last test, which proves a wide window still has the bar it had.
 */

const STORE_KEY = 'kanbantoolkit-state-v3'
const SHELL = 'header, [data-view-bar], [data-sheet]'

const topBar = (page: Page) => page.locator('[data-top-bar]')
const picker = (page: Page) => page.locator('[data-board-picker]')
const viewBar = (page: Page) => page.getByRole('navigation', { name: 'Views' })
const sheet = (page: Page) => page.locator('[data-sheet]')
const more = (page: Page) => page.getByRole('button', { name: 'More actions' })

async function openAtlas(page: Page): Promise<void> {
  await page.goto(board())
  await expect(picker(page)).toBeVisible()
  await page.waitForLoadState('networkidle')
}

/** Wait for a sheet to finish rising. */
async function settled(locator: Locator): Promise<void> {
  await locator.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
}

/** The box of a locator, asserted to lie inside the window horizontally. */
async function inWindow(locator: Locator, width: number): Promise<void> {
  const box = (await locator.boundingBox())!
  expect(box, 'drawn').toBeTruthy()
  expect(box.x, 'left edge').toBeGreaterThanOrEqual(0)
  expect(box.x + box.width, 'right edge').toBeLessThanOrEqual(width + 0.5)
}

test('the top bar names the board', async ({ page }) => {
  await openAtlas(page)
  await expect(picker(page)).toHaveText('Team Atlas')
  await inWindow(picker(page), 390)
  const { scroll, client } = await topBar(page).evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }))
  expect(scroll).toBe(client)
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})

test('a long board name ends in an ellipsis and pushes nothing off screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await openAtlas(page)
  const long = 'Customer onboarding and the account lifecycle in each market'
  expect(long.length).toBe(60)
  await page.evaluate(
    ({ key, name }) => {
      const stored = JSON.parse(localStorage.getItem(key)!)
      stored.state.boards = stored.state.boards.map((b: { id: string }) => (b.id === 'b-atlas' ? { ...b, name } : b))
      localStorage.setItem(key, JSON.stringify(stored))
    },
    { key: STORE_KEY, name: long },
  )
  await page.reload()
  await expect(picker(page)).toContainText('Customer onboarding')

  const { scroll, client } = await topBar(page).evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }))
  expect(scroll).toBe(client)
  for (const control of [page.getByRole('button', { name: 'New' }), page.getByRole('button', { name: /^Inbox/ }), more(page)]) {
    await inWindow(control, 360)
  }
  const clipped = await page.locator('[data-board-picker] [data-board-name]').evaluate((el) => ({
    overflow: getComputedStyle(el).textOverflow,
    cut: el.scrollWidth > el.clientWidth,
  }))
  expect(clipped).toEqual({ overflow: 'ellipsis', cut: true })
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})

test('the views are at the bottom', async ({ page }) => {
  await openAtlas(page)
  const nav = viewBar(page)
  await expect(nav).toBeVisible()
  expect(await nav.getByRole('button').evaluateAll((els) => els.map((el) => el.textContent?.trim()))).toEqual([
    'Discovery',
    'Delivery',
    'Dashboard',
    'Timeline',
    'Planning',
  ])
  await expect(nav.getByRole('button', { name: 'Delivery', exact: true })).toHaveAttribute('aria-current', 'page')

  await nav.getByRole('button', { name: 'Timeline', exact: true }).tap()
  await expect(page).toHaveURL(/view=timeline/)
  await expect(page.getByRole('main', { name: 'Team Atlas · Timeline' })).toBeVisible()
  await expect(nav.locator('[aria-current="page"]')).toHaveCount(1)
  await expect(nav.getByRole('button', { name: 'Timeline', exact: true })).toHaveAttribute('aria-current', 'page')

  const box = (await page.locator('[data-view-bar]').boundingBox())!
  expect(Math.round(box.y + box.height)).toBe(844)
  expect(Math.round(box.width)).toBe(390)
  // Fixed layers clear it: the shell says how tall it is.
  const chrome = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bottom-chrome').trim())
  expect(chrome).not.toBe('0px')
})

test('no view bar on home', async ({ page }) => {
  await page.goto('/app')
  await expect(page.getByRole('heading', { name: 'Workspace Home' })).toBeVisible()
  await expect(page.locator('[data-view-bar]')).toHaveCount(0)
})

test('more is a sheet', async ({ page }) => {
  await openAtlas(page)
  await more(page).tap()
  const panel = sheet(page)
  await expect(panel).toBeVisible()
  await expect(page.getByRole('dialog', { name: 'More' })).toBeVisible()
  await settled(panel)
  const box = (await panel.boundingBox())!
  expect(Math.round(box.x)).toBe(0)
  expect(Math.round(box.width)).toBe(390)
  expect(Math.round(box.y + box.height)).toBe(844)

  const names = await panel.getByRole('menuitem').evaluateAll((els) =>
    els.map((el) => el.querySelector('[data-sheet-label]')?.textContent?.trim()),
  )
  // A touch screen has no keyboard to learn, so the shortcuts are not offered; the demo has no account.
  expect(names).toEqual([
    'Search the workspace',
    'Commands',
    'Workspace home',
    'Flow',
    'Work map',
    'Archive',
    'Search',
    'My work',
    'Manual',
    'Appearance: System',
    'Board settings',
    'Edit board',
  ])
  await expect(panel.getByRole('menu')).toHaveCount(1)

  // A tap on the dimmed page above the sheet closes it.
  await page.touchscreen.tap(195, box.y - 40)
  await expect(panel).toHaveCount(0)

  // And the tap ends there: one on the veil right over More does not open More again.
  await more(page).tap()
  await expect(panel).toBeVisible()
  const at = (await more(page).boundingBox())!
  await page.touchscreen.tap(at.x + at.width / 2, at.y + at.height / 2)
  await expect(panel).toHaveCount(0)
  await page.waitForTimeout(400)
  await expect(panel).toHaveCount(0)

  await more(page).tap()
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
})

test('commands by touch', async ({ page }) => {
  await openAtlas(page)
  await more(page).tap()
  await sheet(page).getByRole('menuitem', { name: 'Commands' }).tap()
  const palette = page.getByRole('dialog', { name: 'Command palette' })
  await expect(palette).toBeVisible()
  await expect(sheet(page)).toHaveCount(0)
  await expect(palette.getByRole('button', { name: 'Close', exact: true })).toBeVisible()
  await expect(palette).not.toContainText('⌘')
  // A touch screen has no keyboard, so the key hints are not shown: neither the header's keycap
  // nor the keyboard footer (the action hints themselves may contain the letters "esc").
  await expect(palette.getByText('esc', { exact: true })).toHaveCount(0)
  await expect(palette).not.toContainText('K to toggle')
  await expect(palette).not.toContainText('to choose')
  await inWindow(palette, 390)
  expect(Math.round((await palette.boundingBox())!.width)).toBe(390)

  await palette.getByRole('button', { name: 'Close', exact: true }).tap()
  await expect(palette).toHaveCount(0)
})

test('search all boards', async ({ page }) => {
  await openAtlas(page)
  // The narrow bar has no inline field: the search is a layer of its own.
  await expect(page.getByRole('textbox', { name: 'Search the workspace' })).toHaveCount(0)
  await more(page).tap()
  await sheet(page).getByRole('menuitem', { name: 'Search the workspace' }).tap()

  const layer = page.getByRole('dialog', { name: 'Search the workspace' })
  await expect(layer).toBeVisible()
  const field = layer.getByRole('textbox', { name: 'Search the workspace' })
  await expect(field).toBeFocused()
  await field.fill('bill')
  const first = layer.locator('[data-search-hit]').first()
  await expect(first).toBeVisible()
  await inWindow(first, 390)
  expect((await first.boundingBox())!.width).toBeGreaterThan(330)

  await layer.getByRole('button', { name: 'Close', exact: true }).tap()
  await expect(layer).toHaveCount(0)
  await expect(viewBar(page)).toBeVisible()
  await expect(page).toHaveURL(/board=b-atlas/)
})

test('the inbox stays in the window', async ({ page }) => {
  await openAtlas(page)
  await page.getByRole('button', { name: /^Inbox/ }).tap()
  const inbox = page.locator('[data-inbox-panel]')
  await expect(inbox).toBeVisible()
  await inWindow(inbox, 390)
  await expect(page.getByRole('dialog', { name: 'Inbox' })).toBeVisible()
})

test('the board picker is a sheet', async ({ page }) => {
  await openAtlas(page)
  await picker(page).tap()
  const boards = page.getByRole('dialog', { name: 'Boards' })
  await expect(boards).toBeVisible()
  await inWindow(boards, 390)
  await expect(boards.getByRole('menuitemradio', { name: /Team Atlas/ })).toHaveAttribute('aria-checked', 'true')
  await boards.getByRole('menuitemradio', { name: /Team Nova/ }).tap()
  await expect(boards).toHaveCount(0)
  await expect(picker(page)).toHaveText('Team Nova')
})

test('new', async ({ page }) => {
  await openAtlas(page)
  await page.getByRole('button', { name: 'New', exact: true }).tap()
  const made = page.getByRole('dialog', { name: 'New' })
  await expect(made).toBeVisible()
  await expect(made.getByRole('menuitem', { name: /^Card/ }).first()).toBeVisible()
  await expect(made.getByRole('menuitem', { name: 'Initiative' })).toBeVisible()
  await made.getByRole('menuitem', { name: /^Card/ }).first().tap()
  await expect(made).toHaveCount(0)
  await expect(page.locator('[data-item-panel]')).toBeVisible()
  await expect(page.locator('[data-item-panel]').getByRole('textbox').first()).toHaveValue(/New card/)
})

test('edit mode keeps Save and Cancel on screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await openAtlas(page)
  await more(page).tap()
  await sheet(page).getByRole('menuitem', { name: 'Edit board' }).tap()
  const save = page.getByRole('button', { name: 'Save', exact: true })
  const cancel = page.getByRole('button', { name: 'Cancel', exact: true })
  await expect(save).toBeVisible()
  await expect(cancel).toBeVisible()
  await inWindow(save, 360)
  await inWindow(cancel, 360)
  // New and the inbox give way while the design is open.
  await expect(page.getByRole('button', { name: 'New', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Inbox/ })).toHaveCount(0)
  await cancel.tap()
  await expect(page.getByRole('button', { name: 'New', exact: true })).toBeVisible()
})

test('targets and fields', async ({ page }) => {
  await openAtlas(page)
  expect(await smallTargets(page, { within: SHELL })).toEqual([])
  expect(await smallFields(page)).toEqual([])

  await more(page).tap()
  await expect(sheet(page)).toBeVisible()
  expect(await smallTargets(page, { within: SHELL })).toEqual([])
  expect(await smallFields(page)).toEqual([])
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'New', exact: true }).tap()
  await expect(sheet(page)).toBeVisible()
  expect(await smallTargets(page, { within: SHELL })).toEqual([])
  expect(await smallFields(page)).toEqual([])
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: /^Inbox/ }).tap()
  await expect(sheet(page)).toBeVisible()
  expect(await smallTargets(page, { within: SHELL })).toEqual([])
})

test('a wide window has no view bar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await openAtlas(page)
  await expect(page.locator('[data-view-bar]')).toHaveCount(0)
  const nav = page.getByRole('navigation', { name: 'Board navigation' })
  for (const name of ['Discovery', 'Delivery']) {
    await expect(nav.getByRole('button', { name, exact: true })).toBeVisible()
  }
  const views = await openBoardViews(page)
  for (const name of ['Dashboard', 'Timeline', 'Planning', 'Flow', 'Work map', 'Archive', 'Search']) {
    await expect(views.getByRole('menuitemradio', { name: new RegExp(`^${name}(?:\\s|$)`) })).toBeVisible()
  }
  await page.keyboard.press('Escape')
  await expect(page.getByRole('textbox', { name: 'Search the workspace' })).toBeVisible()
})
