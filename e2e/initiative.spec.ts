import { expect, test } from '@playwright/test'
import { laneRegion, openBoard, openOverviewDetails } from './support'

/**
 * An initiative's progress is a count of issues (task 174's neighbour, and a rule of its own).
 *
 * Having no work under an initiative is a state, not a finding: the card shows it by having no
 * child pips and no rollup, and says nothing about it. A "nothing below" label and an empty
 * progress bar said "0%" about work that has not been planned, which is a different fact.
 *
 * The board counts issues and nothing else: no card carries a number a person entered to weigh it
 * with, so the bar is the number of finished issues over the number of issues below, and the pips
 * beside it are the same fact drawn smaller. The demo's Team Nova board has both cases:
 * `init-lakehouse` has cards below it, and `init-data-quality` has none.
 */

const NOVA = '/app?board=b-nova'

test('an initiative with nothing below shows no rollup and says nothing about it', async ({ page }) => {
  await page.goto(NOVA)
  const initiatives = page.locator('[data-workflow="initiatives"]')
  await expect(initiatives).toBeVisible()

  const empty = page.locator('[data-card-id="init-data-quality"]')
  await expect(empty).toBeVisible()
  await expect(empty).not.toContainText('nothing below')
  // No children and no dependencies means no hierarchy door: there is nothing to read there.
  await expect(empty.locator('[data-open-connections]')).toHaveCount(0)
  // No percentage, which is also the progress bar: both are drawn from the same rollup.
  await expect(empty).not.toContainText(/%/)

  // The same card with work below still has its rollup — the rule is about emptiness, not bars.
  const withWork = page.locator('[data-card-id="init-lakehouse"]')
  await expect(withWork).toContainText(/\d+%/)

  // And the drawer agrees: no warning about there being nothing underneath.
  await empty.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel).not.toContainText('nothing below')
})

test('the percentage is the share of the issues below that are done', async ({ page }) => {
  await page.goto(NOVA)
  const card = page.locator('[data-card-id="init-identity"]')
  await expect(card).toBeVisible()

  // The pips are the same set the percentage is counted from: one per child, each naming its
  // stage. Counting them is the check a reader can make by eye on the card.
  const pips = await card.locator('button[aria-label*=" — "]').evaluateAll((elements) =>
    elements.map((element) => element.getAttribute('aria-label') ?? ''),
  )
  expect(pips.length).toBeGreaterThan(1)
  const done = pips.filter((label) => label.endsWith('Done')).length
  const shown = Number((await card.innerText()).match(/(\d+)%/)?.[1])
  expect(shown, `${done} of ${pips.length} done`).toBe(Math.round((done / pips.length) * 100))
})

test('the progress bar is the children by stage, not a single fill', async ({ page }) => {
  await openBoard(page)
  const billing = page.locator('[data-card-id="init-billing"]')
  await expect(billing).toBeVisible()
  const bar = billing.locator('[data-stage-progress]')
  await expect(bar).toBeVisible()
  // Four delivery items: two Committed, two In Progress, none done; the discovery option is
  // outside delivery progress.
  await expect(bar).toHaveAttribute(
    'aria-label',
    '0 of 4 items done — 0 done, 2 in progress, 2 committed',
  )
  await expect(bar).toHaveAttribute('data-stage-progress-discrete', '')
  await expect(bar.locator('[data-stage-segment="committed"]')).toHaveCount(2)
  await expect(bar.locator('[data-stage-segment="inProgress"]')).toHaveCount(2)
  await expect(bar.locator('[data-stage-segment="done"]')).toHaveCount(0)
  expect(
    await bar.locator('[data-stage-segment]').evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('data-stage-segment')),
    ),
  ).toEqual(['inProgress', 'inProgress', 'committed', 'committed'])
  // Aggregate health flags are not badges on an initiative's face: with five children they would
  // crowd the title. The child pips carry the warnings instead — the late child wears the warning
  // marker, and the blocked child wears the blocked marker.
  await expect(billing).not.toContainText('1 late start')
  await expect(billing.locator('[data-card-warning-badges]')).toHaveCount(0)
  await expect(billing.locator('[data-pip-for="st-invoice-numbering"]')).toHaveAttribute('data-pip-marker', 'warning')
  await expect(billing.locator('[data-pip-for="st-coupon-retire"]')).toHaveAttribute('data-pip-marker', 'blocked')

  // The pips read in the bar's order too: in progress, then committed. The stage is its own
  // attribute, so a marker added to the pip's name does not change the order being read.
  expect(
    await billing
      .locator('[data-child-pip]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-pip-stage'))),
  ).toEqual(['inProgress', 'inProgress', 'committed', 'committed'])

  // A finished item is the first segment, and the rest of the work is still its own share.
  const signup = page.locator('[data-card-id="init-signup-redesign"]')
  const signupBar = signup.locator('[data-stage-progress]')
  await expect(signupBar.locator('[data-stage-segment="done"]')).toHaveCount(1)
  await expect(signupBar.locator('[data-stage-segment="inProgress"]')).toHaveCount(2)
  await expect(signupBar).toHaveAttribute('aria-label', /1 of 3 items done/)
})

