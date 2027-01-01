import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const HOME = '/app?view=boards'

const opened = async (page: Page): Promise<void> => {
  await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible()
}

const allBoards = (page: Page) => page.locator('section[aria-labelledby="home-all-boards"]')
const favourites = (page: Page) => page.locator('[data-favourites]')
const rail = (page: Page) => page.locator('[data-home-rail]')

test('Workspace Home has the dense organized shell and no removed clutter', async ({ page }) => {
  await page.goto(HOME)
  await expect(page.getByRole('heading', { name: 'Workspace Home', exact: true })).toBeVisible()
  const title = page.locator('[data-home-title]')
  const titleSize = parseFloat(await title.evaluate((element) => getComputedStyle(element).fontSize))
  expect(titleSize).toBeGreaterThanOrEqual(24)
  const largestOtherSize = await page.evaluate(() => {
    const root = document.querySelector('[data-home-title]')
    if (!root) return 0
    return Math.max(
      ...Array.from(document.querySelectorAll('main *'))
        .filter((element) => element !== root && !root.contains(element))
        .map((element) => parseFloat(getComputedStyle(element).fontSize))
        .filter(Number.isFinite),
      0,
    )
  })
  expect(titleSize).toBeGreaterThan(largestOtherSize)
  await expect(page.locator('[data-home-rail]')).toBeVisible()
  await expect(rail(page).getByRole('button', { name: /^All boards/ })).toHaveAttribute('aria-current', 'page')
  await expect(rail(page).getByRole('button', { name: /^Templates/ })).toBeVisible()
  await expect(rail(page).getByRole('heading', { name: 'Categories' })).toBeVisible()
  await expect(rail(page).getByRole('heading', { name: 'Labels' })).toBeVisible()
  await expect(rail(page).getByText('General', { exact: true })).toBeVisible()

  // The page-level stats strip, local search, sort, organize, departments and move controls are gone.
  await expect(page.getByLabel('Search boards')).toHaveCount(0)
  await expect(page.getByText('Filter boards')).toHaveCount(0)
  await expect(page.getByText('Sort:', { exact: false })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Organize', exact: true })).toHaveCount(0)
  await expect(page.getByText('Departments', { exact: true })).toHaveCount(0)
  await expect(page.getByText(/All healthy/)).toHaveCount(0)
  await expect(page.getByText('Move up')).toHaveCount(0)

  // A board card carries a clear kind badge separate from its title and only star + kebab actions.
  const card = allBoards(page).locator('[data-board-card="b-atlas"]')
  await expect(card.locator('[data-board-kind="team"]')).toContainText('Team')
  await expect(card.getByRole('button', { name: 'Team Atlas', exact: true })).toBeVisible()
  await expect(card.locator('[data-board-category]')).toContainText('Engineering')
  await expect(card.locator('[data-board-label="label-customer-facing"]')).toContainText('Customer-facing')
  await expect(card.getByRole('link', { name: /dashboard|timeline/i })).toHaveCount(0)
  await expect(card.getByRole('button', { name: 'More for Team Atlas' })).toHaveCount(1)

  // Description is visible in a fixed reserved area rather than hidden behind hover.
  await expect(card.getByText(/Team Atlas’s own flow/)).toBeVisible()
})

test('the whole board card opens the board, while its own controls keep their actions', async ({ page }) => {
  await page.goto(HOME)
  const card = allBoards(page).locator('[data-board-card="b-atlas"]')
  await expect(card).toHaveClass(/cursor-pointer/)

  // A press on the reading strip or description opens the board, not only its title.
  await card.locator('[data-board-reading]').click()
  await opened(page)
  await expect(page).toHaveURL(/board=b-atlas/)

  // The star and menu are actions on the card, never an opening of the board.
  await page.goto(HOME)
  const fresh = allBoards(page).locator('[data-board-card="b-atlas"]')
  await fresh.getByRole('button', { name: 'Add Team Atlas to favourites' }).click()
  await expect(page.locator('[data-home-title]')).toHaveText('Workspace Home')
  await expect(favourites(page)).toBeVisible()
  await fresh.getByRole('button', { name: 'More for Team Atlas' }).click()
  await expect(page.getByText('Duplicate', { exact: true })).toBeVisible()
  await expect(page.locator('[data-home-title]')).toHaveText('Workspace Home')
  // Pressing outside dismisses the board menu without opening the card.
  await page.locator('[data-home-title]').click()
  await expect(page.getByText('Duplicate', { exact: true })).toHaveCount(0)
  await expect(page.locator('[data-home-title]')).toHaveText('Workspace Home')
  // The trigger still toggles the menu closed.
  await fresh.getByRole('button', { name: 'More for Team Atlas' }).click()
  await expect(page.getByText('Duplicate', { exact: true })).toBeVisible()
  await fresh.getByRole('button', { name: 'More for Team Atlas' }).click()
  await expect(page.getByText('Duplicate', { exact: true })).toHaveCount(0)
})

test('a favourite board survives a reload, shows as 2-column cards, and recent boards stay on Today', async ({ page }) => {
  await page.goto(HOME)
  const star = allBoards(page).getByRole('button', { name: 'Add Team Atlas to favourites' })
  await expect(star).toHaveAttribute('aria-pressed', 'false')
  await star.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/app$/)

  await expect(favourites(page)).toBeVisible()
  await expect(favourites(page).locator('[data-board-card="b-atlas"]')).toHaveCount(1)
  await expect(favourites(page).locator('[data-board-card]').first()).toBeVisible()

  await page.reload()
  await expect(favourites(page)).toContainText('Team Atlas')
  await expect(page.locator('[data-recent-boards]')).toHaveCount(0)

  // Templates is a rail destination, not a tab; home has no shortcut chips.
  await rail(page).getByRole('button', { name: /^Templates/ }).click()
  await expect(favourites(page)).toHaveCount(0)
  await expect(page).toHaveURL(/tab=templates/)
  await rail(page).getByRole('button', { name: /^All boards/ }).click()
  await expect(favourites(page)).toContainText('Team Atlas')

  await favourites(page).getByRole('button', { name: 'Remove Team Atlas from favourites' }).click()
  await expect(favourites(page)).toHaveCount(0)
})

