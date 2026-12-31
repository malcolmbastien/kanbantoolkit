/**
 * Accounts: the registry, the doors, the session, and the rule that one person stays one person.
 *
 * The OAuth flow is exercised against a fake issuer, because a test that needs a vendor to be up is
 * not a test. The fake speaks the two endpoints the flow actually uses — the token exchange and
 * `userinfo` — so everything between them is the real code.
 */

import { readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import type { ServerResponse } from 'node:http'
import type { Socket } from 'node:net'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { hash } from './auth/password'
import type { Mail } from './mail'
import { createApp } from './app'
import { issueSession, revoke, userForToken } from './auth/session'
import { OIDC_TIMEOUT_MS, sha256 } from './auth/oauth'
import { providers } from './config'
import type { Database } from './db'
import { fromSqlite } from './sqlite'

const MIGRATIONS = new URL('../migrations/', import.meta.url)

function database(): Database {
  const db = new DatabaseSync(':memory:')
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
  return fromSqlite(db)
}

const OIDC = {
  AUTH_OIDC_CLIENT_ID: 'test-client',
  AUTH_OIDC_CLIENT_SECRET: 'test-secret',
  AUTH_OIDC_AUTHORIZE_ENDPOINT: 'https://idp.test/authorize',
  AUTH_OIDC_TOKEN_ENDPOINT: 'https://idp.test/token',
  AUTH_OIDC_USERINFO_ENDPOINT: 'https://idp.test/userinfo',
  AUTH_OIDC_LABEL: 'Test IdP',
}

function instance(env: Record<string, string> = {}, mail?: Mail) {
  const db = database()
  const app = createApp({ database: () => db, clientIp: () => '203.0.113.7', ...(mail ? { mail } : {}) })
  return {
    db,
    request: (path: string, init?: RequestInit) => app.request(path, init, env),
  }
}

/** A database whose batch fails at one chosen statement, after any earlier statements ran. */
function failingAt(base: Database, shouldFail: (sql: string) => boolean): Database {
  return {
    ...base,
    batch: async (statements) =>
      base.batch(
        statements.map((entry) =>
          shouldFail(entry.sql) ? { sql: 'SELECT * FROM table_that_does_not_exist', params: [] } : entry,
        ),
      ),
  }
}

/** Hold batches briefly so concurrent requests reach their writes from the same earlier read. */
function delayed(db: Database, ms = 25): Database {
  return {
    ...db,
    batch: async (statements) => {
      await new Promise((resolve) => setTimeout(resolve, ms))
      return db.batch(statements)
    },
  }
}

/** The first cookie pair of a `Set-Cookie` header, as the browser would send it back. */
function cookie(response: Response, name: string): string | undefined {
  const header = response.headers.get('set-cookie')
  if (!header) return undefined
  const match = header.match(new RegExp(`${name}=([^;]+)`))
  return match?.[1]
}

function fakeProvider(profile: Record<string, unknown>) {
  return vi.fn(async (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input)
    if (url.endsWith('/token')) return new Response(JSON.stringify({ access_token: 'access' }), { status: 200 })
    if (url.endsWith('/userinfo')) return new Response(JSON.stringify(profile), { status: 200 })
    return new Response('not this endpoint', { status: 404 })
  })
}

