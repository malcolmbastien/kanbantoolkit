import { expect, test, type Page } from '@playwright/test'
import { cardsIn, chooseBoardAction, chooseBoardView, flowBand, lane, openBoard } from './support'

/**
 * A board's cards flows.
 *
 * The demo's Team Atlas carries two — the team's own "Cards" and a "Support" queue — and they are
 * stacked the way the board's flows are: each with its own header, its own count, and its own
 * design controls in edit mode. Nothing is hidden behind a tab, so a card crossing flows is a drag
 * between two visible trees.
 */

const editBoard = (page: Page) => chooseBoardAction(page, 'Edit layout')
const saveBoard = (page: Page) => page.getByRole('button', { name: 'Save' }).click()
const bands = (page: Page) => page.locator('[data-flow-band]')
const band = (page: Page, name: string) => flowBand(page, name)
const flowNames = (page: Page) =>
  bands(page).evaluateAll((elements) => elements.map((el) => (el as HTMLElement).dataset.flowName ?? ''))
const addFlow = (page: Page) => page.getByRole('button', { name: 'Add a cards flow' }).click()
const editControl = (page: Page, name: string) => page.getByRole('button', { name: `Edit workflow ${name}` })

/** Rename a flow in its single name/colour/icon control while Edit layout is open. */
async function rename(page: Page, from: string, to: string): Promise<void> {
  await editControl(page, from).click()
  await page.getByRole('textbox', { name: `${from} name` }).fill(to)
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
}

test('a team board names its initiatives workflow from the header', async ({ page }) => {
  await openBoard(page)
  await expect(page.getByRole('heading', { name: 'Initiatives workflow' })).toBeVisible()

  await editBoard(page)
  const control = page.getByRole('button', { name: 'Edit workflow Initiatives workflow' })
  await control.click()
  const field = page.getByRole('textbox', { name: 'Initiatives workflow name' })
  await field.fill('Outcomes')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Outcomes' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Save' })).toBeEnabled()
  await saveBoard(page)

  await expect(page.getByRole('heading', { name: 'Outcomes' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit workflow Outcomes' })).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Outcomes' })).toBeVisible()
  await page.getByRole('button', { name: 'Collapse Outcomes' }).click()
  await page.getByRole('button', { name: 'Expand Outcomes' }).click()
  await expect(page.getByRole('heading', { name: 'Outcomes' })).toBeVisible()
})

test('a team board tints its initiatives columns darker than its cards columns', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await openBoard(page)
  const initiatives = page.locator('[data-workflow="initiatives"]')
  const cards = band(page, 'Cards')
  const initiativeColumn = () =>
    initiatives.locator(':scope > [data-section-id]').filter({ hasText: /In Progress/i }).first()
  const cardsColumn = () =>
    cards
      .locator('[role="treeitem"][aria-level="2"]:not([data-lane-cell])')
      .filter({ hasText: /In Progress/i })
      .first()

  // The workflow shelf stays the neutral header both flows share; the columns carry the tint.
  const initiativesShelf = page
    .locator('[data-flow-header]')
    .filter({ has: page.getByRole('heading', { name: 'Initiatives workflow' }) })
    .first()
  const cardsShelf = band(page, 'Cards').locator('[data-flow-header]').first()
  const background = (locator: typeof initiativesShelf) =>
    locator.evaluate((el) => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 1
      const g = canvas.getContext('2d')!
      g.fillStyle = getComputedStyle(el).backgroundColor
      g.fillRect(0, 0, 1, 1)
      return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).join(',')
    })
  expect(await background(initiativesShelf)).toBe(await background(cardsShelf))

  const luminance = (locator: typeof initiatives) =>
    locator.evaluate((el) => {
      const ground = el.closest('[data-board-density]')!
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 1
      const g = canvas.getContext('2d')!
      // Composite a translucent column ground over the board, as the eye sees it.
      g.fillStyle = getComputedStyle(ground).backgroundColor
      g.fillRect(0, 0, 1, 1)
      g.fillStyle = getComputedStyle(el).backgroundColor
      g.fillRect(0, 0, 1, 1)
      const [r, gr, b] = [...g.getImageData(0, 0, 1, 1).data].map((v) => {
        const c = v / 255
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * gr + 0.0722 * b
    })

  const check = async () => {
    expect(await luminance(initiativeColumn())).toBeLessThan(await luminance(cardsColumn()))
    const initiativeHeader = initiativeColumn().locator('[data-lane-header]').first()
    const cardsHeader = cardsColumn().locator('[data-lane-header]').first()
    expect(await luminance(initiativeHeader)).toBeLessThan(await luminance(cardsHeader))
  }
  await check()

  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  await check()
})

