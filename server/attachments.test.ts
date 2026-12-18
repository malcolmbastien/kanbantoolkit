/**
 * Files on a card: where they are kept, who may reach them, and what is never written down.
 *
 * The bucket is `memoryBlobs()`: the tests never talk to a real store. What they hold the routes to
 * is the contract the S3 store shares — a key made of ids only, a download that is a redirect to a
 * signed address, and nothing stored before a file has been checked.
 */

import { readFileSync, readdirSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it, vi } from 'vitest'
import { createApp } from './app'
import type { Database } from './db'
import { fromSqlite } from './sqlite'
import { writeWorkspace } from './workspace/write'
import type { Workspace } from './workspace/types'
import { MEMORY_BLOB_URL, contentDisposition, memoryBlobs, type BlobStore } from './blobs/store'
import { fsBlobs } from './blobs/fs'
import { s3ConfigFrom } from './blobs/s3'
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
  options: { storage?: boolean; wrap?: (blobs: BlobStore) => BlobStore; store?: BlobStore; signingSecret?: string } = {},
) {
  const db = database()
  await writeWorkspace(db, seeded(), 'workspace')
  await db.run("UPDATE workspace SET name = 'Team Atlas' WHERE id = 'workspace'")
  await db.run(
    "INSERT INTO items (id, title, type_id, created_at, rev, workspace_id) VALUES ('i-1', 'A card', 't-card', 0, 1, 'workspace')",
  )
  await db.run('UPDATE instance_settings SET allowed_domains = ?1', [JSON.stringify(['example.com'])])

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

      // A tampered signature serves nothing.
      const tampered = location.replace(/sig=([0-9a-f])/, (_m, c: string) => `sig=${c === '0' ? '1' : '0'}`)
      expect((await request(tampered)).status).toBe(403)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