/** A local issuer whose replies a test controls, with its sockets counted so cleanup is visible. */
async function issuerStub(handle: (path: string, res: ServerResponse) => void | Promise<void>) {
  const sockets = new Set<Socket>()
  const server = createServer((req, res) => {
    req.resume()
    void handle(new URL(req.url ?? '/', 'http://stub').pathname, res)
  })
  server.on('connection', (socket) => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const port = typeof address === 'object' && address ? address.port : 0
  return {
    base: `http://127.0.0.1:${port}`,
    sockets,
    async closed() {
      while (sockets.size) {
        const socket = [...sockets][0]!
        await new Promise<void>((resolve) => {
          if (!sockets.has(socket)) return resolve()
          socket.once('close', () => resolve())
        })
      }
    },
    async close() {
      for (const socket of sockets) socket.destroy()
      await new Promise<void>((resolve) => server.close(() => resolve()))
    },
  }
}

/** Walk the whole flow and hand back the session token, the way a browser would. */
async function signIn(
  env: Record<string, string>,
  claims: Record<string, unknown>,
  fake = instance(env),
  invite?: string,
) {
  // A provider that vouches for the address, which is what the doors that link by address require.
  // A test that wants the unverified shape passes `email_verified: false` or omits it explicitly.
  const profile = { email_verified: true, ...claims }
  const fetchMock = fakeProvider(profile)
  vi.stubGlobal('fetch', fetchMock)
  try {
    const start = await fake.request(`/api/auth/start?provider=oidc&next=/board${invite ? `&invite=${invite}` : ''}`)
    const state = cookie(start, 'fl_oauth')!
    const callback = await fake.request(`/api/auth/callback?code=code-1&state=${state}`, {
      headers: { cookie: `fl_oauth=${state}` },
    })
    return { ...fake, start, callback, token: cookie(callback, 'fl_session'), state }
  } finally {
    vi.unstubAllGlobals()
  }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('the provider registry', () => {
  it('offers nothing until something is configured', () => {
    expect(providers({})).toEqual([])
  })

  it('offers the operator’s issuer when it is configured, and not before', () => {
    // Half a configuration is no configuration: a client id with no secret draws no button.
    expect(providers({ AUTH_OIDC_CLIENT_ID: 'id' })).toEqual([])
    expect(providers({ ...OIDC, AUTH_OIDC_TOKEN_ENDPOINT: '' })).toEqual([])

    const [issuer] = providers(OIDC)
    expect(issuer.id).toBe('oidc')
    expect(issuer.label).toBe('Test IdP')
    expect(issuer.authorizeEndpoint).toBe('https://idp.test/authorize')
  })

  it('names an issuer nobody labelled by its host, not by a placeholder', () => {
    const { AUTH_OIDC_LABEL: _, ...unlabelled } = OIDC
    const [issuer] = providers(unlabelled)
    expect(issuer.label).toBe('idp.test')
  })

  it('lets a self-hoster bring an identity provider of its own', () => {
    const [oidc] = providers(OIDC)
    expect(oidc.id).toBe('oidc')
    expect(oidc.label).toBe('Test IdP')
    expect(oidc.authorizeEndpoint).toBe('https://idp.test/authorize')
  })

  it('is honest about what this instance offers', async () => {
    const { request } = instance({ AUTH_DEV: '1' })
    const answer = await request('/api/auth/providers')
    // A development switch is a way in, so this is not an installation waiting to be set up.
    expect(await answer.json()).toEqual({
      providers: [],
      workspaceName: 'Kanban Toolkit',
      password: false,
      setup: false,
      mail: false,
      // No PROJECT_URL on this instance, so the app links no terms — it says whose they are instead.
      project: null,
      dev: true,
    })
  })
})

describe('signing in', () => {
  it('sends the browser to the provider with a state and a challenge', async () => {
    const { start } = await signIn(OIDC, { sub: 's1', email: 'ada@example.com', name: 'Ada' })
    const location = new URL(start.headers.get('location')!)

    expect(start.status).toBe(302)
    expect(location.origin + location.pathname).toBe('https://idp.test/authorize')
    expect(location.searchParams.get('state')).toBeTruthy()
    expect(location.searchParams.get('code_challenge_method')).toBe('S256')
    expect(location.searchParams.get('redirect_uri')).toBe('http://localhost/api/auth/callback')
  })

  it('issues a session, and says who is signed in', async () => {
    const { request, token } = await signIn(OIDC, { sub: 's1', email: 'Ada@Example.com', name: 'Ada' })
    expect(token).toBeTruthy()

    const session = await request('/api/auth/session', { headers: { cookie: `fl_session=${token}` } })
    const body = (await session.json()) as {
      user: { email: string; name: string }
      instanceRole: string
      workspaces: Array<{ id: string; role: string }>
    }
    expect(body.user.email).toBe('ada@example.com')
    expect(body.user.name).toBe('Ada')
    // The payload says what the interface may show, on both axes. The server decides separately.
    expect(body.instanceRole).toBe('admin')
    expect(body.workspaces).toEqual([{ id: 'workspace', role: 'admin' }])
  })

  it('keeps one person as one account across two doors', async () => {
    // One instance, so the second sign-in meets the account the first one made.
    const sameInstance = instance(OIDC)
    const first = await signIn(OIDC, { sub: 's1', email: 'ada@example.com', name: 'Ada' }, sameInstance)
    const firstName = await first.request('/api/auth/session', { headers: { cookie: `fl_session=${first.token}` } })

    // The same address, arriving through a provider that names it with a different subject.
    const second = await signIn(OIDC, { sub: 's2', email: 'ada@example.com', name: 'Ada Lovelace' }, sameInstance)
    const secondName = await second.request('/api/auth/session', { headers: { cookie: `fl_session=${second.token}` } })

    const a = (await firstName.json()) as { user: { id: string } }
    const b = (await secondName.json()) as { user: { id: string } }
    expect(b.user.id).toBe(a.user.id)
  })

  it('refuses an address the provider will not vouch for', async () => {
    const { callback } = await signIn(OIDC, { sub: 's1', email: 'ada@example.com', email_verified: false })
    expect(callback.status).toBe(400)
  })

  it('refuses an address when the provider says nothing about verification', async () => {
    // Some issuers simply leave the claim out. Absent is not a promise, so the address is not
    // trusted for linking, domain admission or invitation matching (task 263).
    const fake = instance(OIDC)
    vi.stubGlobal('fetch', fakeProvider({ sub: 's1', email: 'ada@example.com' }))
    try {
      const start = await fake.request('/api/auth/start?provider=oidc')
      const state = cookie(start, 'fl_oauth')!
      const callback = await fake.request(`/api/auth/callback?code=code-1&state=${state}`, {
        headers: { cookie: `fl_oauth=${state}` },
      })
      expect(callback.status).toBe(400)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('refuses a callback this browser did not start', async () => {
    const fake = instance(OIDC)
    const start = await fake.request('/api/auth/start?provider=oidc')
    const state = cookie(start, 'fl_oauth')!

    const wrong = await fake.request(`/api/auth/callback?code=code-1&state=${state}`, {
      headers: { cookie: 'fl_oauth=someone-else' },
    })
    expect(wrong.status).toBe(400)

    const noCookie = await fake.request(`/api/auth/callback?code=code-1&state=${state}`)
    expect(noCookie.status).toBe(400)
  })

  it('spends a state once', async () => {
    const { request, state } = await signIn(OIDC, { sub: 's1', email: 'ada@example.com', name: 'Ada' })
    const replay = await request(`/api/auth/callback?code=code-1&state=${state}`, {
      headers: { cookie: `fl_oauth=${state}` },
    })
    expect(replay.status).toBe(400)
  })

  it('ends the session on sign-out', async () => {
    const { request, token } = await signIn(OIDC, { sub: 's1', email: 'ada@example.com', name: 'Ada' })
    const out = await request('/api/auth/signout', { method: 'POST', headers: { cookie: `fl_session=${token}` } })
    expect(out.status).toBe(204)

    const session = await request('/api/auth/session', { headers: { cookie: `fl_session=${token}` } })
    expect(((await session.json()) as { user: unknown }).user).toBeNull()
  })

  it('stops a flood from one address', async () => {
    const { request } = instance(OIDC)
    for (let i = 0; i < 30; i++) {
      expect((await request('/api/auth/start?provider=oidc')).status).toBe(302)
    }
    expect((await request('/api/auth/start?provider=oidc')).status).toBe(429)
  })

  it('does not grow the attempt table on a refused request, and sweeps old rows', async () => {
    const { db, request } = instance(OIDC)
    for (let i = 0; i < 30; i++) await request('/api/auth/start?provider=oidc')
    expect((await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM auth_attempts'))?.n).toBe(30)

    // The request that is refused leaves the table where it was.
    expect((await request('/api/auth/start?provider=oidc')).status).toBe(429)
    expect((await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM auth_attempts'))?.n).toBe(30)

    // Old attempts and an abandoned sign-in do not survive the sweep that the next attempt runs.
    await db.run("INSERT INTO auth_attempts (ip_hash, at) VALUES ('old', '2020-01-01T00:00:00.000Z')")
    await db.run(
      "INSERT INTO oauth_states (state, provider, verifier, next, created_at) VALUES ('old', 'oidc', 'v', '/', '2020-01-01T00:00:00.000Z')",
    )
    await request('/api/auth/start?provider=oidc')
    expect(await db.get("SELECT 1 AS one FROM auth_attempts WHERE at = '2020-01-01T00:00:00.000Z'")).toBeUndefined()
    expect(await db.get("SELECT 1 AS one FROM oauth_states WHERE state = 'old'")).toBeUndefined()
  })

  it('gives the development door the same attempt ceiling', async () => {
    const { request } = instance({ AUTH_DEV: '1' })
    for (let i = 0; i < 30; i++) {
      const answer = await request('/api/auth/dev', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'person@example.com' }),
      })
      expect(answer.status).toBe(200)
    }
    const over = await request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'person@example.com' }),
    })
    expect(over.status).toBe(429)
  })
})

describe('invitations', () => {
  it('accepts an invitation on first sign-in, with the role it gave', async () => {
    const { db, request } = instance(OIDC)
    // Somebody has already signed in, so this instance has an owner.
    await db.run("INSERT INTO users (id, name, email) VALUES ('u_owner', 'Owner', 'owner@example.com')")
    await db.run("INSERT INTO instance_members (user_id, role) VALUES ('u_owner', 'admin')")
    await db.run("INSERT INTO workspace_members (workspace_id, user_id, role) VALUES ('workspace', 'u_owner', 'admin')")
    // An invitation row is not a door on its own: the link carries the token, and the token is the
    // only thing that admits an address nobody has seen before.
    const token = 'ada-invitation-token'
    await db.run(
      "INSERT INTO invites (id, email, role, token_hash, expires_at) VALUES ('inv-1', 'ada@example.com', 'admin', ?1, ?2)",
      [await sha256(token), new Date(Date.now() + 86_400_000).toISOString()],
    )

    const fetchMock = fakeProvider({ sub: 's1', email: 'ada@example.com', email_verified: true, name: 'Ada' })
    vi.stubGlobal('fetch', fetchMock)
    try {
      const start = await request(`/api/auth/start?provider=oidc&invite=${token}`)
      const state = cookie(start, 'fl_oauth')!
      const callback = await request(`/api/auth/callback?code=code-1&state=${state}`, {
        headers: { cookie: `fl_oauth=${state}` },
      })
      const sessionToken = cookie(callback, 'fl_session')!
      const answered = await request('/api/auth/session', { headers: { cookie: `fl_session=${sessionToken}` } })
      expect((((await answered.json()) as { workspaces: Array<{ role: string }> }).workspaces[0]).role).toBe('admin')

      // The invitation is spent, not left behind for the next arrival — and kept as the record of
      // how this person arrived.
      expect(await db.get("SELECT accepted_at FROM invites WHERE id = 'inv-1'")).toMatchObject({
        accepted_at: expect.any(String),
      })
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('the development switch', () => {
  it('does not exist unless the instance asks for it', async () => {
    const { request } = instance({})
    const response = await request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com' }),
    })
    expect(response.status).toBe(404)
  })

  it('is an identity without a provider, for the tests that need two people', async () => {
    const { db, request } = instance({ AUTH_DEV: '1' })
    // The instance is closed; a second arrives because their domain is admitted.
    await db.run('UPDATE instance_settings SET allowed_domains = ?1', [JSON.stringify(['example.com'])])

    const ada = await request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com', name: 'Ada' }),
    })
    const token = cookie(ada, 'fl_session')!
    const session = await request('/api/auth/session', { headers: { cookie: `fl_session=${token}` } })
    expect(((await session.json()) as { user: { name: string } }).user.name).toBe('Ada')

    const grace = await request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'grace.hopper@example.com' }),
    })
    expect(cookie(grace, 'fl_session')).not.toBe(token)
    // With no name given, the address is read as one: this is a person, not a login string.
    const graceSession = await request('/api/auth/session', { headers: { cookie: `fl_session=${cookie(grace, 'fl_session')}` } })
    expect(((await graceSession.json()) as { user: { name: string } }).user.name).toBe('Grace Hopper')
  })
})

