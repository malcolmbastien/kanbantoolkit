/**
 * Files on a card: where they are kept, who may reach them, and what is never written down.
 *
 * The bucket is `memoryBlobs()`: the tests never talk to a real store. What they hold the routes to
 * is the contract the S3 store shares — a key made of ids only, a download that is a redirect to a
 * signed address, and nothing stored before a file has been checked.
 */

import { readFileSync, readdirSync } from 'node:fs'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Socket } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it, vi } from 'vitest'
import { createApp } from './app'
import type { Database } from './db'
import { fromSqlite } from './sqlite'
import { writeWorkspace } from './workspace/write'
import type { Workspace } from './workspace/types'
import { BLOB_TIMEOUT_MS, MEMORY_BLOB_URL, blobKey, contentDisposition, memoryBlobs, type BlobStore } from './blobs/store'
import { fsBlobs } from './blobs/fs'
import { s3Blobs, s3ConfigFrom } from './blobs/s3'
import type { Attachment } from '../src/domain/types'

const MIGRATIONS = new URL('../migrations/', import.meta.url)

function database(): Database {
  const db = new DatabaseSync(':memory:')
  db.exec('PRAGMA foreign_keys = ON')
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
  return fromSqlite(db)
}

const seeded = (): Workspace => ({
  meUserId: 'u-owner',
  boardId: '',
  flows: [],
  users: [],
  issueTypes: [{ id: 't-card', name: 'Card', color: '#0ea5e9' }],
  boards: [],
  lanes: [],
  items: [],
  placements: [],
  edges: [],
  links: [],
  objectives: [],
  periods: [],
  keyResults: [],
  boardTemplates: [],
  savedFilters: [],
  collapsedLanes: {},
})

const cookieOf = (response: Response) =>
  `fl_session=${(response.headers.get('set-cookie') ?? '').match(/fl_session=([^;]+)/)?.[1] ?? ''}`

const MB = 1024 * 1024

/** A multipart body with one file and, for the token routes, the fields that travel beside it. */
function upload(bytes: Uint8Array<ArrayBuffer> | string, name: string, type?: string, fields: Record<string, string> = {}): FormData {
  const form = new FormData()
  const content = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes
  form.append('file', new File([content], name, type === undefined ? {} : { type }))
  for (const [key, value] of Object.entries(fields)) form.append(key, value)
  return form
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function world(
  options: {
    storage?: boolean
    wrap?: (blobs: BlobStore) => BlobStore
    store?: BlobStore
    signingSecret?: string
    delayAttachments?: number
    wrapDb?: (db: Database) => Database
  } = {},
) {
  const base = database()
  await writeWorkspace(base, seeded(), 'workspace')
  await base.run("UPDATE workspace SET name = 'Team Atlas' WHERE id = 'workspace'")
  await base.run(
    "INSERT INTO items (id, title, type_id, created_at, rev, workspace_id) VALUES ('i-1', 'A card', 't-card', 0, 1, 'workspace')",
  )
  await base.run('UPDATE instance_settings SET allowed_domains = ?1', [JSON.stringify(['example.com'])])

  const wrapped = options.wrapDb ? options.wrapDb(base) : base
  const db: Database = options.delayAttachments
    ? {
        ...wrapped,
        run: async (sql, params) => {
          if (sql.includes('INSERT OR IGNORE INTO attachments')) {
            await new Promise((resolve) => setTimeout(resolve, options.delayAttachments))
          }
          return wrapped.run(sql, params)
        },
      }
    : wrapped

  const blobs = memoryBlobs()
  const app = createApp({
    database: () => db,
    clientIp: () => '203.0.113.9',
    ...(options.storage === false ? {} : { blobs: options.store ?? (options.wrap ? options.wrap(blobs) : blobs) }),
    ...(options.signingSecret ? { blobSigningSecret: options.signingSecret } : {}),
  })
  const request = (path: string, init: RequestInit = {}) => app.request(path, init, { AUTH_DEV: '1' })

  const signIn = async (email: string, role: 'viewer' | 'editor' | 'admin' = 'editor') => {
    const response = await request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    if (response.status !== 200) throw new Error(`sign-in refused for ${email}: ${response.status}`)
    const cookie = cookieOf(response)
    const person = (await db.get<{ id: string }>('SELECT id FROM users WHERE email = ?1', [email]))!
    await db.run(
      `INSERT INTO workspace_members (workspace_id, user_id, role) VALUES ('workspace', ?1, ?2)
       ON CONFLICT (workspace_id, user_id) DO UPDATE SET role = excluded.role`,
      [person.id, role],
    )
    // No content type of our own: a FormData body sets its own boundary.
    const call = (path: string, init: RequestInit = {}) =>
      request(path, { ...init, headers: { cookie, ...(init.headers as Record<string, string>) } })
    return { id: person.id, cookie, call }
  }

  /** An operator outside the workspace, so deleting it does not take the last administrator. */
  const operator = async () => {
    await request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'operator@example.com' }),
    })
    const id = (await db.get<{ id: string }>("SELECT id FROM users WHERE email = 'operator@example.com'"))!.id
    await db.run("UPDATE instance_members SET role = 'admin' WHERE user_id = ?1", [id])
    await db.run('DELETE FROM workspace_members WHERE user_id = ?1', [id])
  }

  /** Mint a token through the real route, and answer a caller that uses only it. */
  const token = async (person: { call: (path: string, init?: RequestInit) => Response | Promise<Response> }, scopes: string[]) => {
    const response = await person.call('/api/tokens', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'importer', scopes }),
    })
    if (response.status !== 201) throw new Error(`mint refused: ${response.status} ${await response.text()}`)
    const { secret } = (await response.json()) as { secret: string }
    return (path: string, init: RequestInit = {}) =>
      request(`/api/v1${path}`, {
        ...init,
        headers: { authorization: `Bearer ${secret}`, ...(init.headers as Record<string, string>) },
      })
  }

  return { db, blobs, request, signIn, operator, token }
}

