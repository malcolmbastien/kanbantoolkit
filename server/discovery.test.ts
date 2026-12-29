/**
 * Discovery and commitment over the workspace and `/api/v1` doors.
 *
 * The same pure commitment rule the app uses is the one the API answers with: an option is created
 * as None in Ideas, moves within discovery, and enters one delivery flow on its own board. The
 * test drives the routes so a route that quietly skips the rule or writes a second placement fails.
 */

import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { createApp } from './app'
import type { Database } from './db'
import { fromSqlite } from './sqlite'
import { writeWorkspace } from './workspace/write'
import type { Workspace } from './workspace/types'
import type { Board, BoardFlow, Item, Lane, Placement } from '../src/domain/types'

const MIGRATIONS = new URL('../migrations/', import.meta.url)

function database(): Database {
  const db = new DatabaseSync(':memory:')
  db.exec('PRAGMA foreign_keys = ON')
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
  return fromSqlite(db)
}

const CARDS = 'f-cards'
const INIT = 'f-init'
const DISC = 'f-disc'
const P_DISC = 'f-p-disc'
const P_INIT = 'f-p-init'

const lane = (id: string, flowId: string, boardId: string, extra: Partial<Lane> = {}): Lane => ({
  id,
  boardId,
  parentId: `root-${flowId}`,
  order: 0,
  name: id,
  flowId,
  ...extra,
})
const root = (id: string, flowId: string, boardId: string): Lane => ({
  id,
  boardId,
  parentId: null,
  order: 0,
  name: '',
  orientation: 'columns',
  flowId,
})

const flows: BoardFlow[] = [
  { id: DISC, boardId: 'b-team', kind: 'discovery', name: 'Discovery', order: -1 },
  { id: CARDS, boardId: 'b-team', kind: 'cards', name: 'Cards', order: 0 },
  { id: INIT, boardId: 'b-team', kind: 'initiatives', name: 'Initiatives', order: 0 },
  { id: P_DISC, boardId: 'b-program', kind: 'discovery', name: 'Discovery', order: -1 },
  { id: P_INIT, boardId: 'b-program', kind: 'initiatives', name: 'Initiatives', order: 0 },
]

const lanes: Lane[] = [
  root('root-f-disc', DISC, 'b-team'),
  lane('ideas', DISC, 'b-team', { order: 0, name: 'Ideas', stage: 'ideas' }),
  lane('explore', DISC, 'b-team', { order: 1, name: 'Explore', stage: 'explore' }),
  lane('ready', DISC, 'b-team', { order: 2, name: 'Ready to commit', stage: 'readyToCommit' }),
  root('root-f-cards', CARDS, 'b-team'),
  lane('cards-committed', CARDS, 'b-team', { order: 0, name: 'Committed', stage: 'committed' }),
  lane('cards-progress', CARDS, 'b-team', { order: 1, name: 'In Progress', stage: 'inProgress' }),
  lane('cards-done', CARDS, 'b-team', { order: 2, name: 'Done', stage: 'done' }),
  root('root-f-init', INIT, 'b-team'),
  lane('init-committed', INIT, 'b-team', { order: 0, name: 'Committed', stage: 'committed' }),
  lane('init-progress', INIT, 'b-team', { order: 1, name: 'In Progress', stage: 'inProgress' }),
  lane('init-done', INIT, 'b-team', { order: 2, name: 'Done', stage: 'done' }),
  root('root-f-p-disc', P_DISC, 'b-program'),
  lane('p-ideas', P_DISC, 'b-program', { order: 0, name: 'Ideas', stage: 'ideas' }),
  lane('p-explore', P_DISC, 'b-program', { order: 1, name: 'Explore', stage: 'explore' }),
  lane('p-ready', P_DISC, 'b-program', { order: 2, name: 'Ready to commit', stage: 'readyToCommit' }),
  root('root-f-p-init', P_INIT, 'b-program'),
  lane('p-init-committed', P_INIT, 'b-program', { order: 0, name: 'Committed', stage: 'committed' }),
  lane('p-init-progress', P_INIT, 'b-program', { order: 1, name: 'In Progress', stage: 'inProgress' }),
  lane('p-init-done', P_INIT, 'b-program', { order: 2, name: 'Done', stage: 'done' }),
]