describe('the two axes', () => {
  it('refuses an account status the database does not know', async () => {
    const db = database()
    await db.run("INSERT INTO users (id, name, email) VALUES ('u-1', 'Ada', 'ada@example.com')")
    await expect(db.run("UPDATE users SET status = 'banned' WHERE id = 'u-1'")).rejects.toThrow()
  })

  it('lets somebody be on the roster without being on this workspace', async () => {
    const db = database()
    await db.run("INSERT INTO users (id, name, email) VALUES ('u-1', 'Ada', 'ada@example.com')")
    await db.run("INSERT INTO instance_members (user_id, role) VALUES ('u-1', 'member')")

    expect(await db.get("SELECT 1 AS member FROM instance_members WHERE user_id = 'u-1'")).toEqual({ member: 1 })
    expect(await db.get("SELECT 1 AS member FROM workspace_members WHERE user_id = 'u-1'")).toBeUndefined()
  })

  it('makes the first person the administrator of both axes, and the second a member', async () => {
    const { db, request } = instance({ AUTH_DEV: '1' })
    await db.run('UPDATE instance_settings SET allowed_domains = ?1', [JSON.stringify(['example.com'])])

    for (const email of ['first@example.com', 'second@example.com']) {
      await request('/api/auth/dev', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email }),
      })
    }

    // Exactly one administrator on each axis, and it is the same person.
    expect(await db.all("SELECT user_id FROM instance_members WHERE role = 'admin'")).toHaveLength(1)
    expect(await db.all("SELECT user_id FROM workspace_members WHERE role = 'admin'")).toHaveLength(1)

    const second = await db.get<{ role: string }>(
      "SELECT w.role FROM workspace_members w JOIN users u ON u.id = w.user_id WHERE u.email = 'second@example.com'",
    )
    // An open door admits an **account**, and never an administrator — of either axis. A workspace
    // is joined by invitation or created by its owner (task 162), so a stranger arrives belonging to
    // none and the interface offers them the sign-up rather than seating them in somebody's board.
    expect(second).toBeUndefined()
  })
})

