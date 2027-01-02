import { expect, test } from '@playwright/test'
import { chooseBoardView, openBoard, openBoardViews } from './support'

/**
 * The Work map: a read-only reading of a team board's live initiatives and the people on their
 * work. Cards and discovery options are abstracted; people connect to an initiative directly or
 * through a card under it, and discovery contributors share one Discovery group.
 */

test('Work map sits between Flow and Archive on team and programme boards, never on a portfolio', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await openBoard(page)
  const menu = await openBoardViews(page)
  const order = await menu
    .getByRole('menuitemradio')
    .evaluateAll((items) => items.map((item) => item.querySelector('span span')?.textContent?.trim() ?? ''))
  const flow = order.indexOf('Flow')
  const workmap = order.indexOf('Work map')
  const archive = order.indexOf('Archive')
  expect(flow).toBeGreaterThanOrEqual(0)
  expect(workmap).toBe(flow + 1)
  expect(archive).toBe(workmap + 1)
  const tab = menu.getByRole('menuitemradio', { name: /^Work map/ })
  await expect(tab).toHaveAttribute('aria-checked', 'false')
  await tab.click()
  await expect(page).toHaveURL(/board=b-atlas&view=workmap/)
  await expect(page.locator('[data-board-views-trigger] [data-bar-label]')).toHaveText('Work map')
  await expect(page).toHaveTitle('Team Atlas · Work map · Kanban Toolkit')
  await expect(page.getByRole('heading', { name: 'Who’s working on what?' })).toBeVisible()

  // Canonical reload and history round trip.
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Who’s working on what?' })).toBeVisible()
  await chooseBoardView(page, 'Archive')
  await expect(page).toHaveURL(/view=archive/)
  await page.goBack()
  await expect(page).toHaveURL(/view=workmap/)
  await expect(page.getByRole('heading', { name: 'Who’s working on what?' })).toBeVisible()

  // A programme offers its team-level Work map in the same position.
  for (const board of ['b-delivery', 'b-lob']) {
    await page.goto(`/app?board=${board}`)
    const programmeMenu = await openBoardViews(page)
    const programmeOrder = await programmeMenu
      .getByRole('menuitemradio')
      .evaluateAll((items) => items.map((item) => item.querySelector('span span')?.textContent?.trim() ?? ''))
    expect(programmeOrder.indexOf('Work map')).toBe(programmeOrder.indexOf('Flow') + 1)
    expect(programmeOrder.indexOf('Archive')).toBe(programmeOrder.indexOf('Work map') + 1)
    await page.keyboard.press('Escape')
  }

  // A portfolio has no Work map, and a link asking for one stays on its strategy map.
  await page.goto('/app?board=b-strategy')
  await expect(page.locator('[data-board-nav]')).toBeVisible()
  if ((await page.locator('[data-board-views-trigger]').count()) > 0) {
    const choices = await openBoardViews(page)
    await expect(choices.getByRole('menuitemradio', { name: /^Work map/ })).toHaveCount(0)
    await page.keyboard.press('Escape')
  }
  await page.goto('/app?board=b-strategy&view=workmap')
  await expect(page.locator('[data-workmap]')).toHaveCount(0)
  await expect(page).not.toHaveURL(/view=workmap/)
})

test('the map shows live initiatives and their people, never cards or unrelated people', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=workmap')
  const workmap = page.locator('[data-workmap]')
  await expect(workmap).toBeVisible()
  await expect(workmap.locator('[data-workmap-count="initiatives"]')).toContainText('4')
  await expect(workmap.locator('[data-workmap-count="discovery"]')).toContainText('2 in Discovery')
  await expect(workmap.locator('[data-workmap-count="people"]')).toContainText('4')
  await expect(workmap.locator('[data-workmap-count="connections"]')).toContainText('8')

  // The header and overview keep only the readings, not the explanatory filler copy.
  await expect(workmap).not.toContainText('derived live')
  await expect(workmap).not.toContainText('Cards stay on the board')
  await expect(workmap).not.toContainText('People appear when they are assigned')

  const works = workmap.locator('[data-workmap-node="work"]')
  const people = workmap.locator('[data-workmap-node="person"]')
  await expect(works).toHaveCount(4)
  await expect(people).toHaveCount(4)
  await expect(workmap.locator('[data-workmap-node="discovery"]')).toHaveCount(1)
  await expect(workmap.locator('[data-workmap-edge]')).toHaveCount(8)

  for (const title of ['Signup redesign', 'Billing migration', 'Trial experience', 'SLOs & error budgets']) {
    await expect(works.filter({ hasText: title })).toHaveCount(1)
  }
  for (const name of ['Maya Blake', 'Riley Kim', 'Diego Santos', 'Lena Moreau']) {
    await expect(people.filter({ hasText: name })).toHaveCount(1)
  }
  // A card with no initiative parent (SSO under Team Nova's initiative, or a cardless person's work)
  // contributes nobody; cards themselves never become nodes.
  await expect(people.filter({ hasText: 'Jonah Tran' })).toHaveCount(0)
  await expect(workmap).not.toContainText('Rebuild the signup form')
  await expect(workmap.locator('svg [data-workmap-node]')).toHaveCount(0)
})