function seeded(): Workspace {
  const boards: Board[] = [
    { id: 'b-team', name: 'Team', band: 'team', description: '' },
    { id: 'b-program', name: 'Program', band: 'program', description: '' },
  ]
  const card: Item = { id: 'delivery-card', title: 'Delivery card', typeId: 't-story', createdAt: 1, rev: 1 }
  const existing: Item = { id: 'existing-card', title: 'Existing card', typeId: 't-story', createdAt: 1, rev: 1 }
  const placements: Placement[] = [
    { id: 'p-delivery', boardId: 'b-team', itemId: 'delivery-card', laneId: 'cards-committed', rank: 0 },
    { id: 'p-existing', boardId: 'b-team', itemId: 'existing-card', laneId: 'cards-committed', rank: 1 },
  ]
  return {
    meUserId: 'u-admin',
    boardId: 'b-team',
    boards,
    flows,
    lanes,
    items: [card, existing],
    placements,
    users: [],
    issueTypes: [
      { id: 't-none', name: 'None', color: '#64748b' },
      { id: 't-story', name: 'User Story', color: '#0ea5e9' },
      { id: 't-init', name: 'Initiative', color: '#6366f1' },
    ],
    edges: [],
    links: [],
    objectives: [],
    periods: [],
    keyResults: [],
    boardTemplates: [],
    savedFilters: [],
    collapsedLanes: {},
  }
}

const cookieOf = (response: Response) =>
  `fl_session=${(response.headers.get('set-cookie') ?? '').match(/fl_session=([^;]+)/)?.[1] ?? ''}`

async function world() {
  const db = database()
  await writeWorkspace(db, seeded(), 'workspace')
  await db.run('UPDATE instance_settings SET allowed_domains = ?1', [JSON.stringify(['example.com'])])
  const app = createApp({ database: () => db, clientIp: () => '203.0.113.9' })
  const request = (path: string, init: RequestInit & { bearer?: string } = {}) => {
    const { bearer, ...rest } = init
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      ...(rest.headers as Record<string, string>),
    }
    if (bearer) headers.authorization = `Bearer ${bearer}`
    return app.request(path, { ...rest, headers }, { AUTH_DEV: '1' })
  }
  const signIn = async (email: string) => {
    const response = await request('/api/auth/dev', { method: 'POST', body: JSON.stringify({ email }) })
    if (response.status !== 200) throw new Error(`sign-in refused: ${response.status}`)
    const person = (await db.get<{ id: string }>('SELECT id FROM users WHERE email = ?1', [email]))!
    await db.run(
      `INSERT INTO workspace_members (workspace_id, user_id, role) VALUES ('workspace', ?1, 'editor')
       ON CONFLICT (workspace_id, user_id) DO UPDATE SET role = excluded.role`,
      [person.id],
    )
    const cookie = cookieOf(response)
    const call = async (path: string, init: RequestInit = {}) =>
      request(path, { ...init, headers: { cookie, ...(init.headers as Record<string, string>) } })
    return { id: person.id, call }
  }
  const token = async (person: { call: (path: string, init?: RequestInit) => Promise<Response> }) => {
    const response = await person.call('/api/tokens', {
      method: 'POST',
      body: JSON.stringify({ name: 'script', scopes: ['boards:read', 'items:read', 'items:write'] }),
    })
    if (response.status !== 201) throw new Error(`mint refused: ${response.status} ${await response.text()}`)
    const { secret } = (await response.json()) as { secret: string }
    return async (path: string, init: RequestInit = {}) =>
      request(`/api/v1${path}`, { ...init, bearer: secret })
  }
  return { db, signIn, token }
}

const body = (value: unknown) => JSON.stringify(value)

async function createOption(
  call: (path: string, init?: RequestInit) => Promise<Response>,
  boardId = 'b-team',
  laneId = 'ideas',
) {
  const response = await call('/items', {
    method: 'POST',
    body: body({ boardId, laneId, title: 'An option' }),
  })
  expect(response.status).toBe(201)
  const created = (await response.json()) as { item: { id: string; typeId: string; laneId: string } }
  expect(created.item.typeId).toBe('t-none')
  expect(created.item.laneId).toBe(laneId)
  return created.item.id
}

async function moveToReady(call: (path: string, init?: RequestInit) => Promise<Response>, id: string, boardId = 'b-team') {
  const explore = boardId === 'b-team' ? 'explore' : 'p-explore'
  const ready = boardId === 'b-team' ? 'ready' : 'p-ready'
  expect((await call(`/boards/${boardId}/items/${id}/move`, { method: 'POST', body: body({ laneId: explore }) })).status).toBe(200)
  expect((await call(`/boards/${boardId}/items/${id}/move`, { method: 'POST', body: body({ laneId: ready }) })).status).toBe(200)
}

