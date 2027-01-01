/**
 * The Node entry — the self-hosted one.
 *
 * It knows about a port, a file and a directory of static assets, and nothing else. The routes are
 * the same object the Worker exports, so a self-hosted instance and the hosted one cannot drift
 * apart without this file changing.
 *
 *   PORT=8787 DB_PATH=./kanbantoolkit.db STATIC_DIR=./dist npm run server
 *
 * This is the entry `task 129` proves in CI. The packaged image is task 128's job.
 */

import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { basename, extname, join, normalize } from 'node:path'
import { serve, upgradeWebSocket } from '@hono/node-server'
import type { Handler } from 'hono'
import { WebSocketServer } from 'ws'
import { createApp } from './app'
import { applyPendingRestore } from './backup'
import { clientIpFor } from './client-ip'
import { consoleMailer } from './mail'
import { smtpMailer } from './mail-smtp'
import { liveCaller, publish, subscribe } from './live'
import { WORKSPACE_ID } from './auth/session'
import { migrate } from './migrate'
import type { Migration } from './migrate'
import { openSqlite } from './sqlite'
import { devAuthProblem, isProduction, publicUrlProblem, saltProblem, trustProxy, workspaceName } from './config'
import { backupIntervalHours, JOBS, jobEnabled, jobInterval, runJob } from './jobs'
import { createPinnedWebhookFetch } from './outbound.node'
import { allowPrivateWebhooks } from './webhook-safety'
import { fileBackups } from './file-backup'
import { backupS3ConfigFrom, s3BackupUploader } from './backup-s3'
import { s3Blobs, s3ConfigFrom } from './blobs/s3'
import { fsBlobs } from './blobs/fs'
import { record, verifyAudit } from './audit'
import { logError } from './log'

const port = Number(process.env.PORT ?? 8787)
const databasePath = process.env.DB_PATH ?? 'kanbantoolkit.db'
const staticDir = process.env.STATIC_DIR ?? './dist'

/**
 * Before the database is opened, and before anything is written: an instance that cannot keep its
 * address hashes honest does not start. A published default is a weak secret precisely because it
 * ships without anyone noticing, so the answer is one line naming the variable rather than a board
 * that collects reports whose key is in the repository.
 *
 * A development run is told and carries on — `salt()` in config.ts generates one for the process,
 * so even there no published value becomes the salt.
 */
const saltIssue = saltProblem(process.env)
if (saltIssue) {
  if (isProduction(process.env)) {
    console.error(`kanbantoolkit cannot start: ${saltIssue}`)
    process.exit(1)
  }
  console.warn(`kanbantoolkit: ${saltIssue}. This run generates one for the process instead.`)
}

/**
 * Two misconfigurations that turn a served instance into somebody else's: a development door with
 * no lock, and a public address whose cookie is not Secure. Both are refused here, before a port is
 * bound, because neither is repairable by a request.
 */
const devAuthIssue = devAuthProblem(process.env)
if (devAuthIssue) {
  console.error(`kanbantoolkit cannot start: ${devAuthIssue}`)
  process.exit(1)
}
const publicUrlIssue = publicUrlProblem(process.env)
if (publicUrlIssue) {
  console.error(`kanbantoolkit cannot start: ${publicUrlIssue}`)
  process.exit(1)
}

/**
 * A restore staged from Admin applies here, before the database is opened.
 *
 * The upload was verified when it was staged; applying it under open connections is the part that
 * is not safe. The old file — checkpointed and without stale WAL sidecars — is kept beside the
 * new one, and the operator's explicit `RESTORE_CONFIRM=yes` is what turns "staged" into "this is
 * the workspace now".
 */
const restore = applyPendingRestore(databasePath, { confirm: process.env.RESTORE_CONFIRM === 'yes' })
let appliedPreRestore: string | undefined
if (restore.applied) {
  appliedPreRestore = restore.previous
  console.log(
    restore.previous
      ? `restore applied; the previous database is at ${restore.previous}`
      : 'restore applied',
  )
} else if (existsSync(restore.pending)) {
  console.log(`a restore is staged at ${restore.pending}; set RESTORE_CONFIRM=yes and restart to apply it`)
}

const db = openSqlite(databasePath)

// Before the first request: a migration transforms what is there, and a failure stops the process
// rather than serving a database this code does not understand.
const migrationsDir = new URL('../migrations/', import.meta.url)
const migrations: Migration[] = readdirSync(migrationsDir)
  .filter((file) => /^\d{4}_.+\.sql$/.test(file))
  .sort()
  .map((file) => ({
    version: Number(file.slice(0, 4)),
    name: file,
    sql: readFileSync(new URL(file, migrationsDir), 'utf8'),
  }))

