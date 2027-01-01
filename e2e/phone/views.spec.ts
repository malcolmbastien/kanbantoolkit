import { expect, test, type Locator, type Page } from '@playwright/test'
import { openOverviewDetails } from '../support'
import { board, pageOverflow, smallFields, smallTargets } from './support'

/**
 * The other views in a narrow window: the timeline gives its chart room, a table of work is a list,
 * the scatter chart is drawn for the width it has, Home's actions wrap, tab rows scroll, and nothing
 * waits for a hover or a key. The last tests run the touch audit over every screen and dialog, and
 * prove a wide window keeps its tables.
 */

const STORE_KEY = 'kanbantoolkit-state-v3'

/** A board's view, loaded and settled. */
async function openView(page: Page, view: string, id = 'b-atlas'): Promise<void> {
  await page.goto(`${board(id)}&view=${view}`)
  await page.waitForLoadState('networkidle')
}

/** The box of a locator, asserted to lie inside the window horizontally. */
async function inWindow(locator: Locator, label: string): Promise<void> {
  const box = (await locator.boundingBox())!
  const width = locator.page().viewportSize()!.width
  expect(box, `${label} is drawn`).toBeTruthy()
  expect(box.x, `${label}: left edge`).toBeGreaterThanOrEqual(-0.5)
  expect(box.x + box.width, `${label}: right edge`).toBeLessThanOrEqual(width + 0.5)
}

/** Whether any ancestor of the element scrolls sideways — a row inside one is a table in disguise. */
function inSidewaysScroller(locator: Locator): Promise<boolean> {
  return locator.evaluate((el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const style = getComputedStyle(p)
      if ((style.overflowX === 'auto' || style.overflowX === 'scroll') && p.scrollWidth > p.clientWidth + 1) return true
    }
    return false
  })
}

/** Tables a reader can see. */
function shownTables(page: Page): Promise<number> {
  return page.locator('table').evaluateAll((els) => els.filter((el) => el.checkVisibility({ checkVisibilityCSS: true })).length)
}

async function searchFor(page: Page, words: string): Promise<void> {
  await openView(page, 'search')
  await page.locator('[data-board-search-input]').fill(words)
  await expect(page.locator('[data-search-row]').first()).toBeVisible()
}

test('the timeline gives the chart room', async ({ page }) => {
  await openView(page, 'timeline')
  const scroller = page.locator('[data-timeline-scroll]')
  await expect(scroller).toBeVisible()
  const port = (await scroller.boundingBox())!
  const labels = (await page.locator('[data-timeline-labels]').boundingBox())!
  expect(port.width - labels.width, 'the chart beside the labels').toBeGreaterThanOrEqual(195)

  // The label keeps the name and the percentage; the dates are the bar's to say.
  const label = page.locator('[data-timeline-label-id]').first()
  await expect(label.locator('[data-timeline-label-dates]')).toHaveCount(0)
  await expect(label.getByText(/\d+%$/)).toBeVisible()

  await inWindow(page.getByRole('button', { name: 'Go to today' }), 'Today')
  await inWindow(page.getByRole('group', { name: 'Timeline scale' }), 'the timeline scale control')
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})

test('the archive is a list', async ({ page }) => {
  await openView(page, 'archive')
  const rows = page.locator('[data-item-row]')
  await expect(rows.first()).toBeVisible()
  expect(await shownTables(page), 'no table is shown').toBe(0)
  const count = await rows.count()
  expect(count).toBeGreaterThan(3)
  for (let i = 0; i < count; i++) {
    const title = rows.nth(i).locator('[data-row-title]')
    await inWindow(title, `row ${i}'s title`)
    const cut = await title.evaluate((el) => el.scrollWidth > el.clientWidth + 1)
    expect(cut, `row ${i}'s title is whole`).toBe(false)
  }
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})

