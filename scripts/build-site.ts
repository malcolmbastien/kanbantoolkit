/**
 * The site, emitted into `dist/` beside the app.
 *
 * One file per public page in `site/pages/`, a shared `site/layout.html`, and the site's own
 * stylesheet — no JavaScript, no framework, no request off this origin (task 151). The script's job
 * is deliberately dull: read each page's little metadata block, wrap its body in the layout, write
 * it at its path, then write the files machines read — `sitemap.xml`, `robots.txt` — and the 404.
 *
 * It copies nothing the app already builds. `dist/app/` and `dist/assets/` are Vite's, and the only
 * thing this writes into them is nothing at all.
 *
 *   node scripts/build-site.ts
 */

import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const ROOT = process.cwd()
const SITE = join(ROOT, 'site')
const DIST = join(ROOT, 'dist')

/** The canonical origin: one value for canonicals, Open Graph and the sitemap. */
const ORIGIN = (process.env.SITE_URL ?? 'https://kanbantoolkit.example').replace(/\/+$/, '')

/**
 * The repository — where the source, the licence and the docs actually live.
 *
 * The site is a project's site (task 164), so its Docs, Source and Licence links point at the code
 * rather than at copies of it. Like the origin, it is one value: a placeholder until the project is
 * published, and a single constant when it is.
 */
const REPO = (process.env.REPO_URL ?? 'https://github.com/malcolmbastien/kanbantoolkit').replace(/\/+$/, '')

/**
 * The two addresses a reader might need, and the only two that appear anywhere on the site.
 *
 * They are configuration, not copy: a self-hoster's support address is their own, and the page that
 * names it should not have to be edited to say so.
 */
/**
 * The stylesheet's version: the first ten hex of its own content.
 *
 * `/site.css` is cached for a day — a page that revalidates its HTML still gets the CSS from cache —
 * so a deploy that changes the styles and keeps the URL hands a returning visitor the old sheet
 * against the new markup. That is exactly what happened once: the new home page's carousel met the
 * previous stylesheet and the icons rendered at three hundred pixels. The URL carries the content,
 * so a new sheet is a new address and the cache can stay generous.
 */
const cssVersion = (() => {
  try {
    return createHash('sha256').update(readFileSync(join(SITE, 'site.css'))).digest('hex').slice(0, 10)
  } catch {
    return 'dev'
  }
})()

/**
 * Where a question, a bug and a vulnerability go: one tracker, one link.
 *
 * A link rather than a mailbox, because a project that publishes an address owes somebody's inbox
 * to whoever writes to it, and this one is run by one person. It is also the same link for a
 * security report as for anything else — a project at this stage would rather hear it than have a
 * form nobody knows about standing between the report and the maintainer. A self-hoster points it
 * at their own tracker with `SUPPORT_URL`.
 */
const SUPPORT_URL = process.env.SUPPORT_URL ?? 'https://github.com/malcolmbastien/kanbantoolkit/issues/new/choose'

/**
 * Where a vulnerability report goes: GitHub's private vulnerability reporting. Public issues are
 * for ordinary bugs; a security report has its own private channel and the site must name it.
 */
const SECURITY_URL =
  process.env.SECURITY_URL ?? 'https://github.com/malcolmbastien/kanbantoolkit/security/advisories/new'

/**
 * The pages the app used to answer, and the parameters that mean one of them.
 *
 * A link like `/?board=b-atlas` is now a link to the *site*, so the home page carries twenty lines
 * of script that put the visitor where they meant to go — before anything paints. That is the one
 * piece of JavaScript on the site, and it exists so that no link anybody already has breaks.
 */
const APP_PARAMS = [
  'board',
  'view',
  'item',
  'q',
  'filters',
  'lens',
  'boundary',
  'select',
  'collapse',
  'stress',
  'edit',
]

const LEGACY_SHIM = `<script>
      // A link to the old app: /?board=… → /app?board=…. It runs in the head, before first paint,
      // and only when the query names something the app answers.
      (function () {
        var params = ${JSON.stringify(APP_PARAMS)}
        var query = new URLSearchParams(location.search)
        for (var i = 0; i < params.length; i++) {
          if (query.has(params[i])) {
            location.replace('/app' + location.search + location.hash)
            return
          }
        }
      })()
    </script>`

/** The processors the notice names, from the one file a test compares against the code. */
interface Processor {
  id: string
  name: string
  sees: string
  role: string
}

interface Page {
  /** Where it is served, e.g. `/install/` or `/404.html`. */
  path: string
  title: string
  description: string
  body: string
}