test('a program board keeps its own initiatives deeper and linked workflows lighter', async ({ page }) => {
  await page.goto('/app?board=b-delivery')
  const own = page.locator('[data-program-primary-workflow] [data-workflow="initiatives"]')
  const ownColumn = own.locator(':scope > [data-section-id]').filter({ hasText: /In Progress/i }).first()
  await expect(ownColumn).toHaveClass(/bg-initiative-inprogress-surface/)
  await expect(ownColumn.locator('[data-lane-header]').first()).toHaveClass(/bg-initiative-inprogress-header/)

  const linked = page.locator('[data-linked-workflow] [data-workflow="initiatives"]')
  await expect(linked).toHaveCount(2)
  for (const flow of await linked.all()) {
    const column = flow.locator(':scope > [data-section-id]').filter({ hasText: /In Progress/i }).first()
    await expect(column).toHaveClass(/bg-indigo-50\/60/)
    await expect(column.locator('[data-lane-header]').first()).toHaveClass(/bg-indigo-200/)
  }
})

test('a workflow’s colour and icon are chosen in edit mode and persist', async ({ page }) => {
  await openBoard(page)
  const cards = band(page, 'Cards')
  await expect(cards.locator('[data-flow-mark]')).toHaveAttribute('data-flow-color', '#6366f1')
  await expect(cards.locator('[data-flow-mark]')).toHaveAttribute('data-flow-icon', 'square-check')
  // The header mark is sized and weighted to lead the title, not sit as a tiny accessory.
  expect(Math.round((await cards.locator('[data-flow-mark]').boundingBox())!.width)).toBe(20)
  expect(
    await cards.locator('[data-flow-mark] svg').evaluate((el) => ({
      width: el.getAttribute('width'),
      stroke: el.getAttribute('stroke-width'),
    })),
  ).toEqual({ width: '16', stroke: '2.35' })
  const initiativesHeader = page.locator('[data-flow-header]').filter({ has: page.getByRole('heading', { name: 'Initiatives workflow' }) })
  await expect(initiativesHeader.locator('[data-flow-mark]')).toHaveAttribute('data-flow-icon', 'rocket')

  await editBoard(page)
  await expect(page.getByRole('button', { name: 'Edit workflow Initiatives workflow' })).toBeVisible()

  // The mark and name are one control: no separate rename button, colour trigger or icon trigger
  // sits beside it, and the single control carries the persistent edit cue.
  const markTrigger = cards.getByRole('button', { name: 'Edit workflow Cards' })
  await expect(markTrigger).toBeVisible()
  await expect(markTrigger).toHaveClass(/border-dashed/)
  await expect(markTrigger).toContainText('Cards')
  await expect(markTrigger.locator('[data-flow-title-edit-cue]')).toBeVisible()
  await expect(markTrigger.locator('[data-flow-mark]')).toHaveCount(1)
  await expect(markTrigger.locator('[data-flow-mark]')).toHaveAttribute('data-flow-color', '#6366f1')
  await expect(markTrigger.locator('[data-flow-mark]')).toHaveAttribute('data-flow-icon', 'square-check')
  await expect(markTrigger.locator('[data-flow-mark-edit-cue]')).toHaveCount(0)
  await expect(cards.getByRole('button', { name: 'Rename Cards' })).toHaveCount(0)
  await expect(cards.locator('[data-flow-header] [data-type-icon-trigger]')).toHaveCount(0)
  await expect(cards.locator('[data-flow-header] [data-color]')).toHaveCount(0)
  const markTriggerBox = (await markTrigger.boundingBox())!
  await markTrigger.click()

  const appearance = page.getByRole('group', { name: 'Cards appearance' })
  await expect(appearance).toBeVisible()
  await expect(appearance.getByRole('textbox', { name: 'Cards name' })).toHaveValue('Cards')
  const colourPanel = appearance.getByRole('group', { name: 'Cards colour presets' })
  const iconPanel = appearance.getByRole('group', { name: 'Cards icon' })
  await expect(colourPanel.getByRole('button')).toHaveCount(18)
  for (const name of ['Red', 'Yellow', 'Green', 'Blue', 'Purple', 'Fuchsia']) {
    await expect(colourPanel.getByRole('button', { name })).toBeVisible()
  }
  await expect(iconPanel.getByRole('button', { name: 'Default icon' })).toBeVisible()
  await expect(iconPanel.getByRole('button', { name: 'Bug icon' })).toBeVisible()

  // The open header is raised above the other sticky workflow headers while its panel shows.
  await expect(cards.locator('[data-flow-header]')).toHaveCSS('z-index', '50')
  await expect(page.locator('[data-workflow="boundary"] [data-flow-header]')).toHaveCSS('z-index', '20')
  const appearanceBox = (await appearance.boundingBox())!
  expect(appearanceBox.y - (markTriggerBox.y + markTriggerBox.height)).toBeGreaterThanOrEqual(0)
  expect(appearanceBox.y - (markTriggerBox.y + markTriggerBox.height)).toBeLessThan(20)
  expect(Math.abs(appearanceBox.x - markTriggerBox.x)).toBeLessThan(20)

  // One visit sets both: the panel stays open across the colour and icon choices.
  await colourPanel.getByRole('button', { name: 'Rose' }).click()
  await expect(cards.locator('[data-flow-mark]')).toHaveAttribute('data-flow-color', '#f43f5e')
  await expect(appearance).toBeVisible()
  await iconPanel.getByRole('button', { name: 'Bug icon' }).click()
  await expect(cards.locator('[data-flow-mark]')).toHaveAttribute('data-flow-icon', 'bug')
  await expect(cards.locator('[data-flow-header]')).toHaveCSS('z-index', '50')

  await page.keyboard.press('Escape')
  await expect(appearance).toHaveCount(0)
  await expect(cards.locator('[data-flow-header]')).toHaveCSS('z-index', '20')
  await expect(markTrigger).toBeFocused()

  // Done is a clear dismissal in the footer and also returns focus to the control.
  await markTrigger.click()
  await expect(appearance).toBeVisible()
  await appearance.getByRole('button', { name: 'Done' }).click()
  await expect(appearance).toHaveCount(0)
  await expect(markTrigger).toBeFocused()
  await saveBoard(page)

  await expect(page.getByRole('button', { name: 'Edit workflow Cards' })).toHaveCount(0)
  const saved = band(page, 'Cards')
  await expect(saved.locator('[data-flow-mark]')).toHaveAttribute('data-flow-color', '#f43f5e')
  await expect(saved.locator('[data-flow-mark]')).toHaveAttribute('data-flow-icon', 'bug')
  await page.reload()
  await expect(band(page, 'Cards').locator('[data-flow-mark]')).toHaveAttribute('data-flow-color', '#f43f5e')
  await expect(band(page, 'Cards').locator('[data-flow-mark]')).toHaveAttribute('data-flow-icon', 'bug')
})

