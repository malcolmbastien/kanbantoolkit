import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp } from './app'
import type { Database } from './db'
import { fileBackups } from './file-backup'
import { fromSqlite } from './sqlite'

const MIGRATIONS = new URL('../migrations/', import.meta.url)
let scratch: string | undefined

function database(): Database {
  const db = new DatabaseSync(':memory:')
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
  return fromSqlite(db)
}

function liveFile(): string {
  scratch = mkdtempSync(join(tmpdir(), 'kanbantoolkit-backup-routes-'))
  const path = join(scratch, 'kanbantoolkit.db')
  const raw = new DatabaseSync(path)
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    raw.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
  raw.exec(`
    INSERT INTO boards (id, name, band, description, position, workspace_id)
      VALUES ('b-1', 'Atlas', 'team', 'Kept.', 0, 'workspace');
    INSERT INTO items (id, title, type_id, created_at, rev, workspace_id)
      VALUES ('i-1', 'A card', 't-card', 1700000000000, 1, 'workspace');
  `)
  raw.close()
  return path
}

/**
 * A database large enough that a synchronous copy or verification would visibly stop the process.
 * The schema is the real one; the cards are just bulk text.
 */
function largeLiveFile(): string {
  scratch = mkdtempSync(join(tmpdir(), 'kanbantoolkit-backup-large-'))
  const path = join(scratch, 'kanbantoolkit.db')
  const raw = new DatabaseSync(path)
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    raw.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
  raw.exec(`
    INSERT INTO boards (id, name, band, description, position, workspace_id)
      VALUES ('b-1', 'Atlas', 'team', 'Kept.', 0, 'workspace');
  `)
  raw.exec('BEGIN')
  const insert = raw.prepare(
    'INSERT INTO items (id, title, type_id, description, created_at, rev, workspace_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
  const body = 'A long description of work that has to survive a copy. '.repeat(70)
  for (let index = 0; index < 12_000; index++) {
    insert.run(`i-${index}`, `Card ${index}`, 't-card', `${body} ${index}`, 1_700_000_000_000 + index, 1, 'workspace')
  }
  raw.exec('COMMIT')
  raw.close()
  return path
}

afterEach(() => {
  if (scratch) rmSync(scratch, { recursive: true, force: true })
  scratch = undefined
})

const cookie = (response: Response) =>
  `fl_session=${(response.headers.get('set-cookie') ?? '').match(/fl_session=([^;]+)/)?.[1] ?? ''}`

async function world(withFiles: boolean | string) {
  const db = database()
  const live = typeof withFiles === 'string' ? withFiles : withFiles ? liveFile() : undefined
  const backups = live ? fileBackups(live) : undefined
  const app = createApp({
    database: () => db,
    clientIp: () => '203.0.113.9',
    ...(backups ? { backups } : {}),
  })
  const request = (path: string, init: RequestInit = {}) => app.request(path, init, { AUTH_DEV: '1' })
  const signed = cookie(
    await request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com' }),
    }),
  )
  return { request, signed, live, backups, db }
}