/** A local S3-compatible endpoint whose replies a test controls, with sockets counted. */
async function s3Stub(handle: (req: IncomingMessage, res: ServerResponse) => void | Promise<void>) {
  const sockets = new Set<Socket>()
  const requests: Array<{ method: string; url: string }> = []
  const waiters: Array<{ count: number; resolve: () => void }> = []
  const server = createServer((req, res) => {
    requests.push({ method: req.method ?? '', url: req.url ?? '' })
    req.resume()
    for (let index = waiters.length - 1; index >= 0; index--) {
      const waiter = waiters[index]!
      if (requests.length >= waiter.count) {
        waiters.splice(index, 1)
        waiter.resolve()
      }
    }
    void handle(req, res)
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
    requests,
    waitForRequests(count: number) {
      if (requests.length >= count) return Promise.resolve()
      return new Promise<void>((resolve) => waiters.push({ count, resolve }))
    },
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

const s3TestConfig = (endpoint: string) => ({
  endpoint,
  bucket: 'test-bucket',
  accessKeyId: 'test-access-key',
  secretAccessKey: 'test-secret-key',
  region: 'us-east-1',
  useSsl: false,
})

const KEY_SHAPE = /^ws\/[^/]+\/items\/[^/]+\/[^/]+$/

describe('attachments through the app', () => {
  it('stores a file and lists it on the card', async () => {
    const { blobs, signIn } = await world()
    const editor = await signIn('editor@example.com')

    const answer = await editor.call('/api/workspace/items/i-1/attachments', {
      method: 'POST',
      body: upload('%PDF-1.7 offer', 'Angebot März+Übersicht.pdf', 'application/pdf'),
    })
    expect(answer.status).toBe(201)
    const created = (await answer.json()) as Attachment
    expect(created).toMatchObject({
      itemId: 'i-1',
      fileName: 'Angebot März+Übersicht.pdf',
      contentType: 'application/pdf',
      size: 14,
      createdById: editor.id,
    })
    expect(created.sha256).toBe(await sha256('%PDF-1.7 offer'))
    expect(typeof created.id).toBe('string')
    expect(typeof created.createdAt).toBe('number')

    const listed = await editor.call('/api/workspace/items/i-1/attachments')
    expect(listed.status).toBe(200)
    const { data } = (await listed.json()) as { data: Attachment[] }
    expect(data).toHaveLength(1)
    expect(data[0]).toEqual(created)
    expect(data[0].fileName).toBe('Angebot März+Übersicht.pdf')
    expect(data[0].size).toBe(14)
    expect(data[0].contentType).toBe('application/pdf')

    // One object, named by ids alone: the file's name is in the table and nowhere else.
    const keys = blobs.keys()
    expect(keys).toHaveLength(1)
    expect(keys[0]).toMatch(KEY_SHAPE)
    expect(keys[0]).toBe(`ws/workspace/items/i-1/${created.id}`)
    expect(keys[0]).not.toContain('Angebot')
    expect(keys[0]).not.toContain('.pdf')
  })

  it('answers a download with a signed address', async () => {
    const { signIn } = await world()
    const editor = await signIn('editor@example.com')
    const created = (await (
      await editor.call('/api/workspace/items/i-1/attachments', {
        method: 'POST',
        body: upload('%PDF-1.7 offer', 'Angebot März+Übersicht.pdf', 'application/pdf'),
      })
    ).json()) as Attachment

    const answer = await editor.call(`/api/workspace/attachments/${created.id}`, { redirect: 'manual' })
    expect(answer.status).toBe(302)
    const location = answer.headers.get('location') ?? ''
    expect(location.startsWith(MEMORY_BLOB_URL)).toBe(true)

    // Valid for five minutes, and it hands the name back the way RFC 5987 spells it.
    const url = new URL(location)
    expect(url.pathname).toBe(`/ws/workspace/items/i-1/${created.id}`)
    expect(url.searchParams.get('expires-in')).toBe('300')
    expect(url.searchParams.get('response-content-type')).toBe('application/pdf')
    const disposition = url.searchParams.get('response-content-disposition') ?? ''
    expect(disposition).toBe(contentDisposition('Angebot März+Übersicht.pdf'))
    expect(disposition).toContain("filename*=UTF-8''Angebot%20M%C3%A4rz%2B%C3%9Cbersicht.pdf")
  })

  it('refuses a file over 25 MB', async () => {
    const { blobs, db, signIn } = await world()
    const editor = await signIn('editor@example.com')

    const answer = await editor.call('/api/workspace/items/i-1/attachments', {
      method: 'POST',
      body: upload(new Uint8Array(25 * MB + 1), 'large.bin', 'application/octet-stream'),
    })
    expect(answer.status).toBe(413)
    // The route's own refusal, not the body ceiling in front of it: the file reached the check.
    expect(await answer.json()).toEqual({ error: 'a file may be at most 25 MB' })
    expect(blobs.keys()).toEqual([])
    expect(await db.get('SELECT COUNT(*) AS n FROM attachments')).toEqual({ n: 0 })

    // 25 MB exactly is still a file the card takes.
    const atLimit = await editor.call('/api/workspace/items/i-1/attachments', {
      method: 'POST',
      body: upload(new Uint8Array(25 * MB), 'limit.bin', 'application/octet-stream'),
    })
    expect(atLimit.status).toBe(201)
    expect(blobs.keys()).toHaveLength(1)
  })

  it('refuses a file name over 255 characters', async () => {
    const { blobs, db, signIn } = await world()
    const editor = await signIn('editor@example.com')

    const answer = await editor.call('/api/workspace/items/i-1/attachments', {
      method: 'POST',
      body: upload('hello', `${'a'.repeat(252)}.txt`, 'text/plain'),
    })
    expect(answer.status).toBe(422)
    expect(await answer.json()).toEqual({ error: 'a file name is at most 255 characters' })
    expect(blobs.keys()).toEqual([])
    expect(await db.get('SELECT COUNT(*) AS n FROM attachments')).toEqual({ n: 0 })

    // 255 exactly is a name the card keeps.
    const atLimit = await editor.call('/api/workspace/items/i-1/attachments', {
      method: 'POST',
      body: upload('hello', `${'a'.repeat(251)}.txt`, 'text/plain'),
    })
    expect(atLimit.status).toBe(201)
  })

  it('refuses a file without a name', async () => {
    const { blobs, db, signIn } = await world()
    const editor = await signIn('editor@example.com')

    // A FormData client drops an empty name and sends a plain field instead, so the empty name is
    // written as the multipart a hand-made client would send: `filename=""`.
    const boundary = 'attachment-test-boundary'
    const empty: RequestInit = {
      method: 'POST',
      headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
      body: `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename=""\r\nContent-Type: text/plain\r\n\r\nhello\r\n--${boundary}--\r\n`,
    }
    const blank: RequestInit = { method: 'POST', body: upload('hello', '   ', 'text/plain') }
    for (const [label, init] of [['empty', empty], ['blank', blank]] as const) {
      const answer = await editor.call('/api/workspace/items/i-1/attachments', init)
      expect(answer.status, label).toBe(422)
      expect(await answer.json()).toEqual({ error: 'the file needs a name' })
    }
    expect(blobs.keys()).toEqual([])
    expect(await db.get('SELECT COUNT(*) AS n FROM attachments')).toEqual({ n: 0 })
  })

  it('uses application/octet-stream when no type is given', async () => {
    const { signIn } = await world()
    const editor = await signIn('editor@example.com')

    const answer = await editor.call('/api/workspace/items/i-1/attachments', {
      method: 'POST',
      body: upload('raw bytes', 'notes'),
    })
    expect(answer.status).toBe(201)
    expect(((await answer.json()) as Attachment).contentType).toBe('application/octet-stream')
    const { data } = (await (await editor.call('/api/workspace/items/i-1/attachments')).json()) as { data: Attachment[] }
    expect(data[0].contentType).toBe('application/octet-stream')
  })

  it('says so when no storage is configured', async () => {
    const { signIn } = await world({ storage: false })
    const editor = await signIn('editor@example.com')

    const posted = await editor.call('/api/workspace/items/i-1/attachments', {
      method: 'POST',
      body: upload('hello', 'hello.txt', 'text/plain'),
    })
    expect(posted.status).toBe(503)
    expect(await posted.json()).toEqual({ error: 'attachments are not configured' })

    const listed = await editor.call('/api/workspace/items/i-1/attachments')
    expect(listed.status).toBe(503)
    expect(await listed.json()).toEqual({ error: 'attachments are not configured' })

    const workspaceList = await editor.call('/api/workspace/attachments')
    expect(workspaceList.status).toBe(503)
    expect(await workspaceList.json()).toEqual({ error: 'attachments are not configured' })
  })

  it('lists every file in the workspace read-only, newest first', async () => {
    const { db, request, signIn } = await world()
    await db.run(
      "INSERT INTO items (id, title, type_id, created_at, rev, workspace_id) VALUES ('i-2', 'Another card', 't-card', 0, 1, 'workspace')",
    )
    const editor = await signIn('editor@example.com')
    const viewer = await signIn('viewer@example.com', 'viewer')
    const first = (await (
      await editor.call('/api/workspace/items/i-1/attachments', {
        method: 'POST',
        body: upload('one', 'one.txt', 'text/plain'),
      })
    ).json()) as Attachment
    const second = (await (
      await editor.call('/api/workspace/items/i-2/attachments', {
        method: 'POST',
        body: upload('two', 'two.pdf', 'application/pdf'),
      })
    ).json()) as Attachment

    // A file in another workspace is not part of this workspace's list.
    await db.run("INSERT INTO workspaces (id, name) VALUES ('other', 'Another')")
    await db.run(
      "INSERT INTO items (id, title, type_id, created_at, rev, workspace_id) VALUES ('i-other', 'Theirs', 't-card', 0, 1, 'other')",
    )
    await db.run(
      `INSERT INTO attachments (id, workspace_id, item_id, file_name, content_type, size, created_at)
       VALUES ('a-other', 'other', 'i-other', 'secret.pdf', 'application/pdf', 3, 0)`,
    )

    const listed = await viewer.call('/api/workspace/attachments')
    expect(listed.status).toBe(200)
    const { data } = (await listed.json()) as { data: Attachment[] }
    expect(data.map((file) => file.id).sort()).toEqual([first.id, second.id].sort())
    expect(data.some((file) => file.id === 'a-other')).toBe(false)
    expect(data.map((file) => file.itemId).sort()).toEqual(['i-1', 'i-2'])
    expect(data.every((file, index) => index === 0 || data[index - 1].createdAt >= file.createdAt)).toBe(true)

    // An unauthenticated caller is refused.
    const anonymous = await request('/api/workspace/attachments')
    expect([401, 403]).toContain(anonymous.status)
  })

  it('pages workspace files with search and totals bounded to one page at a time', async () => {
    const { db, signIn } = await world()
    await db.run("INSERT INTO items (id, title, type_id, created_at, rev, workspace_id) VALUES ('i-2', 'Gateway card', 't-card', 0, 1, 'workspace')")
    await db.run("INSERT INTO boards (id, name, band, description, position, workspace_id) VALUES ('b-1', 'Atlas', 'team', '', 0, 'workspace')")
    await db.run("INSERT INTO board_flows (id, workspace_id, board_id, kind, name, position) VALUES ('f-1', 'workspace', 'b-1', 'cards', 'Cards', 0)")
    await db.run("INSERT INTO lanes (id, board_id, parent_id, position, name, stage, flow_id, workspace_id) VALUES ('l-1', 'b-1', NULL, 0, 'Backlog', 'backlog', 'f-1', 'workspace')")
    await db.run("INSERT INTO placements (id, board_id, item_id, lane_id, lane_entered_at, rank, workspace_id) VALUES ('p-1', 'b-1', 'i-1', 'l-1', 0, 0, 'workspace'), ('p-2', 'b-1', 'i-2', 'l-1', 0, 1, 'workspace')")
    await db.batch(
      Array.from({ length: 60 }, (_, index) => ({
        sql: `INSERT INTO attachments (id, workspace_id, item_id, file_name, content_type, size, created_at)
              VALUES (?1, 'workspace', ?2, ?3, 'text/plain', ?4, ?5)`,
        params: [
          `a-${String(index).padStart(3, '0')}`,
          index < 30 ? 'i-1' : 'i-2',
          `file-${String(index).padStart(3, '0')}.txt`,
          index + 1,
          1000 + index,
        ],
      })),
    )
    const viewer = await signIn('viewer@example.com', 'viewer')

    const first = await viewer.call('/api/workspace/attachments?limit=10')
    expect(first.status).toBe(200)
    const page = (await first.json()) as {
      data: Attachment[]
      nextCursor: string | null
      total: number
      totalSize: number
      workspaceTotal: number
      workspaceTotalSize: number
    }
    expect(page.data).toHaveLength(10)
    expect(page.data[0].id).toBe('a-059')
    expect(page.data[1].id).toBe('a-058')
    expect(page.nextCursor).toBeTruthy()
    expect(page.total).toBe(60)
    expect(page.workspaceTotal).toBe(60)
    expect(page.workspaceTotalSize).toBe((60 * 61) / 2)
    expect(page.totalSize).toBe((60 * 61) / 2)

    // Following the cursor collects every file exactly once, newest first.
    const ids = page.data.map((file) => file.id)
    let cursor = page.nextCursor
    while (cursor) {
      const next = (await (await viewer.call(`/api/workspace/attachments?limit=10&cursor=${encodeURIComponent(cursor)}`)).json()) as {
        data: Attachment[]
        nextCursor: string | null
      }
      ids.push(...next.data.map((file) => file.id))
      cursor = next.nextCursor
    }
    expect(ids).toEqual(Array.from({ length: 60 }, (_, index) => `a-${String(59 - index).padStart(3, '0')}`))

    // Search runs in SQL over the file name, its card's title and the board the card sits on.
    const byCard = (await (await viewer.call('/api/workspace/attachments?q=gateway&limit=100')).json()) as {
      data: Attachment[]
      total: number
      workspaceTotal: number
    }
    expect(byCard.total).toBe(30)
    expect(byCard.workspaceTotal).toBe(60)
    expect(byCard.data.every((file) => file.itemId === 'i-2')).toBe(true)
    const byBoard = (await (await viewer.call('/api/workspace/attachments?q=atlas&limit=100')).json()) as { total: number }
    expect(byBoard.total).toBe(60)
    const byName = (await (await viewer.call('/api/workspace/attachments?q=file-04&limit=100')).json()) as { total: number; data: Attachment[] }
    expect(byName.total).toBe(10)
    expect(byName.data.every((file) => file.fileName.includes('file-04'))).toBe(true)
  })

  it('does not let a viewer upload or delete', async () => {
    const { blobs, signIn } = await world()
    const editor = await signIn('editor@example.com')
    const viewer = await signIn('viewer@example.com', 'viewer')
    const created = (await (
      await editor.call('/api/workspace/items/i-1/attachments', { method: 'POST', body: upload('hello', 'hello.txt', 'text/plain') })
    ).json()) as Attachment

    const posted = await viewer.call('/api/workspace/items/i-1/attachments', {
      method: 'POST',
      body: upload('mine', 'mine.txt', 'text/plain'),
    })
    expect(posted.status).toBe(403)
    const removed = await viewer.call(`/api/workspace/attachments/${created.id}`, { method: 'DELETE' })
    expect(removed.status).toBe(403)
    expect(blobs.keys()).toHaveLength(1)

    // Reading stays theirs: the list and the download.
    expect((await viewer.call('/api/workspace/items/i-1/attachments')).status).toBe(200)
    expect((await viewer.call(`/api/workspace/attachments/${created.id}`, { redirect: 'manual' })).status).toBe(302)

    // And an editor may delete: the row and the object go together.
    const gone = await editor.call(`/api/workspace/attachments/${created.id}`, { method: 'DELETE' })
    expect(gone.status).toBe(204)
    expect(blobs.keys()).toEqual([])
    const { data } = (await (await editor.call('/api/workspace/items/i-1/attachments')).json()) as { data: Attachment[] }
    expect(data).toEqual([])
  })

  it('does not show another workspace its files', async () => {
    const { blobs, db, signIn } = await world()
    const editor = await signIn('editor@example.com')

    await db.run("INSERT INTO workspaces (id, name) VALUES ('other', 'Another')")
    await db.run(
      "INSERT INTO items (id, title, type_id, created_at, rev, workspace_id) VALUES ('i-other', 'Theirs', 't-card', 0, 1, 'other')",
    )
    await db.run(
      `INSERT INTO attachments (id, workspace_id, item_id, file_name, content_type, size, created_at)
       VALUES ('a-other', 'other', 'i-other', 'secret.pdf', 'application/pdf', 3, 0)`,
    )
    await blobs.put('ws/other/items/i-other/a-other', new Uint8Array([1, 2, 3]), 'application/pdf')

    expect((await editor.call('/api/workspace/items/i-other/attachments')).status).toBe(404)
    expect((await editor.call('/api/workspace/attachments/a-other', { redirect: 'manual' })).status).toBe(404)
    expect((await editor.call('/api/workspace/attachments/a-other', { method: 'DELETE' })).status).toBe(404)
    const posted = await editor.call('/api/workspace/items/i-other/attachments', {
      method: 'POST',
      body: upload('hello', 'hello.txt', 'text/plain'),
    })
    expect(posted.status).toBe(404)

    // Nothing of theirs moved, and nothing of ours was written beside it.
    expect(blobs.keys()).toEqual(['ws/other/items/i-other/a-other'])
    expect(await db.get('SELECT COUNT(*) AS n FROM attachments')).toEqual({ n: 1 })
  })

  it('removes the files with the workspace', async () => {
    const { blobs, db, operator, signIn } = await world()
    await operator()
    const admin = await signIn('admin@example.com', 'admin')
    for (const name of ['one.txt', 'two.txt']) {
      const answer = await admin.call('/api/workspace/items/i-1/attachments', { method: 'POST', body: upload(name, name, 'text/plain') })
      expect(answer.status).toBe(201)
    }
    expect(blobs.keys()).toHaveLength(2)

    const deleted = await admin.call('/api/workspace', {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ confirm: 'Team Atlas' }),
    })
    expect(deleted.status).toBe(204)
    expect(blobs.keys()).toEqual([])
    expect(await db.get("SELECT COUNT(*) AS n FROM attachments WHERE workspace_id = 'workspace'")).toEqual({ n: 0 })
  })
})

describe('a bucket that refuses', () => {
  it('does not stop the workspace from being deleted, and says so in the log without the name', async () => {
    const { blobs, db, operator, signIn } = await world({
      wrap: (inner) => ({
        ...inner,
        remove: async () => {
          throw new Error('the bucket is unreachable')
        },
      }),
    })
    await operator()
    const admin = await signIn('admin@example.com', 'admin')
    const created = await admin.call('/api/workspace/items/i-1/attachments', {
      method: 'POST',
      body: upload('hello', 'Vertrag Müller.pdf', 'application/pdf'),
    })
    expect(created.status).toBe(201)

    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const deleted = await admin.call('/api/workspace', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ confirm: 'Team Atlas' }),
      })
      expect(deleted.status).toBe(204)
      expect(await db.get("SELECT 1 AS seen FROM workspaces WHERE id = 'workspace'")).toBeUndefined()
      expect(await db.get('SELECT COUNT(*) AS n FROM attachments')).toEqual({ n: 0 })
      // The object is still there, and the operator is told which one, by id.
      expect(blobs.keys()).toHaveLength(1)
      const lines = logged.mock.calls.map((call) => String(call[0]))
      expect(lines.some((line) => line.includes('attachments.remove.failed'))).toBe(true)
      expect(lines.join('\n')).not.toContain('Müller')
    } finally {
      logged.mockRestore()
    }
  })
})

