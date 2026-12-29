/**
 * The pictures on the site, taken from the app that ships.
 *
 * A screenshot that shows something the app does not do is a bug in the page, not in the picture —
 * so these are captured from the built `dist/`, driven by Playwright, and written as WebP into
 * `site/img/`. Nothing here is drawn by hand and nothing is a mock-up (task 152, R3).
 *
 *   npm run shots      # after `npm run build`
 *
 * The app is the demo: it seeds itself on a fresh origin, so "no account" is how the pictures are
 * taken, which is also how the site's reader will see them.
 */

import { chromium } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const PORT = Number(process.env.SHOTS_PORT ?? 4188)
const ORIGIN = `http://127.0.0.1:${PORT}`
const OUT = join(process.cwd(), 'site/img')

/**
 * The viewport the pictures are composed at.
 *
 * Tall, because the board is: the initiatives flow sits above the team's columns and both are the
 * point, so the picture is a board rather than a header.
 */
const VIEWPORT = { width: 1440, height: 1200 }

interface Shot {
  name: string
  /** Where in the app it is taken. */
  path: string
  /** The element, when the picture is a part of the board rather than the whole of it. */
  pick?: (page: Page) => Locator
  /** The card to open in the drawer first, when the picture is the panel. */
  card?: string
  /** Something to set up before the capture, such as a detail level or a lens. */
  prepare?: (page: Page) => Promise<void>
  /**
   * Keep only this many CSS pixels from the top of the capture. A drawer is taller than the frame
   * can show, and a picture of its whole length would shrink the words this shot exists for.
   */
  crop?: number
}

const SHOTS: Shot[] = [
  { name: 'board', path: '/app?board=b-atlas' },
  {
    name: 'lanes',
    path: '/app?board=b-atlas',
    // The team's own columns, with their cards — the thing the four stages are for.
    pick: (page) => page.locator('[data-workflow="cards"]'),
  },
  {
    name: 'initiatives',
    path: '/app?board=b-atlas',
    // The initiatives flow, by its heading: the rollups only make sense beside the work.
    pick: (page) =>
      page.locator('section').filter({ has: page.getByRole('heading', { name: 'Initiatives workflow' }) }),
  },
  {
    name: 'blocked',
    path: '/app?board=b-atlas',
    // The "What's blocked" tab: a card whose block is a call-out, not a status word. The reason
    // sits at the top of the panel, in red, beside the Unblock control — the thing the tab names.
    card: 'st-enterprise-sso',
    pick: (page) => page.locator('[data-item-panel]'),
    // Down to the people and tags: the block, the reason and the card it belongs to, larger.
    crop: 565,
  },
  {
    name: 'summary',
    path: '/app?board=b-atlas',
    // The middle density: type, title, people, due date and dependency count — no warning badges.
    prepare: async (page) => {
      await page.getByRole('radio', { name: 'Summary' }).click()
      await page.waitForTimeout(400)
    },
  },
  {
    name: 'connections',
    path: '/app?board=b-atlas',
    // The lens that draws every hierarchy and dependency edge, boundary links included.
    prepare: async (page) => {
      await page.getByRole('button', { name: 'Connections', exact: true }).click()
      await page.waitForTimeout(500)
    },
  },
  {
    name: 'portfolio',
    path: '/app?board=b-strategy',
    // A portfolio leads with its strategy map; objectives heading their own initiatives flow.
  },
  {
    name: 'program',
    path: '/app?board=b-delivery',
    // A program board: its own initiatives above the team workflows it links and rolls up.
  },
  { name: 'flow', path: '/app?board=b-atlas&view=flow' },
  // The program dashboard: the team boards rolled up, and what needs attention.
  { name: 'flights', path: '/app?board=b-delivery&view=dashboard' },
  // The team's own dashboard: its cards flows, initiatives and the signals worth a look.
  { name: 'dashboard', path: '/app?board=b-atlas&view=dashboard' },
  // The workspace's daily reading: recent boards, My work and the watched work beneath it.
  {
    name: 'today',
    path: '/app?view=today',
    prepare: async (page) => {
      const picker = page.getByLabel('Whose work to show')
      if ((await picker.count()) > 0) await picker.selectOption('u-mb')
      await page.waitForTimeout(400)
    },
  },
  // The five views and surfaces featured on the home page and product page.
  {
    name: 'timeline',
    path: '/app?board=b-atlas&view=timeline',
    prepare: async (page) => {
      const toggle = page.locator('[data-timeline-group-toggle="init-signup-redesign"]')
      if ((await toggle.count()) > 0) await toggle.click()
      await page.waitForTimeout(500)
    },
  },
  {
    name: 'workmap',
    path: '/app?board=b-atlas&view=workmap',
    prepare: async (page) => {
      const person = page.locator('[data-workmap-node="person"][data-workmap-person="u-mb"]')
      if ((await person.count()) > 0) await person.click()
      await page.waitForTimeout(500)
    },
  },
  {
    name: 'discovery',
    path: '/app?board=b-atlas&view=discovery',
    prepare: async (page) => {
      // Show one option in each discovery stage, the way the flow is used before a commitment.
      await moveInDiscovery(page, 'st-pricing-experiment', 'Explore')
      await moveInDiscovery(page, 'st-trial-funnel', 'Ready to commit')
    },
  },
  { name: 'drawer', path: '/app?board=b-atlas', card: 'st-enterprise-sso' },
  { name: 'planning', path: '/app?board=b-atlas&view=planning' },
  { name: 'search', path: '/app?board=b-atlas&view=search&q=signup' },
]

