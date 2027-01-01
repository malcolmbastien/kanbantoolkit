/**
 * `/api/v1`, through the routes (task 169).
 *
 * The tests a script's author would want: a token is the only door; the scope is the ceiling and the
 * role is the wall behind it; a move goes through the domain and refuses in the domain's words; a
 * stale revision is answered with the truth; an idempotency key lands once; and the document names
 * every route that is mounted.
 */

import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { createApp } from './app'
import type { Database } from './db'
import { fromSqlite } from './sqlite'
import { writeWorkspace } from './workspace/write'
import { readWorkspace } from './workspace/read'
import { addNote, boardView, compactItem, listBoards, listItems, listObjectives, listPeople, type ItemFilters, type OpCaller } from './operations'
import { objectiveRollup } from '../src/domain/derive'
import { searchHits } from '../src/domain/search'
import { cardReferenceMarkdown } from '../src/domain/references'
import { STRESS_BOARD_ID, stressBoard } from '../src/domain/stressBoard'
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

/** Hold every batch briefly, so two concurrent requests finish their reads before either commits. */
function delayed(db: Database, ms = 40): Database {
  return {
    ...db,
    batch: async (statements) => {
      await new Promise((resolve) => setTimeout(resolve, ms))
      return db.batch(statements)
    },
  }
}

const CARDS = 'f-cards'
const INIT = 'f-init'
const flows = (boardId = 'b-1'): BoardFlow[] => [
  { id: CARDS, boardId, kind: 'cards', name: 'Cards', order: 0 },
  { id: INIT, boardId, kind: 'initiatives', name: 'Initiatives', order: 0 },
]

const lane = (id: string, stage: Lane['stage'], extra: Partial<Lane> = {}): Lane => ({
  id,
  boardId: 'b-1',
  parentId: null,
  order: 0,
  name: id,
  flowId: CARDS,
  ...(stage ? { stage } : {}),
  ...extra,
})

const item = (id: string, extra: Partial<Item> = {}): Item => ({
  id,
  title: `Card ${id}`,
  typeId: 't-card',
  createdAt: 1_700_000_000_000,
  rev: 1,
  ...extra,
})

const place = (itemId: string, laneId: string, rank = 0): Placement => ({
  id: `p-${itemId}`,
  boardId: 'b-1',
  itemId,
  laneId,
  laneEnteredAt: 1_700_000_000_000,
  rank,
})

