import { expect, test } from '@playwright/test'
import { cardsIn, dropAtEnd, openBoard, openOverviewDetails } from './support'

/**
 * Boundary work is a workflow below the cards (task 174).
 *
 * The demo board has real boundary dependencies — Team Atlas waits on Team Nova's identity platform
 * and a few others — so this is the seeded truth rather than a fixture invented for the test.
 */

test('boundary work is a workflow below the cards, in the two live delivery stages', async ({ page }) => {
  await openBoard(page)

  const workflow = page.locator('[data-workflow="boundary"]')
  await expect(workflow).toBeVisible()
  // Below the cards workflow, not beside it: the rail is gone.
  const afterCards = await workflow.evaluate((element) => {
    const cards = document.querySelector('[data-workflow="cards"]')
    return Boolean(cards && cards.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING)
  })
  expect(afterCards).toBe(true)

  for (const stage of ['committed', 'inProgress']) {
    await expect(page.locator(`[data-boundary-stage="${stage}"]`)).toBeVisible()
  }
  // A dependency in Done is resolved, so the workflow has no Done column.
  await expect(page.locator('[data-boundary-stage="done"]')).toHaveCount(0)

  // It is a lens: nothing in it is a card on this board, so nothing leaks into a count or a drag.
  await expect(workflow.locator('[data-card-id]')).toHaveCount(0)
  // The band says what it is: linked work from other boards.
  await expect(workflow.getByRole('heading', { name: 'Dependencies from other boards' })).toBeVisible()

  // An empty stage stays empty: no placeholder sentence fills the space under its header.
  await expect(workflow).not.toContainText('Nothing waiting here')
  await expect(page.locator('[data-boundary-stage="committed"]')).not.toContainText('Nothing waiting here')

  // Its header wears its own warm ground, distinct from the neutral shelf of the board's flows,
  // and a fixed chain-link mark in place of the orange dot.
  const boundaryHeader = workflow.locator('[data-flow-header]')
  const cardsHeader = page.locator('[data-flow-band]').first().locator('[data-flow-header]')
  const background = (locator: typeof boundaryHeader) => locator.evaluate((element) => getComputedStyle(element).backgroundColor)
  const boundaryBackground = await background(boundaryHeader)
  expect(boundaryBackground).not.toBe(await background(cardsHeader))
  expect(boundaryBackground).not.toBe('rgba(0, 0, 0, 0)')
  const mark = workflow.locator('[data-boundary-mark]')
  await expect(mark).toHaveAttribute('data-flow-mark', '')
  await expect(mark.locator('svg')).toBeVisible()
  expect(
    await mark.locator('svg').evaluate((el) => ({
      width: el.getAttribute('width'),
      stroke: el.getAttribute('stroke-width'),
    })),
  ).toEqual({ width: '15', stroke: '2.35' })
  await expect(mark).not.toHaveAttribute('data-flow-color')
  await expect(mark).not.toHaveAttribute('data-flow-icon')
})

test('a resolved dependency leaves the workflow and its connector', async ({ page }) => {
  // Move Team Nova's identity contract to Done: Atlas's SSO card still waits on the identity
  // platform, but the contract is satisfied and should no longer show as a live wait.
  await openBoard(page, '/app?board=b-nova')
  await dropAtEnd(page, 'st-identity-contract', 'Done')
  await expect.poll(() => cardsIn(page, 'Done')).toContain('st-identity-contract')

  await openBoard(page, '/app?board=b-atlas')
  const sso = page.locator('[data-card-id="st-enterprise-sso"]')
  await expect(sso.locator('[data-open-dependencies]')).toHaveAttribute('data-open-dependencies', '1')
  await expect(sso.locator('[data-open-dependencies]')).toHaveAttribute('aria-label', /^Waiting on 1/)
  await expect(page.locator('[data-workflow="boundary"]')).toBeVisible()
  await expect(page.locator('[data-boundary-stage="done"]')).toHaveCount(0)
  await expect(page.locator('[data-boundary-card="st-identity-contract"]')).toHaveCount(0)
  await expect(page.locator('[data-boundary-card="init-identity"]')).toBeVisible()

  // The lens draws only the still-open wait: one string, not one per linked dependency.
  await page.getByRole('button', { name: 'Connections', exact: true }).click()
  await expect(page.locator('[data-connection-link="boundary:init-identity:st-enterprise-sso"]')).toHaveCount(1)
  await expect(page.locator('[data-connection-link="boundary:st-identity-contract:st-enterprise-sso"]')).toHaveCount(0)
})

