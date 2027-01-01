import { expect, test, type Page } from '@playwright/test'
import { cardsIn, chooseBoardAction, dropAtEnd, lane, openBoard } from './support'

/**
 * The board's level-of-detail dial.
 *
 * Full is the card the app has always drawn. Summary keeps the key facts and no warning badge, and
 * Mini is a colour tile per item. What the levels must not change is the work
 * itself — the same cards, the same count, the same click, drag and design mode — so each test
 * checks the board's behaviour as well as the drawing.
 */

const ATLAS = '/app?board=b-atlas'
const NOVA = '/app?board=b-nova'
const STORE_KEY = 'kanbantoolkit-state-v3'

async function choose(page: Page, level: 'Mini' | 'Compact' | 'Summary' | 'Full'): Promise<void> {
  const dial = page.getByRole('radiogroup', { name: 'Level of detail' })
  const trigger = page.getByRole('button', { name: /^Detail: / })
  // Opening or closing the drawer widens or narrows the board; the secondary bar swaps between
  // the inline dial and the compact button on the next ResizeObserver tick. Wait for whichever
  // control settles, retrying if the swap happens in the middle of the click.
  for (let attempt = 0; ; attempt++) {
    if (await dial.isVisible().catch(() => false)) {
      try {
        await dial.getByRole('radio', { name: level }).click({ timeout: 1500 })
        await expect(dial.getByRole('radio', { name: level })).toHaveAttribute('aria-checked', 'true')
        return
      } catch (error) {
        if (attempt >= 2) throw error
        continue
      }
    }
    if (await trigger.isVisible().catch(() => false)) {
      try {
        await trigger.click({ timeout: 1500 })
        await page
          .getByRole('listbox', { name: 'Level of detail' })
          .getByRole('option', { name: new RegExp(`^${level}`) })
          .click({ timeout: 1500 })
        await expect(page.getByRole('button', { name: `Detail: ${level}` })).toBeVisible()
        return
      } catch (error) {
        await page.keyboard.press('Escape').catch(() => {})
        if (attempt >= 2) throw error
        continue
      }
    }
    await expect(dial.or(trigger)).toBeVisible()
  }
}

test('opening a Mini or Summary card explains its warnings', async ({ page }) => {
  await openBoard(page)

  for (const level of ['Mini', 'Compact', 'Summary'] as const) {
    await choose(page, level)
    await page.locator('[data-card-id="st-enterprise-sso"]').click()

    const panel = page.locator('[data-item-panel]')
    const callout = panel.locator('[data-blocked-callout]')
    const warnings = panel.locator('[data-card-warnings]')
    await expect(panel).toBeVisible()
    // The face kept only a marker; opening it lifts the blocked state and its reason once,
    // while the warning summary counts only the remaining findings.
    await expect(callout).toBeVisible()
    await expect(callout).toContainText('Blocked')
    await expect(callout).toContainText('Waiting on the identity contract')
    await expect(warnings).toBeVisible()
    await expect(warnings).toContainText('1 warning')
    await expect(warnings).toContainText('Waiting on')
    await expect(warnings).not.toContainText('Blocked')

    await page.keyboard.press('Escape')
    await expect(panel).toHaveCount(0)
  }
})

test('a blocked card wears its state on the card, not only in the badge row', async ({ page }) => {
  await openBoard(page)
  const blocked = page.locator('[data-card-id="st-enterprise-sso"]')
  const normal = page.locator('[data-card-id="st-signup-rebuild"]')
  await expect(blocked).toHaveAttribute('data-card-blocked', '')
  await expect(normal).not.toHaveAttribute('data-card-blocked')

  const border = (locator: typeof blocked) =>
    locator.evaluate((el) => {
      const style = getComputedStyle(el)
      return { leftWidth: style.borderLeftWidth, leftColor: style.borderLeftColor }
    })
  const blockedBorder = await border(blocked)
  const normalBorder = await border(normal)
  // The rose edge is the blocked card's alone, and it runs all the way round: a bar down one side
  // of a rounded box is a decoration idiom, a full edge is the state.
  expect(blockedBorder.leftWidth).toBe('1px')
  expect(normalBorder.leftWidth).toBe('1px')
  await expect(blocked).toHaveClass(/border-rose-300/)
  await expect(normal).toHaveClass(/border-slate-200/)
  expect(blockedBorder.leftColor).not.toBe(normalBorder.leftColor)
  // Blocked owns the palette: the card takes rose-50, the header rose-100, and the type cap,
  // icon and label ink step into the same blocked rose rather than keeping the type's colours.
  await expect(blocked.locator('[data-card-type-cap]')).toBeVisible()
  await expect(blocked.locator('[data-card-type-cap]')).toHaveClass(/bg-solid-rose-700/)
  await expect(blocked.locator('[data-card-type-strip]')).toHaveClass(/border-rose-200/)
  await expect(blocked.locator('[data-card-type-strip]')).toHaveClass(/bg-rose-100/)
  await expect(blocked.getByText('User Story', { exact: true })).toHaveClass(/text-rose-800/)
  await expect(blocked.locator('[data-card-type-strip] [data-type-icon]')).toHaveClass(/text-rose-800/)
  await expect(blocked).toContainText('Blocked')
  await expect(blocked).toContainText('Blocker reason:')
  await expect(blocked).toHaveClass(/bg-rose-50/)
  const surface = await blocked.evaluate((el) => getComputedStyle(el).backgroundColor)
  const normalSurface = await normal.evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(surface).not.toBe(normalSurface)
  expect(surface).not.toBe('rgb(255, 255, 255)')
  expect(normalSurface).toBe('rgb(255, 255, 255)')
  const callout = blocked.locator('[title^="Blocked:"]').first()
  await expect(callout).toHaveClass(/bg-rose-100/)
  await expect(callout).toHaveClass(/border-rose-200/)
  const foot = blocked.locator('[data-card-footer]')
  await expect(foot).toHaveClass(/bg-rose-50/)
  await expect(foot).toHaveClass(/border-rose-200/)
  const footColor = await foot.evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(surface).not.toContain('/')
  expect(footColor).not.toContain('/')
  expect(footColor).toBe(surface)
  // Every card's foot is a band, not only a blocked one's: the facts stay in one place to read.
  const normalFoot = normal.locator('[data-card-footer]')
  await expect(normalFoot).toBeVisible()
  expect(await normalFoot.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 255, 255)')
})