/** A workspace with a board, its four stages, a WIP-limited Done, and three cards. */
function seeded(): Workspace {
  const board: Board = { id: 'b-1', name: 'Atlas', band: 'team', description: 'A board.' }
  const lanes = [
    lane('l-backlog', 'backlog', { order: 0 }),
    lane('l-doing', 'inProgress', { order: 1 }),
    lane('l-done', 'done', { order: 2, wipLimit: 1 }),
    // The initiatives workflow: one section with one cell, which is what makes an initiative
    // placeable at all.
    lane('l-sec-backlog', 'backlog', { order: 0, flowId: INIT, name: 'Backlog (initiatives)' }),
    lane('l-cell-backlog', 'backlog', { order: 0, flowId: INIT, parentId: 'l-sec-backlog', name: 'Uncommitted' }),
  ]
  const items = [item('i-1'), item('i-2', { description: 'The gateway retries a soft decline once.' }), item('i-3')]
  return {
    meUserId: 'u-admin',
    boardId: 'b-1',
    flows: flows(),
    users: [],
    issueTypes: [
      { id: 't-none', name: 'None', color: '#64748b' },
      { id: 't-card', name: 'Card', color: '#0ea5e9' },
      { id: 't-init', name: 'Initiative', color: '#8b5cf6' },
    ],
    boards: [board],
    lanes,
    items,
    placements: [place('i-1', 'l-backlog', 0), place('i-2', 'l-backlog', 1), place('i-3', 'l-doing', 0)],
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

type Init = RequestInit & { bearer?: string }

async function world(
  env: Record<string, string> = {},
  options: { empty?: boolean; workspace?: Workspace; delay?: number } = {},
) {
  const base = database()
  const db = options.delay ? delayed(base, options.delay) : base
  const initial =
    options.workspace ?? (options.empty ? { ...seeded(), boards: [], flows: [], lanes: [], items: [], placements: [] } : seeded())
  await writeWorkspace(db, initial, 'workspace')
  await db.run('UPDATE instance_settings SET allowed_domains = ?1', [JSON.stringify(['example.com'])])

  const app = createApp({ database: () => db, clientIp: () => '203.0.113.9' })
  const request = (path: string, init: Init = {}) => {
    const { bearer, ...rest } = init
    const headers: Record<string, string> = { 'content-type': 'application/json', ...(rest.headers as Record<string, string>) }
    if (bearer) headers.authorization = `Bearer ${bearer}`
    return app.request(path, { ...rest, headers }, { AUTH_DEV: '1', ...env })
  }

  const signIn = async (email: string, role: 'viewer' | 'editor' | 'admin' | 'instance' = 'editor') => {
    const response = await request('/api/auth/dev', { method: 'POST', body: JSON.stringify({ email }) })
    if (response.status !== 200) throw new Error(`sign-in refused: ${response.status}`)
    const person = (await db.get<{ id: string }>('SELECT id FROM users WHERE email = ?1', [email]))!
    if (role === 'instance') {
      await db.run("UPDATE instance_members SET role = 'admin' WHERE user_id = ?1", [person.id])
      await db.run('DELETE FROM workspace_members WHERE user_id = ?1', [person.id])
    } else {
      await db.run(
        `INSERT INTO workspace_members (workspace_id, user_id, role) VALUES ('workspace', ?1, ?2)
         ON CONFLICT (workspace_id, user_id) DO UPDATE SET role = excluded.role`,
        [person.id, role],
      )
    }
    const cookie = cookieOf(response)
    const call = (path: string, init: Init = {}) => request(path, { ...init, headers: { cookie, ...(init.headers as Record<string, string>) } })
    return { id: person.id, cookie, call }
  }

  /** Mint a token through the real route, and answer a caller that uses only it. */
  const token = async (
    person: { call: (path: string, init?: Init) => Response | Promise<Response> },
    scopes: string[],
    name = 'script',
  ) => {
    const response = await person.call('/api/tokens', { method: 'POST', body: JSON.stringify({ name, scopes }) })
    if (response.status !== 201) throw new Error(`mint refused: ${response.status} ${await response.text()}`)
    const { secret, token: row } = (await response.json()) as { secret: string; token: { id: string } }
    const call = (path: string, init: Init = {}) => request(`/api/v1${path}`, { ...init, bearer: secret })
    return { secret, id: row.id, call }
  }

  return { db, request, signIn, token }
}

const body = (value: unknown) => JSON.stringify(value)

describe('the door', () => {
  it('refuses a session cookie, and says what to use instead', async () => {
    const { signIn } = await world()
    const person = await signIn('editor@example.com', 'editor')

    // The app's own credential, pointed at the supported surface: it is not a token and has no
    // scopes, so it is refused rather than quietly trusted.
    const answer = await person.call('/api/v1/boards')
    expect(answer.status).toBe(401)
    const error = (await answer.json()) as { error: { code: string; message: string } }
    expect(error.error.code).toBe('token_required')
    expect(error.error.message).toContain('Authorization: Bearer')
  })

  it('refuses a credential past its scope, and names the scope it needed', async () => {
    const { signIn, token } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const reader = await token(person, ['boards:read', 'items:read', 'items:write'], 'reader')
    // A read-only credential: `items:write` would be needed to move, so this one has neither the
    // scope nor the right to ask.
    const readOnly = await token(person, ['boards:read'], 'read only')

    expect((await reader.call('/boards')).status).toBe(200)

    const moved = await readOnly.call('/boards/b-1/items/i-1/move', {
      method: 'POST',
      body: body({ laneId: 'l-doing' }),
    })
    expect(moved.status).toBe(403)
    const error = (await moved.json()) as { error: { code: string; details: { scope: string } } }
    expect(error.error.code).toBe('scope_required')
    expect(error.error.details.scope).toBe('items:write')
  })

  it('is bound by the owner’s role as well as its scopes', async () => {
    const { signIn, token, db } = await world()
    const person = await signIn('person@example.com', 'editor')
    const writer = await token(person, ['items:write', 'boards:read'], 'writer')

    expect((await writer.call('/boards/b-1/items/i-1/move', { method: 'POST', body: body({ laneId: 'l-doing' }) })).status).toBe(200)

    // Demoted. Nothing is revoked: the role is read per request, so the next write is refused and
    // the sentence is the role's, not the scope's.
    await db.run("UPDATE workspace_members SET role = 'viewer' WHERE user_id = ?1", [person.id])
    const after = await writer.call('/boards/b-1/items/i-1/move', { method: 'POST', body: body({ laneId: 'l-backlog' }) })
    expect(after.status).toBe(403)
    expect(((await after.json()) as { error: { code: string } }).error.code).toBe('role_forbidden')
  })
})

describe('reading', () => {
  it('lists boards and one board with its trees and what is in it', async () => {
    const { signIn, token } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const reader = await token(person, ['boards:read'], 'reader')

    const boards = (await (await reader.call('/boards')).json()) as { data: Array<{ id: string; name: string }> }
    expect(boards.data.map((b) => b.name)).toEqual(['Atlas'])

    const board = (await (await reader.call('/boards/b-1')).json()) as {
      board: { id: string }
      workflows: { cards: Array<{ id: string; children?: unknown[] }>; initiatives: unknown[] }
      flows: Array<{ id: string; name: string; kind: string; order: number; lanes: Array<{ id: string }> }>
      placements: Array<{ itemId: string; laneId: string }>
      items: Array<{ id: string; laneId: string }>
    }
    expect(board.board.id).toBe('b-1')
    expect(board.workflows.cards.map((lane) => lane.id)).toEqual(['l-backlog', 'l-doing', 'l-done'])
    // The two trees are independent: the initiatives one holds the section, with its one cell.
    expect(board.workflows.initiatives).toHaveLength(1)
    expect((board.workflows.initiatives[0] as { id: string; children?: Array<{ id: string }> }).children?.map((lane) => lane.id)).toEqual(['l-cell-backlog'])
    expect(board.items.find((i) => i.id === 'i-1')?.laneId).toBe('l-backlog')

    // The additive door: every flow by name, and `workflows.cards` still the first cards flow.
    expect(board.flows.map((flow) => `${flow.kind}:${flow.name}`)).toEqual(['cards:Cards', 'initiatives:Initiatives'])
    expect(board.flows[0].lanes.map((lane) => lane.id)).toEqual(board.workflows.cards.map((lane) => lane.id))
    expect(board.flows[0].order).toBe(0)
  })

  it('names every cards flow, and takes a card into any of them', async () => {
    const site = await world()
    const person = await site.signIn('editor@example.com', 'editor')
    const reader = await site.token(person, ['boards:read', 'items:read'], 'reader')
    const writer = await site.token(person, ['boards:read', 'items:read', 'items:write'], 'writer')

    // A second cards flow on the board, with one cell.
    await site.db.run(
      "INSERT INTO board_flows (id, workspace_id, board_id, kind, name, position) VALUES ('f-support', 'workspace', 'b-1', 'cards', 'Support', 1)",
    )
    await site.db.run(
      "INSERT INTO lanes (id, workspace_id, board_id, parent_id, position, name, flow_id, stage) VALUES ('l-sup-root', 'workspace', 'b-1', NULL, 0, '', 'f-support', NULL)",
    )
    await site.db.run(
      "INSERT INTO lanes (id, workspace_id, board_id, parent_id, position, name, flow_id, stage) VALUES ('l-sup-backlog', 'workspace', 'b-1', 'l-sup-root', 0, 'Backlog', 'f-support', 'backlog')",
    )

    const board = (await (await reader.call('/boards/b-1')).json()) as {
      workflows: { cards: Array<{ id: string }> }
      flows: Array<{ id: string; name: string; kind: string; lanes: Array<{ id: string; children?: Array<{ id: string }> }> }>
    }
    const cards = board.flows.filter((flow) => flow.kind === 'cards')
    expect(cards.map((flow) => flow.name)).toEqual(['Cards', 'Support'])
    // `workflows.cards` keeps its promise: the first cards flow, unchanged in shape.
    expect(board.workflows.cards.map((lane) => lane.id)).toEqual(['l-backlog', 'l-doing', 'l-done'])
    // And the second flow is reachable by name, with its own tree.
    expect(cards[1].lanes[0].children?.map((lane) => lane.id)).toEqual(['l-sup-backlog'])

    // A card can be created in, and moved into, either cards flow.
    const created = await writer.call('/items', {
      method: 'POST',
      body: body({ boardId: 'b-1', laneId: 'l-sup-backlog', title: 'A support card' }),
    })
    expect(created.status).toBe(201)
    expect(((await created.json()) as { item?: { laneId?: string } }).item?.laneId).toBe('l-sup-backlog')

    const moved = await writer.call('/boards/b-1/items/i-1/move', { method: 'POST', body: body({ laneId: 'l-sup-backlog' }) })
    expect(moved.status).toBe(200)
    expect(((await moved.json()) as { placement?: { laneId: string } }).placement?.laneId).toBe('l-sup-backlog')
  })

  it('pages, and filters by `updatedSince`', async () => {
    const { signIn, token, db } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const reader = await token(person, ['items:read', 'boards:read'], 'reader')

    const first = (await (await reader.call('/items?limit=2')).json()) as { data: Array<{ id: string }>; nextCursor: string | null }
    expect(first.data.map((i) => i.id)).toEqual(['i-1', 'i-2'])
    expect(first.nextCursor).toBeTruthy()

    const second = (await (await reader.call(`/items?limit=2&cursor=${first.nextCursor}`)).json()) as { data: Array<{ id: string }> }
    expect(second.data.map((i) => i.id)).toEqual(['i-3'])

    // A client reads, notes the time, then asks what changed after it. The seed wrote its own
    // `changes` rows, so the baseline is "now", not "a minute ago".
    const baseline = new Date().toISOString()
    await new Promise((resolve) => setTimeout(resolve, 5))
    await db.run("INSERT INTO changes (item_id, rev, workspace_id) VALUES ('i-2', 2, 'workspace')")

    const changed = (await (await reader.call(`/items?updatedSince=${encodeURIComponent(baseline)}`)).json()) as {
      data: Array<{ id: string }>
    }
    expect(changed.data.map((i) => i.id)).toEqual(['i-2'])
    const future = new Date(Date.now() + 60_000).toISOString()
    const none = (await (await reader.call(`/items?updatedSince=${encodeURIComponent(future)}`)).json()) as { data: unknown[] }
    expect(none.data).toEqual([])

    // A query language is not offered; the app's own search is.
    const searched = (await (await reader.call('/search?q=card%20i-3')).json()) as { data: Array<{ id: string }> }
    expect(searched.data.map((i) => i.id)).toEqual(['i-3'])

    // The body is searched too, and the answer says where the hit was found.
    const body = (await (await reader.call('/search?q=retries')).json()) as {
      data: Array<{ id: string; match: { field: string; matched: string } }>
    }
    expect(body.data).toHaveLength(1)
    expect(body.data[0]).toMatchObject({ id: 'i-2', match: { field: 'description', matched: 'retries' } })

    // A note is found without loading every note in the workspace: SQL narrows to the matching
    // rows and only those are attached to their card.
    await db.run(
      "INSERT INTO item_log (item_id, id, at, kind, note, workspace_id) VALUES ('i-3', 'l_search_note', ?1, 'noted', 'we agreed the rollout plan', 'workspace')",
      [Date.now()],
    )
    const note = (await (await reader.call('/search?q=rollout%20plan')).json()) as {
      data: Array<{ id: string; match: { field: string; matched: string } }>
    }
    expect(note.data).toHaveLength(1)
    expect(note.data[0]).toMatchObject({ id: 'i-3', match: { field: 'note', matched: 'rollout plan' } })
  })

  it('reads a description’s card references by the target’s current title, never its id', async () => {
    const { signIn, token, db } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const reader = await token(person, ['items:read', 'boards:read'], 'reader')
    await db.run('UPDATE items SET description = ?1 WHERE id = ?2', [
      `Follows ${cardReferenceMarkdown('i-2', 'Old label')}.`,
      'i-1',
    ])
    await db.run("UPDATE items SET title = 'Gateway retry policy' WHERE id = 'i-2'")

    const found = (await (await reader.call('/search?q=Gateway%20retry')).json()) as {
      data: Array<{ id: string; match: { field: string; before: string; matched: string; after: string } }>
    }
    const described = found.data.find((entry) => entry.id === 'i-1')
    expect(described?.match.field).toBe('description')
    const line = `${described?.match.before}${described?.match.matched}${described?.match.after}`
    expect(line).toContain('#Gateway retry policy')
    expect(line).not.toContain('i-2')
    expect(line).not.toContain('Old label')

    const listed = await listItems({ db, workspaceId: 'workspace' } as never, { q: 'Gateway retry' })
    expect(listed.ok && listed.value.data.map((entry) => entry.id)).toContain('i-1')
  })

  it('says who the token speaks for, so "my" has an id', async () => {
    const { signIn, token } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const agent = await token(person, ['items:read'], 'planner')

    const answer = await agent.call('/me')
    expect(answer.status).toBe(200)
    expect(await answer.json()).toMatchObject({
      user: { id: person.id, email: 'editor@example.com' },
      role: 'editor',
      scopes: ['items:read'],
      token: { name: 'planner' },
      workspaceId: 'workspace',
    })
  })

  it('filters by assignee, block, due date and the stage the cell inherits', async () => {
    const { signIn, token, db } = await world()
    const person = await signIn('editor@example.com', 'editor')
    // The roster is the workspace's copy of the account, and an assignee must be on it.
    await db.run("INSERT OR REPLACE INTO people (id, name, workspace_id) VALUES (?1, 'Editor', 'workspace')", [person.id])
    const agent = await token(person, ['boards:read', 'items:read', 'items:write'], 'planner')

    // One card of the person's own, promised for a day that has passed; one blocked.
    expect(
      (await agent.call('/items/i-1', { method: 'PATCH', body: body({ baseRev: 1, assignees: [person.id], dueDate: '2020-01-31' }) }))
        .status,
    ).toBe(200)
    expect(
      (await agent.call('/items/i-2', { method: 'PATCH', body: body({ baseRev: 1, blocked: true, blockedReason: 'Waiting on legal' }) }))
        .status,
    ).toBe(200)

    const ids = async (query: string) => {
      const answer = await agent.call(`/items?${query}`)
      expect(answer.status).toBe(200)
      return ((await answer.json()) as { data: Array<{ id: string }> }).data.map((entry) => entry.id)
    }

    expect(await ids('assignee=me')).toEqual(['i-1'])
    expect(await ids('unassigned=true')).toEqual(['i-2', 'i-3'])
    expect(await ids('blocked=true')).toEqual(['i-2'])
    expect(await ids('blocked=false')).toEqual(['i-1', 'i-3'])
    expect(await ids('dueBefore=2020-02-01')).toEqual(['i-1'])
    // A cell inherits its column's stage: In Progress is not "the word progress in a title".
    expect(await ids('stage=inProgress')).toEqual(['i-3'])
    expect(await ids('stage=done')).toEqual([])
    expect(await ids('stage=backlog,inProgress')).toEqual(['i-1', 'i-2', 'i-3'])

    // A filter that is not a stage is refused in words, rather than silently answering nothing.
    expect((await agent.call('/items?stage=nowhere')).status).toBe(422)
    expect((await agent.call('/items?dueBefore=tomorrow')).status).toBe(422)
  })

  it('reads attention within a scope, with the counts that scope carries', async () => {
    const { signIn, token, db } = await world()
    const person = await signIn('editor@example.com', 'editor')
    await db.run("INSERT OR REPLACE INTO people (id, name, workspace_id) VALUES (?1, 'Editor', 'workspace')", [person.id])
    const agent = await token(person, ['boards:read', 'items:read', 'items:write'], 'planner')

    // One owned card that is late, one blocked card nobody owns, and one committed card that has
    // stopped moving and has no owner.
    await agent.call('/items/i-1', { method: 'PATCH', body: body({ baseRev: 1, assignees: [person.id], dueDate: '2020-01-31' }) })
    await agent.call('/items/i-2', { method: 'PATCH', body: body({ baseRev: 1, blocked: true, blockedReason: 'Waiting on legal' }) })

    const answer = await agent.call('/attention')
    expect(answer.status).toBe(200)
    const all = (await answer.json()) as {
      scope: { boardId: string | null; boards: number }
      counts: Record<string, number>
      total: number
      nextCursor: string | null
      data: Array<{ item: { id: string }; boardId: string; boardName: string; status: string; signals: Array<{ key: string }> }>
    }
    // The scope is every board, and it is echoed so a report can say what it read.
    expect(all.scope).toMatchObject({ boardId: null, boards: 1 })
    // Loudest first: the two-signal row leads, then the two one-signal rows by title.
    expect(all.data.map((row) => row.item.id)).toEqual(['i-3', 'i-1', 'i-2'])
    expect(all.counts).toMatchObject({ blocked: 1, overdue: 1, stale: 1, unassigned: 1, waiting: 0 })
    expect(all.data.find((row) => row.item.id === 'i-2')).toMatchObject({
      boardId: 'b-1',
      boardName: 'Atlas',
      signals: [expect.objectContaining({ key: 'blocked' })],
    })

    // One board is the scope; a board that does not exist is a refusal.
    const one = (await (await agent.call('/attention?boardId=b-1')).json()) as { scope: { boardId: string } }
    expect(one.scope.boardId).toBe('b-1')
    expect((await agent.call('/attention?boardId=b-nope')).status).toBe(404)

    // Mine is the token owner's own work, not the unowned card.
    const mine = (await (await agent.call('/attention?assignee=me')).json()) as { data: Array<{ item: { id: string } }> }
    expect(mine.data.map((row) => row.item.id)).toEqual(['i-1'])

    // One tile narrows the rows; the counts still describe the scope.
    const blocked = (await (await agent.call('/attention?signal=blocked')).json()) as {
      counts: Record<string, number>
      data: Array<{ item: { id: string } }>
    }
    expect(blocked.data.map((row) => row.item.id)).toEqual(['i-2'])
    expect(blocked.counts).toMatchObject({ blocked: 1, overdue: 1, stale: 1 })
    expect((await agent.call('/attention?signal=nope')).status).toBe(422)

    // A page is a page: the order is the dashboard's, and the cursor continues it.
    const first = (await (await agent.call('/attention?limit=1')).json()) as {
      data: Array<{ item: { id: string } }>
      total: number
      nextCursor: string | null
    }
    expect(first.data.map((row) => row.item.id)).toEqual(['i-3'])
    expect(first.total).toBe(3)
    expect(first.nextCursor).toBeTruthy()
    const second = (await (await agent.call(`/attention?limit=1&cursor=${first.nextCursor}`)).json()) as {
      data: Array<{ item: { id: string } }>
    }
    expect(second.data.map((row) => row.item.id)).toEqual(['i-1'])
  })

  it('serves the Lean ritual readings with scoped access', async () => {
    const { signIn, token, db } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const agent = await token(person, ['boards:read', 'items:read'], 'rituals')
    const boardsOnly = await token(person, ['boards:read'], 'boards')
    await db.run("UPDATE lanes SET stage = 'committed' WHERE id = 'l-backlog'")

    const standup = await agent.call('/rituals/wip-standup')
    expect(standup.status).toBe(200)
    const wip = (await standup.json()) as {
      scope: { boardId: string | null }
      totals: { inFlight: number }
      boards: Array<{ boardId: string }>
    }
    expect(wip.scope.boardId).toBeNull()
    expect(wip.totals.inFlight).toBe(1)
    expect(wip.boards.map((board) => board.boardId)).toEqual(['b-1'])
    expect((await agent.call('/rituals/wip-standup?boardId=b-1')).status).toBe(200)
    expect((await agent.call('/rituals/wip-standup?boardId=b-nope')).status).toBe(404)
    expect((await boardsOnly.call('/rituals/wip-standup')).status).toBe(403)

    const queues = await agent.call('/rituals/queue-bottlenecks')
    expect(queues.status).toBe(200)
    const queueBody = (await queues.json()) as {
      totals: { queuedCards: number; queues: number }
      boards: Array<{ queues: Array<{ laneName: string; cards: Array<{ itemId: string }> }> }>
    }
    expect(queueBody.totals).toMatchObject({ queuedCards: 2, queues: 1 })
    expect(queueBody.boards[0]!.queues[0]!.laneName).toBe('l-backlog')
    expect(queueBody.boards[0]!.queues[0]!.cards.map((card) => card.itemId).sort()).toEqual(['i-1', 'i-2'])
    expect((await agent.call('/rituals/queue-bottlenecks?boardId=b-nope')).status).toBe(404)

    const okr = await boardsOnly.call('/rituals/okr-summary')
    expect(okr.status).toBe(200)
    const okrBody = (await okr.json()) as {
      scope: { periodId: string | null }
      periods: unknown[]
      gaps: { unservedObjectives: unknown[]; unmappedInitiatives: unknown[] }
    }
    expect(okrBody.scope.periodId).toBeNull()
    expect(okrBody.periods).toEqual([])
    expect(okrBody.gaps).toEqual({ unservedObjectives: [], unmappedInitiatives: [] })
    expect((await boardsOnly.call('/rituals/okr-summary?periodId=p-nope')).status).toBe(404)
    // The OKR reading needs only boards:read; the other two need items:read.
    expect((await boardsOnly.call('/rituals/queue-bottlenecks')).status).toBe(403)
  })

  it('reads the event stream as a timeline, filtered by time and type', async () => {
    const { signIn, token } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const agent = await token(person, ['boards:read', 'items:read', 'items:write'], 'planner')

    await agent.call('/items/i-1', { method: 'PATCH', body: body({ baseRev: 1, title: 'Renamed' }) })
    await agent.call('/items/i-2', { method: 'PATCH', body: body({ baseRev: 1, blocked: true, blockedReason: 'Waiting on legal' }) })

    const all = (await (await agent.call('/activity?since=0')).json()) as {
      data: Array<{ type: string; at: number; seq: number; itemId?: string }>
      nextCursor: string | null
    }
    expect(all.data.map((event) => event.type)).toEqual(expect.arrayContaining(['item.updated', 'item.blocked']))
    // Oldest first: seq is the order, and a story reads in order.
    expect(all.data[0].seq).toBeLessThan(all.data[1].seq)
    expect(all.nextCursor).toBeNull()

    const blocked = (await (await agent.call('/activity?type=item.blocked')).json()) as {
      data: Array<{ type: string; itemId?: string }>
    }
    expect(blocked.data).toHaveLength(1)
    expect(blocked.data[0]).toMatchObject({ type: 'item.blocked', itemId: 'i-2' })

    // A window can be a timestamp or epoch milliseconds, and it excludes what came before it.
    const future = Date.now() + 60_000
    expect(((await (await agent.call(`/activity?since=${future}`)).json()) as { data: unknown[] }).data).toEqual([])
    expect(((await (await agent.call(`/activity?until=${encodeURIComponent(new Date(0).toISOString())}`)).json()) as { data: unknown[] }).data).toEqual([])
    expect((await agent.call('/activity?since=not-a-time')).status).toBe(422)
    expect((await agent.call('/activity?type=nope')).status).toBe(422)
  })

  it('blocks a card as its own act, with a history entry and an event', async () => {
    const { signIn, token } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const agent = await token(person, ['boards:read', 'items:read', 'items:write'], 'planner')

    const blocked = await agent.call('/items/i-2', {
      method: 'PATCH',
      body: body({ baseRev: 1, blocked: true, blockedReason: 'Waiting on legal' }),
    })
    expect(blocked.status).toBe(200)
    expect(((await blocked.json()) as { item: Record<string, unknown> }).item).toMatchObject({
      blocked: true,
      blockedReason: 'Waiting on legal',
      rev: 2,
    })

    const read = (await (await agent.call('/items/i-2')).json()) as { log: Array<{ kind: string; note?: string }> }
    expect(read.log).toContainEqual(expect.objectContaining({ kind: 'blocked', note: 'Waiting on legal' }))

    // A reason without `blocked` is a mistake with a sentence, not a silent edit.
    expect(
      (await agent.call('/items/i-2', { method: 'PATCH', body: body({ baseRev: 2, blockedReason: 'Waiting' }) })).status,
    ).toBe(422)
    expect(
      (await agent.call('/items/i-2', { method: 'PATCH', body: body({ baseRev: 2, blocked: false, blockedReason: 'x' }) })).status,
    ).toBe(422)

    const cleared = await agent.call('/items/i-2', { method: 'PATCH', body: body({ baseRev: 2, blocked: false }) })
    expect(cleared.status).toBe(200)
    expect(((await cleared.json()) as { item: Record<string, unknown> }).item.blocked).toBeUndefined()
  })

  it('links the work that waits, and shows both directions on the item', async () => {
    const { signIn, token } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const agent = await token(person, ['boards:read', 'items:read', 'items:write'], 'planner')

    const linked = await agent.call('/items/i-3/dependencies', { method: 'POST', body: body({ dependsOn: 'i-1' }) })
    expect(linked.status).toBe(200)
    expect(((await linked.json()) as { itemId: string; dependsOn: string; linked: boolean })).toMatchObject({
      itemId: 'i-3',
      dependsOn: 'i-1',
      linked: true,
    })

    const read = (await (await agent.call('/items/i-3')).json()) as { dependsOn: string[]; blocks: string[]; rev: number }
    expect(read).toMatchObject({ dependsOn: ['i-1'], blocks: [], rev: 2 })
    expect(((await (await agent.call('/items/i-1')).json()) as { blocks: string[] }).blocks).toEqual(['i-3'])

    // A loop is refused in the domain's words.
    expect((await agent.call('/items/i-1/dependencies', { method: 'POST', body: body({ dependsOn: 'i-3' }) })).status).toBe(422)

    expect((await agent.call('/items/i-3/dependencies/i-1', { method: 'DELETE' })).status).toBe(200)
    expect((await agent.call('/items/i-3/dependencies/i-1', { method: 'DELETE' })).status).toBe(404)
  })

  it('leaves a card a person has open to that person', async () => {
    const { signIn, token } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const agent = await token(person, ['boards:read', 'items:read', 'items:write'], 'planner')

    // Opening the card in the app is the lease; the same route the drawer calls.
    const pen = await person.call('/api/workspace/items/i-1/lock', {
      method: 'POST',
      headers: { 'x-kanbantoolkit-tab': 'tab-a' },
    })
    expect(pen.status).toBe(200)

    const refused = await agent.call('/items/i-1', { method: 'PATCH', body: body({ baseRev: 1, title: 'Mine' }) })
    expect(refused.status).toBe(423)
    const error = (await refused.json()) as { error: { code: string; details: { holder: { sessionId: string } } } }
    expect(error.error.code).toBe('locked')
    expect(error.error.details.holder.sessionId).toBe('tab-a')

    // Arrangement is not the lease's business: the card can still be moved while a person reads it.
    const moved = await agent.call('/boards/b-1/items/i-1/move', { method: 'POST', body: body({ laneId: 'l-doing' }) })
    expect(moved.status).toBe(200)
  })
})

describe('listing parity', () => {
  /** The in-memory path the SQL replaced, kept here as the thing the SQL is checked against. */
  const oldListBoards = async (db: Database, input: { limit?: unknown; cursor?: string }) => {
    const state = await readWorkspace(db, 'workspace')
    const cursor = input.cursor ? atob(input.cursor.replace(/-/g, '+').replace(/_/g, '/')) : undefined
    const rows = [...state.boards].sort((a, b) => a.id.localeCompare(b.id)).filter((board) => !cursor || board.id > cursor)
    const limit = Math.min(200, Math.max(1, Number(input.limit ?? 50)))
    const slice = rows.slice(0, limit)
    return {
      data: slice.map(boardView),
      nextCursor: rows.length > limit ? btoa(slice[slice.length - 1].id).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : null,
    }
  }

  const oldListItems = async (db: Database, filters: ItemFilters) => {
    const state = await readWorkspace(db, 'workspace')
    const placements = new Map(state.placements.map((p) => [p.itemId, p]))
    let rows = state.items.filter((item) => filters.includeArchived || !item.archived)
    if (filters.boardId) rows = rows.filter((item) => placements.get(item.id)?.boardId === filters.boardId)
    if (filters.laneId) {
      const laneIds = new Set<string>([filters.laneId])
      let grew = true
      while (grew) {
        grew = false
        for (const lane of state.lanes) {
          if (lane.parentId && laneIds.has(lane.parentId) && !laneIds.has(lane.id)) {
            laneIds.add(lane.id)
            grew = true
          }
        }
      }
      rows = rows.filter((item) => {
        const lane = placements.get(item.id)?.laneId
        return lane ? laneIds.has(lane) : false
      })
    }
    if (filters.typeId) rows = rows.filter((item) => item.typeId === filters.typeId)
    if (filters.q?.trim()) {
      const found = new Set(searchHits(rows, filters.q).map((hit) => hit.item.id))
      rows = rows.filter((item) => found.has(item.id))
    }
    if (filters.updatedSince) {
      const at = new Date(filters.updatedSince)
      const changed = await db.all<{ item_id: string }>('SELECT DISTINCT item_id FROM changes WHERE at > ?1', [at.toISOString()])
      const ids = new Set(changed.map((row) => row.item_id))
      rows = rows.filter((item) => ids.has(item.id))
    }
    rows = [...rows].sort((a, b) => a.id.localeCompare(b.id))
    const cursor = filters.cursor ? atob(filters.cursor.replace(/-/g, '+').replace(/_/g, '/')) : undefined
    if (cursor) rows = rows.filter((item) => item.id > cursor)
    const limit = Math.min(200, Math.max(1, Number(filters.limit ?? 50)))
    const slice = rows.slice(0, limit)
    return {
      data: slice.map((item) => compactItem(item, placements.get(item.id))),
      nextCursor: rows.length > limit ? btoa(slice[slice.length - 1].id).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : null,
    }
  }

  it('answers the same ids, order and cursor as the in-memory listing', async () => {
    const base = seeded()
    const stress = stressBoard(300, base.issueTypes)
    // One card on two boards: the listing names the last placement, as the old map did.
    const extra: Placement = { id: 'p-i-1-last', boardId: STRESS_BOARD_ID, itemId: 'i-1', laneId: stress.lanes[0].id, rank: 0 }
    const site = await world({}, {
      workspace: {
        ...base,
        users: [...base.users, ...stress.users],
        boards: [...base.boards, stress.board],
        flows: [...base.flows, ...stress.flows],
        lanes: [...base.lanes, ...stress.lanes],
        items: [...base.items, ...stress.items],
        placements: [...base.placements, extra, ...stress.placements],
        edges: [...base.edges, ...stress.edges],
        links: [...base.links, ...stress.links],
      },
    })
    const caller = { db: site.db, workspaceId: 'workspace' } as never

    const boards = await listBoards(caller)
    expect(boards.ok && boards.value).toEqual(await oldListBoards(site.db, {}))
    if (boards.ok) {
      const paged = await listBoards(caller, { limit: 1, cursor: boards.value.nextCursor! })
      expect(paged.ok && paged.value).toEqual(await oldListBoards(site.db, { limit: 1, cursor: boards.value.nextCursor! }))
    }

    const filters: ItemFilters[] = [
      {},
      { includeArchived: true },
      { boardId: 'b-1' },
      { boardId: STRESS_BOARD_ID },
      { laneId: 'l-backlog' },
      { laneId: 'l-sec-backlog' },
      { laneId: 'l-cell-backlog' },
      { typeId: 't-card' },
      { typeId: 't-init' },
      { q: 'retries' },
      { q: 'stress' },
      { q: '%' },
      { updatedSince: new Date(0).toISOString() },
      { updatedSince: new Date(Date.now() + 60_000).toISOString() },
      { limit: 7 },
      { boardId: STRESS_BOARD_ID, typeId: 't-card', q: 'stress' },
      { laneId: 'l-backlog', includeArchived: true },
    ]

    for (const filter of filters) {
      const answer = await listItems(caller, filter)
      expect(answer.ok && answer.value, JSON.stringify(filter)).toEqual(await oldListItems(site.db, filter))
    }

    // The cursor crosses a page boundary with the same filter still applied.
    const first = await listItems(caller, { boardId: STRESS_BOARD_ID, limit: 2 })
    if (!first.ok || !first.value.nextCursor) throw new Error('expected a first page')
    const second = await listItems(caller, { boardId: STRESS_BOARD_ID, limit: 2, cursor: first.value.nextCursor })
    expect(second.ok && second.value).toEqual(
      await oldListItems(site.db, { boardId: STRESS_BOARD_ID, limit: 2, cursor: first.value.nextCursor }),
    )
  })
})

describe('writing', () => {
  it('creates a card, places it, and answers with the revision to base the next write on', async () => {
    const { signIn, token, db } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write', 'boards:read'], 'writer')

    const created = await writer.call('/items', {
      method: 'POST',
      body: body({ boardId: 'b-1', title: 'From a script', typeId: 't-card', priority: 'high' }),
    })
    expect(created.status).toBe(201)
    const { item: made } = (await created.json()) as { item: { id: string; laneId: string; rev: number } }
    expect(made.laneId).toBe('l-backlog')
    expect(made.rev).toBe(1)

    // It is really there — the row, the placement, and the history.
    expect(await db.get('SELECT title FROM items WHERE id = ?1', [made.id])).toEqual({ title: 'From a script' })
    expect(await db.get('SELECT lane_id FROM placements WHERE item_id = ?1', [made.id])).toEqual({ lane_id: 'l-backlog' })
    expect(await db.get<{ kind: string }>('SELECT kind FROM item_log WHERE item_id = ?1', [made.id])).toEqual({ kind: 'created' })
  })

  it('records the caller as the creator, and refuses a client that tries to write one', async () => {
    const { signIn, token, db } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write', 'boards:read'], 'writer')
    const me = (await db.get<{ id: string }>('SELECT id FROM users WHERE email = ?1', ['editor@example.com']))!

    const created = await writer.call('/items', {
      method: 'POST',
      body: body({ boardId: 'b-1', title: 'Made through the API', typeId: 't-card' }),
    })
    expect(created.status).toBe(201)
    const { item: made } = (await created.json()) as { item: { id: string; createdById?: string; rev: number } }
    // The server records who called, and says so in the answer a client reads back.
    expect(made.createdById).toBe(me.id)
    expect(await db.get('SELECT created_by_id FROM items WHERE id = ?1', [made.id])).toEqual({ created_by_id: me.id })

    // A creator is a record of an act, not a field: sending one is refused rather than dropped.
    const sent = await writer.call('/items', {
      method: 'POST',
      body: body({ boardId: 'b-1', title: 'Claimed', typeId: 't-card', createdById: 'someone-else' }),
    })
    expect(sent.status).toBe(422)
    expect(((await sent.json()) as { error: { message: string } }).error.message).toContain('not a field to send')
    const rewritten = await writer.call(`/items/${made.id}`, {
      method: 'PATCH',
      body: body({ baseRev: made.rev, createdById: 'someone-else' }),
    })
    expect(rewritten.status).toBe(422)
    expect(((await rewritten.json()) as { error: { message: string } }).error.message).toContain('not a field to change')
    expect(await db.get('SELECT created_by_id FROM items WHERE id = ?1', [made.id])).toEqual({ created_by_id: me.id })
  })

  it('carries the day a card is due, and clears it with null', async () => {
    const { signIn, token } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write', 'boards:read'], 'writer')

    const created = await writer.call('/items', {
      method: 'POST',
      body: body({ boardId: 'b-1', title: 'Promised', typeId: 't-card', dueDate: '2026-12-01' }),
    })
    expect(created.status).toBe(201)
    const { item } = (await created.json()) as { item: { id: string; dueDate?: string; rev: number } }
    expect(item.dueDate).toBe('2026-12-01')

    // One date, cleared the way an optional date is: `null`, not an empty string.
    const cleared = await writer.call(`/items/${item.id}`, { method: 'PATCH', body: body({ baseRev: item.rev, dueDate: null }) })
    expect(cleared.status).toBe(200)
    expect(((await cleared.json()) as { item: { dueDate?: string } }).item.dueDate).toBeUndefined()

    // And a value that is not a day is refused rather than stored.
    const junk = await writer.call(`/items/${item.id}`, { method: 'PATCH', body: body({ baseRev: item.rev + 1, dueDate: 'someday' }) })
    expect(junk.status).toBe(422)
  })

  it('refuses a backwards target window and impossible calendar days on create and update', async () => {
    const { signIn, token } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write', 'items:read', 'boards:read'], 'writer')

    const backwards = await writer.call('/items', {
      method: 'POST',
      body: body({
        boardId: 'b-1',
        title: 'Backwards plan',
        typeId: 't-card',
        targetStartDate: '2026-12-02',
        targetEndDate: '2026-12-01',
      }),
    })
    expect(backwards.status).toBe(422)
    expect(((await backwards.json()) as { error: { message: string } }).error.message).toContain('target start must be on or before target end')

    const impossible = await writer.call('/items', {
      method: 'POST',
      body: body({ boardId: 'b-1', title: 'Impossible day', typeId: 't-card', dueDate: '2026-02-30' }),
    })
    expect(impossible.status).toBe(422)

    const created = await writer.call('/items', {
      method: 'POST',
      body: body({
        boardId: 'b-1',
        title: 'Planned',
        typeId: 't-card',
        targetStartDate: '2026-12-01',
        targetEndDate: '2026-12-15',
      }),
    })
    expect(created.status).toBe(201)
    const { item } = (await created.json()) as { item: { id: string; rev: number; targetStartDate?: string; targetEndDate?: string } }

    const tooLateStart = await writer.call(`/items/${item.id}`, {
      method: 'PATCH',
      body: body({ baseRev: item.rev, targetStartDate: '2026-12-20' }),
    })
    expect(tooLateStart.status).toBe(422)
    const tooEarlyEnd = await writer.call(`/items/${item.id}`, {
      method: 'PATCH',
      body: body({ baseRev: item.rev, targetEndDate: '2026-11-30' }),
    })
    expect(tooEarlyEnd.status).toBe(422)
    const badDay = await writer.call(`/items/${item.id}`, {
      method: 'PATCH',
      body: body({ baseRev: item.rev, targetEndDate: '2026-04-31' }),
    })
    expect(badDay.status).toBe(422)

    const unchanged = (await (await writer.call(`/items/${item.id}`)).json()) as { rev: number; targetStartDate?: string; targetEndDate?: string }
    expect(unchanged).toMatchObject({ rev: item.rev, targetStartDate: '2026-12-01', targetEndDate: '2026-12-15' })

    // Equal days are a one-day plan, and clearing the end opens a later start.
    const sameDay = await writer.call(`/items/${item.id}`, {
      method: 'PATCH',
      body: body({ baseRev: item.rev, targetStartDate: '2026-12-15' }),
    })
    expect(sameDay.status).toBe(200)
    const cleared = await writer.call(`/items/${item.id}`, {
      method: 'PATCH',
      body: body({ baseRev: item.rev + 1, targetEndDate: null }),
    })
    expect(cleared.status).toBe(200)
    const later = await writer.call(`/items/${item.id}`, {
      method: 'PATCH',
      body: body({ baseRev: item.rev + 2, targetStartDate: '2027-01-10' }),
    })
    expect(later.status).toBe(200)
  })

  it('carries an external link, refuses one that is not a web address, and clears it', async () => {
    const { signIn, token } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write', 'boards:read'], 'writer')

    const created = await writer.call('/items', {
      method: 'POST',
      body: body({
        boardId: 'b-1',
        title: 'A linked card',
        typeId: 't-card',
        externalLabel: 'ATLAS-12',
        externalUrl: 'https://jira.example.com/browse/ATLAS-12',
      }),
    })
    expect(created.status).toBe(201)
    const { item } = (await created.json()) as { item: { id: string; rev: number; externalLabel?: string; externalUrl?: string } }
    expect(item.externalLabel).toBe('ATLAS-12')
    expect(item.externalUrl).toBe('https://jira.example.com/browse/ATLAS-12')

    // Only an address a browser may follow. Anything else is refused, not stored and reported.
    const refused = await writer.call(`/items/${item.id}`, {
      method: 'PATCH',
      body: body({ baseRev: item.rev, externalUrl: 'javascript:alert(1)' }),
    })
    expect(refused.status).toBe(422)
    expect(((await refused.json()) as { error: { details?: { field?: string } } }).error.details?.field).toBe('externalUrl')

    // Null clears the link, and the label with it.
    const cleared = await writer.call(`/items/${item.id}`, {
      method: 'PATCH',
      body: body({ baseRev: item.rev, externalUrl: null }),
    })
    expect(cleared.status).toBe(200)
    const after = ((await cleared.json()) as { item: { externalLabel?: string; externalUrl?: string } }).item
    expect(after.externalUrl).toBeUndefined()
    expect(after.externalLabel).toBeUndefined()
  })

  it('answers a repeated idempotency key from what it already wrote', async () => {
    const { signIn, token, db } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write'], 'writer')

    const once = await writer.call('/items', {
      method: 'POST',
      headers: { 'idempotency-key': 'create-1' },
      body: body({ boardId: 'b-1', title: 'Once', typeId: 't-card' }),
    })
    expect(once.status).toBe(201)
    const first = (await once.json()) as { item: { id: string } }

    const twice = await writer.call('/items', {
      method: 'POST',
      headers: { 'idempotency-key': 'create-1' },
      body: body({ boardId: 'b-1', title: 'Once', typeId: 't-card' }),
    })
    expect(twice.status).toBe(200)
    expect(((await twice.json()) as { item: { id: string } }).item.id).toBe(first.item.id)
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM items WHERE title = 'Once'")).toEqual({ n: 1 })
  })

  it('answers concurrent identical keyed creates once, with the same item', async () => {
    const { signIn, token, db } = await world({}, { delay: 40 })
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write', 'items:read', 'boards:read'], 'writer')
    const send = () =>
      writer.call('/items', {
        method: 'POST',
        headers: { 'idempotency-key': 'create-race-same' },
        body: body({ boardId: 'b-1', title: 'Only once', typeId: 't-card' }),
      })

    const answers = await Promise.all([send(), send()])
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 201])
    const parsed = await Promise.all(
      answers.map((answer) => answer.json() as Promise<{ item: { id: string; title: string; rev: number } }>),
    )
    expect(new Set(parsed.map((entry) => entry.item.id)).size).toBe(1)
    const id = parsed[0].item.id
    expect(parsed.map(({ item }) => ({ id: item.id, title: item.title, rev: item.rev }))).toEqual([
      { id, title: 'Only once', rev: 1 },
      { id, title: 'Only once', rev: 1 },
    ])
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM items WHERE title = 'Only once'")).toEqual({ n: 1 })
    expect(await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM changes WHERE item_id = ?1', [id])).toEqual({ n: 1 })
    expect(await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM item_log WHERE item_id = ?1', [id])).toEqual({ n: 1 })
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM applied_writes WHERE key = 'create-race-same'")).toEqual({
      n: 1,
    })
  })

  it('refuses a different body racing under one create key, writes only the winner, and answers its retry', async () => {
    const { signIn, token, db } = await world({}, { delay: 40 })
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write', 'items:read', 'boards:read'], 'writer')
    const key = 'create-race-different'
    const send = (id: string, title: string) =>
      writer.call('/items', {
        method: 'POST',
        headers: { 'idempotency-key': key },
        body: body({ id, boardId: 'b-1', title, typeId: 't-card' }),
      })

    const answers = await Promise.all([send('race-left', 'Left'), send('race-right', 'Right')])
    expect(answers.map((answer) => answer.status).sort()).toEqual([201, 409])
    const rows = await db.all<{ id: string; title: string }>(
      "SELECT id, title FROM items WHERE id IN ('race-left', 'race-right')",
    )
    expect(rows).toHaveLength(1)
    const stored = rows[0]
    expect(['Left', 'Right']).toContain(stored.title)
    expect(await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM changes WHERE item_id = ?1', [stored.id])).toEqual({ n: 1 })
    expect(await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM item_log WHERE item_id = ?1', [stored.id])).toEqual({ n: 1 })
    expect(await db.all('SELECT id FROM placements WHERE item_id = ?1', [stored.id])).toHaveLength(1)
    expect(await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM applied_writes WHERE key = ?1', [key])).toEqual({ n: 1 })

    const refused = answers.find((answer) => answer.status === 409)!
    expect(((await refused.json()) as { error: { code: string } }).error.code).toBe('idempotency_conflict')

    const loser = stored.title === 'Left' ? ['race-right', 'Right'] : ['race-left', 'Left']
    expect((await send(loser[0] as string, loser[1] as string)).status).toBe(409)
    expect(await db.all("SELECT id, title FROM items WHERE id IN ('race-left', 'race-right')")).toEqual(rows)

    const retry = await send(stored.id, stored.title)
    expect(retry.status).toBe(200)
    expect(((await retry.json()) as { item: { id: string } }).item.id).toBe(stored.id)
    expect(await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM changes WHERE item_id = ?1', [stored.id])).toEqual({ n: 1 })
  })

  it('answers concurrent identical keyed updates once, with no second revision or history row', async () => {
    const { signIn, token, db } = await world({}, { delay: 40 })
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write', 'items:read', 'boards:read'], 'writer')
    const send = () =>
      writer.call('/items/i-1', {
        method: 'PATCH',
        headers: { 'idempotency-key': 'update-race-same' },
        body: body({ baseRev: 1, title: 'Only once' }),
      })

    const answers = await Promise.all([send(), send()])
    expect(answers.map((answer) => answer.status)).toEqual([200, 200])
    const parsed = await Promise.all(answers.map((answer) => answer.json() as Promise<{ item: { rev: number; title: string } }>))
    expect(parsed.map(({ item }) => ({ rev: item.rev, title: item.title }))).toEqual([
      { rev: 2, title: 'Only once' },
      { rev: 2, title: 'Only once' },
    ])
    expect(await db.get("SELECT title, rev FROM items WHERE id = 'i-1'")).toEqual({ title: 'Only once', rev: 2 })
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM changes WHERE item_id = 'i-1' AND rev = 2")).toEqual({
      n: 1,
    })
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM item_log WHERE item_id = 'i-1'")).toEqual({ n: 1 })
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM applied_writes WHERE key = 'update-race-same'")).toEqual({
      n: 1,
    })
  })

  it('refuses a different body under one update key, concurrently and after the winner, changing nothing', async () => {
    const { signIn, token, db } = await world({}, { delay: 40 })
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write', 'items:read', 'boards:read'], 'writer')
    const key = 'update-race-different'
    const send = (title: string) =>
      writer.call('/items/i-1', {
        method: 'PATCH',
        headers: { 'idempotency-key': key },
        body: body({ baseRev: 1, title }),
      })

    const answers = await Promise.all([send('Left'), send('Right')])
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409])
    const stored = await db.get<{ title: string; rev: number }>("SELECT title, rev FROM items WHERE id = 'i-1'")
    expect(stored?.rev).toBe(2)
    expect(['Left', 'Right']).toContain(stored?.title)
    const winner = stored!.title
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM changes WHERE item_id = 'i-1' AND rev = 2")).toEqual({
      n: 1,
    })
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM item_log WHERE item_id = 'i-1'")).toEqual({ n: 1 })
    expect(await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM applied_writes WHERE key = ?1', [key])).toEqual({ n: 1 })

    const refused = answers.find((answer) => answer.status === 409)!
    expect(((await refused.json()) as { error: { code: string } }).error.code).toBe('idempotency_conflict')

    const loser = winner === 'Left' ? 'Right' : 'Left'
    expect((await send(loser)).status).toBe(409)
    expect(await db.get("SELECT title, rev FROM items WHERE id = 'i-1'")).toEqual(stored)
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM item_log WHERE item_id = 'i-1'")).toEqual({ n: 1 })

    const retry = await send(winner)
    expect(retry.status).toBe(200)
    expect(((await retry.json()) as { item: { rev: number; title: string } }).item).toMatchObject({
      rev: 2,
      title: winner,
    })
    expect(await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM changes WHERE item_id = 'i-1' AND rev = 2")).toEqual({
      n: 1,
    })
  })

  it('refuses a stale revision with the item, so a script can retry from the truth', async () => {
    const { signIn, token } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write'], 'writer')

    const first = await writer.call('/items/i-1', { method: 'PATCH', body: body({ baseRev: 1, title: 'First' }) })
    expect(first.status).toBe(200)
    expect(((await first.json()) as { item: { rev: number } }).item.rev).toBe(2)

    const stale = await writer.call('/items/i-1', { method: 'PATCH', body: body({ baseRev: 1, title: 'Second' }) })
    expect(stale.status).toBe(409)
    const error = (await stale.json()) as { error: { code: string; details: { item: { title: string; rev: number } } } }
    expect(error.error.code).toBe('stale')
    expect(error.error.details.item).toMatchObject({ title: 'First', rev: 2 })
  })

  it('places an initiative in its own workflow, and knows nothing of an estimate', async () => {
    const { signIn, token } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write', 'boards:read'], 'writer')

    const created = await writer.call('/items', {
      method: 'POST',
      body: body({ boardId: 'b-1', title: 'An outcome', typeId: 't-init', laneId: 'l-backlog' }),
    })
    // An initiative in a card lane is the wrong workflow.
    expect(created.status).toBe(422)
    expect(((await created.json()) as { error: { code: string } }).error.code).toBe('wrong_workflow')

    // In its own workflow it is welcome…
    const placed = await writer.call('/items', {
      method: 'POST',
      body: body({ boardId: 'b-1', title: 'An outcome', typeId: 't-init', laneId: 'l-cell-backlog' }),
    })
    expect(placed.status).toBe(201)

    // The board stopped counting points, so `size` is not a field a client can send — and the
    // server says so rather than dropping a number the client believes it set.
    const sized = await writer.call('/items', {
      method: 'POST',
      body: body({ boardId: 'b-1', title: 'Another outcome', typeId: 't-init', laneId: 'l-cell-backlog', size: 8 }),
    })
    expect(sized.status).toBe(422)
    expect(((await sized.json()) as { error: { code: string; message: string } }).error.message).toContain('counts issues, not points')
  })
})