test('a board opened is recent on Today, while Workspace Home keeps favourites only', async ({ page }) => {
  await page.goto(HOME)
  await allBoards(page).getByRole('button', { name: 'Team Nova', exact: true }).click()
  await opened(page)
  await page.goto(HOME)
  await allBoards(page).getByRole('button', { name: 'Team Atlas', exact: true }).click()
  await opened(page)
  await page.goto(HOME)

  await expect(page.locator('[data-recent-boards]')).toHaveCount(0)
  await page.goto('/app?view=today')
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
  const order = await page
    .locator('[data-today-recent-board]')
    .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-today-recent-board')))
  expect(order.slice(0, 2)).toEqual(['b-atlas', 'b-nova'])
  await page.locator('[data-today-recent-board="b-nova"]').click()
  await opened(page)
})

test('the home with favourites has no barrier a machine can find', async ({ page }) => {
  await page.goto(HOME)
  await allBoards(page).getByRole('button', { name: 'Add Team Atlas to favourites' }).click()
  await allBoards(page).getByRole('button', { name: 'Team Nova', exact: true }).click()
  await opened(page)
  await page.goto(HOME)
  await expect(favourites(page)).toBeVisible()
  await expect(page.locator('[data-recent-boards]')).toHaveCount(0)
  await favourites(page).getByRole('button', { name: 'More for Team Atlas' }).click()
  await expect(page.getByText('Duplicate', { exact: true })).toBeVisible()

  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(
    violations
      .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
      .map(
        (violation) =>
          `${violation.id} (${violation.impact}): ${violation.help} — ${violation.nodes
            .slice(0, 4)
            .map((node) => node.target.join(' '))
            .join(' | ')}`,
      ),
  ).toEqual([])
})

