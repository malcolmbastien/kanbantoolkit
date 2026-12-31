import { expect, test } from '@playwright/test'
import { chooseBoardAction, openBoard, openBoardViews } from './support'

/**
 * The top bar is the one piece of chrome every surface shares: the board switcher, the views,
 * search and the account. The board's own actions live in its secondary bar. A narrow window must
 * not make either bar wrap, because a second line of navigation costs the board its height on
 * every screen.
 */
test('the top bar stays one row as the window narrows', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 })
  await openBoard(page)

  const bar = page.locator('[data-top-bar]')
  const nav = page.locator('[data-board-nav]')
  await expect(bar).toBeVisible()
  const singleRow = (await bar.boundingBox())!.height

  // Every breakpoint the bar changes at, plus the widths where it used to wrap.
  for (const width of [1440, 1280, 1024, 900, 768, 640, 520]) {
    await page.setViewportSize({ width, height: 1000 })
    await expect.poll(async () => Math.round((await bar.boundingBox())!.height)).toBe(Math.round(singleRow))
    await expect(nav).toBeVisible()

    // Every control still sits on that one line: the centre of each is the bar's own centre.
    // Tops alone would differ, because the controls are not all the same height.
    const centres = await bar.evaluate((element) => {
      const mid = element.getBoundingClientRect().top + element.getBoundingClientRect().height / 2
      return [...element.children].map((child) => {
        const rect = child.getBoundingClientRect()
        return Math.round(rect.top + rect.height / 2 - mid)
      })
    })
    for (const offset of centres) expect(Math.abs(offset), `the bar wraps at ${width}px`).toBeLessThan(2)

    // And the bar never widens the page: its own navigation scrolls instead.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, `the page scrolls sideways at ${width}px`).toBeLessThanOrEqual(0)
  }
})

