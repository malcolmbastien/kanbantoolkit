import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { createApp } from './app'
import type { Database } from './db'
import { fromSqlite } from './sqlite'
import type { Item } from '../src/domain/types'
import type { Workspace } from './workspace/types'

const MIGRATIONS = new URL('../migrations/', import.meta.url)

function database(): Database {
  const db = new DatabaseSync(':memory:')
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
  return fromSqlite(db)
}

const cookie = (response: Response) =>
  `fl_session=${(response.headers.get('set-cookie') ?? '').match(/fl_session=([^;]+)/)?.[1] ?? ''}`

async function writer() {
  const db = database()
  const app = createApp({ database: () => db, clientIp: () => '203.0.113.9' })
  const request = (path: string, init: RequestInit = {}) => app.request(path, init, { AUTH_DEV: '1' })
  const signedIn = cookie(
    await request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json', },
      body: JSON.stringify({ email: 'ada@example.com' }),
    }),
  )
  const headers = { 'content-type': 'application/json', cookie: signedIn }

  const card = (id: string, extra: Partial<Item> = {}): Item => ({
    id,
    title: `Card ${id}`,
    typeId: 't-card',
    createdAt: 1_700_000_000_000,
    ...extra,
  })

  async function read(id: string): Promise<Item | undefined> {
    const body = (await (await request('/api/workspace', { headers: { cookie: signedIn } })).json()) as Workspace
    return body.items.find((item) => item.id === id)
  }

  async function write(item: Item, baseRev = 0) {
    const response = await request(`/api/workspace/items/${item.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ baseRev, item }),
    })
    expect(response.status).toBe(200)
    return response
  }

  /** Writes a card as the web client does and reads it back from the workspace document. */
  async function store(item: Item): Promise<Item | undefined> {
    await write(item)
    return read(item.id)
  }

  return { card, read, write, store }
}

describe('card colour and related cards', () => {
  it('stores colour and related cards', async () => {
    const { card, store } = await writer()
    const stored = await store(card('i1', { color: 'e53935', relatedIds: ['i2'] }))
    expect(stored?.color).toBe('e53935')
    expect(stored?.relatedIds).toEqual(['i2'])
  })

  it('refuses a colour that is not six hex digits', async () => {
    const { card, store } = await writer()
    expect((await store(card('i1', { color: 'rot' })))?.color).toBeUndefined()
    expect((await store(card('i2', { color: '#e53935' })))?.color).toBeUndefined()
    expect((await store(card('i3', { color: 'E53935' })))?.color).toBeUndefined()
    // Too long is not a colour either: it is not cut down to one.
    expect((await store(card('i4', { color: 'e53935ff' })))?.color).toBeUndefined()
  })

  it('removes itself and duplicates from related', async () => {
    const { card, store } = await writer()
    const stored = await store(card('i1', { relatedIds: ['i1', 'i2', 'i2'] }))
    expect(stored?.relatedIds).toEqual(['i2'])
  })

  it('keeps colour and related when only the title changes', async () => {
    const { card, read, write } = await writer()
    await write(card('i1', { color: 'e53935', relatedIds: ['i2'] }))
    const before = await read('i1')
    expect(before).toBeDefined()
    await write({ ...before!, title: 'Renamed' }, before!.rev ?? 0)
    const after = await read('i1')
    expect(after?.title).toBe('Renamed')
    expect(after?.color).toBe('e53935')
    expect(after?.relatedIds).toEqual(['i2'])
  })
})