test('the boundary header uses a fixed dependency mark and is not customizable', async ({ page }) => {
  await openBoard(page)
  const workflow = page.locator('[data-workflow="boundary"]')
  const header = workflow.locator('[data-flow-header]')
  await expect(header.getByRole('heading', { name: 'Dependencies from other boards' })).toBeVisible()
  await expect(header.locator('[data-boundary-mark] svg')).toBeVisible()

  // Edit layout lets board flows open appearance from their own mark, never the boundary header.
  await page.getByRole('button', { name: 'Edit layout' }).click()
  await expect(page.getByRole('button', { name: 'Edit workflow Cards' })).toBeVisible()
  await expect(header.getByRole('button', { name: /Dependencies from other boards appearance/ })).toHaveCount(0)
  // The mark is unchanged while editing and after leaving edit mode.
  await expect(header.locator('[data-boundary-mark] svg')).toBeVisible()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(header.locator('[data-boundary-mark] svg')).toBeVisible()
  await expect(header.getByRole('button', { name: /Dependencies from other boards appearance/ })).toHaveCount(0)
})

test('an external item with no type or category wears no accent or type badge', async ({ page }) => {
  await openBoard(page)
  // Identity platform is an initiative with no category: no top accent and no badge.
  const initiative = page.locator('[data-boundary-card="init-identity"]')
  await expect(initiative.locator('[data-boundary-accent]')).toHaveCount(0)
  await expect(initiative.locator('[data-boundary-type]')).toHaveCount(0)

  // A typed card wears both, until its type is cleared to None.
  const card = page.locator('[data-boundary-card="st-identity-contract"]')
  await expect(card.locator('[data-boundary-accent]')).toHaveCount(1)
  await expect(card.locator('[data-boundary-type]')).toContainText('User Story')
  const sides = await card.evaluate((el) => {
    const strip = getComputedStyle(el.querySelector('[data-card-type-strip]') as HTMLElement)
    const body = getComputedStyle(el.querySelector('[data-boundary-body]') as HTMLElement)
    return {
      stripLeft: strip.paddingLeft,
      stripRight: strip.paddingRight,
      bodyLeft: body.paddingLeft,
      bodyRight: body.paddingRight,
    }
  })
  expect(sides).toEqual({ stripLeft: '6px', stripRight: '6px', bodyLeft: '6px', bodyRight: '6px' })

  await page.goto('/app?board=b-nova&item=st-identity-contract')
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await openOverviewDetails(panel)
  await panel.getByRole('button', { name: /^Type:/ }).click()
  await panel.getByRole('option', { name: 'None' }).click()
  await expect(panel.getByRole('button', { name: /^Type:/ })).toHaveAttribute('data-type-id', 't-none')

  await page.goto('/app?board=b-atlas')
  await expect(page.locator('[data-workflow="boundary"]')).toBeVisible()
  const cleared = page.locator('[data-boundary-card="st-identity-contract"]')
  await expect(cleared.locator('[data-boundary-accent]')).toHaveCount(0)
  await expect(cleared.locator('[data-boundary-type]')).toHaveCount(0)

  await page.getByRole('radio', { name: 'Summary' }).click()
  await expect(cleared.locator('[data-boundary-accent]')).toHaveCount(0)
  await expect(cleared.locator('[data-boundary-type]')).toHaveCount(0)

  await page.getByRole('radio', { name: 'Compact' }).click()
  await expect(cleared).toHaveAttribute('data-boundary-detail', 'compact')
  await expect(cleared.locator('[data-boundary-accent]')).toHaveCount(0)
  await expect(cleared).not.toContainText('None')

  await page.getByRole('radio', { name: 'Mini' }).click()
  await expect(cleared).toHaveAttribute('data-boundary-detail', 'mini')
  await cleared.scrollIntoViewIfNeeded()
  await cleared.hover()
  const hover = page.locator('[data-mini-hover-card]')
  await expect(hover).toContainText('Define the identity contract')
  await expect(hover.locator('[data-boundary-type]')).toHaveCount(0)
})

