import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, truncateSync, writeFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../../server/app.ts'
import { memoryBlobs } from '../../server/blobs/store.ts'
import type { Database } from '../../server/db.ts'
import { fromSqlite } from '../../server/sqlite.ts'
import type { Attachment } from '../../src/domain/types.ts'
import { convert } from './convert.ts'
import { readExport } from './read.ts'
import type { KzExport } from './types.ts'
import { checkUrl, importWorkspace, planUploads, runAttachments, runImport, uploadAttachments, type Deps } from './upload.ts'

/** A sleep that does not sleep and remembers how long it was asked to, and a place for the lines a run prints. */
function waiting() {
  const slept: number[] = []
  const noted: string[] = []
  return { slept, noted, wait: { sleep: async (ms: number) => void slept.push(ms), note: (line: string) => void noted.push(line) } }
}

/** The instance, except that the first `times` requests of `method` are answered 429 (as `requireV1` does). */
function limited(inner: typeof fetch, method: string, times: number, retry: { body?: number; header?: string } = { body: 7 }): typeof fetch {
  let left = times
  return ((input: string | URL | Request, init?: RequestInit) => {
    if ((init?.method ?? 'GET') === method && left > 0) {
      left -= 1
      const details = retry.body === undefined ? {} : { details: { retryAfter: retry.body } }
      return Promise.resolve(
        Response.json({ error: { code: 'rate_limited', message: 'this token may make 120 requests a minute', ...details } }, { status: 429, headers: retry.header === undefined ? {} : { 'retry-after': retry.header } }),
      )
    }
    return inner(input, init)
  }) as typeof fetch
}

const DIR = fileURLToPath(new URL('./', import.meta.url))
const FIXTURE = join(DIR, 'fixture')
const MIGRATIONS = new URL('../../migrations/', import.meta.url)
const URL_BASE = 'http://localhost'
const SCOPES = ['workspace:admin', 'items:read', 'items:write']

const temporary: string[] = []
afterEach(() => {
  for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true })
})
const tmp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'kz-upload-'))
  temporary.push(dir)
  return dir
}

function database(): Database {
  const db = new DatabaseSync(':memory:')
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
  return fromSqlite(db)
}

const sha = (bytes: string | Uint8Array) => createHash('sha256').update(bytes).digest('hex')

/** A running instance in memory, a way to call it like a client (`fetchFn`) and a log of what was asked. */
async function world(options: { storage?: boolean; scopes?: string[]; limit?: number } = {}) {
  const db = database()
  const blobs = memoryBlobs()
  const app = createApp({ database: () => db, clientIp: () => '203.0.113.9', ...(options.storage === false ? {} : { blobs }) })
  const request = (path: string, init: RequestInit = {}) =>
    Promise.resolve(app.request(path, init, { AUTH_DEV: '1', ...(options.limit === undefined ? {} : { API_RATE_LIMIT: String(options.limit) }) }))
  const login = await request('/api/auth/dev', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'ada@example.com' }),
  })
  const cookie = `fl_session=${(login.headers.get('set-cookie') ?? '').match(/fl_session=([^;]+)/)?.[1] ?? ''}`
  const minted = await request('/api/tokens', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify({ name: 'importer', scopes: options.scopes ?? SCOPES }),
  })
  if (minted.status !== 201) throw new Error(`mint refused: ${minted.status}`)
  const token = ((await minted.json()) as { secret: string }).secret

  const calls: { method: string; path: string }[] = []
  const fetchFn = ((input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input))
    calls.push({ method: init?.method ?? 'GET', path: url.pathname })
    return request(`${url.pathname}${url.search}`, init)
  }) as typeof fetch
  const posts = () => calls.filter((c) => c.method === 'POST').length

  /** The same instance, but a card's list of files always comes back empty (somebody uploads in between). */
  const blind = ((input: string | URL | Request, init?: RequestInit) =>
    (init?.method ?? 'GET') === 'GET' ? Promise.resolve(Response.json({ data: [] })) : fetchFn(input, init)) as typeof fetch

  const list = async (itemId: string) =>
    ((await (await request(`/api/v1/items/${itemId}/attachments`, { headers: { authorization: `Bearer ${token}` } })).json()) as { data: Attachment[] }).data

  return { db, blobs, token, fetchFn, blind, calls, posts, list, target: { url: URL_BASE, token } }
}

/** The fixture, converted for board 20; `change` may alter the loaded export first. */
function prepared(change?: (exp: KzExport) => void) {
  const exp = readExport(FIXTURE)
  change?.(exp)
  const converted = convert(exp, { boards: [20] })
  const cardIds = new Set(converted.workspace.items.map((i) => Number(/^kz-card-(\d+)$/.exec(i.id)![1])))
  return { exp, ...converted, cardIds }
}

/** A copy of the fixture's `anhaenge/` that a test may change. */
function files() {
  const dir = join(tmp(), 'anhaenge')
  cpSync(join(FIXTURE, 'anhaenge'), dir, { recursive: true })
  return dir
}

const NO_DIR = '/nonexistent/oversized'
const created = (exp: KzExport, id: number) => Date.parse(exp.cards.find((c) => c.id === id)!.times.createdAt)

/** What `konvertieren` leaves in `out`, for the commands that read it. */
function outFolder(p: ReturnType<typeof prepared>) {
  const out = tmp()
  writeFileSync(join(out, 'workspace.json'), JSON.stringify(p.workspace))
  mkdirSync(join(out, 'oversized'))
  for (const { cardId, html } of p.oversized) writeFileSync(join(out, 'oversized', `${cardId}.html`), html)
  return out
}

/** A fixture export on disk whose `anhaenge/` is the copy at `dir`, for the commands that read the export folder. */
function exportFolder(anhaenge: string) {
  const root = tmp()
  cpSync(join(FIXTURE, 'rohdaten'), join(root, 'rohdaten'), { recursive: true })
  cpSync(anhaenge, join(root, 'anhaenge'), { recursive: true })
  return root
}

function collect() {
  const lines: string[] = []
  const deps: Deps = { out: (line) => lines.push(line), err: (line) => lines.push(line) }
  return { lines, deps }
}