test('an initiative wears its due date and Done stamp in the footer, like a card', async ({ page }) => {
  await openBoard(page)
  const withDue = page.locator('[data-card-id="init-signup-redesign"]')
  const footer = withDue.locator('[data-card-footer]')
  await expect(footer).toBeVisible()
  await expect(footer.locator('[data-due]')).toBeVisible()
  // The badge is in the foot, not in the pips/progress row above it.
  await expect(withDue.locator('[data-due]')).toHaveCount(1)

  const done = page.locator('[data-card-id="init-slo"]')
  const doneFooter = done.locator('[data-card-footer]')
  await expect(doneFooter).toBeVisible()
  await expect(doneFooter.getByText('Done', { exact: true })).toBeVisible()
  await expect(done).toContainText('Done')
})

test('initiative warnings stack each pill above its reason with dividers and show affected cards', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 810 })
  await openBoard(page)
  await page.locator('[data-card-id="init-billing"]').click()
  const panel = page.locator('[data-item-panel]')
  const warnings = panel.locator('[data-card-warnings]')
  const rows = warnings.locator('[data-initiative-warning]')
  await expect(rows.first()).toBeVisible()
  expect(await rows.count()).toBeGreaterThan(1)

  const layout = await rows.evaluateAll((elements) =>
    elements.map((element, index) => {
      const chip = element.children[0].getBoundingClientRect()
      const reason = element.children[1].getBoundingClientRect()
      const row = element.getBoundingClientRect()
      const style = getComputedStyle(element)
      return {
        index,
        direction: style.flexDirection,
        borderTop: style.borderTopWidth,
        paddingTop: style.paddingTop,
        chipLeft: Math.round(chip.left),
        chipBottom: chip.bottom,
        reasonLeft: Math.round(reason.left),
        reasonTop: reason.top,
        rowTop: row.top,
        rowRight: Math.round(row.right),
        reasonRight: Math.round(reason.right),
        scroll: element.scrollWidth,
        client: element.clientWidth,
      }
    }),
  )
  expect(new Set(layout.map((row) => row.chipLeft)).size, 'labels share one left edge').toBe(1)
  expect(new Set(layout.map((row) => row.reasonLeft)).size, 'reasons share one left edge').toBe(1)
  for (const row of layout) {
    expect(row.direction).toBe('column')
    expect(row.reasonLeft).toBe(row.chipLeft)
    expect(row.reasonTop).toBeGreaterThanOrEqual(row.chipBottom + 2)
    expect(row.reasonRight).toBeLessThanOrEqual(row.rowRight + 1)
    expect(row.scroll).toBeLessThanOrEqual(row.client + 1)
    if (row.index === 0) {
      expect(row.borderTop).toBe('0px')
      expect(row.paddingTop).toBe('0px')
    } else {
      expect(row.borderTop, 'a subtle divider sits above later warnings').toBe('1px')
      expect(row.paddingTop).toBe('8px')
      expect(row.rowTop).toBeGreaterThan(layout[row.index - 1].rowTop)
    }
  }

  // A named card is visible beneath its reason without opening a chip.
  const unowned = rows.filter({ hasText: '1 unowned' })
  await expect(unowned.locator('[data-initiative-warning-label]')).toHaveText('1 unowned')
  await expect(unowned.locator('p').first()).toContainText('“Cache the pricing catalogue” below is in progress with no owner')
  await expect(unowned.getByRole('button', { name: 'Cache the pricing catalogue', exact: true })).toBeVisible()
  await expect(panel.locator('[data-warning-strip]')).toHaveCount(0)
})