test('the workflow appearance popup stays open while wheel or scrollbar moves inside it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await openBoard(page)
  await editBoard(page)
  const cards = band(page, 'Cards')
  const trigger = cards.getByRole('button', { name: 'Edit workflow Cards' })
  await trigger.scrollIntoViewIfNeeded()
  await trigger.click()
  const appearance = page.getByRole('group', { name: 'Cards appearance' })
  await expect(appearance).toBeVisible()

  // At a desktop window height the whole Name/Colour/Icon popup fits without a scrollbar.
  const full = await appearance.evaluate((el) => ({ client: el.clientHeight, scroll: el.scrollHeight }))
  expect(full.scroll, 'the popup needs no internal scrollbar at desktop height').toBeLessThanOrEqual(full.client + 1)
  const fullBox = (await appearance.boundingBox())!
  await page.mouse.move(fullBox.x + fullBox.width / 2, fullBox.y + 24)
  await page.mouse.wheel(0, 240)
  await expect(appearance).toBeVisible()

  // A resize dismisses the open popup; once that has landed, reopen it in a short window where it
  // scrolls inside itself — wheel and its scrollbar never dismiss it.
  await page.setViewportSize({ width: 1280, height: 330 })
  await expect(appearance).toHaveCount(0)
  await trigger.click()
  await expect(appearance).toBeVisible()
  const short = await appearance.evaluate((el) => ({
    client: el.clientHeight,
    scroll: el.scrollHeight,
    top: el.scrollTop,
  }))
  expect(short.scroll).toBeGreaterThan(short.client)
  const shortBox = (await appearance.boundingBox())!
  await page.mouse.move(shortBox.x + shortBox.width / 2, shortBox.y + shortBox.height / 2)
  await page.mouse.wheel(0, 160)
  await expect.poll(() => appearance.evaluate((el) => el.scrollTop)).toBeGreaterThan(short.top)
  await expect(appearance).toBeVisible()
  // Dragging the scrollbar (the panel receiving its own scroll) keeps it open too.
  await appearance.evaluate((el) => {
    el.scrollTop = 0
    el.dispatchEvent(new Event('scroll'))
  })
  await expect(appearance).toBeVisible()
})

test('the demo ships a board with two cards flows, and they read apart', async ({ page }) => {
  await openBoard(page)

  // Team Atlas carries its own flow and a support queue: two bands, in the board's order.
  expect(await flowNames(page)).toEqual(['Cards', 'Support'])
  // The support queue holds real work, in its own columns, without editing anything.
  expect(await cardsIn(page, 'Committed', 'Support')).toEqual(['st-triage-request'])
  expect(await cardsIn(page, 'In Progress', 'Support')).toEqual(['st-reproduce-report'])
  expect(await cardsIn(page, 'Done', 'Support')).toEqual(['st-answer-customer'])
  // And the team's own flow is untouched by it: its Committed is another set of cards.
  expect(await cardsIn(page, 'Committed', 'Cards')).not.toContain('st-triage-request')
})

test('a one-flow board is the band it always was — no tabs, one header', async ({ page }) => {
  await openBoard(page, '/app?board=b-nova')

  await expect(bands(page)).toHaveCount(1)
  await expect(band(page, 'Cards')).toBeVisible()
  await expect(page.getByRole('tablist')).toHaveCount(0)
})