test('selecting and searching traces links without mutating the workspace', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=workmap')
  await page.waitForLoadState('networkidle')
  const before = await page.evaluate(() => localStorage.getItem('kanbantoolkit-state-v3'))
  const workmap = page.locator('[data-workmap]')
  const canvas = workmap.locator('[data-workmap-canvas]')
  const inspector = workmap.locator('[data-workmap-inspector]')

  // A person highlights their initiatives; unrelated work recedes, and the inspector has no
  // "works with" or team roster.
  const maya = workmap.locator('[data-workmap-node="person"][data-workmap-person="u-mb"]')
  await maya.click()
  await expect(maya).toHaveAttribute('aria-pressed', 'true')
  await expect(workmap.locator('[data-workmap-node="work"][data-workmap-work="init-signup-redesign"]')).not.toHaveAttribute('data-workmap-dim', 'true')
  await expect(workmap.locator('[data-workmap-node="work"][data-workmap-work="init-billing"]')).not.toHaveAttribute('data-workmap-dim', 'true')
  await expect(workmap.locator('[data-workmap-node="work"][data-workmap-work="init-trial"]')).toHaveAttribute('data-workmap-dim', 'true')
  await expect(inspector).toContainText('Maya Blake')
  await expect(inspector).toContainText('2 connections')
  await expect(inspector).toContainText('Signup redesign')
  await expect(inspector).toContainText('Billing migration')
  await expect(inspector).not.toContainText('Works with')
  await expect(inspector).not.toContainText('People on this team')

  // A selected person reads like the initiative inspector turned around: each connected
  // initiative carries that person's direct assignment and the work beneath it assigned to them.
  const signupGroup = inspector.locator('[data-inspector-work-group="init-signup-redesign"]')
  // Direct assignment is a compact badge in the initiative header, not a row among the cards.
  const signupHeader = signupGroup.locator('[data-inspector-work="init-signup-redesign"]')
  await expect(signupHeader.locator('[data-inspector-direct]')).toHaveText('Direct')
  await expect(signupGroup.locator('[data-inspector-person-work] [data-inspector-direct]')).toHaveCount(0)
  expect(
    await signupGroup
      .locator('[data-inspector-work-item]')
      .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-inspector-work-item'))),
  ).toEqual(['st-signup-rebuild', 'st-signup-validation'])
  await expect(signupGroup).toContainText('Rebuild the signup form')
  await expect(signupGroup).toContainText('Signup validation on retry')
  const billingGroup = inspector.locator('[data-inspector-work-group="init-billing"]')
  await expect(billingGroup.locator('[data-inspector-direct]')).toHaveCount(0)
  expect(
    await billingGroup
      .locator('[data-inspector-work-item]')
      .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-inspector-work-item'))),
  ).toEqual(['st-payment-retries'])
  await expect(billingGroup).toContainText('Payment retries on soft decline')

  // A directly assigned person with only archived cards below still shows the initiative they
  // own, and the archived card is not listed as live work.
  await workmap.locator('[data-workmap-node="person"][data-workmap-person="u-rk"]').click()
  const rileySlo = inspector.locator('[data-inspector-work-group="init-slo"]')
  await expect(rileySlo.locator('[data-inspector-work="init-slo"] [data-inspector-direct]')).toHaveText('Direct')
  await expect(rileySlo.locator('[data-inspector-work-item]')).toHaveCount(0)
  await expect(rileySlo.locator('[data-inspector-person-work]')).toHaveCount(0)
  await expect(rileySlo).not.toContainText('Rate limit messaging')
  await maya.click()

  // Choosing an initiative in the inspector selects its node and shows its people.
  await inspector.locator('[data-inspector-work="init-billing"]').click()
  await expect(workmap.locator('[data-workmap-node="work"][data-workmap-work="init-billing"]')).toHaveAttribute('data-workmap-selected', 'true')
  await expect(inspector).toContainText('Selected initiative')
  await expect(inspector).toContainText('Diego Santos')
  await expect(inspector).toContainText('Maya Blake')
  await expect(inspector).not.toContainText('Read-only map')

  // The inspector carries the same Everyone involved reading as Relationships: each person with
  // the work they carry beneath them, and unassigned leaf work at the end.
  const involved = inspector.locator('[data-initiative-involved-section="init-billing"]')
  await expect(involved.getByRole('heading', { name: 'Everyone involved' })).toBeVisible()
  await expect(inspector).not.toContainText('People on this initiative')
  const diego = involved.locator('[data-involved-person="u-ds"]')
  expect(
    await diego
      .locator('[data-involved-work]')
      .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-involved-work'))),
  ).toEqual(['st-coupon-retire', 'st-payment-retries'])
  await expect(diego).toContainText('Retire the legacy coupon service')
  await expect(involved.locator('[data-involved-person="u-mb"]')).toContainText('Payment retries on soft decline')
  const unassigned = involved.locator('[data-involved-unassigned]')
  expect(
    await unassigned
      .locator('[data-involved-work]')
      .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-involved-work'))),
  ).toEqual(['st-invoice-numbering', 'st-pricing-cache'])

  // A person who is on the map can still be chosen from the initiative's involvement list.
  await involved.locator('[data-inspector-person="u-ds"]').click()
  await expect(workmap.locator('[data-workmap-node="person"][data-workmap-person="u-ds"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(inspector).toContainText('Selected person')

  // Clicking empty board space clears; Escape also clears.
  await canvas.click({ position: { x: 12, y: 12 } })
  await expect(workmap.locator('[data-workmap-node][data-workmap-selected="true"]')).toHaveCount(0)
  await expect(inspector).toContainText('Board overview')
  await maya.click()
  await page.keyboard.press('Escape')
  await expect(workmap.locator('[data-workmap-node][data-workmap-selected="true"]')).toHaveCount(0)

  // Search lights matching nodes and their links; Escape clears the query.
  const search = page.getByRole('searchbox', { name: 'Find a person or group' })
  await search.fill('Lena')
  await expect(workmap.locator('[data-workmap-node="person"][data-workmap-person="u-lm"]')).toHaveAttribute('data-workmap-match', 'true')
  await expect(workmap.locator('[data-workmap-node="work"][data-workmap-work="init-trial"]')).toHaveAttribute('data-workmap-match', 'true')
  await expect(workmap.locator('[data-workmap-node="work"][data-workmap-work="init-billing"]')).toHaveAttribute('data-workmap-dim', 'true')
  await search.press('Escape')
  await expect(search).toHaveValue('')
  await search.fill('not-a-real-person')
  await expect(workmap.locator('[data-workmap-no-match]')).toContainText('No initiatives, Discovery work or people match')

  // The map is a reading: right-click opens no card menu and nothing is written to the workspace.
  await search.fill('')
  await maya.click({ button: 'right' })
  await expect(page.locator('[data-card-menu]')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('kanbantoolkit-state-v3'))).toBe(before)
})

test('Discovery is one group of its people, never a node per option', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=workmap')
  const workmap = page.locator('[data-workmap]')
  const discovery = workmap.locator('[data-workmap-node="discovery"]')
  await expect(discovery).toHaveCount(1)
  await expect(discovery).toContainText('Discovery')
  await expect(discovery).toHaveAttribute('data-workmap-discovery-count', '2')
  await expect(workmap.locator('[data-workmap-node="work"]')).toHaveCount(4)
  for (const title of [
    'Add usage-based billing events',
    'Split the pricing experiment framework',
    'Instrument the trial funnel',
  ]) {
    await expect(workmap).not.toContainText(title)
  }
  await expect(workmap.locator('[data-workmap-count="discovery"]')).toContainText('2 in Discovery')

  await discovery.click()
  const inspector = workmap.locator('[data-workmap-inspector]')
  await expect(inspector).toContainText('Selected group')
  await expect(inspector).toContainText('Discovery')
  await expect(inspector.locator('[data-workmap-discovery-person]')).toHaveCount(2)
  await expect(inspector).toContainText('Diego Santos')
  await expect(inspector).toContainText('Lena Moreau')
  await expect(inspector.getByRole('button', { name: 'Open initiative', exact: true })).toHaveCount(0)

  // Each person carries the live options assigned to them; options nobody has taken sit under
  // Unassigned, so the group's full option count is accounted for in the inspector only.
  const optionIdsIn = (scope: typeof inspector) =>
    scope
      .locator('[data-workmap-discovery-option]')
      .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-workmap-discovery-option')))
  const diego = inspector.locator('[data-workmap-discovery-person-group="u-ds"]')
  const lena = inspector.locator('[data-workmap-discovery-person-group="u-lm"]')
  expect(await optionIdsIn(diego)).toEqual(['st-usage-billing'])
  await expect(diego).toContainText('Add usage-based billing events')
  await expect(diego).toContainText('Ideas')
  expect(await optionIdsIn(lena)).toEqual(['st-trial-funnel'])
  await expect(lena).toContainText('Instrument the trial funnel')
  const unassigned = inspector.locator('[data-workmap-discovery-unassigned]')
  expect(await optionIdsIn(unassigned)).toEqual(['st-pricing-experiment'])
  await expect(unassigned).toContainText('Split the pricing experiment framework')

  // A person chosen from the group keeps Discovery as one of their connections.
  await inspector.locator('[data-workmap-discovery-person="u-ds"]').click()
  await expect(inspector).toContainText('Selected person')
  await expect(inspector.locator('[data-person-work-count]')).toContainText('2 connections')
  await expect(inspector.locator('[data-inspector-discovery="true"]')).toHaveCount(1)
  await expect(inspector.locator('[data-inspector-work-group="init-billing"]')).toContainText('Billing migration')

  // List reads the same group as one full-width card before the initiatives.
  await workmap.getByRole('button', { name: 'List', exact: true }).click()
  const list = workmap.locator('[data-workmap-list]')
  await expect(list.locator('[data-workmap-list-discovery]')).toHaveCount(1)
  await expect(list.locator('[data-workmap-list-work]')).toHaveCount(4)
  await expect(list.locator('[data-workmap-list-discovery]')).toContainText('Discovery')
  await expect(list.locator('[data-workmap-list-discovery]')).toContainText('Diego Santos')

  // Search finds the group by name and lights its people.
  const search = page.getByRole('searchbox', { name: 'Find a person or group' })
  await search.fill('Discovery')
  await expect(list.locator('[data-workmap-list-discovery]')).toBeVisible()
  // The group's people also work on Billing and Trial, so those cards stay as context.
  await expect(list.locator('[data-workmap-list-work]')).toHaveCount(2)
})

