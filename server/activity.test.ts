/**
 * A board's activity stream: board-scoped, paginated, and anonymous on deletion.
 *
 * The event is written at the change seam; these tests hold the server's half — the actor is the
 * session, the deletion clears earlier references, and the page is newest-first.
 */

import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { createApp } from './app'
import { issueSession } from './auth/session'
import type { Database } from './db'
import { fromSqlite } from './sqlite'
import { readBoardActivity, writeBoardActivity } from './workspace/activity'
import { writeDesign } from './workspace/structure'

const MIGRATIONS = new URL('../migrations/', import.meta.url)

function database(): Database {
  const db = new DatabaseSync(':memory:')
  db.exec('PRAGMA foreign_keys = ON')
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
  return fromSqlite(db)
}

async function board(db: Database): Promise<void> {
  await db.run(
    "INSERT OR IGNORE INTO boards (id, name, band, description, position, workspace_id) VALUES ('b-1', 'Atlas', 'team', '', 0, 'workspace')",
  )
}

async function signedIn(db: Database, id = 'u-ada'): Promise<{ cookie: string }> {
  await db.run('INSERT OR IGNORE INTO users (id, name, email) VALUES (?1, ?2, ?3)', [id, 'Ada', `${id}@example.com`])
  await db.run('INSERT OR IGNORE INTO instance_members (user_id, role) VALUES (?1, ?2)', [id, 'admin'])
  await db.run('INSERT OR IGNORE INTO workspace_members (workspace_id, user_id, role) VALUES (?1, ?2, ?3)', [
    'workspace',
    id,
    'admin',
  ])
  const session = await issueSession(db, id)
  return { cookie: `fl_session=${session.token}` }
}

const instance = (db: Database) => {
  const app = createApp({ database: () => db, clientIp: () => '203.0.113.7' })
  return (path: string, init?: RequestInit) => app.request(path, init, {})
}