describe('a move is the domain’s move', () => {
  it('refuses under `block` with the limit, and lands under `justify` with a reason', async () => {
    const { signIn, token, db } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write'], 'writer')
    // Done holds one card and its limit is one, which is what makes the move a breach.
    await db.run("UPDATE placements SET lane_id = 'l-done' WHERE item_id = 'i-3'")
    await db.run("UPDATE boards SET wip_enforcement = 'block' WHERE id = 'b-1'")

    const blocked = await writer.call('/boards/b-1/items/i-1/move', { method: 'POST', body: body({ laneId: 'l-done' }) })
    // One card is already in Done, whose limit is one.
    expect(blocked.status).toBe(422)
    const refusal = (await blocked.json()) as { error: { code: string; message: string; details: { limit: number } } }
    expect(refusal.error.code).toBe('wip_blocked')
    expect(refusal.error.message).toContain('at its limit of 1')
    expect(refusal.error.details.limit).toBe(1)

    // `justify` holds the same move until a reason arrives — and then it is on the card.
    await db.run("UPDATE boards SET wip_enforcement = 'justify' WHERE id = 'b-1'")
    const held = await writer.call('/boards/b-1/items/i-1/move', { method: 'POST', body: body({ laneId: 'l-done' }) })
    expect(held.status).toBe(422)
    expect(((await held.json()) as { error: { code: string } }).error.code).toBe('reason_required')

    const landed = await writer.call('/boards/b-1/items/i-1/move', {
      method: 'POST',
      body: body({ laneId: 'l-done', reason: 'Signed off' }),
    })
    expect(landed.status).toBe(200)
    expect(((await landed.json()) as { justified: boolean }).justified).toBe(true)
    expect(await db.get('SELECT lane_id FROM placements WHERE item_id = ?1', ['i-1'])).toEqual({ lane_id: 'l-done' })

    const card = await db.get<{ last_move_reason: string }>('SELECT last_move_reason FROM items WHERE id = ?1', ['i-1'])
    expect(card).toEqual({ last_move_reason: 'Signed off' })
    const kinds = await db.all<{ kind: string }>('SELECT kind FROM item_log WHERE item_id = ?1', ['i-1'])
    // Both were recorded: the overrun explains the limit, and the journey says where it went. They
    // share a millisecond, so the stored order is the row id's — the *set* is what a script reads.
    expect(kinds.map((row) => row.kind).sort()).toEqual(['limit', 'moved'])
  })

  it('refuses a card moving forward out of a cell with unticked exit criteria, before any WIP reason', async () => {
    const { signIn, token, db } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write'], 'writer')
    await db.run(`UPDATE lanes SET exit_criteria = '[{"id":"k-ready","text":"Ready"}]' WHERE id = 'l-backlog'`)
    await db.run("UPDATE boards SET wip_enforcement = 'justify' WHERE id = 'b-1'")
    await db.run("UPDATE placements SET lane_id = 'l-done' WHERE item_id = 'i-3'")

    const refused = await writer.call('/boards/b-1/items/i-1/move', {
      method: 'POST',
      body: body({ laneId: 'l-done', reason: 'Signed off' }),
    })
    expect(refused.status).toBe(422)
    const error = (await refused.json()) as { error: { code: string; message: string; details: Record<string, unknown> } }
    expect(error.error).toMatchObject({
      code: 'exit_criteria_open',
      message: 'l-backlog has 1 unticked exit criterion.',
      details: { laneId: 'l-backlog', laneName: 'l-backlog', remaining: 1 },
    })
    expect(await db.get('SELECT lane_id FROM placements WHERE item_id = ?1', ['i-1'])).toEqual({ lane_id: 'l-backlog' })

    await db.run(`UPDATE items SET criteria_checks = '[{"criterionId":"k-ready","at":1}]' WHERE id = 'i-1'`)
    const landed = await writer.call('/boards/b-1/items/i-1/move', {
      method: 'POST',
      body: body({ laneId: 'l-done', reason: 'Signed off' }),
    })
    expect(landed.status).toBe(200)
    expect(await db.get('SELECT lane_id FROM placements WHERE item_id = ?1', ['i-1'])).toEqual({ lane_id: 'l-done' })
  })

  it('allows a backward move while exit criteria are unticked', async () => {
    const { signIn, token, db } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write'], 'writer')
    await db.run(`UPDATE lanes SET exit_criteria = '[{"id":"k-ready","text":"Ready"}]' WHERE id = 'l-done'`)
    await db.run("UPDATE placements SET lane_id = 'l-done' WHERE item_id = 'i-3'")

    const moved = await writer.call('/boards/b-1/items/i-3/move', {
      method: 'POST',
      body: body({ laneId: 'l-backlog' }),
    })
    expect(moved.status).toBe(200)
    expect(await db.get('SELECT lane_id FROM placements WHERE item_id = ?1', ['i-3'])).toEqual({ lane_id: 'l-backlog' })
  })

  it('places a card at the index it was given', async () => {
    const { signIn, token, db } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write'], 'writer')

    const moved = await writer.call('/boards/b-1/items/i-3/move', { method: 'POST', body: body({ laneId: 'l-backlog', index: 0 }) })
    expect(moved.status).toBe(200)
    const order = await db.all<{ item_id: string }>(
      "SELECT item_id FROM placements WHERE lane_id = 'l-backlog' ORDER BY rank, item_id",
    )
    expect(order.map((row) => row.item_id)).toEqual(['i-3', 'i-1', 'i-2'])
  })

  it('is the same operation the app calls, not a second placement write', () => {
    // R1's structural half: the operations module imports the domain rule, and the store imports the
    // same one. A second implementation would have to be written somewhere, and there is nowhere for
    // it to hide — a placement write in the operations or route file would be one. (The writer in
    // `workspace/write.ts` is the only place arrangement is stored.)
    // The move rule lives in the resource module now; every operations module and the route file
    // are still checked for a second placement write.
    const items = readFileSync(new URL('./operations/items.ts', import.meta.url), 'utf8')
    const routes = readFileSync(new URL('./v1/routes.ts', import.meta.url), 'utf8')
    const store = readFileSync(new URL('../src/store.ts', import.meta.url), 'utf8')
    expect(items).toContain("from '../../src/domain/move'")
    expect(store).toContain("from '@/domain/move'")
    const operationSources = readdirSync(new URL('./operations/', import.meta.url))
      .filter((name) => name.endsWith('.ts'))
      .map((name) => readFileSync(new URL(`./operations/${name}`, import.meta.url), 'utf8'))
    for (const source of [routes, ...operationSources]) {
      expect(source).not.toMatch(/UPDATE\s+placements/i)
      expect(source).not.toMatch(/INSERT\s+INTO\s+placements/i)
    }
  })
})