test('a person assigned only to discovery still appears under the Discovery group', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=workmap')
  await page.waitForFunction(() => {
    try {
      const raw = localStorage.getItem('kanbantoolkit-state-v3')
      if (!raw) return false
      return Boolean(JSON.parse(raw).state?.items?.some((item: { id: string }) => item.id === 'st-pricing-experiment'))
    } catch {
      return false
    }
  })
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: { items: Array<{ id: string; assignees?: string[] }> }
    }
    const option = parsed.state?.items.find((item) => item.id === 'st-pricing-experiment')
    if (!option) return false
    option.assignees = ['u-jt']
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)
  await page.reload()

  const workmap = page.locator('[data-workmap]')
  const jonah = workmap.locator('[data-workmap-node="person"][data-workmap-person="u-jt"]')
  await expect(jonah).toHaveCount(1)
  await jonah.click()
  const inspector = workmap.locator('[data-workmap-inspector]')
  await expect(inspector).toContainText('Jonah Tran')
  await expect(inspector.locator('[data-person-work-count]')).toContainText('1 connection')
  await expect(inspector.locator('[data-inspector-work-group="discovery"]')).toHaveCount(1)
  await expect(inspector.locator('[data-inspector-work-group]')).toHaveCount(1)

  // Search lights the Discovery group through its person.
  const search = page.getByRole('searchbox', { name: 'Find a person or group' })
  await search.fill('Jonah')
  await expect(jonah).toHaveAttribute('data-workmap-match', 'true')
  await expect(workmap.locator('[data-workmap-node="discovery"]')).toHaveAttribute('data-workmap-match', 'true')
})

test('secondary-button dragging pans the map from over a node', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=workmap')
  await page.waitForLoadState('networkidle')
  const before = await page.evaluate(() => localStorage.getItem('kanbantoolkit-state-v3'))
  const workmap = page.locator('[data-workmap]')
  const canvas = workmap.locator('[data-workmap-canvas]')
  const stage = canvas.locator(':scope > div').first()
  const node = workmap.locator('[data-workmap-node="work"][data-workmap-work="init-signup-redesign"]')
  await expect(canvas).toBeVisible()
  const transformBefore = await stage.evaluate((element) => element.style.transform)
  const matrixOf = (value: string) =>
    value
      .match(/matrix\(([^)]+)\)/)?.[1]
      .split(',')
      .map((part) => Number(part.trim())) ?? []
  const beforeMatrix = matrixOf(await stage.evaluate((element) => getComputedStyle(element).transform))
  const box = (await node.boundingBox())!

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down({ button: 'right' })
  await page.mouse.move(box.x + box.width / 2 + 70, box.y + box.height / 2 + 35, { steps: 8 })
  // While the pointer is down the graph sits exactly under it: no easing transition, and the
  // translation already carries the whole drag delta before release.
  const during = await stage.evaluate((element) => ({
    matrix: getComputedStyle(element).transform,
    transition: getComputedStyle(element).transitionDuration,
  }))
  const duringMatrix = matrixOf(during.matrix)
  expect(duringMatrix[4]! - beforeMatrix[4]!).toBeCloseTo(70, 0)
  expect(duringMatrix[5]! - beforeMatrix[5]!).toBeCloseTo(35, 0)
  expect(during.transition).toBe('0s')
  await page.mouse.up({ button: 'right' })

  const transformAfter = await stage.evaluate((element) => element.style.transform)
  expect(transformAfter).not.toBe(transformBefore)
  await expect(stage).toHaveCSS('transition-duration', '0.15s')
  await expect(workmap.locator('[data-workmap-node][data-workmap-selected="true"]')).toHaveCount(0)
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  await expect(page.locator('[data-card-menu]')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('kanbantoolkit-state-v3'))).toBe(before)
})

test('the map opens already fitted instead of sliding in from the corner', async ({ page }) => {
  await page.addInitScript(() => {
    const probe = window as typeof window & {
      __workmapInitial?: { first: string; settled: string }
    }
    const tick = () => {
      const canvas = document.querySelector('[data-workmap-canvas]')
      const inner = canvas?.querySelector<HTMLElement>(':scope > div')
      if (inner) {
        probe.__workmapInitial = {
          first: getComputedStyle(inner).transform,
          settled: inner.style.transform,
        }
        return
      }
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  await page.goto('/app?board=b-atlas&view=workmap')
  const canvas = page.locator('[data-workmap-canvas]')
  await expect(canvas).toBeVisible()
  const firstFrame = await page.evaluate(
    () => (window as typeof window & { __workmapInitial?: { first: string } }).__workmapInitial?.first ?? '',
  )
  expect(firstFrame).not.toBe('')
  expect(firstFrame).not.toBe('matrix(1, 0, 0, 1, 0, 0)')
  await page.waitForTimeout(250)
  const settled = await canvas.locator(':scope > div').first().evaluate((inner) => getComputedStyle(inner).transform)
  expect(firstFrame).toBe(settled)
})

test('a selected initiative opens its full drawer without leaving the Work map', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=workmap')
  await page.waitForLoadState('networkidle')
  const before = await page.evaluate(() => localStorage.getItem('kanbantoolkit-state-v3'))
  const workmap = page.locator('[data-workmap]')
  const inspector = workmap.locator('[data-workmap-inspector]')
  const billing = workmap.locator('[data-workmap-node="work"][data-workmap-work="init-billing"]')

  await billing.click()
  const open = inspector.getByRole('button', { name: 'Open initiative', exact: true })
  await expect(open).toBeVisible()
  await open.click()

  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel).toHaveAttribute('aria-label', 'Card details: Billing migration')
  await expect(page).toHaveURL(/board=b-atlas&view=workmap&item=init-billing/)
  await expect(workmap).toBeVisible()
  await expect(billing).toHaveAttribute('data-workmap-selected', 'true')
  await expect(workmap.locator('[data-workmap-node="work"]')).toHaveCount(4)

  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toHaveCount(0)
  await expect(page).toHaveURL(/board=b-atlas&view=workmap$/)
  await expect(workmap).toBeVisible()
  await expect(billing).toHaveAttribute('data-workmap-selected', 'true')
  expect(await page.evaluate(() => localStorage.getItem('kanbantoolkit-state-v3'))).toBe(before)
})

test('the list view is the equivalent read-only list of initiatives and people', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=workmap')
  const workmap = page.locator('[data-workmap]')
  await workmap.getByRole('button', { name: 'List', exact: true }).click()
  await expect(workmap.locator('[data-workmap-canvas]')).toHaveCount(0)
  const list = workmap.locator('[data-workmap-list]')
  await expect(list).toBeVisible()
  await expect(list.locator('[data-workmap-list-work]')).toHaveCount(4)
  await expect(list).toContainText('Billing migration')
  await expect(list).toContainText('Maya Blake')
  await expect(list.locator('[data-workmap-list-person="u-mb"]')).toHaveCount(2)

  await list.locator('[data-workmap-list-person="u-mb"]').first().click()
  await expect(workmap.locator('[data-workmap-inspector]')).toContainText('Maya Blake')

  // Searching narrows the list to matching groups and people.
  const search = page.getByRole('searchbox', { name: 'Find a person or group' })
  await search.fill('Lena')
  await expect(list.locator('[data-workmap-list-work]')).toHaveCount(1)
  await expect(list).toContainText('Trial experience')
  await expect(list).not.toContainText('Billing migration')
  await search.fill('nothing matches this')
  await expect(workmap.locator('[data-workmap-list-empty]')).toContainText('No initiatives, Discovery work or people match')

  await search.fill('')
  await workmap.getByRole('button', { name: 'Map', exact: true }).click()
  await expect(workmap.locator('[data-workmap-canvas]')).toBeVisible()
  await expect(workmap.locator('[data-workmap-list]')).toHaveCount(0)
})