test('search results are a list', async ({ page }) => {
  await searchFor(page, 'billing')
  expect(await shownTables(page), 'no table is shown').toBe(0)
  const rows = page.locator('[data-search-row]')
  const count = await rows.count()
  expect(count).toBeGreaterThan(0)
  for (let i = 0; i < count; i++) {
    await inWindow(rows.nth(i), `result ${i}`)
    expect(await inSidewaysScroller(rows.nth(i)), `result ${i} scrolls sideways`).toBe(false)
  }

  const title = (await rows.first().locator('[data-row-title]').textContent())!.trim()
  // A press on the row, away from its title: the row is the target, as the table's row was.
  await rows.first().tap({ position: { x: 8, y: 8 } })
  await expect(page.getByRole('dialog', { name: `Card details: ${title}` })).toBeVisible()
})

test('a search result keeps what the table carries', async ({ page }) => {
  await searchFor(page, 'pricing')
  const row = page.locator('[data-search-row]').filter({ hasText: 'Cache the pricing catalogue' })
  await expect(row).toBeVisible()
  // The tag, the day it was made and the title that opens it — what the table's columns said.
  await expect(row.locator('[data-search-tags]')).toContainText('Tech-debt', { ignoreCase: true })
  await expect(row.locator('[data-search-created]')).toBeVisible()
  await expect(row.locator('[data-row-title]')).toHaveAttribute('data-search-open', /.+/)
})

test('search shows its results first, and its filters on request', async ({ page }) => {
  await searchFor(page, 'billing')
  // No scrolling: the first result is whole in the window, above the view bar, as the search answers.
  const first = (await page.locator('[data-search-row]').first().boundingBox())!
  const bar = (await page.locator('[data-view-bar]').boundingBox())!
  expect(first.y + first.height, 'the first result is on screen').toBeLessThanOrEqual(bar.y)
  const toggle = page.locator('[data-search-filters-toggle]')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(toggle).toContainText('Filters active')
  const input = page.locator('[data-board-search-input]')
  await expect(input).toBeVisible()
  const saved = page.getByRole('button', { name: 'Saved views' })
  await expect(saved).toBeVisible()
  expect((await saved.boundingBox())!.y).toBeLessThan((await input.boundingBox())!.y)
  await expect(page.locator('#board-search-filters')).toHaveCount(0)
  await toggle.tap()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('#board-search-filters').getByLabel('Filter by type')).toBeVisible()
  expect(await smallTargets(page)).toEqual([])
  expect(await smallFields(page)).toEqual([])
})

test('a date is set from the palette by touch', async ({ page }) => {
  await page.goto(`${board()}&item=st-signup-rebuild`)
  await expect(page.locator('[data-panel="card"]')).toBeVisible()
  // On a phone the card is a page over the top bar, so the More → Commands item that opens the
  // palette is out of reach while a card is in hand. The palette is asked for by the same event that
  // item sends; what is under test is that the date prompt can be answered by a finger.
  await page.evaluate(() => window.dispatchEvent(new Event('kanbantoolkit:palette')))
  const palette = page.getByRole('dialog', { name: 'Command palette' })
  await palette.getByRole('textbox').fill('Set due date')
  await palette.getByRole('button', { name: /Set due date/ }).first().tap()
  await palette.locator('input[type="date"]').fill('2027-03-15')
  expect(await smallTargets(page, { within: '[aria-label="Command palette"]' })).toEqual([])
  await palette.getByRole('button', { name: 'Set', exact: true }).tap()
  await expect(palette).toHaveCount(0)
  await expect
    .poll(() =>
      page.evaluate((key) => {
        const stored = JSON.parse(localStorage.getItem(key)!)
        return stored.state.items.find((i: { id: string }) => i.id === 'st-signup-rebuild')?.dueDate
      }, STORE_KEY),
    )
    .toBe('2027-03-15')
})

