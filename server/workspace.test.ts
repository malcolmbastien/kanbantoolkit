/**
 * The workspace schema and the read.
 *
 * The strong test is a round trip: a workspace goes in through the writer and comes back through
 * the endpoint, and the two are the same object. That is what "shaped exactly as `persistedSlice`"
 * means in practice — not that the columns look plausible, but that nothing is lost or renamed on
 * the way through.
 */

import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { createApp } from './app'
import { issueSession } from './auth/session'
import type { Database } from './db'
import { fromSqlite } from './sqlite'
import { readGraph, readWorkspace } from './workspace/read'
import { acquire, LEASE_MS, lockOf, release } from './workspace/locks'
import type { Board, BoardFlow, BoardTemplate, Item, Lane } from '../src/domain/types'
import type { Workspace } from './workspace/types'
import { writeItemAndPlacements, writeWorkspace } from './workspace/write'
import { REQUIRED_SCHEMA } from './workspace/schema'

const MIGRATIONS = new URL('../migrations/', import.meta.url)

function database(): Database {
  const db = new DatabaseSync(':memory:')
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
  return fromSqlite(db)
}

async function signedIn(db: Database, id = 'u-ada', member = true): Promise<{ cookie: string }> {
  await db.run('INSERT OR IGNORE INTO users (id, name, email) VALUES (?1, ?2, ?3)', [id, 'Ada', `${id}@example.com`])
  if (member) {
    // The two axes: the door, and the authority inside.
    await db.run('INSERT OR IGNORE INTO instance_members (user_id, role) VALUES (?1, ?2)', [id, 'admin'])
    await db.run('INSERT OR IGNORE INTO workspace_members (workspace_id, user_id, role) VALUES (?1, ?2, ?3)', [
      'workspace',
      id,
      'admin',
    ])
  }
  const session = await issueSession(db, id)
  return { cookie: `fl_session=${session.token}` }
}

function instance(db: Database) {
  const app = createApp({ database: () => db, clientIp: () => '203.0.113.7' })
  return (path: string, init?: RequestInit) => app.request(path, init, {})
}

/** Hold every batch briefly, so two concurrent requests read the same revision before either commits. */
function delayed(db: Database, ms = 25): Database {
  return {
    ...db,
    batch: async (statements) => {
      await new Promise((resolve) => setTimeout(resolve, ms))
      return db.batch(statements)
    },
  }
}

/** A database that remembers every statement a request made, for counting reads. */
function counted(db: Database): { db: Database; queries: string[] } {
  const queries: string[] = []
  return {
    queries,
    db: {
      all: (sql, params) => {
        queries.push(sql)
        return db.all(sql, params)
      },
      get: (sql, params) => {
        queries.push(sql)
        return db.get(sql, params)
      },
      run: (sql, params) => db.run(sql, params),
      batch: (statements) => {
        for (const statement of statements) queries.push(statement.sql)
        return db.batch(statements)
      },
    },
  }
}

/** A workspace that uses every table, most optional fields, and a tree three lanes deep. */
const workspace: Workspace = {
  users: [
    { id: 'u-ada', name: 'Ada' },
    { id: 'u-grace', name: 'Grace', avatarUrl: 'data:image/png;base64,AAAA' },
  ],
  issueTypes: [{ id: 't-card', name: 'Card', color: '#3b82f6' }],
  boards: [
    {
      id: 'b-atlas',
      name: 'Team Atlas',
      band: 'team',
      boardCategoryId: 'general',
      description: 'What we are doing, and why.',
      initiativeCategories: [{ id: 'c-bet', name: 'Bet', color: '#7c3aed', icon: 'star' }],
      tags: [{ id: 'g-ux', name: 'UX', color: '#0ea5e9', icon: 'star' }],
      archived: false,
      defaultCardTypeId: 't-card',
      defaultDropLaneId: 'l-now',
      wipEnforcement: 'justify',
    },
    {
      id: 'b-port',
      name: 'Portfolio',
      band: 'portfolio',
      boardCategoryId: 'general',
      description: '',
      archived: true,
      archivedAt: 1_700_000_000_000,
    },
  ],
  flows: [
    { id: 'f-atlas-cards', boardId: 'b-atlas', kind: 'cards', name: 'Cards', description: 'The team’s delivery flow.', color: '#f43f5e', icon: 'rocket', order: 0 },
    { id: 'f-atlas-init', boardId: 'b-atlas', kind: 'initiatives', name: 'Initiatives', order: 0 },
    { id: 'f-port-init', boardId: 'b-port', kind: 'initiatives', name: 'Initiatives', order: 0 },
  ],
  lanes: [
    { id: 'l-start', boardId: 'b-atlas', parentId: null, order: 0, name: 'Not Started', flowId: 'f-atlas-cards', stage: 'notStarted' },
    {
      id: 'l-ready',
      boardId: 'b-atlas',
      parentId: 'l-start',
      order: 0,
      name: 'Ready',
      flowId: 'f-atlas-cards',
      orientation: 'columns',
      wipLimit: 2,
      description: 'Only work that is actually ready.',
      kind: 'queue',
    },
    { id: 'l-ready-named', boardId: 'b-atlas', parentId: 'l-ready', order: 0, name: 'Named', flowId: 'f-atlas-cards' },
    { id: 'l-now', boardId: 'b-atlas', parentId: null, order: 0, name: 'Now', flowId: 'f-atlas-init', stage: 'inProgress' },
    { id: 'l-done', boardId: 'b-port', parentId: null, order: 0, name: 'Done', flowId: 'f-port-init', stage: 'done' },
  ],
  items: [
    {
      id: 'i-signin',
      title: 'Sign in with a provider',
      description: 'One OIDC issuer, and no passwords.',
      typeId: 't-card',
      createdById: 'u-ada',
      initiativeCategoryId: 'c-bet',
      tagIds: ['g-ux'],
      assignees: ['u-ada'],
      priority: 'high',
      targetStartDate: '2026-10-01',
      targetEndDate: '2026-10-31',
      createdAt: 1_700_000_000_000,
      rev: 4,
      lastMoveReason: 'pulled forward',
      blocked: true,
      blockedReason: 'waiting on legal',
      archived: false,
      archivedAt: 1_700_000_001_000,
      checklist: [
        { id: 'c-1', text: 'draft', done: true },
        { id: 'c-2', text: 'review', done: false },
      ],
      log: [
        { id: 'e-1', at: 1_700_000_000_000, kind: 'created', by: 'u-ada' },
        {
          id: 'e-2',
          at: 1_700_000_001_000,
          kind: 'moved',
          by: 'u-ada',
          note: 'Ready → Now',
          fromLaneId: 'l-ready-named',
          toLaneId: 'l-now',
          fromStage: 'notStarted',
          toStage: 'inProgress',
          toLaneKind: 'queue',
          boardId: 'b-atlas',
        },
      ],
    },
    { id: 'i-outcome', title: 'A portfolio outcome', typeId: 't-init', createdAt: 1_700_000_002_000 },
  ],
  placements: [
    { id: 'pl-1', boardId: 'b-atlas', itemId: 'i-signin', laneId: 'l-ready-named', laneEnteredAt: 1_700_000_001_000, rank: 2 },
    { id: 'pl-2', boardId: 'b-atlas', itemId: 'i-outcome', laneId: 'l-now' },
  ],
  edges: [
    { id: 'ed-1', kind: 'decomposition', from: 'i-outcome', to: 'i-signin' },
    { id: 'ed-2', kind: 'attribution', from: 'o-1', to: 'i-outcome' },
  ],
  links: [{ id: 'lk-1', from: 'i-outcome', to: 'i-signin', reason: 'needs it first' }],
  objectives: [
    { id: 'o-1', title: 'Ship the server', description: 'A server that holds the workspace.', periodId: 'p-q4', order: 0 },
    { id: 'o-2', title: 'Grow', periodId: 'p-q3', order: 0 },
  ],
  periods: [
    { id: 'p-q3', name: '2026-Q3', start: '2026-07-01', end: '2026-09-30' },
    { id: 'p-q4', name: '2026-Q4', start: '2026-10-01', end: '2026-12-31' },
  ],
  keyResults: [{ id: 'kr-1', objectiveId: 'o-1', title: 'Two devices, one board' }],
  boardCategories: [{ id: 'general', name: 'General' }],
  boardLabels: [],
  boardTemplates: [
    {
      id: 'bt-1',
      name: 'Standard team',
      band: 'team',
      defaultCardTypeId: 't-card',
      wipEnforcement: 'visualize',
      flows: [
        { key: 'f0', kind: 'cards', name: 'Cards', order: 0 },
        { key: 'f1', kind: 'cards', name: 'Support', color: '#0ea5e9', icon: 'bug', order: 1 },
      ],
      lanes: [
        { key: 'a', flowKey: 'f0', parentKey: null, order: 0, name: 'Backlog' },
        { key: 'b', flowKey: 'f0', parentKey: 'a', order: 0, name: 'Ready', orientation: 'rows', stage: 'notStarted', wipLimit: 3, description: 'Groomed.', kind: 'queue' },
        { key: 'c', flowKey: 'f1', parentKey: null, order: 0, name: 'Backlog' },
      ],
    },
  ],
  savedFilters: [
    {
      id: 'f-1',
      name: 'Blocked and mine',
      boardId: 'b-atlas',
      detail: 'summary' as const,
      sort: 'priority' as const,
      grouping: 'type' as const,
      density: 'compact' as const,
      filterDisplay: 'hide' as const,
      filters: {
        text: 'acme',
        typeIds: ['t-card'],
        blocked: true,
        overdue: false,
        dueSoon: false,
        lateStart: false,
        unassigned: false,
        unowned: false,
        assigneeIds: ['u-ada'],
        priorities: ['high'],
        tagIds: ['g-ux'],
        minAgeDays: 5,
        initiativeId: 'i-outcome',
      },
    },
  ],
  collapsedLanes: { 'l-now': true },
  boardId: 'b-atlas',
}

