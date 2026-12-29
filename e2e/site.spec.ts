import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

/**
 * The site at the root and the app under `/app` (task 151).
 *
 * What is asserted here is what a *host* does, not what the build contains: `scripts/check-site.mjs`
 * owns the HTML, the heads, the budget and the sitemap. This is the served behaviour — a page a
 * crawler can read with no JavaScript, a legacy link that still lands, an unknown path that answers
 * 404 with a 404, and nothing fetched from another origin.
 */

const SELF_HOSTED = 'http://localhost:4174'

test('the front page is the site, and it is readable with no JavaScript at all', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  try {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('The open-source Kanban board that connects team work to OKRs')
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
    await expect(page.getByRole('contentinfo')).toBeVisible()
    await expect(page.locator('main').getByRole('link', { name: 'Open the demo', exact: true }).first()).toBeVisible()
    // The seven pictures the page is about (Team board, Work map, Discovery, Portfolio and the side
    // drawer in the showcase, plus the program and portfolio levels in the carousel) and the three
    // levels of work it describes.
    await expect(page.locator('main img')).toHaveCount(7)
    await expect(page.getByText('Team board', { exact: true })).toBeVisible()
    await expect(page.getByText('Work map', { exact: true })).toBeVisible()
    await expect(page.getByText('Discovery', { exact: true })).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Team, program and portfolio boards in one workspace.' }),
    ).toBeVisible()
    // The price is said plainly, and there is no FAQ section to open.
    await expect(page.getByText('Completely free.', { exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Straightforward answers' })).toHaveCount(0)
    // The two things a visitor can do, and where the documentation is.
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Features' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Install' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Docs' })).toBeVisible()
    // Nothing on the page sells anything (task 164).
    await expect(page.getByRole('link', { name: 'Pricing' })).toHaveCount(0)
    // The licence is decided and named where a person looks for it (task 165).
    await expect(page.getByRole('contentinfo').getByRole('link', { name: 'AGPL-3.0', exact: true }).first()).toBeVisible()
  } finally {
    await context.close()
  }
})

test('the Features page covers the whole product, not only the newest views', async ({ page }) => {
  await page.goto('/product/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Features')
  for (const name of [
    'Automatic roll-ups',
    'Flows shaped around your team',
    'Discovery before delivery',
    'Four levels of detail, one board',
    'See how work is connected',
    'Details first, warnings stated once',
    'Initiatives, computed from the work below',
    'Timeline: dates on the row',
    'Work map: who is carrying what',
    'Objectives over the work',
    'Flow, measured from the moves',
    'Planning: delivery history and forecasts',
    'Dashboard and warnings without maintenance',
    'Team, program and portfolio boards',
    'Search, saved views and share links',
    'Today, Files and My work',
    'What comes back to you',
    'Ready for a team: roles, sign-in and live editing',
    'API, MCP and agents with a trail',
    'Import, templates and backup',
    'Own your workspace',
  ]) {
    await expect(page.getByRole('heading', { level: 2, name, exact: true })).toBeVisible()
  }
  const hrefs = await page
    .locator('.feature-index a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
  expect(hrefs.length).toBeGreaterThanOrEqual(20)
  for (const href of hrefs) await expect(page.locator(href)).toHaveCount(1)
})

test('the levels carousel switches between program and portfolio without a script', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  try {
    await page.goto('/')
    const carousel = page.locator('#levels-carousel')
    const images = carousel.locator('img')
    await expect(images).toHaveCount(2)
    await expect(images.nth(0)).toHaveAttribute('src', '/img/home-program.avif')
    await expect(images.nth(0)).toHaveAttribute('width', '1440')
    await expect(images.nth(1)).toHaveAttribute('src', '/img/home-portfolio.avif')
    await expect(images.nth(1)).toHaveAttribute('width', '1440')

    // The program board is shown first, and its tab selects the portfolio picture.
    await expect(carousel.locator('#levels-program')).toBeChecked()
    await carousel.locator('.board-carousel-tabs label[for="levels-portfolio"]').click()
    await expect(carousel.locator('#levels-portfolio')).toBeChecked()
    await expect(carousel.locator('#levels-program')).not.toBeChecked()

    // The radios keep the keyboard path between the two pictures.
    await carousel.locator('#levels-portfolio').focus()
    await page.keyboard.press('ArrowLeft')
    await expect(carousel.locator('#levels-program')).toBeChecked()
  } finally {
    await context.close()
  }
})

test('the site header and the sign-in door wear the favicon mark', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.svg')
  const siteMark = page.locator('header a.brand .brand-mark')
  await expect(siteMark).toBeVisible()
  expect(await siteMark.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('/favicon.svg')

  await page.goto(`${SELF_HOSTED}/app`)
  await expect(page.getByText('Sign in to your instance')).toBeVisible()
  const doorMark = page.locator('img[src="/favicon.svg"]')
  await expect(doorMark).toBeVisible()
  await expect.poll(() => doorMark.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
})

test('a link to the old app lands on the same place under /app, and survives a reload', async ({ page }) => {
  await page.goto('/?board=b-atlas')
  // The home page's one script puts the visitor where the link meant, before anything paints.
  await expect(page).toHaveURL(/\/app\?board=b-atlas$/)
  await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible()

  await page.reload()
  await expect(page).toHaveURL(/\/app\?board=b-atlas$/)
  await expect(page.locator('[data-workflow="cards"]').first()).toBeVisible()

  // A link to a *view* lands on that view, and a reload keeps it.
  await page.goto('/?board=b-atlas&view=dashboard')
  await expect(page).toHaveURL(/\/app\?board=b-atlas&view=dashboard$/)
  await page.reload()
  await expect(page).toHaveURL(/\/app\?board=b-atlas&view=dashboard$/)
})

test('the whole query is carried across, before the app normalises it', async ({ page }) => {
  // The shim's job is the *search string*; what the app then keeps of it is the app's own grammar
  // and its own business. So the assertion is the first navigation to `/app`, not the last.
  const visited: string[] = []
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) visited.push(frame.url())
  })

  await page.goto(`/?board=b-atlas&select=st-email&q=signup&filters=${encodeURIComponent('[]')}`)
  await expect
    .poll(() => visited.some((url) => url.includes('/app?board=b-atlas&select=st-email&q=signup&filters=')))
    .toBe(true)
})