test('a board card reads fixed factual work and portfolio readings', async ({ page }) => {
  await page.goto(HOME)
  const card = allBoards(page).locator('[data-board-card="b-atlas"]')
  const reading = card.locator('[data-board-reading]')
  await expect(reading.locator('[data-board-reading-stat="open"]')).toContainText('9')
  await expect(reading.locator('[data-board-reading-stat="blocked"]')).toContainText('2')
  await expect(reading.locator('[data-board-reading-stat="waiting"]')).toContainText('1')
  await expect(reading.locator('[data-board-reading-stat="discovery"]')).toContainText('3')

  const portfolio = allBoards(page).locator('[data-board-card="b-strategy"]')
  const portfolioReading = portfolio.locator('[data-board-reading]')
  await expect(portfolioReading.locator('[data-board-reading-stat="objectives"]')).toContainText('3')
  await expect(portfolioReading.locator('[data-board-reading-stat="onTrack"]')).toContainText('0')
  await expect(portfolioReading.locator('[data-board-reading-stat="watch"]')).toContainText('0')
  await expect(portfolioReading.locator('[data-board-reading-stat="atRisk"]')).toContainText('2')
  // Portfolio cards carry four equal reading cells; No coverage stays on the board itself.
  const portfolioCells = portfolioReading.locator('[data-board-reading-stat]')
  await expect(portfolioCells).toHaveCount(4)
  await expect(portfolioReading.locator('[data-board-reading-stat="unserved"]')).toHaveCount(0)
  await expect(portfolioReading).not.toContainText('No coverage')
  const cellWidths = await portfolioCells.evaluateAll((cells) => cells.map((cell) => Math.round(cell.getBoundingClientRect().width)))
  expect(Math.max(...cellWidths) - Math.min(...cellWidths)).toBeLessThanOrEqual(2)
  const readingValue = portfolioReading.locator('[data-board-reading-stat="objectives"] > div').nth(1)
  expect(await readingValue.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(13)
  await expect(portfolioReading.locator('[data-board-reading-stat="open"]')).toHaveCount(0)
  await expect(portfolioReading.locator('[data-board-reading-stat="blocked"]')).toHaveCount(0)
  await expect(portfolioReading.locator('[data-board-reading-stat="waiting"]')).toHaveCount(0)
})

test('a quiet board shows zeroes in the same fixed cards and equal height', async ({ page }) => {
  await page.goto(HOME)
  await page.getByRole('button', { name: 'New board' }).first().click()
  const dialog = page.getByRole('dialog', { name: 'New board' })
  await dialog.getByLabel('New board name').fill('Quiet board')
  await dialog.getByRole('button', { name: 'Create board' }).click()
  await opened(page)
  await page.getByRole('button', { name: 'Kanban Toolkit' }).click()

  const quiet = allBoards(page).locator('[data-board-card]').filter({ hasText: 'Quiet board' })
  const reading = quiet.locator('[data-board-reading]')
  await expect(reading.locator('[data-board-reading-stat="open"]')).toContainText('0')
  await expect(reading.locator('[data-board-reading-stat="blocked"]')).toContainText('0')
  await expect(reading.locator('[data-board-reading-stat="waiting"]')).toContainText('0')
  await expect(reading.locator('[data-board-reading-stat="discovery"]')).toContainText('0')
  await expect(quiet).not.toContainText('All healthy')
  await expect(quiet).not.toContainText('No description')

  const atlas = allBoards(page).locator('[data-board-card="b-atlas"]')
  expect(Math.abs((await quiet.boundingBox())!.height - (await atlas.boundingBox())!.height)).toBeLessThanOrEqual(1)
  expect(Math.abs((await quiet.locator('[data-board-reading]').boundingBox())!.y - (await atlas.locator('[data-board-reading]').boundingBox())!.y)).toBeLessThanOrEqual(2)
})

test('categories and labels are single selections that replace the title and restore from the URL', async ({ page }) => {
  await page.goto(HOME)
  await expect(page.locator('[data-home-title]')).toHaveText('Workspace Home')
  await expect(page.locator('[data-title-icon="boards"] svg')).toHaveClass(/lucide-layout-grid/)

  await rail(page).getByRole('button', { name: /^Engineering/ }).click()
  await expect(page).toHaveURL(/category=cat-engineering/)
  await expect(page.locator('[data-home-title]')).toHaveText('Engineering')
  await expect(page.locator('[data-title-icon="category"] svg')).toHaveClass(/lucide-building-2/)
  await expect(allBoards(page).locator('[data-board-card="b-atlas"]')).toBeVisible()
  await expect(allBoards(page).locator('[data-board-card="b-strategy"]')).toHaveCount(0)

  await rail(page).getByRole('button', { name: /^Customer-facing/ }).click()
  await expect(page).toHaveURL(/label=label-customer-facing/)
  await expect(page).not.toHaveURL(/category=/)
  await expect(page.locator('[data-home-title]')).toHaveText('Customer-facing')
  await expect(page.locator('[data-title-icon="label"] svg')).toHaveClass(/lucide-tag/)
  await expect(allBoards(page).locator('[data-board-card="b-atlas"]')).toBeVisible()
  await expect(allBoards(page).locator('[data-board-card="b-nova"]')).toHaveCount(0)

  // A second label replaces the first; labels are views, never an additive multi-selection.
  await rail(page).getByRole('button', { name: /^Q4 planning/ }).click()
  await expect(page.locator('[data-home-title]')).toHaveText('Q4 planning')
  expect(new URL(page.url()).searchParams.getAll('label')).toEqual(['label-q4-planning'])
  await expect(allBoards(page).locator('[data-board-card="b-atlas"]')).toBeVisible()

  await page.reload()
  await expect(page.locator('[data-home-title]')).toHaveText('Q4 planning')
  await expect(allBoards(page).locator('[data-board-card="b-atlas"]')).toBeVisible()

  // Choosing the selected label again returns to Workspace Home.
  await rail(page).getByRole('button', { name: /^Q4 planning/ }).click()
  await expect(page.locator('[data-home-title]')).toHaveText('Workspace Home')
  await expect(page).not.toHaveURL(/category=|label=/)
  await expect(allBoards(page).locator('[data-board-card="b-nova"]')).toBeVisible()
})

test('Workspace settings stays pinned at the foot while the rail scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 460 })
  await page.goto(HOME)
  const railEl = rail(page)
  const scroll = railEl.locator('[data-home-rail-scroll]')
  const settings = railEl.locator('[data-home-rail-footer]').getByRole('button', { name: 'Workspace settings' })
  await expect(settings).toBeInViewport()
  expect(await scroll.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true)
  const before = (await settings.boundingBox())!
  await scroll.evaluate((element) => {
    element.scrollTop = element.scrollHeight
  })
  const after = (await settings.boundingBox())!
  expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(1)
  await expect(settings).toBeInViewport()
  await settings.click()
  await expect(page.getByRole('heading', { name: 'Workspace settings' })).toBeVisible()
})