test("the dashboard's initiatives are a list", async ({ page }) => {
  await openView(page, 'dashboard')
  const list = page.getByRole('list', { name: 'Initiatives' })
  await expect(list).toBeVisible()
  const rows = list.locator('[data-item-row]')
  const count = await rows.count()
  expect(count).toBeGreaterThan(0)
  for (let i = 0; i < count; i++) {
    await inWindow(rows.nth(i).locator('[data-row-title]'), `initiative ${i}'s name`)
    await inWindow(rows.nth(i).locator('[data-initiative-percent]'), `initiative ${i}'s percentage`)
  }
  // The plan the table shows: Billing migration has a target window, and the list says it.
  const billing = rows.filter({ hasText: 'Billing migration' })
  await expect(billing.locator('[data-date="target"]')).toContainText('2027')
  expect(await shownTables(page), 'no table is shown').toBe(0)

  // Time in column reads Discovery too, with three filled cells per flow and no overflow.
  const section = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Time in column' }) })
  const discovery = section.locator('[data-column-flow="flow-b-atlas-discovery"]')
  await expect(discovery.locator('[data-discovery-summary]')).toContainText('3 open options')
  await expect(discovery.locator('[data-column-cell]')).toHaveCount(3)
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})

test('the scatter chart is legible', async ({ page }) => {
  await openView(page, 'flow')
  const svg = page.locator('svg[data-flow-scatter]')
  await svg.scrollIntoViewIfNeeded()
  await expect(svg).toBeVisible()
  await inWindow(svg, 'the scatter')
  const sizes = await svg.evaluate((el: SVGSVGElement) => {
    const scale = el.getScreenCTM()!.a
    return [...el.querySelectorAll('text')].map((text) => ({
      text: text.textContent,
      px: parseFloat(getComputedStyle(text).fontSize) * scale,
    }))
  })
  expect(sizes.length).toBeGreaterThan(3)
  for (const { text, px } of sizes) expect(px, `“${text}” as drawn`).toBeGreaterThanOrEqual(11)

  // A dot looks the size it did and answers a press the size of a fingertip.
  const dot = await svg.evaluate((el: SVGSVGElement) => {
    const point = el.querySelector('[data-flow-scatter-point]')!.getBoundingClientRect()
    const drawn = el.querySelector('[data-flow-scatter-dot]')!.getBoundingClientRect()
    return { target: Math.min(point.width, point.height), drawn: drawn.width }
  })
  expect(dot.target).toBeGreaterThanOrEqual(24)
  expect(dot.drawn).toBeLessThanOrEqual(8)

  // The card list under the charts is a list too, on the Work in progress section.
  await page.locator('[data-flow-section-tab="wip"]').click()
  await expect(page.locator('[data-aging-wip]')).toBeVisible()
  const aging = page.locator('[data-flow-aging-row]')
  await expect(aging.first()).toBeAttached()
  expect(await page.locator('[data-flow-aging] table').count()).toBe(0)
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})

test('home', async ({ page }) => {
  await page.goto('/app?view=boards')
  await expect(page.getByRole('heading', { name: 'Workspace Home' })).toBeVisible()
  await inWindow(page.getByRole('button', { name: 'New board' }), 'New board')
  await inWindow(page.getByRole('button', { name: /Import board/ }), 'Import board')
  await expect(page.locator('[data-home-rail]')).toBeVisible()

  const broken = await page.locator('[data-home-actions] button').evaluateAll((buttons) =>
    buttons
      .filter((button) => {
        const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT)
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (!node.textContent?.trim()) continue
          const range = document.createRange()
          range.selectNodeContents(node)
          const lines = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)))
          if (lines.size > 1) return true
        }
        return false
      })
      .map((button) => button.textContent?.trim()),
  )
  expect(broken, 'labels broken over lines').toEqual([])
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})