describe('a card becomes an initiative', () => {
  it('keeps the item, moves it to the stage section, and refuses a second conversion', async () => {
    const { signIn, token, db } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['boards:read', 'items:read', 'items:write'], 'writer')
    const before = (await (await writer.call('/items/i-1')).json()) as { rev: number }

    const converted = await writer.call('/boards/b-1/items/i-1/promote', {
      method: 'POST',
      headers: { 'idempotency-key': 'promote-1' },
      body: body({}),
    })
    expect(converted.status).toBe(200)
    const after = (await converted.json()) as {
      item: { id: string; title: string; typeId: string; rev: number; laneId: string; rank: number }
    }
    // The same item, wearing the reserved type, in the initiatives section of its stage.
    expect(after.item).toMatchObject({ id: 'i-1', title: 'Card i-1', typeId: 't-init', laneId: 'l-cell-backlog', rank: 0 })
    expect(after.item.rev).toBe(before.rev + 1)
    const read = (await (await writer.call('/items/i-1')).json()) as { log: Array<{ note?: string }> }
    expect(read.log.at(-1)?.note).toBe('Converted from a card (was Card)')
    expect(await db.get('SELECT lane_id FROM placements WHERE item_id = ?1 AND board_id = ?2', ['i-1', 'b-1'])).toEqual({
      lane_id: 'l-cell-backlog',
    })
    expect(await db.all("SELECT lane_id FROM placements WHERE item_id = 'i-1'")).toHaveLength(1)

    // A retry with the key that made it is answered, not applied again.
    const replay = await writer.call('/boards/b-1/items/i-1/promote', {
      method: 'POST',
      headers: { 'idempotency-key': 'promote-1' },
      body: body({}),
    })
    expect(replay.status).toBe(200)
    expect(((await replay.json()) as { item: { rev: number } }).item.rev).toBe(after.item.rev)

    // Without the key, the domain says what is already true.
    const again = await writer.call('/boards/b-1/items/i-1/promote', { method: 'POST', body: body({}) })
    expect(again.status).toBe(422)
    expect(((await again.json()) as { error: { message: string } }).error.message).toMatch(/already an initiative/)

    // A credential that may read cannot convert.
    const reader = await token(person, ['boards:read', 'items:read'], 'reader')
    expect((await reader.call('/boards/b-1/items/i-2/promote', { method: 'POST', body: body({}) })).status).toBe(403)

    // The shortcut stays refused: a bare type change does not become an initiative.
    const card = (await (await writer.call('/items/i-2')).json()) as { rev: number }
    const retype = await writer.call('/items/i-2', {
      method: 'PATCH',
      body: body({ baseRev: card.rev, typeId: 't-init' }),
    })
    expect(retype.status).toBe(422)
    expect(((await retype.json()) as { error: { message: string } }).error.message).toMatch(/not retyped into or out of/)
  })
})