test('a dependency card names the cards here that wait on it, and each counts what it waits for', async ({ page }) => {
  await openBoard(page)

  const identity = page.locator('[data-boundary-card="init-identity"]')
  await expect(identity).toBeVisible()
  // Every boundary card is already a dependency; its live/planning state is not repeated on it.
  await expect(identity).not.toContainText('Open · live blockage')
  await expect(identity).not.toContainText('planning risk')
  // The boundary card names the card on this board that waits on it.
  const dependentLink = identity.getByRole('button', { name: 'Add SSO for enterprise tenants' })
  await expect(dependentLink).toBeVisible()

  // …and that card reads its wait as one summary badge, not a chip per dependency. It waits on
  // two external things, and the card's panel is where they are named.
  const sso = page.locator('[data-card-id="st-enterprise-sso"]')
  const count = sso.locator('[data-open-dependencies]')
  await expect(count).toHaveAttribute('data-open-dependencies', '2')
  await expect(count).toHaveAttribute('aria-label', /^Waiting on 2/)

  // The card itself is the control: pressing its face selects it, with no separate button to find.
  const title = identity.getByRole('button', { name: 'Identity platform', exact: true })
  await title.click()
  await expect(title).toHaveAttribute('aria-pressed', 'true')
  await expect(identity).toContainText('linked')
  const linkedBadge = identity.locator('[data-boundary-linked]')
  await expect(linkedBadge.locator('svg.lucide-arrow-left-right')).toHaveCount(1)
  await expect(linkedBadge.locator('svg')).toHaveCount(1)
  // The dependents are highlighted without dimming the unrelated cards around them.
  const dependent = page.locator('[data-card-id="st-enterprise-sso"]')
  const other = page.locator('[data-card-id="st-invoice-numbering"]')
  await expect(dependent).toHaveClass(/outline-slate-900/)
  await expect(other).not.toHaveClass(/opacity-40/)

  // The same face clears it: one control, two states.
  await title.click()
  await expect(title).toHaveAttribute('aria-pressed', 'false')
  await expect(identity.locator('[data-boundary-linked]')).toHaveCount(0)
  await expect(dependent).not.toHaveClass(/outline-slate-900/)
  await expect(other).not.toHaveClass(/opacity-40/)

  // Keyboard: the name is a button, so Enter does what the click did.
  await title.focus()
  await page.keyboard.press('Enter')
  await expect(title).toHaveAttribute('aria-pressed', 'true')
  await expect(identity).toContainText('linked')
})

test('an external dependency Open link opens it without dismissing the open drawer first', async ({ page }) => {
  await openBoard(page)
  // Open one of this board's cards so the drawer is already showing another item.
  await page.locator('[data-card-id="st-enterprise-sso"]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel.getByLabel('Title')).toHaveValue('Add SSO for enterprise tenants')

  // The dependency card is not selected; its Open link must switch the drawer straight to it.
  const identity = page.locator('[data-boundary-card="init-identity"]')
  await expect(identity).not.toContainText('linked')
  const open = identity.getByRole('button', { name: 'Open', exact: true })
  await open.scrollIntoViewIfNeeded()
  await open.click()
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Identity platform')
  await expect(page.getByRole('main', { name: 'Team Atlas' })).toBeVisible()
  await expect(panel.locator('[data-panel-offboard]')).toHaveAttribute('data-panel-offboard-context', 'boundary')

  // The same link works when the dependency is selected and its dependents are highlighted.
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await identity.getByRole('button', { name: 'Identity platform', exact: true }).click()
  await expect(identity).toContainText('linked')
  await open.click()
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Identity platform')
})

test('the count includes work this board waits on itself, not only its external dependencies', async ({ page }) => {
  await openBoard(page, '/app?board=b-nova')
  await page.waitForFunction(() => Boolean(localStorage.getItem('kanbantoolkit-state-v3')))
  await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const stored = JSON.parse(localStorage.getItem(key)!)
    stored.state.links.push({ id: 'lnk-internal-test', from: 'st-lakehouse-ingest', to: 'st-identity-contract' })
    localStorage.setItem(key, JSON.stringify(stored))
  })
  await page.goto('/app?board=b-nova')
  const card = page.locator('[data-card-id="st-identity-contract"]')
  const count = card.locator('[data-open-dependencies]')
  await expect(count).toHaveAttribute('data-open-dependencies', '1')
  await expect(count).toHaveAttribute('aria-label', /^Waiting on 1/)
})