test('a board with no live initiatives explains the empty map', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=workmap')
  await page.waitForFunction(() => {
    try {
      const raw = localStorage.getItem('kanbantoolkit-state-v3')
      if (!raw) return false
      return Boolean(JSON.parse(raw).state?.items?.some((item: { id: string }) => item.id === 'init-billing'))
    } catch {
      return false
    }
  })
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: { placements: Array<{ boardId: string }> }
    }
    if (!parsed.state) return false
    parsed.state.placements = parsed.state.placements.filter((placement) => placement.boardId !== 'b-atlas')
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)
  await page.reload()
  await expect(page.locator('[data-workmap]')).toBeVisible()
  await expect(page.locator('[data-workmap-empty]')).toContainText('No live initiatives or Discovery work yet')
  await expect(page.locator('[data-workmap-count="initiatives"]')).toContainText('0')
})


test('team Work map follows live cross-team dependency chains and keeps unassigned blockers', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=workmap')
  await page.waitForFunction(() => {
    try {
      const raw = localStorage.getItem('kanbantoolkit-state-v3')
      if (!raw) return false
      return Boolean(JSON.parse(raw).state?.items?.some((item: { id: string }) => item.id === 'st-signup-rebuild'))
    } catch {
      return false
    }
  })
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: {
        lanes: Array<{ id: string; boardId: string; name: string }>
        items: Array<Record<string, unknown>>
        placements: Array<Record<string, unknown>>
        links: Array<Record<string, unknown>>
      }
    }
    const state = parsed.state
    if (!state) return false
    const dev = state.lanes.find((lane) => lane.boardId === 'b-nova' && lane.name === 'Dev')
    if (!dev) return false
    state.items.push({
      id: 'ext-nova-security',
      title: 'Security review',
      typeId: 't-story',
      createdAt: Date.UTC(2026, 9, 1),
      description: 'Security review needed before launch.',
      priority: 'high',
      blocked: true,
      blockedReason: 'Waiting on security sign-off',
      targetStartDate: '2026-11-01',
      targetEndDate: '2026-11-30',
      dueDate: '2026-11-20',
      externalLabel: 'Security review doc',
      externalUrl: 'https://example.com/security-review',
    })
    state.placements.push({
      id: 'pl-ext-nova-security',
      boardId: 'b-nova',
      itemId: 'ext-nova-security',
      laneId: dev.id,
    })
    // Local work waits on Nova's identity platform, which waits on an unassigned Nova review.
    state.links.push({ id: 'lnk-cross-1', from: 'init-identity', to: 'st-signup-rebuild' })
    state.links.push({ id: 'lnk-cross-2', from: 'ext-nova-security', to: 'init-identity' })
    // Satisfied and archived blockers are not live edges.
    state.links.push({ id: 'lnk-cross-done', from: 'st-identity-contract-v1', to: 'st-signup-rebuild' })
    state.links.push({ id: 'lnk-cross-archived', from: 'st-register-export', to: 'st-payment-retries' })
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)
  await page.reload()

  const workmap = page.locator('[data-workmap]')
  await expect(workmap.locator('[data-workmap-count="dependencies"]')).toContainText('2 external dependencies')
  const dependencyNodes = workmap.locator('[data-workmap-node="dependency"]')
  await expect(dependencyNodes).toHaveCount(2)
  await expect(workmap.locator('[data-workmap-dependency="st-identity-contract-v1"]')).toHaveCount(0)
  await expect(workmap.locator('[data-workmap-dependency="st-register-export"]')).toHaveCount(0)
  await expect(workmap.locator('[data-workmap-dependency-edge]')).toHaveCount(2)
  // Directed dependency edges point at the blocker; membership lines stay plain.
  await expect(
    workmap.locator('[data-workmap-edge-arrow="depends:work:init-signup-redesign->dependency:init-identity"]'),
  ).toHaveCount(1)
  await expect(
    workmap.locator('[data-workmap-edge-arrow="depends:work:init-signup-redesign->dependency:init-identity"]'),
  ).toHaveAttribute('data-workmap-arrow-end', 'end')
  await expect(
    workmap.locator('[data-workmap-edge-arrow="depends:dependency:init-identity->dependency:ext-nova-security"]'),
  ).toHaveCount(1)
  const memberEdgeIds = await workmap
    .locator('[data-workmap-edge]')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-workmap-edge')))
  const arrowEdgeIds = await workmap
    .locator('[data-workmap-edge-arrow]')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-workmap-edge-arrow')))
  expect(arrowEdgeIds.filter((id) => id && memberEdgeIds.includes(id))).toEqual([])
  await expect(workmap.locator('[data-workmap-legend-arrow="dependency"]')).toHaveCount(1)

  const identity = workmap.locator('[data-workmap-node="dependency"][data-workmap-dependency="init-identity"]')
  await expect(identity).toContainText('Identity platform')
  await expect(identity).toContainText('Team Nova')
  await expect(identity).toContainText('Jonah Tran')
  await expect(identity).toContainText('Diego Santos')
  await expect(identity).not.toHaveAttribute('data-workmap-dependency-unassigned', 'true')
  // The unassigned blocker is still a node, marked rather than dropped.
  const review = workmap.locator('[data-workmap-node="dependency"][data-workmap-dependency="ext-nova-security"]')
  await expect(review).toContainText('Security review')
  await expect(review).toContainText('Team Nova')
  await expect(review).toContainText('Unassigned')
  await expect(review).toHaveAttribute('data-workmap-dependency-unassigned', 'true')
  await expect(
    workmap.locator('[data-workmap-dependency-edge="depends:work:init-signup-redesign->dependency:init-identity"]'),
  ).toHaveCount(1)
  await expect(
    workmap.locator('[data-workmap-dependency-edge="depends:dependency:init-identity->dependency:ext-nova-security"]'),
  ).toHaveCount(1)
  // Cross-team dependencies are solid rose work edges/blockers, while only Discovery stays dashed.
  await expect(identity).toHaveClass(/border-rose-/)
  await expect(identity).not.toHaveClass(/border-dashed/)
  const dependencyEdge = workmap.locator('[data-workmap-dependency-edge]').first()
  await expect(dependencyEdge).toHaveClass(/stroke-rose-/)
  await expect(dependencyEdge).not.toHaveAttribute('stroke-dasharray')
  await expect(workmap.locator('[data-workmap-node="discovery"]')).toHaveClass(/border-amber-/)
  await expect(workmap.locator('[data-workmap-node="discovery"]')).toHaveClass(/border-dashed/)
  const dependencyLegend = workmap.locator('[data-workmap-legend="dependency"] span')
  await expect(dependencyLegend.first()).toHaveClass(/border-rose-/)
  await expect(workmap.locator('[data-workmap-legend="dependency"]')).toContainText('External dependency')
  await expect(workmap.locator('[data-workmap-legend="dependency"]')).not.toContainText('External blocker')
  await expect(dependencyLegend.first()).not.toHaveClass(/border-dashed/)
  const dependencyLineLegend = workmap.locator('[data-workmap-legend-line="dependency"]')
  await expect(dependencyLineLegend).toHaveClass(/border-rose-/)
  await expect(dependencyLineLegend).not.toHaveClass(/border-dashed/)

  // Selecting the assigned blocker shows its owners, its dependent local initiative and its own chain.
  await identity.click()
  await expect(
    workmap.locator('[data-workmap-edge-arrow="depends:work:init-signup-redesign->dependency:init-identity"]'),
  ).toHaveAttribute('data-workmap-edge-active', 'true')
  const inspector = workmap.locator('[data-workmap-inspector]')
  const identityInspector = inspector.locator('[data-workmap-dependency-inspector="init-identity"]')
  await expect(identityInspector).toContainText('External dependency')
  await expect(identityInspector).toContainText('Team Nova')
  await expect(identityInspector.locator('[data-dependency-owner="u-jt"]')).toContainText('Jonah Tran')
  await expect(identityInspector.locator('[data-dependency-owner="u-ds"]')).toContainText('Diego Santos')
  await expect(identityInspector.locator('[data-workmap-dependency-source="work:init-signup-redesign"]')).toContainText(
    'Signup redesign',
  )
  await expect(identityInspector.locator('[data-workmap-dependency-source="work:init-signup-redesign"]')).toContainText(
    'Rebuild the signup form',
  )
  await expect(identityInspector.locator('[data-workmap-dependency-row="ext-nova-security"]')).toContainText('Security review')

  // A related local item opens from the blocker inspector; the same button toggles it closed,
  // and a press elsewhere in the inspector also dismisses the drawer.
  const openSource = identityInspector.locator('[data-workmap-open-source="work:init-signup-redesign"]')
  await openSource.click()
  let panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel).toHaveAttribute('aria-label', 'Card details: Signup redesign')
  await openSource.click()
  await expect(panel).toHaveCount(0)
  await openSource.click()
  await expect(panel).toBeVisible()
  await identityInspector.getByText('External dependency', { exact: true }).click()
  await expect(panel).toHaveCount(0)

  // Following the chain to the unassigned blocker shows its full details and open actions.
  await identityInspector.locator('[data-workmap-dependency-row="ext-nova-security"]').click()
  const reviewInspector = inspector.locator('[data-workmap-dependency-inspector="ext-nova-security"]')
  await expect(reviewInspector.locator('[data-dependency-owner-unassigned]')).toContainText('Unassigned')
  await expect(reviewInspector.locator('[data-workmap-dependency-source="dependency:init-identity"]')).toContainText(
    'Identity platform',
  )
  await expect(reviewInspector.locator('[data-workmap-dependency-description]')).toContainText(
    'Security review needed before launch.',
  )
  await expect(reviewInspector.locator('[data-workmap-dependency-priority="high"]')).toContainText('High')
  await expect(reviewInspector.locator('[data-workmap-dependency-blocked]')).toContainText('Waiting on security sign-off')
  await expect(reviewInspector.locator('[data-workmap-dependency-date="Target start"]')).toContainText('2026-11-01')
  await expect(reviewInspector.locator('[data-workmap-dependency-date="Target end"]')).toContainText('2026-11-30')
  await expect(reviewInspector.locator('[data-workmap-dependency-date="Due"]')).toContainText('2026-11-20')
  const reviewLink = reviewInspector.locator('[data-workmap-dependency-link="ext-nova-security"]')
  await expect(reviewLink).toHaveAttribute('href', 'https://example.com/security-review')
  await expect(reviewLink).toContainText('Security review doc')
  await expect(reviewInspector.locator('[data-workmap-open-dependency="ext-nova-security"]')).toContainText('Open dependency')

  // The blocker itself opens in the normal drawer, with its off-board notice, without leaving the map.
  await reviewInspector.locator('[data-workmap-open-dependency="ext-nova-security"]').click()
  panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel).toHaveAttribute('aria-label', 'Card details: Security review')
  await expect(panel.locator('[data-panel-offboard]')).toBeVisible()
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toHaveCount(0)
  await expect(reviewInspector).toBeVisible()

  // Searching by an external person lights the blocker and the local work waiting on it.
  const search = page.getByRole('searchbox', { name: 'Find a person or group' })
  await search.fill('Jonah')
  await expect(identity).toHaveAttribute('data-workmap-match', 'true')
  await expect(workmap.locator('[data-workmap-node="work"][data-workmap-work="init-signup-redesign"]')).toHaveAttribute(
    'data-workmap-match',
    'true',
  )
  await search.fill('Unassigned')
  await expect(review).toHaveAttribute('data-workmap-match', 'true')
  await search.fill('')

  // List shows each initiative's dependency chain beneath it.
  await workmap.getByRole('button', { name: 'List', exact: true }).click()
  const listDeps = workmap.locator('[data-workmap-list-dependencies="init-signup-redesign"]')
  await expect(listDeps).toContainText('Identity platform')
  await expect(listDeps).toContainText('Security review')
  await expect(listDeps).toContainText('Jonah Tran')
  await expect(listDeps).toContainText('Unassigned')
})