describe('staged attachment uploads', () => {
  it('never lets a losing concurrent upload replace the winning bytes', async () => {
    const { blobs, db, signIn, token } = await world({ delayAttachments: 40 })
    const editor = await signIn('editor@example.com')
    const v1 = await token(editor, ['items:read', 'items:write'])
    const id = 'race-1'
    const firstBytes = 'first contents'
    const secondBytes = 'second contents'
    const firstSha = await sha256(firstBytes)
    const secondSha = await sha256(secondBytes)

    const answers = await Promise.all([
      v1('/items/i-1/attachments', {
        method: 'POST',
        body: upload(firstBytes, 'first.txt', 'text/plain', { id, sha256: firstSha }),
      }),
      v1('/items/i-1/attachments', {
        method: 'POST',
        body: upload(secondBytes, 'second.txt', 'text/plain', { id, sha256: secondSha }),
      }),
    ])

    expect(answers.map((answer) => answer.status).sort()).toEqual([201, 409])
    const row = await db.get<{ sha256: string }>('SELECT sha256 FROM attachments WHERE id = ?1', [id])
    expect([firstSha, secondSha]).toContain(row?.sha256)
    const winningText = row?.sha256 === firstSha ? firstBytes : secondBytes
    const finalKey = blobKey('workspace', 'i-1', id)
    expect(new TextDecoder().decode(await blobs.get(finalKey))).toBe(winningText)
    expect(blobs.keys()).toEqual([finalKey])
  })

  it('cleans a staged object when the store fails before the row is claimed, and retries', async () => {
    let fail = true
    const { blobs, db, signIn, token } = await world({
      wrap: (inner) => ({
        ...inner,
        put: async (key, body, contentType) => {
          await inner.put(key, body, contentType)
          if (fail) throw new Error('disk full')
        },
      }),
    })
    const editor = await signIn('editor@example.com')
    const v1 = await token(editor, ['items:read', 'items:write'])
    const id = 'put-fail'
    const sent = () => upload('retry me', 'retry.txt', 'text/plain', { id })
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      expect((await v1('/items/i-1/attachments', { method: 'POST', body: sent() })).status).toBe(503)
    } finally {
      logged.mockRestore()
    }
    expect(blobs.keys()).toEqual([])
    expect(await db.get('SELECT COUNT(*) AS n FROM attachments')).toEqual({ n: 0 })

    fail = false
    expect((await v1('/items/i-1/attachments', { method: 'POST', body: sent() })).status).toBe(201)
    expect(blobs.keys()).toEqual([blobKey('workspace', 'i-1', id)])
  })

  it('cleans a staged object when the claim fails unexpectedly, and retries', async () => {
    let fail = true
    const { blobs, db, signIn, token } = await world({
      wrapDb: (inner) => ({
        ...inner,
        run: async (sql, params) => {
          if (fail && sql.includes('INSERT OR IGNORE INTO attachments')) {
            fail = false
            throw new Error('database busy')
          }
          return inner.run(sql, params)
        },
      }),
    })
    const editor = await signIn('editor@example.com')
    const v1 = await token(editor, ['items:read', 'items:write'])
    const id = 'insert-fail'
    const sent = () => upload('retry claim', 'claim.txt', 'text/plain', { id })
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      expect((await v1('/items/i-1/attachments', { method: 'POST', body: sent() })).status).toBe(503)
    } finally {
      logged.mockRestore()
    }
    expect(blobs.keys()).toEqual([])
    expect(await db.get('SELECT COUNT(*) AS n FROM attachments')).toEqual({ n: 0 })

    expect((await v1('/items/i-1/attachments', { method: 'POST', body: sent() })).status).toBe(201)
    expect(blobs.keys()).toEqual([blobKey('workspace', 'i-1', id)])
  })

  it('rolls back the claimed row and object when publishing fails, and retries', async () => {
    let fail = true
    const { blobs, db, signIn, token } = await world({
      wrap: (inner) => ({
        ...inner,
        publish: async (from, to) => {
          await inner.publish(from, to)
          if (fail) throw new Error('publish failed')
        },
      }),
    })
    const editor = await signIn('editor@example.com')
    const v1 = await token(editor, ['items:read', 'items:write'])
    const id = 'publish-fail'
    const sent = () => upload('retry publish', 'publish.txt', 'text/plain', { id })
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      expect((await v1('/items/i-1/attachments', { method: 'POST', body: sent() })).status).toBe(503)
    } finally {
      logged.mockRestore()
    }
    expect(blobs.keys()).toEqual([])
    expect(await db.get('SELECT COUNT(*) AS n FROM attachments')).toEqual({ n: 0 })

    fail = false
    expect((await v1('/items/i-1/attachments', { method: 'POST', body: sent() })).status).toBe(201)
    expect(blobs.keys()).toEqual([blobKey('workspace', 'i-1', id)])
  })
})