test('home rail, selections, favourites and templates work by touch', async ({ page }) => {
  await page.goto('/app?view=boards')
  const rail = page.locator('[data-home-rail]')
  const allBoards = page.locator('section[aria-labelledby="home-all-boards"]')

  await rail.getByRole('button', { name: /^Engineering/ }).tap()
  await expect(page).toHaveURL(/category=cat-engineering/)
  await expect(page.locator('[data-home-title]')).toHaveText('Engineering')
  await expect(allBoards.locator('[data-board-card="b-atlas"]')).toBeVisible()
  await expect(allBoards.locator('[data-board-card="b-strategy"]')).toHaveCount(0)
  expect(await smallTargets(page)).toEqual([])
  expect(await smallFields(page)).toEqual([])
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)

  await rail.getByRole('button', { name: /^Customer-facing/ }).tap()
  await expect(page).toHaveURL(/label=label-customer-facing/)
  await expect(page.locator('[data-home-title]')).toHaveText('Customer-facing')
  await expect(allBoards.locator('[data-board-card="b-atlas"]')).toBeVisible()
  await expect(allBoards.locator('[data-board-card="b-nova"]')).toHaveCount(0)
  expect(await smallTargets(page)).toEqual([])

  await rail.getByRole('button', { name: /^All boards/ }).tap()
  await expect(page.locator('[data-home-title]')).toHaveText('Workspace Home')
  await expect(allBoards.locator('[data-board-card="b-nova"]')).toBeVisible()
  await expect(page.getByRole('button', { name: 'List', exact: true })).toHaveCount(0)

  await allBoards.getByRole('button', { name: 'Add Team Atlas to favourites' }).tap()
  await expect(page.locator('[data-favourites]')).toBeVisible()
  expect(await smallTargets(page)).toEqual([])
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)

  await rail.getByRole('button', { name: /^Templates/ }).tap()
  await expect(page.getByRole('heading', { name: 'Board templates' })).toBeVisible()
  expect(await smallTargets(page)).toEqual([])
  expect(await smallFields(page)).toEqual([])
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
  const card = page.locator('[data-template-card="tpl-upstream-kanban"]')
  await card.getByRole('button', { name: 'Upstream Kanban', exact: true }).tap()
  const preview = page.getByRole('dialog', { name: 'Template: Upstream Kanban' })
  await expect(preview).toBeVisible()
  await preview.getByRole('button', { name: 'Use template' }).tap()
  await expect(page.getByRole('dialog', { name: 'New board from template' })).toBeVisible()
})

test("a board's description is on its card on a phone", async ({ page }) => {
  await page.goto('/app?view=boards')
  await expect(page.locator('[data-board-card="b-atlas"]')).toContainText('Team Atlas’s own flow')
})

test("a column's info by touch", async ({ page }) => {
  await page.goto(board())
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()
  const policy = 'Pull from the left, oldest first.'
  // A policy on every lane of the board, so the column in view has one whatever the demo holds.
  await page.evaluate(
    ({ key, policy }) => {
      const stored = JSON.parse(localStorage.getItem(key)!)
      stored.state.lanes = stored.state.lanes.map((lane: { boardId: string }) =>
        lane.boardId === 'b-atlas' ? { ...lane, description: policy } : lane,
      )
      localStorage.setItem(key, JSON.stringify(stored))
    },
    { key: STORE_KEY, policy },
  )
  await page.reload()
  await page.waitForLoadState('networkidle')
  const info = page.locator('section[data-flow-name="Cards"] [data-column-id]').first().getByRole('button', { name: 'Lane info' }).first()
  const tip = page.getByRole('tooltip').filter({ hasText: policy })
  await info.tap()
  await expect(tip).toBeVisible()
  await info.tap()
  await expect(tip).toHaveCount(0)
  await info.tap()
  await expect(tip).toBeVisible()
  // A tap anywhere else puts it away.
  await page.locator('[data-board-toolbar]').tap({ position: { x: 4, y: 4 } })
  await expect(tip).toHaveCount(0)
})

test('no key hints on touch', async ({ page }) => {
  await openView(page, 'search')
  await expect(page.locator('[data-board-search-input]')).toBeVisible()
  const hints = await page.evaluate(() =>
    [...document.querySelectorAll('body *')]
      .filter((el) => [...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && /Press \/|Enter to open|⌘K|\besc\b/.test(node.textContent ?? '')))
      .filter((el) => el.checkVisibility({ checkVisibilityCSS: true }))
      .map((el) => el.textContent?.trim()),
  )
  expect(hints).toEqual([])
})