test('an unknown path is the 404 page, with a 404 — on the static host and on the Node entry', async ({ request }) => {
  for (const origin of ['', SELF_HOSTED]) {
    const response = await request.get(`${origin}/this/does/not/exist`)
    expect(response.status(), origin || '/').toBe(404)
    expect(await response.text()).toContain('There is nothing at this address')
  }
})

test('the app is under /app, and answers deep links there', async ({ request }) => {
  for (const origin of ['', SELF_HOSTED]) {
    const page = await request.get(`${origin}/app?board=b-atlas`)
    expect(page.status(), origin || '/').toBe(200)
    expect(await page.text()).toContain('id="root"')
    // A path under it is still the app: the board's places are a query string.
    expect((await request.get(`${origin}/app/some/deep/link`)).status()).toBe(200)
  }
})

test('the pages that sold something are gone, and they answer 404', async ({ request }) => {
  // Nothing is for sale and nobody signs up for a workspace: the three pages that assumed a hosted
  // service are deleted, on the static host and on the Node entry alike (task 164).
  for (const origin of ['', SELF_HOSTED]) {
    // The pages that sold something, and the three the site stopped carrying on 2026-10-24: a help
    // page the docs answer better, a status page nobody is on call for, and a changelog the
    // repository already keeps.
    for (const path of ['/pricing/', '/signin/', '/signup/', '/self-host/', '/help/', '/status/', '/changelog/']) {
      const response = await request.get(`${origin}${path}`)
      expect(response.status(), `${origin || 'static'}${path}`).toBe(404)
      expect(await response.text()).toContain('There is nothing at this address')
    }
    // The project's site keeps its install page; an instance is the application and does not serve
    // the project's pages at all (task 173).
    const install = await request.get(`${origin}/install/`)
    expect(install.status(), `${origin || 'static'}/install/`).toBe(origin ? 404 : 200)
  }
})