test('changing the level of detail keeps an open card and an active selection', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()

  // The dial commands the board beneath it; it is not a click away from the card.
  await choose(page, 'Summary')
  await expect(panel).toBeVisible()
  await expect(page.getByLabel('Title')).toHaveValue('Rebuild the signup form')
  await choose(page, 'Mini')
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')

  // A multi-select is a selection too, not something a change of reading clears.
  await page.locator('[data-card-id="st-signup-rebuild"]').click({ modifiers: ['Shift'] })
  await page.locator('[data-card-id="st-signup-validation"]').click({ modifiers: ['Shift'] })
  await expect(page.locator('[data-bulk-actions]')).toContainText('2 selected')
  await choose(page, 'Summary')
  await expect(page.locator('[data-bulk-actions]')).toContainText('2 selected')
})

test('Summary keeps an initiative’s progress bar', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Summary')
  const initiative = page.locator('[data-card-id="init-billing"]')
  await expect(initiative).toHaveAttribute('data-card-detail', 'summary')
  const bar = initiative.locator('[data-stage-progress]')
  await expect(bar).toBeVisible()
  await expect(bar).toHaveAttribute('aria-label', /0 of 4 items done/)
  await expect(initiative).toContainText('0%')
  await expect(initiative).not.toContainText('items below')
  // An initiative draws its own Initiative label and folder identity, never a kind band or type band.
  await expect(initiative.locator('[data-card-type-band]')).toHaveCount(0)
  await expect(initiative.locator('[data-card-initiative-label]')).toHaveText(/Initiative/i)

  // Summary spends its space on what the initiative says: the title shares its row with the
  // connections door, and the percentage sits beside the bar instead of on a row of its own.
  const titleRow = initiative.locator('[data-summary-title-row]')
  await expect(titleRow).toContainText('Billing migration')
  await expect(titleRow.locator('[data-open-connections]')).toBeVisible()
  const progress = initiative.locator('[data-summary-progress]')
  await expect(progress).toContainText('0%')
  await expect(progress.locator('[data-stage-progress]')).toBeVisible()
  const [progressBox, percentBox] = [
    (await progress.boundingBox())!,
    (await progress.getByText('0%', { exact: true }).boundingBox())!,
  ]
  const barBox = (await progress.locator('[data-stage-progress]').boundingBox())!
  expect(progressBox.height, 'the progress reading is one compact line').toBeLessThanOrEqual(24)
  expect(Math.abs(percentBox.y + percentBox.height / 2 - (barBox.y + barBox.height / 2))).toBeLessThanOrEqual(2)
  const cardBox = (await initiative.boundingBox())!
  expect(cardBox.height, 'an initiative Summary is close to a card Summary’s height').toBeLessThanOrEqual(96)
})

test('a selected Summary initiative keeps its content clear of the inset frame', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Summary')
  const initiative = page.locator('[data-card-id="init-billing"]')
  const titleRow = initiative.locator('[data-summary-title-row]')
  expect(await titleRow.evaluate((el) => getComputedStyle(el).paddingTop)).toBe('4px')
  await initiative.click()
  await expect(page.locator('[data-item-panel]')).toBeVisible()
  const wash = initiative.locator('[data-card-selected-wash]')
  await expect(wash).toBeVisible()
  const [washBox, labelBox] = [
    (await wash.boundingBox())!,
    (await initiative.locator('[data-card-initiative-label]').boundingBox())!,
  ]
  // The 2px inset frame sits below the 4px top padding, leaving air above the Initiative label.
  expect(labelBox.y - washBox.y, 'the inset frame clears the Initiative label').toBeGreaterThanOrEqual(3.5)
})

test('a selected wide initiative hides its stack under the selection frame', async ({ page }) => {
  await openBoard(page)
  for (const level of ['Full', 'Summary'] as const) {
    await choose(page, level)
    const initiative = page.locator('[data-card-id="init-billing"]')
    await expect(initiative.locator('[data-initiative-stack]')).toHaveCount(1)
    await initiative.click()
    await expect(page.locator('[data-item-panel]')).toBeVisible()
    await expect(initiative.locator('[data-card-selected-wash]')).toBeVisible()
    const card = initiative.locator('[data-initiative-card]')
    await expect(card).toHaveCSS('outline-width', '3px')
    await expect(card).toHaveCSS('outline-style', 'solid')
    await expect(card).toHaveCSS('outline-offset', '-3px')
    await expect(initiative.locator('[data-initiative-stack]')).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-item-panel]')).toHaveCount(0)
    await expect(initiative.locator('[data-initiative-stack]')).toHaveCount(1)
  }
})