describe('the workspace', () => {
  it('drops workflow links on a portfolio board and keeps a program’s', async () => {
    const db = database()
    const withLinks = {
      ...workspace,
      boards: workspace.boards.map((board) =>
        board.id === 'b-port'
          ? { ...board, linkedWorkflows: [{ boardId: 'b-atlas', flowId: 'f-atlas-init' }] }
          : board,
      ),
    }
    await writeWorkspace(db, withLinks, 'workspace')
    const stored = await db.get<{ linked_workflows: string | null }>(
      "SELECT linked_workflows FROM boards WHERE id = 'b-port'",
    )
    expect(stored?.linked_workflows).toBeNull()
    // A stale stored value is ignored on read too.
    await db.run("UPDATE boards SET linked_workflows = ?1 WHERE id = 'b-port'", [
      JSON.stringify([{ boardId: 'b-atlas', flowId: 'f-atlas-init' }]),
    ])
    const read = await readWorkspace(db)
    expect(read.boards.find((board) => board.id === 'b-port')?.linkedWorkflows).toBeUndefined()
  })

  it('comes back exactly as it went in', async () => {
    const db = database()
    await writeWorkspace(db, workspace, 'workspace')

    // Lanes are compared as a set: a lane carries its own `order`, and the order of the array it
    // happens to sit in is not part of the contract. Everything else keeps the order it was written
    // in, because for boards and for lists that order *is* the data.
    const read = await readWorkspace(db)
    const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id)
    expect({ ...read, lanes: [...read.lanes].sort(byId) }).toEqual({
      ...workspace,
      lanes: [...workspace.lanes].sort(byId),
    })
  })

  it('reads the graph without the workspace around it', async () => {
    const db = database()
    await writeWorkspace(db, workspace, 'workspace')

    const graph = await readGraph(db)
    // The graph is what a write's health comparison needs: structure and state, not prose.
    const withoutHistory = workspace.items.map(({ log: _log, checklist: _checklist, ...item }) => item)
    expect(graph.items).toEqual(withoutHistory)
    expect(graph.edges).toEqual(workspace.edges)
    expect(graph.links).toEqual(workspace.links)
    expect(graph.placements).toEqual(workspace.placements)
    expect(graph.lanes).toEqual((await readWorkspace(db)).lanes)
    expect(graph.issueTypes).toEqual(workspace.issueTypes)
  })

  it('is empty rather than broken when nothing has been written', async () => {
    const db = database()
    expect(await readWorkspace(db)).toEqual({
      boardId: '',
      flows: [],
      savedFilters: [],
      collapsedLanes: {},
      users: [],
      issueTypes: [],
      items: [],
      edges: [],
      links: [],
      objectives: [],
      periods: [],
      keyResults: [],
      boardTemplates: [],
      boardCategories: [{ id: 'general', name: 'General' }],
      boardLabels: [],
      boards: [],
      lanes: [],
      placements: [],
    })
  })

  it('is handed back whole, in one request, to the person signed in', async () => {
    const db = database()
    await writeWorkspace(db, workspace, 'workspace')
    const request = instance(db)
    const { cookie } = await signedIn(db)

    const response = await request('/api/workspace', { headers: { cookie } })
    expect(response.status).toBe(200)
    const body = (await response.json()) as Workspace & { meUserId: string }

    // The session answers "whose workspace", so the browser keeps no pointer of its own.
    const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id)
    // The document carries cards, not what happened to them: history is asked for where it is read.
    const withoutHistory = workspace.items.map(({ log: _log, ...item }) => item)
    expect({ ...body, lanes: [...body.lanes].sort(byId) }).toEqual({
      ...workspace,
      items: withoutHistory,
      schema: 1,
      meUserId: 'u-ada',
      // The write that put this workspace here was an import, so its design is the first one: a
      // client that adopts it knows which design its next write is based on. Its vocabulary has
      // its own revision, and an import starts that at zero like the empty workspace it was.
      structureRev: 1,
      vocabularyRev: 0,
      lanes: [...workspace.lanes].sort(byId),
    })
    expect(body.items.every((item) => item.log === undefined)).toBe(true)

    // The history it left out is one request away, newest first.
    const page = (await (
      await request('/api/workspace/items/i-signin/log', { headers: { cookie } })
    ).json()) as { entries: Array<{ id: string }>; total: number }
    expect(page.entries.map((entry) => entry.id)).toEqual(['e-2', 'e-1'])
    expect(page.total).toBe(2)
  })

  it('answers nobody who is not signed in', async () => {
    const db = database()
    const request = instance(db)
    expect((await request('/api/workspace')).status).toBe(401)
  })

  it('answers nobody who is signed in without a membership', async () => {
    const db = database()
    const request = instance(db)
    const { cookie } = await signedIn(db, 'u-stranger', false)
    expect((await request('/api/workspace', { headers: { cookie } })).status).toBe(403)
  })

  it('lets an instance administrator read a workspace they are not on', async () => {
    const db = database()
    const request = instance(db)
    await db.run("INSERT INTO users (id, name, email) VALUES ('u-admin', 'Ada', 'ada@example.com')")
    await db.run("INSERT INTO instance_members (user_id, role) VALUES ('u-admin', 'admin')")
    // Deliberately no workspace_members row: repairing a team you do not belong to is the point.
    const { cookie } = { cookie: `fl_session=${(await issueSession(db, 'u-admin')).token}` }

    const response = await request('/api/workspace', { headers: { cookie } })
    expect(response.status).toBe(200)
  })
})