describe('the answers a client depends on', () => {
  it('puts the rate-limit headers on success and refusal, and answers 429 when spent', async () => {
    const { signIn, token } = await world({ API_RATE_LIMIT: '3' })
    const person = await signIn('editor@example.com', 'editor')
    const reader = await token(person, ['boards:read'], 'reader')

    const ok = await reader.call('/boards')
    expect(ok.status).toBe(200)
    expect(ok.headers.get('ratelimit-limit')).toBe('3')
    expect(ok.headers.get('ratelimit-remaining')).toBe('2')

    await reader.call('/boards')
    await reader.call('/boards')
    const over = await reader.call('/boards')
    expect(over.status).toBe(429)
    expect(over.headers.get('ratelimit-remaining')).toBe('0')
    expect(over.headers.get('ratelimit-reset')).toBeTruthy()
    const error = (await over.json()) as { error: { code: string; details: { retryAfter: number } } }
    expect(error.error.code).toBe('rate_limited')
    expect(error.error.details.retryAfter).toBeGreaterThan(0)
  })

  it('serves a document that names every mounted route, and no route it does not mount', async () => {
    const { request } = await world()
    const document = (await (await request('/api/v1/openapi.json')).json()) as {
      openapi: string
      paths: Record<string, Record<string, unknown>>
    }
    expect(document.openapi).toBe('3.1.0')

    const documented = new Set<string>()
    for (const [path, methods] of Object.entries(document.paths)) {
      for (const method of Object.keys(methods)) documented.add(`${method.toUpperCase()} ${path}`)
    }

    // What is actually mounted, from Hono's own routing table.
    const app = createApp({ database: () => database(), clientIp: () => '203.0.113.9' })
    const mounted = new Set(
      app.routes
        // `ALL /*` is the header middleware, not a route a client calls.
        .filter((route) => route.method !== 'ALL' && route.path.startsWith('/api/v1/'))
        .map((route) => `${route.method} ${route.path.slice('/api/v1'.length)}`),
    )

    expect([...mounted].sort()).toEqual([...documented].sort())
  })

  it('writes the trail as the token’s owner, and names the token', async () => {
    const { signIn, token, db } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['items:write'], 'writer')

    await writer.call('/items/i-1', { method: 'PATCH', body: body({ baseRev: 1, title: 'Audited' }) })
    const entry = await db.get<{ actor_id: string; action: string; data: string }>(
      "SELECT actor_id, action, data FROM audit_events WHERE action = 'api.write' ORDER BY at DESC LIMIT 1",
    )
    expect(entry?.actor_id).toBe(person.id)
    expect(entry?.data).toContain(writer.id)
    expect(entry?.data).toContain('item.update')
  })

  it('records agent actions in the board activity stream with the token name', async () => {
    const { signIn, token } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['boards:read', 'items:read', 'items:write'], 'OpenCode')

    expect((await writer.call('/items/i-1', { method: 'PATCH', body: body({ baseRev: 1, title: 'Agent changed' }) })).status).toBe(200)
    expect((await writer.call('/boards/b-1/items/i-2/move', { method: 'POST', body: body({ laneId: 'l-doing' }) })).status).toBe(200)
    const created = await writer.call('/items', {
      method: 'POST',
      body: body({ boardId: 'b-1', title: 'Agent card', typeId: 't-card' }),
    })
    expect(created.status).toBe(201)
    const createdItem = ((await created.json()) as { item: { id: string } }).item

    const page = (await (await person.call('/api/workspace/boards/b-1/activity')).json()) as {
      events: Array<{ kind: string; actorId?: string; via?: string; itemId?: string }>
    }
    const agentEvents = page.events.filter((event) => event.via === 'OpenCode')
    expect(agentEvents.map((event) => event.kind).sort()).toEqual(['card.created', 'card.updated', 'card.updated'])
    expect(agentEvents.every((event) => event.actorId === person.id)).toBe(true)
    expect(agentEvents.some((event) => event.itemId === 'i-1')).toBe(true)
    expect(agentEvents.some((event) => event.itemId === 'i-2')).toBe(true)
    expect(agentEvents.find((event) => event.kind === 'card.created')?.itemId).toBe(createdItem.id)
  })
})

