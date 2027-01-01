import { expect, test, type Page } from '@playwright/test'
import { chooseBoardAction, chooseBoardView, dropAtEnd, flowBand, laneRegion, openBoard, openOverviewDetails } from './support'

/**
 * Each Team and Program board owns a Discovery flow with three fixed stages, a commitment gate
 * into its own delivery flows, a read-only End-to-end view and delivery-only readings.
 */

const ATLAS_DISCOVERY = '/app?board=b-atlas&view=discovery'

async function moveToReady(page: Page, cardId: string): Promise<void> {
  await dropAtEnd(page, cardId, 'Ready to commit', 'Discovery')
  await expect(laneRegion(page, 'Ready to commit', 'Discovery').locator(`[data-card-id="${cardId}"]`)).toBeVisible()
}

async function openCardMenu(page: Page, cardId: string) {
  await page.locator(`[data-card-id="${cardId}"]`).click({ button: 'right' })
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  await expect(menu).toBeVisible()
  return menu
}

async function addReadyCriterion(page: Page, text = 'Ready for review'): Promise<void> {
  await chooseBoardAction(page, 'Edit layout')
  await laneRegion(page, 'Ready to commit', 'Discovery')
    .getByRole('button', { name: 'Column properties' })
    .click()
  const settings = page.locator('[data-lane-settings]')
  await settings.getByLabel('New exit criterion').fill(text)
  await settings.getByRole('button', { name: 'Add exit criterion' }).click()
  await settings.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Save' }).click()
}

test('Discovery is a working view with three fixed stages and creates an untyped option in Ideas', async ({ page }) => {
  await page.goto(ATLAS_DISCOVERY)
  const view = page.locator('[data-discovery-view]')
  await expect(view).toBeVisible()
  await expect(page).toHaveURL(/view=discovery/)
  await expect(flowBand(page, 'Discovery')).toBeVisible()
  for (const stage of ['Ideas', 'Explore', 'Ready to commit']) {
    await expect(laneRegion(page, stage, 'Discovery')).toBeVisible()
  }
  // Discovery shows only its own flow: no delivery bands or flow tabs are mixed in.
  await expect(page.locator('[data-workflow="initiatives"]')).toHaveCount(0)
  await expect(page.locator('[data-flow-band][data-flow-name="Cards"]')).toHaveCount(0)
  const tops = flowBand(page, 'Discovery').locator('[data-lane-grid]').first().locator(':scope > [data-lane-col]')
  await expect(tops).toHaveCount(3)

  await page.reload()
  await expect(page).toHaveURL(/view=discovery/)
  await expect(view).toBeVisible()

  await page.getByRole('button', { name: 'Option', exact: true }).click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('New option')
  await openOverviewDetails(panel)
  const type = panel.getByRole('button', { name: /^Type:/ })
  await expect(type).toHaveAttribute('data-type-id', 't-none')
  await type.click()
  const menu = panel.getByRole('listbox', { name: 'Type' })
  await expect(menu.getByRole('option', { name: 'User Story' })).toBeVisible()
  await expect(menu.getByRole('option', { name: 'Initiative' })).toHaveCount(0)
  // Choosing an existing card type changes the label, not the flow or stage.
  await menu.getByRole('option', { name: 'Bug' }).click()
  await expect(type).toContainText('Bug')
  await panel.getByRole('button', { name: 'Close' }).click()

  const ideas = laneRegion(page, 'Ideas', 'Discovery')
  const created = ideas.locator('[data-card-id]').filter({ hasText: 'New option' })
  await expect(created).toBeVisible()
  await expect(created.locator('[data-card-type-strip]')).toContainText('Bug')
  // A new option appends to Ideas, below the board's existing options.
  await expect(ideas.locator('[data-card-id]').last()).toContainText('New option')
})