test('an initiative places Priority and Category on one row beneath Status', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="init-signup-redesign"]').click()
  const panel = page.locator('[data-item-panel]')
  await openOverviewDetails(panel)
  const fields = panel.locator('[data-overview-fields]')
  const priority = fields.locator('label', { hasText: 'Priority' }).getByRole('button').first()
  const category = fields.getByLabel('Category')
  const priorityBox = (await priority.boundingBox())!
  const categoryBox = (await category.boundingBox())!
  const statusBox = (await fields.getByText('Status', { exact: true }).boundingBox())!
  const parentBox = (await fields.locator('[data-parent-picker]').boundingBox())!

  // Status has no Column control beside it on an initiative, so it spans the row; Priority and
  // Category then share the next row the way Priority and Type do on a card.
  expect(statusBox.y, 'Status sits above the Priority/Category row').toBeLessThan(priorityBox.y)
  expect(Math.abs(priorityBox.y - categoryBox.y), 'Priority and Category sit on one row').toBeLessThanOrEqual(1)
  expect(priorityBox.x + priorityBox.width, 'Priority ends before Category starts').toBeLessThanOrEqual(categoryBox.x)
  expect(categoryBox.width, 'Category takes one grid column, not the whole drawer').toBeLessThan(240)
  expect(parentBox.y, 'Parent follows the Priority/Category row').toBeGreaterThan(priorityBox.y + priorityBox.height)
})

test('an initiative card wears its own bottom-stack identity, cards count and lineage', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="init-signup-redesign"]')
  await expect(card.locator('[data-initiative-stack]')).toBeVisible()
  await expect(card.locator('[data-initiative-card]')).not.toHaveClass(/border-l-4/)
  await expect(card.locator('[data-card-initiative-label]')).toHaveText(/Initiative/i)
  await expect(card.locator('[data-initiative-card-count]')).toHaveText(/\d+\/\d+ cards/)
  await expect(card.locator('[data-stage-progress]')).toBeVisible()
  await expect(card.locator('[title^="Rolls up to"]')).toBeVisible()
  await expect(card.locator('[data-initiative-folder-edge]')).toHaveCount(0)

  // At Summary the title sits apart from the Initiative label and the footer keeps a compact band.
  await page.getByRole('radio', { name: 'Summary' }).click()
  await expect(card).toHaveAttribute('data-card-detail', 'summary')
  const summaryGap = await card.evaluate((el) => {
    const header = el.querySelector('[data-card-initiative-header]')!
    const title = header.nextElementSibling as HTMLElement
    return Math.round(title.getBoundingClientRect().top - header.getBoundingClientRect().bottom)
  })
  expect(summaryGap, 'the Summary initiative title clears its label').toBeGreaterThanOrEqual(4)
  const summaryFooter = await card.locator('[data-card-footer]').evaluate((el) => {
    const style = getComputedStyle(el)
    return { top: style.paddingTop, bottom: style.paddingBottom }
  })
  expect(summaryFooter).toEqual({ top: '4px', bottom: '4px' })
})

test('hovering a child pip reads the child without opening it', async ({ page }) => {
  await openBoard(page)
  const pip = page.locator('[data-card-id="init-signup-redesign"] [data-pip-for="st-signup-validation"]')
  await expect(pip).toBeVisible()
  await pip.hover()

  const preview = page.locator('[data-pip-preview]')
  await expect(preview).toBeVisible()
  // The stage is a field of its own rather than a sentence over the panel.
  await expect(preview.locator('[data-pip-status]')).toHaveText('In Progress')
  await expect(preview).toContainText('Signup validation on retry')
  await expect(preview).toContainText('Bug')
  // Priority wears the same icon the card does, not a grey word.
  await expect(preview.locator('[aria-label="Priority: High"]')).toBeVisible()
  // The amber marker's reason is named, in the card's own warning words.
  const warnings = preview.locator('[data-pip-warnings]')
  await expect(warnings).toBeVisible()
  await expect(warnings).toContainText(/overdue/i)
  // It sits directly under the title, above the metadata, so a warning is read before the facts.
  const warningsBox = (await warnings.boundingBox())!
  const peopleBox = (await preview.getByText('People', { exact: true }).boundingBox())!
  expect(warningsBox.y).toBeLessThan(peopleBox.y)
  // The native title that used to sit on the pip and its row would draw a second tooltip over
  // this one; the pip's accessible name and the panel are the reading now.
  await expect(pip).not.toHaveAttribute('title')
  await expect(page.locator('[data-child-pips]').first()).not.toHaveAttribute('title')
  await expect(preview).toContainText('Maya Blake')
  await expect(preview).toContainText('customer-facing')
  await expect(preview.locator('[data-due]')).toBeVisible()
  await expect(preview).toContainText('Team Atlas')
  await expect(preview).toContainText('Cards')
  await expect(preview).toContainText('In Progress / Test')

  // Visual only: moving away closes it, and the pip is still the way in.
  await page.mouse.move(600, 120)
  await expect(preview).toHaveCount(0)
  await pip.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Signup validation on retry')
})