describe('the worked script', () => {
  it('does what the documented Node script does, end to end', async () => {
    // The calls in `docs/rest-api.md`'s second script, in the order it makes them: find the board by
    // name, file a card per line with a key of its own, then move what was filed. A test that only
    // read the page would not have caught the day the page stopped working.
    const { signIn, token } = await world()
    const person = await signIn('editor@example.com', 'editor')
    const writer = await token(person, ['boards:read', 'items:read', 'items:write'], 'script')

    const boards = (await (await writer.call('/boards')).json()) as { data: Array<{ id: string; name: string }> }
    const board = boards.data.find((b) => b.name === 'Atlas')
    expect(board).toBeTruthy()

    const filed: string[] = []
    for (const line of ['Ship the export', 'Write the changelog']) {
      const answer = await writer.call('/items', {
        method: 'POST',
        headers: { 'idempotency-key': `file-${line}` },
        body: body({ boardId: board!.id, title: line, typeId: 't-card' }),
      })
      const payload = (await answer.json()) as { item?: { id: string; title: string }; error?: { code: string; message: string } }
      expect(answer.status, payload.error?.message).toBe(201)
      filed.push(payload.item!.id)
    }

    const items = (await (await writer.call(`/items?boardId=${board!.id}`)).json()) as { data: Array<{ id: string; title: string }> }
    expect(items.data.map((i) => i.title)).toEqual(expect.arrayContaining(['Ship the export', 'Write the changelog']))

    for (const id of filed) {
      const moved = await writer.call(`/boards/${board!.id}/items/${id}/move`, { method: 'POST', body: body({ laneId: 'l-doing' }) })
      const payload = (await moved.json()) as { placement?: { laneId: string }; error?: { code: string } }
      expect(moved.status, payload.error?.code).toBe(200)
      expect(payload.placement?.laneId).toBe('l-doing')
    }
  })
})