test('tab rows scroll sideways', async ({ page }) => {
  for (const [what, open] of [
    ['admin', async () => page.goto('/app?view=admin')],
    [
      'board settings',
      async () => {
        await page.goto(board())
        await page.getByRole('button', { name: 'More actions' }).tap()
        await page.getByRole('menuitem', { name: 'Board settings' }).tap()
      },
    ],
  ] as const) {
    await open()
    const row = page.getByRole('tablist').first()
    await expect(row, what).toBeVisible()
    const reading = await row.evaluate((el) => ({
      overflow: getComputedStyle(el).overflowX,
      tops: new Set([...el.querySelectorAll('[role=tab]')].map((tab) => Math.round(tab.getBoundingClientRect().top))).size,
    }))
    expect(reading.overflow, `${what}: the row scrolls`).toBe('auto')
    expect(reading.tops, `${what}: one row of tabs`).toBe(1)
    await inWindow(row, `${what}'s tab row`)
  }
})

test('the portfolio rail stacks above its focused detail without overflow', async ({ page }) => {
  await page.goto(board('b-strategy'))
  await expect(page.locator('[data-portfolio-heatmap]')).toHaveCount(0)
  const rail = page.locator('[data-objective-rail]')
  const detail = page.locator('[data-objective-detail]')
  await expect(rail).toBeVisible()
  await expect(detail).toBeVisible()
  const railBox = (await rail.boundingBox())!
  const detailBox = (await detail.boundingBox())!
  expect(detailBox.y).toBeGreaterThanOrEqual(railBox.y + railBox.height - 1)
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})

test('the pickers stay in the window', async ({ page }) => {
  await page.goto(`${board()}&item=st-signup-rebuild`)
  const card = page.locator('[data-panel="card"]')
  await expect(card).toBeVisible()
  await openOverviewDetails(card)
  for (const name of ['Add a person', 'Add a tag']) {
    const field = card.getByRole('combobox', { name })
    await field.scrollIntoViewIfNeeded()
    await field.tap()
    const list = page.getByRole('listbox').first()
    await expect(list, name).toBeVisible()
    const box = (await list.boundingBox())!
    expect(box.x, `${name}: left`).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width, `${name}: right`).toBeLessThanOrEqual(390.5)
    expect(box.y, `${name}: top`).toBeGreaterThanOrEqual(0)
    expect(box.y + box.height, `${name}: bottom`).toBeLessThanOrEqual(844.5)
    await page.keyboard.press('Escape')
  }
})

// ---------------------------------------------------------------------------------------------
// The audit: every screen and every dialog reachable from it.

type Screen = { name: string; open: (page: Page) => Promise<void> }

const view = (id: string, name: string): Screen[] => [
  { name: `${id} ${name}`, open: (page) => openView(page, name, id) },
]

const more = async (page: Page, item: string) => {
  await page.getByRole('button', { name: 'More actions' }).tap()
  await page.getByRole('menuitem', { name: item }).tap()
}