const schema = await migrate(db, migrations)
console.log(`kanbantoolkit schema v${schema.version}${schema.applied.length ? ` (applied ${schema.applied.join(', ')})` : ''}`)
if (appliedPreRestore) {
  await record(db, {
    action: 'backup.restore.apply',
    targetType: 'backup',
    targetId: basename(appliedPreRestore),
    data: { previous: basename(appliedPreRestore) },
  })
}

// The audit chain is checked before the port opens. A broken chain is reported and the instance
// still serves, so an operator can read the evidence instead of facing a dead board.
const auditCheck = await verifyAudit(db)
if (!auditCheck.ok) {
  logError(
    'audit.chain_broken',
    { eventId: auditCheck.broken?.id, reason: auditCheck.broken?.reason, checked: auditCheck.checked },
    { env: process.env },
  )
}

/**
 * The live channel is this process's own: one socket server, one map of listeners. It is switched
 * off by `LIVE=0`, which is how CI exercises the fallback an instance with no socket server would
 * use — the same client code, polling the same feed.
 */
const live = process.env.LIVE !== '0'

/**
 * Mail, if this machine has a relay.
 *
 * `MAIL_CONSOLE=1` writes messages to the log instead — development, and the e2e lane, which must not
 * open a socket to somebody's mail server. Otherwise `SMTP_URL` and `MAIL_FROM` decide, and without
 * both there is no mailer at all: the magic-link door is absent rather than broken.
 */
const mail = process.env.MAIL_CONSOLE === '1' ? consoleMailer() : smtpMailer(process.env)

/**
 * The backup copies: a local directory, the schedule from `BACKUP_INTERVAL_HOURS`, and an optional
 * S3-compatible off-site target. Set up before the jobs loop because the scheduled backup job
 * carries this runtime.
 */
const backupSetting =
  databasePath === ':memory:'
    ? undefined
    : (await db.get<{ backup_dir: string | null }>(
        'SELECT backup_dir FROM instance_settings WHERE id = ?1',
        ['instance'],
      ))?.backup_dir
const backupS3Config = backupS3ConfigFrom(process.env)
const backupOffsite = backupS3Config ? s3BackupUploader(backupS3Config) : undefined
const backups =
  databasePath === ':memory:'
    ? undefined
    : fileBackups(databasePath, backupSetting, {
        schedule: { intervalHours: backupIntervalHours(process.env) },
        ...(backupOffsite ? { offsite: backupOffsite } : {}),
      })

/**
 * The periodic work this process owns. The list is shared with the Worker (`server/jobs.ts`); only
 * the timing is this entry's — a quiet interval, unref'd so a one-shot command is not kept alive by
 * a timer. A job a deployment has switched off is not installed at all.
 */
const webhookFetch = createPinnedWebhookFetch({ allowPrivate: allowPrivateWebhooks(process.env) })
for (const job of JOBS) {
  const context = { db, env: process.env, mail, webhookFetch, ...(backups ? { backups } : {}) }
  if (!jobEnabled(job, context)) continue
  const timer = setInterval(() => void runJob(job, context), jobInterval(job, context))
  timer.unref?.()
}

/**
 * The version this instance is, read once from the package it shipped with.
 *
 * The image carries `package.json` for exactly this, and `/api/health` reports it — so three
 * containers on three machines can be told apart by curling them, rather than by remembering.
 */
const version = (JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version?: string }).version

/**
 * A card's files, when the operator named a bucket (`S3_ENDPOINT_URL`, `S3_BUCKET`, `S3_ACCESS_KEY`,
 * `S3_SECRET_KEY`) — or a directory (`FILE_STORE_DIR`) for a single-node instance running no object
 * store, served by the app itself under signed addresses. The bucket wins when both are set. With
 * neither there is no store, and the attachment routes say so rather than failing at the first
 * upload. The SDK is imported here and only here, so the Worker never bundles it.
 */
const s3 = s3ConfigFrom(process.env)
const fileStoreDir = process.env.FILE_STORE_DIR?.trim()
const blobSigningSecret =
  !s3 && fileStoreDir ? process.env.BLOB_SIGNING_SECRET?.trim() || randomBytes(32).toString('hex') : undefined
const blobs = s3 ? s3Blobs(s3) : fileStoreDir && blobSigningSecret ? fsBlobs(fileStoreDir, blobSigningSecret) : undefined