test('Discovery and Delivery sit together as the board-mode toggle', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 })
  await openBoard(page)
  const toggle = page.locator('[data-board-mode-toggle]')
  await expect(toggle).toBeVisible()
  await expect(toggle).toHaveAttribute('role', 'group')
  await expect(toggle).toHaveAccessibleName('Primary board views')
  const discovery = toggle.getByRole('button', { name: 'Discovery', exact: true })
  const delivery = toggle.getByRole('button', { name: 'Delivery', exact: true })
  await expect(discovery).toHaveAttribute('aria-pressed', 'false')
  await expect(delivery).toHaveAttribute('aria-pressed', 'true')
  await expect(discovery.locator('svg')).toHaveClass(/lucide-lightbulb/)
  await expect(delivery.locator('svg')).toHaveClass(/lucide-rocket/)

  // The pair shares one track and reads ahead of the single Views menu trigger.
  const discoveryBox = (await discovery.boundingBox())!
  const deliveryBox = (await delivery.boundingBox())!
  const toggleBox = (await toggle.boundingBox())!
  const viewTrigger = page.locator('[data-board-views-trigger]')
  const viewTriggerBox = (await viewTrigger.boundingBox())!
  expect(Math.abs(discoveryBox.y - deliveryBox.y)).toBeLessThanOrEqual(1)
  expect(deliveryBox.x - (discoveryBox.x + discoveryBox.width)).toBeGreaterThanOrEqual(0)
  expect(deliveryBox.x - (discoveryBox.x + discoveryBox.width)).toBeLessThanOrEqual(3)
  expect(toggleBox.x).toBeLessThanOrEqual(discoveryBox.x)
  expect(toggleBox.x + toggleBox.width).toBeGreaterThanOrEqual(deliveryBox.x + deliveryBox.width)
  expect(deliveryBox.x + deliveryBox.width).toBeLessThan(viewTriggerBox.x)

  // Secondary views live in one menu, grouped into readings and exploration places.
  const views = await openBoardViews(page)
  await expect(views).toHaveAttribute('role', 'menu')
  await expect(views.getByRole('menuitemradio')).toHaveCount(7)
  await expect(views.getByText('Analyze', { exact: true })).toBeVisible()
  await expect(views.getByText('Explore', { exact: true })).toBeVisible()
  await expect(views.getByRole('menuitemradio', { name: /^Dashboard/ })).toContainText('This board at a glance')
  await expect(views.getByRole('menuitemradio', { name: /^Planning/ })).toContainText('Initiative delivery history and forecasts')
  await expect(views.getByRole('menuitemradio', { name: /^Flow/ })).toContainText('Card flow through the board')
  await expect(views.getByRole('menuitemradio', { name: /^Archive/ })).toContainText('Filed-away items')
  await expect(views.getByRole('menuitemradio', { name: /^Archive/ })).not.toContainText('searchable')
  await expect(views.getByRole('menuitemradio', { name: /^Search/ })).toContainText('Find work on this board')

  // Each view keeps its own colour in the menu: the icon of every choice and the tint of the
  // active row match the view rather than sharing one indigo treatment.
  const viewTones: Array<[RegExp, RegExp]> = [
    [/^Dashboard/, /text-violet-600/],
    [/^Timeline/, /text-teal-600/],
    [/^Planning/, /text-fuchsia-600/],
    [/^Flow/, /text-sky-600/],
    [/^Work map/, /text-cyan-600/],
    [/^Archive/, /text-amber-600/],
    [/^Search/, /text-indigo-600/],
  ]
  for (const [name, tone] of viewTones) {
    const item = views.getByRole('menuitemradio', { name })
    const icon = item.locator('svg').first()
    await expect(icon).toHaveClass(tone)
    const offsets = await item.evaluate((row) => {
      const iconRect = row.querySelector('svg')!.getBoundingClientRect()
      const rowRect = row.getBoundingClientRect()
      return {
        icon: iconRect.top + iconRect.height / 2,
        row: rowRect.top + rowRect.height / 2,
      }
    })
    expect(Math.abs(offsets.icon - offsets.row), 'the icon sits midway beside title and description').toBeLessThanOrEqual(1)
  }
  await views.getByRole('menuitemradio', { name: /^Work map/ }).click()
  await expect(page).toHaveURL(/view=workmap/)
  await expect(viewTrigger.locator('[data-bar-label]')).toHaveText('Work map')
  await expect(viewTrigger.locator('svg').first()).toHaveClass(/lucide-waypoints/)
  const reopened = await openBoardViews(page)
  const activeWorkMap = reopened.getByRole('menuitemradio', { name: /^Work map/ })
  await expect(activeWorkMap).toHaveAttribute('aria-checked', 'true')
  await expect(activeWorkMap).toHaveClass(/bg-cyan-50/)
  await expect(activeWorkMap).toHaveClass(/text-cyan-700/)
  await expect(activeWorkMap).not.toHaveClass(/bg-indigo-50/)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu', { name: 'Board views' })).toHaveCount(0)
  await expect(viewTrigger).toHaveAttribute('aria-expanded', 'false')

  await delivery.click()
  await expect(delivery).toHaveAttribute('aria-pressed', 'true')
  await discovery.click()
  await expect(discovery).toHaveAttribute('aria-pressed', 'true')
  await expect(delivery).toHaveAttribute('aria-pressed', 'false')

  // A portfolio board offers no Discovery or Delivery pair, so it has no toggle.
  await page.goto('/app?board=b-strategy')
  await expect(page.locator('[data-board-mode-toggle]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeVisible()
})

test('both top bars wear the same brand mark as the browser favicon', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 })
  await openBoard(page)
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.svg')
  const wide = page.getByRole('button', { name: 'Kanban Toolkit' }).locator('img[src="/favicon.svg"]')
  await expect(wide).toBeVisible()
  await expect(wide).toHaveAttribute('aria-hidden', 'true')
  await expect.poll(() => wide.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)

  // A phone's top bar uses the same image, not a second glyph.
  await page.setViewportSize({ width: 390, height: 844 })
  const phone = page.getByRole('button', { name: 'Kanban Toolkit' }).locator('img[src="/favicon.svg"]')
  await expect(phone).toBeVisible()
  await expect.poll(() => phone.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
})