test('a Program Work map connects teams to the program’s own initiatives, never people', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/app?board=b-delivery&view=workmap')
  await expect(page.locator('[data-program-workmap]')).toBeVisible()
  await page.waitForFunction(() => {
    try {
      const raw = localStorage.getItem('kanbantoolkit-state-v3')
      if (!raw) return false
      return Boolean(JSON.parse(raw).state?.items?.some((item: { id: string }) => item.id === 'st-payment-retries'))
    } catch {
      return false
    }
  })
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as { state?: { links: Array<Record<string, unknown>> } }
    if (!parsed.state) return false
    // Atlas delivery waits on Nova's identity platform: a team-to-team dependency under Checkout.
    parsed.state.links.push({ id: 'lnk-program-cross', from: 'init-identity', to: 'st-payment-retries' })
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)
  await page.reload()

  const workmap = page.locator('[data-program-workmap]')
  await expect(page.getByRole('heading', { name: 'How teams connect to this program' })).toBeVisible()
  await expect(workmap.locator('[data-workmap-count="initiatives"]')).toContainText('2')
  await expect(workmap.locator('[data-workmap-count="teams"]')).toContainText('2')
  await expect(workmap.locator('[data-workmap-count="connections"]')).toContainText('3')
  await expect(workmap.locator('[data-workmap-node="initiative"]')).toHaveCount(2)
  await expect(workmap.locator('[data-workmap-node="team"]')).toHaveCount(2)
  await expect(workmap.locator('[data-workmap-node="person"]')).toHaveCount(0)
  await expect(workmap).not.toContainText('Maya Blake')
  await expect(workmap).not.toContainText('Jonah Tran')
  // Linked boards' own initiatives are not program initiatives on this map.
  await expect(workmap).not.toContainText('Signup redesign')
  await expect(workmap).not.toContainText('Lakehouse cutover')

  const atlas = workmap.locator('[data-workmap-node="team"][data-workmap-team="b-atlas"]')
  const nova = workmap.locator('[data-workmap-node="team"][data-workmap-team="b-nova"]')
  const checkout = workmap.locator('[data-workmap-node="initiative"][data-workmap-work="init-checkout"]')
  await expect(atlas).toContainText('Team Atlas')
  await expect(nova).toContainText('Team Nova')
  await expect(checkout).toContainText('Checkout & billing')
  await expect(workmap.locator('[data-program-workmap-edge="contribution:team:b-atlas->work:init-checkout"]')).toHaveCount(1)
  await expect(workmap.locator('[data-program-workmap-edge="contribution:team:b-nova->work:init-data"]')).toHaveCount(1)
  // Contribution lines stay plain; a single-direction dependency points at its target.
  await expect(workmap.locator('[data-workmap-edge-arrow^="contribution:"]')).toHaveCount(0)
  const dependencyEdge = workmap.locator(
    '[data-program-workmap-edge="dependency:team:b-atlas->team:b-nova:init-checkout"]',
  )
  await expect(dependencyEdge).toHaveCount(1)
  await expect(dependencyEdge).toHaveAttribute('data-program-workmap-edge-kind', 'dependency')
  await expect(dependencyEdge).toHaveClass(/stroke-rose-/)
  await expect(dependencyEdge).not.toHaveAttribute('stroke-dasharray')
  await expect(
    workmap.locator(
      '[data-workmap-edge-arrow="dependency:team:b-atlas->team:b-nova:init-checkout"][data-workmap-arrow-end="end"]',
    ),
  ).toHaveCount(1)
  await expect(
    workmap.locator(
      '[data-workmap-edge-arrow="dependency:team:b-atlas->team:b-nova:init-checkout"][data-workmap-arrow-end="start"]',
    ),
  ).toHaveCount(0)
  await expect(workmap.locator('[data-workmap-legend-arrow="contribution"]')).toHaveCount(0)
  await expect(workmap.locator('[data-workmap-legend-arrow="dependency"]')).toHaveCount(1)
  await expect(workmap.locator('[data-workmap-legend-line="dependency"]')).not.toHaveClass(/border-dashed/)
  const dependencyNode = workmap.locator('[data-workmap-node="dependency"]')
  await expect(dependencyNode).toHaveCount(1)
  await expect(dependencyNode).toContainText('Dependencies')

  // Selecting the program initiative lights the whole chain and names the teams delivering it.
  await checkout.click()
  const inspector = workmap.locator('[data-workmap-inspector]')
  const initiativeInspector = inspector.locator('[data-program-inspector="initiative"][data-program-inspector-initiative="init-checkout"]')
  await expect(initiativeInspector).toContainText('Checkout & billing')
  await expect(initiativeInspector.locator('[data-program-team-row="b-atlas"]')).toContainText('Team Atlas')
  const dependencyRow = initiativeInspector.locator('[data-program-dependency-row]').first()
  await expect(dependencyRow).toContainText('Team Atlas')
  await expect(dependencyRow).toContainText('Team Nova')
  await expect(dependencyRow).toHaveClass(/border-rose-/)
  await expect(atlas).not.toHaveAttribute('data-workmap-dim', 'true')
  await expect(nova).not.toHaveAttribute('data-workmap-dim', 'true')

  // A team dependency drills into the waiting and blocking work behind it.
  await dependencyRow.click()
  const dependencyInspector = inspector.locator('[data-program-inspector="dependency"]')
  await expect(dependencyInspector).toContainText('Team dependency')
  await expect(dependencyInspector).toContainText('Team Atlas')
  await expect(dependencyInspector).toContainText('Team Nova')
  await expect(dependencyInspector.locator('[data-program-dependency-initiative="init-checkout"]')).toContainText(
    'Checkout & billing',
  )
  await expect(dependencyInspector.locator('[data-program-dependency-source-item="st-payment-retries"]')).toContainText(
    'Payment retries on soft decline',
  )
  const waitingWork = dependencyInspector.locator('[data-program-dependency-source-item="st-payment-retries"]')
  const blockingWork = dependencyInspector.locator('[data-program-dependency-blocker-item="init-identity"]')
  await expect(blockingWork).toContainText('Identity platform')
  await waitingWork.click()
  const dependencyPanel = page.locator('[data-item-panel]')
  await expect(dependencyPanel).toBeVisible()
  await expect(dependencyPanel).toHaveAttribute('aria-label', 'Card details: Payment retries on soft decline')
  // Pressing another work item switches the open drawer instead of closing it first.
  await blockingWork.click()
  await expect(dependencyPanel).toBeVisible()
  await expect(dependencyPanel).toHaveAttribute('aria-label', 'Card details: Identity platform')
  await expect(dependencyPanel.locator('[data-panel-offboard]')).toBeVisible()
  // Pressing the same work item again dismisses the drawer.
  await blockingWork.click()
  await expect(dependencyPanel).toHaveCount(0)
  // Pressing elsewhere in the team-dependency sidebar dismisses the drawer too.
  await waitingWork.click()
  await expect(dependencyPanel).toBeVisible()
  await dependencyInspector.getByText('Team dependency', { exact: true }).click()
  await expect(dependencyPanel).toHaveCount(0)
  await expect(dependencyInspector).toBeVisible()

  // Pressing the empty canvas changes nothing on the way down; one click clears both panels.
  await waitingWork.click()
  await expect(dependencyPanel).toBeVisible()
  const canvas = workmap.locator('[data-workmap-canvas]')
  const canvasBox = (await canvas.boundingBox())!
  await page.mouse.move(canvasBox.x + 12, canvasBox.y + 12)
  await page.mouse.down()
  await expect(dependencyPanel).toBeVisible()
  await expect(dependencyInspector).toBeVisible()
  await page.mouse.up()
  await expect(dependencyPanel).toHaveCount(0)
  await expect(dependencyInspector).toHaveCount(0)

  // A team inspector names the program initiative it serves and the team dependency chain.
  await atlas.click()
  const teamInspector = inspector.locator('[data-program-inspector="team"][data-program-inspector-team="b-atlas"]')
  await expect(teamInspector).toContainText('Team Atlas')
  await expect(teamInspector.locator('[data-program-team-initiative-row="init-checkout"]')).toContainText('Checkout & billing')
  await expect(teamInspector.locator('[data-program-team-depends-on="b-nova"]')).toContainText('Team Nova')
  await nova.click()
  const novaInspector = inspector.locator('[data-program-inspector="team"][data-program-inspector-team="b-nova"]')
  await expect(novaInspector.locator('[data-program-team-waited-on-by="b-atlas"]')).toContainText('Team Atlas')

  // Search lights matching teams and their initiatives; List is the same team-level reading.
  const search = page.getByRole('searchbox', { name: 'Find a team or initiative' })
  await search.fill('Atlas')
  await expect(atlas).toHaveAttribute('data-workmap-match', 'true')
  await expect(checkout).toHaveAttribute('data-workmap-match', 'true')
  await search.fill('nothing matches this')
  await expect(workmap.locator('[data-workmap-no-match]')).toContainText('No program initiatives or teams match')
  await search.fill('')

  await workmap.getByRole('button', { name: 'List', exact: true }).click()
  const list = workmap.locator('[data-workmap-list]')
  await expect(list.locator('[data-program-workmap-list-initiative]')).toHaveCount(2)
  await expect(list).toContainText('Checkout & billing')
  await expect(list).toContainText('Data platform')
  await expect(list.locator('[data-program-workmap-list-team="b-atlas"]').first()).toContainText('Team Atlas')
  const listDependencies = list.locator('[data-program-workmap-list-dependencies="init-checkout"]')
  await expect(listDependencies).toContainText('Team Atlas')
  await expect(listDependencies).toContainText('Team Nova')
  await expect(list).not.toContainText('Maya Blake')
  await expect(list).not.toContainText('Signup redesign')

  // Opening the selected program initiative keeps the normal item drawer on the board.
  await list.locator('[data-program-workmap-list-open="init-checkout"]').click()
  const openInitiative = inspector.locator('[data-program-open-initiative="init-checkout"]')
  await expect(openInitiative).toBeVisible()
  await openInitiative.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel).toHaveAttribute('aria-label', 'Card details: Checkout & billing')
})