describe('backups from Admin', () => {
  it('reports the provider capability when the runtime has no filesystem', async () => {
    const { request, signed } = await world(false)
    const list = (await (await request('/api/admin/backups', { headers: { cookie: signed } })).json()) as {
      mode: string
      backups: unknown[]
    }
    expect(list).toEqual({ mode: 'provider', backups: [] })
    const create = await request('/api/admin/backups', { method: 'POST', headers: { cookie: signed } })
    expect(create.status).toBe(409)
    expect(await create.json()).toMatchObject({ code: 'provider_backup' })
    const verify = await request('/api/admin/backups/verify', { method: 'POST', headers: { cookie: signed } })
    expect(verify.status).toBe(409)
    expect(await verify.json()).toMatchObject({ code: 'provider_backup' })
  })

  it('checks a copy with one call and reports the failure in words', async () => {
    const { request, signed, db } = await world(true)
    const noCopies = await request('/api/admin/backups/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: signed },
      body: '{}',
    })
    expect(noCopies.status).toBe(200)
    expect(await noCopies.json()).toMatchObject({ ok: false, error: 'no backup copy to check' })

    const created = await request('/api/admin/backups', { method: 'POST', headers: { cookie: signed } })
    const copy = (await created.json()) as { name: string }
    const checked = await request('/api/admin/backups/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: signed },
      body: '{}',
    })
    expect(checked.status).toBe(200)
    const result = (await checked.json()) as Record<string, unknown>
    expect(result).toMatchObject({
      ok: true,
      name: copy.name,
      integrity: 'ok',
      schema: expect.any(Number),
      boards: 1,
      items: 1,
    })
    expect(result.bytes).toBeGreaterThan(0)
    expect(result.durationMs).toBeGreaterThanOrEqual(0)

    const audit = await db.get<{ action: string }>("SELECT action FROM audit_events WHERE action = 'backup.verify' ORDER BY id DESC LIMIT 1")
    expect(audit?.action).toBe('backup.verify')

    writeFileSync(join(scratch!, 'backups', copy.name), 'not a database')
    const failed = await request('/api/admin/backups/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: signed },
      body: '{}',
    })
    expect(failed.status).toBe(200)
    expect(await failed.json()).toMatchObject({ ok: false, name: copy.name })

    const unknown = await request('/api/admin/backups/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: signed },
      body: JSON.stringify({ name: '../kanbantoolkit.db' }),
    })
    expect(unknown.status).toBe(404)
  })

  it('reports the backup directory and saves a chosen path', async () => {
    const { request, signed, db } = await world(true)
    const before = (await (await request('/api/admin/backups', { headers: { cookie: signed } })).json()) as {
      directory: string
    }
    expect(before.directory).toBe(join(scratch!, 'backups'))

    const chosen = join(scratch!, 'chosen-backups')
    const changed = await request('/api/admin/backups', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie: signed },
      body: JSON.stringify({ directory: chosen }),
    })
    expect(changed.status).toBe(200)
    expect(await changed.json()).toMatchObject({
      mode: 'file',
      directory: chosen,
      backups: [],
      schedule: { enabled: true, intervalHours: 24 },
      offsite: { configured: false },
    })
    expect(await db.get("SELECT backup_dir FROM instance_settings WHERE id = 'instance'")).toEqual({
      backup_dir: chosen,
    })

    const copy = (await (await request('/api/admin/backups', { method: 'POST', headers: { cookie: signed } })).json()) as {
      name: string
    }
    expect(existsSync(join(chosen, copy.name))).toBe(true)
    const listed = (await (await request('/api/admin/backups', { headers: { cookie: signed } })).json()) as {
      directory: string
      backups: Array<{ name: string }>
    }
    expect(listed.directory).toBe(chosen)
    expect(listed.backups.map((entry) => entry.name)).toEqual([copy.name])
  })

  it('takes, lists, downloads and verifies a file copy', async () => {
    const { request, signed } = await world(true)
    const created = await request('/api/admin/backups', { method: 'POST', headers: { cookie: signed } })
    expect(created.status).toBe(201)
    const copy = (await created.json()) as { name: string; bytes: number }
    expect(copy.bytes).toBeGreaterThan(0)

    const list = (await (await request('/api/admin/backups', { headers: { cookie: signed } })).json()) as {
      mode: string
      backups: Array<{ name: string }>
    }
    expect(list.mode).toBe('file')
    expect(list.backups.map((entry) => entry.name)).toEqual([copy.name])

    const download = await request(`/api/admin/backups/${copy.name}`, { headers: { cookie: signed } })
    expect(download.status).toBe(200)
    expect(download.headers.get('content-disposition')).toContain(copy.name)
    const bytes = new Uint8Array(await download.arrayBuffer())

    const staged = await request('/api/admin/backups/restore', {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream', cookie: signed },
      body: bytes,
    })
    expect(staged.status).toBe(200)
    expect(await staged.json()).toMatchObject({ staged: true, boards: 1, items: 1 })
  }, 20_000)

  it('keeps health and the change feed answering while a large backup, read and restore verify run', async () => {
    const { request, signed, backups } = await world(largeLiveFile())
    expect(backups).toBeDefined()

    // The work itself runs off the main event loop: the next event-loop turn arrives before the
    // worker finishes its copy. A synchronous implementation blocks here and settles first.
    const order: string[] = []
    const firstCopy = Promise.resolve(backups!.create(new Date(Date.now() - 1_000))).then((copy) => {
      order.push('backup')
      return copy
    })
    await new Promise<void>((resolve) =>
      setImmediate(() => {
        order.push('turn')
        resolve()
      }),
    )
    expect(order).toEqual(['turn'])
    await firstCopy

    let probing = true
    const statuses: number[] = []
    const responseTimes: number[] = []
    const probes = (async () => {
      while (probing) {
        const started = performance.now()
        const [health, feed] = await Promise.all([
          request('/api/health'),
          request('/api/workspace/changes?since=0', { headers: { cookie: signed } }),
        ])
        responseTimes.push(performance.now() - started)
        statuses.push(health.status, feed.status)
        await new Promise((resolve) => setImmediate(resolve))
      }
    })()

    let lastTick = performance.now()
    let maxLoopLag = 0
    const ticker = setInterval(() => {
      const now = performance.now()
      maxLoopLag = Math.max(maxLoopLag, now - lastTick - 5)
      lastTick = now
    }, 5)

    let started = performance.now()
    const created = await request('/api/admin/backups', { method: 'POST', headers: { cookie: signed } })
    const createMs = performance.now() - started
    expect(created.status).toBe(201)
    const copy = (await created.json()) as { name: string; bytes: number }

    started = performance.now()
    const download = await request(`/api/admin/backups/${copy.name}`, { headers: { cookie: signed } })
    const bytes = new Uint8Array(await download.arrayBuffer())
    const readMs = performance.now() - started
    expect(download.status).toBe(200)
    expect(bytes.byteLength).toBe(copy.bytes)

    started = performance.now()
    const staged = await request('/api/admin/backups/restore', {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream', cookie: signed },
      body: bytes,
    })
    const stageMs = performance.now() - started
    expect(staged.status).toBe(200)
    expect(await staged.json()).toMatchObject({ staged: true, boards: 1, items: 12_000 })

    probing = false
    await probes
    clearInterval(ticker)

    expect(statuses.length).toBeGreaterThan(4)
    expect(statuses.every((status) => status === 200)).toBe(true)
    const longestOperation = Math.max(createMs, readMs, stageMs)
    // Off-event-loop execution is proved above without timing. These broad sanity bounds still
    // catch an operation that stops the world, while allowing for a busy CI worker's scheduler.
    const bound = Math.max(1_000, longestOperation * 2)
    const slowestResponse = Math.max(...responseTimes)
    expect(slowestResponse).toBeLessThan(bound)
    expect(maxLoopLag).toBeLessThan(bound)
  }, 60_000)

  it('answers a known failure in words, without the filesystem path', async () => {
    const { request, signed, live } = await world(true)
    rmSync(live!, { force: true })

    const created = await request('/api/admin/backups', { method: 'POST', headers: { cookie: signed } })
    expect(created.status).toBe(422)
    const body = (await created.json()) as { error: string }
    expect(body.error).toBe('the database file was not found')
    expect(JSON.stringify(body)).not.toContain(live)
  })

  it('answers an upload that is not a database without echoing a path', async () => {
    const { request, signed } = await world(true)
    const staged = await request('/api/admin/backups/restore', {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream', cookie: signed },
      body: new Uint8Array([1, 2, 3, 4]),
    })
    expect(staged.status).toBe(422)
    const body = (await staged.json()) as { error: string }
    expect(body.error).toBe('that file is not a database this instance can read')
    expect(JSON.stringify(body)).not.toContain(tmpdir())
  })
})
