import AxeBuilder from '@axe-core/playwright'
import { chooseBoardAction } from './support'
import { expect, test, type Page } from '@playwright/test'

/**
 * An automated accessibility check over the views a person actually arrives at.
 *
 * It proves the borrowable part — names on controls, contrast, valid roles, one landmark per
 * thing — and it cannot prove the part that matters most (whether the app is usable). Those are
 * the keyboard and focus tests beside this file. What this adds is a floor in CI: a dialog with no
 * name, a control with no label, a heading order broken by a new panel, fails the build rather
 * than a person's screen reader.
 */

const SELF_HOSTED = 'http://localhost:4174'

/** The two impacts that are a barrier rather than a polish note. */
async function barriers(page: Page, { nestedInteractive = false } = {}) {
  const builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
  if (nestedInteractive) {
    /**
     * The lane tree: a `treeitem` is an interactive role, and a lane's item contains the cards,
     * their menus and their buttons — which this rule reads as an interactive element inside one.
     * The alternative is to abandon the tree and leave the nesting unsaid, which is worse for the
     * person the role exists for, so the exception is made here, by name, on the board only. The
     * lane's own label carries its full path ("Committed / Dev — 2 cards"), so the structure is
     * still said in words.
     */
    builder.disableRules(['nested-interactive'])
  }
  const { violations } = await builder.analyze()
  return violations
    .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
    .map(
      (violation) =>
        `${violation.id} (${violation.impact}): ${violation.help} — ${violation.nodes
          .slice(0, 4)
          .map((node) => node.target.join(' '))
          .join(' | ')}`,
    )
}

test('the board has no barrier a machine can find', async ({ page }) => {
  await page.goto('/app?board=b-atlas')
  await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible()
  // The app has one main landmark named by the visible board, and a top-level heading for a
  // screen reader's heading list.
  await expect(page.getByRole('main', { name: 'Team Atlas' })).toBeVisible()
  await expect(page.locator('h1')).toHaveText('Team Atlas')
  // One tree per cards flow; each names itself, so a reader is never told "lanes" twice.
  await expect(page.getByRole('tree', { name: /Cards lanes/ })).toBeVisible()
  await expect(page.getByRole('tree', { name: /Support lanes/ })).toBeVisible()
  // A card says what it is and how to open it, even though it is a group because it holds its
  // own controls.
  const card = page.locator('[data-workflow="cards"] [data-card-id]').first()
  await expect(card).toHaveAttribute('aria-roledescription', 'card')
  await expect(card).toHaveAttribute('aria-keyshortcuts', /Enter/)
  // The current view is a pressed state, not only a colour.
  await expect(page.getByRole('button', { name: 'Delivery', exact: true })).toHaveAttribute('aria-pressed', 'true')
  expect(await barriers(page, { nestedInteractive: true })).toEqual([])
})

test('the board has no barrier at Summary or Mini', async ({ page }) => {
  await page.goto('/app?board=b-atlas')
  await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible()
  await page.getByRole('radio', { name: 'Summary' }).click()
  expect(await barriers(page, { nestedInteractive: true })).toEqual([])
  await page.getByRole('radio', { name: 'Mini' }).click()
  expect(await barriers(page, { nestedInteractive: true })).toEqual([])
})

test('the board has no barrier with connections on', async ({ page }) => {
  await page.goto('/app?board=b-nova')
  await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible()
  await page.getByRole('button', { name: 'Connections', exact: true }).click()
  await expect(page.locator('[data-connection-link]').first()).toBeVisible()
  expect(await barriers(page, { nestedInteractive: true })).toEqual([])
})

test('board settings has no barrier a machine can find', async ({ page }) => {
  await page.goto('/app?board=b-atlas')
  await chooseBoardAction(page, 'Board settings')
  await expect(page.locator('[data-board-settings]')).toBeVisible()
  // The board sits behind the dialog, so its tree keeps the exception it has in every other scan.
  expect(await barriers(page, { nestedInteractive: true })).toEqual([])
})

test('the Flow view has no barrier a machine can find', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=flow')
  await expect(page.locator('[data-flow-view]')).toBeVisible()
  expect(await barriers(page)).toEqual([])
  await page.locator('[data-flow-section-tab="wip"]').click()
  await expect(page.locator('[data-aging-wip]')).toBeVisible()
  expect(await barriers(page)).toEqual([])
  await page.locator('[data-flow-section-tab="delivery"]').click()
  await expect(page.locator('[data-forecast]')).toBeVisible()
  expect(await barriers(page)).toEqual([])
})

test('the Program Flow overview has no barrier a machine can find', async ({ page }) => {
  await page.goto('/app?board=b-delivery&view=flow')
  await expect(page.locator('[data-program-flow-view]')).toBeVisible()
  await expect(page.locator('[data-board-views-trigger] [data-bar-label]')).toHaveText('Flow')
  expect(await barriers(page)).toEqual([])
})

test('the Planning view has no barrier a machine can find', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=planning')
  await expect(page.locator('[data-planning-view]')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Planning', exact: true })).toBeVisible()
  await expect(page.locator('[data-board-views-trigger] [data-bar-label]')).toHaveText('Planning')
  expect(await barriers(page)).toEqual([])
  await page.locator('[data-planning-section-tab="open"]').click()
  await expect(page.locator('[data-planning-section="open"]')).toBeVisible()
  expect(await barriers(page)).toEqual([])
  await page.locator('[data-planning-section-tab="history"]').click()
  await expect(page.locator('[data-planning-section="history"]')).toBeVisible()
  expect(await barriers(page)).toEqual([])
})