test('a Program team lists a repeated team dependency once with its count and all details', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/app?board=b-delivery&view=workmap')
  await page.waitForFunction(() => {
    try {
      const raw = localStorage.getItem('kanbantoolkit-state-v3')
      if (!raw) return false
      return Boolean(JSON.parse(raw).state?.items?.some((item: { id: string }) => item.id === 'st-pricing-cache'))
    } catch {
      return false
    }
  })
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: { links: Array<Record<string, unknown>>; edges: Array<Record<string, unknown>> }
    }
    if (!parsed.state) return false
    // Atlas work under two program initiatives waits on Nova's identity platform, so the same
    // team pair has two dependency edges.
    parsed.state.links.push(
      { id: 'lnk-team-dup-1', from: 'init-identity', to: 'st-payment-retries' },
      { id: 'lnk-team-dup-2', from: 'init-identity', to: 'st-pricing-cache' },
    )
    parsed.state.edges.push(
      { id: 'edge-team-dup-data-retries', from: 'init-data', to: 'st-payment-retries', kind: 'decomposition' },
      { id: 'edge-team-dup-data-cache', from: 'init-data', to: 'st-pricing-cache', kind: 'decomposition' },
    )
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)
  await page.reload()

  const workmap = page.locator('[data-program-workmap]')
  const inspector = workmap.locator('[data-workmap-inspector]')

  // The dependency sits as one clickable node on the red connection between the two teams.
  const dependencyNode = workmap.locator('[data-workmap-node="dependency"]')
  await expect(dependencyNode).toHaveCount(1)
  await expect(dependencyNode).toContainText('Dependencies')
  await expect(dependencyNode.locator('[data-program-workmap-dependency-count]')).toHaveText('2')
  await expect(dependencyNode).toHaveAttribute(
    'aria-label',
    'Team dependencies: Team Atlas and Team Nova, 2 dependencies',
  )

  // The node sits clear of the team and initiative cards around the connection.
  const nodeBox = (await dependencyNode.boundingBox())!
  for (const card of await workmap.locator('[data-workmap-node="team"], [data-workmap-node="initiative"]').all()) {
    const cardBox = await card.boundingBox()
    if (!cardBox) continue
    const separated =
      nodeBox.x + nodeBox.width <= cardBox.x ||
      cardBox.x + cardBox.width <= nodeBox.x ||
      nodeBox.y + nodeBox.height <= cardBox.y ||
      cardBox.y + cardBox.height <= nodeBox.y
    expect(separated).toBe(true)
  }

  await dependencyNode.click()
  const dependencyInspector = inspector.locator('[data-program-inspector="dependency"]')
  await expect(dependencyInspector.locator('[data-program-dependency-initiative]')).toHaveCount(2)
  await expect(dependencyInspector.locator('[data-program-dependency-source-item]')).toHaveCount(2)
  await expect(dependencyInspector.locator('[data-program-dependency-blocker-item="init-identity"]')).toBeVisible()

  await workmap.locator('[data-workmap-node="team"][data-workmap-team="b-atlas"]').click()
  const teamInspector = inspector.locator('[data-program-inspector="team"][data-program-inspector-team="b-atlas"]')
  const dependsOn = teamInspector.locator('[data-program-team-depends-on="b-nova"]')
  await expect(dependsOn).toHaveCount(1)
  await expect(dependsOn).toContainText('Depends on Team Nova')
  await expect(dependsOn).toHaveAttribute('data-program-dependency-count', '2')
  await expect(dependsOn.locator('[data-program-dependency-count-badge]')).toHaveText('2')

  // Opening that one row carries both program initiatives and all waiting / blocking work.
  await dependsOn.click()
  await expect(dependencyInspector.locator('[data-program-dependency-initiative]')).toHaveCount(2)
  await expect(dependencyInspector.locator('[data-program-dependency-initiative="init-checkout"]')).toContainText(
    'Checkout & billing',
  )
  await expect(dependencyInspector.locator('[data-program-dependency-initiative="init-data"]')).toContainText(
    'Data platform',
  )
  await expect(dependencyInspector.locator('[data-program-dependency-source-item]')).toHaveCount(2)
  await expect(dependencyInspector.locator('[data-program-dependency-source-item="st-payment-retries"]')).toBeVisible()
  await expect(dependencyInspector.locator('[data-program-dependency-source-item="st-pricing-cache"]')).toBeVisible()
  await expect(dependencyInspector.locator('[data-program-dependency-blocker-item="init-identity"]')).toHaveText(
    /Identity platform/,
  )

  // The reverse direction collapses to one counted row as well.
  await workmap.locator('[data-workmap-node="team"][data-workmap-team="b-nova"]').click()
  const novaInspector = inspector.locator('[data-program-inspector="team"][data-program-inspector-team="b-nova"]')
  const waitedOn = novaInspector.locator('[data-program-team-waited-on-by="b-atlas"]')
  await expect(waitedOn).toHaveCount(1)
  await expect(waitedOn).toHaveAttribute('data-program-dependency-count', '2')
  await expect(waitedOn.locator('[data-program-dependency-count-badge]')).toHaveText('2')
})