test('a wide initiative lifts its stack as one object on hover at Full and Summary', async ({ page }) => {
  await openBoard(page)
  const initiative = page.locator('[data-card-id="init-billing"]')
  const stack = initiative.locator('[data-initiative-stack]')
  const card = initiative.locator('[data-initiative-card]')

  for (const level of ['Full', 'Summary'] as const) {
    await choose(page, level)
    await page.mouse.move(2, 2)
    await expect(stack).toBeVisible()
    await expect(card).toBeVisible()
    const [stackBox, cardBox] = [(await stack.boundingBox())!, (await card.boundingBox())!]
    expect(stackBox.width, `${level}: the stack is inset rather than spanning the card`).toBeLessThanOrEqual(cardBox.width - 14)
    expect(stackBox.x).toBeGreaterThanOrEqual(cardBox.x + 7)
    expect(stackBox.y + stackBox.height, `${level}: the stack peeks below the card`).toBeGreaterThan(cardBox.y + cardBox.height)
    const idle = await stack.evaluate((el) => ({
      shadow: getComputedStyle(el).boxShadow,
      border: getComputedStyle(el).borderTopColor,
    }))
    const cardBorder = await card.evaluate((el) => getComputedStyle(el).borderTopColor)

    await initiative.hover()
    await expect(stack).toBeVisible()
    const hovered = (await stack.boundingBox())!
    expect(hovered.width).toBeCloseTo(stackBox.width, 0)
    expect(hovered.height).toBeCloseTo(stackBox.height, 0)
    // The back sheet fans out a little and takes a raised shadow and border, while the top card
    // also takes the regular hover border, so the two layers read as one lifted stack.
    await expect.poll(async () => Math.round((await stack.boundingBox())!.y - stackBox.y)).toBeGreaterThanOrEqual(1)
    const after = await stack.evaluate((el) => ({
      shadow: getComputedStyle(el).boxShadow,
      border: getComputedStyle(el).borderTopColor,
    }))
    expect(after.shadow, `${level}: the stack shares the hover shadow`).not.toBe(idle.shadow)
    expect(after.shadow).not.toBe('none')
    expect(after.border, `${level}: the stack border deepens on hover`).not.toBe(idle.border)
    expect(await card.evaluate((el) => getComputedStyle(el).borderTopColor), `${level}: the card border answers hover`).not.toBe(cardBorder)
  }
})

test('a Summary card with nothing in its foot draws no empty footer band', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Summary')
  const bare = page.locator('[data-card-id="st-pricing-cache"]')
  await expect(bare).toHaveAttribute('data-card-detail', 'summary')
  await expect(bare.locator('[data-card-footer]')).toHaveCount(0)
  // The card ends after its title row rather than keeping a blank ruled band below it.
  const titleBox = (await bare.locator('[data-summary-title-row]').boundingBox())!
  const cardBox = (await bare.boundingBox())!
  expect(cardBox.y + cardBox.height - (titleBox.y + titleBox.height)).toBeLessThanOrEqual(6)
  // A Summary card with people still draws its footer band.
  await expect(page.locator('[data-card-id="st-enterprise-sso"] [data-card-footer]')).toBeVisible()
})

test('an initiative keeps its people below the progress reading at Full and Summary', async ({ page }) => {
  await openBoard(page)
  const initiative = page.locator('[data-card-id="init-billing"]')
  const assertPeopleInFoot = async (detail: 'full' | 'summary') => {
    await expect(initiative).toHaveAttribute('data-card-detail', detail)
    const progress = initiative.locator('[data-stage-progress]')
    const progressRow = initiative.locator('[data-summary-progress], [data-child-pips]').first()
    const footer = initiative.locator('[data-card-footer]')
    const person = footer.locator('[title="Diego Santos"]')
    await expect(progress).toBeVisible()
    await expect(footer).toBeVisible()
    await expect(person).toBeVisible()
    await expect(initiative.locator('[title="Diego Santos"]')).toHaveCount(1)
    const progressBox = (await progress.boundingBox())!
    const footerBox = (await footer.boundingBox())!
    expect(footerBox.y).toBeGreaterThanOrEqual(progressBox.y + progressBox.height - 1)
    if (detail === 'summary') await expect(progressRow).toBeVisible()
  }

  await assertPeopleInFoot('full')
  await choose(page, 'Summary')
  await assertPeopleInFoot('summary')
})

test('a blocked card with no reason keeps the badge, not an empty reason box', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-pricing-cache"]')
  await card.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Mark blocked' }).click()
  await panel.getByPlaceholder('Why is it blocked? (optional)').press('Enter')
  await panel.getByRole('button', { name: 'Close' }).click()

  await expect(card).toHaveAttribute('data-card-blocked', '')
  await expect(card).toContainText('Blocked')
  await expect(card).not.toContainText('Blocker reason:')

  // The Compact/Mini hover reading gives the state its own callout, with no empty reason line.
  await choose(page, 'Compact')
  await card.hover()
  const hover = page.locator('[data-mini-hover-card]')
  const callout = hover.locator('[data-mini-hover-blocked]')
  await expect(callout).toBeVisible()
  expect((await callout.innerText()).trim()).toBe('BLOCKED')
  await expect(hover.locator('[data-mini-hover-reason]').filter({ hasText: 'Blocked' })).toHaveCount(0)
})

test('a blocked card shows only Blocked, at every detail level', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-invoice-numbering"]')
  await expect(card).toContainText('Late start')

  await card.click()
  const panel = page.locator('[data-item-panel]')
  await panel.getByRole('button', { name: 'Mark blocked' }).click()
  await panel.getByPlaceholder('Why is it blocked? (optional)').press('Enter')
  await panel.getByRole('button', { name: 'Close' }).click()

  await expect(card).toHaveAttribute('data-card-blocked', '')
  await expect(card.getByText('Blocked', { exact: true })).toBeVisible()
  await expect(card).not.toContainText('Late start')

  await choose(page, 'Summary')
  await expect(card).toContainText('Blocked')
  await expect(card.locator('[data-card-warning-summary]')).toHaveCount(0)

  await choose(page, 'Mini')
  await expect(card.locator('[data-card-marker="blocked"]')).toBeVisible()
  await expect(card.locator('[data-card-marker="warning"]')).toHaveCount(0)
  await expect(card.locator('[data-card-marker]')).toHaveCount(1)
  await expect(card.locator('[data-card-marker]')).toHaveClass(/bg-solid-rose-600/)
  await expect(card).not.toHaveAttribute('data-card-warning', '')
})