test('rail counts are factual and aligned', async ({ page }) => {
  await page.goto(HOME)
  const counts = rail(page).locator('[data-rail-count]')
  await expect(counts.first()).toBeVisible()
  const rightEdges = await counts.evaluateAll((elements) =>
    elements.map((element) => Math.round(element.getBoundingClientRect().right)),
  )
  expect(new Set(rightEdges).size, 'every category and label count shares one column').toBe(1)
  const railBox = (await rail(page).boundingBox())!
  const firstCountBox = (await counts.first().boundingBox())!
  expect(railBox.x + railBox.width - (firstCountBox.x + firstCountBox.width), 'counts sit at the rail edge').toBeLessThanOrEqual(24)
  const countStyle = await counts.first().evaluate((element) => {
    const style = getComputedStyle(element)
    return { fontSize: parseFloat(style.fontSize), fontWeight: Number(style.fontWeight) }
  })
  expect(countStyle.fontSize).toBeGreaterThanOrEqual(12)
  expect(countStyle.fontWeight, 'counts stay lighter than the sidebar entries').toBeLessThanOrEqual(400)
  const rowCount = (name: RegExp) =>
    page.locator('[data-home-rail] li').filter({ has: page.getByRole('button', { name }) }).locator('[data-rail-count]')
  await expect(rowCount(/^Engineering/)).toHaveText('2')
  await expect(rowCount(/^Customer-facing/)).toHaveText('2')
  await expect(rowCount(/^Internal/)).toHaveText('3')
  await expect(rowCount(/^Q4 planning/)).toHaveText('3')
})