function escape(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** `<!--\ntitle: …\ndescription: …\npath: …\n-->` above the body, and nothing else to parse. */
function readPage(file: string): Page {
  const source = readFileSync(join(SITE, 'pages', file), 'utf8')
  const match = /^<!--([\s\S]*?)-->/.exec(source)
  if (!match) throw new Error(`${file}: a page needs its metadata comment`)

  const meta: Record<string, string> = {}
  for (const line of match[1].split('\n')) {
    const [key, ...rest] = line.split(':')
    if (!key?.trim() || !rest.length) continue
    meta[key.trim()] = rest.join(':').trim()
  }

  for (const field of ['title', 'description', 'path']) {
    if (!meta[field]) throw new Error(`${file}: the metadata needs a ${field}`)
  }

  return {
    path: meta.path,
    title: meta.title,
    description: meta.description,
    body: source.slice(match[0].length).trim(),
  }
}

/** A canonical is absolute, always — a relative one is no canonical at all. */
function canonicalOf(path: string): string {
  return `${ORIGIN}${path}`
}

/**
 * The processor list, rendered from `site/processors.json`.
 *
 * A notice that drifts from the deployment is worse than none, so the page does not carry its own
 * copy: `server/site.test.ts` fails when the code knows a provider this file does not list, and this
 * renders whatever the file says.
 */
function processors(): string {
  const list = JSON.parse(readFileSync(join(SITE, 'processors.json'), 'utf8')) as Processor[]
  return list
    .map((entry) => `  <li><strong>${escape(entry.name)}</strong> — ${entry.role}. It sees ${entry.sees}</li>`)
    .join('\n')
}

function render(page: Page, layout: string): string {
  const canonical = canonicalOf(page.path)
  const head = page.path === '/' ? LEGACY_SHIM : ''
  return layout
    .replaceAll('{{title}}', escape(page.title))
    .replaceAll('{{description}}', escape(page.description))
    .replaceAll('{{canonical}}', canonical)
    .replaceAll('{{origin}}', ORIGIN)
    .replaceAll('{{content}}', page.body)
    // After the content, so a page may use the same placeholders the layout does.
    .replaceAll('{{repo}}', REPO)
    .replaceAll('{{supportUrl}}', escape(SUPPORT_URL))
    .replaceAll('{{securityUrl}}', escape(SECURITY_URL))
    // A page may own the body: the home and features pages use full-bleed bands and the faint
    // grid behind them, which need the body rather than the column every other page sits in.
    .replaceAll('{{bodyClass}}', page.path === '/' ? ' class="home"' : page.path === '/product/' ? ' class="product"' : '')
    .replaceAll('{{processors}}', processors())
    .replaceAll('{{cssVersion}}', cssVersion)
    .replaceAll('{{head}}', head)
}

/** Where a page's file goes: `/install/` → `dist/install/index.html`, `/404.html` as it says. */
function fileFor(path: string): string {
  if (path.endsWith('/')) return join(DIST, path, 'index.html')
  return join(DIST, path)
}

function robots(): string {
  return [
    '# Kanban Toolkit. The public pages are readable by anybody; the app is not for indexing.',
    'User-agent: *',
    'Allow: /',
    'Disallow: /app',
    'Disallow: /api',
    '',
    `Sitemap: ${ORIGIN}/sitemap.xml`,
    '',
  ].join('\n')
}

/**
 * `security.txt` — the machine-readable half of the disclosure policy (RFC 9116).
 *
 * It is written at the root rather than at `/.well-known/security.txt` because the deployment target
 * — Cloudflare's static assets — does not serve dot-directories, and a discovery file that 404s on
 * the host it is deployed to is worse than one in the location the RFC allows as the alternative
 * when the preferred one is not available.
 *
 * `Expires` is a year out and is checked: a security.txt whose date has passed tells a researcher the
 * policy is abandoned, which is worse than having none.
 */
function securityTxt(): string {
  const expires = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
  return [
    `Contact: ${SECURITY_URL}`,
    `Expires: ${expires}`,
    `Canonical: ${ORIGIN}/security.txt`,
    `Policy: ${ORIGIN}/security/`,
    'Preferred-Languages: en',
    '',
  ].join('\n')
}

function sitemap(pages: Page[]): string {
  const today = new Date().toISOString().slice(0, 10)
  const urls = pages
    .filter((page) => page.path !== '/404.html')
    .map(
      (page) =>
        `  <url>\n    <loc>${canonicalOf(page.path)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n  </url>`,
    )
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

function main(): void {
  const layout = readFileSync(join(SITE, 'layout.html'), 'utf8')
  const pages = readdirSync(join(SITE, 'pages'))
    .filter((file) => file.endsWith('.html'))
    .sort()
    .map(readPage)

  if (!pages.some((page) => page.path === '/')) throw new Error('the site needs a home page at /')
  if (!pages.some((page) => page.path === '/404.html')) throw new Error('the site needs a 404 page')

  for (const page of pages) {
    const file = fileFor(page.path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, render(page, layout))
  }

  // The site's own assets: one stylesheet, two drawings, and the favicon the app already has.
  cpSync(join(SITE, 'site.css'), join(DIST, 'site.css'))
  for (const asset of readdirSync(join(SITE, 'assets'))) {
    cpSync(join(SITE, 'assets', asset), join(DIST, asset))
  }
  // The screenshots, taken from the shipped app by `npm run shots`.
  if (existsSync(join(SITE, 'img'))) cpSync(join(SITE, 'img'), join(DIST, 'img'), { recursive: true })

  writeFileSync(join(DIST, 'robots.txt'), robots())
  writeFileSync(join(DIST, 'security.txt'), securityTxt())
  writeFileSync(join(DIST, 'sitemap.xml'), sitemap(pages))

  // A stale page from a previous build would be served forever otherwise — and a page that was
  // *deleted* on purpose (task 164) would look like a page that still exists. `vite build` empties
  // the directory, but this script is also run on its own.
  const expected = new Set(pages.map((page) => fileFor(page.path)))
  for (const name of readdirSync(DIST)) {
    if (name === 'app' || name === 'assets' || name === 'img') continue
    const path = join(DIST, name)
    if (!statSync(path).isDirectory()) continue
    const index = join(path, 'index.html')
    if (existsSync(index) && !expected.has(index)) rmSync(path, { recursive: true, force: true })
  }
  rmSync(join(DIST, '404.html.tmp'), { force: true })

  console.log(`site: ${pages.length} pages, sitemap and robots written to dist/ (${ORIGIN})`)
}

main()