test('Summary keeps the title, type, due date and people, and drops the extras', async ({ page }) => {
  await openBoard(page)
  await expect(page.getByRole('radio', { name: 'Full' })).toHaveAttribute('aria-checked', 'true')

  const backlog = await cardsIn(page, 'Committed')
  const rebuilt = page.locator('[data-card-id="st-signup-rebuild"]')
  await expect(rebuilt).toHaveAttribute('data-card-detail', 'full')
  await expect(rebuilt).toContainText('2/4')
  await expect(rebuilt.locator('[aria-label^="Priority"]')).toBeVisible()

  await choose(page, 'Summary')
  await expect(page.getByRole('button', { name: 'Add card to Committed' }).first()).toBeVisible()
  await expect(rebuilt).toHaveAttribute('data-card-detail', 'summary')
  await expect(rebuilt).toContainText('Rebuild the signup form')
  await expect(rebuilt.locator('[data-card-type-band]')).toContainText('User Story')
  await expect(rebuilt.locator('[title="Maya Blake"]')).toBeVisible()
  // The dependency count is a fact, not a warning: it stays at Summary, beside the type.
  await expect(page.locator('[data-card-id="st-enterprise-sso"] [data-open-dependencies]')).toHaveAttribute(
    'data-open-dependencies',
    '2',
  )
  // An initiative always carries the hierarchy/connections door, even when it waits on nothing.
  await expect(page.locator('[data-card-id="init-billing"] [data-open-connections]')).toBeVisible()
  // The extras are gone: no checklist, no tags. Priority is not an extra: its judgement sits
  // in the top-right cluster at every level, Summary included.
  await expect(rebuilt).not.toContainText('2/4')
  await expect(rebuilt.locator('[aria-label^="Priority"]')).toBeVisible()
  await expect(page.locator('[data-card-id="st-enterprise-sso"]')).not.toContainText('customer-facing')

  // A due date and an assignee are still the card's own, and the date sits at the foot left, where
  // the Full card puts it, rather than in the type row.
  const due = page.locator('[data-card-id="st-payment-retries"]')
  const cardBox = (await due.boundingBox())!
  const dueBox = (await due.locator('[data-due]').boundingBox())!
  await expect(due.locator('[data-due]')).toBeVisible()
  expect(dueBox.y).toBeGreaterThan(cardBox.y + cardBox.height / 2)
  expect(dueBox.x - cardBox.x).toBeLessThan(24)
  await expect(due.locator('[title="Diego Santos"]')).toBeVisible()

  // Summary carries no warning words, but it keeps their presence as a small triangle. Unowned
  // is the chip Full spells out; here it is only the mark and its title.
  const warned = page.locator('[data-card-id="st-pricing-cache"]')
  const marker = warned.locator('[data-card-warning-summary]')
  await expect(marker).toHaveAttribute('data-card-warning-summary', 'watch')
  await expect(marker).toHaveAttribute('title', /in progress and nobody is assigned/i)
  await expect(warned).not.toContainText('Unowned')
  // A finished card has no warning marker at all.
  await expect(page.locator('[data-card-id="st-signup-screens"] [data-card-warning-summary]')).toHaveCount(0)

  // The same cards are there: a level changes the drawing, not the work.
  expect(await cardsIn(page, 'Committed')).toEqual(backlog)
})

test('Mini is a colour tile per item, with blocked and warning markers and an accessible name', async ({ page }) => {
  await openBoard(page)
  const backlog = await cardsIn(page, 'Committed')
  await choose(page, 'Mini')

  const story = page.locator('[data-card-id="st-invoice-numbering"]')
  const spike = page.locator('[data-card-id="st-pricing-cache"]')
  await expect(story).toHaveAttribute('data-card-detail', 'mini')
  await expect(story).toHaveAttribute('aria-label', /Migrate invoice numbering/)
  // Mini is for scanning: the add-card offer goes with the detail.
  await expect(page.getByRole('button', { name: 'Add card to Committed' })).toHaveCount(0)
  // The type is the colour: two types do not wear the same tile.
  expect(await story.getAttribute('style')).not.toBe(await spike.getAttribute('style'))

  // The Mini tile carries no priority mark: the rebuilt card is High, and its tile stays bare;
  // the hover reading carries the priority instead.
  const high = page.locator('[data-card-id="st-signup-rebuild"]')
  await expect(high).toHaveAttribute('data-card-detail', 'mini')
  await expect(high.locator('[aria-label^="Priority"]')).toHaveCount(0)
  // Blocked and warning are one dot in the same top-right corner, not two channels or corners.
  const blockedTile = page.locator('[data-card-id="st-enterprise-sso"]')
  const warnedTile = page.locator('[data-card-id="st-signup-validation"]')
  const blockedMarker = blockedTile.locator('[data-card-marker]')
  const warningMarker = warnedTile.locator('[data-card-marker]')
  await expect(blockedMarker).toHaveCount(1)
  await expect(blockedMarker).toHaveAttribute('data-card-marker', 'blocked')
  await expect(blockedMarker).toHaveClass(/bg-solid-rose-600/)
  await expect(warningMarker).toHaveCount(1)
  await expect(warningMarker).toHaveAttribute('data-card-marker', 'warning')
  await expect(warningMarker).toHaveClass(/bg-solid-amber-500/)
  const cornerOf = async (tile: typeof blockedTile) => {
    const tileBox = (await tile.boundingBox())!
    const markerBox = (await tile.locator('[data-card-marker]').boundingBox())!
    return {
      right: Math.round(tileBox.x + tileBox.width - (markerBox.x + markerBox.width)),
      top: Math.round(markerBox.y - tileBox.y),
    }
  }
  const blockedCorner = await cornerOf(blockedTile)
  const warningCorner = await cornerOf(warnedTile)
  expect(blockedCorner.right).toBeLessThan(0)
  expect(blockedCorner.top).toBeLessThan(0)
  expect(warningCorner).toEqual(blockedCorner)
  await expect(blockedTile).toHaveAttribute('data-card-blocked', '')
  await expect(warnedTile).toHaveAttribute('data-card-warning', '')

  // The same set of cards, in the same order, only smaller.
  expect(await cardsIn(page, 'Committed')).toEqual(backlog)

  // A tile is still the way into the card.
  await story.click()
  await expect(page.locator('[data-item-panel]')).toHaveAttribute(
    'aria-label',
    'Card details: Migrate invoice numbering',
  )
})

