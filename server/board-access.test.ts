import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { createApp } from './app'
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

const cookieOf = (response: Response) =>
  `fl_session=${(response.headers.get('set-cookie') ?? '').match(/fl_session=([^;]+)/)?.[1] ?? ''}`

const designOf = (boards: Array<{ id: string; name: string }>) => ({
  boards: boards.map((board) => ({ ...board, band: 'team', description: '' })),
  flows: boards.flatMap((board) => [
    { id: `${board.id}-flow`, boardId: board.id, kind: 'cards', name: 'Cards', order: 0 },
    { id: `${board.id}-init`, boardId: board.id, kind: 'initiatives', name: 'Initiatives', order: 1 },
  ]),
  lanes: boards.flatMap((board) => [
    { id: `${board.id}-lane`, boardId: board.id, flowId: `${board.id}-flow`, parentId: null, order: 0, name: 'Committed', stage: 'committed' },
    { id: `${board.id}-cell`, boardId: board.id, flowId: `${board.id}-init`, parentId: null, order: 0, name: 'Committed', stage: 'committed' },
  ]),
  placements: [] as Array<Record<string, unknown>>,
})

async function world() {
  const db = database()
  const app = createApp({ database: () => db, clientIp: () => '203.0.113.7' })
  const request = (path: string, init?: RequestInit) => app.request(path, init, { AUTH_DEV: '1' })
  const dev = (email: string, invite?: string) =>
    request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, ...(invite ? { invite } : {}) }),
    })
  const invite = async (cookie: string, email: string, role: string) => {
    const created = (await (await request('/api/admin/invites', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({ email, role }),
    })).json()) as { url: string }
    const token = new URL(created.url).searchParams.get('invite')!
    return cookieOf(await dev(email, token))
  }
  const ada = cookieOf(await dev('ada@example.com'))
  const grace = await invite(ada, 'grace@example.com', 'editor') // Board Creator
  const linus = await invite(ada, 'linus@example.com', 'viewer') // Board Reader
  const id = async (email: string) =>
    (await db.get<{ id: string }>('SELECT id FROM users WHERE email = ?1', [email]))!.id
  const json = (method: string, cookie: string, body: unknown): RequestInit => ({
    method,
    headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify(body),
  })
  return { db, request, ada, grace, linus, id, json }
}