describe('board activity', () => {
  it('stores the actor from the session and reads newest first', async () => {
    const db = database()
    await board(db)
    const first = await writeBoardActivity(db, 'workspace', 'b-1', {
      event: { id: 'e-1', boardId: 'b-1', kind: 'card.created', itemId: 'i-1' },
    }, 'u-ada')
    const second = await writeBoardActivity(db, 'workspace', 'b-1', {
      event: { id: 'e-2', boardId: 'b-1', kind: 'board.updated', summary: 'renamed the board' },
    }, 'u-grace')
    expect(first).toMatchObject({ id: 'e-1', actorId: 'u-ada', itemId: 'i-1' })
    expect(second).toMatchObject({ id: 'e-2', actorId: 'u-grace', summary: 'renamed the board' })

    const page = await readBoardActivity(db, 'b-1', 'workspace')
    expect(page.total).toBe(2)
    expect(page.events.map((event) => event.id)).toEqual(['e-2', 'e-1'])
  })

  it('clears earlier card references when a card is deleted, and stores no card in the delete', async () => {
    const db = database()
    await board(db)
    await writeBoardActivity(db, 'workspace', 'b-1', {
      event: { id: 'e-1', boardId: 'b-1', kind: 'card.updated', itemId: 'i-1' },
    }, 'u-ada')
    const deletion = await writeBoardActivity(db, 'workspace', 'b-1', {
      event: { id: 'e-2', boardId: 'b-1', kind: 'card.deleted' },
      redactItemId: 'i-1',
    }, 'u-ada')
    expect(deletion).toMatchObject({ kind: 'card.deleted' })
    expect(deletion?.itemId).toBeUndefined()

    const page = await readBoardActivity(db, 'b-1', 'workspace')
    expect(page.events.find((event) => event.id === 'e-1')?.itemId).toBeUndefined()
    expect(page.events.find((event) => event.id === 'e-2')).not.toHaveProperty('itemId')
  })

  it('pages newest first, with a cursor made of the last row it returned', async () => {
    const db = database()
    await board(db)
    for (const id of ['e-1', 'e-2', 'e-3']) {
      await writeBoardActivity(db, 'workspace', 'b-1', {
        event: { id, boardId: 'b-1', kind: 'card.updated', itemId: 'i-1' },
      }, 'u-ada')
    }
    const first = await readBoardActivity(db, 'b-1', 'workspace', { limit: '2' })
    expect(first.events.map((event) => event.id)).toEqual(['e-3', 'e-2'])
    expect(first.total).toBe(3)
    expect(first.nextCursor).toBeTruthy()
    const second = await readBoardActivity(db, 'b-1', 'workspace', { cursor: first.nextCursor!, limit: '2' })
    expect(second.events.map((event) => event.id)).toEqual(['e-1'])
    expect(second.nextCursor).toBeNull()
  })

  it('records the token a script acted with, while the actor stays the person', async () => {
    const db = database()
    await board(db)
    const event = await writeBoardActivity(
      db,
      'workspace',
      'b-1',
      { event: { id: 'e-1', boardId: 'b-1', kind: 'card.created', itemId: 'i-1' } },
      'u-ada',
      'CI bot',
    )
    expect(event).toMatchObject({ actorId: 'u-ada', via: 'CI bot' })
    const page = await readBoardActivity(db, 'b-1', 'workspace')
    expect(page.events[0].via).toBe('CI bot')
  })

  it('takes a board’s stream with it when the board is removed', async () => {
    const db = database()
    await board(db)
    await writeBoardActivity(db, 'workspace', 'b-1', {
      event: { id: 'e-1', boardId: 'b-1', kind: 'board.updated', summary: 'renamed the board' },
    }, 'u-ada')
    // A design write replaces the boards it carries; one it does not carry has been removed.
    await writeDesign(db, 'workspace', { boards: [], flows: [], lanes: [], placements: [] }, 0)
    const page = await readBoardActivity(db, 'b-1', 'workspace')
    expect(page.total).toBe(0)
    expect(page.events).toEqual([])
  })

  it('refuses a duplicate event id instead of rewriting the original event', async () => {
    const db = database()
    await board(db)
    const { cookie } = await signedIn(db)
    const post = (body: unknown) =>
      instance(db)('/api/workspace/boards/b-1/activity', {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie },
        body: JSON.stringify(body),
      })

    const first = await post({
      event: { id: 'e-1', boardId: 'b-1', kind: 'board.updated', summary: 'First', actorId: 'u-forged', at: 1 },
    })
    expect(first.status).toBe(200)
    const event = ((await first.json()) as { event: { actorId: string; at: number } }).event
    expect(event.actorId).toBe('u-ada')
    expect(event.at).toBeGreaterThan(1)

    const second = await post({
      event: { id: 'e-1', boardId: 'b-1', kind: 'board.updated', summary: 'Second' },
    })
    expect(second.status).toBe(409)
    const page = await readBoardActivity(db, 'b-1', 'workspace')
    expect(page.events).toHaveLength(1)
    expect(page.events[0]).toMatchObject({ id: 'e-1', summary: 'First', actorId: 'u-ada' })
    expect(page.events[0]).not.toHaveProperty('via')

    expect(
      await writeBoardActivity(
        db,
        'workspace',
        'b-1',
        { event: { id: 'e-1', boardId: 'b-1', kind: 'board.updated', summary: 'Third' } },
        'u-ada',
      ),
    ).toBeUndefined()
    expect((await readBoardActivity(db, 'b-1', 'workspace')).events).toHaveLength(1)
  })

  it('requires deletion authority and a card on the board before redacting history', async () => {
    const db = database()
    await board(db)
    await db.run(
      "INSERT INTO boards (id, name, band, description, position, workspace_id) VALUES ('b-2', 'Beta', 'team', '', 1, 'workspace')",
    )
    await db.run(
      "INSERT INTO board_flows (id, workspace_id, board_id, kind, name, position) VALUES ('f-1', 'workspace', 'b-1', 'cards', 'Cards', 0), ('f-2', 'workspace', 'b-2', 'cards', 'Cards', 0)",
    )
    await db.run(
      "INSERT INTO lanes (id, board_id, parent_id, position, name, stage, flow_id, workspace_id) VALUES ('l-1', 'b-1', NULL, 0, 'Backlog', 'backlog', 'f-1', 'workspace'), ('l-2', 'b-2', NULL, 0, 'Backlog', 'backlog', 'f-2', 'workspace')",
    )
    await db.run(
      "INSERT INTO items (id, title, type_id, created_at, rev, workspace_id) VALUES ('i-1', 'Mine', 't-card', 0, 1, 'workspace'), ('i-2', 'Elsewhere', 't-card', 0, 1, 'workspace')",
    )
    await db.run(
      "INSERT INTO placements (id, board_id, item_id, lane_id, lane_entered_at, rank, workspace_id) VALUES ('p-1', 'b-1', 'i-1', 'l-1', 0, 0, 'workspace'), ('p-2', 'b-2', 'i-2', 'l-2', 0, 0, 'workspace')",
    )
    await db.run("INSERT INTO workspaces (id, name) VALUES ('other', 'Other')")
    await db.run(
      "INSERT INTO items (id, title, type_id, created_at, rev, workspace_id) VALUES ('i-theirs', 'Theirs', 't-card', 0, 1, 'other')",
    )
    await db.run("INSERT OR IGNORE INTO users (id, name, email) VALUES ('u-ed', 'Ed', 'ed@example.com')")
    await db.run("INSERT OR IGNORE INTO instance_members (user_id, role) VALUES ('u-ed', 'member')")
    await db.run("INSERT OR IGNORE INTO workspace_members (workspace_id, user_id, role) VALUES ('workspace', 'u-ed', 'editor')")
    const editor = `fl_session=${(await issueSession(db, 'u-ed')).token}`
    const { cookie: admin } = await signedIn(db)
    const call = instance(db)
    const post = (cookie: string, body: unknown) =>
      call('/api/workspace/boards/b-1/activity', {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie },
        body: JSON.stringify(body),
      })

    await writeBoardActivity(
      db,
      'workspace',
      'b-1',
      { event: { id: 'e-old', boardId: 'b-1', kind: 'card.updated', itemId: 'i-1' } },
      'u-ada',
    )
    expect(
      (
        await post(editor, {
          event: { id: 'e-ed-update', boardId: 'b-1', kind: 'card.updated', itemId: 'i-1' },
        })
      ).status,
    ).toBe(200)

    // An editor may update a card, but deleting one and clearing references is an administrator's act.
    expect(
      (
        await post(editor, {
          event: { id: 'e-ed-delete', boardId: 'b-1', kind: 'card.deleted' },
          redactItemId: 'i-1',
        })
      ).status,
    ).toBe(403)

    // Even an administrator cannot name another board's card, or another workspace's record, here.
    expect(
      (
        await post(admin, {
          event: { id: 'e-wrong-board', boardId: 'b-1', kind: 'card.deleted' },
          redactItemId: 'i-2',
        })
      ).status,
    ).toBe(404)
    expect(
      (
        await post(admin, {
          event: { id: 'e-foreign-delete', boardId: 'b-1', kind: 'card.deleted' },
          redactItemId: 'i-theirs',
        })
      ).status,
    ).toBe(404)
    expect(
      (
        await post(admin, {
          event: { id: 'e-foreign-update', boardId: 'b-1', kind: 'card.updated', itemId: 'i-theirs' },
        })
      ).status,
    ).toBe(404)

    // The deletion clears references only once it is accepted, and stores no card in its own row.
    const deletion = await post(admin, {
      event: { id: 'e-delete', boardId: 'b-1', kind: 'card.deleted' },
      redactItemId: 'i-1',
    })
    expect(deletion.status).toBe(200)
    const page = await readBoardActivity(db, 'b-1', 'workspace')
    expect(page.events.map((event) => event.id).sort()).toEqual(['e-delete', 'e-ed-update', 'e-old'])
    expect(page.events.find((event) => event.id === 'e-old')).not.toHaveProperty('itemId')
    expect(page.events.find((event) => event.id === 'e-ed-update')).not.toHaveProperty('itemId')
    expect(page.events.find((event) => event.id === 'e-delete')).not.toHaveProperty('itemId')
    expect(page.events.some((event) => event.id === 'e-ed-delete' || event.id === 'e-wrong-board' || event.id === 'e-foreign-delete' || event.id === 'e-foreign-update')).toBe(false)
  })

  it('requires membership to read and the right door to write', async () => {
    const db = database()
    await board(db)
    const call = instance(db)
    expect((await call('/api/workspace/boards/b-1/activity')).status).toBe(401)

    const { cookie } = await signedIn(db)
    const read = await call('/api/workspace/boards/b-1/activity', { headers: { cookie } })
    expect(read.status).toBe(200)
    const post = await call('/api/workspace/boards/b-1/activity', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({ event: { id: 'e-1', boardId: 'b-1', kind: 'card.created', itemId: 'i-1' } }),
    })
    expect(post.status).toBe(200)
    expect((await post.json()) as { event: { actorId: string } }).toMatchObject({
      event: { actorId: 'u-ada' },
    })
  })
})