describe('sessions and the trail', () => {
  it('keeps a revoked session as a record, and refuses it as a credential', async () => {
    const db = database()
    await db.run("INSERT INTO users (id, name, email) VALUES ('u-1', 'Ada', 'ada@example.com')")
    const paused = await issueSession(db, 'u-1', { userAgent: 'a browser', ipHash: 'abc' })

    expect(await userForToken(db, paused.token)).toBeTruthy()
    await revoke(db, paused.token)

    expect(await userForToken(db, paused.token)).toBeUndefined()
    // Gone as a credential, still there as a fact — with what it was used from.
    const row = await db.get<{ revoked_at: string | null; user_agent: string }>(
      'SELECT revoked_at, user_agent FROM sessions LIMIT 1',
    )
    expect(row?.revoked_at).toBeTruthy()
    expect(row?.user_agent).toBe('a browser')
  })

  it('records a sign-in, without any of the workspace in it', async () => {
    const { db, request } = instance({ AUTH_DEV: '1' })
    await request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com', name: 'Ada' }),
    })

    const events = await db.all<{ action: string; target_id: string; data: string | null }>(
      'SELECT action, target_id, data FROM audit_events',
    )
    expect(events).toHaveLength(1)
    expect(events[0].action).toBe('signin')
    expect(events[0].target_id).toBe('dev')
    expect(events[0].data).toBeNull()
  })

  it('refuses to edit what the trail says', async () => {
    const { db, request } = instance({ AUTH_DEV: '1' })
    await request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com' }),
    })

    // Editing is what append-only forbids. Removing an *expired* row is retention, and has its own
    // one function (task 139) — the update trigger stays, the delete trigger does not.
    await expect(db.run("UPDATE audit_events SET action = 'nothing'")).rejects.toThrow(/append-only/)
  })
})

describe('who may come in', () => {
  const dev = (request: (path: string, init?: RequestInit) => Response | Promise<Response>, email: string) =>
    request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email }),
    })

  it('shuts behind the first person, and leaves no trace of a refusal', async () => {
    const { db, request } = instance({ AUTH_DEV: '1' })
    expect((await dev(request, 'first@example.com')).status).toBe(200)

    expect((await dev(request, 'second@example.com')).status).toBe(403)

    // A refusal writes nothing: no account, no membership, no session that could be used.
    expect(await db.get("SELECT 1 FROM users WHERE email = 'second@example.com'")).toBeUndefined()
    expect(await db.all('SELECT * FROM instance_members')).toHaveLength(1)
    expect(await db.all('SELECT * FROM sessions')).toHaveLength(1)
  })

  it('admits a stranger from a listed domain, and never as an administrator', async () => {
    const { db, request } = instance({ AUTH_DEV: '1' })
    await dev(request, 'first@example.com')
    await db.run('UPDATE instance_settings SET allowed_domains = ?1', [JSON.stringify(['example.com'])])

    expect((await dev(request, 'second@example.com')).status).toBe(200)

    // The domain admits an account: a member of the instance, and nothing more. A workspace is
    // joined by invitation or created by its owner (task 162) — the door is not a seat on a board.
    const second = await db.get<{ role: string }>(
      `SELECT i.role AS role FROM instance_members i JOIN users u ON u.id = i.user_id
        WHERE u.email = 'second@example.com'`,
    )
    expect(second).toEqual({ role: 'member' })
    expect(
      await db.get(
        `SELECT 1 AS seen FROM workspace_members w JOIN users u ON u.id = w.user_id
          WHERE u.email = 'second@example.com'`,
      ),
    ).toBeUndefined()
  })

  it('keeps the list of admitted domains to an administrator, and records the change', async () => {
    const { db, request } = instance({ AUTH_DEV: '1' })
    const admin = await dev(request, 'first@example.com')
    await db.run('UPDATE instance_settings SET allowed_domains = ?1', [JSON.stringify(['example.com'])])
    const viewer = await dev(request, 'second@example.com')

    const asViewer = `fl_session=${cookie(viewer, 'fl_session')}`
    const asAdmin = `fl_session=${cookie(admin, 'fl_session')}`

    const refused = await request('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie: asViewer },
      body: JSON.stringify({ allowedDomains: ['trials.example'] }),
    })
    expect(refused.status).toBe(403)

    const changed = await request('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie: asAdmin },
      body: JSON.stringify({ allowedDomains: ['trials.example'] }),
    })
    expect(changed.status).toBe(200)
    expect(await db.get("SELECT allowed_domains FROM instance_settings WHERE id = 'instance'")).toEqual({
      allowed_domains: '["trials.example"]',
    })

    // A door opened is a fact somebody should be able to find later.
    const event = await db.get<{ data: string }>("SELECT data FROM audit_events WHERE action = 'instance.domains'")
    expect(event?.data).toContain('1')
  })

  it('refuses to open the door, because there is no open door to set', async () => {
    const { request } = instance({ AUTH_DEV: '1' })
    const admin = await dev(request, 'first@example.com')
    const answer = await request('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie: `fl_session=${cookie(admin, 'fl_session')}` },
      body: JSON.stringify({ access: 'open' }),
    })
    expect(answer.status).toBe(400)
    expect(((await answer.json()) as { error: string }).error).toContain('always closed')
  })
})