describe('the workspace file', () => {
  it('exports, and imports into a clean instance unchanged', async () => {
    const source = await world()
    const person = await source.signIn('editor@example.com', 'editor')
    const reader = await source.token(person, ['boards:read'], 'backup')
    const file = (await (await reader.call('/workspace')).json()) as { schema: number; boards: Board[]; items: Item[]; lanes: Lane[] }

    expect(file.schema).toBe(1)
    expect(file.boards.map((b) => b.name)).toEqual(['Atlas'])
    expect(file.items).toHaveLength(3)

    // A fresh instance, where a restore is allowed.
    const target = await world({}, { empty: true })
    const admin = await target.signIn('admin@example.com', 'admin')
    // Restore and read: `workspace:admin` is the import, and reading the result back is a board read.
    const writer = await target.token(admin, ['workspace:admin', 'boards:read'], 'restore')

    const imported = await writer.call('/workspace', { method: 'POST', body: JSON.stringify(file) })
    expect(imported.status).toBe(200)
    const after = (await (await writer.call('/workspace')).json()) as { boards: Board[]; items: Item[]; placements: Placement[] }
    expect(after.boards.map((b) => b.name)).toEqual(file.boards.map((b) => b.name))
    expect(after.items.map((i) => i.id).sort()).toEqual(file.items.map((i) => i.id).sort())
    expect(after.placements).toHaveLength(3)

    // And an instance with boards refuses rather than merging two half-workspaces.
    const again = await writer.call('/workspace', { method: 'POST', body: JSON.stringify(file) })
    expect(again.status).toBe(409)
    expect(((await again.json()) as { error: { code: string } }).error.code).toBe('not_empty')
  })
})

describe('the workspace vocabulary', () => {
  type Document = {
    rev: number
    issueTypes: Array<{ id: string; name: string; color: string }>
    boardTemplates: unknown[]
    periods: Array<{ id: string; name: string; start?: string; end?: string }>
    objectives: Array<{ id: string; title: string; periodId: string }>
    keyResults: unknown[]
  }

  it('reads the document, writes a list the token and role may change, and bumps the revision', async () => {
    const { signIn, token } = await world()
    const admin = await signIn('admin@example.com', 'admin')
    const writer = await token(admin, ['boards:read', 'boards:write', 'objectives:write', 'workspace:admin'], 'vocabulary')

    const first = (await (await writer.call('/vocabulary')).json()) as Document
    expect(first.rev).toBe(0)
    expect(first.issueTypes.map((type) => type.id)).toContain('t-card')

    const changed = await writer.call('/vocabulary', {
      method: 'PUT',
      body: body({
        ...first,
        issueTypes: [...first.issueTypes, { id: 't-task', name: 'Task', color: '#0ea5e9' }],
      }),
    })
    expect(changed.status).toBe(200)
    expect(await changed.json()).toMatchObject({ rev: 1, changed: ['issueTypes'] })

    const after = (await (await writer.call('/vocabulary')).json()) as Document
    expect(after.rev).toBe(1)
    expect(after.issueTypes.map((type) => type.id)).toContain('t-task')
  })

  it('refuses a list the role may not change, even when the token covers the scope', async () => {
    const { signIn, token } = await world()
    const editor = await signIn('editor@example.com', 'editor')
    const writer = await token(editor, ['boards:read', 'boards:write'], 'editor vocabulary')
    const document = (await (await writer.call('/vocabulary')).json()) as Document

    const refused = await writer.call('/vocabulary', {
      method: 'PUT',
      body: body({ ...document, issueTypes: [...document.issueTypes, { id: 't-task', name: 'Task', color: '#0ea5e9' }] }),
    })
    expect(refused.status).toBe(403)
    expect(await refused.json()).toMatchObject({ error: { code: 'role_forbidden' } })
  })

  it('refuses a list the token lacks a scope for, and names the scope', async () => {
    const { signIn, token } = await world()
    const admin = await signIn('admin@example.com', 'admin')
    const reader = await token(admin, ['boards:read'], 'reader')
    const document = (await (await reader.call('/vocabulary')).json()) as Document

    const refused = await reader.call('/vocabulary', {
      method: 'PUT',
      body: body({
        ...document,
        objectives: [{ id: 'o-1', title: 'Grow', periodId: '' }],
      }),
    })
    expect(refused.status).toBe(403)
    expect(await refused.json()).toMatchObject({
      error: { code: 'scope_required', details: { scope: 'objectives:write', fields: ['objectives'] } },
    })
  })

  it('refuses a stale revision with the revision that is there', async () => {
    const { signIn, token } = await world()
    const admin = await signIn('admin@example.com', 'admin')
    const writer = await token(admin, ['boards:read', 'boards:write'], 'stale vocabulary')
    const document = (await (await writer.call('/vocabulary')).json()) as Document

    const first = await writer.call('/vocabulary', {
      method: 'PUT',
      body: body({ ...document, issueTypes: [...document.issueTypes, { id: 't-task', name: 'Task', color: '#0ea5e9' }] }),
    })
    expect(first.status).toBe(200)

    const stale = await writer.call('/vocabulary', { method: 'PUT', body: body({ ...document, rev: document.rev }) })
    expect(stale.status).toBe(409)
    expect(await stale.json()).toMatchObject({ error: { code: 'revision_conflict', details: { rev: 1 } } })
  })
})