describe('writing the board design', () => {
  const board = (over: Partial<Board> = {}): Board => ({
    id: 'b-new',
    name: 'A new board',
    band: 'team',
    description: '',
    ...over,
  })
  const lane = (over: Partial<Lane> = {}): Lane => ({
    id: 'l-backlog',
    boardId: 'b-new',
    parentId: null,
    order: 0,
    name: 'Backlog',
    flowId: 'f-cards',
    stage: 'backlog',
    ...over,
  })
  const flow = (over: Partial<BoardFlow> = {}): BoardFlow => ({
    id: 'f-cards',
    boardId: 'b-new',
    kind: 'cards',
    name: 'Cards',
    order: 0,
    ...over,
  })

  async function designer(role: 'admin' | 'editor' | 'viewer' = 'admin', db = database()) {
    await writeWorkspace(db, { ...workspace, boards: [], flows: [], lanes: [], placements: [] }, 'workspace')
    const { cookie } = await signedIn(db)
    if (role !== 'admin') await db.run('UPDATE workspace_members SET role = ?1 WHERE user_id = ?2', [role, 'u-ada'])
    const request = instance(db)
    // The design the workspace was written with is its first: the next write says so.
    const rev = ((await (await request('/api/workspace', { headers: { cookie } })).json()) as { structureRev: number }).structureRev
    const put = (body: unknown, signed = true) =>
      request('/api/workspace/structure', {
        method: 'PUT',
        headers: { 'content-type': 'application/json', ...(signed ? { cookie } : {}) },
        body: JSON.stringify(body),
      })
    return { db, request, put, cookie, rev }
  }

  it('writes a board, its lanes and a placement as one design, and answers the new revision', async () => {
    const { db, put, request, cookie, rev } = await designer()
    await db.run(
      "INSERT INTO items (id, workspace_id, title, type_id, created_at) VALUES ('i-card', 'workspace', 'A card', 't-card', 0)",
    )

    const response = await put({
      rev,
      design: { boards: [board()], flows: [flow({ description: 'The cards flow.' })], lanes: [lane(), lane({ id: 'l-done', order: 1, name: 'Done', stage: 'done' })], placements: [{ id: 'p-1', boardId: 'b-new', itemId: 'i-card', laneId: 'l-backlog', rank: 0 }] },
    })
    expect(response.status).toBe(200)
    expect(((await response.json()) as { rev: number }).rev).toBe(rev + 1)

    // It is really there, and it reads back as a workspace.
    const body = (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace & { structureRev: number }
    expect(body.boards.map((b) => b.id)).toEqual(['b-new'])
    expect(body.lanes.map((l) => l.name)).toEqual(['Backlog', 'Done'])
    expect(body.placements.map((p) => p.itemId)).toEqual(['i-card'])
    // A workflow's optional line is part of the design, not a detail of a lane.
    expect(body.flows.find((f) => f.id === 'f-cards')?.description).toBe('The cards flow.')
    expect(body.structureRev).toBe(rev + 1)
  })

  it('refuses to change the band of a board that already exists, and writes nothing', async () => {
    const { put, request, cookie, rev } = await designer()
    const first = await put({ rev, design: { boards: [board()], flows: [flow()], lanes: [lane()], placements: [] } })
    expect(first.status).toBe(200)

    const changed = await put({
      rev: rev + 1,
      design: { boards: [board({ band: 'program' })], flows: [flow()], lanes: [lane()], placements: [] },
    })
    expect(changed.status).toBe(409)
    expect(await changed.json()).toMatchObject({ code: 'band_fixed', boardId: 'b-new', from: 'team', to: 'program' })

    // The refusal is whole: the board is still a team board and the design revision has not moved.
    const body = (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace & {
      structureRev: number
    }
    expect(body.boards.find((b) => b.id === 'b-new')?.band).toBe('team')
    expect(body.structureRev).toBe(rev + 1)
  })

  it('lets a new board choose any band', async () => {
    const { put, rev } = await designer()
    const response = await put({
      rev,
      design: {
        boards: [board(), board({ id: 'b-program', name: 'A programme', band: 'program' })],
        flows: [flow()],
        lanes: [lane()],
        placements: [],
      },
    })
    expect(response.status).toBe(200)
  })

  it('keeps two cards flows apart, and refuses a lane that names no flow it can place', async () => {
    const { put, request, cookie, rev } = await designer()
    const support = flow({ id: 'f-support', name: 'Support', order: 1 })
    const response = await put({
      rev,
      design: {
        boards: [board()],
        flows: [flow(), support],
        lanes: [
          lane(),
          lane({ id: 'l-done', order: 1, name: 'Done', stage: 'done' }),
          lane({ id: 'l-triage', parentId: null, name: 'Triage', flowId: 'f-support' }),
        ],
        placements: [],
      },
    })
    expect(response.status).toBe(200)

    const body = (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace & {
      structureRev: number
    }
    expect(body.flows.map((f) => `${f.name}:${f.kind}`)).toEqual(['Cards:cards', 'Support:cards'])
    expect(body.lanes.find((l) => l.id === 'l-triage')?.flowId).toBe('f-support')

    // A lane naming a flow that is not in the document is refused rather than guessed: dropping it
    // would take its cards with it, and inventing a tree would put work in a flow nobody named.
    const bad = await put({
      rev: rev + 1,
      design: { boards: [board()], flows: [flow()], lanes: [lane({ flowId: 'f-missing' })], placements: [] },
    })
    expect(bad.status).toBe(400)
  })

  it('refuses a write on a database that has not run the latest migration', async () => {
    const db = database()
    const { cookie } = await signedIn(db)
    // The floor is the newest migration: a database behind it cannot be read honestly.
    await db.run('DELETE FROM schema_migrations WHERE version = ?1', [REQUIRED_SCHEMA])
    const response = await instance(db)('/api/workspace/structure', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({ rev: 0, design: { boards: [], flows: [], lanes: [], placements: [] } }),
    })
    expect(response.status).toBe(503)
  })

  it('refuses a design based on a revision that has moved, and says which one is there', async () => {
    const { put, rev } = await designer()
    await put({ rev, design: { boards: [board()], flows: [flow()], lanes: [lane()], placements: [] } })

    const stale = await put({ rev, design: { boards: [board({ name: 'Renamed' })], flows: [flow()], lanes: [lane()], placements: [] } })
    expect(stale.status).toBe(409)
    expect(await stale.json()).toMatchObject({ rev: rev + 1 })
  })

  it('commits one of two designs sharing a revision, and rolls the loser back', async () => {
    const { put, request, cookie, rev } = await designer('admin', delayed(database()))
    const design = (name: string) => ({
      boards: [board({ name })],
      flows: [flow()],
      lanes: [lane()],
      placements: [],
    })
    const answers = await Promise.all([
      put({ rev, design: design('First') }),
      put({ rev, design: design('Second') }),
    ])
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409])
    const loser = answers.find((answer) => answer.status === 409)!
    expect(await loser.json()).toMatchObject({ rev: rev + 1 })

    const body = (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace & {
      structureRev: number
    }
    expect(body.structureRev).toBe(rev + 1)
    expect(body.boards.map((entry) => entry.name).sort()).toEqual(
      [answers[0].status === 200 ? 'First' : 'Second'].sort(),
    )
  })

  it('skips a placement whose card the server has not met yet, and keeps the rest', async () => {
    const { put, rev } = await designer()
    const response = await put({
      rev,
      design: {
        boards: [board()],
        flows: [flow()],
        lanes: [lane()],
        placements: [{ id: 'p-late', boardId: 'b-new', itemId: 'i-not-here', laneId: 'l-backlog', rank: 0 }],
      },
    })
    expect(response.status).toBe(200)
    expect(((await response.json()) as { skipped: number }).skipped).toBe(1)
  })

  it('is a designer’s write: a viewer is refused, and nobody signed in is nobody', async () => {
    const { put, rev } = await designer('viewer')
    expect((await put({ rev, design: { boards: [board()], lanes: [lane()], placements: [] } })).status).toBe(403)

    const anonymous = await designer()
    expect((await anonymous.put({ rev: anonymous.rev, design: {} }, false)).status).toBe(401)
  })

  it('refuses a body that is not a design, or one without the revision it began from', async () => {
    const { put, rev } = await designer()
    expect((await put({ design: { boards: [], lanes: [], placements: [] } })).status).toBe(400)
    expect((await put({ rev, design: 'boards' })).status).toBe(400)
  })
})

describe('writing one item', () => {
  const card = (over: Partial<Item> = {}): Item => ({
    id: 'i-card',
    title: 'A card',
    typeId: 't-card',
    createdAt: 1_700_000_000_000,
    ...over,
  })

  async function writer(db = database()) {
    const { cookie } = await signedIn(db)
    const request = instance(db)
    const patch = (id: string, body: unknown, signed = true) =>
      request(`/api/workspace/items/${id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', ...(signed ? { cookie } : {}) },
        body: JSON.stringify(body),
      })
    return { db, request, patch, cookie }
  }

  it('creates an item based on nothing, and keeps the server\'s revision', async () => {
    const { request, patch, cookie } = await writer()

    // A field the server does not know is not a field it stores.
    const response = await patch('i-card', { baseRev: 0, item: { ...card(), extra: 'not a field' } })
    expect(response.status).toBe(200)
    const answer = (await response.json()) as { item: Item }
    expect(answer.item.rev).toBe(1)
    expect((answer.item as unknown as Record<string, unknown>).extra).toBeUndefined()

    const body = (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace
    expect(body.items.map((entry) => entry.id)).toEqual(['i-card'])
  })

  it('stores the day a card is due, and never a value that is not a day', async () => {
    const { request, patch, cookie } = await writer()

    const created = await patch('i-card', { baseRev: 0, item: card({ dueDate: '2026-12-01' }) })
    expect(created.status).toBe(200)
    expect(((await created.json()) as { item: Item }).item.dueDate).toBe('2026-12-01')

    // It is a column, not a note in the log: the workspace document answers it.
    const body = (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace
    expect(body.items.find((item) => item.id === 'i-card')?.dueDate).toBe('2026-12-01')

    // The parser is the door, and a promise nobody can read is dropped rather than stored.
    const junk = await patch('i-card', { baseRev: 1, item: card({ dueDate: 'next friday' }) })
    expect(junk.status).toBe(200)
    expect(((await junk.json()) as { item: Item }).item.dueDate).toBeUndefined()

    // Setting one again, then leaving it off, clears it like any other optional field.
    await patch('i-card', { baseRev: 2, item: card({ dueDate: '2026-12-02' }) })
    const cleared = await patch('i-card', { baseRev: 3, item: card() })
    expect(cleared.status).toBe(200)
    expect(((await cleared.json()) as { item: Item }).item.dueDate).toBeUndefined()
  })

  it('refuses a changed target window that runs backwards', async () => {
    const { request, patch, cookie } = await writer()
    const created = await patch('i-card', {
      baseRev: 0,
      item: card({ targetStartDate: '2026-12-01', targetEndDate: '2026-12-15' }),
    })
    expect(created.status).toBe(200)
    const stored = (await created.json()) as { item: Item }
    expect(stored.item).toMatchObject({ targetStartDate: '2026-12-01', targetEndDate: '2026-12-15' })

    const reversed = await patch('i-card', {
      baseRev: stored.item.rev,
      item: { ...stored.item, targetStartDate: '2026-12-20' },
    })
    expect(reversed.status).toBe(422)
    expect(((await reversed.json()) as { error: string }).error).toContain('target start must be on or before target end')

    const body = (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace
    expect(body.items.find((item) => item.id === 'i-card')).toMatchObject({
      targetStartDate: '2026-12-01',
      targetEndDate: '2026-12-15',
    })
  })

  it('stores an external link, and keeps only an address a browser may follow', async () => {
    const { request, patch, cookie } = await writer()

    const first = await patch('i-card', {
      baseRev: 0,
      item: card({ externalLabel: 'ATLAS-12', externalUrl: 'https://jira.example.com/browse/ATLAS-12' }),
    })
    expect(first.status).toBe(200)
    expect(((await first.json()) as { item: Item }).item).toMatchObject({
      externalLabel: 'ATLAS-12',
      externalUrl: 'https://jira.example.com/browse/ATLAS-12',
    })

    const body = (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace
    expect(body.items.find((item) => item.id === 'i-card')?.externalUrl).toBe('https://jira.example.com/browse/ATLAS-12')

    // The parser is the door: an address a browser would execute is not kept, and a label that
    // belongs to nothing goes with it.
    const bad = await patch('i-card', {
      baseRev: 1,
      item: card({ externalLabel: 'Nope', externalUrl: 'javascript:alert(1)' }),
    })
    expect(bad.status).toBe(200)
    const stored = (await bad.json()) as { item: Item }
    expect(stored.item.externalUrl).toBeUndefined()
    expect(stored.item.externalLabel).toBeUndefined()
  })

  it('stores the people a note mentions, once each, and reads them back', async () => {
    const { request, patch, cookie } = await writer()
    const response = await patch('i-card', {
      baseRev: 0,
      item: card({
        log: [
          {
            id: 'l-note',
            at: 1_700_000_000_001,
            kind: 'noted',
            note: '@Ada can you look at this?',
            mentions: ['u-ada', 'u-ada'],
          },
        ],
      }),
    })
    expect(response.status).toBe(200)
    expect(((await response.json()) as { item: Item }).item.log?.[0]?.mentions).toEqual(['u-ada'])

    // The workspace document carries no history; the card's page does.
    const body = (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace
    expect(body.items[0].log).toBeUndefined()
    const page = (await (
      await request('/api/workspace/items/i-card/log', { headers: { cookie } })
    ).json()) as { entries: Array<{ mentions?: string[]; note?: string }> }
    expect(page.entries[0]?.mentions).toEqual(['u-ada'])
    expect(page.entries[0]?.note).toBe('@Ada can you look at this?')
  })

  it('reads the graph once on a card save, not the whole workspace twice', async () => {
    const base = database()
    const { cookie } = await signedIn(base)
    const { db, queries } = counted(base)
    const request = instance(db)
    const patch = (id: string, body: unknown) =>
      request(`/api/workspace/items/${id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', cookie },
        body: JSON.stringify(body),
      })

    // The first write creates the card; the second is the save this test measures.
    expect((await patch('i-card', { baseRev: 0, item: card() })).status).toBe(200)
    queries.length = 0
    const response = await patch('i-card', { baseRev: 1, item: card({ rev: 1, title: 'A renamed card' }) })
    expect(response.status).toBe(200)

    // A card save never reads the whole workspace: no settings, boards, flows, periods, objectives,
    // templates or people. Those are the tables only `readWorkspace` visits.
    for (const table of ['workspace', 'boards', 'flows', 'periods', 'objectives', 'key_results', 'board_templates', 'people']) {
      expect(queries.filter((sql) => new RegExp(`FROM ${table}\\b`).test(sql)), table).toEqual([])
    }
    // The graph itself is read once, before the write; the after graph is derived from it.
    expect(queries.filter((sql) => /FROM edges WHERE workspace_id/.test(sql))).toHaveLength(1)
  })

  it('writes a parent edge with the item, and removes it with null', async () => {
    const { db, patch } = await writer()
    // The initiative type is what makes a parent valid; the seeded workspace has only cards.
    await db.run("INSERT INTO issue_types (id, workspace_id, name, color) VALUES ('t-initiative', 'workspace', 'Initiative', '#8b5cf6')")

    expect(
      (await patch('i-parent', { baseRev: 0, item: card({ id: 'i-parent', title: 'Outcome', typeId: 't-initiative' }) })).status,
    ).toBe(200)
    expect((await patch('i-child', { baseRev: 0, item: card({ id: 'i-child', title: 'Child' }) })).status).toBe(200)

    // The parent travels with the item write: the edge is beside the item, so an ordinary edit
    // never touches it, and a hierarchy edit must say which one it means.
    expect(
      (await patch('i-child', { baseRev: 1, item: card({ id: 'i-child', title: 'Child', rev: 1 }), parentId: 'i-parent' })).status,
    ).toBe(200)
    const edges = () =>
      db.all<{ from_id: string }>("SELECT from_id FROM edges WHERE kind = 'decomposition' AND to_id = 'i-child'")
    expect(await edges()).toEqual([{ from_id: 'i-parent' }])

    // null detaches; one parent at most, so the old edge is replaced rather than added to.
    expect(
      (await patch('i-child', { baseRev: 2, item: card({ id: 'i-child', title: 'Child', rev: 2 }), parentId: null })).status,
    ).toBe(200)
    expect(await edges()).toEqual([])
  })

  it('refuses a parent that is not an initiative, and writes no edge', async () => {
    const { db, patch } = await writer()
    expect((await patch('i-parent', { baseRev: 0, item: card({ id: 'i-parent', title: 'A card' }) })).status).toBe(200)
    expect((await patch('i-child', { baseRev: 0, item: card({ id: 'i-child', title: 'Child' }) })).status).toBe(200)

    const refused = await patch('i-child', {
      baseRev: 1,
      item: card({ id: 'i-child', title: 'Child', rev: 1 }),
      parentId: 'i-parent',
    })
    expect(refused.status).toBe(422)
    expect(await db.all("SELECT 1 FROM edges WHERE to_id = 'i-child'")).toEqual([])
  })

  it('emits item events for an endpoint that subscribes to them', async () => {
    const { db, patch } = await writer()
    await db.run(
      `INSERT INTO webhook_endpoints (id, workspace_id, url, secret, event_types, active, created_at)
       VALUES ('w-1', 'workspace', 'https://receiver.example/events', 'secret', '[]', 1, ?1)`,
      [Date.now()],
    )
    await patch('i-card', { baseRev: 0, item: card() })
    await patch('i-card', { baseRev: 1, item: card({ rev: 1, blocked: true, blockedReason: 'Waiting on legal' }) })
    expect((await db.all<{ type: string }>('SELECT type FROM outbound_events')).map((row) => row.type).sort()).toEqual([
      'item.blocked',
      'item.created',
    ])
  })

  it('appends only the new history entries on a save', async () => {
    const { db, patch } = await writer()
    const created = { id: 'l-created', at: 1_700_000_000_001, kind: 'created' as const }
    const noted = { id: 'l-noted', at: 1_700_000_000_002, kind: 'noted' as const, note: 'A note' }

    expect((await patch('i-card', { baseRev: 0, item: card({ log: [created] }) })).status).toBe(200)
    const readLog = () => db.all<{ id: string }>('SELECT id FROM item_log WHERE item_id = ?1 ORDER BY at, id', ['i-card'])
    expect((await readLog()).map((row) => row.id)).toEqual(['l-created'])

    // The same history with a new title writes no log rows at all.
    expect((await patch('i-card', { baseRev: 1, item: card({ rev: 1, title: 'Renamed', log: [created] }) })).status).toBe(200)
    expect((await readLog()).map((row) => row.id)).toEqual(['l-created'])

    // One new entry writes one row, not a rewrite of the history.
    expect((await patch('i-card', { baseRev: 2, item: card({ rev: 2, title: 'Renamed', log: [created, noted] }) })).status).toBe(200)
    expect((await readLog()).map((row) => row.id)).toEqual(['l-created', 'l-noted'])
  })

  it('creates an item the server has never seen, whatever revision the browser based it on', async () => {
    const { patch } = await writer()
    // A workspace that has lived only in a browser arrives with revisions of its own; nothing here
    // has moved past anything, so the first write is a creation.
    const response = await patch('i-card', { baseRev: 7, item: card({ rev: 7 }) })
    expect(response.status).toBe(200)
    expect(((await response.json()) as { item: Item }).item.rev).toBe(8)
  })

  it('keeps the card in its cell when its own fields are written', async () => {
    const { request, patch, cookie } = await writer()
    // The card, then the design that places it: a placement needs an item the server has met.
    await patch('i-card', { baseRev: 0, item: card() })
    const design = await request('/api/workspace/structure', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({
        rev: 0,
        design: {
          boards: [{ id: 'b-1', name: 'Atlas', band: 'team', description: '' }],
          flows: [{ id: 'f-1', boardId: 'b-1', kind: 'cards', name: 'Cards', order: 0 }],
          lanes: [{ id: 'l-1', boardId: 'b-1', parentId: null, order: 0, name: 'Backlog', flowId: 'f-1', stage: 'backlog' }],
          placements: [{ id: 'p-1', boardId: 'b-1', itemId: 'i-card', laneId: 'l-1', rank: 0 }],
        },
      }),
    })
    expect(design.status).toBe(200)

    // Editing a card replaces its row; the card must not come off its board for that. This is the
    // cascade the regression is about: `placements.item_id` is `ON DELETE CASCADE`.
    expect((await patch('i-card', { baseRev: 1, item: card({ title: 'Renamed', rev: 1 }) })).status).toBe(200)
    const body = (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace
    expect(body.placements.map((p) => ({ id: p.id, laneId: p.laneId, itemId: p.itemId }))).toEqual([
      { id: 'p-1', laneId: 'l-1', itemId: 'i-card' },
    ])
  })

  it('updates an item with the revision it was based on', async () => {
    const { patch } = await writer()
    await patch('i-card', { baseRev: 0, item: card() })

    const response = await patch('i-card', { baseRev: 1, item: card({ title: 'Renamed', rev: 1 }) })
    expect(response.status).toBe(200)
    const answer = (await response.json()) as { item: Item }
    expect(answer.item.title).toBe('Renamed')
    expect(answer.item.rev).toBe(2)
  })

  it('refuses a write the workspace has moved past, and answers with what is there now', async () => {
    const { patch, request, cookie } = await writer()
    await patch('i-card', { baseRev: 0, item: card() })
    await patch('i-card', { baseRev: 1, item: card({ title: 'Theirs', rev: 1 }) })

    // A tab that still believes the card is at revision 1 tries to write over revision 2.
    const stale = await patch('i-card', { baseRev: 1, item: card({ title: 'Mine', rev: 1 }) })
    expect(stale.status).toBe(409)
    const answer = (await stale.json()) as { item: Item }
    expect(answer.item.title).toBe('Theirs')
    expect(answer.item.rev).toBe(2)

    // Refused is not applied: the stored card is still theirs.
    const body = (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace
    expect(body.items.find((entry) => entry.id === 'i-card')?.title).toBe('Theirs')
  })

  it('will not write without knowing what it was based on', async () => {
    const { patch } = await writer()
    expect((await patch('i-card', { item: card() })).status).toBe(400)
    expect((await patch('i-card', { baseRev: -1, item: card() })).status).toBe(400)
  })

  it('will not write a card to a path that names another card', async () => {
    const { patch } = await writer()
    expect((await patch('i-other', { baseRev: 0, item: card() })).status).toBe(400)
  })

  it('applies a retried change once, and answers the retry', async () => {
    const { patch, request, cookie } = await writer()
    await patch('i-card', { baseRev: 0, item: card() })

    const change = { baseRev: 1, item: card({ title: 'Once', rev: 1 }), key: 'change-1' }
    expect((await patch('i-card', change)).status).toBe(200)
    // The same key again is the same change: 200, not 409, and not applied a second time.
    expect((await patch('i-card', change)).status).toBe(200)

    const body = (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace
    const stored = body.items.find((entry) => entry.id === 'i-card')!
    expect(stored.rev).toBe(2)
    expect(stored.title).toBe('Once')
  })

  it('lands one of two identical keyed updates racing under one key, and adds no second revision', async () => {
    const { db, patch } = await writer(delayed(database()))
    const created = { id: 'l-created', at: 1_700_000_000_001, kind: 'created' as const }
    await patch('i-card', { baseRev: 0, item: card({ title: 'Initial', log: [created] }) })

    const change = {
      baseRev: 1,
      item: card({
        title: 'Once',
        rev: 1,
        log: [created, { id: 'l-edited', at: 1_700_000_000_002, kind: 'edited' as const }],
      }),
      key: 'same-key',
    }
    const answers = await Promise.all([patch('i-card', change), patch('i-card', change)])
    expect(answers.map((answer) => answer.status)).toEqual([200, 200])

    expect(await db.get("SELECT title, rev FROM items WHERE id = 'i-card'")).toEqual({ title: 'Once', rev: 2 })
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM changes WHERE item_id = 'i-card' AND rev = 2")).toEqual({
      n: 1,
    })
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM item_log WHERE item_id = 'i-card'")).toEqual({ n: 2 })
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM applied_writes WHERE key = 'same-key'")).toEqual({ n: 1 })
  })

  it('refuses a different payload under one key, concurrently and after the winner, changing nothing', async () => {
    const { db, patch } = await writer(delayed(database()))
    const created = { id: 'l-created', at: 1_700_000_000_001, kind: 'created' as const }
    await patch('i-card', { baseRev: 0, item: card({ title: 'Initial', log: [created] }) })

    const change = (title: string) => ({
      baseRev: 1,
      item: card({
        title,
        rev: 1,
        log: [created, { id: `l-${title}`, at: 1_700_000_000_002, kind: 'edited' as const }],
      }),
      key: 'different-key',
    })
    const answers = await Promise.all([patch('i-card', change('Left')), patch('i-card', change('Right'))])
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409])

    const stored = await db.get<{ title: string; rev: number }>("SELECT title, rev FROM items WHERE id = 'i-card'")
    expect(stored?.rev).toBe(2)
    expect(['Left', 'Right']).toContain(stored?.title)
    const winner = stored!.title
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM changes WHERE item_id = 'i-card' AND rev = 2")).toEqual({
      n: 1,
    })
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM item_log WHERE item_id = 'i-card'")).toEqual({ n: 2 })
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM applied_writes WHERE key = 'different-key'")).toEqual({
      n: 1,
    })

    // The winning payload replays without writing; the other stays refused and writes nothing.
    const replay = await patch('i-card', change(winner))
    expect(replay.status).toBe(200)
    expect(((await replay.json()) as { item: Item }).item.rev).toBe(2)
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM changes WHERE item_id = 'i-card' AND rev = 2")).toEqual({
      n: 1,
    })

    const loser = winner === 'Left' ? 'Right' : 'Left'
    const refused = await patch('i-card', change(loser))
    expect(refused.status).toBe(409)
    expect(((await refused.json()) as { error: string }).error).toContain('idempotency key')
    expect(await db.get("SELECT title, rev FROM items WHERE id = 'i-card'")).toEqual(stored)
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM item_log WHERE item_id = 'i-card'")).toEqual({ n: 2 })
  })

  it('attributes ordinary writes to the caller, and keeps creation metadata on edits', async () => {
    const { db, patch } = await writer()
    const created = await patch('i-card', {
      baseRev: 0,
      item: card({
        title: 'Made',
        createdAt: 111,
        createdById: 'u-other',
        criteriaChecks: [{ criterionId: 'k1', at: 11, by: 'u-other' }],
        log: [
          { id: 'l-created', at: 12, kind: 'created', by: 'u-other', via: 'Forged Bot' },
          { id: 'l-note', at: 13, kind: 'noted', note: 'Written', by: 'u-other', via: 'Forged Bot', mentions: ['u-other'] },
        ],
      }),
    })
    expect(created.status).toBe(200)
    const made = ((await created.json()) as { item: Item }).item
    expect(made).toMatchObject({ createdById: 'u-ada', createdAt: 111 })
    expect(made.criteriaChecks).toEqual([{ criterionId: 'k1', at: 11, by: 'u-ada' }])
    expect(made.log).toEqual([
      { id: 'l-created', at: 12, kind: 'created', by: 'u-ada' },
      { id: 'l-note', at: 13, kind: 'noted', note: 'Written', by: 'u-ada' },
    ])

    const edited = await patch('i-card', {
      baseRev: 1,
      item: card({
        rev: 1,
        title: 'Edited',
        createdAt: 999,
        createdById: 'u-someone-else',
        criteriaChecks: [
          { criterionId: 'k1', at: 11, by: 'u-someone-else' },
          { criterionId: 'k2', at: 14, by: 'u-someone-else' },
        ],
        log: [
          { id: 'l-created', at: 12, kind: 'created', by: 'u-other' },
          { id: 'l-note', at: 13, kind: 'noted', note: 'Written', by: 'u-ada' },
          { id: 'l-note2', at: 15, kind: 'noted', note: 'Second', by: 'u-someone-else', via: 'Fake Bot', mentions: ['u-other'] },
        ],
      }),
    })
    expect(edited.status).toBe(200)
    const changed = ((await edited.json()) as { item: Item }).item
    expect(changed).toMatchObject({ createdById: 'u-ada', createdAt: 111 })
    expect(changed.criteriaChecks).toEqual([
      { criterionId: 'k1', at: 11, by: 'u-ada' },
      { criterionId: 'k2', at: 14, by: 'u-ada' },
    ])
    expect(changed.log).toEqual([
      { id: 'l-created', at: 12, kind: 'created', by: 'u-ada' },
      { id: 'l-note', at: 13, kind: 'noted', note: 'Written', by: 'u-ada' },
      { id: 'l-note2', at: 15, kind: 'noted', note: 'Second', by: 'u-ada' },
    ])
    expect(await db.get("SELECT created_by_id, created_at FROM items WHERE id = 'i-card'")).toEqual({
      created_by_id: 'u-ada',
      created_at: 111,
    })
    expect(await db.get("SELECT by_user, via, mentions FROM item_log WHERE item_id = 'i-card' AND id = 'l-note2'")).toEqual({
      by_user: 'u-ada',
      via: null,
      mentions: null,
    })
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM outbound_events WHERE type = 'item.noted' AND actor_id = 'u-ada'")).toEqual({
      n: 1,
    })
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM outbound_events WHERE type = 'item.noted'")).toEqual({
      n: 1,
    })
  })

  it('refuses rewriting stored history, and keeps the original words and author', async () => {
    const { db, patch } = await writer()
    await patch('i-card', {
      baseRev: 0,
      item: card({
        log: [
          { id: 'l-created', at: 1, kind: 'created' },
          { id: 'l-note', at: 2, kind: 'noted', note: 'Original' },
        ],
      }),
    })
    const rewrite = await patch('i-card', {
      baseRev: 1,
      item: card({ rev: 1, title: 'Edited', log: [{ id: 'l-note', at: 2, kind: 'noted', note: 'Rewritten' }] }),
    })
    expect(rewrite.status).toBe(409)
    expect(await db.get("SELECT title, rev FROM items WHERE id = 'i-card'")).toEqual({ title: 'A card', rev: 1 })
    expect(await db.get("SELECT note, by_user FROM item_log WHERE item_id = 'i-card' AND id = 'l-note'")).toEqual({
      note: 'Original',
      by_user: 'u-ada',
    })
  })

  it('refuses a history event the edit did not perform, and emits no move', async () => {
    const { db, patch } = await writer()
    await patch('i-card', { baseRev: 0, item: card({ log: [{ id: 'l-created', at: 1, kind: 'created' }] }) })
    const fake = await patch('i-card', {
      baseRev: 1,
      item: card({
        rev: 1,
        title: 'Edited',
        log: [
          { id: 'l-created', at: 1, kind: 'created' },
          { id: 'l-move', at: 2, kind: 'moved', fromStage: 'backlog', toStage: 'done', toLaneId: 'l-done', boardId: 'b-1' },
        ],
      }),
    })
    expect(fake.status).toBe(422)
    expect(await db.get("SELECT title, rev FROM items WHERE id = 'i-card'")).toEqual({ title: 'A card', rev: 1 })
    expect(await db.all("SELECT id FROM item_log WHERE item_id = 'i-card' ORDER BY at, id")).toEqual([{ id: 'l-created' }])
    expect(await db.all("SELECT id FROM outbound_events WHERE type = 'item.moved'")).toEqual([])

    const fakeCreated = await patch('i-card', {
      baseRev: 1,
      item: card({
        rev: 1,
        title: 'Edited',
        log: [
          { id: 'l-created', at: 1, kind: 'created' },
          { id: 'l-created-2', at: 2, kind: 'created' },
        ],
      }),
    })
    expect(fakeCreated.status).toBe(422)
  })

  it('will not write without a session', async () => {
    const { patch } = await writer()
    expect((await patch('i-card', { baseRev: 0, item: card() }, false)).status).toBe(401)
  })

  it('commits one of two item edits sharing a base revision, and keeps one history entry', async () => {
    const { db, patch } = await writer(delayed(database()))
    const firstItem = card({
      title: 'First',
      log: [{ id: 'l-first', at: 1_700_000_000_001, kind: 'created' }],
    })
    const secondItem = card({
      title: 'Second',
      log: [{ id: 'l-second', at: 1_700_000_000_001, kind: 'created' }],
    })
    const answers = await Promise.all([
      patch('i-card', { baseRev: 0, item: firstItem }),
      patch('i-card', { baseRev: 0, item: secondItem }),
    ])
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409])
    const stored = await db.get<{ title: string; rev: number }>("SELECT title, rev FROM items WHERE id = 'i-card'")
    expect(stored).toMatchObject({ rev: 1 })
    expect(['First', 'Second']).toContain(stored?.title)
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM changes WHERE item_id = 'i-card'")).toEqual({ n: 1 })
    expect(await db.all<{ id: string }>("SELECT id FROM item_log WHERE item_id = 'i-card'")).toEqual([
      { id: stored?.title === 'First' ? 'l-first' : 'l-second' },
    ])
  })

  it('rolls back an item and its old parent edge when the new edge cannot be written', async () => {
    const base = database()
    const { patch } = await writer(base)
    expect((await patch('i-card', { baseRev: 0, item: card({ title: 'Original' }) })).status).toBe(200)
    await base.run(
      "INSERT INTO edges (id, kind, from_id, to_id, workspace_id) VALUES ('e-old', 'decomposition', 'i-old', 'i-card', 'workspace')",
    )
    const faulty: Database = {
      ...base,
      batch: (statements) =>
        base.batch(
          statements.map((statement) =>
            statement.sql.startsWith('INSERT INTO edges')
              ? { sql: 'SELECT * FROM table_that_does_not_exist', params: [] }
              : statement,
          ),
        ),
    }
    const next: Item = {
      id: 'i-card',
      title: 'Changed',
      typeId: 't-card',
      createdAt: 1_700_000_000_000,
      rev: 2,
    }
    await expect(
      writeItemAndPlacements(faulty, next, [], 'workspace', { baseRev: 1, parentId: 'i-new-parent' }),
    ).rejects.toThrow(/no such table/)
    expect(await base.get("SELECT title, rev FROM items WHERE id = 'i-card'")).toEqual({ title: 'Original', rev: 1 })
    expect(await base.all("SELECT id, from_id FROM edges WHERE to_id = 'i-card'")).toEqual([
      { id: 'e-old', from_id: 'i-old' },
    ])
  })
})