/**
 * The peer each request arrived from, captured from Node's socket.
 *
 * The runtime's `clientIp` receives a `Request`, and an address header on it is a claim rather than
 * a fact. The socket is the fact, so the adapter's bindings are read once per request and kept here
 * for the duration of that request. Nothing else stores an address.
 */
const peerByRequest = new WeakMap<Request, string>()
const behindProxy = trustProxy(process.env)

const app = createApp(
  {
    database: () => db,
    // The socket's peer by default. `X-Forwarded-For` is honoured only when the operator says a
    // proxy they control sets it (`TRUST_PROXY`), because otherwise any client can name its own
    // address and walk past the rate limits keyed on it.
    clientIp: (request) =>
      clientIpFor({
        peer: peerByRequest.get(request),
        forwardedFor: request.headers.get('x-forwarded-for'),
        trustProxy: behindProxy,
      }),
    // The bell, from this runtime's side: one process, one map of listeners.
    ...(live && { live: { publish: (_env: unknown, workspaceId: string, revision: number) => publish(workspaceId, revision) } }),
    ...(mail && { mail }),
    ...(backups && { backups }),
    ...(blobs && { blobs }),
    ...(blobSigningSecret && { blobSigningSecret }),
    ...(version && { version }),
  },
  {
    /**
     * The channel, as this runtime has it: the guard reads the same cookie the API does, and then
     * the upgrade runs. A connection that fails the guard is refused before the upgrade rather
     * than opened and closed, so an unauthenticated browser never holds one.
     */
    ...(live && {
      live: ((): Handler<{ Bindings: object }> => {
            const upgrade = upgradeWebSocket(() => {
              let off: (() => void) | undefined
              return {
                onOpen: (_event: unknown, ws: { send(data: string): void }) => {
                  // A nudge, never a payload: the client reads the feed it already knows how to read.
                  off = subscribe(WORKSPACE_ID, (nudge) => {
                    try {
                      ws.send(JSON.stringify(nudge))
                    } catch {
                      // A socket that has gone is removed when it closes.
                    }
                  })
                },
                onClose: () => off?.(),
                onError: () => off?.(),
              }
            })
            return async (c: Parameters<typeof upgrade>[0], next: () => Promise<void>) => {
              const caller = await liveCaller(db, c.env, c.req.header('cookie'), c.req.url)
              if (!caller) return c.json({ error: 'sign in to listen' }, 401)
              return upgrade(c, next)
            }
      })(),
    }),
  },
)

/**
 * The page an instance answers a wrong address with.
 *
 * Self-contained — no stylesheet, no script, no link into the project's site — and it names the
 * workspace, because an address that does not exist raises exactly one question: which deployment is
 * this? The only way on is the application.
 */
