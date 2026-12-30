import { expect, test } from '@playwright/test'
import { chooseBoardView, openBoard, openBoardViews } from './support'

/**
 * The Work map: a read-only reading of a team board's live initiatives and the people on their
 * work. Cards and discovery options are abstracted; people connect to an initiative directly or
 * through a card under it, and discovery contributors share one Discovery group.
 */

test('Work map sits between Flow and Archive on team boards only', async ({ page }) => {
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

  // Programmes and portfolios have no Work map, and a link asking for one stays on their board.
  for (const board of ['b-lob', 'b-strategy']) {
    await page.goto(`/app?board=${board}`)
    await expect(page.locator('[data-board-nav]')).toBeVisible()
    if ((await page.locator('[data-board-views-trigger]').count()) > 0) {
      const choices = await openBoardViews(page)
      await expect(choices.getByRole('menuitemradio', { name: /^Work map/ })).toHaveCount(0)
      await page.keyboard.press('Escape')
    }
    await page.goto(`/app?board=${board}&view=workmap`)
    await expect(page.locator('[data-workmap]')).toHaveCount(0)
    await expect(page).not.toHaveURL(/view=workmap/)
  }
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