test('the workspace home brand control has no outline', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/app?view=boards')
  const wide = page.getByRole('button', { name: 'Kanban Toolkit' })
  await expect(wide).toHaveClass(/bg-surface/)
  await expect(wide).not.toHaveClass(/ring-1/)

  await page.setViewportSize({ width: 390, height: 844 })
  const phone = page.getByRole('button', { name: 'Kanban Toolkit' })
  await expect(phone).toHaveClass(/bg-surface/)
  await expect(phone).not.toHaveClass(/ring-1/)
})

test('board actions live in the secondary bar and keep their words', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 })
  await openBoard(page)
  const bar = page.locator('[data-top-bar]')
  const toolbar = page.locator('[data-board-toolbar]')
  await expect(bar.getByTitle(/^Add a card/)).toHaveCount(0)
  await expect(bar.getByRole('button', { name: 'Edit layout', exact: true })).toHaveCount(0)
  await expect(bar.getByRole('button', { name: 'Board settings', exact: true })).toHaveCount(0)
  await expect(bar.getByRole('button', { name: /Archive done/ })).toHaveCount(0)
  await expect(toolbar.getByRole('button', { name: /Archive done/ })).toHaveCount(0)

  const card = toolbar.getByTitle(/^Add a card/)
  const initiative = toolbar.getByTitle(/^Initiative/)
  await expect(card).toContainText('Card')
  await expect(card.locator('svg.lucide-plus')).toBeVisible()
  await expect(initiative).toContainText('Initiative')
  await expect(initiative.locator('svg.lucide-plus')).toBeVisible()
  await expect(card).not.toHaveAccessibleName(/initiative/i)
  await expect(initiative).toHaveAccessibleName(/initiative/i)

  // Design actions sit together behind one Board menu; entering Edit layout replaces the menu
  // with Save and Cancel there rather than moving the controls back to the top bar.
  const boardMenu = toolbar.locator('[data-board-menu-trigger]')
  await expect(boardMenu).toBeVisible()
  await expect(boardMenu).toContainText('Board')
  await expect(toolbar.getByRole('button', { name: 'Edit layout', exact: true })).toHaveCount(0)
  await expect(toolbar.getByRole('button', { name: 'Board settings', exact: true })).toHaveCount(0)
  await boardMenu.click()
  const boardActions = page.getByRole('menu', { name: 'Board' })
  await expect(boardActions.getByRole('menuitem', { name: 'Edit layout', exact: true })).toBeVisible()
  await expect(boardActions.getByRole('menuitem', { name: 'Board settings', exact: true })).toBeVisible()
  await boardActions.getByRole('menuitem', { name: 'Edit layout', exact: true }).click()
  const save = toolbar.getByRole('button', { name: 'Save', exact: true })
  await expect(save).toBeVisible()
  await expect(save).toBeDisabled()
  await expect(toolbar.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible()
  await expect(bar.getByRole('button', { name: 'Save', exact: true })).toHaveCount(0)
  await toolbar.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(boardMenu).toBeVisible()
})

test('the secondary bar actions share the height of its reading controls', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 })
  await openBoard(page)
  const bar = page.locator('[data-board-toolbar]')
  const heightOf = async (locator: import('@playwright/test').Locator) => Math.round((await locator.boundingBox())!.height)
  const names = ['Connections', 'Activity', 'Filters', 'Board']
  for (const name of names) {
    const box = await bar.getByRole('button', { name, exact: true }).boundingBox()
    expect(box, `${name} is on the wide bar`).not.toBeNull()
  }
  const expected = await heightOf(bar.getByRole('button', { name: 'Activity', exact: true }))
  const card = bar.getByTitle(/^Add a card/)
  const arrow = bar.getByRole('button', { name: 'Choose a workflow for the new card' })
  const controls = [
    card,
    bar.getByRole('button', { name: 'Initiative', exact: true }),
    ...(await arrow.count() ? [arrow] : []),
    ...names.map((name) => bar.getByRole('button', { name, exact: true })),
  ]
  for (const control of controls) expect(await heightOf(control), 'one control height on the bar').toBe(expected)

  await chooseBoardAction(page, 'Edit layout')
  for (const name of ['Save', 'Cancel']) {
    expect(await heightOf(bar.getByRole('button', { name, exact: true })), `${name} matches the bar`).toBe(expected)
  }
})