test('a new flow is another band, with its own name, count and columns', async ({ page }) => {
  await openBoard(page)
  await editBoard(page)
  await addFlow(page)
  await rename(page, 'Cards Workflow 2', 'Escalations')
  await saveBoard(page)

  // Three bands, stacked in the board's order, each a tree of its own.
  await expect(bands(page)).toHaveCount(3)
  expect(await flowNames(page)).toEqual(['Cards', 'Support', 'Escalations'])
  for (const column of ['Committed', 'In Progress', 'Done']) {
    await expect(lane(page, column, 'Escalations')).toBeVisible()
  }
  // The new flow is empty; the team's own cards are still where they were.
  expect(await cardsIn(page, 'Committed', 'Escalations')).toEqual([])
  expect((await cardsIn(page, 'Committed', 'Cards')).length).toBeGreaterThan(0)
})

test('a cards flow is copied with its columns and description, without its cards', async ({ page }) => {
  await openBoard(page)
  await editBoard(page)

  const cards = band(page, 'Cards')
  await cards.getByLabel('Cards description').fill('Delivery and support.')
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Copy Cards' }).click()
  await saveBoard(page)

  const copy = band(page, 'Cards Copy')
  await expect(copy).toBeVisible()
  await expect(copy).toContainText('Delivery and support.')
  for (const column of ['Committed', 'Dev', 'Test', 'Done']) {
    await expect(lane(page, column, 'Cards Copy')).toBeVisible()
  }
  // The design came across; the work did not.
  expect(await cardsIn(page, 'Committed', 'Cards Copy')).toEqual([])
  expect((await cardsIn(page, 'Committed', 'Cards')).length).toBeGreaterThan(0)
})