test('Discovery wears a warm scratchpad canvas, a mode bar and dashed lanes', async ({ page }) => {
  await page.goto(ATLAS_DISCOVERY)
  const view = page.locator('[data-discovery-view]')
  await expect(view).toHaveAttribute('data-discovery-canvas', 'true')
  const surface = await view.evaluate((element) => {
    const style = getComputedStyle(element)
    return { image: style.backgroundImage, size: style.backgroundSize }
  })
  expect(surface.image).toContain('radial-gradient')
  expect(surface.size).toBe('18px 18px')
  await expect(view.locator('[data-discovery-mode]')).toContainText('Discovery Mode')
  await expect(view.locator('[data-discovery-mode-note]')).toBeVisible()
  await expect(view.locator('[data-discovery-mode-note]')).toContainText(
    'shape and validate ideas before committing to Delivery',
  )
  const ideas = laneRegion(page, 'Ideas', 'Discovery')
  expect(await ideas.evaluate((element) => getComputedStyle(element).borderTopStyle)).toBe('dashed')
  for (const [name, surface, border, header] of [
    ['Ideas', 'rgb(250, 245, 255)', 'rgb(168, 85, 247)', 'rgb(233, 213, 255)'],
    ['Explore', 'rgb(255, 251, 235)', 'rgb(245, 158, 11)', 'rgb(253, 230, 138)'],
    ['Ready to commit', 'rgb(245, 245, 244)', 'rgb(120, 113, 108)', 'rgb(231, 229, 228)'],
  ] as const) {
    const column = laneRegion(page, name, 'Discovery')
    const paint = await column.evaluate((element) => {
      const style = getComputedStyle(element)
      return { surface: style.backgroundColor, border: style.borderTopColor }
    })
    expect(paint, `${name} column surface`).toEqual({ surface, border })
    const head = await column.locator('[data-lane-header]').first().evaluate((element) => getComputedStyle(element).backgroundColor)
    expect(head, `${name} column header`).toBe(header)
  }
  // The create action sits right after the mode label at the left of the bar, never mid-board.
  const toolbar = view.locator('[data-discovery-toolbar]')
  const mode = view.locator('[data-discovery-mode]')
  const option = view.getByRole('button', { name: 'Option', exact: true })
  const chrome = await toolbar.evaluate((element) => {
    const style = getComputedStyle(element)
    return { background: style.backgroundColor, border: style.borderBottomColor, shadow: style.boxShadow }
  })
  expect(chrome.background, 'the Discovery bar is warm parchment').toBe('rgb(247, 244, 236)')
  expect(chrome.border, 'the Discovery bar hairline is warm stone').toBe('rgb(214, 207, 194)')
  expect(chrome.shadow, 'a warm stone stripe runs along its bottom').toContain('rgb(168, 159, 145)')
  const modePill = await mode.locator(':scope > span').first().evaluate((element) => {
    const style = getComputedStyle(element)
    return { background: style.backgroundColor, color: style.color }
  })
  expect(modePill).toEqual({ background: 'rgb(237, 232, 220)', color: 'rgb(68, 64, 60)' })
  expect(await option.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe('rgb(68, 64, 60)')
  expect(await option.evaluate((element) => getComputedStyle(element).color)).toBe('rgb(255, 255, 255)')
  const optionRect = (await option.boundingBox())!
  const toolbarRect = (await toolbar.boundingBox())!
  // The bar is centred in the space above its 2px stripe and 1px hairline.
  const topGap = optionRect.y - toolbarRect.y
  const bottomGap = toolbarRect.y + toolbarRect.height - 3 - (optionRect.y + optionRect.height)
  expect(Math.abs(topGap - bottomGap), 'bar controls sit centred above the stripe').toBeLessThanOrEqual(1)
  const [barBox, modeBox, optionBox] = await Promise.all([toolbar.boundingBox(), mode.boundingBox(), option.boundingBox()])
  expect(optionBox!.x).toBeLessThan(barBox!.x + barBox!.width / 2)
  expect(optionBox!.x - (modeBox!.x + modeBox!.width)).toBeLessThan(24)

  // Delivery keeps its flat operational ground and solid lane framing.
  await page.getByRole('button', { name: 'Delivery', exact: true }).click()
  const delivery = page.locator('[data-board-density]')
  expect(await delivery.evaluate((element) => getComputedStyle(element).backgroundImage)).toBe('none')
  expect(await laneRegion(page, 'Committed', 'Cards').evaluate((element) => getComputedStyle(element).borderTopStyle)).toBe('solid')
})

test('switching between Discovery and Delivery slides the entering board in', async ({ page }) => {
  await page.goto(ATLAS_DISCOVERY)
  await expect(page.locator('[data-discovery-view]')).toBeVisible()
  const main = page.locator('main')

  await page.getByRole('button', { name: 'Delivery', exact: true }).click()
  // The sideways slide is clipped by the view stage, so no horizontal scrollbar flashes while it runs.
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(0)
  const delivery = main.locator('[data-view-transition="discovery-to-delivery"]')
  await expect(delivery).toBeVisible()
  expect(await delivery.evaluate((element) => getComputedStyle(element).animationName)).toBe('view-enter-forward')
  await expect(page.locator('[data-workflow="initiatives"]')).toBeVisible()

  await page.getByRole('button', { name: 'Discovery', exact: true }).click()
  const discovery = main.locator('[data-view-transition="delivery-to-discovery"]')
  await expect(discovery).toBeVisible()
  expect(await discovery.evaluate((element) => getComputedStyle(element).animationName)).toBe('view-enter-back')
  await expect(page.locator('[data-discovery-view]')).toBeVisible()

  // Moving to another view is not a Discovery/Delivery swap and arrives without the slide class.
  await chooseBoardView(page, 'Flow')
  await expect(page.locator('[data-flow-view]')).toBeVisible()
  await expect(page.locator('[data-view-transition]')).toHaveCount(0)
})

test('Discovery Activity and Filters wear the same quiet control chrome as the rest of the bar', async ({ page }) => {
  await page.goto(ATLAS_DISCOVERY)
  const bar = page.locator('[data-discovery-view] [data-discovery-toolbar]')
  const paint = async (selector: string) =>
    bar.locator(selector).evaluate((element) => {
      const style = getComputedStyle(element)
      return { background: style.backgroundColor, border: style.borderTopColor, color: style.color }
    })
  const rest = await paint('[data-connections-toggle]')
  expect(await paint('[data-board-activity-toggle]')).toEqual(rest)
  expect(await paint('[data-filters-toggle]')).toEqual(rest)

  // An active control keeps Delivery's standard indigo state rather than a warm Discovery fill.
  const filters = bar.locator('[data-filters-toggle]')
  await filters.click()
  await expect(page.locator('[data-filters-panel]')).toBeVisible()
  const active = await paint('[data-filters-toggle]')
  expect(active.background).not.toBe(rest.background)
  expect(active.border).not.toBe(rest.border)
  expect(active.color).not.toBe(rest.color)
  await expect(filters).toHaveClass(/border-indigo-300/)
  await expect(filters).toHaveClass(/bg-indigo-50/)
  await expect(filters).toHaveClass(/text-indigo-700/)
})

test('Discovery keeps its warm sub-nav and canvas in the dark theme', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('kanbantoolkit-theme', 'dark'))
  await page.goto(ATLAS_DISCOVERY)
  await expect(page.locator('html')).toHaveClass(/dark/)
  const view = page.locator('[data-discovery-view]')
  const bar = view.locator('[data-discovery-toolbar]')
  const chrome = await bar.evaluate((element) => {
    const style = getComputedStyle(element)
    return { background: style.backgroundColor, border: style.borderBottomColor, shadow: style.boxShadow }
  })
  expect(chrome.background).toBe('rgb(36, 33, 29)')
  expect(chrome.border).toBe('rgb(58, 53, 46)')
  expect(chrome.shadow).toContain('rgb(140, 130, 115)')
  const modePill = await view.locator('[data-discovery-mode] > span').first().evaluate((element) => {
    const style = getComputedStyle(element)
    return { background: style.backgroundColor, color: style.color }
  })
  expect(modePill).toEqual({ background: 'rgb(51, 46, 40)', color: 'rgb(214, 207, 194)' })
  const option = view.getByRole('button', { name: 'Option', exact: true })
  expect(await option.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe('rgb(214, 207, 194)')
  expect(await option.evaluate((element) => getComputedStyle(element).color)).toBe('rgb(36, 33, 29)')
  const ground = await view.evaluate((element) => getComputedStyle(element).backgroundColor)
  expect(ground).toBe('rgb(28, 26, 23)')
  // Discovery keeps its own three families in dark: violet Ideas, amber Explore and taupe Ready.
  for (const [name, surface, header] of [
    ['Ideas', 'rgb(35, 22, 54)', 'rgb(63, 42, 107)'],
    ['Explore', 'rgb(44, 26, 15)', 'rgb(120, 53, 15)'],
    ['Ready to commit', 'rgb(28, 25, 23)', 'rgb(41, 37, 36)'],
  ] as const) {
    const column = laneRegion(page, name, 'Discovery')
    expect(await column.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(surface)
    expect(await column.locator('[data-lane-header]').first().evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(header)
  }
})

test('each Ready to commit card carries its own Send to Delivery action to its right', async ({ page }) => {
  await page.goto(ATLAS_DISCOVERY)
  const optionId = 'st-pricing-experiment'
  const otherId = 'st-trial-funnel'
  await moveToReady(page, optionId)
  await moveToReady(page, otherId)
  const ready = laneRegion(page, 'Ready to commit', 'Discovery')
  await expect(ready.locator('[data-send-to-delivery]')).toHaveCount(2)
  // The action belongs to the card: each button sits to the right of its own card.
  for (const id of [optionId, otherId]) {
    const card = ready.locator(`[data-card-id="${id}"]`)
    const button = ready.locator(`[data-send-to-delivery="${id}"]`)
    await expect(button).toBeVisible()
    const cardBox = (await card.boundingBox())!
    const buttonBox = (await button.boundingBox())!
    expect(buttonBox.x, `${id} action sits to the right of its card`).toBeGreaterThanOrEqual(cardBox.x + cardBox.width)
  }
  // No column-level hand-off action remains at the foot of Ready to commit.
  await expect(ready.locator('[data-lane-id] > [data-send-to-delivery]')).toHaveCount(0)

  const send = ready.getByRole('button', { name: 'Send “Split the pricing experiment framework” to Delivery' })
  await expect(send).toHaveAttribute('title', 'Send “Split the pricing experiment framework” to Delivery')
  await send.click()
  // The action is for this one card, so there is no list of ready options to choose from.
  await expect(page.locator('[data-send-to-delivery-menu]')).toHaveCount(0)
  const picker = page.locator('[data-commit-picker]')
  await expect(picker).toBeVisible()
  await picker.getByRole('button', { name: /^Cards\s+cards/ }).click()
  await expect(page.locator(`[data-card-id="${optionId}"]`)).toHaveCount(0)
  await expect(ready.locator(`[data-card-id="${otherId}"]`)).toBeVisible()
  await expect(ready.locator(`[data-send-to-delivery="${otherId}"]`)).toBeVisible()
  await page.getByRole('button', { name: 'Delivery', exact: true }).click()
  await expect(laneRegion(page, 'Committed', 'Cards').locator(`[data-card-id="${optionId}"]`)).toBeVisible()
})

test('discovery options disable parent actions and stay out of parent and dependency pickers', async ({ page }) => {
  await page.goto(ATLAS_DISCOVERY)
  const optionId = 'st-pricing-experiment'
  const menu = await openCardMenu(page, optionId)
  // A seeded option has a legacy parent edge; both hierarchy actions are disabled, not offered.
  await expect(menu.getByRole('button', { name: 'Set parent…' })).toBeDisabled()
  await expect(menu.getByRole('button', { name: 'Remove parent' })).toBeDisabled()
  await page.keyboard.press('Escape')

  await page.locator(`[data-card-id="${optionId}"]`).click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await openOverviewDetails(panel)
  await expect(panel.locator('[data-field="Parent"]')).toHaveCount(0)
  await expect(panel.locator('[data-parent-picker]')).toHaveCount(0)
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()
  await expect(panel.getByRole('heading', { name: 'Dependencies' })).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Add a dependency' })).toHaveCount(0)
  await panel.getByRole('button', { name: 'Close' }).click()

  // A delivery card's dependency picker does not offer discovery options to link to.
  await page.getByRole('button', { name: 'Delivery', exact: true }).click()
  await page.locator('[data-card-id="st-payment-retries"]').click()
  const deliveryPanel = page.locator('[data-item-panel]')
  await deliveryPanel.getByRole('button', { name: 'Relationships', exact: true }).click()
  await deliveryPanel.getByRole('button', { name: 'Add a dependency' }).click()
  const picker = page.locator('[data-item-picker]')
  const search = picker.getByLabel('Search items')
  for (const term of ['usage-based', 'pricing experiment', 'trial funnel']) {
    await search.fill(term)
    await expect(picker.getByRole('option')).toHaveCount(0)
    await expect(picker).not.toContainText(term)
  }
})

test('Discovery bulk controls move options within discovery and send ready options together', async ({ page }) => {
  await page.goto(ATLAS_DISCOVERY)
  const readyId = 'st-pricing-experiment'
  const otherReadyId = 'st-trial-funnel'
  await moveToReady(page, readyId)
  await moveToReady(page, otherReadyId)

  // A mixed selection cannot cross the commitment gate: only all-ready selections can be sent.
  const ready = laneRegion(page, 'Ready to commit', 'Discovery')
  const ideas = laneRegion(page, 'Ideas', 'Discovery')
  await ready.locator(`[data-card-id="${readyId}"]`).click({ modifiers: ['Shift'] })
  await ideas.locator('[data-card-id="st-usage-billing"]').click({ modifiers: ['Shift'] })
  const bulk = page.locator('[data-bulk-actions]')
  await expect(bulk).toContainText('2 selected')
  await expect(bulk.locator('[data-bulk-field="delivery"]')).toHaveCount(0)
  await expect(bulk.locator('[data-bulk-field="roll-up"]')).toHaveCount(0)
  await expect(bulk.getByLabel('Roll up to')).toHaveCount(0)
  await bulk.getByTitle('Clear the selection (Esc)').click()

  // Two Ready to commit options offer a bulk delivery action and discovery-only lane choices.
  await ready.locator(`[data-card-id="${readyId}"]`).click({ modifiers: ['Shift'] })
  await ready.locator(`[data-card-id="${otherReadyId}"]`).click({ modifiers: ['Shift'] })
  await expect(bulk).toContainText('2 selected')
  await expect(bulk.getByLabel('Roll up to')).toHaveCount(0)
  await expect(bulk.getByLabel('Move to board')).toHaveCount(0)
  const laneOptions = await bulk.getByLabel('Move to lane').locator('option').allTextContents()
  expect(laneOptions).toEqual(['lane…', 'Ideas', 'Explore', 'Ready to commit'])
  const send = bulk.locator('[data-bulk-send-to-delivery]')
  await expect(send).toBeVisible()
  await send.click()

  const picker = page.locator('[data-commit-picker]')
  await expect(picker).toBeVisible()
  await expect(picker).toHaveAccessibleName('Send 2 options to Delivery')
  await picker.getByRole('button', { name: /^Cards\s+cards/ }).click()
  await expect(page.locator('[data-bulk-actions]')).toHaveCount(0)
  await expect(ready.locator(`[data-card-id="${readyId}"]`)).toHaveCount(0)
  await expect(ready.locator(`[data-card-id="${otherReadyId}"]`)).toHaveCount(0)
  await page.getByRole('button', { name: 'Delivery', exact: true }).click()
  const committed = laneRegion(page, 'Committed', 'Cards')
  await expect(committed.locator(`[data-card-id="${readyId}"]`)).toBeVisible()
  await expect(committed.locator(`[data-card-id="${otherReadyId}"]`)).toBeVisible()
})

test('Discovery offers the board reading controls and narrows its options', async ({ page }) => {
  await page.goto(ATLAS_DISCOVERY)
  const view = page.locator('[data-discovery-view]')
  const bar = view.locator('[data-discovery-toolbar]')

  // Level of detail draws the discovery options at the chosen size.
  const dial = bar.locator('[data-detail-dial]')
  await expect(dial).toBeVisible()
  await dial.getByRole('radio', { name: 'Mini' }).click()
  await expect(laneRegion(page, 'Ideas', 'Discovery').locator('[data-card-id="st-usage-billing"]')).toHaveAttribute('data-card-detail', 'mini')
  await dial.getByRole('radio', { name: 'Full' }).click()

  // Connections is available as a lens on the discovery board, drawing edges between options.
  const connections = bar.locator('[data-connections-toggle]')
  await expect(connections).toBeVisible()
  await connections.click()
  await expect(connections).toHaveAttribute('aria-pressed', 'true')
  await connections.click()
  await page.goto('/app?board=b-nova&view=discovery')
  await page.waitForFunction(() => {
    try {
      const raw = localStorage.getItem('kanbantoolkit-state-v3')
      return Boolean(raw && JSON.parse(raw).state?.items?.some((item: { id: string }) => item.id === 'st-cost-attribution'))
    } catch {
      return false
    }
  })
  // A legacy hierarchy edge between two rendered options is drawn over the Discovery flow.
  await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const parsed = JSON.parse(localStorage.getItem(key)!) as { state?: { edges?: Array<Record<string, unknown>> } }
    parsed.state?.edges?.push({
      id: 'e-discovery-legacy-link',
      kind: 'decomposition',
      from: 'st-cost-attribution',
      to: 'st-audit-backfill',
    })
    localStorage.setItem(key, JSON.stringify(parsed))
  })
  await page.reload()
  const novaBar = page.locator('[data-discovery-view] [data-discovery-toolbar]')
  await novaBar.locator('[data-connections-toggle]').click()
  await expect(page.locator('[data-connection-links]')).toBeVisible()
  await expect(page.locator('[data-connection-link="e-discovery-legacy-link"]')).toHaveAttribute('data-connection-kind', 'hierarchy')
  await expect(page.locator('[data-connection-kind="dependency"]')).toHaveCount(0)
  await page.goto(ATLAS_DISCOVERY)
  await expect(view).toBeVisible()

  // Filters narrow the discovery options, and the closed drawer keeps an active-filter notice.
  await bar.locator('[data-filters-toggle]').click()
  const filters = page.locator('[data-filters-panel]')
  await expect(filters).toBeVisible()
  await expect(filters.getByRole('heading', { name: 'Option filters' })).toBeVisible()
  await filters.getByPlaceholder(/Title or description/).fill('usage-based')
  await expect(laneRegion(page, 'Ideas', 'Discovery').locator('[data-card-id="st-usage-billing"]')).not.toHaveAttribute('data-filter-dimmed', '')
  await expect(laneRegion(page, 'Ideas', 'Discovery').locator('[data-card-id="st-pricing-experiment"]')).toHaveAttribute('data-filter-dimmed', '')
  await filters.getByRole('button', { name: 'Close filters' }).click()
  await expect(filters).toHaveCount(0)
  const notice = view.locator('[data-filter-notice]')
  await expect(notice).toBeVisible()
  await expect(notice).toContainText('options')
  await notice.locator('[data-filter-notice-clear]').click()
  await expect(notice).toHaveCount(0)
  await expect(laneRegion(page, 'Ideas', 'Discovery').locator('[data-card-id="st-pricing-experiment"]')).not.toHaveAttribute('data-filter-dimmed', '')

  // Activity opens the board's own stream.
  await bar.locator('[data-board-activity-toggle]').click()
  const activity = page.locator('[data-board-activity]')
  await expect(activity).toBeVisible()
  await activity.locator('[data-board-activity-close]').click()
  await expect(activity).toHaveCount(0)

  // Edit layout and settings stay with the rest of the board controls, inside one Board menu.
  await expect(bar.locator('[data-board-menu-trigger]')).toBeVisible()
  await bar.locator('[data-board-menu-trigger]').click()
  const boardMenu = page.getByRole('menu', { name: 'Board' })
  await expect(boardMenu.getByRole('menuitem', { name: 'Edit layout', exact: true })).toBeVisible()
  await expect(boardMenu.getByRole('menuitem', { name: 'Board settings', exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
})

test('discovery options keep date-driven warnings and never delivery aging or ownership', async ({ page }) => {
  await page.goto(ATLAS_DISCOVERY)
  const ideas = laneRegion(page, 'Ideas', 'Discovery')
  await expect(ideas.locator('[data-card-id="st-usage-billing"]')).toBeVisible()
  await page.waitForFunction((key) => {
    try {
      const raw = localStorage.getItem(key)
      return Boolean(raw && JSON.parse(raw).state?.items?.some((item: { id?: string }) => item.id === 'st-usage-billing'))
    } catch {
      return false
    }
  }, 'kanbantoolkit-state-v3')
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: {
        items?: Array<{
          id: string
          dueDate?: string
          targetStartDate?: string
          targetEndDate?: string
          assignees?: string[]
          checklist?: Array<{ id: string; text: string; done: boolean; dueDate?: string }>
        }>
        placements?: Array<{ itemId: string; boardId: string; laneEnteredAt?: number }>
      }
    }
    const item = parsed.state?.items?.find((entry) => entry.id === 'st-usage-billing')
    const placement = parsed.state?.placements?.find((entry) => entry.itemId === 'st-usage-billing' && entry.boardId === 'b-atlas')
    if (!item || !placement) return false
    item.dueDate = '2020-01-01'
    item.targetStartDate = '2020-01-02'
    item.targetEndDate = '2020-12-31'
    item.assignees = []
    item.checklist = [{ id: 'cl-discovery-date', text: 'Confirm pricing interview', done: false, dueDate: '2020-01-03' }]
    placement.laneEnteredAt = Date.now() - 30 * 86_400_000
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed, 'the seeded discovery option accepted dates and an old arrival').toBe(true)
  await page.reload()

  const card = laneRegion(page, 'Ideas', 'Discovery').locator('[data-card-id="st-usage-billing"]')
  await expect(card).toBeVisible()
  await expect(card.getByText(/in lane/)).toHaveCount(0)
  await expect(card.getByText('Unowned')).toHaveCount(0)
  await expect(card.getByText('Late start')).toBeVisible()
  await expect(card.getByText(/late sub-task/)).toBeVisible()
  await expect(card.locator('[data-due="overdue"]')).toBeVisible()

  await card.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  for (const key of ['overdue', 'lateSubtask', 'lateStart', 'dueBeforeTarget']) {
    await expect(panel.locator(`[data-card-warning="${key}"]`)).toBeVisible()
  }
  await expect(panel.locator('[data-card-warning="stale"]')).toHaveCount(0)
  await expect(panel.locator('[data-card-warning="unassigned"]')).toHaveCount(0)
})

test('a discovery lane splits and has WIP and policy controls but no Queue/Active mark', async ({ page }) => {
  await page.goto(ATLAS_DISCOVERY)
  await chooseBoardAction(page, 'Edit layout')
  await laneRegion(page, 'Explore', 'Discovery').getByRole('button', { name: 'Layout options' }).click()
  await page.getByRole('menuitem', { name: 'Split into columns', exact: true }).click()
  await expect(laneRegion(page, 'Column 1', 'Discovery')).toBeVisible()
  await expect(laneRegion(page, 'Column 2', 'Discovery')).toBeVisible()

  await laneRegion(page, 'Ideas', 'Discovery').getByRole('button', { name: 'Column properties' }).click()
  const settings = page.locator('[data-lane-settings]')
  await expect(settings.getByLabel('Kind')).toHaveCount(0)
  await settings.locator('#lane-wip').fill('1')
  await settings.locator('#lane-wip').press('Enter')
  await settings.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Save' }).click()

  // The flow still has exactly three top-level stages, and Ideas reports its over-limit state.
  const tops = flowBand(page, 'Discovery').locator('[data-lane-grid]').first().locator(':scope > [data-lane-col]')
  await expect(tops).toHaveCount(3)
  const ideas = laneRegion(page, 'Ideas', 'Discovery')
  await expect(ideas.locator('[data-wip-label="over"]')).toHaveText('Over WIP limit')
  await expect(ideas.locator('[data-wip-stripe="over"]')).toHaveCount(1)
  await expect(ideas).toHaveClass(/border-rose-400/)
  await expect(ideas.locator('[data-lane-header]').first()).toHaveClass(/bg-solid-rose-600/)
  await expect(ideas.locator('[data-wip-tone]')).toHaveCount(0)
})

test('commitment gates on Ready to commit exit criteria, keeps one placement and converts only on Initiatives', async ({ page }) => {
  await page.goto(ATLAS_DISCOVERY)
  const optionId = 'st-pricing-experiment'
  const secondId = 'st-trial-funnel'
  await moveToReady(page, optionId)
  await moveToReady(page, secondId)
  await addReadyCriterion(page)

  const option = page.locator(`[data-card-id="${optionId}"]`).first()
  await expect(option.locator('[data-card-exit-criteria-list]')).toContainText('Ready for review')

  // With the criterion open the nested destination menu refuses the whole commitment and the
  // option stays put.
  let menu = await openCardMenu(page, optionId)
  await menu.getByRole('button', { name: 'Commit to', exact: true }).hover()
  let flyout = page.locator('[data-card-flyout]')
  await expect(flyout).toBeVisible()
  await expect(flyout.getByRole('button', { name: /^Initiatives workflow/ })).toBeVisible()
  await expect(flyout.getByRole('button', { name: /^Cards\s+cards/ })).toBeVisible()
  await flyout.getByRole('button', { name: /^Initiatives workflow/ }).click()
  await expect(page.locator('[data-announcer]')).toContainText('Ready to commit has 1 unticked exit criterion.')
  await expect(page.locator('[data-commit-picker]')).toHaveCount(0)
  await expect(page.locator(`[data-card-id="${optionId}"]`)).toBeVisible()

  // Tick it, then commit into the Initiatives flow from the nested menu; the item becomes an Initiative.
  await page.locator(`[data-card-id="${optionId}"]`).first().locator('[data-card-exit-criteria-list]').getByRole('button', { name: 'Ready for review' }).click()
  menu = await openCardMenu(page, optionId)
  await menu.getByRole('button', { name: 'Commit to', exact: true }).hover()
  flyout = page.locator('[data-card-flyout]')
  await expect(flyout).toBeVisible()
  await flyout.getByRole('button', { name: /^Initiatives workflow/ }).click()
  await expect(page.locator('[data-commit-picker]')).toHaveCount(0)
  await expect(page.locator(`[data-card-id="${optionId}"]`)).toHaveCount(0)

  // The second option commits to the Cards flow from the same nested menu, keeping its card type
  // and staying a card.
  await page.locator(`[data-card-id="${secondId}"]`).first().locator('[data-card-exit-criteria-list]').getByRole('button', { name: 'Ready for review' }).click()
  menu = await openCardMenu(page, secondId)
  await menu.getByRole('button', { name: 'Commit to', exact: true }).hover()
  flyout = page.locator('[data-card-flyout]')
  await expect(flyout).toBeVisible()
  await flyout.getByRole('button', { name: /^Cards\s+cards/ }).click()
  await expect(page.locator('[data-commit-picker]')).toHaveCount(0)
  await expect(page.locator(`[data-card-id="${secondId}"]`)).toHaveCount(0)

  // On Delivery the Initiative sits in its committed section and the card in Cards Committed.
  await page.getByRole('button', { name: 'Delivery', exact: true }).click()
  await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible()
  const initiatives = page.locator('[data-workflow="initiatives"]').first()
  await expect(initiatives.locator(`[data-card-id="${optionId}"]`)).toBeVisible()
  await expect(initiatives.locator('[data-section-id]').filter({ hasText: 'Committed' }).first().locator(`[data-card-id="${optionId}"]`)).toBeVisible()
  await expect(laneRegion(page, 'Committed', 'Cards').locator(`[data-card-id="${secondId}"]`)).toBeVisible()
  await expect(laneRegion(page, 'Committed', 'Support').locator(`[data-card-id="${secondId}"]`)).toHaveCount(0)

  const stored = await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('kanbantoolkit-state-v3')!)
    return raw.state as {
      items: Array<{ id: string; typeId: string; log?: Array<{ note?: string }> }>
      placements: Array<{ boardId: string; itemId: string }>
    }
  })
  const converted = stored.items.find((item) => item.id === optionId)!
  expect(converted.typeId).toBe('t-initiative')
  expect(converted.log?.some((entry) => entry.note?.includes('Converted from a card (was Spike)'))).toBe(true)
  expect(converted.log?.some((entry) => entry.note?.includes('Discovery: Ready to commit → Initiatives: Committed'))).toBe(true)
  const card = stored.items.find((item) => item.id === secondId)!
  expect(card.typeId).toBe('t-story')
  expect(card.log?.some((entry) => entry.note?.includes('Discovery: Ready to commit → Cards: Committed'))).toBe(true)
  expect(stored.placements.filter((placement) => placement.itemId === optionId && placement.boardId === 'b-atlas')).toHaveLength(1)
  expect(stored.placements.filter((placement) => placement.itemId === secondId && placement.boardId === 'b-atlas')).toHaveLength(1)
})

