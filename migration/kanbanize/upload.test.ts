import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, truncateSync, writeFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp } from '../../server/app.ts'
import { memoryBlobs } from '../../server/blobs/store.ts'
import type { Database } from '../../server/db.ts'
import { fromSqlite } from '../../server/sqlite.ts'
import type { Attachment } from '../../src/domain/types.ts'
import { convert } from './convert.ts'
import { readExport } from './read.ts'
import type { KzExport } from './types.ts'
import { checkUrl, importWorkspace, planUploads, runAnhaenge, runEinspielen, uploadAttachments, type Deps } from './upload.ts'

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
async function world(options: { storage?: boolean; scopes?: string[] } = {}) {
  const db = database()
  const blobs = memoryBlobs()
  const app = createApp({ database: () => db, clientIp: () => '203.0.113.9', ...(options.storage === false ? {} : { blobs }) })
  const request = (path: string, init: RequestInit = {}) => Promise.resolve(app.request(path, init, { AUTH_DEV: '1' }))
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

const NO_DIR = '/nonexistent/ueberlang'
const created = (exp: KzExport, id: number) => Date.parse(exp.cards.find((c) => c.id === id)!.times.createdAt)

/** What `konvertieren` leaves in `out`, for the commands that read it. */
function outFolder(p: ReturnType<typeof prepared>) {
  const out = tmp()
  writeFileSync(join(out, 'workspace.json'), JSON.stringify(p.workspace))
  mkdirSync(join(out, 'ueberlang'))
  for (const { cardId, html } of p.oversized) writeFileSync(join(out, 'ueberlang', `${cardId}.html`), html)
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

    const jobs = planUploads(p.exp, p.cardIds, join(out, 'ueberlang'), files())
    const job = jobs.find((j) => j.id === 'kz-desc-107')!
    expect(job).toEqual({
      id: 'kz-desc-107',
      itemId: 'kz-card-107',
      fileName: 'beschreibung-original.html',
      path: join(out, 'ueberlang', '107.html'),
      contentType: 'text/html',
      sha256: sha(p.oversized[0]!.html),
      createdAt: created(p.exp, 107),
    })

    const result = await uploadAttachments(jobs, w.target, w.fetchFn)
    expect(result).toMatchObject({ uploaded: 3, noFile: 1, failed: [] })
    const onCard = await w.list('kz-card-107')
    expect(onCard.map((a) => a.id)).toEqual(['kz-att-5002', 'kz-desc-107'].sort())
    expect(onCard.find((a) => a.id === 'kz-desc-107')).toMatchObject({
      fileName: 'beschreibung-original.html',
      contentType: 'text/html',
      sha256: sha(p.oversized[0]!.html),
      size: Buffer.byteLength(p.oversized[0]!.html),
    })
  })

  it('counts the original of a shortened description of a card that was not converted as noCard', () => {
    const p = prepared()
    const out = outFolder(p)
    const jobs = planUploads(p.exp, new Set([101]), join(out, 'ueberlang'), files())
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

  it('reports a changed file under a known id as failed with the status and code', async () => {
    const w = await world()
    const dir = files()
    const p = prepared()
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, dir), w.target, w.fetchFn)
    // The manifest now says another file: same id, other checksum.
    writeFileSync(join(dir, '103', '5001_flyer-draft.txt'), 'changed on disk')
    p.exp.attachments[0]!.sha256 = sha('changed on disk')

    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, dir), w.target, w.blind)

    expect(result.failed).toEqual([{ id: 'kz-att-5001', reason: '409 checksum_conflict' }])
    expect(result).toMatchObject({ uploaded: 0, alreadyThere: 1 })
  })

  it('reports a network error as failed and goes on', async () => {
    const w = await world()
    const p = prepared()
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    let first = true
    const flaky = ((input: string | URL | Request, init?: RequestInit) => {
      if (init?.method === 'POST' && first) {
        first = false
        return Promise.reject(new Error(`connect refused for ${w.token}`))
      }
      return w.fetchFn(input, init)
    }) as typeof fetch

    const result = await uploadAttachments(planUploads(p.exp, p.cardIds, NO_DIR, files()), w.target, flaky)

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
})