test('opening a pip unfolds a folded workflow and column and selects the card', async ({ page }) => {
  await openBoard(page)
  // Fold the child's column, then the whole Cards workflow that holds it.
  await laneRegion(page, 'Test').getByTitle('Collapse column').first().click()
  await page.getByRole('button', { name: 'Collapse Cards' }).click()
  await expect(page.getByRole('button', { name: 'Expand Cards' })).toBeVisible()

  // The pip lives in the initiatives flow, which is still open above the folded band.
  const pip = page.locator('[data-card-id="init-signup-redesign"] [data-pip-for="st-signup-validation"]')
  await pip.click()

  // The pip's request is to see the child: the band and the cell unfold, the drawer opens, and
  // the board's reveal brings the card itself into view.
  await expect(page.getByRole('button', { name: 'Collapse Cards' })).toBeVisible()
  const card = page.locator('[data-workflow="cards"] [data-card-id="st-signup-validation"]')
  await expect(card).toBeVisible()
  await expect(card).toBeInViewport()
  await expect(page.locator('[data-item-panel]')).toBeVisible()
  await expect(page.getByLabel('Title')).toHaveValue('Signup validation on retry')
})

test('a pip marks a blocked child and a child that needs attention', async ({ page }) => {
  await openBoard(page)
  const billing = page.locator('[data-card-id="init-billing"]')
  const blocked = billing.locator('[data-pip-for="st-coupon-retire"]')
  // The whole pip becomes the alert, with the ban mark centred in it.
  await expect(blocked).toHaveAttribute('data-pip-marker', 'blocked')
  await expect(blocked).toHaveClass(/border-rose-600/)
  await expect(blocked.locator('svg')).toHaveCount(1)
  await expect(blocked).toHaveAttribute('aria-label', /blocked/)

  const warned = billing.locator('[data-pip-for="st-pricing-cache"]')
  await expect(warned).toHaveAttribute('data-pip-marker', 'warning')
  await expect(warned).toHaveClass(/border-amber-500/)
  await expect(warned.locator('svg')).toHaveCount(1)
  await expect(warned).toHaveAttribute('aria-label', /has a warning/)

  // A finished child has nothing to raise, and stays a plain stage pip with no icon.
  const clean = page.locator('[data-card-id="init-signup-redesign"] [data-pip-for="st-signup-screens"]')
  await expect(clean).not.toHaveAttribute('data-pip-marker')
  await expect(clean.locator('svg')).toHaveCount(0)
})

test('a cancelled child is out of the progress on the card and in the drawer', async ({ page }) => {
  await openBoard(page)

  // Cancel one of the three Signup redesign items.
  await page.locator('[data-card-id="st-signup-validation"]').click({ button: 'right' })
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  await menu.getByRole('button', { name: 'Cancel', exact: true }).click()
  await page.locator('[data-confirm-dialog]').getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.locator('[data-card-id="st-signup-validation"]')).toHaveCount(0)

  // The card face counts the two items that remain, not the one that was thrown away.
  const card = page.locator('[data-card-id="init-signup-redesign"]')
  await expect(card).toContainText('50%')
  await expect(card.locator('[data-stage-progress]')).toHaveAttribute(
    'aria-label',
    '1 of 2 items done — 1 done, 1 in progress, 0 committed',
  )

  // The drawer reads the same two items, so the card and its hierarchy cannot disagree. The
  // cancelled warning stays in Overview; Progress below is only the detailed progress reading.
  await card.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.locator('[data-card-warnings]')).toContainText('1 cancelled')
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()
  const progress = panel.locator('[data-hierarchy-progress]')
  await expect(progress).toContainText('50%')
  await expect(progress).toContainText('1 of 2 done')
  await expect(progress).not.toContainText('items below it')
  await expect(progress).not.toContainText('Waiting')
  await expect(panel.locator('[data-hierarchy-flag]')).toHaveCount(0)
})