describe('planUploads', () => {
  it('plans a job per manifest entry with a file and marks the rest', () => {
    const { exp, cardIds } = prepared()
    const dir = files()
    const jobs = planUploads(exp, cardIds, NO_DIR, dir)
    expect(jobs.map((j) => j.id)).toEqual(['kz-att-5001', 'kz-att-5002', 'kz-att-5003'])
    expect(jobs[0]).toEqual({
      id: 'kz-att-5001',
      itemId: 'kz-card-103',
      fileName: 'flyer-draft.txt',
      path: join(dir, '103', '5001_flyer-draft.txt'),
      contentType: 'text/plain',
      sha256: '1733c0d2e7ef2d9cbec83dc82e992323a9548a2ee3d4553ee5521a3a0d596d83',
      createdAt: created(exp, 103),
    })
    // No content type in the manifest: none on the job either.
    expect(jobs[1]).not.toHaveProperty('contentType')
    // A manifest entry without a file is marked, and carries no name.
    expect(jobs[2]).toMatchObject({ id: 'kz-att-5003', itemId: 'kz-card-102', skip: 'noFile', fileName: '' })
  })

  it('marks an attachment a card lists and the manifest does not know', () => {
    const { exp, cardIds } = prepared((e) => {
      const card = e.cards.find((c) => c.id === 112)!
      card.attachments = [{ id: 7001, fileName: 'secret-name.pdf', link: 'https://example.invalid/7001' }]
    })
    const jobs = planUploads(exp, cardIds, NO_DIR, files())
    const job = jobs.find((j) => j.id === 'kz-att-7001')!
    expect(job).toMatchObject({ itemId: 'kz-card-112', skip: 'noFile', fileName: '', createdAt: created(exp, 112) })
  })

  it('refuses a manifest path that leaves the attachments folder', () => {
    const { exp, cardIds } = prepared((e) => {
      e.attachments[0]!.path = '../../etc/hosts'
    })
    const jobs = planUploads(exp, cardIds, NO_DIR, files())
    expect(jobs.find((j) => j.id === 'kz-att-5001')).toMatchObject({ skip: 'noFile' })
  })
})