describe('compound operations roll back whole', () => {
  it('rolls a note, its audit row and its board activity back together when the write fails', async () => {
    const base = database()
    await writeWorkspace(base, seeded(), 'workspace')
    await base.run("INSERT INTO users (id, name, email) VALUES ('u-admin', 'Admin', 'admin@example.com')")
    let breakOn = ''
    const db: Database = {
      ...base,
      batch: async (statements) =>
        base.batch(
          statements.map((entry) =>
            breakOn && entry.sql.includes(breakOn)
              ? { sql: 'SELECT * FROM table_that_does_not_exist', params: [] }
              : entry,
          ),
        ),
    }
    const caller = {
      db,
      workspaceId: 'workspace',
      user: { id: 'u-admin', name: 'Admin', email: 'admin@example.com', role: 'admin', instanceRole: 'admin' },
      tokenId: 'tok-test',
      tokenName: 'agent',
      scopes: ['items:write'],
      role: 'admin',
    } as unknown as OpCaller

    // The board-activity insert runs after the note and its audit row; failing there must undo all.
    breakOn = 'INSERT INTO board_activity'
    await expect(addNote(caller, 'i-1', { text: 'Should roll back' })).rejects.toThrow()
    expect(await base.get<{ n: number }>("SELECT COUNT(*) AS n FROM item_log WHERE item_id = 'i-1' AND kind = 'noted'")).toEqual({ n: 0 })
    expect(await base.get<{ n: number }>("SELECT COUNT(*) AS n FROM audit_events WHERE action = 'api.write' AND json_extract(data, '$.operation') = 'item.note'")).toEqual({ n: 0 })
    expect(await base.get<{ n: number }>('SELECT COUNT(*) AS n FROM board_activity')).toEqual({ n: 0 })

    breakOn = ''
    const retried = await addNote(caller, 'i-1', { text: 'Landed once' })
    expect(retried.ok).toBe(true)
    expect(await base.get<{ n: number }>("SELECT COUNT(*) AS n FROM item_log WHERE item_id = 'i-1' AND kind = 'noted'")).toEqual({ n: 1 })
    expect(await base.get<{ n: number }>("SELECT COUNT(*) AS n FROM audit_events WHERE action = 'api.write' AND json_extract(data, '$.operation') = 'item.note'")).toEqual({ n: 1 })
    expect(await base.get<{ n: number }>('SELECT COUNT(*) AS n FROM board_activity')).toEqual({ n: 1 })
  })
})

describe('paged collections stay bounded', () => {
  it('pages people and objectives in SQL, with objective completeness matching the full graph', async () => {
    const base = database()
    await writeWorkspace(base, seeded(), 'workspace')
    await base.run("INSERT INTO users (id, name, email) VALUES ('u-admin', 'Admin', 'admin@example.com')")
    await base.batch([
      ...Array.from({ length: 120 }, (_, index) => ({
        sql: "INSERT INTO people (id, workspace_id, name, avatar_url) VALUES (?1, 'workspace', ?2, NULL)",
        params: [`p-${String(index).padStart(3, '0')}`, `Person ${index}`],
      })),
      { sql: "INSERT INTO periods (id, name, start, end, workspace_id) VALUES ('per-1', 'Q1', '2026-01-01', '2026-03-31', 'workspace')", params: [] },
      ...Array.from({ length: 55 }, (_, index) => ({
        sql: `INSERT INTO objectives (id, title, period_id, workspace_id, position)
              VALUES (?1, ?2, 'per-1', 'workspace', ?3)`,
        params: [`o-${String(index).padStart(2, '0')}`, `Objective ${index}`, index],
      })),
      {
        sql: "INSERT INTO edges (id, kind, from_id, to_id, workspace_id) VALUES ('attr-1', 'attribution', 'o-00', 'i-1', 'workspace')",
        params: [],
      },
    ])
    let reads = 0
    let rows = 0
    const watched: Database = {
      ...base,
      all: async <T = Record<string, unknown>>(sql: string, params?: unknown[]) => {
        reads++
        const result = await base.all<T>(sql, params)
        rows += result.length
        return result
      },
      get: async <T = Record<string, unknown>>(sql: string, params?: unknown[]) => {
        reads++
        return base.get<T>(sql, params)
      },
    }
    const caller = {
      db: watched,
      workspaceId: 'workspace',
      user: { id: 'u-admin', name: 'Admin', email: 'admin@example.com', role: 'admin', instanceRole: 'admin' },
      tokenId: 'tok-test',
      scopes: ['boards:read', 'items:read', 'people:read'],
      role: 'admin',
    } as unknown as OpCaller

    reads = 0
    const firstPeople = await listPeople(caller, { limit: 10 })
    expect(firstPeople.ok && firstPeople.value.data).toHaveLength(10)
    expect(firstPeople.ok && firstPeople.value.nextCursor).toBeTruthy()
    expect(reads).toBe(1)
    const allPeople: string[] = []
    let peopleCursor: string | null = firstPeople.ok ? firstPeople.value.nextCursor : null
    allPeople.push(...(firstPeople.ok ? firstPeople.value.data.map((person) => person.id) : []))
    while (peopleCursor) {
      const next = await listPeople(caller, { limit: 10, cursor: peopleCursor })
      if (!next.ok) throw new Error('expected people page')
      allPeople.push(...next.value.data.map((person) => person.id))
      peopleCursor = next.value.nextCursor
    }
    expect(allPeople).toHaveLength(120)
    expect(new Set(allPeople).size).toBe(120)
    expect(allPeople).toEqual([...allPeople].sort())

    const full = await readWorkspace(base, 'workspace', { history: false })
    const graph = { items: full.items, edges: full.edges, links: full.links, placements: full.placements, lanes: full.lanes }
    reads = 0
    rows = 0
    const firstObjectives = await listObjectives(caller, { limit: 10 })
    expect(firstObjectives.ok && firstObjectives.value.data).toHaveLength(10)
    expect(firstObjectives.ok && firstObjectives.value.nextCursor).toBeTruthy()
    expect(reads).toBeLessThanOrEqual(8)
    expect(rows).toBeLessThanOrEqual(30)
    if (!firstObjectives.ok) throw new Error('expected objective page')
    const firstPage = firstObjectives.value
    expect(firstPage.data[0]).toMatchObject({
      id: 'o-00',
      period: { id: 'per-1', name: 'Q1', start: '2026-01-01', end: '2026-03-31' },
    })
    expect((firstPage.data[0] as { completeness: unknown }).completeness).toEqual(objectiveRollup('o-00', graph))
    expect((firstPage.data[1] as { completeness: unknown }).completeness).toBeNull()

    const second = await listObjectives(caller, { limit: 10, cursor: firstPage.nextCursor! })
    if (!second.ok) throw new Error('expected objective page')
    expect(second.value.data[0]).toMatchObject({ id: 'o-10' })
    const seen: string[] = []
    let cursor: string | null = null
    do {
      const page = await listObjectives(caller, { limit: 10, ...(cursor ? { cursor } : {}) })
      if (!page.ok) throw new Error('expected objective page')
      seen.push(...page.value.data.map((objective) => (objective as { id: string }).id))
      cursor = page.value.nextCursor
    } while (cursor)
    expect(seen).toEqual(Array.from({ length: 55 }, (_, index) => `o-${String(index).padStart(2, '0')}`))
  })
})

describe('mapping initiatives from the app route', () => {
  const attributionWorkspace = (): Workspace => {
    const workspace = seeded()
    workspace.items.push(
      item('i-init', { typeId: 't-init' }),
      item('i-kid', { typeId: 't-init' }),
    )
    workspace.edges.push({ id: 'e-init-kid', kind: 'decomposition', from: 'i-init', to: 'i-kid' })
    return workspace
  }

  it('maps and unmaps a root initiative, leaves its parent alone, and reads the mapping back after a reload', async () => {
    const { db, signIn } = await world({}, { workspace: attributionWorkspace() })
    await db.run("INSERT INTO objectives (id, title, workspace_id) VALUES ('o-1', 'Grow', 'workspace')")
    const admin = await signIn('map-admin@example.com', 'admin')

    // A nested initiative inherits its parent's objective: the route refuses it without writing.
    const nested = await admin.call('/api/workspace/objectives/o-1/initiatives/i-kid', { method: 'POST' })
    expect(nested.status).toBe(422)
    expect(((await nested.json()) as { error: string }).error).toContain('top-level initiative')

    const mapped = await admin.call('/api/workspace/objectives/o-1/initiatives/i-init', { method: 'POST' })
    expect(mapped.status).toBe(200)
    expect(await mapped.json()).toMatchObject({ objectiveId: 'o-1', itemId: 'i-init', mapped: true })

    // The workspace read is what a reload adopts: the attribution is there and the parent is unchanged.
    const read = async () =>
      (await (await admin.call('/api/workspace')).json()) as Workspace
    const after = await read()
    expect(after.edges.filter((edge) => edge.kind === 'attribution')).toMatchObject([
      { from: 'o-1', to: 'i-init' },
    ])
    expect(after.edges.filter((edge) => edge.kind === 'decomposition')).toMatchObject([
      { from: 'i-init', to: 'i-kid' },
    ])

    const unmapped = await admin.call('/api/workspace/objectives/o-1/initiatives/i-init', { method: 'DELETE' })
    expect(unmapped.status).toBe(200)
    expect(await unmapped.json()).toMatchObject({ objectiveId: 'o-1', itemId: 'i-init', mapped: false })
    const cleared = await read()
    expect(cleared.edges.some((edge) => edge.kind === 'attribution')).toBe(false)
    expect(cleared.edges.filter((edge) => edge.kind === 'decomposition')).toMatchObject([
      { from: 'i-init', to: 'i-kid' },
    ])
  })

  it('refuses a viewer, and lets an editor attribute from the card drawer', async () => {
    const { db, signIn } = await world({}, { workspace: attributionWorkspace() })
    await db.run("INSERT INTO objectives (id, title, workspace_id) VALUES ('o-1', 'Grow', 'workspace')")
    const viewer = await signIn('map-viewer@example.com', 'viewer')
    const editor = await signIn('map-editor@example.com', 'editor')

    expect((await viewer.call('/api/workspace/objectives/o-1/initiatives/i-init', { method: 'POST' })).status).toBe(403)
    const allowed = await editor.call('/api/workspace/objectives/o-1/initiatives/i-init', { method: 'POST' })
    expect(allowed.status).toBe(200)
  })

  it('refuses another tab while the initiative is open, and accepts the tab holding the pen', async () => {
    const { db, signIn } = await world({}, { workspace: attributionWorkspace() })
    await db.run("INSERT INTO objectives (id, title, workspace_id) VALUES ('o-1', 'Grow', 'workspace')")
    const admin = await signIn('map-lock@example.com', 'admin')

    const pen = await admin.call('/api/workspace/items/i-init/lock', {
      method: 'POST',
      headers: { 'x-kanbantoolkit-tab': 'tab-a' },
    })
    expect(pen.status).toBe(200)

    const other = await admin.call('/api/workspace/objectives/o-1/initiatives/i-init', {
      method: 'POST',
      headers: { 'x-kanbantoolkit-tab': 'tab-b' },
    })
    expect(other.status).toBe(423)

    const same = await admin.call('/api/workspace/objectives/o-1/initiatives/i-init', {
      method: 'POST',
      headers: { 'x-kanbantoolkit-tab': 'tab-a' },
    })
    expect(same.status).toBe(200)
  })
})