describe('the change feed', () => {
  const card = (over: Partial<Item> = {}): Item => ({
    id: 'i-card',
    title: 'A card',
    typeId: 't-card',
    createdAt: 1_700_000_000_000,
    ...over,
  })

  async function feed() {
    const db = database()
    const { cookie } = await signedIn(db)
    const request = instance(db)
    return {
      request,
      cookie,
      write: (id: string, baseRev: number, item: Item) =>
        request(`/api/workspace/items/${id}`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json', cookie },
          body: JSON.stringify({ baseRev, item: { ...item, id } }),
        }),
    }
  }

  it('answers what changed after a cursor, with the cards themselves', async () => {
    const { request, cookie, write } = await feed()
    await write('i-card', 0, card({ title: 'First' }))
    await write('i-card', 1, card({ title: 'Second', rev: 1 }))
    await write('i-other', 0, card({ title: 'Another' }))

    const answer = await request('/api/workspace/changes?since=0', { headers: { cookie } })
    const body = (await answer.json()) as { changes: Array<{ id: number; item: Item }>; cursor: number }
    // The card written twice is one change, at the revision it is now; the second card is its own.
    expect(body.changes.map((change) => change.item.title)).toEqual(['Second', 'Another'])
    expect(body.cursor).toBe(3)

    const later = await request(`/api/workspace/changes?since=${body.cursor}`, { headers: { cookie } })
    expect(((await later.json()) as { changes: unknown[] }).changes).toEqual([])
  })

  it('pages rather than answering everything at once', async () => {
    const { request, cookie, write } = await feed()
    for (let index = 0; index < 60; index++) {
      await write(`i-${index}`, 0, card({ title: `Card ${index}` }))
    }

    const first = await request('/api/workspace/changes?since=0', { headers: { cookie } })
    const body = (await first.json()) as { changes: unknown[]; cursor: number }
    expect(body.changes).toHaveLength(50)
    expect(body.cursor).toBe(50)
  })

  it('does not rewrite the roster on repeated polls, and syncs a real profile change once', async () => {
    const base = database()
    const { cookie } = await signedIn(base)
    const rosterWrites: string[] = []
    const rosterSql = /\b(?:INSERT\s+INTO|UPDATE)\s+people\b/i
    const db: Database = {
      ...base,
      run: async (sql, params) => {
        if (rosterSql.test(sql)) rosterWrites.push(sql)
        return base.run(sql, params)
      },
      batch: async (statements) => {
        for (const statement of statements) if (rosterSql.test(statement.sql)) rosterWrites.push(statement.sql)
        return base.batch(statements)
      },
    }
    const request = instance(db)
    const poll = () => request('/api/workspace/changes?since=0', { headers: { cookie } })

    // The first read creates the member's missing roster row; identical polls after it write nothing.
    expect((await poll()).status).toBe(200)
    expect(rosterWrites).toHaveLength(1)
    rosterWrites.length = 0
    for (let index = 0; index < 3; index++) expect((await poll()).status).toBe(200)
    expect(rosterWrites).toEqual([])

    // A real name change reaches the roster on the next read, once, and later polls stay quiet.
    await base.run("UPDATE users SET name = 'Ada Lovelace' WHERE id = 'u-ada'")
    expect((await poll()).status).toBe(200)
    expect(rosterWrites).toHaveLength(1)
    expect(await base.get("SELECT name FROM people WHERE id = 'u-ada'")).toEqual({ name: 'Ada Lovelace' })
    rosterWrites.length = 0
    expect((await poll()).status).toBe(200)
    expect(rosterWrites).toEqual([])
  })

  it('is behind the session', async () => {
    const { request } = await feed()
    expect((await request('/api/workspace/changes')).status).toBe(401)
  })
})

