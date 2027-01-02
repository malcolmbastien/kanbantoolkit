/**
 * The whole API, as one `fetch` handler.
 *
 * Nothing here knows which machine it is running on. A Worker exports this app; a Node process
 * serves it. The two things that are genuinely per-runtime arrive through `Runtime`, so they are
 * named in one place rather than scattered as conditionals:
 *
 * - the database, which is a binding on Cloudflare and a file on a self-hosted instance;
 * - the client's address, which is a header either way but not the same one.
 *
 * The rest is configuration, read from `env` by `config.ts` — which is a binding object on
 * Cloudflare and `process.env` on a machine.
 */

import { Hono } from 'hono'
import type { Handler } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { adminRoutes } from './admin'
import { auditRoutes } from './audit-routes'
import { groupsRoutes } from './groups'
import { workspaceRoutes as workspaceInstanceRoutes } from './workspace-instance'
import { inviteLinkRoutes } from './invite-links'
import { tokenAdminRoutes, tokenRoutes } from './token-routes'
import { webhookRoutes } from './webhook-routes'
import { backupRoutes } from './backup-routes'
import { v1Routes } from './v1/routes'
import { mcpRoutes } from './mcp/http'
import { scimAdminRoutes, scimRoutes } from './scim/routes'
import { watchRoutes } from './watch'
import { attachmentRoutes } from './attachments'
import { mailRoutes } from './mail-routes'
import { meRoutes } from './me'
import { workspaceMembersRoutes } from './workspace-members'
import { authRoutes } from './auth/routes'
import { workspaceRoutes } from './workspace/routes'
import { boardAccessRoutes } from './board-access-routes'
import { publicBase, salt, securityContact, securityPolicyUrl } from './config'
import { LIVE_PATH } from './live'
import type { Runtime } from './runtime'
import { parseReport } from './report'
import { logError, requestId } from './log'
import { pruneErrors } from './errors'

/** A report is a few kilobytes at most; anything larger is not one of ours. */
const MAX_BODY = 8 * 1024
/** One address may report this many failures an hour before the endpoint stops listening. */
const PER_HOUR = 30

/**
 * How large a request body may be, before it is read into memory.
 *
 * Most writes are one card, one note or one event, so two megabytes is generous. Two documents are
 * whole-workspace writes — an import, the board design, the vocabulary — and the backup restore is
 * a database file. Each gets its own ceiling rather than making every route pay for the largest.
 * The error report keeps its small cap, and the unauthenticated doors get a small one of their own
 * so a flood cannot allocate before the rate limit is consulted.
 */
const DEFAULT_BODY = 2 * 1024 * 1024
const DOCUMENT_BODY = 16 * 1024 * 1024
const RESTORE_BODY = 64 * 1024 * 1024
const DOOR_BODY = 64 * 1024
/** A card's file is at most 25 MB; the multipart envelope around it gets one more. */
const ATTACHMENT_BODY = 26 * 1024 * 1024
const ATTACHMENT_UPLOAD = /^\/api\/(workspace|v1)\/items\/[^/]+\/attachments$/

function bodyLimitFor(path: string): number {
  if (path === '/api/errors') return MAX_BODY
  if (path === '/api/admin/backups/restore') return RESTORE_BODY
  if (ATTACHMENT_UPLOAD.test(path)) return ATTACHMENT_BODY
  // The import over the API is the same document as the session route's; a script posts the whole file.
  if (
    path === '/api/workspace/import' ||
    path === '/api/v1/workspace' ||
    path === '/api/workspace/structure' ||
    path === '/api/workspace/vocabulary'
  ) {
    return DOCUMENT_BODY
  }
  if (path.startsWith('/api/auth/') || path.startsWith('/api/invite/')) return DOOR_BODY
  return DEFAULT_BODY
}