describe('importWorkspace', () => {
  it('posts the file and answers with the counts of the server', async () => {
    const w = await world()
    const p = prepared()
    const answer = await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    expect(answer).toEqual({ ok: true, boards: p.workspace.boards.length, items: p.workspace.items.length })
  })

  it('says the instance already has boards on a 409, and changes nothing', async () => {
    const w = await world()
    const p = prepared()
    await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    const again = await importWorkspace(JSON.stringify(p.workspace), w.target, w.fetchFn)
    expect(again).toEqual({ ok: false, message: expect.stringContaining('schon Boards') })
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
    const { lines, deps } = collect()
    const file = join(out, 'workspace.json')
    /** A network layer that quotes the request headers in its error, as some do. */
    const quoting = (token: string) =>
      ((input: string | URL | Request, init?: RequestInit) =>
        init?.method === 'POST' ? Promise.reject(new Error(`failed with Authorization: Bearer ${token}`)) : w.fetchFn(input, init)) as typeof fetch

    // A token the instance refuses (401), then a network that quotes it, with the refused and with a valid one.
    await runEinspielen({ datei: file, url: URL_BASE }, { KT_TOKEN: secret }, { ...deps, fetchFn: w.fetchFn })
    await runAnhaenge({ exportDir: root, outDir: out, url: URL_BASE }, { KT_TOKEN: secret }, { ...deps, fetchFn: w.fetchFn })
    await runEinspielen({ datei: file, url: URL_BASE }, { KT_TOKEN: secret }, { ...deps, fetchFn: quoting(secret) })
    await runEinspielen({ datei: file, url: URL_BASE }, { KT_TOKEN: w.token }, { ...deps, fetchFn: quoting(w.token) })
    await runEinspielen({ datei: file, url: URL_BASE }, { KT_TOKEN: w.token }, { ...deps, fetchFn: w.fetchFn })
    await runAnhaenge({ exportDir: root, outDir: out, url: URL_BASE }, { KT_TOKEN: w.token }, { ...deps, fetchFn: quoting(w.token) })

    const everything = [...lines, readFileSync(join(out, 'anhaenge-bericht.json'), 'utf8')].join('\n')
    expect(everything).not.toContain(secret)
    expect(everything).not.toContain(w.token)
    expect(lines.length).toBeGreaterThan(0)
  })

  it('prints and reports ids and counts, never a file name', async () => {
    const w = await world()
    const p = prepared()
    const out = outFolder(p)
    const root = exportFolder(files())
    const { lines, deps } = collect()
    await runEinspielen({ datei: join(out, 'workspace.json'), url: URL_BASE }, { KT_TOKEN: w.token }, { ...deps, fetchFn: w.fetchFn })
    const code = await runAnhaenge({ exportDir: root, outDir: out, url: URL_BASE }, { KT_TOKEN: w.token }, { ...deps, fetchFn: w.fetchFn })

    expect(code).toBe(0)
    const everything = [...lines, readFileSync(join(out, 'anhaenge-bericht.json'), 'utf8')].join('\n')
    for (const name of ['flyer-draft', 'notes.txt', 'hall-plan', 'beschreibung-original']) expect(everything).not.toContain(name)
  })

  it('writes anhaenge-bericht.json with counts and ids, the same for the same state, and no time', async () => {
    const w = await world()
    const p = prepared()
    const out = outFolder(p)
    const root = exportFolder(files())
    const { deps } = collect()
    const env = { KT_TOKEN: w.token }
    await runEinspielen({ datei: join(out, 'workspace.json'), url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })

    const first = await runAnhaenge({ exportDir: root, outDir: out, url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })
    const bericht = JSON.parse(readFileSync(join(out, 'anhaenge-bericht.json'), 'utf8'))
    expect(first).toBe(0)
    expect(bericht).toEqual({
      uploaded: 3,
      alreadyThere: 0,
      noFile: 1,
      noCard: 0,
      failed: [],
      ids: { uploaded: ['kz-att-5001', 'kz-att-5002', 'kz-desc-107'], alreadyThere: [], noFile: ['kz-att-5003'], noCard: [] },
      cards: { uploaded: ['kz-card-103', 'kz-card-107'], alreadyThere: [], noFile: ['kz-card-102'], noCard: [], failed: [] },
    })

    await runAnhaenge({ exportDir: root, outDir: out, url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })
    const second = readFileSync(join(out, 'anhaenge-bericht.json'), 'utf8')
    expect(JSON.parse(second)).toMatchObject({ uploaded: 0, alreadyThere: 3, noFile: 1 })
    await runAnhaenge({ exportDir: root, outDir: out, url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })
    expect(readFileSync(join(out, 'anhaenge-bericht.json'), 'utf8')).toBe(second)
    expect(second).toMatch(/\n$/)
    expect(readdirSync(out).sort()).toEqual(['anhaenge-bericht.json', 'ueberlang', 'workspace.json'])
  })

  it('uploads for the cards of workspace.json only, narrowed by --boards', async () => {
    const w = await world()
    const p = prepared()
    const out = outFolder(p)
    const root = exportFolder(files())
    const { deps } = collect()
    const env = { KT_TOKEN: w.token }
    await runEinspielen({ datei: join(out, 'workspace.json'), url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })

    // Board 23 has no cards in the fixture: nothing of the converted board 20 is in scope.
    await runAnhaenge({ exportDir: root, outDir: out, url: URL_BASE, boards: [23] }, env, { ...deps, fetchFn: w.fetchFn })
    const narrowed = JSON.parse(readFileSync(join(out, 'anhaenge-bericht.json'), 'utf8'))
    expect(narrowed).toMatchObject({ uploaded: 0, noCard: 4, noFile: 0 })
    expect(w.blobs.keys()).toEqual([])

    // A workspace.json without card 107: its file is no one's.
    const reduced = { ...p.workspace, items: p.workspace.items.filter((i) => i.id !== 'kz-card-107') }
    writeFileSync(join(out, 'workspace.json'), JSON.stringify(reduced))
    await runAnhaenge({ exportDir: root, outDir: out, url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })
    expect(JSON.parse(readFileSync(join(out, 'anhaenge-bericht.json'), 'utf8'))).toMatchObject({ uploaded: 1, noCard: 2, noFile: 1 })
  })

  it('stops with one message and exit code 1 when the instance has no bucket', async () => {
    const w = await world({ storage: false })
    const p = prepared()
    const out = outFolder(p)
    const root = exportFolder(files())
    const { lines, deps } = collect()
    const env = { KT_TOKEN: w.token }
    await runEinspielen({ datei: join(out, 'workspace.json'), url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })

    const code = await runAnhaenge({ exportDir: root, outDir: out, url: URL_BASE }, env, { ...deps, fetchFn: w.fetchFn })

    expect(code).toBe(1)
    expect(lines.filter((l) => l.includes('not configured') || l.includes('Speicher'))).toHaveLength(1)
    expect(JSON.parse(readFileSync(join(out, 'anhaenge-bericht.json'), 'utf8')).stopped).toMatchObject({ notTried: 3 })
  })

  it('refuses a missing token, a clear-text url and a missing workspace.json before it asks the instance', async () => {
    const w = await world()
    const p = prepared()
    const out = outFolder(p)
    const root = exportFolder(files())
    const { lines, deps } = collect()
    const withFetch = { ...deps, fetchFn: w.fetchFn }

    expect(await runAnhaenge({ exportDir: root, outDir: out, url: URL_BASE }, {}, withFetch)).toBe(1)
    expect(lines.at(-1)).toContain('KT_TOKEN')
    expect(await runAnhaenge({ exportDir: root, outDir: out, url: 'http://kanban.example.com' }, { KT_TOKEN: 'x' }, withFetch)).toBe(1)
    expect(lines.at(-1)).toContain('--url')
    rmSync(join(out, 'workspace.json'))
    expect(await runAnhaenge({ exportDir: root, outDir: out, url: URL_BASE }, { KT_TOKEN: 'x' }, withFetch)).toBe(1)
    expect(lines.at(-1)).toContain('konvertieren')
    expect(await runEinspielen({ datei: join(out, 'nope.json'), url: URL_BASE }, { KT_TOKEN: 'x' }, withFetch)).toBe(1)
    expect(w.calls).toEqual([])
    expect(existsSync(join(out, 'anhaenge-bericht.json'))).toBe(false)
  })

  it('einspielen prints the counts, and on a second call says the instance has boards and exits 1', async () => {
    const w = await world()
    const p = prepared()
    const out = outFolder(p)
    const { lines, deps } = collect()
    const env = { KT_TOKEN: w.token }
    const args = { datei: join(out, 'workspace.json'), url: URL_BASE }

    expect(await runEinspielen(args, env, { ...deps, fetchFn: w.fetchFn })).toBe(0)
    expect(lines).toEqual([`Boards: ${p.workspace.boards.length}`, `Karten: ${p.workspace.items.length}`])

    lines.length = 0
    expect(await runEinspielen(args, env, { ...deps, fetchFn: w.fetchFn })).toBe(1)
    expect(lines).toHaveLength(1)
    expect(lines[0]).toContain('schon Boards')
    expect(lines[0]).toContain('nicht verändert')
  })
})