describe('importing a workspace', () => {
  const slice = {
    boards: [{ id: 'b-new', name: 'Team Atlas', band: 'team', description: 'Brought from the browser.' }],
    flows: [{ id: 'f-new', boardId: 'b-new', kind: 'cards', name: 'Cards', order: 0 }],
    lanes: [
      { id: 'l-new', boardId: 'b-new', parentId: null, order: 0, name: 'Backlog', flowId: 'f-new', stage: 'backlog' },
    ],
    items: [{ id: 'i-new', title: 'A card from the browser', typeId: 't-card', createdAt: 1_700_000_000_000, rev: 4 }],
    users: [{ id: 'u-new', name: 'Ada' }],
    issueTypes: [{ id: 't-card', name: 'Card', color: '#3b82f6' }],
    edges: [],
    links: [],
    objectives: [],
    periods: [],
    keyResults: [],
    boardTemplates: [],
    placements: [{ id: 'p-new', boardId: 'b-new', itemId: 'i-new', laneId: 'l-new' }],
    savedFilters: [],
    collapsedLanes: {},
    boardId: 'b-new',
  }

  async function importer() {
    const db = database()
    const { cookie } = await signedIn(db)
    const request = instance(db)
    return {
      db,
      cookie,
      import: (body: unknown, signed = true) =>
        request('/api/workspace/import', {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...(signed ? { cookie } : {}) },
          body: JSON.stringify(body),
        }),
      read: () => request('/api/workspace', { headers: { cookie } }),
    }
  }

  it('takes the whole workspace, and hands it back', async () => {
    const { import: send, read } = await importer()
    expect((await send(slice)).status).toBe(200)

    const body = (await (await read()).json()) as Workspace
    expect(body.boards.map((board) => board.id)).toEqual(['b-new'])
    expect(body.items.map((item) => item.title)).toEqual(['A card from the browser'])
    // The revision comes across too: R2 says every entity and every log, including rev.
    expect(body.items[0].rev).toBe(4)
    // The file's people, and the account that read it: a member of a workspace is one of its people,
    // which is what an assignee and an author point at.
    expect(body.users.map((person) => person.id)).toContain('u-ada')
    expect(body.users.length).toBeGreaterThanOrEqual(1)
    expect(body.placements).toHaveLength(1)
  })

  it('keeps historical authorship from the administrator’s import', async () => {
    const { db, import: send, read } = await importer()
    const historic = {
      ...slice,
      items: [
        {
          id: 'i-hist',
          title: 'From before',
          typeId: 't-card',
          createdAt: 123,
          createdById: 'u-old',
          criteriaChecks: [{ criterionId: 'k1', at: 5, by: 'u-old' }],
          log: [
            { id: 'l-old', at: 4, kind: 'created', by: 'u-old', via: 'Old Agent' },
            { id: 'l-old-note', at: 6, kind: 'noted', note: 'Old words', by: 'u-old', via: 'Old Agent' },
          ],
        },
      ],
      placements: [{ id: 'p-hist', boardId: 'b-new', itemId: 'i-hist', laneId: 'l-new' }],
    }
    expect((await send(historic)).status).toBe(200)
    const body = (await (await read()).json()) as Workspace
    const stored = body.items.find((item) => item.id === 'i-hist')
    expect(stored).toMatchObject({
      createdById: 'u-old',
      createdAt: 123,
      criteriaChecks: [{ criterionId: 'k1', at: 5, by: 'u-old' }],
    })
    expect(await db.get("SELECT by_user, via, note FROM item_log WHERE item_id = 'i-hist' AND id = 'l-old-note'")).toEqual({
      by_user: 'u-old',
      via: 'Old Agent',
      note: 'Old words',
    })
  })

  it('will not replace a workspace that already has a board', async () => {
    const { import: send } = await importer()
    await send(slice)

    const again = await send({ ...slice, boards: [{ ...slice.boards[0], id: 'b-other', name: 'Other' }] })
    expect(again.status).toBe(409)
  })

  it('refuses what is not a workspace', async () => {
    const { import: send } = await importer()
    expect((await send({ boards: [] })).status).toBe(400)
    expect((await send({ boards: 'not a list' })).status).toBe(400)
    expect((await send(null)).status).toBe(400)
  })

  it('is behind the session', async () => {
    const { import: send } = await importer()
    expect((await send(slice, false)).status).toBe(401)
  })
})