test('a flow is named and placed from its header, and only in edit mode', async ({ page }) => {
  await openBoard(page)
  await editBoard(page)
  await addFlow(page)
  await rename(page, 'Cards Workflow 2', 'Escalations')

  // Place is the header's too: the bands are vertical, so it is up and down.
  await band(page, 'Escalations').getByRole('button', { name: 'Move Escalations up' }).click()
  expect(await flowNames(page)).toEqual(['Cards', 'Escalations', 'Support'])
  await saveBoard(page)
  expect(await flowNames(page)).toEqual(['Cards', 'Escalations', 'Support'])

  // Readers get the bands, not the design controls.
  await expect(page.getByRole('button', { name: 'Add a cards flow' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Move Escalations up' })).toHaveCount(0)
})

test('a flow that holds nothing can be removed, and the last one cannot', async ({ page }) => {
  await openBoard(page)
  await editBoard(page)
  await addFlow(page)
  await rename(page, 'Cards Workflow 2', 'Spike')
  await saveBoard(page)
  await expect(bands(page)).toHaveCount(3)

  await editBoard(page)
  // An occupied flow cannot go — and the button says which refusal it is: work, not the floor.
  await expect(band(page, 'Cards').getByRole('button', { name: 'Remove Cards' })).toBeDisabled()
  await expect(band(page, 'Cards').getByRole('button', { name: 'Remove Cards' })).toHaveAttribute(
    'title',
    /another flow first/,
  )
  await band(page, 'Spike').getByRole('button', { name: 'Remove Spike' }).click()
  await page.getByRole('button', { name: 'Remove flow' }).click()
  await saveBoard(page)
  await expect(bands(page)).toHaveCount(2)
  // The demo's two flows are their own; one of them still cannot go while it holds its cards.
  await editBoard(page)
  await expect(band(page, 'Support').getByRole('button', { name: 'Remove Support' })).toBeDisabled()
  await expect(band(page, 'Support').getByRole('button', { name: 'Remove Support' })).toHaveAttribute(
    'title',
    /another flow first/,
  )

  // A board with one cards flow says the other reason: the floor, not the work.
  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.goto('/app?board=b-nova')
  await editBoard(page)
  await expect(band(page, 'Cards').getByRole('button', { name: 'Remove Cards' })).toBeDisabled()
  await expect(band(page, 'Cards').getByRole('button', { name: 'Remove Cards' })).toHaveAttribute(
    'title',
    /at least one cards flow/,
  )
})

test('a card crosses flows by being dragged between two bands', async ({ page }) => {
  // Both bands on screen: a stacked board is taller than a tabbed one, and a drag is a pointer
  // gesture over what is visible.
  await page.setViewportSize({ width: 1400, height: 2200 })
  await openBoard(page)

  const [card] = await cardsIn(page, 'Committed', 'Cards')
  expect(card).toBeTruthy()
  const source = await page.locator(`[data-card-id="${card}"]`).boundingBox()
  const target = await lane(page, 'Committed', 'Support').boundingBox()
  if (!source || !target) throw new Error('nothing to drag')

  // No tab to rest on: both trees are on screen, so this is a plain drop into the other band.
  await page.mouse.move(source.x + source.width / 2, source.y + 18)
  await page.mouse.down()
  await page.mouse.move(target.x + target.width / 2, target.y + target.height - 8, { steps: 12 })

  // The shadow of the card in the air is in the lane it would land in — the *other* flow's lane —
  // and only there. Without a shared preview, the target tree had nothing to draw.
  await expect(band(page, 'Support').locator('[data-drop-placeholder]')).toHaveCount(1)
  await expect(band(page, 'Cards').locator('[data-drop-placeholder]')).toHaveCount(0)

  await page.mouse.up()

  await expect.poll(() => cardsIn(page, 'Committed', 'Support')).toContain(card)
  expect(await cardsIn(page, 'Committed', 'Cards')).not.toContain(card)
})

test('the card menu names the flows, and its move lands in the one chosen', async ({ page }) => {
  await openBoard(page)
  await editBoard(page)
  await addFlow(page)
  await rename(page, 'Cards Workflow 2', 'Escalations')
  await saveBoard(page)

  const [card] = await cardsIn(page, 'Committed', 'Cards')
  await page.locator(`[data-card-id="${card}"]`).click({ button: 'right' })
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  // The sub-menu opens on hover; a click toggles it shut again.
  await menu.getByRole('button', { name: 'Move to lane' }).hover()

  // Three flows, three Committeds: the destination is named by its flow.
  const flyout = page.locator('[data-card-flyout]')
  await expect(flyout.getByRole('group', { name: 'Escalations' })).toBeVisible()
  await flyout.getByRole('group', { name: 'Escalations' }).getByRole('button', { name: 'Committed' }).click()

  await expect.poll(() => cardsIn(page, 'Committed', 'Escalations')).toContain(card)
})

test('the toolbar card button chooses which cards flow a new card belongs to', async ({ page }) => {
  await openBoard(page)
  await editBoard(page)
  await addFlow(page)
  await rename(page, 'Cards Workflow 2', 'Escalations')
  await saveBoard(page)

  const onCards = await cardsIn(page, 'Committed', 'Cards')

  // The arrow beside Card names the board's flows; choosing one makes the card there.
  await page.getByRole('button', { name: 'Choose a workflow for the new card' }).click()
  const menu = page.getByRole('menu', { name: 'Add a card to' })
  await expect(menu.getByRole('menuitem', { name: 'Cards', exact: true })).toBeVisible()
  await menu.getByRole('menuitem', { name: 'Escalations', exact: true }).click()
  await expect.poll(() => cardsIn(page, 'Committed', 'Escalations')).toHaveLength(1)
  // The other flows did not grow: the choice named the destination, not a board-wide default.
  expect(await cardsIn(page, 'Committed', 'Cards')).toEqual(onCards)
  await page.keyboard.press('Escape')

  // The choice is the button's next answer too, so adding a second card is one press.
  await page.getByRole('button', { name: 'Card', exact: true }).click()
  await expect.poll(() => cardsIn(page, 'Committed', 'Escalations')).toHaveLength(2)
  expect(await cardsIn(page, 'Committed', 'Cards')).toEqual(onCards)
})

test('the dashboard reads every flow, one group at a time', async ({ page }) => {
  await openBoard(page)
  await editBoard(page)
  await addFlow(page)
  await rename(page, 'Cards Workflow 2', 'Escalations')
  await saveBoard(page)

  await chooseBoardView(page, 'Dashboard')
  // "Time in column" is per flow: the same column names would otherwise be identical answers.
  const section = page.locator('section').filter({ hasText: 'Time in column' })
  for (const name of ['Cards', 'Support', 'Escalations']) {
    await expect(section.getByRole('heading', { name, exact: true })).toBeVisible()
  }
})

test('a card finished in a second flow is archived as completed', async ({ page }) => {
  await openBoard(page)
  await editBoard(page)
  await addFlow(page)
  await rename(page, 'Cards Workflow 2', 'Escalations')
  await saveBoard(page)

  // The card finishes in the third flow's Done column — the menu is the deterministic door.
  const card = 'st-invoice-numbering'
  await page.locator(`[data-card-id="${card}"]`).click({ button: 'right' })
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  await menu.getByRole('button', { name: 'Move to lane' }).hover()
  // The flyout is scrollable: with three flows and the card-menu's own actions, the last flow's
  // Done cell can be below the fold. Scrolling the target into view is what a reader does.
  const escalationsDone = page
    .locator('[data-card-flyout]')
    .getByRole('group', { name: 'Escalations' })
    .getByRole('button', { name: 'Done' })
  await escalationsDone.scrollIntoViewIfNeeded()
  await escalationsDone.click()

  // Filed away from the card's own panel: it is Done, so the word is Archive.
  await page.locator(`[data-card-id="${card}"]`).click()
  const panel = page.locator('[data-item-panel]')
  await panel.getByRole('button', { name: 'More', exact: true }).click()
  await panel.getByRole('menuitem', { name: 'Archive', exact: true }).click()

  // The archive keeps one fact about it: the work was finished, in whichever flow it finished.
  await page.goto('/app?board=b-atlas&view=archive')
  const row = page.locator('tr', { hasText: 'Migrate invoice numbering' })
  await expect(row).toBeVisible()
  await expect(row.getByText('Completed')).toBeVisible()
  await expect(row.getByText('Cancelled')).toHaveCount(0)
  await expect(row.getByText('Discarded')).toHaveCount(0)
})

test('workflow rows that overflow hint at the edge with more columns', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1000 })
  await openBoard(page)

  const cards = flowBand(page, 'Cards')
  const support = flowBand(page, 'Support')
  const cardsScroll = cards.locator('[data-flow-scroll]')
  const right = (band: ReturnType<typeof flowBand>) => band.locator('[data-flow-hint="right"]')
  const left = (band: ReturnType<typeof flowBand>) => band.locator('[data-flow-hint="left"]')
  expect(await cardsScroll.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(40)

  await expect(right(cards)).toBeVisible()
  await expect(right(cards)).toHaveAttribute('aria-hidden', 'true')
  await expect(right(cards)).toHaveCSS('pointer-events', 'none')
  const rowBox = (await cardsScroll.boundingBox())!
  const signal = right(cards).locator('[data-flow-hint-signal]')
  await expect(signal).toHaveClass(/rounded-full/)
  const signalBox = (await signal.boundingBox())!
  expect(Math.round(signalBox.width), 'the chevron signal is a 32px button').toBe(32)
  expect(
    Math.abs(signalBox.y + signalBox.height / 2 - (rowBox.y + rowBox.height / 2)),
    'the chevron signal sits at the row’s vertical midpoint',
  ).toBeLessThanOrEqual(1)
  await expect(left(cards)).toHaveCount(0)
  await expect(right(support)).toBeVisible()
  // A row that fits has no hint, and each overflowing row keeps its own edges.
  await expect(page.locator('[data-workflow="initiatives"]').locator('..').locator('[data-flow-hint]')).toHaveCount(0)
  await expect(page.locator('[data-flow-scroll="boundary"]').locator('..').locator('[data-flow-hint]')).toHaveCount(0)

  await cardsScroll.evaluate((el) => {
    el.scrollLeft = 80
  })
  await expect(left(cards)).toBeVisible()
  await expect(right(cards)).toBeVisible()
  await expect(right(support)).toBeVisible()
  await expect(left(support)).toHaveCount(0)

  await cardsScroll.evaluate((el) => {
    el.scrollLeft = el.scrollWidth - el.clientWidth
  })
  await expect(right(cards)).toHaveCount(0)
  await expect(left(cards)).toBeVisible()

  // At the desktop minimum the two live dependency stages still fit, so its row has no hint.
  await page.setViewportSize({ width: 640, height: 900 })
  const boundary = page.locator('[data-workflow="boundary"]')
  await expect(boundary.locator('[data-flow-hint]')).toHaveCount(0)

  // A handheld screen hides the overlay: its header strip already names every column.
  await page.setViewportSize({ width: 500, height: 800 })
  await expect(page.locator('[data-column-strip]').first()).toBeVisible()
  await expect(page.locator('[data-flow-hint]').first()).toBeHidden()
})

test('workflow headers stay in view while their columns scroll', async ({ page }) => {
  await openBoard(page)
  const scroller = page.locator('[data-board-scroll]')
  const cards = flowBand(page, 'Cards')
  const cardsHeader = cards.locator(':scope > div').first()
  const initiativesHeader = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Initiatives workflow' }) })
    .locator(':scope > div')
    .first()
  const boundaryHeader = page.locator('[data-workflow="boundary"] > div').first()

  for (const header of [initiativesHeader, cardsHeader, boundaryHeader]) {
    expect(await header.evaluate((element) => getComputedStyle(element).position)).toBe('sticky')
  }

  // Scroll just inside the Cards band: its own header has passed the top, so it should be held
  // there rather than disappearing behind the initiatives above it.
  const offsets = await cards.evaluate((section) => {
    const box = section.closest('[data-board-scroll]') as HTMLElement
    const header = section.firstElementChild as HTMLElement
    return {
      top: box.scrollTop + header.getBoundingClientRect().top - box.getBoundingClientRect().top,
      height: section.getBoundingClientRect().height,
      headerHeight: header.getBoundingClientRect().height,
    }
  })
  expect(offsets.height, 'the Cards band is tall enough to scroll inside').toBeGreaterThan(offsets.headerHeight + 80)
  await scroller.evaluate((element, top) => {
    element.scrollTop = top
  }, offsets.top + 60)

  const held = await cardsHeader.evaluate((header) => {
    const box = header.closest('[data-board-scroll]')
    if (!box) return Number.NaN
    return Math.round(header.getBoundingClientRect().top - box.getBoundingClientRect().top)
  })
  // The board scroller has p-4, so its content box starts 16px below the scroller's edge.
  expect(held, 'the Cards header is held at the top of the scroller').toBeGreaterThanOrEqual(-1)
  expect(held).toBeLessThanOrEqual(20)
})


test('a cards flow keeps the board margin without a second inset', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 1100 })
  await openBoard(page)
  const cards = flowBand(page, 'Cards')
  const initiatives = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Initiatives workflow' }) })
    .first()
  const canvas = cards.locator('[data-workflow="cards"] > div').first()
  const [cardsBox, initiativesBox, canvasBox] = await Promise.all([
    cards.boundingBox(),
    initiatives.boundingBox(),
    canvas.boundingBox(),
  ])
  expect(cardsBox).toBeTruthy()
  expect(initiativesBox).toBeTruthy()
  expect(canvasBox).toBeTruthy()
  // One margin for every band; the cards canvas gives it no second inset of its own.
  expect(Math.round(cardsBox!.x)).toBe(Math.round(initiativesBox!.x))
  expect(Math.round(canvasBox!.x)).toBe(Math.round(cardsBox!.x))
  expect(Math.round(canvasBox!.width)).toBe(Math.round(cardsBox!.width))
  expect(await canvas.evaluate((element) => getComputedStyle(element).paddingLeft)).toBe('0px')
  expect(await canvas.evaluate((element) => getComputedStyle(element).paddingRight)).toBe('0px')
})

