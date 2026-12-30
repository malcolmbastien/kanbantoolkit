import { readFile } from 'node:fs/promises'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { openBoard } from './support'

/**
 * Light or dark.
 *
 * The theme is a reading choice one step further from the work than the level of detail: it is
 * about a screen, not a board. So the tests ask two things. That the choice is honoured — the
 * device by default, the person when they have said — and that it stays out of the workspace: a
 * reset does not touch it and an export does not carry it.
 */

const KEY = 'kanbantoolkit-theme'

const toggle = (page: Page) => page.locator('[data-theme-toggle]:visible')

async function drawn(page: Page): Promise<string | null> {
  return page.locator('html').getAttribute('data-theme')
}

/** Relative luminance of a CSS colour, whatever notation the browser reports it in. */
async function luminance(target: Locator, property: 'backgroundColor' | 'color'): Promise<number> {
  return target.evaluate((el, prop) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const g = canvas.getContext('2d')!
    g.fillStyle = getComputedStyle(el)[prop]
    g.fillRect(0, 0, 1, 1)
    const [r, gr, b] = [...g.getImageData(0, 0, 1, 1).data].map((v) => {
      const c = v / 255
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * gr + 0.0722 * b
  }, property)
}

test('a dark device gets a dark app with nothing chosen, and a light one a light app', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await openBoard(page)
  expect(await drawn(page)).toBe('dark')
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  await expect(toggle(page)).toHaveAttribute('data-theme-preference', 'system')
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBeNull()

  // System follows the device while the page is open.
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)
})

test('the appearance button sits with the top bar actions, not the board secondary bar', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ colorScheme: 'light' })
  await openBoard(page)

  const bar = page.locator('[data-top-bar]')
  const shortcuts = bar.getByRole('button', { name: 'Keyboard shortcuts' })
  await expect(shortcuts).toBeVisible()
  await expect(bar.locator('[data-theme-toggle]:visible')).toBeVisible()
  const shortcutBox = (await shortcuts.boundingBox())!
  const appearanceBox = (await toggle(page).boundingBox())!
  expect(appearanceBox.x).toBeGreaterThan(shortcutBox.x + shortcutBox.width)

  // Board settings lives in the board toolbar's Board menu, not in the top bar.
  await expect(bar.getByRole('button', { name: 'Board settings', exact: true })).toHaveCount(0)
  const boardMenu = page.locator('[data-board-toolbar] [data-board-menu-trigger]')
  await expect(boardMenu).toBeVisible()
  await boardMenu.click()
  await expect(page.getByRole('menu', { name: 'Board' }).getByRole('menuitem', { name: 'Board settings', exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
})

test('the control steps System, Light, Dark and says what the next press does', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ colorScheme: 'light' })
  await openBoard(page)

  await expect(toggle(page)).toHaveAccessibleName('Appearance: System. Switch to Light')
  await toggle(page).click()
  await expect(toggle(page)).toHaveAccessibleName('Appearance: Light. Switch to Dark')
  expect(await drawn(page)).toBe('light')

  await toggle(page).click()
  await expect(toggle(page)).toHaveAccessibleName('Appearance: Dark. Switch to System')
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe('dark')

  // A reload keeps it: the choice is this browser's.
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  await expect(toggle(page)).toHaveAttribute('data-theme-preference', 'dark')

  // Back to System forgets the choice rather than storing a third word for "nothing".
  await toggle(page).click()
  await expect(toggle(page)).toHaveAttribute('data-theme-preference', 'system')
  expect(await drawn(page)).toBe('light')
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBeNull()
})

test('a chosen theme does not follow the device', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ colorScheme: 'light' })
  await openBoard(page)
  await toggle(page).click()
  await expect(toggle(page)).toHaveAttribute('data-theme-preference', 'light')

  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)
})

test('a choice made in one tab reaches the other', async ({ context, page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ colorScheme: 'light' })
  await openBoard(page)
  const other = await context.newPage()
  await other.emulateMedia({ colorScheme: 'light' })
  await openBoard(other)

  await toggle(page).click()
  await toggle(page).click()
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  await expect(other.locator('html')).toHaveClass(/\bdark\b/)
})

test('a narrow bar offers the appearance in More', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 1000 })
  await page.emulateMedia({ colorScheme: 'light' })
  await openBoard(page)

  await page.getByRole('button', { name: 'More actions' }).click()
  const more = page.getByRole('menu', { name: 'More actions' })
  await more.getByRole('menuitem', { name: 'Appearance: System' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe('light')
})

test('the palette takes each answer by name', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await openBoard(page)

  // The palette's key is bound once the board has settled; a press before that goes nowhere.
  await expect(async () => {
    await page.keyboard.press('Control+k')
    await expect(page.getByLabel('Command palette query')).toBeVisible({ timeout: 500 })
  }).toPass()
  await page.getByLabel('Command palette query').fill('appearance dark')
  await page.getByRole('button', { name: /Appearance: Dark/ }).click()
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe('dark')
})