const SCREENS: Screen[] = [
  { name: 'b-atlas board', open: async (page) => { await page.goto(board()); await page.waitForLoadState('networkidle') } },
  ...['discovery', 'end-to-end', 'dashboard', 'timeline', 'planning', 'flow', 'archive', 'search'].flatMap((name) => view('b-atlas', name)),
  ...view('b-delivery', 'flow'),
  {
    name: 'b-atlas search results',
    open: (page) => searchFor(page, 'billing'),
  },
  {
    name: 'b-atlas card',
    open: async (page) => {
      await page.goto(`${board()}&item=st-signup-rebuild`)
      await expect(page.locator('[data-panel="card"]')).toBeVisible()
    },
  },
  {
    // A card under an initiative that carries a warning: the panel names the parent in a sentence.
    name: 'b-atlas backlog card',
    open: async (page) => {
      await page.goto(`${board()}&item=st-invoice-numbering`)
      await expect(page.locator('[data-panel="card"]')).toBeVisible()
    },
  },
  { name: 'b-strategy board', open: async (page) => { await page.goto(board('b-strategy')); await page.waitForLoadState('networkidle') } },
  {
    name: 'b-strategy periods',
    open: async (page) => {
      await page.goto(board('b-strategy'))
      await page.waitForLoadState('networkidle')
      await page.getByRole('button', { name: 'Periods', exact: true }).tap()
      await expect(page.locator('[data-periods-dialog]')).toBeVisible()
    },
  },
  ...view('b-strategy', 'search'),
  { name: 'b-portfolio board', open: async (page) => { await page.goto(board('b-portfolio')); await page.waitForLoadState('networkidle') } },
  ...['dashboard', 'timeline', 'planning', 'archive', 'search'].flatMap((name) => view('b-portfolio', name)),
  { name: 'home', open: async (page) => { await page.goto('/app?view=boards'); await page.waitForLoadState('networkidle') } },
  {
    name: 'home templates',
    open: async (page) => {
      await page.goto('/app?view=boards')
      await page.locator('[data-home-rail]').getByRole('button', { name: /^Templates/ }).tap()
      await expect(page.getByRole('heading', { name: 'Board templates' })).toBeVisible()
    },
  },
  {
    name: 'today',
    open: async (page) => {
      await page.goto('/app?view=today')
      await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
      await page.waitForLoadState('networkidle')
    },
  },
  {
    name: 'files',
    open: async (page) => {
      await page.goto('/app?view=files')
      await expect(page.getByRole('heading', { name: 'Files', exact: true })).toBeVisible()
      await page.waitForLoadState('networkidle')
    },
  },
  ...['snapshots', 'data'].map((tab) => ({
    name: `admin ${tab}`,
    open: async (page: Page) => {
      await page.goto('/app?view=admin')
      await page.locator(`#admin-tab-${tab}`).tap()
      await page.waitForLoadState('networkidle')
    },
  })),
  {
    name: 'new board',
    open: async (page) => {
      await page.goto('/app?view=boards')
      await page.getByRole('button', { name: 'New board' }).tap()
      await expect(page.getByRole('dialog')).toBeVisible()
    },
  },
  {
    name: 'import board',
    open: async (page) => {
      await page.goto('/app?view=boards')
      await page.getByRole('button', { name: /Import board/ }).tap()
      await expect(page.getByRole('dialog')).toBeVisible()
    },
  },
  ...['General', 'Cards', 'Initiatives', 'Tags', 'Boards', 'Export'].map((tab) => ({
    name: `board settings ${tab}`,
    open: async (page: Page) => {
      await page.goto(board())
      await more(page, 'Board settings')
      const dialog = page.getByRole('dialog', { name: 'Board settings' })
      await expect(dialog).toBeVisible()
      const found = dialog.getByRole('tab', { name: tab })
      if (await found.count()) await found.tap()
    },
  })),
  {
    name: 'shortcuts',
    open: async (page) => {
      await page.goto(board())
      await more(page, 'Commands')
      const palette = page.getByRole('dialog', { name: 'Command palette' })
      await palette.getByRole('textbox').fill('Keyboard shortcuts')
      await palette.getByRole('button', { name: /Keyboard shortcuts/ }).first().tap()
      await expect(page.locator('[data-shortcuts-sheet]')).toBeVisible()
    },
  },
  {
    name: 'confirm',
    open: async (page) => {
      await page.goto(`${board()}&item=st-signup-rebuild`)
      const card = page.locator('[data-panel="card"]')
      await card.getByRole('button', { name: 'More', exact: true }).tap()
      await card.getByRole('menuitem', { name: /^(Cancel|Discard|Archive)$/ }).first().tap()
      await expect(page.locator('[data-confirm-dialog]')).toBeVisible()
    },
  },
  {
    name: 'reason',
    open: async (page) => {
      await page.goto(board())
      await expect(page.locator('[data-board-toolbar]')).toBeVisible()
      await page.evaluate((key) => {
        const stored = JSON.parse(localStorage.getItem(key)!)
        stored.state.boards = stored.state.boards.map((b: { id: string }) => (b.id === 'b-atlas' ? { ...b, wipEnforcement: 'justify' } : b))
        stored.state.boardDetail = { ...stored.state.boardDetail, 'b-atlas': 'summary' }
        localStorage.setItem(key, JSON.stringify(stored))
      }, STORE_KEY)
      await page.reload()
      await page.waitForLoadState('networkidle')
      // Committed is over its limit: moving a card in from the card panel asks for a reason.
      await page.goto(`${board()}&item=st-signup-rebuild`)
      const card = page.locator('[data-panel="card"]')
      await openOverviewDetails(card)
      await card.getByRole('button', { name: /^Column/ }).tap()
      await page.getByRole('option', { name: /Committed/ }).or(page.getByRole('menuitemradio', { name: /Committed/ })).first().tap()
      await expect(page.locator('[data-reason-dialog]')).toBeVisible()
    },
  },
]