test('a Program board offers its single Initiatives flow in the nested commit menu', async ({ page }) => {
  await page.goto('/app?board=b-delivery&view=discovery')
  await expect(page.locator('[data-discovery-view]')).toBeVisible()
  await page.getByRole('button', { name: 'Option', exact: true }).click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel.getByLabel('Title')).toHaveValue('New option')
  await panel.getByLabel('Title').fill('Program discovery bet')
  await panel.getByRole('button', { name: 'Close' }).click()
  const id = await laneRegion(page, 'Ideas', 'Discovery')
    .locator('[data-card-id]')
    .filter({ hasText: 'Program discovery bet' })
    .getAttribute('data-card-id')
  expect(id).toBeTruthy()
  await moveToReady(page, id!)

  const menu = await openCardMenu(page, id!)
  await menu.getByRole('button', { name: 'Commit to', exact: true }).hover()
  const flyout = page.locator('[data-card-flyout]')
  await expect(flyout).toBeVisible()
  await expect(flyout.getByRole('button', { name: /^Initiatives workflow/ })).toHaveCount(1)
  await expect(flyout.getByRole('button', { name: /^Cards/ })).toHaveCount(0)
  await flyout.getByRole('button', { name: /^Initiatives workflow/ }).click()
  await expect(page.locator('[data-commit-picker]')).toHaveCount(0)
  await expect(page.locator('[data-announcer]')).toContainText('Committed “Program discovery bet” to Initiatives.')
  await expect(page.locator(`[data-card-id="${id}"]`)).toHaveCount(0)

  await page.getByRole('button', { name: 'Delivery', exact: true }).click()
  const initiatives = page.locator('[data-workflow="initiatives"]').first()
  await expect(initiatives.locator(`[data-card-id="${id}"]`)).toBeVisible()
  await expect(initiatives.locator(`[data-card-id="${id}"]`)).toContainText('Program discovery bet')
})