/** Move a discovery option with the same pointer gesture a person uses. */
async function moveInDiscovery(page: Page, cardId: string, laneName: string): Promise<void> {
  const card = page.locator(`[data-card-id="${cardId}"]`).first()
  const cardBox = await card.boundingBox()
  const lane = page
    .locator('[data-flow-band][data-flow-name="Discovery"] [data-workflow="cards"] [data-lane-cell]')
    .filter({ hasText: laneName })
    .last()
    .locator('[data-lane-id]')
  const laneBox = await lane.boundingBox()
  if (!cardBox || !laneBox) throw new Error(`discovery drag: ${cardId} or ${laneName} has no box`)
  await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + 18)
  await page.mouse.down()
  await page.mouse.move(laneBox.x + laneBox.width / 2, laneBox.y + laneBox.height - 10, { steps: 12 })
  await page.mouse.up()
  await page.waitForTimeout(450)
}

/**
 * The home page has two picture families.
 *
 * The hero showcase shows one picture per tab, so those are written twice: the full capture, for a
 * page where a single shot is the subject, and a narrower 900px copy for the tabbed frame. The home
 * page's transfer budget counts every image it names, and a 1440px capture shown at 900 is bytes
 * nobody sees.
 *
 * The levels carousel shows a program board and a portfolio board at the full width of the page's
 * column, so those are kept at the capture's 1440px width as AVIF. They are the wide screenshots a
 * reader opens the section for, and downscaling them to 900 made their dense readings soft.
 */
const SHOWCASE = ['board', 'timeline', 'workmap', 'discovery', 'portfolio', 'drawer']
const LEVELS = ['program', 'portfolio']

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true })

  // The build, served by the same forty-line host the e2e uses: the app is at `/app`, and a
  // screenshot must be of the thing a person would see.
  const server = spawn(process.execPath, ['scripts/serve-dist.mjs'], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  })
  await new Promise((resolve) => setTimeout(resolve, 600))

  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 })

  try {
    for (const shot of SHOTS) {
      await page.goto(`${ORIGIN}${shot.path}`)
      // The board has drawn when a lane has height — the app fills the window, so a lane with a
      // real box is a board with its work in it. Waiting on an element's *visibility* would pass on
      // the initiative cards before the columns beneath them have laid out.
      const wantsBoard = shot.path.includes('board=')
      await page.waitForFunction(
        (board) => {
          const root = document.querySelector('#root')
          if (!root || root.childElementCount === 0) return false
          // A board is drawn when a lane has height; a coordination board has no cards flow but
          // has its strategy map, and the Flow view speaks when its own surface is up.
          if (!board) return document.body.innerText.trim().length > 200
          const cell = document.querySelector('[data-workflow="cards"] [data-lane-cell]')
          if (cell && cell.getBoundingClientRect().height > 10) return true
          // A coordination board has no cards flow: a program reads its initiatives band and a
          // portfolio its strategy map. Flow and the dashboard have their own surfaces.
          return Boolean(
            document.querySelector(
              '[data-objective-group], [data-workflow="initiatives"], [data-flow-view], [data-attention-tile], [data-timeline-body], [data-workmap], [data-planning-view], [data-board-search]',
            ),
          )
        },
        wantsBoard,
        { timeout: 20_000 },
      )
      await page.waitForTimeout(600)

      await shot.prepare?.(page)

      if (shot.card) {
        await page.locator(`[data-card-id="${shot.card}"]`).first().click()
        await page.locator('[data-item-panel]').waitFor()
        await page.waitForTimeout(400)
      }

      const target = shot.pick ? shot.pick(page).first() : page
      const png = await target.screenshot({ type: 'png', animations: 'disabled' })
      const file = join(OUT, `${shot.name}.webp`)
      let image = sharp(png)
      if (shot.crop) {
        const meta = await image.metadata()
        image = sharp(png).extract({
          left: 0,
          top: 0,
          width: meta.width ?? 0,
          height: Math.min(meta.height ?? 0, shot.crop),
        })
      }
      await image.webp({ quality: 74 }).toFile(file)
      const size = (await sharp(file).metadata()).width
      console.log(`  ${shot.name}.webp — ${size}px wide`)
    }
  } finally {
    await browser.close()
    server.kill()
  }

  // The showcase pictures for the home page and product page at the width the frame draws them.
  // 900px is enough for a 58rem frame on a normal screen; quality 64 is the point where the board's
  // column rules still read. The views share the budget, so these are deliberately light.
  for (const name of SHOWCASE) {
    const file = join(OUT, `home-${name}.webp`)
    await sharp(join(OUT, `${name}.webp`))
      .resize({ width: 900, withoutEnlargement: true })
      .webp({ quality: 64 })
      .toFile(file)
    const meta = await sharp(file).metadata()
    console.log(`  home-${name}.webp — ${meta.width}px wide`)
  }

  // The levels carousel keeps the full 1440px capture; AVIF carries the dense board text at that
  // size in fewer bytes than a lower-resolution WebP would.
  for (const name of LEVELS) {
    const file = join(OUT, `home-${name}.avif`)
    await sharp(join(OUT, `${name}.webp`))
      .resize({ width: 1440, withoutEnlargement: true })
      .avif({ quality: 50, effort: 6 })
      .toFile(file)
    const meta = await sharp(file).metadata()
    console.log(`  home-${name}.avif — ${meta.width}px wide`)
  }

  console.log(`shots: ${SHOTS.length} written to site/img/`)
}

void main()
