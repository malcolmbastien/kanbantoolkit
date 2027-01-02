// What the first download is, measured from the build's own manifest rather than guessed.
//
// Vite writes a manifest naming every file and what it imports. The app's first download is the
// entry (`app/index.html`) and everything it imports synchronously; every other screen is a
// dynamic import and is reported separately so an editor or view that quietly doubles is visible
// without becoming a second ceiling. Sizes are gzipped, because that is what the browser
// transfers.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const DIST = 'dist'

/**
 * The first download's JavaScript ceiling, compressed.
 *
 * Before these splits the entry measured 226.4 KB. Moving the connections overlay behind the
 * connections lens, the column-properties popover behind its click and the stress-board generator
 * behind its URL took it to about 220.2 KB. Later board affordances, the Work map shell and drag
 * feedback took the entry to 222.0 KB. The built-in Marketing, Sales Pipeline, Hiring and
 * Onboarding starter templates are vocabulary the app must carry on first load; they took it to
 * 223.4 KB. Combined appearance pickers (shared across Board settings, templates and workflow
 * headers) took it to 223.7 KB; keeping wheel/scrollbar movement inside those popups from closing
 * them and fitting the panel took it to 224.1 KB. Saved views and quick filters added per-board
 * sort/grouping/density (`boardView` is read by the eagerly loaded board canvas), the snapshot URL
 * decoder and the view actions to the eager shell, while the filter drawer, Search and share-link
 * writer stay lazy; they took it to 227.6 KB. The timeline's full reading state — semantic
 * scales, grouping/sorting, filters, label columns, colour lenses, dependency layers and locally
 * saved views — added its URL codec and store fields to the eager shell, taking it to 231.2 KB.
 * Phase 2's validated schedule seam (`timelineSchedule.ts` in the eager store, with its presence
 * and role read) and the timeline's scheduling lenses took it to 232.5 KB; warning references for
 * named items in attention/health took it to 233.1 KB. The board-owned discovery flow — its view
 * routing, eager store commitment action and delivery-only readings — took it to 238.3 KB, so the
 * ceiling is 239 KB — room for gzip variance while still catching a regression from a new eager
 * import. Restoring the board-owned initiative category vocabulary — its labels, icons, filters and
 * persisted migration helpers in the eager shell — took it to 239.1 KB, so the ceiling is 240 KB.
 * Card identity at Compact and Mini, the Summary stack/top-padding refinements, Discovery's quiet
 * control chrome and the delivery Cancel/Cancelled filing outcome took it to 240.1 KB, so the
 * ceiling was 241 KB. The per-card Send to Delivery action, Discovery/Delivery transition, Work
 * map's Discovery group, Delivery chart palette and discovery parent guards took it to 241.0–241.1
 * KB across environments, so the ceiling was 242 KB. The Quiet Two-Tier Views and Board menus,
 * the program primary band and discrete initiative progress dashes took it to 242.7 KB, so the
 * ceiling is 243 KB. Workspace Home's categories, labels, board organization migration and its
 * URL view state (layout, band, category and labels) sit in the eager store and codec, taking the
 * entry to 244.5 KB, so the ceiling is 245 KB. Workspace view preloading and the Full card's
 * explicit dependency-link readings took it to 245.9 KB, so the ceiling is 247 KB. The built-in
 * General category and the archived-board read-only guards across the eager store and domain took
 * it to 247.2 KB, so the ceiling is 248 KB. The built-in manual's event trigger and book button in
 * the eager top bars and account menu add only the opener and icon (~0.6 KB); its content, pages
 * and screenshots stay in the lazy manual chunk, taking the entry to 248.6 KB, so the ceiling is
 * 249 KB. The account/board permission model (eager role checks and per-board role state) and the
 * took the entry to 250.3 KB, so the ceiling is 251 KB. A raise belongs in this comment with the
 * reason, so the budget is a decision rather than drift.
 */
const LIMIT_KB = Number(process.env.SIZE_LIMIT_KB ?? 251)

const manifestFile = join(DIST, '.vite/manifest.json')
if (!existsSync(manifestFile)) {
  console.error('No build to measure: run `npm run build` first.')
  process.exit(1)
}
const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'))
const entry = manifest['app/index.html']
if (!entry) {
  console.error('The manifest has no "app/index.html" entry — the build did not produce the app.')
  process.exit(1)
}

/** The entry and its static imports. Dynamic imports are screens and editors, not the first load. */
const files = new Set()
const walk = (key) => {
  const chunk = manifest[key]
  if (!chunk || files.has(chunk.file)) return
  files.add(chunk.file)
  for (const imported of chunk.imports ?? []) walk(imported)
}
walk('app/index.html')

const gz = (file) => gzipSync(readFileSync(join(DIST, file))).length
const total = [...files].reduce((sum, file) => sum + gz(file), 0)
// Compare at tenths of a KB: gzip output can move by a few bytes between environments, and a
// byte-exact ceiling would fail a build printing the same tenth it checks.
const kb = Math.round((total / 1024) * 10) / 10

console.log(`First download: ${kb.toFixed(1)} KB compressed, in ${files.size} file(s)`)
for (const file of files) console.log(`  ${(gz(file) / 1024).toFixed(1).padStart(6)} KB  ${file}`)

const dynamic = Object.entries(manifest)
  .filter(([, chunk]) => !files.has(chunk.file) && chunk.file.endsWith('.js'))
  .map(([key, chunk]) => ({ key, file: chunk.file, kb: gz(chunk.file) / 1024 }))
  .sort((a, b) => b.kb - a.kb)
  .slice(0, 5)
if (dynamic.length) {
  console.log('Largest dynamic chunks (loaded when their screen opens):')
  for (const chunk of dynamic) console.log(`  ${chunk.kb.toFixed(1).padStart(6)} KB  ${chunk.key}`)
}

if (kb > LIMIT_KB) {
  console.error(`Over the ${LIMIT_KB} KB limit by ${(kb - LIMIT_KB).toFixed(1)} KB.`)
  process.exit(1)
}
console.log(`Within the ${LIMIT_KB} KB limit.`)