test('dragging a delivery card offers no discovery lane to move back into', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-invoice-numbering"]').click({ button: 'right' })
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  await expect(menu).toBeVisible()
  await menu.getByRole('button', { name: 'Move to lane' }).hover()
  const flyout = page.locator('[data-card-flyout]')
  await expect(flyout).toBeVisible()
  for (const stage of ['Ideas', 'Explore', 'Ready to commit']) {
    await expect(flyout.getByRole('button', { name: stage, exact: true })).toHaveCount(0)
  }
  await page.keyboard.press('Escape')
})

test('End-to-end composes discovery, the gate and delivery as a read-only reading', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=end-to-end')
  const view = page.locator('[data-end-to-end-view]')
  await expect(view).toBeVisible()
  await expect(view).toContainText('read-only')
  const flows = view.locator('[data-end-to-end-flow]')
  await expect(flows).toHaveCount(4)
  await expect(view.locator('[data-end-to-end-stage="ideas"]')).toBeVisible()
  await expect(view.locator('[data-end-to-end-stage="explore"]')).toBeVisible()
  await expect(view.locator('[data-end-to-end-stage="readyToCommit"]')).toBeVisible()
  await expect(view.locator('[data-end-to-end-stage="committed"]').first()).toBeVisible()
  await expect(view).toContainText('Commitment gate')
  await expect(view.locator('[data-end-to-end-item="st-usage-billing"]')).toBeVisible()
  await expect(
    view
      .locator('[data-end-to-end-flow="flow-b-atlas-cards"] [data-end-to-end-stage="done"] [data-end-to-end-item="st-signup-screens"]'),
  ).toBeVisible()

  const order = await view.evaluate((root) => {
    const discovery = root.querySelector('[data-end-to-end-flow="flow-b-atlas-discovery"]')!.getBoundingClientRect().top
    const gate = [...root.querySelectorAll('div')].find((el) => el.textContent?.trim() === 'Commitment gate')!.getBoundingClientRect().top
    const delivery = root.querySelector('[data-end-to-end-flow="flow-b-atlas-initiatives"]')!.getBoundingClientRect().top
    return { discovery, gate, delivery }
  })
  expect(order.discovery).toBeLessThan(order.gate)
  expect(order.gate).toBeLessThan(order.delivery)

  // No edit, create, commit or drag controls exist, and End-to-end is no longer listed in the
  // board navigation — only an explicit link opens it.
  await expect(view.getByRole('button', { name: 'Option', exact: true })).toHaveCount(0)
  await expect(view.locator('[data-board-menu-trigger]')).toHaveCount(0)
  await expect(view.locator('[data-card-id]')).toHaveCount(0)
  await expect(page.locator('[data-board-nav]').getByRole('button', { name: 'End-to-end', exact: true })).toHaveCount(0)

  const before = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('kanbantoolkit-state-v3')!).state
    return JSON.stringify({ items: state.items, placements: state.placements, lanes: state.lanes, flows: state.flows })
  })
  await view.locator('[data-end-to-end-item="st-usage-billing"]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.locator('[data-panel-readonly]')).toBeVisible()
  await expect(panel.getByLabel('Title')).toBeDisabled()
  await expect(panel.getByRole('button', { name: 'Commit…' })).toHaveCount(0)
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toHaveCount(0)
  const after = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('kanbantoolkit-state-v3')!).state
    return JSON.stringify({ items: state.items, placements: state.placements, lanes: state.lanes, flows: state.flows })
  })
  expect(after).toBe(before)

  // A reload with the item still open keeps the drawer read-only.
  await page.goto('/app?board=b-atlas&view=end-to-end&item=st-usage-billing')
  await expect(page.locator('[data-end-to-end-view]')).toBeVisible()
  await expect(panel).toBeVisible()
  await expect(panel.locator('[data-panel-readonly]')).toBeVisible()
  await expect(panel.getByLabel('Title')).toBeDisabled()
  await expect(panel.getByPlaceholder(/Write a comment/)).toHaveCount(0)
})