test('the create actions lead with a prominent plus', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 })
  await openBoard(page)
  const bar = page.locator('[data-board-toolbar]')
  const card = bar.getByRole('button', { name: 'Card', exact: true })
  const initiative = bar.getByRole('button', { name: 'Initiative', exact: true })

  for (const [name, button] of [
    ['Card', card],
    ['Initiative', initiative],
  ] as const) {
    const plus = button.locator('[data-create-plus]')
    await expect(plus).toBeVisible()
    await expect(plus).toHaveAttribute('width', '14')
    await expect(plus).toHaveAttribute('stroke-width', '2.5')
    await expect(button.locator('svg')).toHaveCount(1)
    await expect(button).toHaveAccessibleName(name)
  }
})

test('edit mode reads edit mode on a centred badge and keeps the bar one row', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 })
  await openBoard(page)
  await chooseBoardAction(page, 'Edit layout')
  const bar = page.locator('[data-board-toolbar]')
  const badge = bar.locator('[data-edit-mode-badge]')
  await expect(badge).toHaveText('edit mode')
  await expect(bar).not.toContainText('unsaved changes')

  const before = (await bar.boundingBox())!.height
  const card = (await bar.getByTitle(/^Add a card/).boundingBox())!
  const initiative = (await bar.getByRole('button', { name: 'Initiative', exact: true }).boundingBox())!
  const tools = (await bar.locator('[data-board-bar-tools]').boundingBox())!
  const box = (await badge.boundingBox())!
  expect(box.x).toBeGreaterThan(card.x + card.width)
  expect(box.x).toBeGreaterThan(initiative.x + initiative.width)
  expect(box.x + box.width).toBeLessThan(tools.x)
  expect(
    Math.abs(box.x + box.width / 2 - (initiative.x + initiative.width + tools.x) / 2),
    'the badge sits in the middle of the bar between its left and right controls',
  ).toBeLessThanOrEqual(2)
  await expect.poll(async () => Math.round((await bar.boundingBox())!.height)).toBe(Math.round(before))
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
})

test('program and portfolio boards follow the team board secondary-bar order', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  const toolbar = page.locator('[data-board-toolbar]')
  const ordered = async (names: string[], withDetail = true) => {
    const xs: number[] = []
    if (withDetail) {
      const detail = await toolbar.locator('[data-detail-dial]').boundingBox()
      expect(detail, 'the Detail control is in the bar').not.toBeNull()
      xs.push(detail!.x)
    } else {
      await expect(toolbar.locator('[data-detail-dial]')).toHaveCount(0)
    }
    for (const name of names) {
      const box = await toolbar.getByRole('button', { name, exact: true }).boundingBox()
      expect(box, `${name} is in the bar`).not.toBeNull()
      xs.push(box!.x)
    }
    return xs.every((x, i) => i === 0 || x >= xs[i - 1])
  }

  await openBoard(page)
  expect(await ordered(['Connections', 'Board']), 'team baseline').toBe(true)

  for (const id of ['b-delivery', 'b-lob']) {
    await page.goto(`/app?board=${id}`)
    await expect(toolbar).toBeVisible()
    expect(await ordered(['Connections', 'Board']), `${id} follows the team order`).toBe(true)
  }

  await page.goto('/app?board=b-strategy')
  await expect(toolbar).toBeVisible()
  await expect(toolbar.getByRole('button', { name: 'Connections', exact: true })).toHaveCount(0)
  await expect(toolbar.locator('[data-detail-dial]')).toHaveCount(0)
  expect(await ordered(['Edit objectives', 'Periods', 'Board'], false), 'portfolio keeps its design order without Detail').toBe(true)
})