test('a card becomes an initiative from its menu, keeping the item and its history', async ({ page }) => {
  await openBoard(page)
  const id = 'st-invoice-numbering'
  const cards = page.locator('[data-workflow="cards"]')
  const initiatives = page.locator('[data-workflow="initiatives"]')
  const card = cards.locator(`[data-card-id="${id}"]`)
  await expect(card).toBeVisible()

  await card.click({ button: 'right' })
  await page.locator('[data-card-menu][role="menu"]').first().getByRole('button', { name: 'Convert to initiative' }).click()
  const dialog = page.locator('[data-confirm-dialog]')
  await expect(dialog).toContainText('Convert')
  await dialog.getByRole('button', { name: 'Convert', exact: true }).click()

  // It leaves the cards flow and reads as an initiative in the section of the stage it was in.
  await expect(cards.locator(`[data-card-id="${id}"]`)).toHaveCount(0)
  const converted = initiatives.locator(`[data-card-id="${id}"]`)
  await expect(converted).toBeVisible()
  await expect(page.locator('[data-announcer]')).toContainText(
    'Converted “Migrate invoice numbering” to an initiative.',
  )

  // The same item: its title, people, type label in the history and every earlier entry survive.
  await converted.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Migrate invoice numbering')
  await panel.getByRole('button', { name: 'Flow & History', exact: true }).click()
  await expect(panel).toContainText('Converted from a card (was User Story)')
  await page.keyboard.press('Escape')

  // It is an initiative now, so it is not offered again.
  await converted.click({ button: 'right' })
  await expect(page.locator('[data-card-menu][role="menu"]')).not.toContainText('Convert to initiative')
  await page.keyboard.press('Escape')

  // Content and design, not view state: a reload keeps the new reading.
  await page.reload()
  await expect(page.locator('[data-workflow="initiatives"]').locator(`[data-card-id="${id}"]`)).toBeVisible()
  await expect(page.locator('[data-workflow="cards"]').locator(`[data-card-id="${id}"]`)).toHaveCount(0)
})

test('the conversion is one card at a time, never a group', async ({ page }) => {
  await openBoard(page)
  const cards = page.locator('[data-workflow="cards"]')
  await cards.locator('[data-card-id="st-signup-rebuild"]').click({ modifiers: ['Shift'] })
  await cards.locator('[data-card-id="st-signup-validation"]').click({ modifiers: ['Shift'] })
  await expect(page.locator('[data-bulk-actions]')).toContainText('2 selected')

  await cards.locator('[data-card-id="st-signup-validation"]').click({ button: 'right' })
  const menu = page.getByRole('menu', { name: 'Card actions' })
  await expect(menu).toBeVisible()
  // Each conversion has its own stage and its own old type to record; a group has no single answer.
  await expect(menu).not.toContainText('Convert to initiative')
})

test('points are gone: no card carries one, and the drawer has no estimate to enter', async ({ page }) => {
  await openBoard(page)

  // Every card on the board, and every initiative: no "pts" anywhere on a face, and no estimate
  // chip beside the priority.
  expect((await page.locator('[data-workflow="cards"]').allInnerTexts()).join('\n')).not.toContain('pts')
  await expect(page.locator('[data-workflow="initiatives"]').first()).not.toContainText('pts')

  // The drawer offers no Estimate field — nor anything else shaped like a points input.
  await page.locator('[data-workflow="cards"] [data-card-id]:not([data-card-initiative])').first().click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel).not.toContainText('Estimate')
  await expect(panel).not.toContainText('pts')
  await expect(panel.locator('input[type="number"]')).toHaveCount(0)
})

test('a new initiative is offered only in the Committed column of the initiatives workflow', async ({ page }) => {
  await openBoard(page)
  const initiatives = page.locator('[data-workflow="initiatives"]').first()
  const add = initiatives.getByRole('button', { name: 'Add initiative to Committed' })
  await expect(add).toBeVisible()
  // The offer wears the same dashed outline as the cards flow's Add card button, visible against
  // the initiatives column's deeper tint.
  await expect(add).toHaveCSS('border-top-style', 'dashed')
  const cardAdd = page.locator('[data-workflow="cards"]').first().getByRole('button', { name: 'Add card to Committed' })
  await expect(cardAdd).toHaveCSS('border-top-style', 'dashed')
  // Both footer actions share the same outline and the same visibly opaque hover ground.
  for (const button of [add, cardAdd]) {
    await expect(button).toHaveClass(/border-slate-300/)
    await expect(button).toHaveClass(/hover:bg-indigo-100/)
  }
  // Like a card, the offer belongs to the first delivery column: one button, and no others downstream.
  await expect(initiatives.getByRole('button', { name: /^Add initiative to / })).toHaveCount(1)
  for (const name of ['In Progress', 'Done']) {
    await expect(initiatives.getByRole('button', { name: `Add initiative to ${name}` })).toHaveCount(0)
  }

  await add.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toHaveAttribute('aria-label', 'Card details: New initiative')
  const title = panel.getByLabel('Title')
  await expect(title).toBeFocused()
  await expect(title).toHaveValue('New initiative')
  await title.fill('A new outcome')
  await panel.getByRole('button', { name: 'Close' }).click()

  const card = initiatives.locator('[data-card-id]').filter({ hasText: 'A new outcome' })
  await expect(card).toBeVisible()
})