test('the dependency badge opens the Relationships tab with this item’s connections showing', async ({ page }) => {
  await openBoard(page)

  const sso = page.locator('[data-card-id="st-enterprise-sso"]')
  const badge = sso.locator('[data-open-dependencies]')
  await expect(badge).toHaveAttribute('data-open-dependencies', '2')
  await badge.click()

  const panel = page.locator('[data-item-panel]')
  await expect(panel).toHaveAttribute('aria-label', 'Card details: Add SSO for enterprise tenants')
  // The face asked for is Hierarchy, not the Overview every other door opens on.
  await expect(panel.getByRole('button', { name: 'Relationships', exact: true })).toHaveClass(/text-indigo-600/)
  await expect(panel.getByRole('button', { name: 'Add a dependency' })).toBeVisible()
  // The Connections lens is scoped to this item, and its strings are on the board behind it.
  await expect(panel.getByTitle(/Hide this item.s connections/)).toBeVisible()
  await expect(page.locator('[data-connection-link]').first()).toBeVisible()
  await expect(badge).toHaveAttribute('aria-pressed', 'true')

  // The same badge is now the way out: it dismisses the drawer and ends the scoped reading.
  await badge.click()
  await expect(panel).toHaveCount(0)
  await expect(page.locator('[data-connection-link]')).toHaveCount(0)
  await expect(badge).toHaveAttribute('aria-pressed', 'false')
})

test('a selected boundary card draws the same dependency string the lens draws', async ({ page }) => {
  await openBoard(page)
  const identity = page.locator('[data-boundary-card="init-identity"]')
  const title = identity.getByRole('button', { name: 'Identity platform', exact: true })
  const sso = page.locator('[data-card-id="st-enterprise-sso"]')
  await expect(sso).toBeAttached()
  const edge = 'boundary:init-identity:st-enterprise-sso'
  const link = page.locator(`[data-connection-link="${edge}"]`)
  // The connector as drawn: red, the dependency weight, with the arrow that says which end is
  // waited on. Nothing about it changes with the way the reading was asked for.
  const drawn = () =>
    link.locator('path').evaluate((el) => ({
      stroke: el.getAttribute('stroke'),
      width: el.getAttribute('stroke-width'),
      marker: el.getAttribute('marker-end'),
      opacity: el.getAttribute('stroke-opacity'),
    }))

  // At rest the boundary is a list, and the lens is off. The string is a reading, not a fixture.
  await expect(page.locator('[data-connection-link]')).toHaveCount(0)

  // What the Connections toggle draws for this edge is the definition of the connector.
  await page.getByRole('button', { name: 'Connections', exact: true }).click()
  await expect(link).toHaveCount(1)
  const fromLens = await drawn()
  expect(fromLens.stroke).toBe('#dc2626')
  expect(fromLens.width).toBe('3')
  expect(fromLens.marker).toContain('dependency')
  await expect(link).toHaveAttribute('data-connection-kind', 'dependency')
  // The attributes carry the model's direction (blocker → waiting item); the drawing turns it
  // round, so the circle starts on the waiting card and the arrow lands on the boundary card.
  await expect(link).toHaveAttribute('data-connection-from', 'init-identity')
  await expect(link).toHaveAttribute('data-connection-to', 'st-enterprise-sso')
  await page.getByRole('button', { name: 'Connections', exact: true }).click()
  await expect(page.locator('[data-connection-link]')).toHaveCount(0)

  // Selecting the boundary card asks for the same edge, drawn the same way: the circle leaves the
  // waiting card and the arrow lands on the boundary card below.
  await title.click()
  await expect(identity).toContainText('linked')
  await expect(link).toHaveCount(1)
  expect(await drawn()).toEqual(fromLens)
  await expect(link.locator('[data-connection-start]')).toHaveCount(1)

  // Clearing the selection takes the string with it.
  await title.click()
  await expect(identity).not.toContainText('linked')
  await expect(page.locator('[data-connection-link]')).toHaveCount(0)
})