test('an expanding workflow opens its body under its header, not above the fold', async ({ page }) => {
  await openBoard(page)
  const cards = flowBand(page, 'Cards')
  await page.getByRole('button', { name: 'Collapse Cards' }).click()

  // The folded header is brought to the top, with the next workflow below it — the shape where the
  // scroll keeper used to hold that next card still and push the newly opened body above the fold.
  await cards.evaluate((element) => element.scrollIntoView({ block: 'start' }))
  await page.evaluate(() => new Promise(requestAnimationFrame))
  await page.getByRole('button', { name: 'Expand Cards' }).click()
  await expect(page.getByRole('button', { name: 'Collapse Cards' })).toBeVisible()
  await page.evaluate(() => new Promise(requestAnimationFrame))

  const geometry = await page.evaluate(() => {
    const scroller = document.querySelector('[data-board-scroll]')!
    const band = document.querySelector('[data-flow-band][data-flow-name="Cards"]')!
    const body = band.querySelector('[data-workflow="cards"]')!
    const viewport = scroller.getBoundingClientRect()
    return {
      scrollerTop: viewport.top,
      scrollerBottom: viewport.bottom,
      bandTop: band.getBoundingClientRect().top,
      bodyTop: body.getBoundingClientRect().top,
    }
  })
  // The header is at the top of the board, and the body starts below it inside the viewport.
  expect(geometry.bandTop).toBeGreaterThanOrEqual(geometry.scrollerTop - 2)
  expect(geometry.bodyTop).toBeGreaterThan(geometry.bandTop)
  expect(geometry.bodyTop).toBeLessThan(geometry.scrollerBottom)
})