test('a dependency node groups dependencies in both directions into one pair and the inspector names each direction', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/app?board=b-delivery&view=workmap')
  await page.waitForFunction(() => {
    try {
      const raw = localStorage.getItem('kanbantoolkit-state-v3')
      if (!raw) return false
      return Boolean(JSON.parse(raw).state?.items?.some((item: { id: string }) => item.id === 'st-pricing-cache'))
    } catch {
      return false
    }
  })
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: { links: Array<Record<string, unknown>> }
    }
    if (!parsed.state) return false
    // Atlas waits on Nova's identity platform while Nova waits on Atlas' pricing cache.
    parsed.state.links.push(
      { id: 'lnk-both-1', from: 'init-identity', to: 'st-payment-retries' },
      { id: 'lnk-both-2', from: 'st-pricing-cache', to: 'st-lakehouse-ingest' },
    )
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)
  await page.reload()

  const workmap = page.locator('[data-program-workmap]')
  const inspector = workmap.locator('[data-workmap-inspector]')

  // Both directions share one node and one drawn connection; the node only says dependencies exist.
  const dependencyNode = workmap.locator('[data-workmap-node="dependency"]')
  await expect(dependencyNode).toHaveCount(1)
  await expect(dependencyNode).toContainText('Dependencies')
  await expect(dependencyNode).not.toContainText('Depends on')
  await expect(dependencyNode.locator('[data-program-workmap-dependency-count]')).toHaveText('2')
  await expect(dependencyNode).toHaveAttribute(
    'aria-label',
    'Team dependencies: Team Atlas and Team Nova, 2 dependencies',
  )
  const bothWaysEdge = workmap.locator('[data-program-workmap-edge-kind="dependency"]')
  await expect(bothWaysEdge).toHaveCount(1)
  const bothWaysEdgeId = await bothWaysEdge.getAttribute('data-program-workmap-edge')
  await expect(workmap.locator(`[data-workmap-edge-arrow="${bothWaysEdgeId}"]`)).toHaveCount(2)
  await expect(
    workmap.locator(`[data-workmap-edge-arrow="${bothWaysEdgeId}"][data-workmap-arrow-end="start"]`),
  ).toHaveCount(1)
  await expect(
    workmap.locator(`[data-workmap-edge-arrow="${bothWaysEdgeId}"][data-workmap-arrow-end="end"]`),
  ).toHaveCount(1)

  await dependencyNode.click()
  const dependencyInspector = inspector.locator('[data-program-inspector="dependency"]')
  await expect(dependencyInspector).toContainText('Team Atlas and Team Nova depend on each other')
  await expect(dependencyInspector).not.toContainText('Both ways')
  await expect(dependencyInspector).not.toContainText('2 dependencies')
  const directions = dependencyInspector.locator('[data-program-dependency-direction]')
  await expect(directions).toHaveCount(2)

  const atlasToNova = dependencyInspector.locator(
    '[data-program-dependency-direction="team:b-atlas->team:b-nova"]',
  )
  await expect(atlasToNova).toContainText('Team Atlas')
  await expect(atlasToNova).toContainText('Team Nova')
  await expect(atlasToNova).toContainText('Team Atlas depends on Team Nova')
  await expect(atlasToNova.locator('[data-program-dependency-initiative="init-checkout"]')).toContainText(
    'Checkout & billing',
  )
  await expect(atlasToNova.locator('[data-program-dependency-source-item="st-payment-retries"]')).toBeVisible()
  await expect(atlasToNova.locator('[data-program-dependency-blocker-item="init-identity"]')).toBeVisible()
  await expect(atlasToNova).toContainText('Waiting work (1)')
  await expect(atlasToNova).toContainText('Depends on (1)')
  await expect(atlasToNova).not.toContainText('Blocking work')

  const novaToAtlas = dependencyInspector.locator(
    '[data-program-dependency-direction="team:b-nova->team:b-atlas"]',
  )
  await expect(novaToAtlas).toContainText('Team Nova depends on Team Atlas')
  await expect(novaToAtlas.locator('[data-program-dependency-initiative="init-data"]')).toContainText(
    'Data platform',
  )
  await expect(novaToAtlas.locator('[data-program-dependency-source-item="st-lakehouse-ingest"]')).toBeVisible()
  await expect(novaToAtlas.locator('[data-program-dependency-blocker-item="st-pricing-cache"]')).toBeVisible()

  // The team inspector still names each direction separately, sharing the one pair selection.
  await workmap.locator('[data-workmap-node="team"][data-workmap-team="b-nova"]').click()
  const novaInspector = inspector.locator('[data-program-inspector="team"][data-program-inspector-team="b-nova"]')
  const dependsOn = novaInspector.locator('[data-program-team-depends-on="b-atlas"]')
  const waitedOn = novaInspector.locator('[data-program-team-waited-on-by="b-atlas"]')
  await expect(dependsOn).toHaveAttribute('data-program-dependency-count', '1')
  await expect(dependsOn).toContainText('Depends on Team Atlas')
  await expect(waitedOn).toHaveAttribute('data-program-dependency-count', '1')
  await expect(waitedOn).toContainText('Waited on by Team Atlas')
})