describe('the lease on a card', () => {
  const card = (over: Partial<Item> = {}): Item => ({
    id: 'i-card',
    title: 'A card',
    typeId: 't-card',
    createdAt: 1_700_000_000_000,
    ...over,
  })

  async function holder() {
    const db = database()
    const { cookie } = await signedIn(db)
    const request = instance(db)
    const as = (tab: string, path: string, init: RequestInit = {}) =>
      request(path, { ...init, headers: { ...init.headers, cookie, 'x-kanbantoolkit-tab': tab } })
    return { db, request, as }
  }

  it('is won by one session and refused to the other, with the holder named', async () => {
    const { as } = await holder()
    await as('tab-a', '/api/workspace/items/i-card', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ baseRev: 0, item: card() }),
    })

    expect((await as('tab-a', '/api/workspace/items/i-card/lock', { method: 'POST' })).status).toBe(200)

    const second = await as('tab-b', '/api/workspace/items/i-card/lock', { method: 'POST' })
    expect(second.status).toBe(423)
    const body = (await second.json()) as { holder: { holderName: string; sessionId: string } }
    expect(body.holder.holderName).toBe('Ada')
    expect(body.holder.sessionId).toBe('tab-a')
  })

  it('refuses a content change from anyone but the holder, and never a move', async () => {
    const { as } = await holder()
    await as('tab-a', '/api/workspace/items/i-card', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ baseRev: 0, item: card() }),
    })
    await as('tab-a', '/api/workspace/items/i-card/lock', { method: 'POST' })

    const theirs = await as('tab-b', '/api/workspace/items/i-card', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ baseRev: 1, item: card({ title: 'Mine', rev: 1 }) }),
    })
    expect(theirs.status).toBe(423)
    expect(((await theirs.json()) as { holder: { sessionId: string } }).holder.sessionId).toBe('tab-a')

    // The holder is not refused.
    const mine = await as('tab-a', '/api/workspace/items/i-card', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ baseRev: 1, item: card({ title: 'Ours', rev: 1 }) }),
    })
    expect(mine.status).toBe(200)
  })

  it('lets go, and refuses a heartbeat that has nothing to renew', async () => {
    const { as } = await holder()
    await as('tab-a', '/api/workspace/items/i-card', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ baseRev: 0, item: card() }),
    })
    await as('tab-a', '/api/workspace/items/i-card/lock', { method: 'POST' })

    expect((await as('tab-a', '/api/workspace/items/i-card/heartbeat', { method: 'POST' })).status).toBe(200)
    expect((await as('tab-a', '/api/workspace/items/i-card/lock', { method: 'DELETE' })).status).toBe(204)

    const lapsed = await as('tab-a', '/api/workspace/items/i-card/heartbeat', { method: 'POST' })
    expect(lapsed.status).toBe(409)
    expect((await as('tab-b', '/api/workspace/items/i-card/lock', { method: 'POST' })).status).toBe(200)
  })

  it('can be taken over once it has lapsed, and never before', async () => {
    const { db } = await holder()
    const holderA = { userId: 'u-a', sessionId: 'tab-a', name: 'Ada' }
    const holderB = { userId: 'u-b', sessionId: 'tab-b', name: 'Grace' }
    const start = new Date('2026-10-22T10:00:00.000Z')

    expect((await acquire(db, 'i-card', holderA, start)).sessionId).toBe('tab-a')

    // Half a lease later: still hers.
    const early = new Date(start.getTime() + LEASE_MS / 2)
    expect((await acquire(db, 'i-card', holderB, early)).sessionId).toBe('tab-a')

    // Past the lease: whoever touches it next takes it, with no steal button.
    const late = new Date(start.getTime() + LEASE_MS + 1)
    expect((await acquire(db, 'i-card', holderB, late)).sessionId).toBe('tab-b')

    await release(db, 'i-card', 'tab-b')
    expect(await lockOf(db, 'i-card')).toBeUndefined()
  })

  it('is visible to everyone on the same poll as the changes', async () => {
    const { as } = await holder()
    await as('tab-a', '/api/workspace/items/i-card', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ baseRev: 0, item: card() }),
    })
    await as('tab-a', '/api/workspace/items/i-card/lock', { method: 'POST' })

    const answer = await as('tab-b', '/api/workspace/changes?since=0')
    const body = (await answer.json()) as { locks: Array<{ itemId: string; holderName: string }> }
    expect(body.locks.map((lock) => lock.itemId)).toContain('i-card')
    expect(body.locks[0].holderName).toBe('Ada')
  })

  it('rings the live channel when the pen is taken and handed back, and not on a refusal', async () => {
    const db = database()
    const { cookie } = await signedIn(db)
    const nudges: string[] = []
    const app = createApp({
      database: () => db,
      clientIp: () => '203.0.113.7',
      live: {
        publish: (_env, workspaceId) => {
          nudges.push(workspaceId)
        },
      },
    })
    const as = (tab: string, path: string, init: RequestInit = {}) =>
      app.request(path, { ...init, headers: { ...init.headers, cookie, 'x-kanbantoolkit-tab': tab } }, {})

    await as('tab-a', '/api/workspace/items/i-card', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ baseRev: 0, item: card() }),
    })
    // The card's creation rang the bell; the lease is what this test is counting.
    const afterCreate = nudges.length

    // A socket client reads the feed only when it is nudged, so the lease rides the doorbell too:
    // without this the card's "somebody has it open" mark would wait for the next edit.
    expect((await as('tab-a', '/api/workspace/items/i-card/lock', { method: 'POST' })).status).toBe(200)
    expect(nudges).toHaveLength(afterCreate + 1)

    // A refusal changes no state, so it is not news.
    expect((await as('tab-b', '/api/workspace/items/i-card/lock', { method: 'POST' })).status).toBe(423)
    expect(nudges).toHaveLength(afterCreate + 1)

    expect((await as('tab-a', '/api/workspace/items/i-card/lock', { method: 'DELETE' })).status).toBe(204)
    expect(nudges).toHaveLength(afterCreate + 2)
  })
})