test('discarding an option files it as Discarded and restoring returns it to its discovery cell', async ({ page }) => {
  await page.goto(ATLAS_DISCOVERY)
  const id = 'st-trial-funnel'
  await dropAtEnd(page, id, 'Explore', 'Discovery')
  await expect(laneRegion(page, 'Explore', 'Discovery').locator(`[data-card-id="${id}"]`)).toBeVisible()

  // The drawer's More menu and the card menu offer only Discard for an option: no Archive or Delete.
  await page.locator(`[data-card-id="${id}"]`).click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'More', exact: true }).click()
  const more = page.locator('[data-item-more-menu]')
  await expect(more.getByRole('menuitem', { name: 'Discard', exact: true })).toBeVisible()
  await expect(more.getByRole('menuitem', { name: 'Cancel', exact: true })).toHaveCount(0)
  await expect(more.getByRole('menuitem', { name: 'Archive', exact: true })).toHaveCount(0)
  await expect(more.getByRole('menuitem', { name: 'Delete', exact: true })).toHaveCount(0)
  await panel.getByRole('button', { name: 'Close' }).click()

  const menu = await openCardMenu(page, id)
  await expect(menu.getByRole('button', { name: 'Discard', exact: true })).toBeVisible()
  await expect(menu.getByRole('button', { name: 'Cancel', exact: true })).toHaveCount(0)
  await expect(menu.getByRole('button', { name: 'Archive', exact: true })).toHaveCount(0)
  await expect(menu.getByRole('button', { name: 'Delete', exact: true })).toHaveCount(0)
  await menu.getByRole('button', { name: 'Discard', exact: true }).click()
  const confirm = page.locator('[data-confirm-dialog]')
  await expect(confirm).toBeVisible()
  await expect(confirm).not.toContainText('Completed')
  await confirm.getByLabel(/Why are you discarding it/).fill('Not worth exploring this quarter')
  await confirm.getByRole('button', { name: 'Discard', exact: true }).click()
  await expect(page.locator(`[data-card-id="${id}"]`)).toHaveCount(0)

  await chooseBoardView(page, 'Archive')
  const row = page.locator('tr', { hasText: 'Instrument the trial funnel' })
  await expect(row).toBeVisible()
  await expect(row.getByText('Discarded')).toBeVisible()
  await expect(row.getByText('Completed')).toHaveCount(0)
  await row.getByRole('button', { name: /Restore/ }).click()
  await expect(row).toHaveCount(0)

  await page.getByRole('button', { name: 'Discovery', exact: true }).click()
  await expect(page.locator('[data-discovery-view]')).toBeVisible()
  await expect(laneRegion(page, 'Explore', 'Discovery').locator(`[data-card-id="${id}"]`)).toBeVisible()
})