test('a Program dependency node counts unique item dependencies across nested program initiatives', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/app?board=b-lob&view=workmap')
  await page.waitForFunction(() => {
    try {
      const raw = localStorage.getItem('kanbantoolkit-state-v3')
      if (!raw) return false
      return Boolean(JSON.parse(raw).state?.items?.some((item: { id: string }) => item.id === 'st-enterprise-sso'))
    } catch {
      return false
    }
  })
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: { edges: Array<Record<string, unknown>>; links: Array<Record<string, unknown>> }
    }
    if (!parsed.state) return false
    // Both nested program initiatives hold the same work: Add SSO waits on Identity platform and
    // Define the identity contract, while Data quality guardrails waits on Add SSO.
    parsed.state.edges.push(
      { id: 'edge-add-sso-under-selfserve', from: 'init-selfserve', to: 'st-enterprise-sso', kind: 'decomposition' },
      { id: 'edge-data-quality-under-selfserve', from: 'init-selfserve', to: 'init-data-quality', kind: 'decomposition' },
    )
    parsed.state.links.push({ id: 'lnk-data-quality-add-sso', from: 'st-enterprise-sso', to: 'init-data-quality' })
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)
  await page.reload()

  const workmap = page.locator('[data-program-workmap]')
  const inspector = workmap.locator('[data-workmap-inspector]')
  const dependencyNode = workmap.locator('[data-workmap-node="dependency"]')
  await expect(dependencyNode).toHaveCount(1)
  await expect(dependencyNode).toContainText('Dependencies')
  await expect(dependencyNode.locator('[data-program-workmap-dependency-count]')).toHaveText('3')
  await expect(dependencyNode).toHaveAttribute(
    'aria-label',
    'Team dependencies: Team Atlas and Team Nova, 3 dependencies',
  )

  await dependencyNode.click()
  const dependencyInspector = inspector.locator('[data-program-inspector="dependency"]')
  await expect(dependencyInspector).toContainText('Team Atlas and Team Nova depend on each other')

  // Both nested initiatives still appear under each direction; the count is the three item links.
  const novaOnAtlas = dependencyInspector.locator(
    '[data-program-dependency-direction="team:b-nova->team:b-atlas"]',
  )
  await expect(novaOnAtlas.locator('[data-program-dependency-initiative]')).toHaveCount(2)
  await expect(novaOnAtlas.locator('[data-program-dependency-source-item="init-data-quality"]')).toBeVisible()
  await expect(novaOnAtlas.locator('[data-program-dependency-blocker-item="st-enterprise-sso"]')).toBeVisible()
  const atlasOnNova = dependencyInspector.locator(
    '[data-program-dependency-direction="team:b-atlas->team:b-nova"]',
  )
  await expect(atlasOnNova.locator('[data-program-dependency-initiative]')).toHaveCount(2)
  await expect(atlasOnNova.locator('[data-program-dependency-source-item="st-enterprise-sso"]')).toBeVisible()
  await expect(atlasOnNova.locator('[data-program-dependency-blocker-item]')).toHaveCount(2)

  // Team inspector rows report the same unique link counts, not initiative copies.
  await workmap.locator('[data-workmap-node="team"][data-workmap-team="b-nova"]').click()
  const novaInspector = inspector.locator('[data-program-inspector="team"][data-program-inspector-team="b-nova"]')
  await expect(novaInspector.locator('[data-program-team-depends-on="b-atlas"]')).toHaveAttribute(
    'data-program-dependency-count',
    '1',
  )
  await expect(novaInspector.locator('[data-program-team-waited-on-by="b-atlas"]')).toHaveAttribute(
    'data-program-dependency-count',
    '2',
  )
})