test('the Timeline view has no barrier a machine can find', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  // The blocks' people are images with the names for a name, and the scale is a named group.
  await expect(page.getByRole('group', { name: 'Timeline scale' })).toBeVisible()
  expect(await barriers(page)).toEqual([])
})

test('the Work map has no barrier a machine can find', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=workmap')
  const workmap = page.locator('[data-workmap]')
  await expect(workmap).toBeVisible()
  await expect(page.locator('[data-board-views-trigger] [data-bar-label]')).toHaveText('Work map')
  expect(await barriers(page)).toEqual([])

  // The list is the equivalent reading and has no barrier of its own.
  await workmap.getByRole('button', { name: 'List', exact: true }).click()
  await expect(workmap.locator('[data-workmap-list]')).toBeVisible()
  expect(await barriers(page)).toEqual([])
})

test('the Program Timeline has no barrier a machine can find', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  // The top-level initiatives are named, expandable rows, and a collapsed lane is still reachable.
  const toggle = page.locator('[data-timeline-group-toggle="init-revenue"]')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(toggle).toHaveAccessibleName('Collapse Recurring revenue engine')
  expect(await barriers(page)).toEqual([])
})

test('a card open in its panel has none either', async ({ page }) => {
  await page.goto('/app?board=b-atlas')
  await page.locator('[data-workflow="cards"] [data-card-id]').first().click()
  await expect(page.getByLabel('Title')).toBeVisible()
  // The drawer sits beside the board rather than taking it away, and says whose details it holds.
  await expect(page.getByRole('complementary', { name: /Card details:/ })).toBeVisible()
  // Its sections are a pressed group, so a screen reader can say which one is showing.
  await expect(page.getByRole('button', { name: 'Overview', exact: true })).toHaveAttribute('aria-pressed', 'true')
  expect(await barriers(page, { nestedInteractive: true })).toEqual([])
})

test('the board search has no barrier a machine can find', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=search&q=signup')
  await expect(page.locator('[data-board-search]')).toBeVisible()
  await expect(page.getByLabel('Search Team Atlas')).toHaveValue('signup')
  // The results are a real table, with a caption and column headings.
  await expect(page.getByRole('table', { name: /Search results for signup/ })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Type' })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Name' })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Item' })).toHaveCount(0)
  await expect(page.locator('[data-board-search-summary]')).toContainText('result')
  expect(await barriers(page, { nestedInteractive: true })).toEqual([])
})

test('the initiative hierarchy has no barrier a machine can find', async ({ page }) => {
  await page.goto('/app?board=b-atlas&item=init-billing')
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()

  await expect(panel.getByRole('heading', { name: 'Progress below' })).toBeVisible()
  await expect(panel.getByRole('heading', { name: 'Planned dates' })).toBeVisible()
  // The bar is decoration; the counts are in text. Progress below has no risk filter; the
  // whole direct child list follows.
  await expect(panel.locator('[data-hierarchy-progress]')).toContainText('0 of 4 done')
  await expect(panel.locator('[data-hierarchy-flag]')).toHaveCount(0)
  await expect(panel.locator('[data-hierarchy-child]')).toHaveCount(5)

  expect(await barriers(page, { nestedInteractive: true })).toEqual([])
})

test('the board activity drawer has no barrier a machine can find', async ({ page }) => {
  await page.goto('/app?board=b-atlas')
  await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible()
  await page.getByRole('button', { name: 'Activity', exact: true }).click()
  // The drawer sits beside the board and names the board it is about.
  await expect(page.getByRole('complementary', { name: 'Board activity: Team Atlas' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Activity', exact: true })).toHaveAttribute('aria-pressed', 'true')
  // The stream is grouped by day, so a reader can move between days rather than one flat list.
  await expect(page.locator('[data-board-activity]').getByRole('heading', { name: 'Today' })).toBeVisible()
  expect(await barriers(page, { nestedInteractive: true })).toEqual([])
})

test('the admin screen, signed in, has none', async ({ page }) => {
  // The instance's front door is the sign-in screen itself; there is no menu to open.
  await page.goto(`${SELF_HOSTED}/app`)
  await page.getByPlaceholder('you@example.com').fill('maya.blake@example.com')
  await page.getByRole('button', { name: 'Sign in as this address' }).click()
  await expect(page.getByRole('button', { name: /Maya Blake/ })).toBeVisible()

  await page.goto(`${SELF_HOSTED}/app?view=boards`)
  await page.getByRole('button', { name: /^Workspace settings/ }).click()
  await page.getByRole('tab', { name: 'People' }).click()
  await expect(page.getByRole('heading', { name: 'People' })).toBeVisible()
  expect(await barriers(page)).toEqual([])
})

test('motion stops when the system asks it to', async ({ page }) => {
  /** The longest transition running anywhere in the app, in milliseconds. */
  const longest = () =>
    page.evaluate(() =>
      Math.max(
        0,
        ...[...document.querySelectorAll('*')].flatMap((element) =>
          getComputedStyle(element)
            .transitionDuration.split(',')
            .map((part) => parseFloat(part) * (part.trim().endsWith('ms') ? 1 : 1000)),
        ),
      ),
    )

  await page.goto('/app?board=b-atlas')
  await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible()
  // The app animates: hovering a control moves it. If it did not, the check below would pass
  // without proving anything.
  expect(await longest()).toBeGreaterThan(10)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  // The stylesheet takes effect immediately, without a reload.
  expect(await longest()).toBeLessThan(5)
})