describe('what a role may do, at the door', () => {
  const card = (over: Partial<Item> = {}): Item => ({
    id: 'i-card',
    title: 'A card',
    typeId: 't-card',
    createdAt: 1_700_000_000_000,
    ...over,
  })

  /** A signed-in caller with a given role on each axis. */
  async function caller(db: Database, id: string, role: 'viewer' | 'editor' | 'admin', instance: 'admin' | 'member' = 'member') {
    await db.run('INSERT OR IGNORE INTO users (id, name, email) VALUES (?1, ?2, ?3)', [id, id, `${id}@example.com`])
    await db.run('INSERT OR IGNORE INTO instance_members (user_id, role) VALUES (?1, ?2)', [id, instance])
    await db.run("INSERT OR IGNORE INTO workspace_members (workspace_id, user_id, role) VALUES ('workspace', ?1, ?2)", [id, role])
    const session = await issueSession(db, id)
    return { id, cookie: `fl_session=${session.token}` }
  }

  const write = (request: ReturnType<typeof instance>, cookie: string, title: string, baseRev: number) =>
    request('/api/workspace/items/i-card', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({ baseRev, item: card({ title }) }),
    })

  it('refuses a viewer a write, and changes nothing', async () => {
    const db = database()
    const request = instance(db)
    const admin = await caller(db, 'u-admin', 'admin')
    const viewer = await caller(db, 'u-view', 'viewer')
    await write(request, admin.cookie, 'A card', 0)

    expect((await write(request, viewer.cookie, 'Mine', 1)).status).toBe(403)

    const body = (await (await request('/api/workspace', { headers: { cookie: admin.cookie } })).json()) as Workspace
    expect(body.items[0].title).toBe('A card')
  })

  it('takes a viewer’s note when the log they send is only what they know', async () => {
    const db = database()
    const request = instance(db)
    const admin = await caller(db, 'u-admin', 'admin')
    const viewer = await caller(db, 'u-view', 'viewer')
    await write(request, admin.cookie, 'A card', 0)

    // The client no longer holds the server's history: it sends the entry it wrote, not a prefix.
    const note = { id: 'l-viewer-note', at: 1_700_000_000_002, kind: 'noted' as const, note: 'From the viewer', by: viewer.id }
    const comment = await request('/api/workspace/items/i-card', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie: viewer.cookie },
      body: JSON.stringify({ baseRev: 1, item: card({ log: [note] }) }),
    })
    expect(comment.status).toBe(200)

    const page = (await (
      await request('/api/workspace/items/i-card/log', { headers: { cookie: admin.cookie } })
    ).json()) as { entries: Array<{ id: string; note?: string }>; total: number }
    expect(page.entries.map((entry) => entry.id)).toEqual(['l-viewer-note'])
    expect(page.entries[0].note).toBe('From the viewer')
    expect(page.total).toBe(1)
  })

  it('refuses a viewer a log entry that is not a note, or one that rewrites history', async () => {
    const db = database()
    const request = instance(db)
    const admin = await caller(db, 'u-admin', 'admin')
    const viewer = await caller(db, 'u-view', 'viewer')
    const noted = { id: 'l-admin-note', at: 1_700_000_000_001, kind: 'noted' as const, note: 'As written', by: admin.id }
    await request('/api/workspace/items/i-card', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie: admin.cookie },
      body: JSON.stringify({ baseRev: 0, item: card({ log: [noted] }) }),
    })

    const patch = (log: unknown[]) =>
      request('/api/workspace/items/i-card', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', cookie: viewer.cookie },
        body: JSON.stringify({ baseRev: 1, item: card({ log: log as never }) }),
      })

    // A moved entry is a change to the work, not a comment.
    expect((await patch([{ id: 'l-fake', at: 1_700_000_000_002, kind: 'moved', toStage: 'done' }])).status).toBe(403)
    // An entry the server already holds is not the viewer's to rewrite.
    expect((await patch([{ ...noted, note: 'Rewritten' }])).status).toBe(403)
    // And a viewer who sends no log has not left a comment.
    expect((await patch([])).status).toBe(403)

    const page = (await (
      await request('/api/workspace/items/i-card/log', { headers: { cookie: admin.cookie } })
    ).json()) as { entries: Array<{ id: string; note?: string }> }
    expect(page.entries.map((entry) => [entry.id, entry.note])).toEqual([['l-admin-note', 'As written']])
  })

  it('lets an editor change the work and refuses them the workspace', async () => {
    const db = database()
    const request = instance(db)
    const editor = await caller(db, 'u-edit', 'editor')
    await write(request, editor.cookie, 'A card', 0)

    expect((await write(request, editor.cookie, 'Renamed', 1)).status).toBe(200)
    // Importing a whole workspace is the administrator's, not the editor's.
    const imported = await request('/api/workspace/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: editor.cookie },
      body: JSON.stringify({ boards: [{ id: 'b-x', name: 'X', band: 'team', description: '' }] }),
    })
    expect(imported.status).toBe(403)
  })

  it('takes a demotion on the very next request, with no sign-out', async () => {
    const db = database()
    const request = instance(db)
    const admin = await caller(db, 'u-demote', 'admin')
    await write(request, admin.cookie, 'A card', 0)
    expect((await write(request, admin.cookie, 'Still mine', 1)).status).toBe(200)

    await db.run("UPDATE workspace_members SET role = 'viewer' WHERE user_id = 'u-demote'")

    // The cookie is the same one; the role is read again, on this request.
    expect((await write(request, admin.cookie, 'Not any more', 2)).status).toBe(403)
  })

  it('gives a removed member nothing to see, rather than a refusal that confirms it', async () => {
    const db = database()
    const request = instance(db)
    const member = await caller(db, 'u-removed', 'editor')
    expect((await request('/api/workspace', { headers: { cookie: member.cookie } })).status).toBe(200)

    await db.run("DELETE FROM workspace_members WHERE user_id = 'u-removed'")

    // Not 403: a workspace you are not in is one that is not there for you.
    expect((await request('/api/workspace', { headers: { cookie: member.cookie } })).status).toBe(404)
  })

  it('lets an instance administrator write to a workspace they are not a member of', async () => {
    const db = database()
    const request = instance(db)
    await db.run("INSERT INTO users (id, name, email) VALUES ('u-root', 'Root', 'root@example.com')")
    await db.run("INSERT INTO instance_members (user_id, role) VALUES ('u-root', 'admin')")
    const session = await issueSession(db, 'u-root')

    expect((await write(request, `fl_session=${session.token}`, 'Repaired', 0)).status).toBe(200)
  })
})