describe('attachments through a token', () => {
  it('answers a repeated upload with the same id from what is stored', async () => {
    const { blobs, signIn, token } = await world()
    const editor = await signIn('editor@example.com')
    const v1 = await token(editor, ['items:read', 'items:write'])
    const fields = { id: 'kz-att-7', createdAt: '1700000000000', sha256: await sha256('scan') }

    const first = await v1('/items/i-1/attachments', { method: 'POST', body: upload('scan', 'Scan 1.png', 'image/png', fields) })
    expect(first.status).toBe(201)
    const stored = (await first.json()) as Attachment
    expect(stored).toMatchObject({
      id: 'kz-att-7',
      itemId: 'i-1',
      fileName: 'Scan 1.png',
      contentType: 'image/png',
      size: 4,
      sha256: fields.sha256,
      createdAt: 1_700_000_000_000,
      createdById: editor.id,
    })

    // The retry carries different bytes on purpose: it is answered from the table, not uploaded.
    const again = await v1('/items/i-1/attachments', { method: 'POST', body: upload('other', 'Scan 1.png', 'image/png', { id: 'kz-att-7' }) })
    expect(again.status).toBe(200)
    expect(await again.json()).toEqual(stored)
    expect(blobs.keys()).toEqual(['ws/workspace/items/i-1/kz-att-7'])

    const listed = await v1('/items/i-1/attachments')
    expect(listed.status).toBe(200)
    expect(((await listed.json()) as { data: Attachment[] }).data).toEqual([stored])
  })

  it('refuses a repeated id whose checksum differs from what is stored', async () => {
    const { blobs, db, signIn, token } = await world()
    const editor = await signIn('editor@example.com')
    const v1 = await token(editor, ['items:read', 'items:write'])

    const first = await v1('/items/i-1/attachments', {
      method: 'POST',
      body: upload('scan', 'Scan 1.png', 'image/png', { id: 'kz-att-7', sha256: await sha256('scan') }),
    })
    expect(first.status).toBe(201)
    const stored = (await first.json()) as Attachment

    // The export grew and the file under that id changed: that is not the same upload again.
    const changed = await v1('/items/i-1/attachments', {
      method: 'POST',
      body: upload('scan v2', 'Scan 1.png', 'image/png', { id: 'kz-att-7', sha256: await sha256('scan v2') }),
    })
    expect(changed.status).toBe(409)
    const error = (await changed.json()) as { error: { code: string; message: string } }
    expect(error.error.code).toBe('checksum_conflict')
    expect(error.error.message).toContain('different file')
    expect(blobs.keys()).toEqual(['ws/workspace/items/i-1/kz-att-7'])
    expect(await db.get('SELECT COUNT(*) AS n FROM attachments')).toEqual({ n: 1 })
    const listed = (await (await v1('/items/i-1/attachments')).json()) as { data: Attachment[] }
    expect(listed.data).toEqual([stored])

    // The same checksum again is the same file, answered from the table.
    const same = await v1('/items/i-1/attachments', {
      method: 'POST',
      body: upload('scan', 'Scan 1.png', 'image/png', { id: 'kz-att-7', sha256: await sha256('scan') }),
    })
    expect(same.status).toBe(200)
    expect(await same.json()).toEqual(stored)
  })

  it('refuses an id that belongs to another card', async () => {
    const { blobs, db, signIn, token } = await world()
    await db.run(
      "INSERT INTO items (id, title, type_id, created_at, rev, workspace_id) VALUES ('i-2', 'Another card', 't-card', 0, 1, 'workspace')",
    )
    const editor = await signIn('editor@example.com')
    const v1 = await token(editor, ['items:read', 'items:write'])

    const first = await v1('/items/i-1/attachments', { method: 'POST', body: upload('scan', 'Scan 1.png', 'image/png', { id: 'kz-att-9' }) })
    expect(first.status).toBe(201)
    const stored = (await first.json()) as Attachment

    const elsewhere = await v1('/items/i-2/attachments', { method: 'POST', body: upload('scan', 'Scan 1.png', 'image/png', { id: 'kz-att-9' }) })
    expect(elsewhere.status).toBe(409)
    expect(((await elsewhere.json()) as { error: { code: string } }).error.code).toBe('conflict')
    expect(blobs.keys()).toEqual(['ws/workspace/items/i-1/kz-att-9'])
    expect(((await (await v1('/items/i-2/attachments')).json()) as { data: Attachment[] }).data).toEqual([])
    expect(((await (await v1('/items/i-1/attachments')).json()) as { data: Attachment[] }).data).toEqual([stored])
  })

  it('refuses a file whose checksum does not match', async () => {
    const { blobs, db, signIn, token } = await world()
    const editor = await signIn('editor@example.com')
    const v1 = await token(editor, ['items:read', 'items:write'])

    const answer = await v1('/items/i-1/attachments', {
      method: 'POST',
      body: upload('scan', 'Scan 1.png', 'image/png', { id: 'kz-att-8', sha256: await sha256('something else') }),
    })
    expect(answer.status).toBe(422)
    expect(((await answer.json()) as { error: { code: string } }).error.code).toBe('checksum_mismatch')
    expect(blobs.keys()).toEqual([])
    expect(await db.get('SELECT COUNT(*) AS n FROM attachments')).toEqual({ n: 0 })
  })
})

