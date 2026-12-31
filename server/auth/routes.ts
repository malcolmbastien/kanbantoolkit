/**
 * The doors in and out.
 *
 * Five routes: what this instance offers, where to start, where the provider comes back to, who is
 * signed in, and sign-out. The development switch is a sixth, and it does not exist unless the
 * instance asks for it by name.
 *
 * Nothing here trusts a provider without asking: the code is exchanged for a token, the token is
 * exchanged for a profile, and only a verified address can become an account.
 */

import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { commitGuarded, type Database, type Statement } from '../db'
import { DEFAULT_WORKSPACE_NAME, devAuth, projectUrl, providers, publicUrl, salt, workspaceName } from '../config'
import type { Runtime } from '../runtime'
import { AuthError, NotAdmitted, OIDC_TIMEOUT_MS, authorizeUrl, exchangeCode, pkceChallenge, profile, randomToken, sha256 } from './oauth'
import { MIN_LENGTH, acceptable, dummyHash, hash, verify } from './password'
import { LINK_MINUTES, consumeLinkStatement, mintLink, readLink } from './links'
import { prepareSession, revoke, sessionCookie, userById, userForToken, WORKSPACE_ID } from './session'
import { record, statement } from '../audit'
import { deadline } from '../deadline'
import { admitsDomain, settings } from '../instance'
import { resolveWorkspace } from '../access'
import { workspaceNameOf } from '../workspace/account'
import { byToken, stateOf } from '../invites'
import type { AuthUser } from './session'

/** How long a sign-in may sit half-finished before it is worthless. */
const STATE_MINUTES = 10
/** One address may start this many sign-ins an hour. */
const ATTEMPTS_PER_HOUR = 30

/** The state cookie is scoped to this subtree; the session cookie belongs to the instance. */
const STATE_COOKIE = 'fl_oauth'
const STATE_PATH = '/api/auth'