test('Timeline, Flow, Planning and Dashboard read delivery work only while Work map groups Discovery people', async ({ page }) => {
  const optionTitles = [
    'Add usage-based billing events',
    'Split the pricing experiment framework',
    'Instrument the trial funnel',
  ]

  await page.goto('/app?board=b-atlas&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  for (const stage of ['st-usage-billing', 'st-pricing-experiment', 'st-trial-funnel']) {
    await expect(page.locator(`[data-timeline-label-id="${stage}"]`)).toHaveCount(0)
  }
  for (const title of optionTitles) await expect(page.locator('[data-timeline-body]')).not.toContainText(title)

  await page.goto('/app?board=b-atlas&view=flow')
  await expect(page.locator('[data-flow-view]')).toBeVisible()
  for (const title of optionTitles) await expect(page.locator('[data-flow-view]')).not.toContainText(title)

  await page.goto('/app?board=b-atlas&view=planning')
  await expect(page.locator('[data-planning-view]')).toBeVisible()
  for (const title of optionTitles) await expect(page.locator('[data-planning-view]')).not.toContainText(title)

  await page.goto('/app?board=b-atlas&view=workmap')
  await expect(page.locator('[data-workmap]')).toBeVisible()
  for (const title of optionTitles) await expect(page.locator('[data-workmap]')).not.toContainText(title)
  await expect(page.locator('[data-workmap-node="discovery"]')).toHaveCount(1)
  await expect(page.locator('[data-workmap]')).not.toContainText('Jonah Tran')

  await page.goto('/app?board=b-atlas&view=dashboard')
  await expect(page.locator('main')).toContainText('Dashboard')
  for (const title of optionTitles) await expect(page.locator('main')).not.toContainText(title)

  // A blocked discovery option on Nova raises no Dashboard row or attention signal.
  await page.goto('/app?board=b-nova&view=dashboard')
  await expect(page.locator('main')).toContainText('Dashboard')
  await expect(page.locator('main')).not.toContainText('Retire the legacy auth endpoint')
  await expect(page.locator('main')).not.toContainText('Cost attribution per tenant')
})