test('Mini columns share the window width and line up across workflows', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Mini')

  // Mini's four top-level stages fill the window equally in the board's flows, so cards and
  // initiatives line up down the board. The dependency workflow's three live stages likewise
  // share its width equally, with no Done column.
  const stageColumns = async (locator: ReturnType<Page['locator']>) =>
    locator.evaluateAll((els) =>
      els.map((el) => {
        const box = el.getBoundingClientRect()
        return { left: box.left, width: box.width, right: box.right }
      }),
    )
  const cards = await stageColumns(
    page.locator('section[data-flow-name="Cards"] [data-lane-grid]').first().locator(':scope > [data-lane-col]'),
  )
  const initiatives = await stageColumns(page.locator('[data-workflow="initiatives"] [data-column-id]'))
  const boundary = await stageColumns(page.locator('[data-workflow="boundary"] [data-column-id]'))
  expect(cards).toHaveLength(3)
  expect(initiatives).toHaveLength(3)
  expect(boundary).toHaveLength(2)
  const paired = [...cards, ...initiatives]
  for (const column of paired) {
    expect(column.width, 'the stage columns share one width').toBeGreaterThan(200)
    expect(Math.abs(column.width - paired[0].width), 'the stage columns line up in width').toBeLessThanOrEqual(1.5)
  }
  for (let i = 0; i < 3; i++) {
    expect(Math.abs(cards[i].left - initiatives[i].left), 'initiatives line up with cards').toBeLessThanOrEqual(1.5)
  }
  for (const column of boundary) {
    expect(column.width, 'the live dependency stages share one width').toBeGreaterThan(200)
    expect(Math.abs(column.width - boundary[0].width), 'the dependency stages line up in width').toBeLessThanOrEqual(1.5)
  }
  const port = await page.locator('[data-workflow="cards"]').first().evaluate((el) => el.getBoundingClientRect().width)
  const boundaryPort = await page.locator('[data-workflow="boundary"]').evaluate((el) => el.getBoundingClientRect().width)
  expect(cards[2].right - cards[0].left, 'the stages fill the flow width').toBeGreaterThan(port - 24)
  expect(boundary[1].right - boundary[0].left, 'the live dependency stages fill its flow width').toBeGreaterThan(boundaryPort - 48)

  // A header is read in full, never clipped.
  for (const workflow of ['cards', 'initiatives'] as const) {
    const names = await page.locator(`[data-workflow="${workflow}"] [data-lane-name]`).evaluateAll((els) =>
      els.map((el) => ({
        name: el.textContent ?? '',
        wide: el.scrollWidth - el.clientWidth,
        tall: el.scrollHeight - el.clientHeight,
      })),
    )
    expect(names.length, `${workflow} names columns`).toBeGreaterThan(0)
    for (const n of names) {
      expect(n.wide, `${n.name} fits its width`).toBeLessThanOrEqual(0)
      expect(n.tall, `${n.name} fits its height`).toBeLessThanOrEqual(0)
    }
  }
})

test('card detail keeps column widths stable across Full, Summary and Compact', async ({ page }) => {
  await openBoard(page)
  await page.setViewportSize({ width: 1000, height: 900 })
  const cards = page.locator('section[data-flow-name="Cards"]')
  const root = cards.locator('[data-lane-grid]').first()
  const cardWidths: number[][] = []
  const initiativeWidths: number[][] = []

  // The narrower window makes the shared floor bind; every card level must keep the same columns.
  for (const level of ['Full', 'Summary', 'Compact'] as const) {
    await choose(page, level)
    const columns = await root
      .locator(':scope > [data-lane-col]')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width))
    cardWidths.push(columns)
    const initiatives = await page
      .locator('[data-workflow="initiatives"] > [data-column-id]')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width))
    initiativeWidths.push(initiatives)
    expect(columns[0], `${level} keeps its leaf minimum`).toBeGreaterThanOrEqual(280 - 0.5)
  }
  for (const widths of cardWidths) {
    expect(widths[0], 'cards columns do not resize with detail').toBeCloseTo(cardWidths[0][0], 0)
  }
  for (const widths of initiativeWidths) {
    expect(widths[0], 'initiative columns do not resize with detail').toBeCloseTo(initiativeWidths[0][0], 0)
  }

  // Mini keeps its compact header-sized columns, but no column shrinks below the tile reading's floor.
  await choose(page, 'Mini')
  const mini = await cards.locator('[data-column-id]').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width))
  expect(mini.length).toBeGreaterThan(0)
  expect(Math.min(...mini), 'Mini keeps its compact leaf minimum').toBeGreaterThanOrEqual(112 - 0.5)
})

test('the board scrollbar does not change column widths', async ({ page }) => {
  await openBoard(page)
  const scroll = page.locator('[data-board-scroll]')
  await expect(scroll).toHaveCSS('scrollbar-gutter', 'stable')
  const widths = () =>
    page
      .locator('section[data-flow-name="Cards"] [data-lane-grid] > [data-lane-col]')
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().width)))

  // A tall window fits the board with no scrollbar; a short one forces the vertical scrollbar.
  await page.setViewportSize({ width: 1100, height: 3000 })
  await expect.poll(() => scroll.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true)
  const withoutScrollbar = await widths()
  await page.setViewportSize({ width: 1100, height: 600 })
  await expect.poll(() => scroll.evaluate((el) => el.scrollHeight > el.clientHeight + 1)).toBe(true)
  const withScrollbar = await widths()
  expect(withScrollbar).toEqual(withoutScrollbar)
})