describe('uploadAttachments', () => {
  it('uploads every file the manifest has for a converted card', async () => {
    const w = await world()
    const p = prepared()
    const jobs = planUploads(p.exp, p.cardIds, NO_DIR, files())
    expect((await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)).ok).toBe(true)

    const result = await uploadAttachments(jobs, w.target, w.fetchFn)

    expect(result).toMatchObject({ uploaded: 2, alreadyThere: 0, noFile: 1, noCard: 0, failed: [] })
    expect(result.uploaded + result.alreadyThere + result.noFile + result.noCard + result.failed.length).toBe(jobs.length)
    expect(result.ids).toEqual({ uploaded: ['kz-att-5001', 'kz-att-5002'], alreadyThere: [], noFile: ['kz-att-5003'], noCard: [] })
    expect(w.blobs.keys()).toHaveLength(2)
    expect(w.blobs.keys().every((key) => /^ws\/[^/]+\/items\/[^/]+\/[^/]+$/.test(key))).toBe(true)
    const [attachment] = await w.list('kz-card-103')
    expect(attachment).toMatchObject({
      id: 'kz-att-5001',
      itemId: 'kz-card-103',
      fileName: 'flyer-draft.txt',
      contentType: 'text/plain',
      sha256: '1733c0d2e7ef2d9cbec83dc82e992323a9548a2ee3d4553ee5521a3a0d596d83',
      createdAt: created(p.exp, 103),
    })
  })

  it('uploads nothing twice', async () => {
    const w = await world()
    const p = prepared()
    const jobs = planUploads(p.exp, p.cardIds, NO_DIR, files())
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    await uploadAttachments(jobs, w.target, w.fetchFn)
    const keys = w.blobs.keys()
    const postsBefore = w.posts()

    const again = await uploadAttachments(jobs, w.target, w.fetchFn)

    expect(again).toMatchObject({ uploaded: 0, alreadyThere: 2, noFile: 1, noCard: 0, failed: [] })
    expect(w.posts()).toBe(postsBefore)
    expect(w.blobs.keys()).toEqual(keys)
    expect(w.blobs.keys()).toHaveLength(2)
  })

  it('picks up a file that arrived later', async () => {
    const w = await world()
    const dir = files()
    const p = prepared()
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, dir), w.target, w.fetchFn)

    mkdirSync(join(dir, '112'))
    writeFileSync(join(dir, '112', '5004_late.txt'), 'arrived later')
    p.exp.attachments.push({
      cardId: 112,
      attachmentId: 5004,
      source: 'card',
      fileName: 'late.txt',
      path: '112/5004_late.txt',
      bytes: 13,
      sha256: sha('arrived later'),
      contentType: 'text/plain',
      error: null,
    })
    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, dir), w.target, w.fetchFn)

    expect(result).toMatchObject({ uploaded: 1, alreadyThere: 2, noFile: 1, failed: [] })
    expect(w.blobs.keys()).toHaveLength(3)
    expect((await w.list('kz-card-112')).map((a) => a.id)).toEqual(['kz-att-5004'])
  })

  it('does not send a file whose checksum differs from the manifest', async () => {
    const w = await world()
    const p = prepared((e) => {
      e.attachments[0]!.sha256 = sha('something else')
    })
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    const posts = w.posts()

    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, files()), w.target, w.fetchFn)

    expect(result).toMatchObject({ uploaded: 1, noFile: 1, failed: [{ id: 'kz-att-5001', reason: 'checksum' }] })
    expect(w.posts() - posts).toBe(1)
    expect(w.blobs.keys()).toHaveLength(1)
    expect(await w.list('kz-card-103')).toEqual([])
  })

  it('skips files of cards that were not converted', async () => {
    const w = await world()
    const p = prepared()
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    const cardIds = new Set([...p.cardIds].filter((id) => id !== 107))

    const result = await uploadAttachments(planUploads(p.exp, cardIds, NO_DIR, files()), w.target, w.fetchFn)

    expect(result).toMatchObject({ uploaded: 1, noCard: 1, noFile: 1, failed: [] })
    expect(result.ids.noCard).toEqual(['kz-att-5002'])
    expect(result.cards.noCard).toEqual(['kz-card-107'])
    expect(w.blobs.keys()).toHaveLength(1)
  })

  it('uploads the original of a shortened description', async () => {
    const w = await world()
    const p = prepared()
    expect(p.oversized.map((o) => o.cardId)).toEqual([107])
    const out = outFolder(p)
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)

    const jobs = planUploads(p.exp, p.cardIds, join(out, 'oversized'), files())
    const job = jobs.find((j) => j.id === 'kz-desc-107')!
    expect(job).toEqual({
      id: 'kz-desc-107',
      itemId: 'kz-card-107',
      fileName: 'description-original.html',
      path: join(out, 'oversized', '107.html'),
      contentType: 'text/html',
      sha256: sha(p.oversized[0]!.html),
      createdAt: created(p.exp, 107),
    })

    const result = await uploadAttachments(jobs, w.target, w.fetchFn)
    expect(result).toMatchObject({ uploaded: 3, noFile: 1, failed: [] })
    const onCard = await w.list('kz-card-107')
    expect(onCard.map((a) => a.id)).toEqual(['kz-att-5002', 'kz-desc-107'].sort())
    expect(onCard.find((a) => a.id === 'kz-desc-107')).toMatchObject({
      fileName: 'description-original.html',
      contentType: 'text/html',
      sha256: sha(p.oversized[0]!.html),
      size: Buffer.byteLength(p.oversized[0]!.html),
    })
  })

  it('counts the original of a shortened description of a card that was not converted as noCard', () => {
    const p = prepared()
    const out = outFolder(p)
    const jobs = planUploads(p.exp, new Set([101]), join(out, 'oversized'), files())
    expect(jobs.find((j) => j.id === 'kz-desc-107')).toMatchObject({ skip: 'noCard', itemId: 'kz-card-107' })
  })

  it('counts a file that is missing on disk as noFile and goes on', async () => {
    const w = await world()
    const dir = files()
    rmSync(join(dir, '103', '5001_flyer-draft.txt'))
    const p = prepared()
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)

    const jobs = planUploads(p.exp, p.cardIds, NO_DIR, dir)
    const result = await uploadAttachments(jobs, w.target, w.fetchFn)

    expect(result).toMatchObject({ uploaded: 1, noFile: 2, failed: [] })
    expect(result.ids.noFile).toEqual(['kz-att-5001', 'kz-att-5003'])
    expect(result.uploaded + result.alreadyThere + result.noFile + result.noCard + result.failed.length).toBe(jobs.length)
  })

  it('counts a listed attachment the manifest does not know as noFile, once', async () => {
    const w = await world()
    const p = prepared((e) => {
      e.cards.find((c) => c.id === 112)!.attachments = [{ id: 7001, fileName: 'x.pdf', link: '' }]
      e.cards.find((c) => c.id === 103)!.attachments.push({ id: 7001, fileName: 'x.pdf', link: '' })
    })
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    const jobs = planUploads(p.exp, p.cardIds, NO_DIR, files())
    const result = await uploadAttachments(jobs, w.target, w.fetchFn)
    expect(result.noFile).toBe(2)
    expect(result.ids.noFile).toEqual(['kz-att-5003', 'kz-att-7001'])
    expect(jobs.filter((j) => j.id === 'kz-att-7001')).toHaveLength(1)
  })

  it('does not send a file over 25 MB, nor one with a name over 255 characters or no name', async () => {
    const w = await world()
    const dir = files()
    writeFileSync(join(dir, '103', 'big.bin'), '')
    truncateSync(join(dir, '103', 'big.bin'), 25 * 1024 * 1024 + 1)
    const p = prepared((e) => {
      e.attachments[0] = { ...e.attachments[0]!, path: '103/big.bin', sha256: null }
      e.attachments[1] = { ...e.attachments[1]!, fileName: 'x'.repeat(256) }
      e.attachments.push({ ...e.attachments[1]!, attachmentId: 5005, fileName: '  ' })
    })
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    const posts = w.posts()

    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, dir), w.target, w.fetchFn)

    expect(result).toMatchObject({ uploaded: 0, noFile: 1 })
    expect(result.failed).toEqual([
      { id: 'kz-att-5001', reason: 'too_large' },
      { id: 'kz-att-5002', reason: 'name_too_long' },
      { id: 'kz-att-5005', reason: 'name_empty' },
    ])
    expect(w.posts()).toBe(posts)
    expect(w.blobs.keys()).toEqual([])
  })

  it('counts a 200 from the upload route as alreadyThere', async () => {
    const w = await world()
    const p = prepared()
    const jobs = planUploads(p.exp, p.cardIds, NO_DIR, files())
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    await uploadAttachments(jobs, w.target, w.fetchFn)

    // The list says "nothing yet", the route knows better.
    const result = await uploadAttachments(jobs, w.target, w.blind)

    expect(result).toMatchObject({ uploaded: 0, alreadyThere: 2, noFile: 1, failed: [] })
    expect(w.blobs.keys()).toHaveLength(2)
  })

  it('reports a file that changed under a known id as `changed`, and sends nothing', async () => {
    const w = await world()
    const dir = files()
    const p = prepared()
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, dir), w.target, w.fetchFn)
    // The export now holds another file under the same id: same attachment, other checksum.
    writeFileSync(join(dir, '103', '5001_flyer-draft.txt'), 'changed on disk')
    p.exp.attachments[0]!.sha256 = sha('changed on disk')
    const posts = w.posts()

    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, dir), w.target, w.fetchFn)

    expect(result.failed).toEqual([{ id: 'kz-att-5001', reason: 'changed' }])
    expect(result).toMatchObject({ uploaded: 0, alreadyThere: 1, noFile: 1 })
    expect(w.posts()).toBe(posts)
    expect(result.cards.failed).toEqual(['kz-card-103'])
  })

  it('reports a converter-rewritten description original as `changed` too', async () => {
    const w = await world()
    const p = prepared()
    const out = outFolder(p)
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    await uploadAttachments(planUploads(p.exp, p.cardIds, join(out, 'oversized'), files()), w.target, w.fetchFn)
    writeFileSync(join(out, 'oversized', '107.html'), '<p>rewritten by a later conversion</p>')

    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, join(out, 'oversized'), files()), w.target, w.fetchFn)

    expect(result.failed).toEqual([{ id: 'kz-desc-107', reason: 'changed' }])
    expect(result).toMatchObject({ uploaded: 0, alreadyThere: 2 })
  })

  it('counts a listed id without a checksum on the job as alreadyThere', async () => {
    const w = await world()
    const p = prepared()
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, files()), w.target, w.fetchFn)
    p.exp.attachments[0]!.sha256 = null
    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, files()), w.target, w.fetchFn)
    expect(result).toMatchObject({ uploaded: 0, alreadyThere: 2, failed: [] })
  })

  it('maps a 409 checksum_conflict found by a race to `changed`', async () => {
    const w = await world()
    const dir = files()
    const p = prepared()
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, dir), w.target, w.fetchFn)
    writeFileSync(join(dir, '103', '5001_flyer-draft.txt'), 'changed on disk')
    p.exp.attachments[0]!.sha256 = sha('changed on disk')

    // The list says "nothing yet" (somebody uploaded in between); the route knows better.
    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, dir), w.target, w.blind)

    expect(result.failed).toEqual([{ id: 'kz-att-5001', reason: 'changed' }])
    expect(result).toMatchObject({ uploaded: 0, alreadyThere: 1 })
  })

  it('reports a network error that repeats as failed and goes on', async () => {
    const w = await world()
    const p = prepared()
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    const flaky = ((input: string | URL | Request, init?: RequestInit) => {
      if (init?.method === 'POST' && String(input).includes('kz-card-103')) return Promise.reject(new Error(`connect refused for ${w.token}`))
      return w.fetchFn(input, init)
    }) as typeof fetch

    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, files()), w.target, flaky, waiting().wait)

    expect(result).toMatchObject({ uploaded: 1, noFile: 1, failed: [{ id: 'kz-att-5001', reason: 'network' }] })
    expect(JSON.stringify(result)).not.toContain(w.token)
  })

  it('reports a card the instance does not know as failed with the status', async () => {
    const w = await world()
    const p = prepared()
    // Nothing imported: every card is unknown.
    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, files()), w.target, w.fetchFn)
    expect(result).toMatchObject({ uploaded: 0, noFile: 1 })
    expect(result.failed).toEqual([
      { id: 'kz-att-5001', reason: '404 not_found' },
      { id: 'kz-att-5002', reason: '404 not_found' },
    ])
  })

  it('stops at once when the token is refused', async () => {
    const w = await world()
    const p = prepared()
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    const before = w.calls.length

    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, files()), { url: URL_BASE, token: 'kt_not_a_token' }, w.fetchFn)

    expect(w.calls.length - before).toBe(1)
    expect(result.stopped).toEqual({ reason: expect.stringContaining('401'), notTried: 2 })
    expect(result).toMatchObject({ uploaded: 0, noFile: 1, failed: [] })
    expect(JSON.stringify(result)).not.toContain('kt_not_a_token')
  })

  it('stops when the token lacks a scope', async () => {
    const w = await world({ scopes: ['workspace:admin', 'items:read'] })
    const p = prepared()
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, files()), w.target, w.fetchFn)
    expect(result.stopped?.reason).toContain('403')
    expect(result.stopped?.reason).toContain('items:write')
    expect(result).toMatchObject({ uploaded: 0, failed: [] })
    expect(result.stopped!.notTried).toBe(2)
    expect(result.uploaded + result.alreadyThere + result.noFile + result.noCard + result.failed.length + result.stopped!.notTried).toBe(3)
  })

  it('stops when the instance has no bucket', async () => {
    const w = await world({ storage: false })
    const p = prepared()
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    const before = w.calls.length

    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, files()), w.target, w.fetchFn)

    expect(w.calls.length - before).toBe(1)
    expect(result.stopped).toEqual({ reason: expect.stringContaining('not configured'), notTried: 2 })
    expect(result).toMatchObject({ uploaded: 0, failed: [] })
  })

  it('refuses a url that would send the token in clear text', async () => {
    expect(checkUrl('https://kanban.example.com/')).toBe('https://kanban.example.com')
    expect(checkUrl('http://localhost:8787')).toBe('http://localhost:8787')
    expect(checkUrl('http://127.0.0.1:8787/')).toBe('http://127.0.0.1:8787')
    for (const bad of ['http://kanban.example.com', 'ftp://localhost', 'localhost:8787', 'not a url', 'https://user:pw@kanban.example.com', 'http://localhost.example.com']) {
      expect(() => checkUrl(bad), bad).toThrowError(/--url/)
    }
    const w = await world()
    await expect(uploadAttachments([], { url: 'http://kanban.example.com', token: 'x' }, w.fetchFn)).rejects.toThrowError(/--url/)
    expect(w.calls).toEqual([])
  })

  it('counts a stop on a POST once: all outcomes plus notTried are the number of jobs', async () => {
    const w = await world()
    const dir = files()
    // Two more files on card 103: three jobs on one card.
    for (const [n, text] of [[5011, 'one'], [5012, 'two']] as const) {
      writeFileSync(join(dir, '103', `${n}_extra.txt`), text)
    }
    const p = prepared((e) => {
      for (const [n, text] of [[5011, 'one'], [5012, 'two']] as const) {
        e.attachments.push({ cardId: 103, attachmentId: n, source: 'card', fileName: `extra-${n}.txt`, path: `103/${n}_extra.txt`, bytes: 3, sha256: sha(text), contentType: null, error: null })
      }
    })
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    const refusing = ((input: string | URL | Request, init?: RequestInit) =>
      init?.method === 'POST' ? Promise.resolve(Response.json({ error: { code: 'invalid_token', message: 'x' } }, { status: 401 })) : w.fetchFn(input, init)) as typeof fetch
    const jobs = planUploads(p.exp, p.cardIds, NO_DIR, dir)
    expect(jobs.filter((j) => j.itemId === 'kz-card-103')).toHaveLength(3)

    const result = await uploadAttachments(jobs, w.target, refusing)

    expect(result.stopped).toEqual({ reason: expect.stringContaining('401'), notTried: 4 })
    // 3 jobs on card 103 and 1 on card 107 are not tried; 5003 is a noFile that needs no request.
    expect(result.uploaded + result.alreadyThere + result.noFile + result.noCard + result.failed.length + result.stopped!.notTried).toBe(jobs.length)
    expect(result.noFile).toBe(1)
  })

  it('counts every entry once when an attachment id appears twice, preferring the converted card', async () => {
    const w = await world()
    const dir = files()
    const p = prepared((e) => {
      // The same id on a card that was not imported (first) and on card 103 (second), and a third copy on 103.
      e.attachments.unshift({ ...e.attachments[0]!, cardId: 9999 })
      e.attachments.push({ ...e.attachments[1]!, attachmentId: 5001, cardId: 103 })
    })
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    const jobs = planUploads(p.exp, p.cardIds, NO_DIR, dir)
    expect(jobs).toHaveLength(p.exp.attachments.length + 0)

    const result = await uploadAttachments(jobs, w.target, w.fetchFn)

    expect(result.uploaded + result.alreadyThere + result.noFile + result.noCard + result.failed.length).toBe(jobs.length)
    expect(result.uploaded).toBe(2)
    expect(result.failed).toEqual([
      { id: 'kz-att-5001', reason: 'duplicate' },
      { id: 'kz-att-5001', reason: 'duplicate' },
    ])
    expect((await w.list('kz-card-103')).map((a) => a.id)).toEqual(['kz-att-5001'])
  })

  it('names the cause of a 403 and of a 503 in a fixed sentence', async () => {
    const answer = (status: number, code: string, message: string) =>
      (() => Promise.resolve(Response.json({ error: { code, message: `${message} SECRET-TEXT` } }, { status }))) as typeof fetch
    const p = prepared()
    const jobs = planUploads(p.exp, p.cardIds, NO_DIR, files())
    const reasonFor = async (fetchFn: typeof fetch) => (await uploadAttachments(jobs, { url: URL_BASE, token: 'kt_x' }, fetchFn)).stopped!.reason

    const scope = await reasonFor(answer(403, 'scope_required', 'this credential cannot item.read'))
    const role = await reasonFor(answer(403, 'role_forbidden', 'a viewer may not item.write'))
    const store = await reasonFor(answer(503, 'not_configured', 'attachments are not configured'))
    const notReady = await reasonFor(answer(503, 'not_configured', 'this instance has not finished migrating'))

    expect(scope).toContain('scope_required')
    expect(scope).toContain('items:write')
    expect(role).toContain('role_forbidden')
    expect(store).toContain('no file store configured')
    expect(notReady).toContain('not ready yet')
    expect(new Set([scope, role, store, notReady]).size).toBe(4)
    for (const reason of [scope, role, store, notReady]) expect(reason).not.toContain('SECRET-TEXT')
  })

  it('leaves createdAt out of the upload when the card has no readable creation time', async () => {
    const w = await world()
    const p = prepared((e) => {
      e.cards.find((c) => c.id === 103)!.times.createdAt = 'not a time'
    })
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    const jobs = planUploads(p.exp, p.cardIds, NO_DIR, files())
    expect(jobs.find((j) => j.id === 'kz-att-5001')).not.toHaveProperty('createdAt')

    await uploadAttachments(jobs, w.target, w.fetchFn)

    // The server stamps its own time (now), not 0.
    const [attachment] = await w.list('kz-card-103')
    expect(attachment!.createdAt).toBeGreaterThan(Date.now() - 60_000)
  })

  it('keeps a name with umlauts and spaces as it is', async () => {
    const w = await world()
    const dir = files()
    const p = prepared((e) => {
      e.attachments[0]!.fileName = 'Prüfung März.pdf'
    })
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, dir), w.target, w.fetchFn)
    expect((await w.list('kz-card-103'))[0]).toMatchObject({ id: 'kz-att-5001', fileName: 'Prüfung März.pdf' })
  })

  it('uploads a file of 0 bytes: the server stores it as an empty file (201)', async () => {
    const w = await world()
    const dir = files()
    writeFileSync(join(dir, '103', 'empty.txt'), '')
    const p = prepared((e) => {
      e.attachments[0] = { ...e.attachments[0]!, path: '103/empty.txt', bytes: 0, sha256: sha('') }
    })
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)

    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, dir), w.target, w.fetchFn)

    expect(result).toMatchObject({ uploaded: 2, failed: [] })
    expect((await w.list('kz-card-103'))[0]).toMatchObject({ id: 'kz-att-5001', size: 0, sha256: sha('') })
  })

  it('treats a redirect as a failure with its status and does not follow it with the token', async () => {
    const w = await world()
    const p = prepared()
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    const seen: { url: string; redirect?: string }[] = []
    const redirecting = ((input: string | URL | Request, init?: RequestInit) => {
      seen.push({ url: String(input), redirect: init?.redirect })
      if (init?.method === 'POST') return Promise.resolve(new Response(null, { status: 302, headers: { location: 'https://elsewhere.invalid/steal' } }))
      return w.fetchFn(input, init)
    }) as typeof fetch

    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, files()), w.target, redirecting)

    expect(result.failed).toEqual([
      { id: 'kz-att-5001', reason: '302' },
      { id: 'kz-att-5002', reason: '302' },
    ])
    // Every request asked not to follow, and none went to the redirect target.
    expect(seen.every((r) => r.redirect === 'manual')).toBe(true)
    expect(seen.some((r) => r.url.includes('elsewhere'))).toBe(false)
    expect(JSON.stringify(result)).not.toContain('elsewhere')
  })

  describe('when the instance limits the requests', () => {
    const first = (p: ReturnType<typeof prepared>, dir: string) => planUploads(p.exp, p.cardIds, NO_DIR, dir).filter((j) => j.id === 'kz-att-5001')

    it('waits the seconds a 429 on a POST names, plus one, and uploads then', async () => {
      const w = await world()
      const p = prepared()
      await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
      const { slept, noted, wait } = waiting()

      const result = await uploadAttachments(first(p, files()), w.target, limited(w.fetchFn, 'POST', 1, { body: 7 }), wait)

      expect(slept).toEqual([8000])
      expect(noted).toEqual(['Waiting 8 seconds (instance request limit)'])
      expect(result).toMatchObject({ uploaded: 1, failed: [] })
      expect(w.blobs.keys()).toHaveLength(1)
    })

    it('waits the same way on a 429 for the GET', async () => {
      const w = await world()
      const p = prepared()
      await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
      const { slept, wait } = waiting()

      const result = await uploadAttachments(first(p, files()), w.target, limited(w.fetchFn, 'GET', 1, { body: 7 }), wait)

      expect(slept).toEqual([8000])
      expect(result).toMatchObject({ uploaded: 1, failed: [] })
      expect(w.blobs.keys()).toHaveLength(1)
    })

    it('gives up on a job after five waits, fails it with 429 and tries the next one', async () => {
      const w = await world()
      const p = prepared()
      await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
      const { slept, wait } = waiting()
      const jobs = planUploads(p.exp, p.cardIds, NO_DIR, files())

      // Six answers of 429 in a row for the first POST: five waits, then the sixth stands.
      const result = await uploadAttachments(jobs, w.target, limited(w.fetchFn, 'POST', 6, { body: 7 }), wait)

      expect(slept).toEqual([8000, 8000, 8000, 8000, 8000])
      expect(result.failed).toEqual([{ id: 'kz-att-5001', reason: '429' }])
      expect(result).toMatchObject({ uploaded: 1, noFile: 1 })
      expect(w.blobs.keys()).toHaveLength(1)
    })

    it('caps one wait at 120 seconds, and falls back to the Retry-After header and then to 30 seconds', async () => {
      const w = await world()
      const p = prepared()
      await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
      const run = async (retry: { body?: number; header?: string }) => {
        const { slept, wait } = waiting()
        await uploadAttachments(first(p, files()), { url: URL_BASE, token: w.token }, limited(w.fetchFn, 'GET', 1, retry), wait)
        return slept
      }
      expect(await run({ body: 500 })).toEqual([120_000])
      expect(await run({ header: '3' })).toEqual([4000])
      expect(await run({})).toEqual([31_000])
    })

    it('repeats a request once after a network error, with the same bytes', async () => {
      const w = await world()
      const p = prepared()
      await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
      const { slept, noted, wait } = waiting()
      const sent: string[] = []
      let failures = 1
      const flaky = (async (input: string | URL | Request, init?: RequestInit) => {
        if (init?.method === 'POST') {
          sent.push(await ((init.body as FormData).get('file') as File).text())
          if (failures-- > 0) throw new Error(`socket hang up for Bearer ${w.token}`)
        }
        return w.fetchFn(input, init)
      }) as typeof fetch

      const result = await uploadAttachments(first(p, files()), w.target, flaky, wait)

      expect(slept).toEqual([2000])
      expect(noted).toEqual([])
      expect(sent).toHaveLength(2)
      expect(sent[0]).toBe(sent[1])
      expect(result).toMatchObject({ uploaded: 1, failed: [] })
    })

    it('counts `network` only after the second failure', async () => {
      const w = await world()
      const p = prepared()
      await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
      const { slept, wait } = waiting()
      const down = ((input: string | URL | Request, init?: RequestInit) =>
        init?.method === 'POST' ? Promise.reject(new Error('down')) : w.fetchFn(input, init)) as typeof fetch

      const result = await uploadAttachments(first(p, files()), w.target, down, wait)

      expect(slept).toEqual([2000])
      expect(result.failed).toEqual([{ id: 'kz-att-5001', reason: 'network' }])
    })

    it('waits for the real limiter of the instance and gets all files up', async () => {
      // The route's own limit (API_RATE_LIMIT) is set to 3 a minute; the sleep moves the clock the
      // limiter reads, so the window passes without anybody waiting.
      let offset = 0
      const real = Date.now.bind(Date)
      const clock = vi.spyOn(Date, 'now').mockImplementation(() => real() + offset)
      try {
        const w = await world({ limit: 3 })
        const p = prepared()
        const dir = files()
        await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
        const slept: number[] = []
        const wait = { sleep: async (ms: number) => void (slept.push(ms), (offset += ms)), note: () => {} }
        const jobs = planUploads(p.exp, p.cardIds, NO_DIR, dir)

        const result = await uploadAttachments(jobs, w.target, w.fetchFn, wait)

        // 1 (import) + GET + POST fill the window; the next GET is answered 429 by the route itself.
        expect(slept.length).toBeGreaterThanOrEqual(1)
        expect(result).toMatchObject({ uploaded: 2, noFile: 1, failed: [] })
        expect(w.blobs.keys()).toHaveLength(2)
        // A sleep that does not move the clock leaves the window shut: the jobs fail with 429.
        const w2 = await world({ limit: 3 })
        await importWorkspace(JSON.stringify(p.workspace), w2.target, w2.fetchFn)
        const stuck = await uploadAttachments(jobs, w2.target, w2.fetchFn, { sleep: async () => {}, note: () => {} })
        expect(stuck.failed.length).toBeGreaterThan(0)
        expect(stuck.failed.every((f) => f.reason === '429')).toBe(true)
      } finally {
        clock.mockRestore()
      }
    })
  })
})