describe('the S3 configuration', () => {
  const complete = {
    S3_ENDPOINT_URL: 'https://s3.eu-central-1.wasabisys.com',
    S3_BUCKET: 'example-bucket',
    S3_ACCESS_KEY: 'placeholder-access',
    S3_SECRET_KEY: 'placeholder-secret',
  }

  it('is read from the four required variables, with eu-central-1 as the region', () => {
    expect(s3ConfigFrom(complete)).toEqual({
      endpoint: 'https://s3.eu-central-1.wasabisys.com',
      bucket: 'example-bucket',
      accessKeyId: 'placeholder-access',
      secretAccessKey: 'placeholder-secret',
      region: 'eu-central-1',
      useSsl: true,
    })
    expect(s3ConfigFrom({ ...complete, S3_REGION: 'eu-west-1', S3_USE_SSL: 'false' })).toMatchObject({
      region: 'eu-west-1',
      useSsl: false,
    })
  })

  it('is absent when one of them is missing', () => {
    for (const name of Object.keys(complete)) {
      const partial: Record<string, string> = { ...complete }
      delete partial[name]
      expect(s3ConfigFrom(partial), name).toBeUndefined()
      expect(s3ConfigFrom({ ...complete, [name]: '  ' }), name).toBeUndefined()
    }
    expect(s3ConfigFrom(undefined)).toBeUndefined()
  })
})