test('a long Mini column name gets its full width and the flow scrolls sideways', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Mini')
  const name = 'Waiting for the customer to sign the form'
  await page.evaluate(
    ({ key, name }) => {
      const stored = JSON.parse(localStorage.getItem(key)!)
      const state = stored.state
      const flow = state.flows.find((f: { boardId: string; name: string }) => f.boardId === 'b-atlas' && f.name === 'Cards')
      const backlog = state.lanes.find((l: { flowId: string; stage?: string }) => l.flowId === flow.id && l.stage === 'committed')
      backlog.name = name
      localStorage.setItem(key, JSON.stringify(stored))
    },
    { key: STORE_KEY, name },
  )
  await page.setViewportSize({ width: 800, height: 900 })
  await page.reload()
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()
  await expect(page.locator('[data-card-detail="mini"]').first()).toBeVisible()

  const label = page.locator('section[data-flow-name="Cards"] [data-lane-name]').filter({ hasText: name }).first()
  const reading = await label.evaluate((el) => ({
    width: el.getBoundingClientRect().width,
    wide: el.scrollWidth - el.clientWidth,
    tall: el.scrollHeight - el.clientHeight,
  }))
  expect(reading.width, 'the column gave the long name its full width').toBeGreaterThan(250)
  expect(reading.wide, 'nothing is clipped').toBeLessThanOrEqual(0)
  expect(reading.tall, 'the name is not wrapped or clamped').toBeLessThanOrEqual(0)

  // The columns together now need more room than the window, so the cards flow scrolls.
  const scroller = page.locator('section[data-flow-name="Cards"] [data-flow-scroll]')
  expect(await scroller.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(0)
  await scroller.evaluate((el) => { el.scrollLeft = 120 })
  expect(await scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
})

test('a Mini tile explains itself on hover, including why it is marked', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Mini')

  const hover = page.locator('[data-mini-hover-card]')
  await expect(hover).toHaveCount(0)

  // The blocked card: a rose border and dedicated Blocked callout carry its state and reason;
  // Blocked is not repeated in the remaining "Why it is marked" list.
  const blocked = page.locator('[data-card-id="st-enterprise-sso"]')
  await blocked.hover()
  await expect(hover).toBeVisible()
  await expect(hover).toHaveClass(/border-rose-300/)
  await expect(hover).toContainText('Add SSO for enterprise tenants')
  await expect(hover).toContainText('User Story')
  await expect(hover).toContainText('Rolls up to Enterprise SSO')
  await expect(hover).toContainText('Jonah Tran')
  const blockedCallout = hover.locator('[data-mini-hover-blocked]')
  await expect(blockedCallout).toBeVisible()
  await expect(blockedCallout).toContainText('Blocked')
  await expect(blockedCallout).toContainText('Waiting on the identity contract')
  await expect(blockedCallout).toHaveClass(/border-rose-200/)
  await expect(blockedCallout).toHaveClass(/bg-rose-100/)
  await expect(hover.locator('[data-mini-hover-reason]').filter({ hasText: 'Blocked' })).toHaveCount(0)
  await expect(hover.locator('[data-mini-hover-dependencies]')).toContainText('2 open dependencies')

  // The layer is a reading, not a control: it takes no pointer and adds no second accessible name.
  await expect(hover).toHaveAttribute('aria-hidden', 'true')
  await expect(hover).toHaveCSS('pointer-events', 'none')

  // Priority is still read on hover, even though the tile no longer draws it.
  await page.locator('[data-card-id="st-signup-rebuild"]').hover()
  await expect(hover.locator('[aria-label^="Priority"]')).toBeVisible()

  // A warning tile says *why* the amber marker is there, in the same place.
  const warned = page.locator('[data-card-id="st-signup-validation"]')
  await warned.hover()
  await expect(hover).toBeVisible()
  await expect(hover).toContainText('Signup validation on retry')
  await expect(hover).toContainText('Maya Blake')
  await expect(hover.locator('[data-mini-hover-reason="watch"]').first()).toBeVisible()

  // Leaving closes it, and focus is the keyboard's route to the same reading.
  await page.mouse.move(2, 2)
  await expect(hover).toHaveCount(0)
  await warned.focus()
  await expect(hover).toBeVisible()
  await warned.blur()
  await expect(hover).toHaveCount(0)
})

test('an initiative is a Mini tile too, and still opens its card', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Mini')

  const initiative = page.locator('[data-card-id="init-signup-redesign"]')
  await expect(initiative).toHaveAttribute('data-card-detail', 'mini')
  await expect(initiative).toHaveAttribute('data-card-initiative', '')
  // It keeps its own stacked silhouette and Target mark inside the 24px hit area.
  await expect(initiative.locator('[data-initiative-stack]')).toBeVisible()
  await expect(initiative.locator('[data-initiative-tile]')).toBeVisible()
  await expect(initiative.locator('[data-initiative-glyph] svg')).toHaveClass(/lucide-target/)
  const box = (await initiative.boundingBox())!
  expect(box.width).toBeCloseTo(24, 0)
  expect(box.height).toBeCloseTo(24, 0)
  await initiative.click()
  await expect(page.locator('[data-item-panel]')).toHaveAttribute('aria-label', 'Card details: Signup redesign')
})

test('a Compact initiative always carries its accent, stack cue and Initiative reading', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Compact')

  const initiative = page.locator('[data-card-id="init-signup-redesign"]')
  await expect(initiative).toHaveAttribute('data-card-detail', 'compact')
  await expect(initiative).toHaveAttribute('data-card-initiative', '')
  await expect(initiative.locator('[data-card-initiative-accent]')).toBeVisible()
  await expect(initiative.locator('[data-initiative-icon] svg')).toHaveClass(/lucide-target/)
  await expect(initiative.locator('[data-initiative-stack]')).toBeVisible()
  await expect(initiative).toHaveAttribute('aria-label', /Initiative/)
  expect((await initiative.boundingBox())!.height).toBeLessThan(36)
  await initiative.hover()
  const hover = page.locator('[data-mini-hover-card]')
  await expect(hover).toBeVisible()
  await expect(hover.locator('[data-mini-hover-initiative]')).toContainText('Initiative')
})