test('the secondary bar stays one row when the side drawer narrows the board', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 })
  await openBoard(page)
  const bar = page.locator('[data-board-toolbar]')
  const closed = Math.round((await bar.boundingBox())!.height)

  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  await expect(page.locator('[data-item-panel]')).toBeVisible()

  for (const width of [1440, 1280, 1024]) {
    await page.setViewportSize({ width, height: 1000 })
    await expect.poll(async () => Math.round((await bar.boundingBox())!.height)).toBe(closed)
    const centres = await bar.locator('button:visible').evaluateAll((buttons) => {
      const toolbar = buttons[0].closest('[data-board-toolbar]')!
      const box = toolbar.getBoundingClientRect()
      const mid = box.top + box.height / 2
      return [...new Set(buttons.map((button) => {
        const rect = button.getBoundingClientRect()
        return Math.round(rect.top + rect.height / 2 - mid)
      }))]
    })
    expect(centres, `the secondary bar wraps at ${width}px with the drawer open`).toEqual([0])
  }

  // Compacting never removes an action; each stays reachable by its name and tooltip.
  for (const name of ['Card', 'Initiative', 'Connections', 'Activity', 'Filters', 'Board']) {
    await expect(bar.getByRole('button', { name, exact: true })).toBeVisible()
  }

  // The compact detail button opens a small anchored menu, not a full-width phone sheet.
  const detail = bar.getByRole('button', { name: 'Detail: Full' })
  await detail.click()
  const menu = page.getByRole('listbox', { name: 'Level of detail' })
  await expect(menu).toBeVisible()
  await expect(menu.getByRole('option')).toHaveCount(4)
  const menuBox = (await menu.boundingBox())!
  expect(menuBox.width).toBeLessThanOrEqual(320)
  await expect(menu.getByRole('option', { name: /^Summary/ })).toHaveAttribute('aria-selected', 'false')
  await menu.getByRole('option', { name: /^Summary/ }).click()
  await expect(menu).toHaveCount(0)
  await expect(bar.getByRole('button', { name: 'Detail: Summary' })).toBeVisible()
})

/**
 * The switcher's menu hangs below the bar.
 *
 * The navigation is a horizontal scroller — a row that never wraps — so an absolutely positioned
 * menu inside it is clipped to the bar's own height and a reader sees nothing when they click.
 */
test('the board switcher opens its menu below the bar, not inside its scroller', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 })
  await openBoard(page)

  const trigger = page.locator('[data-board-nav] button').first()
  await trigger.click()
  // Clicking must not paint a focus ring: the bar's scroller clips an outer one into brackets
  // around the corners, which reads as a broken border rather than as focus.
  await expect(trigger).toHaveCSS('box-shadow', 'none')

  const list = page.getByRole('listbox', { name: 'Boards' })
  await expect(list).toBeVisible()

  const menu = (await list.boundingBox())!
  const nav = (await page.locator('[data-board-nav]').boundingBox())!
  expect(menu.y, 'the menu starts below the bar').toBeGreaterThanOrEqual(nav.y + nav.height - 1)
  expect(menu.height, 'the menu is taller than the bar it hangs from').toBeGreaterThan(nav.height)

  // The geometry alone cannot see a clip: an element outside its scroller still has a rect. A
  // point inside the menu must belong to the menu, not to the scroller that cut it off.
  const onTop = await page.evaluate(() => {
    const list = document.querySelector('[role="listbox"][aria-label="Boards"]')!
    const rect = list.getBoundingClientRect()
    const at = document.elementFromPoint(rect.left + 24, rect.top + rect.height / 2)
    return Boolean(at && list.contains(at))
  })
  expect(onTop, 'the menu is clipped by the bar’s scroller').toBe(true)

  // A menu that is clipped cannot be used; choosing another board can.
  await list.getByRole('option').filter({ hasText: 'Team Nova' }).click()
  await expect(trigger).toContainText('Team Nova')
})

/**
 * A breakpoint is a guess about the room a row has. The bar measures the room instead: the views
 * keep their words while they fit and fold the word into the accessible name when the row is tight.
 */
test('the views keep their words while the row has room for them', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 })
  await openBoard(page)

  const bar = page.locator('[data-top-bar]')
  const viewTrigger = page.locator('[data-board-views-trigger]')
  const label = viewTrigger.locator('[data-bar-label]')
  await expect.poll(async () => bar.getAttribute('data-bar-words')).toBe('all')
  await expect(label).toHaveCSS('position', 'static')
  await expect(viewTrigger).toHaveAttribute('title', /^Views/)

  await page.setViewportSize({ width: 640, height: 1000 })
  await expect.poll(async () => bar.getAttribute('data-bar-words')).toBe('none')
  await expect(label).toHaveCSS('position', 'absolute')
  await expect(viewTrigger).toHaveAttribute('title', /^Views/)

  await page.setViewportSize({ width: 1920, height: 1000 })
  await expect.poll(async () => bar.getAttribute('data-bar-words')).toBe('all')
  await expect(label).toHaveCSS('position', 'static')
})