test('an initiative card scopes its hierarchy and dependencies without opening the drawer, and counts only open dependencies', async ({ page }) => {
  await openBoard(page)
  const initiative = page.locator('[data-workflow="initiatives"] [data-card-id="init-billing"]')
  await expect(initiative).toBeVisible()

  // The door is there for the hierarchy; with no open dependencies it is the icon alone.
  const door = initiative.locator('[data-open-connections]')
  await expect(door).toBeVisible()
  await expect(door).not.toHaveAttribute('data-open-dependencies')
  await door.click()
  const panel = page.locator('[data-item-panel]')
  // The drawer stays closed: the hierarchy is read as a lens over the cards, not covered by the card.
  await expect(panel).toHaveCount(0)
  await expect(page.locator('[data-connection-link]').first()).toBeVisible()
  await expect(door).toHaveAttribute('aria-pressed', 'true')

  // Pressing the same door again ends the scoped connections.
  await door.click()
  await expect(panel).toHaveCount(0)
  await expect(door).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('[data-connection-link]')).toHaveCount(0)

  // Give the initiative a dependency that is not on its own branch: the signup rebuild lives in
  // another initiative, so the link is allowed.
  await initiative.click()
  await expect(panel).toHaveAttribute('aria-label', 'Card details: Billing migration')
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()
  await panel.getByRole('button', { name: 'Add a dependency' }).click()
  const picker = page.locator('[data-item-picker]')
  await picker.getByLabel('Search items').fill('rebuild')
  await picker.getByRole('option', { name: /Rebuild the signup form/ }).click()
  await expect(panel.getByText('Rebuild the signup form')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)

  // The new dependency is the only thing counted: the children are already pips, and archived or
  // done children are not live waits. Its door still scopes the lens without opening the drawer.
  const badge = initiative.locator('[data-open-dependencies]')
  await expect(badge).toHaveAttribute('data-open-dependencies', '1')
  await expect(badge).toHaveAttribute('aria-label', /^Waiting on 1/)
  await badge.click()
  await expect(panel).toHaveCount(0)
  await expect(badge).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-connection-link]').first()).toBeVisible()
  await badge.click()
  await expect(badge).toHaveAttribute('aria-pressed', 'false')
  await expect(panel).toHaveCount(0)
})

test('a mapped initiative keeps top-level in the Parent selector until its objective is cleared', async ({ page }) => {
  await page.goto('/app?board=b-lob')
  const card = page.locator('[data-workflow="initiatives"] [data-card-id="init-revenue"]')
  await expect(card).toBeVisible()
  await card.click()
  const panel = page.locator('[data-item-panel]')

  // Relationships reads the objective and chain without an objective dropdown or a Parent section.
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()
  await expect(panel.getByRole('heading', { name: 'Rolls up to' })).toBeVisible()
  await expect(panel.getByRole('combobox', { name: 'Objective' })).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Clear objective' })).toHaveCount(0)
  await expect(panel.getByRole('heading', { name: 'Parent' })).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Change parent' })).toHaveCount(0)

  await panel.getByRole('button', { name: 'Overview', exact: true }).click()
  await openOverviewDetails(panel)
  const picker = panel.locator('[data-parent-picker]')
  await expect(picker).toHaveAccessibleName(/^Parent: Grow activation/)
  await expect(picker).toContainText('Objective · FY26 Q4 · Company Strategy')
  await expect(panel.getByText(/Serves Grow activation/)).toBeVisible()
  await picker.click()
  const list = page.getByRole('listbox', { name: 'Choose a parent' })
  const candidate = list.locator('[data-parent-option="initiative:init-trust"]')
  await expect(candidate).toHaveAttribute('aria-disabled', 'true')
  await expect(candidate).toContainText('Choose No parent first')
  await list.locator('[data-parent-option="none"]').click()
  await expect(picker).toHaveAccessibleName('Choose a parent')

  // Clearing the objective lets the same initiative become its parent.
  await picker.click()
  await expect(candidate).not.toHaveAttribute('aria-disabled', 'true')
  await candidate.click()
  await expect(picker).toHaveAccessibleName(/^Parent: Enterprise trust/)

  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()
  await expect(panel.locator('[data-objective-table]')).toHaveCount(0)
  await expect(panel.getByRole('heading', { name: 'Rolls up to' })).toBeVisible()
  await expect(panel.getByRole('button', { name: /Enterprise trust/ })).toBeVisible()
})