test('a workflow folds away and keeps its name in view', async ({ page }) => {
  await openBoard(page)
  const cards = flowBand(page, 'Cards')
  const initiatives = page.locator('[data-workflow="initiatives"]')
  const boundary = page.locator('[data-workflow="boundary"]')

  await expect(cards.locator('[data-workflow="cards"]')).toBeVisible()
  await page.getByRole('button', { name: 'Collapse Cards' }).click()
  // The body goes; the band the reader is looking at does not. Its heading stays.
  await expect(cards.locator('[data-workflow="cards"]')).toHaveCount(0)
  await expect(cards.getByRole('heading', { name: 'Cards' })).toBeVisible()
  await page.getByRole('button', { name: 'Expand Cards' }).click()
  await expect(cards.locator('[data-workflow="cards"]')).toBeVisible()

  await expect(initiatives).toBeVisible()
  await page.getByRole('button', { name: 'Collapse Initiatives workflow' }).click()
  await expect(initiatives).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Initiatives workflow' })).toBeVisible()
  await page.getByRole('button', { name: 'Expand Initiatives workflow' }).click()
  await expect(initiatives).toBeVisible()

  await expect(boundary.locator('[data-boundary-stage]')).toHaveCount(2)
  await page.getByRole('button', { name: 'Collapse Dependencies from other boards' }).click()
  await expect(boundary.locator('[data-boundary-stage]')).toHaveCount(0)
  await expect(boundary.getByRole('heading', { name: 'Dependencies from other boards' })).toBeVisible()
  await page.getByRole('button', { name: 'Expand Dependencies from other boards' }).click()
  await expect(boundary.locator('[data-boundary-stage]')).toHaveCount(2)
})