test('the terms stand beside the door, and every page carries the support address', async ({ page, request }) => {
  // The door is the instance's own front screen — a deployment with a way in shows it before it
  // shows a board — and the terms stand beside it.
  await page.goto(`${SELF_HOSTED}/app`)
  await expect(page.getByText('Sign in to your instance')).toBeVisible()

  // The pages are the *project's*, and the instance links them where they actually live — this
  // e2e's instance is told the static host's address in `PROJECT_URL`.
  const terms = page.getByRole('link', { name: 'terms' })
  await expect(terms).toHaveAttribute('href', 'http://localhost:4173/terms/')
  await expect(page.getByRole('link', { name: 'privacy notice' })).toHaveAttribute(
    'href',
    'http://localhost:4173/privacy/',
  )
  // A link that resolves — on the site, not on the instance, which serves the application alone.
  expect((await request.get('/terms/')).status()).toBe(200)
  expect((await request.get(`${SELF_HOSTED}/terms/`)).status()).toBe(404)

  // And where a question goes is a link that opens, in the footer of every page rather than on a
  // page of its own — and it is not a mailbox, because this project answers on its tracker.
  for (const path of ['/', '/install/', '/privacy/']) {
    const html = await (await request.get(path)).text()
    expect(html, path).toContain('https://github.com/malcolmbastien/kanbantoolkit/issues')
    expect(html, path).not.toContain('mailto:')
  }
})

test('security.txt parses, expires in the future, and points at the policy', async ({ request }) => {
  const response = await request.get('/security.txt')
  expect(response.status()).toBe(200)
  const text = await response.text()
  const field = (name: string) => text.match(new RegExp(`^${name}: (.+)$`, 'm'))?.[1]

  expect(field('Contact')).toMatch(/^https:\/\/github\.com\/.*\/security\/advisories\/new$/)
  expect(field('Policy')).toMatch(/\/security\/$/)
  expect(field('Canonical')).toMatch(/\/security\.txt$/)
  const expires = Date.parse(field('Expires') ?? '')
  expect(Number.isFinite(expires)).toBe(true)
  expect(expires).toBeGreaterThan(Date.now())
})

test('the home page and the product page have no barrier a machine can find', async ({ page }) => {
  for (const path of ['/', '/product/']) {
    await page.goto(path)
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    const barriers = violations
      .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
      .map((violation) => `${violation.id}: ${violation.help} — ${violation.nodes[0]?.target.join(' ')}`)
    expect(barriers, path).toEqual([])
  }
})

test('the home page holds at 320 pixels wide', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/')
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
  // And it is still the page: the heading and the demo action.
  await expect(page.getByRole('heading', { level: 1 })).toContainText('The open-source Kanban board that connects team work to OKRs')
  await expect(page.locator('main').getByRole('link', { name: 'Open the demo', exact: true }).first()).toBeVisible()
})

test('no public page fetches anything from another origin', async ({ page }) => {
  const foreign: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    const local = url.origin === 'http://localhost:4173' || url.origin === 'http://localhost:4174'
    if (!url.pathname.startsWith('/app') && !local) foreign.push(request.url())
  })

  for (const path of ['/', '/install/', '/product/', '/privacy/', '/terms/', '/security/', '/sub-processors/']) {
    await page.goto(path)
    await expect(page.locator('main h1')).toBeVisible()
  }

  expect(foreign).toEqual([])
})