describe('attachments from a filesystem store', () => {
  it('keeps the winning object during a concurrent upload race', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'kanban-attachments-'))
    try {
      const { db, signIn, token } = await world({
        store: fsBlobs(dir, 'test-secret'),
        signingSecret: 'test-secret',
        delayAttachments: 40,
      })
      const editor = await signIn('editor@example.com')
      const v1 = await token(editor, ['items:read', 'items:write'])
      const id = 'race-fs'
      const first = 'filesystem first'
      const second = 'filesystem second'
      const firstSha = await sha256(first)
      const secondSha = await sha256(second)
      const answers = await Promise.all([
        v1('/items/i-1/attachments', {
          method: 'POST',
          body: upload(first, 'first.txt', 'text/plain', { id, sha256: firstSha }),
        }),
        v1('/items/i-1/attachments', {
          method: 'POST',
          body: upload(second, 'second.txt', 'text/plain', { id, sha256: secondSha }),
        }),
      ])

      expect(answers.map((answer) => answer.status).sort()).toEqual([201, 409])
      const row = await db.get<{ sha256: string }>('SELECT sha256 FROM attachments WHERE id = ?1', [id])
      const winner = row?.sha256 === firstSha ? first : second
      expect(await readFile(join(dir, 'ws', 'workspace', 'items', 'i-1', id), 'utf8')).toBe(winner)
      expect(await readdir(join(dir, 'staging', 'workspace'))).toEqual([])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('serves a signed download itself, and refuses a tampered one', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'kanban-attachments-'))
    try {
      const { request, signIn } = await world({ store: fsBlobs(dir, 'test-secret'), signingSecret: 'test-secret' })
      const editor = await signIn('editor@example.com')
      const answer = await editor.call('/api/workspace/items/i-1/attachments', {
        method: 'POST',
        body: upload('hello fs', 'hello.txt', 'text/plain'),
      })
      expect(answer.status).toBe(201)
      const created = (await answer.json()) as Attachment

      // The session route hands out the store's own signed address, as a redirect.
      const redirect = await editor.call(`/api/workspace/attachments/${created.id}`)
      expect(redirect.status).toBe(302)
      const location = redirect.headers.get('location') ?? ''
      expect(location).toContain(`/api/workspace/attachments/${created.id}/blob?exp=`)

      // The signed address serves the bytes with no session at all — the signature is the credential.
      const served = await request(location)
      expect(served.status).toBe(200)
      expect(await served.text()).toBe('hello fs')
      expect(served.headers.get('content-disposition')).toContain('hello.txt')
      expect(served.headers.get('content-security-policy')).toBe("default-src 'none'; sandbox")
      expect(served.headers.get('cross-origin-resource-policy')).toBe('same-origin')
      expect(served.headers.get('x-content-type-options')).toBe('nosniff')
      expect(served.headers.get('cache-control')).toBe('private, no-store')

      // Active content is still a download, under an opaque type.
      const active = (await (
        await editor.call('/api/workspace/items/i-1/attachments', {
          method: 'POST',
          body: upload('<script>alert(1)</script>', 'active.svg', 'image/svg+xml'),
        })
      ).json()) as Attachment
      const activeRedirect = await editor.call(`/api/workspace/attachments/${active.id}`)
      const activeServed = await request(activeRedirect.headers.get('location') ?? '')
      expect(activeServed.status).toBe(200)
      expect(activeServed.headers.get('content-type')).toBe('application/octet-stream')
      expect(activeServed.headers.get('content-disposition')).toContain('active.svg')
      expect(activeServed.headers.get('content-security-policy')).toBe("default-src 'none'; sandbox")

      // A tampered signature serves nothing.
      const tampered = location.replace(/sig=([0-9a-f])/, (_m, c: string) => `sig=${c === '0' ? '1' : '0'}`)
      expect((await request(tampered)).status).toBe(403)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})