test('clicking away ends the focus, and a card takes it over', async ({ page }) => {
  await openBoard(page)

  const identity = page.locator('[data-boundary-card="init-identity"]')
  const title = identity.getByRole('button', { name: 'Identity platform', exact: true })
  const other = page.locator('[data-card-id="st-invoice-numbering"]')

  // Focus a boundary card: dependents are highlighted, while other cards stay undimmed.
  await title.click()
  await expect(title).toHaveAttribute('aria-pressed', 'true')
  await expect(other).not.toHaveClass(/opacity-40/)

  // Selecting another card ends the focus and does what a card does: it opens its drawer.
  await other.click()
  await expect(title).toHaveAttribute('aria-pressed', 'false')
  await expect(other).not.toHaveClass(/opacity-40/)
  await expect(page.locator('[data-item-panel]')).toHaveAttribute(
    'aria-label',
    'Card details: Migrate invoice numbering',
  )
  await page.keyboard.press('Escape')

  // Clicking the board's ground ends it too, and opens nothing.
  await title.click()
  await expect(title).toHaveAttribute('aria-pressed', 'true')
  await page.locator('[data-workflow="cards"]').first().click({ position: { x: 4, y: 4 } })
  await expect(title).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
})

test('the three live stages stay in one row at every desktop width', async ({ page }) => {
  // Wide enough for three columns: they share the width and the row does not scroll.
  await page.setViewportSize({ width: 1400, height: 900 })
  await openBoard(page)
  const row = page.locator('[data-boundary-stage="committed"]').locator('..')
  await expect(row).toBeVisible()
  await row.scrollIntoViewIfNeeded()

  const stages = () =>
    page
      .locator('[data-boundary-stage]')
      .evaluateAll((elements) =>
        elements.map((element) => ({
          stage: (element as HTMLElement).dataset.boundaryStage ?? '',
          top: Math.round(element.getBoundingClientRect().top),
          left: Math.round(element.getBoundingClientRect().left),
        })),
      )
  const rowWidths = () => row.evaluate((element) => ({ client: element.clientWidth, scroll: element.scrollWidth }))

  const wide = await stages()
  expect(wide).toHaveLength(2)
  // One row, left to right in the typed order: a stage that wrapped would share a `top` with none
  // of its neighbours and start left of the one before it.
  expect(new Set(wide.map((s) => s.top)).size, 'both live stages sit on one row').toBe(1)
  expect(wide.map((s) => s.stage)).toEqual(['committed', 'inProgress'])
  const lefts = wide.map((s) => s.left)
  expect(lefts, 'the stages read left to right in their typed order').toEqual([...lefts].sort((a, b) => a - b))
  expect((await rowWidths()).scroll, 'two columns fit, so nothing scrolls').toBeLessThanOrEqual(
    (await rowWidths()).client + 1,
  )

  // At the desktop minimum the three columns still share the row, so no sideways scroll is needed.
  await page.setViewportSize({ width: 640, height: 900 })
  await row.scrollIntoViewIfNeeded()
  const narrow = await stages()
  expect(new Set(narrow.map((s) => s.top)).size, 'still one row when the page is narrow').toBe(1)
  await expect(row).toHaveCSS('overflow-x', 'auto')
  const widths = await rowWidths()
  expect(widths.scroll, 'two columns fit the desktop minimum, so nothing scrolls').toBeLessThanOrEqual(widths.client + 1)
  for (const stage of ['committed', 'inProgress']) {
    await expect(page.locator(`[data-boundary-stage="${stage}"]`)).toBeInViewport()
  }
})

test('a coordination board has no boundary workflow', async ({ page }) => {
  // The programme board renders bands, not a cards workflow: there is no edge of *this* board to show.
  await page.goto('/app?board=b-delivery')
  await expect(page.locator('[data-workflow="initiatives"]').first()).toBeVisible()
  await expect(page.locator('[data-workflow="boundary"]')).toHaveCount(0)
})