describe('account and board roles', () => {
  it('lets a Board Creator create a board and manage it without account Admin', async () => {
    const { request, grace, id, json } = await world()
    const created = await request('/api/workspace/structure', json('PUT', grace, { rev: 0, design: designOf([{ id: 'b-1', name: 'Grace board' }]) }))
    expect(created.status).toBe(200)
    const body = (await created.json()) as { boardRoles: Record<string, string> }
    expect(body.boardRoles['b-1']).toBe('admin')

    // Rename and make it private as the board Administrator.
    const design = designOf([{ id: 'b-1', name: 'Renamed' }])
    expect((await request('/api/workspace/structure', json('PUT', grace, { rev: 1, design }))).status).toBe(200)
    const graceId = await id('grace@example.com')
    const access = await request('/api/workspace/boards/b-1/access', json('PUT', grace, {
      accessMode: 'private',
      members: [{ userId: graceId, role: 'admin' }],
    }))
    expect(access.status).toBe(200)

    // A Board Creator cannot open account administration.
    expect((await request('/api/admin/users', { headers: { cookie: grace } })).status).toBe(403)
  })

  it('hides a private board from every read surface and lets a granted Reader read only', async () => {
    const { request, ada, grace, linus, id, json, db } = await world()
    const made = await request('/api/workspace/structure', json('PUT', ada, {
      rev: 0,
      design: designOf([{ id: 'b-private', name: 'Secret' }, { id: 'b-open', name: 'Open' }]),
    }))
    expect(made.status).toBe(200)
    await db.run("INSERT INTO items (id, workspace_id, title, type_id, created_at) VALUES ('i-1', 'workspace', 'Secret card', 't', 1)")
    await db.run("INSERT INTO placements (id, workspace_id, board_id, item_id, lane_id, rank, lane_entered_at) VALUES ('p-1', 'workspace', 'b-private', 'i-1', 'b-private-lane', 0, 1)")

    const linusId = await id('linus@example.com')
    const graceId = await id('grace@example.com')
    const saved = await request('/api/workspace/boards/b-private/access', json('PUT', ada, {
      accessMode: 'private',
      members: [{ userId: linusId, role: 'reader' }, { userId: graceId, role: 'none' }],
    }))
    expect(saved.status).toBe(200)

    // Grace cannot see the private board anywhere.
    const graceWorkspace = (await (await request('/api/workspace', { headers: { cookie: grace } })).json()) as {
      boards: Array<{ id: string }>
      items: Array<{ id: string }>
      boardRoles: Record<string, string>
    }
    expect(graceWorkspace.boards.map((board) => board.id)).toEqual(['b-open'])
    expect(graceWorkspace.items).toEqual([])
    expect(graceWorkspace.boardRoles['b-private']).toBeUndefined()
    expect((await request('/api/workspace/boards/b-private/activity', { headers: { cookie: grace } })).status).toBe(404)

    // Linus (Board Reader) is granted Reader and can read and watch the private board.
    const linusWorkspace = (await (await request('/api/workspace', { headers: { cookie: linus } })).json()) as {
      boards: Array<{ id: string }>
      items: Array<{ id: string }>
      boardRoles: Record<string, string>
    }
    expect(linusWorkspace.boards.map((board) => board.id).sort()).toEqual(['b-open', 'b-private'])
    expect(linusWorkspace.items.map((item) => item.id)).toEqual(['i-1'])
    expect(linusWorkspace.boardRoles['b-private']).toBe('reader')
    expect((await request('/api/workspace/items/i-1/watch', { method: 'POST', headers: { cookie: linus } })).status).toBe(200)

    // Reading is allowed; editing and commenting are not.
    expect((await request('/api/workspace/boards/b-private/activity', { headers: { cookie: linus } })).status).toBe(200)
    expect((await request('/api/workspace/items/i-1/log', { headers: { cookie: linus } })).status).toBe(200)
    const patch = await request('/api/workspace/items/i-1', json('PATCH', linus, {
      baseRev: 0,
      item: { id: 'i-1', title: 'Secret card', typeId: 't', createdAt: 1 },
    }))
    expect(patch.status).toBe(403)

    // A Board Reader account cannot be granted more than Reader.
    const refused = await request('/api/workspace/boards/b-open/access', json('PUT', ada, {
      accessMode: 'workspace',
      members: [{ userId: linusId, role: 'user' }],
    }))
    expect(refused.status).toBe(422)
  })

  it('enforces board roles: User cannot design, Manager can but cannot manage access', async () => {
    const { request, ada, grace, id, json } = await world()
    await request('/api/workspace/structure', json('PUT', ada, { rev: 0, design: designOf([{ id: 'b-1', name: 'Board' }]) }))
    const graceId = await id('grace@example.com')
    const setRole = (role: string) =>
      request('/api/workspace/boards/b-1/access', json('PUT', ada, {
        accessMode: 'workspace',
        members: [{ userId: graceId, role }],
      }))
    expect((await setRole('user')).status).toBe(200)
    expect((await request('/api/workspace/structure', json('PUT', grace, { rev: 1, design: designOf([{ id: 'b-1', name: 'Nope' }]) }))).status).toBe(403)
    expect((await setRole('manager')).status).toBe(200)
    expect((await request('/api/workspace/structure', json('PUT', grace, { rev: 1, design: designOf([{ id: 'b-1', name: 'Manager rename' }]) }))).status).toBe(200)
    expect((await request('/api/workspace/boards/b-1/access', { headers: { cookie: grace } })).status).toBe(403)
  })
  it('lets a board User comment while a Reader of the same board cannot', async () => {
    const { request, ada, grace, id, json, db } = await world()
    await request('/api/workspace/structure', json('PUT', ada, { rev: 0, design: designOf([{ id: 'b-1', name: 'Board' }]) }))
    await db.run("INSERT INTO items (id, workspace_id, title, type_id, created_at) VALUES ('i-1', 'workspace', 'Card', 't', 1)")
    await db.run("INSERT INTO placements (id, workspace_id, board_id, item_id, lane_id, rank, lane_entered_at) VALUES ('p-1', 'workspace', 'b-1', 'i-1', 'b-1-lane', 0, 1)")
    const graceId = await id('grace@example.com')
    const setRole = (role: string) =>
      request('/api/workspace/boards/b-1/access', json('PUT', ada, { accessMode: 'workspace', members: [{ userId: graceId, role }] }))
    const note = {
      id: 'l-1',
      at: Date.now(),
      kind: 'noted',
      note: 'Hello',
      by: graceId,
    }
    const comment = (log: Array<typeof note>) =>
      request('/api/workspace/items/i-1', json('PATCH', grace, {
        baseRev: 0,
        item: { id: 'i-1', title: 'Card', typeId: 't', createdAt: 1, log },
      }))

    expect((await setRole('reader')).status).toBe(200)
    expect((await comment([note])).status).toBe(403)

    expect((await setRole('user')).status).toBe(200)
    expect((await comment([note])).status).toBe(200)
  })

  it('preserves a private board the caller cannot see when they save a design', async () => {
    const { request, ada, grace, json } = await world()
    await request('/api/workspace/structure', json('PUT', ada, { rev: 0, design: designOf([{ id: 'b-hidden', name: 'Hidden' }]) }))
    const hidden = await request('/api/workspace/boards/b-hidden/access', json('PUT', ada, {
      accessMode: 'private',
      members: [],
    }))
    expect(hidden.status).toBe(200)
    // Grace does not know b-hidden exists; her design adds only her own board.
    const created = await request('/api/workspace/structure', json('PUT', grace, {
      rev: 1,
      design: designOf([{ id: 'b-grace', name: 'Grace board' }]),
    }))
    expect(created.status).toBe(200)
    const state = (await (await request('/api/workspace', { headers: { cookie: ada } })).json()) as {
      boards: Array<{ id: string }>
      flows: Array<{ boardId: string }>
      lanes: Array<{ boardId: string }>
    }
    expect(state.boards.map((board) => board.id).sort()).toEqual(['b-grace', 'b-hidden'])
    expect(state.flows.filter((flow) => flow.boardId === 'b-hidden').length).toBeGreaterThan(0)
    expect(state.lanes.filter((lane) => lane.boardId === 'b-hidden').length).toBeGreaterThan(0)
  })

  it('lets a Board Creator who manages a board edit card types without account Admin', async () => {
    const { request, grace, json } = await world()
    await request('/api/workspace/structure', json('PUT', grace, { rev: 0, design: designOf([{ id: 'b-1', name: 'Board' }]) }))
    const workspace = (await (await request('/api/workspace', { headers: { cookie: grace } })).json()) as {
      vocabularyRev: number
      issueTypes: Array<{ id: string; name: string; color: string }>
      boardTemplates: unknown[]
      periods: unknown[]
      objectives: unknown[]
      keyResults: unknown[]
      boardCategories: unknown[]
      boardLabels: unknown[]
    }
    const changed = await request('/api/workspace/vocabulary', json('PUT', grace, {
      rev: workspace.vocabularyRev,
      issueTypes: [
        ...workspace.issueTypes,
        { id: 't-none', name: 'None', color: '#64748b' },
        { id: 't-init', name: 'Initiative', color: '#8b5cf6' },
        { id: 't-new', name: 'New type', color: '#0ea5e9' },
      ],
      boardTemplates: workspace.boardTemplates,
      boardCategories: workspace.boardCategories,
      boardLabels: workspace.boardLabels,
      periods: workspace.periods,
      objectives: workspace.objectives,
      keyResults: workspace.keyResults,
    }))
    expect(changed.status).toBe(200)
  })


})