describe('discovery and commitment over the API', () => {
  it('creates an option as None, includes the discovery flow on the board read, and commits it to Cards', async () => {
    const site = await world()
    const person = await site.signIn('editor@example.com')
    const call = await site.token(person)

    const boardResponse = await call('/boards/b-team')
    expect(boardResponse.status).toBe(200)
    const board = (await boardResponse.json()) as { flows: Array<{ id: string; kind: string }> }
    expect(board.flows.map((flow) => flow.kind)).toEqual(['cards', 'initiatives', 'discovery'])

    const id = await createOption(call)
    await moveToReady(call, id)
    const committed = await call(`/boards/b-team/items/${id}/commit`, {
      method: 'POST',
      body: body({ targetFlowId: CARDS }),
    })
    expect(committed.status).toBe(200)
    const answer = (await committed.json()) as {
      item: { id: string; typeId: string; laneId: string }
      placement: { laneId: string; flowId: string; rank: number }
      targetFlowId: string
    }
    expect(answer.item).toMatchObject({ id, typeId: 't-none', laneId: 'cards-committed' })
    expect(answer.placement).toMatchObject({ laneId: 'cards-committed', flowId: CARDS, rank: 2 })
    expect(answer.targetFlowId).toBe(CARDS)
    const rows = await site.db.all<{ lane_id: string }>('SELECT lane_id FROM placements WHERE item_id = ?1', [id])
    expect(rows).toHaveLength(1)
    expect(rows[0].lane_id).toBe('cards-committed')
    const log = await site.db.get<{ note: string; from_stage: string; to_stage: string }>(
      "SELECT note, from_stage, to_stage FROM item_log WHERE item_id = ?1 AND kind = 'moved' AND to_stage = 'committed'",
      [id],
    )
    expect(log).toMatchObject({ from_stage: 'readyToCommit', to_stage: 'committed' })
    expect(log?.note).toContain('Ready to commit')
    expect(log?.note).toContain('Committed')
  })

  it('commits to Initiatives as the reserved type and logs the old card type', async () => {
    const site = await world()
    const person = await site.signIn('editor@example.com')
    const call = await site.token(person)
    const id = await createOption(call)
    const row = await site.db.get<{ rev: number }>('SELECT rev FROM items WHERE id = ?1', [id])
    const update = await call(`/items/${id}`, {
      method: 'PATCH',
      body: body({ baseRev: row?.rev ?? 1, typeId: 't-story' }),
    })
    expect(update.status).toBe(200)
    await moveToReady(call, id)

    const committed = await call(`/boards/b-team/items/${id}/commit`, {
      method: 'POST',
      body: body({ targetFlowId: INIT }),
    })
    expect(committed.status).toBe(200)
    const answer = (await committed.json()) as { item: { id: string; typeId: string; laneId: string } }
    expect(answer.item).toMatchObject({ id, typeId: 't-init', laneId: 'init-committed' })
    const log = await site.db.get<{ note: string }>(
      "SELECT note FROM item_log WHERE item_id = ?1 AND kind = 'edited' AND note LIKE 'Converted from a card%'",
      [id],
    )
    expect(log?.note).toBe('Converted from a card (was User Story)')
  })

  it('uses the single Initiatives destination on a Program board without a target', async () => {
    const site = await world()
    const person = await site.signIn('editor@example.com')
    const call = await site.token(person)
    const id = await createOption(call, 'b-program', 'p-ideas')
    await moveToReady(call, id, 'b-program')
    const committed = await call(`/boards/b-program/items/${id}/commit`, { method: 'POST', body: body({}) })
    expect(committed.status).toBe(200)
    expect(await committed.json()).toMatchObject({
      item: { id, typeId: 't-init', laneId: 'p-init-committed' },
      targetFlowId: P_INIT,
    })
  })

  it('refuses not-ready, exit-criteria and WIP-blocked commitments without moving the option', async () => {
    const site = await world()
    const person = await site.signIn('editor@example.com')
    const call = await site.token(person)
    const id = await createOption(call)

    const notReady = await call(`/boards/b-team/items/${id}/commit`, { method: 'POST', body: body({ targetFlowId: CARDS }) })
    expect(notReady.status).toBe(422)
    expect(((await notReady.json()) as { error: { code: string } }).error.code).toBe('not_ready')

    await moveToReady(call, id)
    await site.db.run(
      `UPDATE lanes SET exit_criteria = ?1 WHERE id = 'ready'`,
      [JSON.stringify([{ id: 'c-ready', text: 'Ready enough' }])],
    )
    const blockedByCriteria = await call(`/boards/b-team/items/${id}/commit`, {
      method: 'POST',
      body: body({ targetFlowId: CARDS }),
    })
    expect(blockedByCriteria.status).toBe(422)
    expect(((await blockedByCriteria.json()) as { error: { code: string } }).error.code).toBe('exit_criteria_open')
    expect((await site.db.get<{ lane_id: string }>('SELECT lane_id FROM placements WHERE item_id = ?1', [id]))?.lane_id).toBe('ready')

    await site.db.run("UPDATE lanes SET exit_criteria = NULL WHERE id = 'ready'")
    await site.db.run("UPDATE lanes SET wip_limit = 2 WHERE id = 'cards-committed'")
    await site.db.run("UPDATE boards SET wip_enforcement = 'block' WHERE id = 'b-team'")
    const blockedByWip = await call(`/boards/b-team/items/${id}/commit`, {
      method: 'POST',
      body: body({ targetFlowId: CARDS }),
    })
    expect(blockedByWip.status).toBe(422)
    expect(((await blockedByWip.json()) as { error: { code: string } }).error.code).toBe('wip_blocked')

    await site.db.run("UPDATE boards SET wip_enforcement = 'justify' WHERE id = 'b-team'")
    const held = await call(`/boards/b-team/items/${id}/commit`, {
      method: 'POST',
      body: body({ targetFlowId: CARDS }),
    })
    expect(held.status).toBe(422)
    expect(((await held.json()) as { error: { code: string } }).error.code).toBe('reason_required')
    const landed = await call(`/boards/b-team/items/${id}/commit`, {
      method: 'POST',
      body: body({ targetFlowId: CARDS, reason: 'Signed off by the PO' }),
    })
    expect(landed.status).toBe(200)
    expect((await site.db.get<{ lane_id: string }>('SELECT lane_id FROM placements WHERE item_id = ?1', [id]))?.lane_id).toBe('cards-committed')
  })

  it('refuses dependencies touching a discovery option', async () => {
    const site = await world()
    const person = await site.signIn('editor@example.com')
    const call = await site.token(person)
    const id = await createOption(call)

    const deliveryOnOption = await call('/items/delivery-card/dependencies', {
      method: 'POST',
      body: body({ dependsOn: id }),
    })
    expect(deliveryOnOption.status).toBe(422)
    expect(((await deliveryOnOption.json()) as { error: { code: string } }).error.code).toBe('cannot_depend')

    const optionOnDelivery = await call(`/items/${id}/dependencies`, {
      method: 'POST',
      body: body({ dependsOn: 'delivery-card' }),
    })
    expect(optionOnDelivery.status).toBe(422)
    expect(((await optionOnDelivery.json()) as { error: { code: string } }).error.code).toBe('cannot_depend')

    const links = await site.db.all<{ id: string }>('SELECT id FROM links')
    expect(links).toHaveLength(0)
  })

  it('refuses parent changes on a discovery option through the API', async () => {
    const site = await world()
    const person = await site.signIn('editor@example.com')
    const call = await site.token(person)
    const id = await createOption(call)

    const initiativeResponse = await call('/items', {
      method: 'POST',
      body: body({ boardId: 'b-team', laneId: 'init-committed', title: 'Outcome', typeId: 't-init' }),
    })
    expect(initiativeResponse.status).toBe(201)
    const initiative = (await initiativeResponse.json()) as { item: { id: string } }

    const createWithParent = await call('/items', {
      method: 'POST',
      body: body({ boardId: 'b-team', laneId: 'ideas', title: 'Nested option', parentId: initiative.item.id }),
    })
    expect(createWithParent.status).toBe(422)

    const row = await site.db.get<{ rev: number }>('SELECT rev FROM items WHERE id = ?1', [id])
    const updateSet = await call(`/items/${id}`, {
      method: 'PATCH',
      body: body({ baseRev: row?.rev ?? 1, parentId: initiative.item.id }),
    })
    expect(updateSet.status).toBe(422)
    const updateRemove = await call(`/items/${id}`, {
      method: 'PATCH',
      body: body({ baseRev: row?.rev ?? 1, parentId: null }),
    })
    expect(updateRemove.status).toBe(422)
    expect(await site.db.all('SELECT 1 FROM edges WHERE kind = ?1', ['decomposition'])).toEqual([])
  })

  it('refuses dragging delivery work back into discovery through the move route', async () => {
    const site = await world()
    const person = await site.signIn('editor@example.com')
    const call = await site.token(person)
    const moved = await call('/boards/b-team/items/delivery-card/move', {
      method: 'POST',
      body: body({ laneId: 'ideas' }),
    })
    expect(moved.status).toBe(422)
    expect(((await moved.json()) as { error: { code: string } }).error.code).toBe('wrong_workflow')
    expect((await site.db.get<{ lane_id: string }>("SELECT lane_id FROM placements WHERE item_id = 'delivery-card'"))?.lane_id).toBe('cards-committed')
  })
})