test('every screen passes the audit', async ({ page }) => {
  test.setTimeout(240_000)
  const found: Record<string, { overflow?: number; targets?: string[]; fields?: string[] }> = {}
  for (const screen of SCREENS) {
    await screen.open(page)
    await page.waitForTimeout(250)
    const overflow = await pageOverflow(page)
    const targets = await smallTargets(page)
    const fields = await smallFields(page)
    if (overflow > 0 || targets.length || fields.length) {
      found[screen.name] = {
        ...(overflow > 0 ? { overflow } : {}),
        ...(targets.length ? { targets } : {}),
        ...(fields.length ? { fields } : {}),
      }
    }
  }
  expect(found).toEqual({})
})

test('a wide window keeps its tables', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await openView(page, 'archive')
  await expect(page.locator('[data-item-row]').first()).toBeVisible()
  expect(await shownTables(page), 'the archive').toBe(1)
  await expect(page.locator('tr[data-item-row]').first()).toBeVisible()

  await searchFor(page, 'billing')
  await expect(page.locator('tr[data-search-row]').first()).toBeVisible()
  expect(await shownTables(page), 'the search results').toBe(1)
})


test('portfolio warning rows wrap on a phone without overflow', async ({ page }) => {
  await page.goto(board('b-strategy'))
  await page.waitForLoadState('networkidle')
  const row = page.locator('[data-inspector-initiative="init-revenue"]')
  await row.getByRole('button', { name: /Expand warnings for Recurring revenue engine/ }).tap()
  await expect(row.locator('[data-inspector-issue]').first()).toBeVisible()
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
  expect(await smallTargets(page)).toEqual([])
  expect(await smallFields(page)).toEqual([])
})

test('the timeline filters and marks stay usable by touch', async ({ page }) => {
  await openView(page, 'timeline')
  const marks = page.getByRole('group', { name: 'Timeline marks' })
  await expect(marks).toBeVisible()
  expect(await smallTargets(page, { within: '[data-timeline-marker-legend]' })).toEqual([])
  await page.locator('[data-timeline-filters-toggle]').tap()
  const panel = page.getByRole('group', { name: 'Timeline filters' })
  await expect(panel).toBeVisible()
  expect(await smallTargets(page, { within: '[data-timeline-filter-panel]' })).toEqual([])
  expect(await smallFields(page)).toEqual([])
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
  await panel.getByLabel('Filter timeline by initiative category').selectOption('none')
  await expect(page).toHaveURL(/tlcategory=none/)
})

test('a date is edited inline from a timeline bar on a phone', async ({ page }) => {
  await openView(page, 'timeline')
  await page.locator('[data-timeline-group-toggle="init-billing"]').tap()
  const bar = page.locator('[data-timeline-bar-id="st-invoice-numbering"]')
  await expect(bar).toBeVisible()
  await bar.scrollIntoViewIfNeeded()
  await bar.tap()
  const editor = page.locator('[data-timeline-date-editor]')
  await expect(editor).toBeVisible()
  await expect(editor).toContainText('Dates · Migrate invoice numbering')
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  expect(await smallTargets(page, { within: '[data-timeline-date-editor]' })).toEqual([])
  expect(await smallFields(page)).toEqual([])
  const due = editor.locator('[data-timeline-date-due]')
  await due.fill('2027-03-15')
  await editor.locator('[data-timeline-date-save]').tap()
  await expect(editor).toHaveCount(0)
  await expect
    .poll(() =>
      page.evaluate((key) => {
        const stored = JSON.parse(localStorage.getItem(key)!) as {
          state: { items: Array<{ id: string; dueDate?: string }> }
        }
        return stored.state.items.find((item) => item.id === 'st-invoice-numbering')?.dueDate
      }, 'kanbantoolkit-state-v3'),
    )
    .toBe('2027-03-15')
  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
})