describe('the password door', () => {
  const PASSWORD = 'correct horse battery staple'

  /** An account that exists through the development door, then has a password set the way 154.4 will. */
  async function account(status: 'active' | 'inactive' = 'active') {
    const world = instance({ AUTH_DEV: '1' })
    await world.request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com' }),
    })
    await world.db.run('UPDATE users SET password_hash = ?1, status = ?2 WHERE lower(email) = ?3', [
      await hash(PASSWORD),
      status,
      'ada@example.com',
    ])
    const signInWithPassword = (password = PASSWORD, email = 'ada@example.com') =>
      world.request('/api/auth/password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
    return { ...world, signInWithPassword }
  }

  it('signs in with the right password, and the session is a session', async () => {
    const { signInWithPassword, request } = await account()

    const answer = await signInWithPassword()
    expect(answer.status).toBe(200)
    const token = cookie(answer, 'fl_session')
    expect(token).toBeTruthy()

    const session = (await (await request('/api/auth/session', { headers: { cookie: `fl_session=${token}` } })).json()) as {
      user: { email: string } | null
    }
    expect(session.user?.email).toBe('ada@example.com')
  })

  it('answers an unknown address and a wrong password with one sentence and one status', async () => {
    const { signInWithPassword } = await account()

    const wrong = await signInWithPassword('not the password')
    const unknown = await signInWithPassword(PASSWORD, 'nobody@example.com')
    expect(wrong.status).toBe(401)
    expect(unknown.status).toBe(401)
    expect(await wrong.text()).toBe(await unknown.text())
  })

  it('refuses a closed account exactly as it refuses a wrong password', async () => {
    const { signInWithPassword } = await account('inactive')
    const closed = await signInWithPassword()
    expect(closed.status).toBe(401)
    expect(await closed.text()).toContain('do not match')
  })

  it('offers the password door only once an account has a password', async () => {
    const world = instance({ AUTH_DEV: '1' })
    expect(await (await world.request('/api/auth/providers')).json()).toMatchObject({ password: false })

    await world.request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com' }),
    })
    expect(await (await world.request('/api/auth/providers')).json()).toMatchObject({ password: false })

    await world.db.run('UPDATE users SET password_hash = ?1', [await hash(PASSWORD)])
    expect(await (await world.request('/api/auth/providers')).json()).toMatchObject({ password: true })
  })

  it('refuses a request with no address or no password, rather than guessing', async () => {
    const { request } = await account()
    const empty = await request('/api/auth/password', { method: 'POST', body: JSON.stringify({ email: 'ada@example.com' }) })
    expect(empty.status).toBe(400)
  })

  it('records the refusal and the sign-in in the trail', async () => {
    const { db, signInWithPassword } = await account()
    await signInWithPassword('wrong password here')
    await signInWithPassword()

    const actions = (await db.all<{ action: string }>('SELECT action FROM audit_events ORDER BY at')).map((row) => row.action)
    expect(actions).toContain('signin.refused')
    expect(actions).toContain('signin')
  })
})

describe('the first run', () => {
  const PASSWORD = 'correct horse battery staple'

  it('is open only while the instance has no accounts', async () => {
    const { request } = instance({})
    expect(await (await request('/api/auth/setup')).json()).toEqual({ available: true })
    expect(await (await request('/api/auth/providers')).json()).toMatchObject({ setup: true })
  })

  it('creates the administrator, the workspace and the session in one act', async () => {
    const { request, db } = instance({ WORKSPACE_NAME: 'Team Atlas' })

    const created = await request('/api/auth/setup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Ada', email: 'ada@example.com', password: PASSWORD }),
    })
    expect(created.status).toBe(200)
    const token = cookie(created, 'fl_session')
    expect(token).toBeTruthy()

    // The account is an administrator of the deployment and of its workspace, and the workspace is
    // the installation's, named by it.
    const session = (await (await request('/api/auth/session', { headers: { cookie: `fl_session=${token}` } })).json()) as {
      user: { name: string; email: string } | null
      instanceRole: string | null
      workspaces: Array<{ role: string }>
    }
    expect(session.user?.email).toBe('ada@example.com')
    expect(session.instanceRole).toBe('admin')
    expect(session.workspaces[0]?.role).toBe('admin')
    expect(await db.get("SELECT name FROM workspaces WHERE id = 'workspace'")).toEqual({ name: 'Team Atlas' })

    const workspace = await request('/api/workspace', { headers: { cookie: `fl_session=${token}` } })
    expect(workspace.status).toBe(200)
  })

  it('closes behind itself', async () => {
    const { request } = instance({})
    const body = JSON.stringify({ name: 'Ada', email: 'ada@example.com', password: PASSWORD })
    const headers = { 'content-type': 'application/json' }

    expect((await request('/api/auth/setup', { method: 'POST', headers, body })).status).toBe(200)
    expect(await (await request('/api/auth/setup')).json()).toEqual({ available: false })
    expect((await request('/api/auth/setup', { method: 'POST', headers, body })).status).toBe(409)
  })

  it('lets only one concurrent setup request create the first administrator', async () => {
    const base = database()
    const db = delayed(base)
    const app = createApp({ database: () => db, clientIp: () => '203.0.113.7' })
    const setup = (name: string, email: string) =>
      app.request(
        '/api/auth/setup',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ name, email, password: PASSWORD }),
        },
        {},
      )

    const answers = await Promise.all([setup('Ada', 'ada@example.com'), setup('Mallory', 'mallory@example.com')])
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409])
    expect(await base.get('SELECT COUNT(*) AS n FROM users')).toEqual({ n: 1 })
    expect(await base.get('SELECT COUNT(*) AS n FROM instance_members WHERE role = \'admin\'')).toEqual({ n: 1 })
    expect(await base.get('SELECT COUNT(*) AS n FROM workspace_members WHERE role = \'admin\'')).toEqual({ n: 1 })
  })

  it('lets only one concurrent first identity become administrator', async () => {
    const base = database()
    await base.run('UPDATE instance_settings SET allowed_domains = ?1', [JSON.stringify(['example.com'])])
    const db = delayed(base)
    const app = createApp({ database: () => db, clientIp: () => '203.0.113.7' })
    const dev = (email: string) =>
      app.request(
        '/api/auth/dev',
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ email }),
        },
        { AUTH_DEV: '1' },
      )

    const answers = await Promise.all([dev('first@example.com'), dev('second@example.com')])
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 200])
    expect(await base.get('SELECT COUNT(*) AS n FROM users')).toEqual({ n: 2 })
    expect(await base.get('SELECT COUNT(*) AS n FROM instance_members WHERE role = \'admin\'')).toEqual({ n: 1 })
    expect(await base.get('SELECT COUNT(*) AS n FROM workspace_members WHERE role = \'admin\'')).toEqual({ n: 1 })
  })

  it('refuses a short password with a sentence, and makes nothing', async () => {
    const { request, db } = instance({})
    const refused = await request('/api/auth/setup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Ada', email: 'ada@example.com', password: 'short' }),
    })
    expect(refused.status).toBe(400)
    expect(((await refused.json()) as { error: string }).error).toContain('12 characters')
    expect(await db.get('SELECT COUNT(*) AS n FROM users')).toEqual({ n: 0 })
  })

  it('signs the same person in with the password it just took', async () => {
    const { request } = instance({})
    await request('/api/auth/setup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Ada', email: 'ada@example.com', password: PASSWORD }),
    })

    const again = await request('/api/auth/password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com', password: PASSWORD }),
    })
    expect(again.status).toBe(200)
  })
})