describe('importWorkspace', () => {
  it('posts the file and answers with the counts of the server', async () => {
    const w = await world()
    const p = prepared()
    const answer = await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    expect(answer).toEqual({ ok: true, boards: p.workspace.boards.length, items: p.workspace.items.length })
  })

  it('waits on a 429 for its single request and then imports', async () => {
    const w = await world()
    const p = prepared()
    const { slept, noted, wait } = waiting()
    const answer = await importWorkspace(JSON.stringify(p.workspace), w.target, limited(w.fetchFn, 'POST', 1, { body: 1 }), wait)
    expect(answer).toEqual({ ok: true, boards: p.workspace.boards.length, items: p.workspace.items.length })
    expect(slept).toEqual([2000])
    expect(noted).toEqual(['Waiting 2 seconds (instance request limit)'])
  })

  it('says the instance already has boards on a 409, and changes nothing', async () => {
    const w = await world()
    const p = prepared()
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    const again = await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    expect(again).toEqual({ ok: false, message: expect.stringContaining('already has boards') })
  })

  it('does not repeat the post after a network error, and says the import may have arrived', async () => {
    const w = await world()
    const p = prepared()
    const { slept, wait } = waiting()
    let posts = 0
    // The server writes, then the connection breaks before the answer arrives.
    const broken = (async (input: string | URL | Request, init?: RequestInit) => {
      if (init?.method === 'POST') {
        posts += 1
        await w.fetchFn(input, init)
        throw new Error('socket hang up')
      }
      return w.fetchFn(input, init)
    }) as typeof fetch
    const answer = await importWorkspace(JSON.stringify(p.workspace), w.target, broken, wait)
    expect(posts).toBe(1)
    expect(slept).toEqual([])
    expect(answer).toEqual({ ok: false, message: expect.stringContaining('unclear') })
    expect(answer.ok === false && answer.message).toContain('check in the instance whether')
    expect(answer.ok === false && answer.message).not.toContain('nothing was changed')

    const timedOut = (() => Promise.reject(new DOMException('The operation was aborted due to timeout', 'TimeoutError'))) as typeof fetch
    const late = await importWorkspace(JSON.stringify(p.workspace), w.target, timedOut, wait)
    expect(late).toEqual({ ok: false, message: expect.stringContaining('unclear') })
    expect(slept).toEqual([])
  })

  it('does not echo the token when the request fails', async () => {
    const w = await world()
    const broken = (() => Promise.reject(new TypeError(`bad header value: Bearer ${w.token}`))) as typeof fetch
    const answer = await importWorkspace('{}', w.target, broken)
    expect(answer.ok).toBe(false)
    expect(JSON.stringify(answer)).not.toContain(w.token)
  })
})