test('boundary dependencies stay a compact summary at every board detail level', async ({ page }) => {
  await openBoard(page)
  const identity = page.locator('[data-boundary-card="init-identity"]')
  for (const level of ['Full', 'Summary', 'Compact', 'Mini'] as const) {
    if (level !== 'Full') await choose(page, level)
    await expect(identity).toHaveAttribute('data-boundary-detail', 'summary')
    await expect(identity).toContainText('Identity platform')
    await expect(identity).not.toContainText('Open · live blockage')
    await expect(identity).toContainText('Waited on by 1 card')
    await expect(identity.getByRole('button', { name: 'Identity platform', exact: true })).toBeVisible()
    await expect(identity.locator('[data-boundary-type]')).toHaveCount(0)
  }
  const typed = page.locator('[data-boundary-card="st-identity-contract"]')
  await expect(typed.locator('[data-boundary-accent]')).toHaveCount(1)
  await expect(typed.locator('[data-boundary-type]')).toContainText('User Story')
  await expect(typed.getByRole('button', { name: 'Open', exact: true })).toBeVisible()
})

test('a boundary dependency keeps its compact summary at Mini', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Mini')
  const card = page.locator('[data-boundary-card="init-identity"]')
  await card.scrollIntoViewIfNeeded()
  await expect(card).toHaveAttribute('data-boundary-detail', 'summary')
  await card.hover()
  await expect(page.locator('[data-mini-hover-card]')).toHaveCount(0)
  await card.getByRole('button', { name: 'Identity platform', exact: true }).click()
  await expect(card).toContainText('linked')
})

test('a side drawer opens instantly and a menu rises from its trigger', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-workflow="cards"] [data-card-id="st-signup-rebuild"]')
  await card.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel).not.toHaveClass(/motion-drawer/)
  expect(await panel.evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    'opening the drawer never widens the page into a horizontal scrollbar',
  ).toBeLessThanOrEqual(0)
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toHaveCount(0)

  await card.click({ button: 'right' })
  await expect(page.locator('[data-card-menu]').first()).toHaveClass(/motion-menu/)
})

test('moving a card to Done settles its completion stamp', async ({ page }) => {
  await openBoard(page)
  await dropAtEnd(page, 'st-invoice-numbering', 'Done')
  const card = lane(page, 'Done').locator('[data-card-id="st-invoice-numbering"]')
  const stamp = card.locator('[data-done-stamp]')
  await expect(stamp).toBeVisible()
  await expect(stamp).toHaveClass(/motion-stamp/)
  await expect(stamp.locator('.motion-stamp-check')).toHaveCount(1)
})

test('a Mini tile is still dragged between cells', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Mini')

  // The card sits in Committed; it is a tile, and a drop into Done is a move.
  await dropAtEnd(page, 'st-invoice-numbering', 'Done')
  await expect(lane(page, 'Done').locator('[data-card-id="st-invoice-numbering"]')).toBeVisible()
})

test('Compact is one line per card, with its reading in the name', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Compact')

  const card = page.locator('[data-card-id="st-enterprise-sso"]')
  await expect(card).toHaveAttribute('data-card-detail', 'compact')
  const box = await card.boundingBox()
  expect(box?.height ?? 999).toBeLessThan(36)
  // The blocked card carries its state in the left accent and its reason in the name and reading.
  await expect(card).toHaveAttribute('data-card-blocked', '')
  await expect(card).toHaveClass(/bg-rose-50/)
  await expect(card).toHaveAttribute('aria-label', /Blocked: Waiting on the identity contract/)
  // The type stays in the accessible reading but gives the accent to the blocked mark.
  await expect(card).toHaveAttribute('aria-label', /User Story/)
  // No native tooltip: it would overlap the reading layer on hover.
  await expect(card).not.toHaveAttribute('title')
  await expect(card.locator('[data-card-warning-summary]')).toHaveCount(0)
  await expect(card.locator('[data-card-type-accent]')).toHaveCount(0)
  await expect(card.locator('[data-card-type-icon]')).toHaveCount(0)
  expect(await card.innerText()).not.toContain('Blocked')
  const accent = card.locator('[data-card-blocked-accent]')
  await expect(accent).toBeVisible()
  await expect(accent).toHaveClass(/bg-rose-200/)
  await expect(accent).toHaveClass(/border-rose-300/)
  await expect(accent.locator('[data-card-blocked-edge]')).toBeVisible()
  await expect(accent.locator('[data-card-blocked-edge]')).toHaveClass(/bg-solid-rose-700/)
  const icon = accent.locator('[data-card-blocked-icon]')
  await expect(icon).toBeVisible()
  await expect(icon).toHaveClass(/text-rose-800/)
  await expect(icon.locator('svg')).toBeVisible()
  const [accentBox, iconBox] = [(await accent.boundingBox())!, (await icon.boundingBox())!]
  expect(iconBox.x, 'the icon sits inside the accent section').toBeGreaterThanOrEqual(accentBox.x)
  expect(iconBox.x + iconBox.width).toBeLessThanOrEqual(accentBox.x + accentBox.width)
  expect(iconBox.y).toBeGreaterThanOrEqual(accentBox.y)
  expect(iconBox.y + iconBox.height).toBeLessThanOrEqual(accentBox.y + accentBox.height)
  expect(await card.innerText(), 'the Compact row shows the mark, not type or blocked words').not.toContain('User Story')
  // The same cards are on the board, and a press still opens one.
  await card.click()
  await expect(page.locator('[data-item-panel]')).toBeVisible()
})