test('dark is composed: a card above its ground, readable, and a veil that darkens', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await openBoard(page)

  // A card nothing has tinted: a blocked one carries a wash of its own.
  const card = page.locator('[data-card-id]:not([data-card-initiative])', { hasText: 'Rebuild the signup form' }).first()
  const ground = await luminance(page.locator('body'), 'backgroundColor')
  const surface = await luminance(card, 'backgroundColor')
  const title = await luminance(card.getByText('Rebuild the signup form'), 'color')
  expect(surface).toBeGreaterThan(ground)
  expect((title + 0.05) / (surface + 0.05)).toBeGreaterThanOrEqual(4.5)

  // A blocked card overrides its whole surface and stronger header to the dark rose tints,
  // while its type ink stays readable.
  const blockedCard = page.locator('[data-card-id="st-enterprise-sso"]')
  await expect(blockedCard).toHaveClass(/bg-rose-50/)
  const blockedStrip = blockedCard.locator('[data-card-type-strip]')
  await expect(blockedStrip).toHaveClass(/bg-rose-100/)
  const blockedBg = await luminance(blockedStrip, 'backgroundColor')
  const blockedInk = await luminance(blockedStrip.getByText('User Story', { exact: true }), 'color')
  expect((Math.max(blockedBg, blockedInk) + 0.05) / (Math.min(blockedBg, blockedInk) + 0.05)).toBeGreaterThanOrEqual(4.5)

  // The column the card sits in is visibly darker than the card, even through its tinted wash.
  const scene = await card.evaluate((el) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const ctx = canvas.getContext('2d')!
    const lum = (node: Element): number => {
      const stack: string[] = []
      for (let current: Element | null = node; current; current = current.parentElement) {
        const bg = getComputedStyle(current).backgroundColor
        if (bg !== 'rgba(0, 0, 0, 0)') stack.unshift(bg)
      }
      ctx.clearRect(0, 0, 1, 1)
      for (const color of stack) {
        ctx.fillStyle = color
        ctx.fillRect(0, 0, 1, 1)
      }
      const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map((value) => {
        const c = value / 255
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    let column: Element | null = el.parentElement
    while (column && getComputedStyle(column).backgroundColor === 'rgba(0, 0, 0, 0)') column = column.parentElement
    return { card: lum(el), column: column ? lum(column) : 0 }
  })
  expect(scene.card).toBeGreaterThan(scene.column)
  expect((scene.card + 0.05) / (scene.column + 0.05)).toBeGreaterThanOrEqual(1.2)

  // A dialog's veil is darker than the page it covers: slate-900 would be ink here, and light.
  await page.keyboard.press('?')
  const sheet = page.locator('[data-shortcuts-sheet]')
  await expect(sheet).toBeVisible()
  const veil = await luminance(sheet.locator('xpath=..'), 'backgroundColor')
  expect(veil).toBeLessThan(ground)
  expect(await luminance(sheet, 'backgroundColor')).toBeGreaterThan(veil)
})

test('changing the theme repaints the whole screen without staggered colour transitions', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ colorScheme: 'light' })
  await page.addInitScript(() => localStorage.setItem('kanbantoolkit-theme', 'light'))
  await openBoard(page)

  const state = await page.evaluate(() => {
    const button = [...document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')].find((el) => el.checkVisibility())
    if (!button) throw new Error('no visible appearance control')
    const card = document.querySelector<HTMLElement>(
      '[data-initiative-card], [data-card-id]:not([data-card-initiative])',
    )!
    const before = getComputedStyle(card).backgroundColor
    button.click()
    void document.body.offsetHeight
    const transitions = document.getAnimations().filter((animation) => animation instanceof CSSTransition).length
    return { before, after: getComputedStyle(card).backgroundColor, transitions, theme: document.documentElement.dataset.theme }
  })
  expect(state.theme).toBe('dark')
  expect(state.after).not.toBe(state.before)
  expect(state.transitions).toBe(0)
})

test('the appearance is not the workspace: a reset keeps it and an export does not carry it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ colorScheme: 'light' })
  await openBoard(page)
  await toggle(page).click()
  await toggle(page).click()
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)

  await page.getByRole('button', { name: 'Kanban Toolkit' }).click()
  await page.getByRole('button', { name: 'Workspace settings' }).click()
  await page.getByRole('tab', { name: 'Workspace data' }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export' }).click()
  const text = await readFile((await (await pending).path())!, 'utf8')
  expect(JSON.parse(text).app).toBe('kanbantoolkit')
  expect(text).not.toMatch(/kanbantoolkit-theme|appearance|"theme"|ThemePreference/i)

  await page.getByRole('button', { name: 'Kanban Toolkit' }).click()
  await page.getByRole('button', { name: 'Reset demo data' }).click()
  await page.getByRole('button', { name: 'Reset the demo' }).click()
  await expect(page.getByRole('dialog', { name: 'Start the demo over?' })).toHaveCount(0)
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe('dark')
})