test('the Parent selector lists objectives and initiatives with metadata', async ({ page }) => {
  await page.goto('/app?board=b-portfolio&item=init-trust')
  const panel = page.locator('[data-item-panel]')
  await openOverviewDetails(panel)
  const picker = panel.locator('[data-parent-picker]')
  await expect(picker).toHaveAccessibleName('Choose a parent')
  await picker.click()
  const list = page.getByRole('listbox', { name: 'Choose a parent' })
  await expect(list.getByRole('group', { name: 'Objectives' })).toBeVisible()
  await expect(list.getByRole('group', { name: 'Initiatives' })).toBeVisible()
  const objective = list.locator('[data-parent-option="objective:obj-activation"]')
  await expect(objective).toContainText('Grow activation')
  await expect(objective).toContainText('Objective · FY26 Q4 · Company Strategy')
  const initiative = list.locator('[data-parent-option="initiative:init-journey"]')
  await expect(initiative).toContainText('Onboarding journey')
  await expect(initiative).toContainText('Initiative · Workstream · Growth value stream')
  await objective.click()
  await expect(picker).toHaveAccessibleName(/^Parent: Grow activation/)

  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()
  await expect(panel.locator('[data-lineage-objective="obj-activation"]')).toBeVisible()
  await expect(panel.getByRole('combobox', { name: 'Objective' })).toHaveCount(0)
})

test('a nested initiative inherits its objective without an empty Strategic impact section', async ({ page }) => {
  await page.goto('/app?board=b-atlas&item=init-signup-redesign')
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()

  await expect(panel.getByRole('heading', { name: 'Strategic impact' })).toHaveCount(0)
  await expect(panel.getByRole('heading', { name: 'Rolls up to' })).toBeVisible()
  const objective = panel.locator('[data-lineage-objective="obj-activation"]')
  await expect(objective).toBeVisible()
  await expect(objective).toContainText('Grow activation')
  await expect(objective).toContainText('Objective · FY26 Q4')
  await expect(objective).toContainText('Company Strategy')
  // The objective row and the chain share one table under the one section heading.
  await expect(panel.getByRole('heading', { name: 'Rolls up to' })).toHaveCount(1)
  const table = panel.locator('[data-objective-table]')
  await expect(table.locator('[data-lineage-objective="obj-activation"]')).toBeVisible()
  const chain = table.locator('[data-objective-chain]')
  await expect(chain).toContainText('Recurring revenue engine')
  await expect(chain).toContainText('Onboarding journey')
  await expect(chain.getByRole('button').filter({ hasText: 'Recurring revenue engine' })).toContainText('Initiative')
  await expect(chain.getByRole('button').filter({ hasText: 'Onboarding journey' })).toContainText('Initiative · Workstream')
  // Relationships reads the chain; changing a parent or objective lives in Overview's Parent field.
  await expect(panel.getByRole('heading', { name: 'Parent' })).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Change parent' })).toHaveCount(0)

  // A nested initiative with no mapped ancestor has no objective table; its chain stands alone.
  await page.goto('/app?board=b-atlas&item=init-sso')
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()
  await expect(panel.locator('[data-objective-table]')).toHaveCount(0)
  await expect(panel.getByRole('heading', { name: 'Strategic impact' })).toHaveCount(0)
  await expect(panel.getByRole('heading', { name: 'Rolls up to' })).toBeVisible()
  await expect(panel.getByRole('heading', { name: 'Parent' })).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Change parent' })).toHaveCount(0)
})