describe('a bucket that does not answer', () => {
  it('bounds an upload through the API, closes the socket and logs no credentials', async () => {
    let mark: () => void = () => {}
    const requested = new Promise<void>((resolve) => {
      mark = resolve
    })
    const stub = await s3Stub(() => mark())
    const { db, signIn, token } = await world({ store: s3Blobs(s3TestConfig(stub.base)) })
    const editor = await signIn('editor@example.com')
    const v1 = await token(editor, ['items:write'])
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      vi.useFakeTimers()
      const pending = v1('/items/i-1/attachments', {
        method: 'POST',
        body: upload('stalled', 'stalled.txt', 'text/plain'),
      })
      await requested
      await vi.advanceTimersByTimeAsync(BLOB_TIMEOUT_MS + 1)
      const answer = await pending
      expect(answer.status).toBe(503)
      expect(await answer.json()).toEqual({
        error: { code: 'internal', message: 'this request could not be completed' },
      })
      await vi.advanceTimersByTimeAsync(1)
      await stub.closed()
      expect(stub.sockets.size).toBe(0)
      expect(stub.requests).toHaveLength(1)
      expect(await db.get('SELECT COUNT(*) AS n FROM attachments')).toEqual({ n: 0 })
      const lines = logged.mock.calls.map((call) => String(call[0])).join('\n')
      expect(lines).not.toContain('test-secret-key')
      expect(lines).not.toContain('test-access-key')
      expect(lines).not.toContain('stalled.txt')
    } finally {
      logged.mockRestore()
      vi.useRealTimers()
      await stub.close()
    }
  })

  it('times out stalled put, get and remove, and closes each socket', async () => {
    const stub = await s3Stub(() => {})
    const blobs = s3Blobs(s3TestConfig(stub.base))
    const failed = (work: Promise<unknown>) =>
      work.then(
        () => {
          throw new Error('expected the operation to time out')
        },
        (error: Error) => error,
      )
    try {
      vi.useFakeTimers()
      const put = failed(blobs.put('ws/w/items/i/a', new Uint8Array([1]), 'text/plain'))
      await stub.waitForRequests(1)
      await vi.advanceTimersByTimeAsync(BLOB_TIMEOUT_MS + 1)
      expect((await put).message).toBe('the file store did not answer in time')
      await stub.closed()

      const get = failed(blobs.get('ws/w/items/i/a'))
      await stub.waitForRequests(2)
      await vi.advanceTimersByTimeAsync(BLOB_TIMEOUT_MS + 1)
      expect((await get).message).toBe('the file store did not answer in time')
      await stub.closed()

      const remove = failed(blobs.remove('ws/w/items/i/a'))
      await stub.waitForRequests(3)
      await vi.advanceTimersByTimeAsync(BLOB_TIMEOUT_MS + 1)
      expect((await remove).message).toBe('the file store did not answer in time')
      await stub.closed()
      expect(stub.sockets.size).toBe(0)
    } finally {
      vi.useRealTimers()
      await stub.close()
    }
  })

  it('lets calls that answer slowly, but inside the deadline, succeed', async () => {
    const pending: Array<() => void> = []
    const stub = await s3Stub((req, res) => {
      pending.push(() => {
        if (req.method === 'GET') {
          res.writeHead(200, { 'content-type': 'text/plain', 'content-length': '5' })
          res.end('hello')
        } else if (req.method === 'DELETE') {
          res.writeHead(204)
          res.end()
        } else {
          res.writeHead(200, { etag: '"abc"' })
          res.end()
        }
      })
    })
    const blobs = s3Blobs(s3TestConfig(stub.base))
    const release = () => {
      const next = pending.shift()
      if (!next) throw new Error('no request was waiting for a reply')
      next()
    }
    try {
      vi.useFakeTimers()
      const put = blobs.put('ws/w/items/i/a', new TextEncoder().encode('bytes'), 'text/plain')
      await stub.waitForRequests(1)
      await vi.advanceTimersByTimeAsync(BLOB_TIMEOUT_MS / 2)
      release()
      await expect(put).resolves.toBeUndefined()

      const get = blobs.get('ws/w/items/i/a')
      await stub.waitForRequests(2)
      await vi.advanceTimersByTimeAsync(BLOB_TIMEOUT_MS / 2)
      release()
      expect(new TextDecoder().decode(await get)).toBe('hello')

      const remove = blobs.remove('ws/w/items/i/a')
      await stub.waitForRequests(3)
      await vi.advanceTimersByTimeAsync(BLOB_TIMEOUT_MS / 2)
      release()
      await expect(remove).resolves.toBeUndefined()
    } finally {
      vi.useRealTimers()
      await stub.close()
    }
  })
})