/**
 * The workspace home has no board navigation, so nothing pins the actions to the left. They still
 * belong at the right edge, where a person reaches for search and their account.
 */
test('the workspace home keeps its actions at the right edge', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 })
  await page.goto('/app')
  await expect(page.getByRole('heading', { name: 'Workspace Home' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Board navigation' })).toHaveCount(0)

  const bar = page.locator('[data-top-bar]')
  const actions = page.locator('[data-bar-actions]')
  const barBox = (await bar.boundingBox())!
  const actionsBox = (await actions.boundingBox())!
  // The header's own px-3 is the gap between the actions and the edge.
  expect(Math.round(barBox.x + barBox.width - (actionsBox.x + actionsBox.width))).toBe(12)
})

/**
 * A control that gives up its word keeps its place and its name. At a tight width the views are
 * icons; the word is still the accessible name and the tooltip still names it, so nothing becomes
 * reachable only by knowing where it is.
 */
test('a narrow bar keeps every view reachable, by name and by click', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 1000 })
  await openBoard(page)

  const viewTrigger = page.locator('[data-board-views-trigger]')
  const label = viewTrigger.locator('[data-bar-label]')
  // Collapsed, not removed: the word is 1px and read out, and the trigger says what it does.
  await expect(label).toHaveCSS('position', 'absolute')
  expect((await label.boundingBox())!.width).toBeLessThanOrEqual(1)
  await expect(viewTrigger).toHaveAttribute('title', /^Views/)

  // The navigation scrolls rather than wrapping; Playwright scrolls it like a person would.
  await viewTrigger.click()
  const views = page.getByRole('menu', { name: 'Board views' })
  await views.getByRole('menuitemradio', { name: /^Dashboard/ }).click()
  await expect(page).toHaveURL(/view=dashboard/)
  await expect(label).toHaveText('Dashboard')
  await expect(viewTrigger).toHaveAttribute('title', /^Dashboard/)

  const archiveMenu = await openBoardViews(page)
  await archiveMenu.getByRole('menuitemradio', { name: /^Archive/ }).click()
  await expect(page).toHaveURL(/view=archive/)
  await expect(label).toHaveText('Archive')

  await page.getByRole('button', { name: 'Delivery', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Delivery', exact: true })).toHaveAttribute('aria-pressed', 'true')

  // The global actions that left the row for the menu are the same actions, still offered.
  await page.getByRole('button', { name: 'More actions' }).click()
  const more = page.getByRole('menu', { name: 'More actions' })
  await expect(more.getByRole('menuitem', { name: 'Keyboard shortcuts' })).toBeVisible()
  await expect(more.getByRole('menuitem', { name: /Appearance:/ })).toBeVisible()
  // Board actions are not in this menu: they live in the board's secondary bar.
  await expect(more.getByRole('menuitem', { name: 'Edit layout' })).toHaveCount(0)
  await expect(more.getByRole('menuitem', { name: 'Board settings' })).toHaveCount(0)
  await page.keyboard.press('Escape')

  const toolbar = page.locator('[data-board-toolbar]')
  await expect(toolbar.locator('[data-board-menu-trigger]')).toBeVisible()
  await chooseBoardAction(page, 'Board settings')
  await expect(page.locator('[data-board-settings]')).toBeVisible()
  await page.getByRole('button', { name: 'Close board settings' }).click()

  // The bar is still one row after moving between views.
  const bar = page.locator('[data-top-bar]')
  const centres = await bar.evaluate((element) => {
    const mid = element.getBoundingClientRect().top + element.getBoundingClientRect().height / 2
    return [...element.children].map((child) => {
      const rect = child.getBoundingClientRect()
      return Math.round(rect.top + rect.height / 2 - mid)
    })
  })
  for (const offset of centres) expect(Math.abs(offset)).toBeLessThan(2)
})