/** `maya.blake` → `Maya Blake`, so a development identity reads like a person rather than a login. */
function humanise(local: string): string {
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/**
 * Where to send the browser afterwards. Only a path on this instance, so a crafted link cannot turn
 * a sign-in into a redirect somewhere else.
 */
function nextPath(value: string | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/'
  return value.slice(0, 300)
}

/** The address, hashed with the instance's salt — the same form the limiter counts. */
async function addressHash(runtime: Runtime, env: unknown, request: Request): Promise<string> {
  return sha256(`${runtime.clientIp(request)}:${salt(env)}`)
}

/**
 * A sign-in attempt, counted so a flood is not free.
 *
 * A refused request does not write: the row records requests that were considered, not requests
 * that were turned away at the door. The sweep runs here because this is where the window is
 * already read — an attempt table older than its window answers nothing, and a sign-in started and
 * abandoned should not leave its state behind forever.
 */
async function overLimit(db: Database, address: string, env: unknown): Promise<boolean> {
  const ipHash = await sha256(`${address}:${salt(env)}`)
  const now = Date.now()
  const since = new Date(now - 3_600_000).toISOString()
  const stateCutoff = new Date(now - STATE_MINUTES * 60_000).toISOString()
  await db.run('DELETE FROM auth_attempts WHERE at < ?1', [since])
  await db.run('DELETE FROM oauth_states WHERE created_at < ?1', [stateCutoff])
  const recent = await db.get<{ n: number }>(
    'SELECT COUNT(*) AS n FROM auth_attempts WHERE ip_hash = ?1 AND at >= ?2',
    [ipHash, since],
  )
  if ((recent?.n ?? 0) >= ATTEMPTS_PER_HOUR) return true
  await db.run('INSERT INTO auth_attempts (ip_hash) VALUES (?1)', [ipHash])
  return false
}


/** Open a session and write its sign-in row as one unit; no session outlives a failed audit. */
async function commitSignin(
  db: Database,
  userId: string,
  details: { userAgent?: string; ipHash?: string; remember?: boolean },
  event: Parameters<typeof statement>[0],
): Promise<{ token: string; maxAge: number }> {
  const prepared = await prepareSession(userId, details)
  const applied = await commitGuarded(db, prepared.statement, [statement(event)])
  if (!applied) throw new Error('the session could not be opened')
  return { token: prepared.token, maxAge: prepared.maxAge }
}

/**
 * One person, however many doors they come through.
 *
 * An identity is the provider plus the subject it named. If that identity is new but the address is
 * already known — and the provider vouches for it — the doors are joined rather than a second
 * account being made. A first person owns the instance; an invited address arrives with its role.
 */
/**
 * The instance's one workspace, as the installation leaves it (task 163).
 *
 * One deployment is one team, so the workspace is not something anybody signs up for: it is named
 * by the installation (`WORKSPACE_NAME`) and administered by the person whose arrival creates it.
 * A name a team has already chosen is never replaced — only the name the row was created with is,
 * which is what makes running this twice harmless.
 *
 * Returned as statements rather than executed, so the caller can put them in the same transaction
 * as the account that arrives with them: no moment at which a workspace exists with nobody in it.
 */
function installWorkspaceStatements(env: unknown): Statement[] {
  const name = workspaceName(env)
  return [
    {
      sql: `INSERT INTO workspaces (id, name) VALUES (?1, ?2)
            ON CONFLICT (id) DO UPDATE SET name = excluded.name WHERE workspaces.name = ?3`,
      params: [WORKSPACE_ID, name, DEFAULT_WORKSPACE_NAME],
    },
    {
      sql: `INSERT INTO workspace (id, name) VALUES (?1, ?2)
            ON CONFLICT (id) DO UPDATE SET name = excluded.name WHERE workspace.name = ?3`,
      params: [WORKSPACE_ID, name, DEFAULT_WORKSPACE_NAME],
    },
  ]
}

/** The seat that makes the arrival an administrator of the workspace they came to find. */
function seatOf(userId: string, role: string, invitedBy: string | null = null): Statement {
  return {
    sql: 'INSERT INTO workspace_members (workspace_id, user_id, role, invited_by) VALUES (?1, ?2, ?3, ?4)',
    params: [WORKSPACE_ID, userId, role, invitedBy],
  }
}

/** Whether this deployment has no accounts at all. */
async function nobodyYet(db: Database): Promise<boolean> {
  return ((await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM users'))?.n ?? 0) === 0
}

/**
 * Whether the first run is the way in.
 *
 * It is for a deployment that would otherwise be locked out: no accounts, and no other door to make
 * one — no identity provider, no development switch. An instance with a provider does not need it
 * (its first arrival becomes the administrator, task 163), and offering both would put two ways to
 * create the first account on one screen.
 */
async function setupOpen(db: Database, env: unknown): Promise<boolean> {
  if (providers(env).length > 0 || devAuth(env)) return false
  return nobodyYet(db)
}

/** Whether this deployment has its workspace — a deleted one is re-opened by an administrator. */
async function workspaceInstalled(db: Database): Promise<boolean> {
  return Boolean(await db.get('SELECT 1 AS seen FROM workspaces WHERE id = ?1', [WORKSPACE_ID]))
}

/**
 * A deleted workspace comes back the way it began: an **instance administrator** arrives and the
 * installation's name is applied again (task 163).
 *
 * Only an administrator, and only when there is no workspace at all: a plain member cannot
 * resurrect a team they were not invited into, and nobody — administrator or not — can make a
 * second one. Called on both ways through the door, because a returning identity is the common one
 * and it used to be the path that skipped everything.
 */
async function reopenWorkspaceIfNeeded(db: Database, env: unknown, userId: string): Promise<void> {
  if (await workspaceInstalled(db)) return
  const role = await db.get<{ role: string }>('SELECT role FROM instance_members WHERE user_id = ?1', [userId])
  if (role?.role !== 'admin') return
  await db.batch([...installWorkspaceStatements(env), seatOf(userId, 'admin')])
}

async function identify(
  db: Database,
  env: unknown,
  providerId: string,
  who: { subject: string; email: string; emailVerified: boolean; name: string },
  inviteToken?: string,
  attempt = 0,
): Promise<AuthUser> {
  if (!who.emailVerified) throw new AuthError('that address has not been verified')

  // A known door is not a way past a closed account: the status is read with the identity, so a
  // deactivated person is refused on the identity they have been using.
  const linked = await db.get<{ user_id: string; status: string }>(
    `SELECT l.user_id, u.status FROM identities l JOIN users u ON u.id = l.user_id
     WHERE l.provider = ?1 AND l.subject = ?2`,
    [providerId, who.subject],
  )
  if (linked) {
    if (linked.status === 'inactive') throw new NotAdmitted()
    const user = await userById(db, linked.user_id)
    if (user) {
      await reopenWorkspaceIfNeeded(db, env, user.id)
      return user
    }
  }

  const known = await db.get<{ id: string; status: string }>(
    'SELECT id, status FROM users WHERE lower(email) = ?1',
    [who.email],
  )
  // An inactive account and an unknown address are refused with the same silence: the difference
  // between them is exactly what somebody probing the instance would like to learn.
  if (known?.status === 'inactive') throw new NotAdmitted()

  const userId = known?.id ?? `u_${randomToken(12)}`
  const identity = {
    sql: 'INSERT OR IGNORE INTO identities (provider, subject, user_id, email) VALUES (?1, ?2, ?3, ?4)',
    params: [providerId, who.subject, userId, who.email],
  }

  // Already on the roster: the door is open to them regardless of the posture. The role comes with
  // it, because an instance administrator is the one who may re-open a workspace that was deleted
  // (task 163) — a plain member cannot resurrect a team they were not invited into.
  const door = known
    ? await db.get<{ user_id: string; role: string }>(
        'SELECT user_id, role FROM instance_members WHERE user_id = ?1',
        [userId],
      )
    : undefined

  if (door) {
    // A workspace that was deleted comes back the way it began: an instance administrator arrives
    // and the installation's name is applied again. A plain member cannot re-open a team they were
    // not invited into, and nobody can make a second one (task 163).
    await db.run(identity.sql, identity.params)
    await reopenWorkspaceIfNeeded(db, env, userId)
    const user = await userById(db, userId)
    if (!user) throw new AuthError('the account could not be read back', 500)
    return user
  }

  // The link is the door. A token is accepted before the access check — that is what it is for —
  // but only for the address it was written for: a forwarded link still needs a sign-in as nobody
  // else. An invitation row on its own admits nobody, which is what makes the token worth having.
  const offered = inviteToken ? await byToken(db, inviteToken) : undefined
  const invite =
    offered && stateOf(offered) === 'valid' && offered.email.toLowerCase() === who.email.toLowerCase()
      ? offered
      : undefined

  // The first person to arrive owns the instance — there has to be somebody who can administer it.
  const first = ((await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM instance_members'))?.n ?? 0) === 0
  if (!first && !invite) {
    // Two ways in: an invitation, or a domain the administrator listed. There is no open door —
    // an account is always required, and arriving with a provider does not create one.
    const posture = await settings(db)
    if (!admitsDomain(posture, who.email)) throw new NotAdmitted()
  }

  // An admitted account is a member of the deployment. It never makes anybody an administrator:
  // that is a decision somebody makes about a person, not a consequence of arriving.
  const instanceRole = first ? 'admin' : 'member'
  const workspaceRole = invite
    ? invite.role === 'admin'
      ? 'admin'
      : invite.role === 'viewer'
        ? 'viewer'
        : 'editor'
    : 'admin'

  // One guarded unit: no moment at which an account exists and nobody administers it, and no
  // moment at which two first arrivals both become administrator. A new account's claim is its
  // user insert; an existing account's claim is the membership insert. The first-admin transition
  // is conditional on `instance_members` still being empty, so a concurrent winner makes the loser
  // roll back whole and retry from the current state.
  const joinsTheWorkspace = first || Boolean(invite)
  const claim: Statement = known
    ? {
        sql: `INSERT OR IGNORE INTO instance_members (user_id, role)
              SELECT ?1, ?2
              WHERE ?2 <> 'admin' OR NOT EXISTS (SELECT 1 FROM instance_members)`,
        params: [userId, instanceRole],
      }
    : {
        sql: `INSERT OR IGNORE INTO users (id, name, email)
              SELECT ?1, ?2, ?3
              ${first ? 'WHERE NOT EXISTS (SELECT 1 FROM instance_members)' : ''}`,
        params: [userId, who.name, who.email],
      }
  const statements: Statement[] = [
    // The instance's one workspace, for its first person (task 163). Created here rather than
    // assumed: a deployment whose workspace was deleted starts again the same way it began — and it
    // is named by the *installation* (`WORKSPACE_NAME`), which is the only place a name can come
    // from when nobody signs up for anything.
    //
    // A name somebody has already chosen is never overwritten: only the name the row was created
    // with is replaced, which is what makes running this again harmless.
    ...(first ? installWorkspaceStatements(env) : []),
    ...(known ? [] : [{ sql: 'INSERT INTO instance_members (user_id, role) VALUES (?1, ?2)', params: [userId, instanceRole] }]),
    ...(joinsTheWorkspace ? [seatOf(userId, workspaceRole, invite?.invited_by ?? null)] : []),
    ...(invite
      ? [
          { sql: 'UPDATE invites SET accepted_at = ?1 WHERE id = ?2', params: [new Date().toISOString(), invite.id] },
          statement({ actorId: userId, action: 'invite.accepted', targetType: 'invite', targetId: invite.id }),
        ]
      : []),
    identity,
  ]
  const applied = await commitGuarded(db, claim, statements)
  if (!applied) {
    if (attempt >= 2) throw new AuthError('this instance changed while signing in — try again', 409)
    return identify(db, env, providerId, who, inviteToken, attempt + 1)
  }

  const user = await userById(db, userId)
  if (!user) throw new AuthError('the account could not be read back', 500)
  return user
}

export function authRoutes(runtime: Runtime) {
  const auth = new Hono<{ Bindings: object }>()

  /**
   * What this instance offers. An instance with nothing configured offers nothing, and says so.
   *
   * `password` is true only when an account actually has one: a form for a door nobody can walk
   * through is the kind of control this project refuses to draw. It becomes true the moment somebody
   * sets one — the first administrator (task 154.4) or an accepted invitation (154.5).
   */
  auth.get('/providers', async (c) => {
    const db = runtime.database(c.env)
    const withPassword = db
      ? Boolean(await db.get('SELECT 1 AS seen FROM users WHERE password_hash IS NOT NULL LIMIT 1'))
      : false
    return c.json({
      providers: providers(c.env).map(({ id, label }) => ({ id, label })),
      // The workspace's own name, so the shell and sign-in surface reflect a rename at once.
      workspaceName: db ? await workspaceNameOf(db, WORKSPACE_ID) : null,
      password: withPassword,
      // A deployment with no accounts is an installation, not a sign-in: the client draws the first
      // run instead of a form nobody could complete.
      setup: db ? await setupOpen(db, c.env) : false,
      // Whether this deployment can send a link: the magic-link door exists only where a relay does.
      mail: Boolean(runtime.mail),
      // Where this project's own terms and privacy pages live, when the deployment knows. The app
      // links them from the sign-in surface; without it, the sentence says whose policies apply.
      project: projectUrl(c.env) ?? null,
      dev: devAuth(c.env),
    })
  })

  auth.get('/start', async (c) => {
    const db = runtime.database(c.env)
    if (!db) return c.json({ error: 'not configured' }, 503)

    const provider = providers(c.env).find((candidate) => candidate.id === c.req.query('provider'))
    if (!provider) return c.json({ error: 'unknown provider' }, 404)
    if (await overLimit(db, runtime.clientIp(c.req.raw), c.env)) {
      await record(db, {
        action: 'signin.refused',
        targetType: 'provider',
        targetId: provider.id,
        data: { reason: 'rate limited' },
        ipHash: await addressHash(runtime, c.env, c.req.raw),
      })
      return c.json({ error: 'too many attempts' }, 429)
    }

    const state = randomToken(16)
    const verifier = randomToken(32)
    await db.run(
      'INSERT INTO oauth_states (state, provider, verifier, next, invite, remember) VALUES (?1, ?2, ?3, ?4, ?5, ?6)',
      [
        state,
        provider.id,
        verifier,
        nextPath(c.req.query('next')),
        // A sign-in that carries an invitation is remembered with it, so the callback can accept it.
        (c.req.query('invite') ?? '').slice(0, 200) || null,
        // …and so is the choice of lifetime: the session is issued by the callback, after the
        // browser has been away and back.
        c.req.query('remember') === '1' ? 1 : 0,
      ],
    )

    setCookie(c, STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: 'Lax',
      path: STATE_PATH,
      maxAge: STATE_MINUTES * 60,
      // The same rule the session uses: https as configured, not as the request happened to arrive.
      secure: sessionCookie(c.env, c.req.raw).secure,
    })

    return c.redirect(
      authorizeUrl(provider, {
        state,
        challenge: await pkceChallenge(verifier),
        redirectUri: `${publicUrl(c.env, c.req.raw)}/api/auth/callback`,
      }),
      302,
    )
  })

  auth.get('/callback', async (c) => {
    const db = runtime.database(c.env)
    if (!db) return c.json({ error: 'not configured' }, 503)

    const origin = publicUrl(c.env, c.req.raw)
    const state = c.req.query('state') ?? ''
    const cookie = getCookie(c, STATE_COOKIE)
    deleteCookie(c, STATE_COOKIE, { path: STATE_PATH })

    // Someone who chose "cancel" is back here with an error and no code, which is not a failure of
    // ours to explain in JSON.
    if (c.req.query('error')) return c.redirect(`${origin}/?auth=denied`, 302)

    // The state has to be the one this browser was given: that is what stops a crafted callback
    // completing a sign-in for somebody else.
    if (!state || !cookie || state !== cookie) return c.json({ error: 'this sign-in did not start here' }, 400)

    const pending = await db.get<{
      provider: string
      verifier: string
      next: string
      invite: string | null
      remember: number
    }>('SELECT provider, verifier, next, invite, remember FROM oauth_states WHERE state = ?1', [state])
    // Single use, whether or not it is still valid.
    await db.run('DELETE FROM oauth_states WHERE state = ?1', [state])
    if (!pending) return c.json({ error: 'this sign-in has expired' }, 400)

    const provider = providers(c.env).find((candidate) => candidate.id === pending.provider)
    if (!provider) return c.json({ error: 'unknown provider' }, 404)
    if (await overLimit(db, runtime.clientIp(c.req.raw), c.env)) {
      await record(db, {
        action: 'signin.refused',
        targetType: 'provider',
        targetId: provider.id,
        data: { reason: 'rate limited' },
        ipHash: await addressHash(runtime, c.env, c.req.raw),
      })
      return c.json({ error: 'too many attempts' }, 429)
    }

    const code = c.req.query('code')
    if (!code) return c.json({ error: 'no code' }, 400)

    // One deadline covers both issuer calls: a provider that answers the exchange slowly cannot
    // make the callback wait a second full timeout for userinfo.
    const providerLimit = deadline(OIDC_TIMEOUT_MS)
    try {
      const accessToken = await exchangeCode(provider, {
        code,
        verifier: pending.verifier,
        redirectUri: `${origin}/api/auth/callback`,
        signal: providerLimit.signal,
      })
      const who = await profile(provider, accessToken, providerLimit.signal)
      const user = await identify(db, c.env, provider.id, who, pending.invite ?? undefined)
      const ipHash = await addressHash(runtime, c.env, c.req.raw)
      const session = await commitSignin(
        db,
        user.id,
        {
          userAgent: c.req.header('user-agent'),
          ipHash,
          remember: pending.remember === 1,
        },
        { actorId: user.id, action: 'signin', targetType: 'provider', targetId: provider.id, ipHash },
      )

      const cookie = sessionCookie(c.env, c.req.raw)
      setCookie(c, cookie.name, session.token, {
        httpOnly: true,
        sameSite: 'Lax',
        path: '/',
        maxAge: session.maxAge,
        secure: cookie.secure,
      })

      return c.redirect(`${origin}${nextPath(pending.next)}`, 302)
    } catch (error) {
      // One answer for an unknown address and for a closed door: no difference to probe — and the
      // trail keeps the fact without keeping the address that tried.
      if (error instanceof NotAdmitted) {
        await record(db, {
          action: 'signin.refused',
          targetType: 'provider',
          targetId: provider.id,
          data: { reason: 'not admitted' },
          ipHash: await addressHash(runtime, c.env, c.req.raw),
        })
        return c.redirect(`${origin}/?auth=denied`, 302)
      }
      if (error instanceof AuthError) return c.json({ error: error.message }, error.status as 400)
      return c.json({ error: 'sign-in failed' }, 502)
    } finally {
      providerLimit.cancel()
    }
  })

  /**
   * Who you are, and what this instance will let you do.
   *
   * The client reads this to hide or disable controls — a courtesy, never the enforcement. The
   * server asks its own questions on every request and never trusts a value that came from here.
   */
  auth.get('/session', async (c) => {
    const db = runtime.database(c.env)
    if (!db) {
      return c.json({ user: null, instanceRole: null, workspaces: [], dev: false, live: 'poll' })
    }

    const token = getCookie(c, sessionCookie(c.env, c.req.raw).name)
    const user = token ? await userForToken(db, token) : undefined
    if (!user) {
      return c.json({
        user: null,
        instanceRole: null,
        workspaces: [],
        dev: devAuth(c.env),
        live: runtime.live ? 'socket' : 'poll',
      })
    }

    // The same door every request goes through (task 122.2): the workspace this person may open, and
    // the effective role — direct or through an active group. The payload says it so the interface
    // can enable or hide a control; the server decides again on every request.
    //
    // No workspace is invented for an instance administrator when none exists: after a workspace is
    // deleted, the honest answer is that there is nothing to open.
    const resolved = await resolveWorkspace(db, user.id, user.instanceRole === 'admin', undefined)
    const workspaces = resolved ? [{ id: resolved.id, role: resolved.role }] : []

    return c.json({
      user: { id: user.id, name: user.name, email: user.email, ...(user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}) },
      instanceRole: user.instanceRole,
      workspaces,
      dev: devAuth(c.env),
      // Which transport to open: the socket where the deployment has one, the poll where it does
      // not. The client falls back to polling anyway, so this is a hint rather than a promise.
      live: runtime.live ? 'socket' : 'poll',
    })
  })

  /**
   * The first run (task 154.4).
   *
   * An instance with no accounts at all is not a sign-in form — it is an installation waiting for
   * the person who runs it. This is the one act that makes the first account, and it closes behind
   * itself: `available` is true only while `users` is empty, and the POST refuses at `409` the moment
   * anything exists. There are no default credentials anywhere in the product, which is why this
   * surface has to exist at all.
   */
  auth.get('/setup', async (c) => {
    const db = runtime.database(c.env)
    if (!db) return c.json({ available: false })
    return c.json({ available: await setupOpen(db, c.env) })
  })

  auth.post('/setup', async (c) => {
    const db = runtime.database(c.env)
    if (!db) return c.json({ error: 'not configured' }, 503)
    if (!(await nobodyYet(db))) return c.json({ error: 'this instance already has an account' }, 409)
    if (!(await setupOpen(db, c.env))) {
      return c.json({ error: 'this instance has another way to sign the first person in — use it' }, 409)
    }

    const body = (await c.req.json().catch(() => null)) as { name?: unknown; email?: unknown; password?: unknown } | null
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body?.password === 'string' ? body.password : ''
    if (!email.includes('@')) return c.json({ error: 'an address is required' }, 400)
    if (!acceptable(password)) return c.json({ error: `a password needs at least ${MIN_LENGTH} characters` }, 400)

    const ipHash = await addressHash(runtime, c.env, c.req.raw)
    if (await overLimit(db, runtime.clientIp(c.req.raw), c.env)) {
      return c.json({ error: 'too many attempts' }, 429)
    }

    const name = typeof body?.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 120) : humanise(email.split('@')[0])
    const userId = `u_${randomToken(12)}`
    const passwordHash = await hash(password)
    const session = await prepareSession(userId, { userAgent: c.req.header('user-agent'), ipHash })

    // The first-run claim is conditional on there still being no account. Concurrent submits race
    // at the database: one inserts the administrator; the other changes no row, rolls back the
    // whole unit and is told the instance already has an account. The session and its sign-in row
    // land in the same unit, so a failure leaves nothing half-created to strand the setup.
    const applied = await commitGuarded(
      db,
      {
        sql: `INSERT OR IGNORE INTO users (id, name, email, password_hash)
              SELECT ?1, ?2, ?3, ?4
              WHERE NOT EXISTS (SELECT 1 FROM users)`,
        params: [userId, name, email, passwordHash],
      },
      [
        { sql: "INSERT INTO instance_members (user_id, role) VALUES (?1, 'admin')", params: [userId] },
        ...installWorkspaceStatements(c.env),
        seatOf(userId, 'admin'),
        { sql: 'INSERT INTO people (id, workspace_id, name, avatar_url) VALUES (?1, ?2, ?3, NULL)', params: [userId, WORKSPACE_ID, name] },
        statement({ actorId: userId, action: 'signin.setup', targetType: 'user', targetId: userId }),
        session.statement,
        statement({ actorId: userId, action: 'signin', targetType: 'password', ipHash }),
      ],
    )
    if (!applied) return c.json({ error: 'this instance already has an account' }, 409)

    const cookie = sessionCookie(c.env, c.req.raw)
    setCookie(c, cookie.name, session.token, {
      httpOnly: true,
      sameSite: 'Lax',
      path: '/',
      maxAge: session.maxAge,
      secure: cookie.secure,
    })
    return c.json({ user: await userById(db, userId) })
  })

  /**
   * The password door (task 154.3).
   *
   * One sentence for every refusal — an address that does not exist, an account that is closed, a
   * password that is wrong — and the same cost for each: an unknown address verifies against a dummy
   * hash, so a guesser learns nothing from the clock either. The rate limiter is the one the provider
   * door already uses, and it is charged before the hash is computed.
   */
  auth.post('/password', async (c) => {
    const db = runtime.database(c.env)
    if (!db) return c.json({ error: 'not configured' }, 503)

    const body = (await c.req.json().catch(() => null)) as {
      email?: unknown
      password?: unknown
      remember?: unknown
    } | null
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body?.password === 'string' ? body.password : ''
    if (!email.includes('@') || !password) return c.json({ error: 'an address and a password are required' }, 400)
    if (password.length > 1024) return c.json({ error: 'that password is too long' }, 400)

    const ipHash = await addressHash(runtime, c.env, c.req.raw)
    if (await overLimit(db, runtime.clientIp(c.req.raw), c.env)) {
      await record(db, {
        action: 'signin.refused',
        targetType: 'password',
        data: { reason: 'rate limited' },
        ipHash,
      })
      return c.json({ error: 'too many attempts' }, 429)
    }

    const account = await db.get<{ id: string; status: string; password_hash: string | null }>(
      'SELECT id, status, password_hash FROM users WHERE lower(email) = ?1',
      [email],
    )

    // The same work whether the address exists or not, and whatever its status: the hash is the
    // thing being spent, and a missing one is replaced by a real one so the timing matches.
    const matched = await verify(password, account?.password_hash ?? (await dummyHash()))
    if (!account || !account.password_hash || !matched || account.status !== 'active') {
      await record(db, { action: 'signin.refused', targetType: 'password', data: { reason: 'no match' }, ipHash })
      return c.json({ error: 'that address and password do not match' }, 401)
    }

    const session = await commitSignin(
      db,
      account.id,
      {
        userAgent: c.req.header('user-agent'),
        ipHash,
        remember: body?.remember === true,
      },
      { actorId: account.id, action: 'signin', targetType: 'password', ipHash },
    )

    const cookie = sessionCookie(c.env, c.req.raw)
    setCookie(c, cookie.name, session.token, {
      httpOnly: true,
      sameSite: 'Lax',
      path: '/',
      maxAge: session.maxAge,
      secure: cookie.secure,
    })
    const user = await userById(db, account.id)
    return c.json({ user })
  })

  /**
   * Ask for a sign-in link (task 154.7).
   *
   * Always `204`, whether the address has an account or not, and never a word about which: the answer
   * a stranger gets and the answer a member gets are the same. The mail is sent only when there is a
   * relay and an active account — and a deployment without a relay does not have this door at all, so
   * the route answers `404` rather than pretending.
   */
  auth.post('/link', async (c) => {
    const db = runtime.database(c.env)
    if (!db) return c.json({ error: 'not configured' }, 503)
    if (!runtime.mail) return c.json({ error: 'not found' }, 404)

    const body = (await c.req.json().catch(() => null)) as { email?: unknown } | null
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    if (!email.includes('@')) return c.body(null, 204)

    const ipHash = await addressHash(runtime, c.env, c.req.raw)
    if (await overLimit(db, runtime.clientIp(c.req.raw), c.env)) return c.json({ error: 'too many attempts' }, 429)

    const account = await db.get<{ email: string }>(
      "SELECT email FROM users WHERE lower(email) = ?1 AND status = 'active'",
      [email],
    )
    if (account) {
      const { token } = await mintLink(db, account.email, 'signin', ipHash)
      const url = `${publicUrl(c.env, c.req.raw)}/app?link=${encodeURIComponent(token)}`
      await runtime.mail.send({
        to: account.email,
        subject: 'Your Kanban Toolkit sign-in link',
        text: [
          `Somebody asked to sign in as ${account.email}. If it was you, open this link:`,
          '',
          url,
          '',
          `It works once, and it expires in ${LINK_MINUTES} minutes.`,
          'If it was not you, ignore this message — nothing has changed.',
        ].join('\n'),
      })
      await record(db, { action: 'signin.refused', targetType: 'link', data: { reason: 'sent' }, ipHash })
    }

    return c.body(null, 204)
  })

  /**
   * Spend a sign-in or reset link.
   *
   * `POST` rather than `GET` on purpose: mail gateways and link scanners prefetch URLs, and a link
   * that a scanner can spend is a link that fails for the person it was written for. The app calls
   * this after it opens.
   */
  auth.post('/link/:token', async (c) => {
    const db = runtime.database(c.env)
    if (!db) return c.json({ error: 'not configured' }, 503)

    const link = await readLink(db, c.req.param('token'))
    if (!link) return c.json({ error: 'this link is not available' }, 410)

    // Look the account up before spending the link: a missing account answers 410 without burning
    // a link that was written for somebody else's wrong moment.
    const account = await db.get<{ id: string }>(
      "SELECT id FROM users WHERE lower(email) = ?1 AND status = 'active'",
      [link.email],
    )
    if (!account) return c.json({ error: 'this link is not available' }, 410)

    const ipHash = await addressHash(runtime, c.env, c.req.raw)
    const session = await prepareSession(account.id, { userAgent: c.req.header('user-agent'), ipHash })
    // Spending the link, opening the session and recording the sign-in are one guarded unit: a
    // failure after the claim leaves the link unused so the same address can try again.
    const applied = await commitGuarded(db, consumeLinkStatement(link.tokenHash), [
      session.statement,
      statement({ actorId: account.id, action: 'signin', targetType: 'link', ipHash }),
    ])
    if (!applied) return c.json({ error: 'this link is not available' }, 410)

    const cookie = sessionCookie(c.env, c.req.raw)
    setCookie(c, cookie.name, session.token, {
      httpOnly: true,
      sameSite: 'Lax',
      path: '/',
      maxAge: session.maxAge,
      secure: cookie.secure,
    })
    return c.json({ user: await userById(db, account.id), reset: link.purpose === 'reset' })
  })

  auth.post('/signout', async (c) => {
    const db = runtime.database(c.env)
    const cookie = sessionCookie(c.env, c.req.raw)
    const token = getCookie(c, cookie.name)
    if (db && token) {
      const leaving = await userForToken(db, token)
      await revoke(db, token)
      if (leaving) {
        await record(db, { actorId: leaving.id, action: 'signout', ipHash: await addressHash(runtime, c.env, c.req.raw) })
      }
    }
    deleteCookie(c, cookie.name, { path: '/' })
    return c.body(null, 204)
  })

  /**
   * The development switch: an identity without a provider. It exists because the tests that matter
   * need two people, and because a self-hoster configuring an instance needs to be someone before
   * any provider is registered.
   */
  auth.post('/dev', async (c) => {
    if (!devAuth(c.env)) return c.json({ error: 'not found' }, 404)
    const db = runtime.database(c.env)
    if (!db) return c.json({ error: 'not configured' }, 503)
    if (await overLimit(db, runtime.clientIp(c.req.raw), c.env)) return c.json({ error: 'too many attempts' }, 429)

    const body = (await c.req.json().catch(() => null)) as {
      email?: unknown
      name?: unknown
      invite?: unknown
      remember?: unknown
    } | null
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    if (!email.includes('@')) return c.json({ error: 'an address is required' }, 400)

    // A provider would tell us the person's name; the switch has only an address, so it makes a
    // plausible one from it — `maya.blake@…` becomes `Maya Blake` rather than `maya.blake`.
    const name = typeof body?.name === 'string' && body.name.trim() ? body.name.trim() : humanise(email.split('@')[0])
    const ipHash = await addressHash(runtime, c.env, c.req.raw)
    let user
    try {
      const invite = typeof body?.invite === 'string' ? body.invite : undefined
      user = await identify(db, c.env, 'dev', { subject: email, email, emailVerified: true, name }, invite)
    } catch (error) {
      if (error instanceof NotAdmitted) {
        // The development door records a refusal like any other door.
        await record(db, {
          action: 'signin.refused',
          targetType: 'provider',
          targetId: 'dev',
          data: { reason: 'not admitted' },
          ipHash,
        })
        return c.json({ error: 'this instance is closed' }, 403)
      }
      throw error
    }
    const session = await commitSignin(
      db,
      user.id,
      {
        userAgent: c.req.header('user-agent'),
        ipHash,
        // The same question a provider's sign-in is asked, and answered the same way.
        remember: body?.remember === true,
      },
      { actorId: user.id, action: 'signin', targetType: 'provider', targetId: 'dev', ipHash },
    )

    const cookie = sessionCookie(c.env, c.req.raw)
    setCookie(c, cookie.name, session.token, {
      httpOnly: true,
      sameSite: 'Lax',
      path: '/',
      maxAge: session.maxAge,
      secure: cookie.secure,
    })
    return c.json({ user })
  })

  return auth
}