/**
 * The workspace's words, as one document.
 *
 * Types, templates, objectives and key results are whole-list edits, so they travel together under a
 * revision of their own — apart from the design's, because a lane moving and a type being renamed are
 * unrelated acts and one counter would refuse the second for no reason.
 */
describe('writing the workspace vocabulary', () => {
  /** A document the server accepts: it keeps the app's built-in labels, and its key results point home. */
  const vocabulary = () => ({
    issueTypes: [
      { id: 't-none', name: 'None', color: '#64748b' },
      { id: 't-card', name: 'Card', color: '#3b82f6' },
      { id: 't-init', name: 'Initiative', color: '#7c3aed' },
    ],
    boardTemplates: [
      {
        id: 'bt-team',
        name: 'A team board',
        band: 'team' as const,
        flows: [{ key: 'f-cards', kind: 'cards' as const, name: 'Cards', order: 0 }],
        lanes: [{ key: 'l-backlog', flowKey: 'f-cards', parentKey: null, order: 0, name: 'Backlog', stage: 'backlog' as const }],
        initiativeCategories: [{ id: 'c-bet', name: 'Bet', color: '#0ea5e9', icon: 'rocket' }],
      },
    ] as BoardTemplate[],
    boardCategories: [{ id: 'general', name: 'General' }],
    periods: [{ id: 'p-q1', name: '2026-Q1', start: '2026-01-01', end: '2026-03-31' }],
    objectives: [{ id: 'o-1', title: 'Sign in without a password', description: 'A passwordless door.', periodId: 'p-q1', order: 0 }],
    keyResults: [{ id: 'k-1', objectiveId: 'o-1', title: 'Every member can sign in' }],
  })

  async function writer(role: 'admin' | 'editor' | 'viewer' = 'admin', db = database()) {
    // Boards and placements are the design's business; only the words are written here.
    await writeWorkspace(db, { ...workspace, boards: [], flows: [], lanes: [], placements: [] }, 'workspace')
    const { cookie } = await signedIn(db)
    if (role !== 'admin') await db.run('UPDATE workspace_members SET role = ?1 WHERE user_id = ?2', [role, 'u-ada'])
    const request = instance(db)
    const read = async () =>
      (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace & {
        structureRev: number
        vocabularyRev: number
      }
    const rev = (await read()).vocabularyRev
    const put = (body: unknown, signed = true) =>
      request('/api/workspace/vocabulary', {
        method: 'PUT',
        headers: { 'content-type': 'application/json', ...(signed ? { cookie } : {}) },
        body: JSON.stringify(body),
      })
    return { db, request, put, read, cookie, rev }
  }

  it('writes the words as one document, and answers the new revision', async () => {
    const { put, read, rev } = await writer()
    const document = vocabulary()

    const response = await put({ rev, ...document })
    expect(response.status).toBe(200)
    expect(((await response.json()) as { rev: number }).rev).toBe(rev + 1)

    const body = await read()
    expect(body.vocabularyRev).toBe(rev + 1)
    expect(Object.fromEntries(body.issueTypes.map((t) => [t.id, t.name]))).toEqual({
      't-none': 'None',
      't-card': 'Card',
      't-init': 'Initiative',
    })
    expect(body.objectives).toEqual(document.objectives)
    expect(body.keyResults).toEqual(document.keyResults)
    expect(body.boardTemplates).toEqual(document.boardTemplates)
    // The auto-archive age is the product's constant, not a word a workspace writes.
    expect(body).not.toHaveProperty('autoArchiveDays')

    // The design's revision is not touched by a vocabulary write: the two documents are separate.
    expect(body.structureRev).toBe(1)
  })

  it('accepts the two flows a board has, including a program with no cards', async () => {
    const { put, read, rev } = await writer()
    const document = vocabulary()
    // A program arranges its initiatives flow and makes no cards, so that is its design.
    document.boardTemplates.push({
      id: 'bt-program',
      name: 'A program board',
      band: 'program' as const,
      flows: [{ key: 'f-initiatives', kind: 'initiatives' as const, name: 'Initiatives', order: 0 }],
      lanes: [
        { key: 'l-init-backlog', flowKey: 'f-initiatives', parentKey: null, order: 0, name: 'Backlog', stage: 'backlog' as const },
        { key: 'l-init-proposed', flowKey: 'f-initiatives', parentKey: 'l-init-backlog', order: 0, name: 'Proposed' },
      ],
    })
    expect((await put({ rev, ...document })).status).toBe(200)
    const body = await read()
    expect(body.boardTemplates.find((t) => t.id === 'bt-program')?.flows.map((f) => f.kind)).toEqual(['initiatives'])
    expect(body.boardTemplates.find((t) => t.id === 'bt-program')?.lanes).toHaveLength(2)

    // A third kind of flow is not a board's shape, and a board has one initiatives flow, not two.
    const otherKind = vocabulary()
    otherKind.boardTemplates[0].flows = [{ key: 'f-cards', kind: 'other' as never, name: 'Other', order: 0 }]
    expect((await put({ rev: rev + 1, ...otherKind })).status).toBe(400)

    const twoInitiatives = vocabulary()
    twoInitiatives.boardTemplates[0].flows = [
      { key: 'f-cards', kind: 'cards' as const, name: 'Cards', order: 0 },
      { key: 'f-i1', kind: 'initiatives' as const, name: 'Initiatives', order: 1 },
      { key: 'f-i2', kind: 'initiatives' as const, name: 'Outcomes', order: 2 },
    ]
    expect((await put({ rev: rev + 1, ...twoInitiatives })).status).toBe(400)
    expect((await read()).vocabularyRev).toBe(rev + 1)
  })

  it('keeps the revision honest: a stale sender is refused with the one that is there', async () => {
    const { put, rev } = await writer()
    expect((await put({ rev, ...vocabulary() })).status).toBe(200)

    const stale = await put({ rev, ...vocabulary() })
    expect(stale.status).toBe(409)
    expect(((await stale.json()) as { rev: number }).rev).toBe(rev + 1)
  })

  it('commits one of two vocabulary documents sharing a revision, and rolls the loser back', async () => {
    const { put, read, rev } = await writer('admin', delayed(database()))
    const first = vocabulary()
    first.objectives = first.objectives.map((objective) => ({ ...objective, title: 'First objective' }))
    const second = vocabulary()
    second.objectives = second.objectives.map((objective) => ({ ...objective, title: 'Second objective' }))
    const answers = await Promise.all([
      put({ rev, ...first }),
      put({ rev, ...second }),
    ])
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409])
    const loser = answers.find((answer) => answer.status === 409)!
    expect(await loser.json()).toMatchObject({ rev: rev + 1 })

    const body = await read()
    expect(body.vocabularyRev).toBe(rev + 1)
    expect(['First objective', 'Second objective']).toContain(
      body.objectives.find((objective) => objective.id === 'o-1')?.title,
    )
  })

  it('answers a document that changes nothing without writing, and without a new revision', async () => {
    const { put, read, rev } = await writer()
    await put({ rev, ...vocabulary() })

    const same = await put({ rev: rev + 1, ...vocabulary() })
    expect(same.status).toBe(200)
    expect(((await same.json()) as { rev: number }).rev).toBe(rev + 1)
    expect((await read()).vocabularyRev).toBe(rev + 1)
  })

  it('refuses a document that drops the built-in labels, and one whose references point nowhere', async () => {
    const { put, read, rev } = await writer()

    const noBuiltIns = vocabulary()
    noBuiltIns.issueTypes = noBuiltIns.issueTypes.filter((t) => t.id !== 't-none')
    const dropped = await put({ rev, ...noBuiltIns })
    expect(dropped.status).toBe(422)
    expect(((await dropped.json()) as { field: string }).field).toBe('issueTypes')

    const orphan = vocabulary()
    orphan.keyResults = [{ id: 'k-1', objectiveId: 'o-missing', title: 'Nothing serves this' }]
    const dangling = await put({ rev, ...orphan })
    expect(dangling.status).toBe(422)
    expect(((await dangling.json()) as { field: string }).field).toBe('keyResults')

    // An objective committed for a period the document does not carry would point at nothing too.
    const noPeriod = vocabulary()
    noPeriod.objectives = [{ ...noPeriod.objectives[0], periodId: 'p-missing' }]
    const nowhere = await put({ rev, ...noPeriod })
    expect(nowhere.status).toBe(422)
    expect(((await nowhere.json()) as { field: string }).field).toBe('objectives')

    // Nothing was written by any refusal: the words are the import's, and their revision is where it
    // was. The document that dropped `t-none` would have been visible here if it had landed.
    const body = await read()
    expect(body.vocabularyRev).toBe(rev)
    expect(body.issueTypes.some((t) => t.id === 't-none')).toBe(false)
  })

  it('refuses a malformed document rather than replacing the words with a partial one', async () => {
    const { put, rev } = await writer()

    // A repeated id is not a list: a replacement would silently delete a row the sender never saw.
    const twice = vocabulary()
    twice.objectives = [twice.objectives[0], { ...twice.objectives[0] }]
    expect((await put({ rev, ...twice })).status).toBe(400)

    // A lane naming a flow the template does not have cannot be made into a board.
    const lostFlow = vocabulary()
    lostFlow.boardTemplates[0].lanes[0] = { ...lostFlow.boardTemplates[0].lanes[0], flowKey: 'f-missing' }
    expect((await put({ rev, ...lostFlow })).status).toBe(400)
  })

  it('refuses a role that may change none of it, and writes nothing', async () => {
    for (const role of ['editor', 'viewer'] as const) {
      const { put, read, rev } = await writer(role)
      const response = await put({ rev, ...vocabulary() })
      expect(response.status).toBe(403)
      expect((await read()).vocabularyRev).toBe(rev)
    }
  })

  it('needs a revision to write against, and a member to write at all', async () => {
    const { put, rev } = await writer()
    expect((await put({ ...vocabulary() })).status).toBe(400)
    expect((await put({ rev, ...vocabulary() }, false)).status).toBe(401)
  })
})