test('an initiative with work below refuses a cross-column drop over another card there', async ({ page }) => {
  await openBoard(page)
  const initiatives = page.locator('[data-workflow="initiatives"]')
  const billing = initiatives.locator('[data-card-id="init-billing"]')
  const done = initiatives.locator('[data-section-id]').filter({ hasText: 'Done' }).first()
  const target = done.locator('[data-card-id="init-slo"]')
  await expect(billing).toBeVisible()
  await expect(target).toBeVisible()
  const card = (await billing.boundingBox())!
  const targetBox = (await target.boundingBox())!
  const at = { x: targetBox.x + targetBox.width / 2, y: targetBox.y + targetBox.height / 2 }
  await page.mouse.move(card.x + card.width / 2, card.y + 18)
  await page.mouse.down()
  await page.mouse.move(at.x, at.y, { steps: 12 })

  // The pointer is over a card in Done. That card is scenery while a lift is in flight, so the
  // section's refusal — and its no-drop cursor — is what the hand reads, not a pointer cursor.
  await expect(initiatives).toHaveAttribute('data-drop-refusal', '')
  const over = await page.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y)!
    return { cursor: getComputedStyle(el).cursor, card: Boolean(el.closest('[data-card-id]')) }
  }, at)
  expect(over.card, 'the card under the pointer gives way to its cell').toBe(false)
  expect(over.cursor, 'the destination shows the no-drop cursor over a card too').toBe('not-allowed')
  await page.mouse.up()

  // It does not move; the card stays where its work put it.
  const inProgress = initiatives.locator('[data-section-id]').filter({ hasText: 'In Progress' }).first()
  await expect(inProgress.locator('[data-card-id="init-billing"]')).toBeVisible()
  await expect(done.locator('[data-card-id="init-billing"]')).toHaveCount(0)
})

test('an initiative dragged over a cards workflow shows the no-drop cursor', async ({ page }) => {
  await openBoard(page)
  const initiatives = page.locator('[data-workflow="initiatives"]')
  const cards = page.locator('[data-workflow="cards"]').first()
  const billing = initiatives.locator('[data-card-id="init-billing"]')
  const targetCard = cards.locator('[data-card-id]').first()
  await expect(billing).toBeVisible()
  await expect(targetCard).toBeVisible()
  const cardBox = (await billing.boundingBox())!
  const targetBox = (await targetCard.boundingBox())!
  const at = { x: targetBox.x + targetBox.width / 2, y: targetBox.y + 18 }

  await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + 18)
  await page.mouse.down()
  await page.mouse.move(at.x, at.y, { steps: 12 })

  // The cards workflow refuses the initiative, so the hand becomes the blocked cursor even over
  // one of that flow's own cards.
  await expect(cards).toHaveAttribute('data-drop-refusal', '')
  const over = await page.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y)
    return {
      cursor: el ? getComputedStyle(el).cursor : '',
      card: Boolean(el?.closest('[data-card-id]')),
      inCards: Boolean(el?.closest('[data-workflow="cards"]')),
    }
  }, at)
  expect(over.inCards, 'the pointer is over the cards workflow').toBe(true)
  expect(over.card, 'the refusal reaches a card in that flow too').toBe(true)
  expect(over.cursor).toBe('not-allowed')

  await page.mouse.up()
  await expect(cards).not.toHaveAttribute('data-drop-refusal')
  await expect(
    initiatives.locator('[data-section-id]').filter({ hasText: 'In Progress' }).first().locator('[data-card-id="init-billing"]'),
  ).toBeVisible()
})

test('empty board space keeps the default cursor until a pan starts', async ({ page }) => {
  await openBoard(page)
  const cursor = (selector: string) =>
    page.locator(selector).first().evaluate((el) => getComputedStyle(el).cursor)
  expect(await cursor('[data-board-scroll]')).toBe('auto')
  expect(await cursor('[data-workflow="cards"] [data-flow-scroll]')).toBe('auto')
  expect(await cursor('[data-workflow="initiatives"]')).toBe('auto')
})

test('an initiative dragged within its own section shows a grabbing cursor over another card', async ({ page }) => {
  await openBoard(page)
  const initiatives = page.locator('[data-workflow="initiatives"]')
  const billing = initiatives.locator('[data-card-id="init-billing"]')
  const target = initiatives.locator('[data-card-id="init-signup-redesign"]')
  const card = (await billing.boundingBox())!
  const targetBox = (await target.boundingBox())!
  const at = { x: targetBox.x + targetBox.width / 2, y: targetBox.y + 18 }
  await page.mouse.move(card.x + card.width / 2, card.y + 18)
  await page.mouse.down()
  await page.mouse.move(at.x, at.y, { steps: 12 })
  await expect(initiatives).not.toHaveAttribute('data-drop-refusal')
  expect(
    await page.evaluate(({ x, y }) => getComputedStyle(document.elementFromPoint(x, y)!).cursor, at),
    'an accepted drop keeps the grabbing hand',
  ).toBe('grabbing')
  await page.mouse.up()
})