async function hash(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * What an entry adds of its own.
 *
 * The live channel is the one route whose *implementation* is the runtime's: a Durable Object on
 * Cloudflare, a socket server on Node. It is mounted here, before the API's own 404, so the entry
 * can hand over its handlers without a second app or a path it has to remember.
 */
export interface AppExtras {
  /**
   * One handler: the entry's guard and its upgrade, composed by the entry. It answers the path
   * itself and never falls through, so the API's 404 stays for paths nobody claimed.
   */
  live?: Handler<{ Bindings: object }>
}

export function createApp(runtime: Runtime, extras: AppExtras = {}) {
  // `object` rather than a shape: the app never reads a binding itself. Whatever the runtime
  // passes arrives at `Runtime`, which is the only code that knows what a binding is.
  const app = new Hono<{ Bindings: object; Variables: { requestId: string } }>()

  // One last line for a route that did not expect its failure. The answer is the same on both
  // runtimes and says nothing about the internals; the detail goes to the process log, where an
  // operator can find it without it becoming a response body.
  app.onError((error, c) => {
    // The path, never the query: board and item ids live there, and a log is not the workspace.
    logError('request.failed', {
      requestId: c.get('requestId'),
      method: c.req.method,
      path: c.req.path,
      error,
    })
    return c.json({ error: 'something went wrong' }, 500)
  })

  /**
   * One id per request, on the answer as well as in the log, so a person reporting a failure and an
   * operator reading the log can point at the same line.
   */
  app.use('*', async (c, next) => {
    const id = requestId()
    c.set('requestId', id)
    await next()
    c.res.headers.set('x-request-id', id)
  })

  /**
   * The ceiling is chosen per request from the route, then applied by Hono's body limit, which
   * rejects a declared `Content-Length` before reading and counts a streamed body as it arrives.
   * Nothing below sees a body larger than its route's ceiling, so no handler has to read first and
   * check later.
   */
  app.use('*', async (c, next) => {
    const limit = bodyLimit({
      maxSize: bodyLimitFor(c.req.path),
      onError: (context) => context.json({ error: 'request body is too large' }, 413),
    })
    return limit(c, next)
  })

  /**
   * The baseline a browser needs, on both runtimes.
   *
   * The Cloudflare build also ships these in `public/_headers` for the static host; setting them in
   * the app means a self-hosted Node instance exposed directly is not naked, and the API gets the
   * same treatment as a page. A proxy may add HSTS at the TLS terminator; it should not have to
   * supply these. `connect-src` allows the live channel's socket, same-origin or upgraded.
   */
  const CONTENT_SECURITY_POLICY = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self' ws: wss:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')

  app.use('*', async (c, next) => {
    await next()
    const headers = c.res.headers
    headers.set('x-content-type-options', 'nosniff')
    headers.set('referrer-policy', 'strict-origin-when-cross-origin')
    headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()')
    headers.set('x-frame-options', 'DENY')
    // A route may narrow the policy itself (an uploaded file is served with a sandboxed one);
    // the default is the application's own baseline.
    if (!headers.has('content-security-policy')) headers.set('content-security-policy', CONTENT_SECURITY_POLICY)
    // An authenticated API answer is for this browser and this moment, never a shared cache.
    if (c.req.path.startsWith('/api/') || c.req.path.startsWith('/mcp') || c.req.path.startsWith('/scim/')) {
      headers.set('cache-control', 'private, no-store')
    }
  })

  /**
   * RFC 9116 disclosure metadata for this instance. The project's own site publishes the same file
   * at its root; an instance serves the preferred `/.well-known/` location itself, with the
   * project's channels by default and an operator's override when configured.
   */
  app.get('/.well-known/security.txt', (c) => {
    const base = publicBase(c.env) ?? new URL(c.req.url).origin
    const expires = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
    const body = [
      `Contact: ${securityContact(c.env)}`,
      `Expires: ${expires}`,
      `Canonical: ${base}/.well-known/security.txt`,
      `Policy: ${securityPolicyUrl(c.env)}`,
      'Preferred-Languages: en',
      '',
    ].join('\n')
    return c.body(body, 200, {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    })
  })

  /**
   * Whether this instance can serve. It asks the database rather than assuming, so a deployment
   * whose storage is misconfigured says so instead of answering 200 and failing later.
   */
  app.get('/api/health', async (c) => {
    const db = runtime.database(c.env)
    if (!db) return c.json({ ok: false, database: 'not configured' }, 503)
    try {
      await db.get('SELECT 1 AS one')
      return c.json({ ok: true, database: 'ok', ...(runtime.version ? { version: runtime.version } : {}) })
    } catch {
      return c.json({ ok: false, database: 'unreachable' }, 503)
    }
  })

  app.post('/api/errors', async (c) => {
    // The binding arrives with the database. Until then the endpoint says so rather than failing
    // in a way that looks like the app is broken.
    const db = runtime.database(c.env)
    if (!db) return c.json({ error: 'not configured' }, 503)

    const body = await c.req.text()
    if (body.length > MAX_BODY) return c.json({ error: 'too large' }, 413)

    let input: unknown
    try {
      input = JSON.parse(body)
    } catch {
      return c.json({ error: 'invalid json' }, 400)
    }
    const report = parseReport(input)
    if (!report) return c.json({ error: 'invalid report' }, 400)

    // The address is hashed with a salt: enough to slow a flood, not enough to identify anyone.
    const ipHash = await hash(`${runtime.clientIp(c.req.raw)}:${salt(c.env)}`)
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString()

    try {
      // The cap bounds the rate, not the table: distinct addresses and time would still grow it
      // forever. Retention is the same 90 days as the audit trail, and the sweep rides the write
      // that already opens this table; the shared periodic job does the same between reports.
      await pruneErrors(db)
      const recent = await db.get<{ n: number }>(
        'SELECT COUNT(*) AS n FROM errors WHERE ip_hash = ?1 AND at >= ?2',
        [ipHash, since],
      )
      if ((recent?.n ?? 0) >= PER_HOUR) return c.json({ error: 'too many reports' }, 429)

      await db.run(
        'INSERT INTO errors (message, stack, url, view, release, ua, ip_hash) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)',
        [report.message, report.stack, report.url, report.view, report.release, report.ua, ipHash],
      )
    } catch {
      // A database that cannot be reached is not the reporter's fault, and must not look like a
      // rejected report either.
      return c.json({ error: 'not configured' }, 503)
    }

    return c.body(null, 204)
  })

  // Accounts, on the same handler: two entries, one set of routes, whichever machine answers.
  app.route('/api/auth', authRoutes(runtime))
  app.route('/api/admin', adminRoutes(runtime))
  app.route('/api/admin', auditRoutes(runtime))
  app.route('/api/admin', webhookRoutes(runtime))
  app.route('/api/admin', backupRoutes(runtime))
  app.route('/api/admin/groups', groupsRoutes(runtime))
  app.route('/api/invite', inviteLinkRoutes(runtime))
  app.route('/api/me', meRoutes(runtime))
  app.route('/api/tokens', tokenRoutes(runtime))
  app.route('/api/admin', tokenAdminRoutes(runtime))
  app.route('/api/admin/workspace', workspaceMembersRoutes(runtime))
  app.route('/api/workspace', workspaceRoutes(runtime))
  app.route('/api/workspace', boardAccessRoutes(runtime))
  app.route('/api/workspace', watchRoutes(runtime))
  app.route('/api/workspace', attachmentRoutes(runtime))
  app.route('/api/mail', mailRoutes(runtime))
  // The supported surface (task 169): the same rules, a contract instead of a client's habits.
  app.route('/api/v1', v1Routes(runtime))
  // The third door (task 170): the same operations, spoken as MCP.
  app.route('/mcp', mcpRoutes(runtime))
  // The directory's door (task 168): provisioning, in SCIM's own shape.
  app.route('/scim/v2', scimRoutes(runtime))
  app.route('/api/admin/scim', scimAdminRoutes(runtime))
  // Creating a workspace, which is a new tenant rather than a write inside one.
  app.route('/api/workspaces', workspaceInstanceRoutes(runtime))

  // The live channel, if this entry has a transport for it. Before the catch-all below, because a
  // route registered after a `*` is a route that never runs.
  if (extras.live) app.get(LIVE_PATH, extras.live)

  // The endpoint answers POST; anything else is a method it does not have, not a path it does not
  // know — and saying so is what the endpoint did before it moved here.
  app.all('/api/errors', (c) => c.json({ error: 'method not allowed' }, 405))
  app.all('/api/*', (c) => c.json({ error: 'not found' }, 404))

  return app
}

export type App = ReturnType<typeof createApp>