test('a card under a mapped initiative features and opens its inherited objective', async ({ page }) => {
  await page.goto('/app?board=b-atlas&item=st-signup-rebuild')
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()

  await expect(panel.getByRole('heading', { name: 'Rolls up to' })).toBeVisible()
  const objective = panel.locator('[data-lineage-objective="obj-activation"]')
  await expect(objective).toContainText('Grow activation')
  await expect(objective).toContainText('Objective · FY26 Q4')
  await expect(objective).toContainText('Company Strategy')
  await expect(panel.getByRole('heading', { name: 'Rolls up to' })).toHaveCount(1)
  const table = panel.locator('[data-objective-table]')
  await expect(table.locator('[data-objective-chain]')).toContainText('Recurring revenue engine')
  await expect(table.locator('[data-objective-chain]')).toContainText('Rebuild the signup form')
  // Every board link in the table — the objective row and each ancestor row — ends at the same
  // right edge.
  const boardLinks = table.locator('[data-board-target]')
  expect(await boardLinks.count()).toBeGreaterThan(1)
  const rightEdges = await boardLinks.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().right)))
  expect(Math.max(...rightEdges) - Math.min(...rightEdges), 'all board links end at the same right edge').toBeLessThanOrEqual(1)
  await expect(panel.getByRole('heading', { name: 'Parent' })).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Change parent' })).toHaveCount(0)

  await objective.click()
  await expect(page).toHaveURL(/board=b-strategy/)
  await expect(page.locator('#objective-obj-activation')).toBeInViewport()
  await expect(panel).toHaveCount(0)
})

test('a mapped initiative does not offer a parent pick from its card menu', async ({ page }) => {
  await page.goto('/app?board=b-lob')
  const card = page.locator('[data-workflow="initiatives"] [data-card-id="init-revenue"]')
  await card.click({ button: 'right' })
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  await expect(menu.getByText('Set parent…')).toHaveCount(0)
  await expect(menu.getByText(/Serves Grow activation/)).toBeVisible()
})

test('child overdue and due-before-target warnings roll up to the parent initiative', async ({ page }) => {
  await openBoard(page)
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: { items?: Array<{ id: string; dueDate?: string; targetStartDate?: string; targetEndDate?: string }> }
    }
    const child = parsed.state?.items?.find((entry) => entry.id === 'init-signup-redesign')
    if (!child) return false
    child.dueDate = '2020-01-02'
    child.targetStartDate = '2020-01-10'
    child.targetEndDate = '2020-01-20'
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)

  await page.goto('/app?board=b-portfolio&item=init-journey')
  const panel = page.locator('[data-item-panel]')
  const warnings = panel.locator('[data-card-warnings]')
  const overdue = warnings.locator('[data-initiative-warning="overdue"]')
  await expect(overdue).toBeVisible()
  await expect(overdue.locator('[data-initiative-warning-label]')).toHaveText(/^\d+ overdue$/)
  await expect(overdue.locator('p').first()).toContainText(/overdue|past their due date/)
  await expect(overdue.getByText('Signup redesign', { exact: true })).toBeVisible()
  const early = warnings.locator('[data-initiative-warning="dueBeforeTarget"]')
  await expect(early).toBeVisible()
  await expect(early.locator('[data-initiative-warning-label]')).toHaveText(/^\d+ due before target$/)
  await expect(early.locator('p').first()).toContainText(/due date|planned target/)
  await expect(early.getByText('Signup redesign', { exact: true })).toBeVisible()
})

test('an initiative\'s own overdue warning is in the top summary, not only by the due date', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="init-signup-redesign"]').click()
  const panel = page.locator('[data-item-panel]')
  const warnings = panel.locator('[data-card-warnings]')
  await expect(warnings).toBeVisible()
  await expect(warnings).toContainText(/18d overdue|overdue/i)
  const overdue = warnings.locator('[data-initiative-warning="ownOverdue"]')
  await expect(overdue.locator('[data-initiative-warning-label]')).toHaveText('Overdue')
  await expect(overdue.locator('p').first()).toContainText("This initiative's due date")
  await expect(overdue.locator('p').first()).toContainText('has passed')
})

test('a read-only initiative shows warning reasons in stacked rows with one Open on link', async ({ page }) => {
  await page.goto('/app?board=b-atlas&item=init-sso')
  const panel = page.locator('[data-item-panel]')
  const notice = panel.locator('[data-panel-offboard]')
  await expect(notice).toHaveAttribute('data-panel-offboard-readonly', '')
  await expect(notice).toContainText('Growth value stream')
  const warnings = panel.locator('[data-card-warnings]')
  const rows = warnings.locator('[data-initiative-warning]')
  await expect(rows.first()).toBeVisible()
  expect(await rows.count()).toBeGreaterThan(1)
  const reasonLengths = await rows.locator('p').evaluateAll((nodes) =>
    nodes.map((node) => (node.textContent ?? '').trim().length),
  )
  expect(reasonLengths.every((length) => length > 0), 'every warning reason is visible read-only').toBe(true)
  // Only the off-board notice offers the board link; the warning box does not repeat it.
  await expect(warnings.getByRole('button', { name: /Open on the board/ })).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Open on Growth value stream', exact: true })).toHaveCount(1)
})