function notFoundPage(workspace: string): string {
  const name = workspace.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Not found — ${name}</title>
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <style>
      :root { color-scheme: light }
      body {
        margin: 0; min-height: 100vh; display: grid; place-items: center;
        background: #ffffff; color: #172b3c;
        font: 16px/1.65 -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
        padding: 2rem;
      }
      main { max-width: 28rem }
      p { color: #526374 }
      a { color: #086dbf; font-weight: 600 }
      code { background: #f4f7fa; padding: 0.1em 0.35em; border-radius: 4px }
    </style>
  </head>
  <body>
    <main>
      <h1>There is nothing at this address.</h1>
      <p>This is the Kanban Toolkit instance for <strong>${name}</strong>. The application is at <code>/app</code>.</p>
      <p><a href="/app">Open the board</a></p>
    </main>
  </body>
</html>
`
}

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
}

/**
 * A file **an instance serves**, or nothing — never a path that climbs out of the static directory.
 *
 * The allowlist is the point (task 173): an instance is the application, so it serves the app's own
 * document and assets, its icon, and nothing else. The project's site pages live in the same build
 * and are deliberately not reachable here — a team's instance should not answer `/install/` with
 * this project's marketing page or `/privacy/` with a notice about the demo.
 */
function staticFile(pathname: string): string | undefined {
  const clean = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '')
  const full = join(staticDir, clean)
  if (!full.startsWith(normalize(staticDir))) return undefined
  if (existsSync(full) && statSync(full).isFile()) return full
  // A page lives at a directory: `/install/` is `dist/install/index.html`.
  const index = join(full, 'index.html')
  return existsSync(index) && statSync(index).isFile() ? index : undefined
}

/**
 * What an instance answers.
 *
 * It is the application and nothing else (task 173): `/` sends you to the app, the app's own document
 * and assets are served, the API answers under `/api`, and every other address is this instance's
 * 404. The project's site — `/install/`, `/product/`, `/privacy/`, its sitemap and its `security.txt`
 * — is not part of an instance and is not served here.
 */
app.get('/', (c) => c.redirect('/app', 302))

/** The app's document, read once at boot rather than from disk on every navigation. */
const shellHtml = readFileSync(join(staticDir, 'app/index.html'))
// The document is the entry point and names content-hashed chunks, so it must be revalidated; the
// chunks themselves never change under the same name.
const shell = () =>
  new Response(shellHtml, { headers: { 'content-type': TYPES['.html'], 'cache-control': 'no-cache' } })
app.get('/app', shell)
app.get('/app/*', shell)

/**
 * The app's own files: its chunks under `/assets`, and the icon its document asks for.
 *
 * A file is read once and kept while there is room. The cap keeps a long-lived process from
 * becoming a second copy of the build in memory: a cold read is a page-cache hit, so the cap costs
 * nothing worth measuring. Entries are least-recently-used when the cap is reached.
 */
const ASSET_CACHE_BYTES = 16 * 1024 * 1024
const assetCache = new Map<string, Buffer>()
let assetCacheBytes = 0
const assetBytes = (file: string): Buffer => {
  const cached = assetCache.get(file)
  if (cached) {
    assetCache.delete(file)
    assetCache.set(file, cached)
    return cached
  }
  const bytes = readFileSync(file)
  assetCache.set(file, bytes)
  assetCacheBytes += bytes.byteLength
  for (const [oldFile, oldBytes] of assetCache) {
    if (assetCacheBytes <= ASSET_CACHE_BYTES) break
    assetCache.delete(oldFile)
    assetCacheBytes -= oldBytes.byteLength
  }
  return bytes
}
app.get('/assets/*', (c) => {
  const file = staticFile(new URL(c.req.url).pathname)
  if (!file) return c.notFound()
  return new Response(assetBytes(file), {
    headers: {
      'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
      // A hashed name is a promise: this exact byte sequence will never be served under it again.
      'cache-control': 'public, max-age=31536000, immutable',
    },
  })
})
app.get('/favicon.svg', () =>
  new Response(assetBytes(join(staticDir, 'favicon.svg')), {
    headers: { 'content-type': TYPES['.svg'], 'cache-control': 'public, max-age=86400' },
  }),
)

/** An instance is one team's private work: no crawler has any business here. */
app.get('/robots.txt', () => new Response('User-agent: *\nDisallow: /\n', { headers: { 'content-type': TYPES['.txt'] } }))

/**
 * Everything else is nothing, and says so with a 404 — the instance's own page, not the project's.
 * It names the workspace, because "which deployment am I looking at" is the question a wrong address
 * actually raises.
 */
app.notFound((c) => {
  if (c.req.method !== 'GET') return c.json({ error: 'not found' }, 404)
  return new Response(notFoundPage(workspaceName(process.env)), {
    status: 404,
    headers: { 'content-type': TYPES['.html'] },
  })
})

// `noServer` because the HTTP server decides what upgrades: the adapter hands every upgrade to the
// route above, and a path that is not the channel is answered as a request.
const sockets = new WebSocketServer({ noServer: true })

// The adapter hands its own bindings alongside the request — that is where the socket server and
// the incoming message live, keyed by symbols the upgrade needs back on the *same* object — so the
// environment is copied onto them rather than into a new object.
serve(
  {
    fetch: (request, bindings) => {
      const env = bindings && typeof bindings === 'object' ? Object.assign(bindings, process.env) : process.env
      // The socket peer, before the route reads it. A request that did not come through Node's
      // adapter has no entry and is recorded as `unknown`, never as a guess.
      const incoming = (bindings as { incoming?: { socket?: { remoteAddress?: string } } } | undefined)?.incoming
      const peer = incoming?.socket?.remoteAddress
      if (typeof peer === 'string' && peer) peerByRequest.set(request, peer)
      return app.fetch(request, env)
    },
    port,
    websocket: { server: sockets },
  },
  (info) => {
    // The port is printed because a smoke test and a container both need to know it, and `PORT=0`
    // is how a test avoids colliding with whatever else is on the machine.
    console.log(`kanbantoolkit listening on http://127.0.0.1:${info.port}`)
    if (!live) console.log('live channel off: clients will poll the feed')
  },
)