test('a Compact row explains itself on hover, as a Mini tile does', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Compact')

  const hover = page.locator('[data-mini-hover-card]')
  await expect(hover).toHaveCount(0)

  // A blocked Compact row opens the same reading a Mini tile does: type, parent, people, a
  // dedicated Blocked callout with its reason, and the open waits — without changing row height.
  const blocked = page.locator('[data-card-id="st-enterprise-sso"]')
  const before = (await blocked.boundingBox())!.height
  await blocked.hover()
  await expect(hover).toBeVisible()
  await expect(hover).toHaveClass(/border-rose-300/)
  await expect(hover).toContainText('Add SSO for enterprise tenants')
  await expect(hover).toContainText('User Story')
  await expect(hover).toContainText('Rolls up to Enterprise SSO')
  await expect(hover).toContainText('Jonah Tran')
  const blockedCallout = hover.locator('[data-mini-hover-blocked]')
  await expect(blockedCallout).toBeVisible()
  await expect(blockedCallout).toContainText('Blocked')
  await expect(blockedCallout).toContainText('Waiting on the identity contract')
  await expect(blockedCallout).toHaveClass(/border-rose-200/)
  await expect(blockedCallout).toHaveClass(/bg-rose-100/)
  await expect(hover.locator('[data-mini-hover-reason]').filter({ hasText: 'Blocked' })).toHaveCount(0)
  await expect(hover.locator('[data-mini-hover-dependencies]')).toContainText('2 open dependencies')
  await expect(hover).toHaveAttribute('aria-hidden', 'true')
  await expect(hover).toHaveCSS('pointer-events', 'none')
  expect((await blocked.boundingBox())!.height).toBeCloseTo(before, 0)

  // Leaving closes it, and focus is the keyboard's route to the same reading.
  await page.mouse.move(2, 2)
  await expect(hover).toHaveCount(0)
  await blocked.focus()
  await expect(hover).toBeVisible()
  await blocked.blur()
  await expect(hover).toHaveCount(0)

})

test('the dial reaches Compact with the arrow keys, between Mini and Summary', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Mini')
  await page.getByRole('radio', { name: 'Mini' }).press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Compact' })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('radio', { name: 'Compact' }).press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Summary' })).toHaveAttribute('aria-checked', 'true')
})

test('a Compact card is still dragged between cells', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Compact')

  await dropAtEnd(page, 'st-invoice-numbering', 'Done')
  await expect(lane(page, 'Done').locator('[data-card-id="st-invoice-numbering"]')).toBeVisible()
})

test('Compact keeps its choice through design mode', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Compact')

  await chooseBoardAction(page, 'Edit layout')
  await expect(page.getByRole('radio', { name: 'Full' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.locator('[data-card-id="st-signup-rebuild"]')).toHaveAttribute('data-card-detail', 'full')
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Compact' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.locator('[data-card-id="st-signup-rebuild"]')).toHaveAttribute('data-card-detail', 'compact')
})

test('the level is remembered per board, across a reload', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Summary')

  await page.goto(NOVA)
  await expect(page.locator('[data-workflow="cards"] [data-card-id]').first()).toBeVisible()
  await choose(page, 'Mini')

  // Atlas is still Summary; Nova is still Mini: the choice belongs to a board, not to the browser
  // as a single setting.
  await page.goto(ATLAS)
  await expect(page.locator('[data-workflow="cards"] [data-card-id]').first()).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Summary' })).toHaveAttribute('aria-checked', 'true')
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Summary' })).toHaveAttribute('aria-checked', 'true')

  await page.goto(NOVA)
  await expect(page.locator('[data-workflow="cards"] [data-card-id]').first()).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Mini' })).toHaveAttribute('aria-checked', 'true')
})

test('design mode draws Full and disables the dial, then returns to the choice', async ({ page }) => {
  await openBoard(page)
  await choose(page, 'Summary')

  await chooseBoardAction(page, 'Edit layout')
  await expect(page.getByRole('radio', { name: 'Full' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByRole('radio', { name: 'Summary' })).toBeDisabled()
  await expect(page.locator('[data-card-id="st-signup-rebuild"]')).toHaveAttribute('data-card-detail', 'full')

  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Summary' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.locator('[data-card-id="st-signup-rebuild"]')).toHaveAttribute('data-card-detail', 'summary')
})

test('the 1,000-card load test stays usable at Mini', async ({ page }) => {
  await page.goto('/app?board=stress-board&stress=1000')
  await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible({ timeout: 20_000 })
  await page.getByRole('radio', { name: 'Mini' }).click()
  await expect(page.locator('[data-card-detail="mini"]').first()).toBeVisible({ timeout: 20_000 })
  // The board hides filed-away work, so not every generated card is drawn; the load test is
  // still hundreds of tiles, all at once and with no windowing.
  expect(await page.locator('[data-card-detail="mini"]:not([data-card-initiative])').count()).toBeGreaterThan(800)
})

test('a card names what it is waiting on at Full, and keeps the compact count at Summary', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-enterprise-sso"]')
  const door = card.locator('[data-open-connections]')

  // Full says what the number is, and the tooltip names the blockers without turning the card into
  // a list. The card's own Blocked badge remains the hard stop; waiting is a separate fact.
  await expect(door).toContainText('Waiting on 2')
  await expect(door).toHaveAttribute('title', /Waiting on 2: Identity platform, Define the identity contract/)
  await expect(card.getByText('Blocked', { exact: true })).toBeVisible()

  // Summary keeps the compact door and the count; it does not spend the width on the sentence.
  await choose(page, 'Summary')
  const compact = page.locator('[data-card-id="st-enterprise-sso"] [data-open-connections]')
  await expect(compact).not.toContainText('Waiting on')
  await expect(compact).toHaveAttribute('aria-label', /^Waiting on 2/)
})