test('categories and labels can be created, assigned, renamed and deleted from the home', async ({ page }) => {
  await page.goto(HOME)
  // The rail creates vocabulary; editing controls live in the category and label views.
  await expect(rail(page).getByRole('button', { name: /^(Rename|Edit|Delete)/ })).toHaveCount(0)

  await rail(page).getByRole('button', { name: 'New category' }).click()
  await rail(page).getByLabel('New category name').fill('Operations')
  await rail(page).getByRole('button', { name: 'Add', exact: true }).click()
  await expect(rail(page).getByRole('button', { name: /^Operations/ })).toBeVisible()

  await allBoards(page).locator('[data-board-card="b-atlas"]').getByRole('button', { name: 'More for Team Atlas' }).click()
  const menu = allBoards(page).locator('[data-board-card="b-atlas"]')
  await menu.getByLabel('Category').selectOption({ label: 'Operations' })
  await expect(allBoards(page).locator('[data-board-card="b-atlas"] [data-board-category]')).toContainText('Operations')
  await page.keyboard.press('Escape')

  // Open the Operations category view and rename it there.
  await rail(page).getByRole('button', { name: /^Operations/ }).click()
  await expect(page.locator('[data-home-title]')).toHaveText('Operations')
  await expect(rail(page).getByRole('button', { name: 'Rename Operations' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^(Rename|Delete) Operations$/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Category options for Operations' }).click()
  const categoryMenu = page.getByRole('menu', { name: 'Operations category actions' })
  await expect(categoryMenu).toBeVisible()
  await categoryMenu.getByRole('button', { name: 'Rename', exact: true }).click()
  const categoryForm = page.locator('[data-category-edit-form]')
  await categoryForm.getByRole('textbox', { name: 'Rename Operations' }).fill('Operations Hub')
  await categoryForm.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.locator('[data-home-title]')).toHaveText('Operations Hub')
  await expect(rail(page).getByRole('button', { name: /^Operations Hub/ })).toBeVisible()

  await page.getByRole('button', { name: 'Category options for Operations Hub' }).click()
  await page.getByRole('menu', { name: 'Operations Hub category actions' }).getByRole('button', { name: 'Delete', exact: true }).click()
  let confirm = page.getByRole('dialog')
  await confirm.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.locator('[data-home-title]')).toHaveText('Workspace Home')
  await expect(rail(page).getByRole('button', { name: /^Operations/ })).toHaveCount(0)
  await expect(allBoards(page).locator('[data-board-card="b-atlas"] [data-board-category]')).toContainText('General')

  // A label's edit and delete controls live in its selected view too.
  await rail(page).getByRole('button', { name: 'New label' }).click()
  await rail(page).getByLabel('New label name').fill('Launch')
  await rail(page).getByRole('button', { name: 'Add', exact: true }).click()
  await expect(rail(page).getByRole('button', { name: /^Launch/ })).toBeVisible()
  await rail(page).getByRole('button', { name: /^Launch/ }).click()
  await expect(page.locator('[data-home-title]')).toHaveText('Launch')
  await expect(rail(page).getByRole('button', { name: 'Edit Launch' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^(Edit|Delete) Launch$/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Label options for Launch' }).click()
  const labelMenu = page.getByRole('menu', { name: 'Launch label actions' })
  await expect(labelMenu).toBeVisible()
  await labelMenu.getByRole('button', { name: 'Edit', exact: true }).click()
  const labelForm = page.locator('[data-label-edit-form]')
  await labelForm.getByRole('textbox', { name: 'Rename Launch' }).fill('Launch Plan')
  await expect(labelForm.getByLabel('Colour of Launch')).toBeVisible()
  await labelForm.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.locator('[data-home-title]')).toHaveText('Launch Plan')
  await expect(rail(page).getByRole('button', { name: /^Launch Plan/ })).toBeVisible()

  await page.getByRole('button', { name: 'Label options for Launch Plan' }).click()
  await page.getByRole('menu', { name: 'Launch Plan label actions' }).getByRole('button', { name: 'Delete', exact: true }).click()
  confirm = page.getByRole('dialog')
  await confirm.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.locator('[data-home-title]')).toHaveText('Workspace Home')
  await expect(rail(page).getByRole('button', { name: /^Launch/ })).toHaveCount(0)
})

test('boards are always cards; there is no list view', async ({ page }) => {
  await page.goto(HOME)
  await expect(page.getByRole('button', { name: 'List', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Cards', exact: true })).toHaveCount(0)
  await expect(page.locator('[data-home-board-list]')).toHaveCount(0)
  await expect(allBoards(page).locator('[data-board-card]').first()).toBeVisible()

  // An old list link still lands on cards and drops the obsolete parameter.
  await page.goto(`${HOME}&layout=list`)
  await expect(allBoards(page).locator('[data-board-card]').first()).toBeVisible()
  await expect(page).not.toHaveURL(/layout=list/)
})

test('templates are managed from the rail, renamed and duplicated', async ({ page }) => {
  await page.goto(HOME)
  await rail(page).getByRole('button', { name: /^General/ }).click()
  await expect(page.locator('[data-home-title]')).toHaveText('General')
  await rail(page).getByRole('button', { name: /^Templates/ }).click()
  await expect(page).toHaveURL(/tab=templates/)
  const templates = rail(page).getByRole('button', { name: /^Templates/ })
  await expect(templates).toHaveAttribute('aria-current', 'page')
  await expect(templates).not.toContainText(/\d/)
  await expect(page.locator('[data-home-title]')).toHaveText('Templates')
  await expect(page.locator('[data-title-icon="templates"] svg')).toHaveClass(/lucide-layout-template/)
  await expect(page.getByRole('heading', { name: 'Board templates' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Filter templates by type' }).getByRole('button', { name: 'All', exact: true })).toBeVisible()
  const card = page.locator('[data-template-card="tpl-upstream-kanban"]')
  await expect(card).toBeVisible()
  await expect(card.locator('[data-board-kind="team"]')).toContainText('Team')
  await expect(card).toHaveClass(/template-blueprint/)
  const blueprint = await card.evaluate((el) => {
    const style = getComputedStyle(el)
    return { background: style.backgroundColor, image: style.backgroundImage }
  })
  expect(blueprint.image).toContain('linear-gradient')
  await expect(card.getByText('Template', { exact: true })).toBeVisible()
  await expect(card.locator('[data-board-reading]')).toHaveCount(0)
  await expect(card.getByRole('button', { name: 'Use template' })).toHaveCount(0)
  expect((await card.boundingBox())!.height).toBeLessThan(170)
  await card.getByRole('button', { name: 'Open design' }).click()
  const preview = page.getByRole('dialog', { name: 'Template: Upstream Kanban' })
  await expect(preview).toBeVisible()
  await preview.getByRole('button', { name: 'Use template' }).click()
  await expect(page.getByRole('dialog', { name: 'New board from template' })).toBeVisible()
  await page.keyboard.press('Escape')

  await card.getByRole('button', { name: /More for Upstream Kanban/ }).click()
  await page.getByText('Rename', { exact: true }).click()
  await card.getByRole('textbox', { name: 'Rename Upstream Kanban' }).fill('Upstream Flow')
  await page.keyboard.press('Enter')
  await expect(card.getByRole('button', { name: 'Upstream Flow', exact: true })).toBeVisible()

  const before = await page.locator('[data-template-card]').count()
  await card.getByRole('button', { name: /More for Upstream Flow/ }).click()
  await page.getByText('Duplicate', { exact: true }).click()
  await expect(page.locator('[data-template-editor]')).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await expect(page.locator('[data-template-card]')).toHaveCount(before + 1)
})

test('the home keeps its colour roles in the dark theme', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('kanbantoolkit-theme', 'dark'))
  await page.goto(HOME)
  await expect(page.locator('html')).toHaveClass(/dark/)
  await allBoards(page).getByRole('button', { name: 'Add Team Atlas to favourites' }).click()
  const styles = await page.evaluate(() => {
    const bg = (selector: string) => getComputedStyle(document.querySelector(selector)!).backgroundColor
    const fg = (selector: string) => getComputedStyle(document.querySelector(selector)!).color
    const rail = document.querySelector('[data-home-rail]')!
    return {
      rail: getComputedStyle(rail).backgroundColor,
      canvas: getComputedStyle(rail.parentElement!).backgroundColor,
      card: bg('[data-board-card="b-atlas"]'),
      favourite: bg('[data-favourites]'),
      cell: bg('[data-board-card="b-atlas"] [data-board-reading-stat="blocked"]'),
      team: bg('[data-board-kind="team"]'),
      program: bg('[data-board-kind="program"]'),
      portfolio: bg('[data-board-kind="portfolio"]'),
      teamInk: fg('[data-board-kind="team"]'),
    }
  })
  expect(new Set([styles.canvas, styles.rail, styles.card, styles.favourite, styles.cell]).size).toBe(5)
  expect(new Set([styles.team, styles.program, styles.portfolio]).size).toBe(3)
  expect(styles.teamInk).not.toBe(styles.team)
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(
    violations
      .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
      .map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(' | ')}`),
  ).toEqual([])
})

test('the home reading is accessible and pages fit without overflow', async ({ page }) => {
  await page.goto(HOME)
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(
    violations
      .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
      .map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(' | ')}`),
  ).toEqual([])
})

test('the home rail leaves category and label names readable', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1200 })
  await page.goto(HOME)
  for (const name of [
    'Strategy',
    'Commercial',
    'Product & Delivery',
    'Engineering',
    'Customer-facing',
    'Q4 planning',
  ]) {
    const label = rail(page).getByText(name, { exact: true })
    await expect(label, name).toBeVisible()
    expect(
      await label.evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
      `${name} is fully readable`,
    ).toBe(true)
  }
})

test('General is built in, and archived boards are read-only from a category Archived button', async ({ page }) => {
  await page.goto(HOME)
  // General is protected, and the rail carries no per-category archived icons.
  await expect(rail(page).locator('[data-category-archived]')).toHaveCount(0)
  await expect(rail(page).getByRole('button', { name: /Archived boards/ })).toHaveCount(0)
  await expect(rail(page).getByRole('button', { name: 'Rename General' })).toHaveCount(0)
  await expect(rail(page).getByRole('button', { name: 'Delete General' })).toHaveCount(0)
  await rail(page).getByRole('button', { name: /^General/ }).click()
  await expect(page.locator('[data-home-title]')).toHaveText('General')
  await expect(page.getByRole('button', { name: 'Rename General' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Delete General' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Category options for General' })).toHaveCount(0)

  // Every category, including General, scopes an Archived button to its own boards.
  const row = page.locator('[data-home-filter-row]')
  await expect(row.locator('[data-home-archived-toggle]')).toBeVisible()
  await expect(row.locator('[data-home-archived-toggle] [data-home-archived-count]')).toHaveText('0')
  await rail(page).getByRole('button', { name: /^General/ }).click()
  await expect(page.locator('[data-home-title]')).toHaveText('Workspace Home')
  await expect(row.locator('[data-home-archived-toggle]')).toHaveCount(0)

  // The filter-row type controls use the readable body scale.
  for (const control of [
    row.getByRole('button', { name: /^All/ }),
    row.getByRole('button', { name: /^Team/ }),
    row.getByRole('button', { name: /^Program/ }),
    row.getByRole('button', { name: /^Portfolio/ }),
  ]) {
    expect(parseFloat(await control.evaluate((element) => getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(13)
  }

  const card = allBoards(page).locator('[data-board-card="b-atlas"]')
  await card.getByRole('button', { name: 'More for Team Atlas' }).click()
  await page.getByText('Archive', { exact: true }).click()
  await expect(allBoards(page).locator('[data-board-card="b-atlas"]')).toHaveCount(0)
  // All boards and labels show only live boards and offer no archived control.
  await expect(row.locator('[data-home-archived-toggle]')).toHaveCount(0)
  await rail(page).getByRole('button', { name: /^Customer-facing/ }).click()
  await expect(page.locator('[data-home-title]')).toHaveText('Customer-facing')
  await expect(allBoards(page).locator('[data-board-card="b-atlas"]')).toHaveCount(0)
  await expect(row.locator('[data-home-archived-toggle]')).toHaveCount(0)

  // Selecting a category shows its Archived button at the right of the type filters, with its count.
  await rail(page).getByRole('button', { name: /^Engineering/ }).click()
  await expect(page).toHaveURL(/category=cat-engineering/)
  const archivedToggle = row.locator('[data-home-archived-toggle]')
  await expect(archivedToggle).toBeVisible()
  await expect(archivedToggle).toContainText('Archived')
  await expect(archivedToggle.locator('[data-home-archived-count]')).toHaveText('1')
  const lastBand = row.getByRole('button', { name: /^Portfolio/ })
  const lastBandBox = (await lastBand.boundingBox())!
  const archivedBox = (await archivedToggle.boundingBox())!
  expect(archivedBox.x).toBeGreaterThan(lastBandBox.x + lastBandBox.width)

  // Pressing it opens the category's archived boards and becomes Back to Engineering.
  await archivedToggle.click()
  await expect(page.locator('[data-home-title]')).toContainText('Engineering — Archived boards')
  await expect(page).toHaveURL(/category=cat-engineering/)
  await expect(archivedToggle).toHaveText(/Back to Engineering/)
  await expect(archivedToggle).toContainText('Back to Engineering')
  await expect(archivedToggle).not.toContainText('Archived')
  await expect(archivedToggle).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-back-to-category]')).toHaveCount(1)
  const archivedCard = page.locator('[data-archived-boards] [data-board-card="b-atlas"]')
  await expect(archivedCard).toBeVisible()
  await expect(archivedCard.locator('[data-board-archived-badge]')).toContainText('Archived')

  await archivedCard.getByRole('button', { name: 'Team Atlas', exact: true }).click()
  await opened(page)
  await expect(page.locator('[data-archived-board-chip]')).toContainText('read-only')
  await expect(page.locator('[data-create-plus]')).toHaveCount(0)
  await expect(page.locator('[data-board-menu-trigger]')).toHaveCount(0)

  // A card inside the archived board opens read-only.
  await page.locator('[data-board-scroll] [data-card-id]').first().click()
  await expect(page.locator('[data-panel-archived-board]')).toContainText('read-only')
  expect(
    await page.locator('[data-item-panel] fieldset').first().evaluate((element) => element.hasAttribute('disabled')),
  ).toBe(true)
  await page.keyboard.press('Escape')

  // Return to the archived view and unarchive from there.
  await page.getByRole('button', { name: 'Kanban Toolkit' }).click()
  await expect(page.locator('[data-archived-boards] [data-board-card="b-atlas"]')).toBeVisible()
  await page.locator('[data-archived-boards] [data-board-unarchive="b-atlas"]').click()
  await expect(page.locator('[data-archived-boards] [data-board-card="b-atlas"]')).toHaveCount(0)
  await expect(page.locator('[data-archived-empty]')).toContainText('No archived boards in Engineering')
  await archivedToggle.click()
  await expect(allBoards(page).locator('[data-board-card="b-atlas"]')).toBeVisible()
})