test('Discovery create buttons keep an open drawer and act on click only', async ({ page }) => {
  await page.goto(ATLAS_DISCOVERY)
  const panel = page.locator('[data-item-panel]')
  const ideas = laneRegion(page, 'Ideas', 'Discovery')
  const options = ideas.locator('[data-card-id]')
  const toolbarOption = page.getByRole('button', { name: 'Option', exact: true })

  // Make sure Ideas has an option to hold open while the create buttons are pressed.
  if ((await options.count()) === 0) {
    await toolbarOption.click()
    await expect(panel).toBeVisible()
    await panel.getByRole('button', { name: 'Close' }).click()
    await expect(panel).toHaveCount(0)
  }
  const openExisting = async () => {
    await options.first().click()
    await expect(panel).toBeVisible()
    return panel.getByLabel('Title')
  }
  const closePanel = async () => {
    await panel.getByRole('button', { name: 'Close' }).click()
    await expect(panel).toHaveCount(0)
  }
  const pressWithoutRelease = async (button: import('@playwright/test').Locator, title: import('@playwright/test').Locator) => {
    await button.scrollIntoViewIfNeeded()
    const box = (await button.boundingBox())!
    const old = await title.inputValue()
    const count = await options.count()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await expect(panel).toBeVisible()
    await expect(title).toHaveValue(old)
    await expect.poll(() => options.count()).toBe(count)
    await page.mouse.up()
  }

  let before = await options.count()
  let title = await openExisting()
  await pressWithoutRelease(ideas.getByRole('button', { name: /^Add option to / }), title)
  await expect(panel.getByLabel('Title')).toHaveValue('New option')
  await expect(panel.getByLabel('Title')).toBeFocused()
  await expect.poll(() => options.count()).toBe(before + 1)
  await closePanel()

  before = await options.count()
  title = await openExisting()
  await pressWithoutRelease(toolbarOption, title)
  await expect(panel.getByLabel('Title')).toHaveValue('New option')
  await expect(panel.getByLabel('Title')).toBeFocused()
  await expect.poll(() => options.count()).toBe(before + 1)
})