describe('the commands', () => {
  it('never prints the token', async () => {
    const w = await world()
    const p = prepared()
    const out = outFolder(p)
    const root = exportFolder(files())
    const secret = 'kt_super_secret_value_1234567890'
    const { lines, deps: plainDeps } = collect()
    const deps: Deps = { ...plainDeps, sleep: async () => {} }
    const file = join(out, 'workspace.json')
    /** A network layer that quotes the request headers in its error, as some do. */
    const quoting = (token: string) =>
      ((input: string | URL | Request, init?: RequestInit) =>
        init?.method === 'POST' ? Promise.reject(new Error(`failed with Authorization: Bearer ${token}`)) : w.fetchFn(input, init)) as typeof fetch

    // A token the instance refuses (401), then a network that quotes it, with the refused and with a valid one.
    await runImport({ file: file, url: URL_BASE }, { KT_TOKEN: secret }, { ...deps, fetchFn: w.fetchFn })
    await runAttachments({ exportDir: root, outDir: out, url: URL_BASE }, { KT_TOKEN: secret }, { ...deps, fetchFn: w.fetchFn })
    await runImport({ file: file, url: URL_BASE }, { KT_TOKEN: secret }, { ...deps, fetchFn: quoting(secret) })
    await runImport({ file: file, url: URL_BASE }, { KT_TOKEN: w.token }, { ...deps, fetchFn: quoting(w.token) })
    await runImport({ file: file, url: URL_BASE }, { KT_TOKEN: w.token }, { ...deps, fetchFn: w.fetchFn })
    await runAttachments({ exportDir: root, outDir: out, url: URL_BASE }, { KT_TOKEN: w.token }, { ...deps, fetchFn: quoting(w.token) })

    const everything = [...lines, readFileSync(join(out, 'attachments-report.json'), 'utf8')].join('\n')
    expect(everything).not.toContain(secret)
    expect(everything).not.toContain(w.token)
    expect(lines.length).toBeGreaterThan(0)
  })

  it('prints one line per wait on a 429 and still no token and no file name', async () => {
    const w = await world()
    const p = prepared()
    const out = outFolder(p)
    const root = exportFolder(files())
    const { lines, deps } = collect()
    const { slept } = waiting()
    const env = { KT_TOKEN: w.token }
    await runImport({ file: join(out, 'workspace.json'), url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })

    const code = await runAttachments({ exportDir: root, outDir: out, url: URL_BASE }, env, {
      ...deps,
      fetchFn: limited(limited(w.fetchFn, 'POST', 1, { body: 4 }), 'GET', 1, { body: 4 }),
      sleep: async (ms) => void slept.push(ms),
    })

    expect(code).toBe(0)
    expect(slept).toEqual([5000, 5000])
    expect(lines.filter((l) => l.startsWith('Waiting'))).toEqual(['Waiting 5 seconds (instance request limit)', 'Waiting 5 seconds (instance request limit)'])
    const everything = [...lines, readFileSync(join(out, 'attachments-report.json'), 'utf8')].join('\n')
    for (const secret of [w.token, 'flyer-draft', 'notes.txt', 'hall-plan']) expect(everything).not.toContain(secret)
  })

  it('prints and reports ids and counts, never a file name', async () => {
    const w = await world()
    const p = prepared()
    const out = outFolder(p)
    const root = exportFolder(files())
    const { lines, deps } = collect()
    await runImport({ file: join(out, 'workspace.json'), url: URL_BASE }, { KT_TOKEN: w.token }, { ...deps, fetchFn: w.fetchFn })
    const code = await runAttachments({ exportDir: root, outDir: out, url: URL_BASE }, { KT_TOKEN: w.token }, { ...deps, fetchFn: w.fetchFn })

    expect(code).toBe(0)
    const everything = [...lines, readFileSync(join(out, 'attachments-report.json'), 'utf8')].join('\n')
    for (const name of ['flyer-draft', 'notes.txt', 'hall-plan', 'beschreibung-original']) expect(everything).not.toContain(name)
  })

  it('writes attachments-report.json with counts and ids, the same for the same state, and no time', async () => {
    const w = await world()
    const p = prepared()
    const out = outFolder(p)
    const root = exportFolder(files())
    const { deps } = collect()
    const env = { KT_TOKEN: w.token }
    await runImport({ file: join(out, 'workspace.json'), url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })

    const first = await runAttachments({ exportDir: root, outDir: out, url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })
    const report = JSON.parse(readFileSync(join(out, 'attachments-report.json'), 'utf8'))
    expect(first).toBe(0)
    expect(report).toEqual({
      uploaded: 3,
      alreadyThere: 0,
      noFile: 1,
      noCard: 0,
      failed: [],
      ids: { uploaded: ['kz-att-5001', 'kz-att-5002', 'kz-desc-107'], alreadyThere: [], noFile: ['kz-att-5003'], noCard: [] },
      cards: { uploaded: ['kz-card-103', 'kz-card-107'], alreadyThere: [], noFile: ['kz-card-102'], noCard: [], failed: [] },
    })

    await runAttachments({ exportDir: root, outDir: out, url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })
    const second = readFileSync(join(out, 'attachments-report.json'), 'utf8')
    expect(JSON.parse(second)).toMatchObject({ uploaded: 0, alreadyThere: 3, noFile: 1 })
    await runAttachments({ exportDir: root, outDir: out, url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })
    expect(readFileSync(join(out, 'attachments-report.json'), 'utf8')).toBe(second)
    expect(second).toMatch(/\n$/)
    expect(readdirSync(out).sort()).toEqual(['attachments-report.json', 'oversized', 'workspace.json'])
  })

  it('uploads for the cards of workspace.json only, narrowed by --boards', async () => {
    const w = await world()
    const p = prepared()
    const out = outFolder(p)
    const root = exportFolder(files())
    const { deps } = collect()
    const env = { KT_TOKEN: w.token }
    await runImport({ file: join(out, 'workspace.json'), url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })

    // Board 23 has no cards in the fixture: nothing of the converted board 20 is in scope.
    await runAttachments({ exportDir: root, outDir: out, url: URL_BASE, boards: [23] }, env, { ...deps, fetchFn: w.fetchFn })
    const narrowed = JSON.parse(readFileSync(join(out, 'attachments-report.json'), 'utf8'))
    expect(narrowed).toMatchObject({ uploaded: 0, noCard: 4, noFile: 0 })
    expect(w.blobs.keys()).toEqual([])

    // A workspace.json without card 107: its file is no one's.
    const reduced = { ...p.workspace, items: p.workspace.items.filter((i) => i.id !== 'kz-card-107') }
    writeFileSync(join(out, 'workspace.json'), JSON.stringify(reduced))
    await runAttachments({ exportDir: root, outDir: out, url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })
    expect(JSON.parse(readFileSync(join(out, 'attachments-report.json'), 'utf8'))).toMatchObject({ uploaded: 1, noCard: 2, noFile: 1 })
  })

  it('stops with one message and exit code 1 when the instance has no bucket', async () => {
    const w = await world({ storage: false })
    const p = prepared()
    const out = outFolder(p)
    const root = exportFolder(files())
    const { lines, deps } = collect()
    const env = { KT_TOKEN: w.token }
    await runImport({ file: join(out, 'workspace.json'), url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })

    const code = await runAttachments({ exportDir: root, outDir: out, url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })

    expect(code).toBe(1)
    expect(lines.filter((l) => l.includes('not configured') || l.includes('Speicher'))).toHaveLength(1)
    expect(JSON.parse(readFileSync(join(out, 'attachments-report.json'), 'utf8')).stopped).toMatchObject({ notTried: 3 })
  })

  it('refuses a missing token, a clear-text url and a missing workspace.json before it asks the instance', async () => {
    const w = await world()
    const p = prepared()
    const out = outFolder(p)
    const root = exportFolder(files())
    const { lines, deps } = collect()
    const withFetch = { ...deps, fetchFn: w.fetchFn }

    expect(await runAttachments({ exportDir: root, outDir: out, url: URL_BASE }, {}, withFetch)).toBe(1)
    expect(lines.at(-1)).toContain('KT_TOKEN')
    expect(await runAttachments({ exportDir: root, outDir: out, url: 'http://kanban.example.com' }, { KT_TOKEN: 'x' }, withFetch)).toBe(1)
    expect(lines.at(-1)).toContain('--url')
    rmSync(join(out, 'workspace.json'))
    expect(await runAttachments({ exportDir: root, outDir: out, url: URL_BASE }, { KT_TOKEN: 'x' }, withFetch)).toBe(1)
    expect(lines.at(-1)).toContain('convert first, then import')
    expect(await runImport({ file: join(out, 'nope.json'), url: URL_BASE }, { KT_TOKEN: 'x' }, withFetch)).toBe(1)
    expect(w.calls).toEqual([])
    expect(existsSync(join(out, 'attachments-report.json'))).toBe(false)
  })

  it('einspielen exits 1 after a network error and tells to check the instance before trying again', async () => {
    const w = await world()
    const p = prepared()
    const out = outFolder(p)
    const { lines, deps } = collect()
    let posts = 0
    const broken = (async (input: string | URL | Request, init?: RequestInit) => {
      if (init?.method === 'POST') {
        posts += 1
        await w.fetchFn(input, init)
        throw new Error('socket hang up')
      }
      return w.fetchFn(input, init)
    }) as typeof fetch
    expect(await runImport({ file: join(out, 'workspace.json'), url: URL_BASE }, { KT_TOKEN: w.token }, { ...deps, fetchFn: broken, sleep: async () => {} })).toBe(1)
    expect(posts).toBe(1)
    expect(lines).toHaveLength(1)
    expect(lines[0]).toContain('unclear')
    expect(lines[0]).toContain('check in the instance whether')
  })

  it('import prints the counts, and on a second call says the instance has boards and exits 1', async () => {
    const w = await world()
    const p = prepared()
    const out = outFolder(p)
    const { lines, deps } = collect()
    const env = { KT_TOKEN: w.token }
    const args = { file: join(out, 'workspace.json'), url: URL_BASE }

    expect(await runImport(args, env, { ...deps, fetchFn: w.fetchFn })).toBe(0)
    expect(lines).toEqual([`Boards: ${p.workspace.boards.length}`, `Cards: ${p.workspace.items.length}`])

    lines.length = 0
    expect(await runImport(args, env, { ...deps, fetchFn: w.fetchFn })).toBe(1)
    expect(lines).toHaveLength(1)
    expect(lines[0]).toContain('already has boards')
    expect(lines[0]).toContain('nothing was changed')
  })

  it('does not print what an invalid workspace.json or manifest quotes', async () => {
    const w = await world()
    const p = prepared()
    const out = outFolder(p)
    const root = exportFolder(files())
    const { lines, deps } = collect()
    const env = { KT_TOKEN: w.token }
    const marker = 'PERSONAL-MARKER-Mueller'

    // A broken workspace.json: V8 quotes the start of the text in `Unexpected token`.
    writeFileSync(join(out, 'workspace.json'), `oops {"items": [{"id": "kz-card-1", "title": "${marker}"}]}`)
    expect(await runAttachments({ exportDir: root, outDir: out, url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })).toBe(1)
    // A broken manifest, with a good workspace.json.
    writeFileSync(join(out, 'workspace.json'), JSON.stringify(p.workspace))
    writeFileSync(join(root, 'anhaenge', 'manifest.json'), `oops [{"dateiname": "${marker}.pdf"}]`)
    expect(await runAttachments({ exportDir: root, outDir: out, url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })).toBe(1)
    // And a broken file for einspielen: the answer is the server's, never the file's text.
    writeFileSync(join(out, 'bad.json'), `oops {"items": "${marker}"}`)
    await runImport({ file: join(out, 'bad.json'), url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })

    expect(lines.length).toBeGreaterThanOrEqual(3)
    expect(lines.join('\n')).not.toContain(marker)
    expect(lines.join('\n')).not.toContain('oops')
    expect(lines.some((l) => l.includes('Cannot parse'))).toBe(true)
  })
})
