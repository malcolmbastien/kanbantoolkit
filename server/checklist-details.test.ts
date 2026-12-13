import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { createApp } from './app'
import type { Database } from './db'
import { fromSqlite } from './sqlite'
import type { ChecklistEntry, Item } from '../src/domain/types'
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
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com' }),
    }),
  )

  const card = (checklist: ChecklistEntry[]): Item => ({
    id: 'i-card',
    title: 'A card',
    typeId: 't-card',
    createdAt: 1_700_000_000_000,
    checklist,
  })

  /** Writes the card as the web client does, then reads it back from the workspace document. */
  async function store(checklist: ChecklistEntry[]): Promise<ChecklistEntry[]> {
    const written = await request('/api/workspace/items/i-card', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie: signedIn },
      body: JSON.stringify({ baseRev: 0, item: card(checklist) }),
    })
    expect(written.status).toBe(200)
    const body = (await (await request('/api/workspace', { headers: { cookie: signedIn } })).json()) as Workspace
    return body.items.find((item) => item.id === 'i-card')?.checklist ?? []
  }

  return { store }
}

describe('checklist entry details', () => {
  it('keeps who, when due and when done on a checklist entry', async () => {
    const { store } = await writer()
    const stored = { checklist: await store([
      { id: 'c1', text: 'Schlüssel übergeben', done: true, assigneeId: 'u1', dueDate: '2026-12-20', doneAt: 1765500000000 },
    ]) }
    expect(stored.checklist[0]).toEqual({
      id: 'c1',
      text: 'Schlüssel übergeben',
      done: true,
      assigneeId: 'u1',
      dueDate: '2026-12-20',
      doneAt: 1765500000000,
    })
  })

  it('drops a due date that is not a day', async () => {
    const { store } = await writer()
    const stored = { checklist: await store([{ id: 'c1', text: 'Call back', done: false, dueDate: 'morgen' }]) }
    expect(stored.checklist[0].dueDate).toBeUndefined()
    expect(stored.checklist[0]).toEqual({ id: 'c1', text: 'Call back', done: false })
  })
})