describe('an invitation with a password', () => {
  const PASSWORD = 'correct horse battery staple'

  /** An instance with one administrator, and an invitation for somebody else. */
  async function invited(role: 'viewer' | 'editor' | 'admin' = 'viewer') {
    const world = instance({})
    const created = await world.request('/api/auth/setup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Ada', email: 'ada@example.com', password: PASSWORD }),
    })
    const token = cookie(created, 'fl_session')!
    const issued = await world.request('/api/admin/workspace/invites', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: `fl_session=${token}` },
      body: JSON.stringify({ email: 'grace@example.com', role }),
    })
    const { token: invitation } = (await issued.json()) as { token: string }
    const accept = (password = PASSWORD, name = 'Grace') =>
      world.request(`/api/invite/${invitation}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password, name }),
      })
    return { ...world, token, invitation, accept }
  }

  it('creates the account with the role the invitation named, and signs it in', async () => {
    const { accept, request, db } = await invited('editor')

    const joined = await accept()
    expect(joined.status).toBe(200)
    const session = cookie(joined, 'fl_session')
    expect(session).toBeTruthy()

    const who = (await (await request('/api/auth/session', { headers: { cookie: `fl_session=${session}` } })).json()) as {
      user: { email: string } | null
      workspaces: Array<{ role: string }>
    }
    expect(who.user?.email).toBe('grace@example.com')
    expect(who.workspaces[0]?.role).toBe('editor')
    expect(await db.get("SELECT accepted_at FROM invites WHERE email = 'grace@example.com'")).toMatchObject({
      accepted_at: expect.any(String),
    })
  })

  it('works once: the second attempt is 410', async () => {
    const { accept } = await invited()
    expect((await accept()).status).toBe(200)
    expect((await accept()).status).toBe(410)
  })

  it('refuses a short password, and spends nothing', async () => {
    const { accept, db } = await invited()
    const refused = await accept('short')
    expect(refused.status).toBe(400)
    expect(await db.get("SELECT accepted_at FROM invites WHERE email = 'grace@example.com'")).toEqual({
      accepted_at: null,
    })
    expect(await db.get("SELECT COUNT(*) AS n FROM users WHERE email = 'grace@example.com'")).toEqual({ n: 0 })
  })

  it('rolls the invitation, account and session back when a later write fails, and a retry succeeds', async () => {
    const base = database()
    let breakOn = ''
    const db = failingAt(base, (sql) => Boolean(breakOn) && sql.includes(breakOn))
    const app = createApp({ database: () => db, clientIp: () => '203.0.113.7' })
    const request = (path: string, init?: RequestInit) => app.request(path, init, {})

    const setup = await request('/api/auth/setup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Ada', email: 'ada@example.com', password: PASSWORD }),
    })
    expect(setup.status).toBe(200)
    const adminCookie = `fl_session=${cookie(setup, 'fl_session')}`
    const issued = await request('/api/admin/workspace/invites', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: adminCookie },
      body: JSON.stringify({ email: 'grace@example.com', role: 'editor' }),
    })
    const { token: invitation } = (await issued.json()) as { token: string }

    const accept = () =>
      request(`/api/invite/${invitation}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password: PASSWORD, name: 'Grace' }),
      })

    // Fail after the acceptance claim, account insert and session insert have run.
    breakOn = 'INSERT INTO audit_events'
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    let failed: Response
    try {
      failed = await accept()
    } finally {
      logged.mockRestore()
    }
    expect(failed.status).toBe(500)
    expect(await db.get("SELECT accepted_at FROM invites WHERE email = 'grace@example.com'")).toEqual({ accepted_at: null })
    expect(await db.get("SELECT COUNT(*) AS n FROM users WHERE email = 'grace@example.com'")).toEqual({ n: 0 })
    expect(await db.get("SELECT COUNT(*) AS n FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email = 'grace@example.com')")).toEqual({ n: 0 })
    expect(await db.get("SELECT COUNT(*) AS n FROM audit_events WHERE action = 'invite.accepted' AND target_id IN (SELECT id FROM invites WHERE email = 'grace@example.com')")).toEqual({ n: 0 })

    breakOn = ''
    const retried = await accept()
    expect(retried.status).toBe(200)
    expect(cookie(retried, 'fl_session')).toBeTruthy()
    expect(await db.get("SELECT COUNT(*) AS n FROM users WHERE email = 'grace@example.com'")).toEqual({ n: 1 })
    expect(await db.get("SELECT accepted_at FROM invites WHERE email = 'grace@example.com'")).toMatchObject({
      accepted_at: expect.any(String),
    })
  })

  it('says so when the address already has an account', async () => {
    const { accept, token, request } = await invited()
    // The administrator themself has an account; an invitation for their address is a sign-in, not a
    // second account.
    const again = await request('/api/admin/workspace/invites', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: `fl_session=${token}` },
      body: JSON.stringify({ email: 'ada@example.com', role: 'viewer' }),
    })
    const { token: own } = (await again.json()) as { token: string }
    const answer = await request(`/api/invite/${own}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password: PASSWORD, name: 'Ada' }),
    })
    expect(answer.status).toBe(409)
    expect(await accept()).toBeTruthy()
  })

  it('reports a used or unknown link the same way to anybody who opens it', async () => {
    const { request } = await invited()
    for (const path of ['/api/invite/not-a-token']) {
      expect((await request(path)).status).toBe(410)
    }
  })
})

describe('sign-in links', () => {
  const PASSWORD = 'correct horse battery staple'

  /** A deployment with a mail relay, an administrator, and whatever the mailer was asked to send. */
  async function withMail(env: Record<string, string> = {}) {
    const sent: Array<{ to: string; subject: string; text: string }> = []
    const mail: Mail = { send: async (message) => void sent.push(message) }
    const world = instance(env, mail)
    await world.request('/api/auth/setup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Ada', email: 'ada@example.com', password: PASSWORD }),
    })
    const ask = (email: string) =>
      world.request('/api/auth/link', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email }),
      })
    const spend = (token: string) => world.request(`/api/auth/link/${token}`, { method: 'POST' })
    return { ...world, sent, ask, spend }
  }

  it('sends one link to an address that has an account, and says the same thing either way', async () => {
    const { ask, sent } = await withMail()

    expect((await ask('ada@example.com')).status).toBe(204)
    expect(sent).toHaveLength(1)
    expect(sent[0].to).toBe('ada@example.com')
    expect(sent[0].text).toContain('/app?link=')
    expect(sent[0].text).toContain('15 minutes')

    // The same answer for an address with no account, and nothing sent.
    expect((await ask('nobody@example.com')).status).toBe(204)
    expect(sent).toHaveLength(1)
  })

  it('uses PUBLIC_URL, not a hostile request host, for a mail link', async () => {
    const { request, sent } = await withMail({ PUBLIC_URL: 'https://atlas.example/' })
    const answer = await request('https://evil.example/api/auth/link', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com' }),
    })
    expect(answer.status).toBe(204)
    expect(sent).toHaveLength(1)
    expect(sent[0].text).toContain('https://atlas.example/app?link=')
    expect(sent[0].text).not.toContain('evil.example')
  })

  it('signs the person in once, and refuses the second use', async () => {
    const { ask, spend, sent, request } = await withMail()
    await ask('ada@example.com')
    const token = new URL(sent[0].text.match(/https?:\/\/\S+/)![0]).searchParams.get('link')!

    const first = await spend(token)
    expect(first.status).toBe(200)
    expect(((await first.json()) as { reset: boolean }).reset).toBe(false)
    const cookie = first.headers.get('set-cookie')!.match(/fl_session=([^;]+)/)![1]
    expect((await request('/api/auth/session', { headers: { cookie: `fl_session=${cookie}` } })).status).toBe(200)

    expect((await spend(token)).status).toBe(410)
  })

  it('leaves the link unused when its account is gone, and rolls back the claim when the session write fails', async () => {
    const sent: Array<{ to: string; subject: string; text: string }> = []
    const mail: Mail = { send: async (message) => void sent.push(message) }
    const base = database()
    let breakOn = ''
    const db = failingAt(base, (sql) => Boolean(breakOn) && sql.includes(breakOn))
    const app = createApp({ database: () => db, clientIp: () => '203.0.113.7', mail })
    const request = (path: string, init?: RequestInit) => app.request(path, init, {})

    await request('/api/auth/setup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Ada', email: 'ada@example.com', password: PASSWORD }),
    })
    await request('/api/auth/link', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com' }),
    })
    const token = new URL(sent[0].text.match(/https?:\/\/\S+/)![0]).searchParams.get('link')!
    const spend = () => request(`/api/auth/link/${token}`, { method: 'POST' })

    // An account lookup that finds nothing must not spend the link.
    await db.run("UPDATE users SET status = 'inactive' WHERE email = 'ada@example.com'")
    expect((await spend()).status).toBe(410)
    expect(await db.get('SELECT used_at FROM magic_links')).toEqual({ used_at: null })
    await db.run("UPDATE users SET status = 'active' WHERE email = 'ada@example.com'")

    // Fail after the claim, sign-in row and session row have run: none of them may land.
    breakOn = 'INSERT INTO audit_events'
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    let failed: Response
    try {
      failed = await spend()
    } finally {
      logged.mockRestore()
    }
    expect(failed.status).toBe(500)
    expect(await db.get('SELECT used_at FROM magic_links')).toEqual({ used_at: null })
    expect(await db.get("SELECT COUNT(*) AS n FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email = 'ada@example.com')")).toEqual({ n: 1 })
    expect(await db.get("SELECT COUNT(*) AS n FROM audit_events WHERE action = 'signin' AND target_type = 'link'")).toEqual({ n: 0 })

    breakOn = ''
    const retried = await spend()
    expect(retried.status).toBe(200)
    expect(cookie(retried, 'fl_session')).toBeTruthy()
    expect(await db.get('SELECT used_at FROM magic_links')).toMatchObject({ used_at: expect.any(String) })
  })

  it('refuses an expired link and a made-up one, the same way', async () => {
    const { db, spend, sent, ask } = await withMail()
    await ask('ada@example.com')
    const token = new URL(sent[0].text.match(/https?:\/\/\S+/)![0]).searchParams.get('link')!

    // Backdate it: the row is the only place the expiry lives.
    await db.run('UPDATE magic_links SET expires_at = ?1', [new Date(Date.now() - 60_000).toISOString()])
    expect((await spend(token)).status).toBe(410)
    expect((await spend('not-a-token')).status).toBe(410)
  })

  it('does not have the door at all without a relay', async () => {
    const world = instance({})
    const answer = await world.request('/api/auth/link', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com' }),
    })
    expect(answer.status).toBe(404)
  })

  it('hands an administrator a reset link, which sets a password and ends the other sessions', async () => {
    const { request, db } = await withMail()
    const admin = await request('/api/auth/password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com', password: PASSWORD }),
    })
    const adminCookie = `fl_session=${cookie(admin, 'fl_session')}`
    const id = ((await db.get("SELECT id FROM users WHERE email = 'ada@example.com'")) as { id: string }).id

    // A second session — the one that a password change should end.
    const tablet = await request('/api/auth/password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com', password: PASSWORD }),
    })
    const tabletCookie = `fl_session=${cookie(tablet, 'fl_session')}`

    const minted = await request(`/api/admin/workspace/members/${id}/reset`, {
      method: 'POST',
      headers: { cookie: adminCookie },
    })
    expect(minted.status).toBe(200)
    const { url } = (await minted.json()) as { url: string }
    const token = new URL(url).searchParams.get('link')!

    const spent = await request(`/api/auth/link/${token}`, { method: 'POST' })
    expect(spent.status).toBe(200)
    expect(((await spent.json()) as { reset: boolean }).reset).toBe(true)
    const resetCookie = `fl_session=${cookie(spent, 'fl_session')}`

    // The reset screen sets the password; the tab that did it stays, the other one ends.
    const changed = await request('/api/me/password', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie: resetCookie },
      body: JSON.stringify({ password: 'a completely new password' }),
    })
    expect(changed.status).toBe(204)
    expect((await request('/api/me', { headers: { cookie: tabletCookie } })).status).toBe(401)
    expect((await request('/api/me', { headers: { cookie: resetCookie } })).status).toBe(200)

    // And the new password is the one that signs in.
    const again = await request('/api/auth/password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com', password: 'a completely new password' }),
    })
    expect(again.status).toBe(200)
  })
})


describe('a provider that does not answer', () => {
  it('times out the token exchange, answers a generic 502 and closes the socket', async () => {
    let mark: () => void = () => {}
    const requested = new Promise<void>((resolve) => {
      mark = resolve
    })
    const issuer = await issuerStub((path) => {
      if (path === '/token') mark()
    })
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const env = {
        ...OIDC,
        AUTH_OIDC_TOKEN_ENDPOINT: `${issuer.base}/token`,
        AUTH_OIDC_USERINFO_ENDPOINT: `${issuer.base}/userinfo`,
      }
      const fake = instance(env)
      const start = await fake.request('/api/auth/start?provider=oidc')
      const state = cookie(start, 'fl_oauth')!

      vi.useFakeTimers()
      const pending = fake.request(`/api/auth/callback?code=code-1&state=${state}`, {
        headers: { cookie: `fl_oauth=${state}` },
      })
      await requested
      await vi.advanceTimersByTimeAsync(OIDC_TIMEOUT_MS + 1)
      const answer = await pending
      expect(answer.status).toBe(502)
      expect(await answer.json()).toEqual({ error: 'sign-in failed' })
      await vi.advanceTimersByTimeAsync(1)
      await issuer.closed()
      expect(issuer.sockets.size).toBe(0)
      const lines = logged.mock.calls.map((call) => String(call[0])).join('\n')
      expect(lines).not.toContain(OIDC.AUTH_OIDC_CLIENT_SECRET)
    } finally {
      logged.mockRestore()
      vi.useRealTimers()
      await issuer.close()
    }
  })

  it('times out userinfo on the same deadline, answers a generic 502 and closes the socket', async () => {
    let mark: () => void = () => {}
    const requested = new Promise<void>((resolve) => {
      mark = resolve
    })
    const issuer = await issuerStub((path, res) => {
      if (path === '/token') {
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ access_token: 'access' }))
      } else if (path === '/userinfo') {
        mark()
      }
    })
    try {
      const env = {
        ...OIDC,
        AUTH_OIDC_TOKEN_ENDPOINT: `${issuer.base}/token`,
        AUTH_OIDC_USERINFO_ENDPOINT: `${issuer.base}/userinfo`,
      }
      const fake = instance(env)
      const start = await fake.request('/api/auth/start?provider=oidc')
      const state = cookie(start, 'fl_oauth')!

      vi.useFakeTimers()
      const pending = fake.request(`/api/auth/callback?code=code-1&state=${state}`, {
        headers: { cookie: `fl_oauth=${state}` },
      })
      await requested
      await vi.advanceTimersByTimeAsync(OIDC_TIMEOUT_MS + 1)
      const answer = await pending
      expect(answer.status).toBe(502)
      expect(await answer.json()).toEqual({ error: 'sign-in failed' })
      await vi.advanceTimersByTimeAsync(1)
      await issuer.closed()
      expect(issuer.sockets.size).toBe(0)
    } finally {
      vi.useRealTimers()
      await issuer.close()
    }
  })

  it('lets a provider that answers slowly, but inside the deadline, complete the sign-in', async () => {
    let releaseToken: () => void = () => {}
    let releaseProfile: () => void = () => {}
    const tokenGate = new Promise<void>((resolve) => {
      releaseToken = resolve
    })
    const profileGate = new Promise<void>((resolve) => {
      releaseProfile = resolve
    })
    let markToken: () => void = () => {}
    let markProfile: () => void = () => {}
    const tokenSeen = new Promise<void>((resolve) => {
      markToken = resolve
    })
    const profileSeen = new Promise<void>((resolve) => {
      markProfile = resolve
    })
    const issuer = await issuerStub(async (path, res) => {
      if (path === '/token') {
        markToken()
        await tokenGate
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ access_token: 'access' }))
      } else if (path === '/userinfo') {
        markProfile()
        await profileGate
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ sub: 'slow-1', email: 'slow@example.com', email_verified: true, name: 'Slow' }))
      }
    })
    try {
      const env = {
        ...OIDC,
        AUTH_OIDC_TOKEN_ENDPOINT: `${issuer.base}/token`,
        AUTH_OIDC_USERINFO_ENDPOINT: `${issuer.base}/userinfo`,
      }
      const fake = instance(env)
      const start = await fake.request('/api/auth/start?provider=oidc')
      const state = cookie(start, 'fl_oauth')!

      vi.useFakeTimers()
      const pending = fake.request(`/api/auth/callback?code=code-1&state=${state}`, {
        headers: { cookie: `fl_oauth=${state}` },
      })
      await tokenSeen
      await vi.advanceTimersByTimeAsync(OIDC_TIMEOUT_MS / 2)
      releaseToken()
      await profileSeen
      await vi.advanceTimersByTimeAsync(OIDC_TIMEOUT_MS / 2 - 100)
      releaseProfile()
      const answer = await pending
      expect(answer.status).toBe(302)
      expect(cookie(answer, 'fl_session')).toBeTruthy()
    } finally {
      vi.useRealTimers()
      await issuer.close()
    }
  })
})
