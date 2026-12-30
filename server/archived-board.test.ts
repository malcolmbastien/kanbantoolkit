import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { createApp } from './app'
import { issueSession } from './auth/session'
import { fromSqlite } from './sqlite'
import type { Database } from './db'
import type { Workspace } from './workspace/types'
import { readWorkspace } from './workspace/read'
import { writeWorkspace } from './workspace/write'

const MIGRATIONS = new URL('../migrations/', import.meta.url)

function database(): Database {
  const db = new DatabaseSync(':memory:')
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
  return fromSqlite(db)
}

const base = (): Workspace => ({
  users: [{ id: 'u-ada', name: 'Ada' }],
  issueTypes: [
    { id: 't-none', name: 'None', color: '#94a3b8' },
    { id: 't-story', name: 'User Story', color: '#0ea5e9' },
    { id: 't-init', name: 'Initiative', color: '#7c3aed' },
  ],
  items: [
    { id: 'i-old', title: 'Old card', typeId: 't-story', createdAt: 1, rev: 1 },
    { id: 'i-live', title: 'Live card', typeId: 't-story', createdAt: 1, rev: 1 },
  ],
  edges: [],
  links: [],
  objectives: [],
  periods: [],
  keyResults: [],
  boardTemplates: [],
  boardCategories: [
    { id: 'general', name: 'General' },
    { id: 'cat-eng', name: 'Engineering' },
  ],
  boardLabels: [],
  savedFilters: [],
  collapsedLanes: {},
  boardId: 'b-old',
  boards: [
    { id: 'b-old', name: 'Old board', band: 'team', boardCategoryId: 'cat-eng', description: 'Retired.', archived: true, archivedAt: 2 },
    { id: 'b-live', name: 'Live board', band: 'team', boardCategoryId: 'cat-eng', description: '' },
  ],
  flows: [
    { id: 'f-old', boardId: 'b-old', kind: 'cards', name: 'Cards', order: 0 },
    { id: 'f-old-init', boardId: 'b-old', kind: 'initiatives', name: 'Initiatives', order: 0 },
    { id: 'f-live', boardId: 'b-live', kind: 'cards', name: 'Cards', order: 0 },
    { id: 'f-live-init', boardId: 'b-live', kind: 'initiatives', name: 'Initiatives', order: 0 },
  ],
  lanes: [
    { id: 'l-old-root', boardId: 'b-old', parentId: null, order: 0, name: '', orientation: 'columns', flowId: 'f-old' },
    { id: 'l-old', boardId: 'b-old', parentId: 'l-old-root', order: 0, name: 'Backlog', active: undefined, flowId: 'f-old', stage: 'backlog' } as never,
    { id: 'l-old-init-root', boardId: 'b-old', parentId: null, order: 0, name: '', orientation: 'columns', flowId: 'f-old-init' },
    { id: 'l-old-init', boardId: 'b-old', parentId: 'l-old-init-root', order: 0, name: 'Planned', flowId: 'f-old-init', stage: 'notStarted' } as never,
    { id: 'l-live-root', boardId: 'b-live', parentId: null, order: 0, name: '', orientation: 'columns', flowId: 'f-live' },
    { id: 'l-live', boardId: 'b-live', parentId: 'l-live-root', order: 0, name: 'Backlog', flowId: 'f-live', stage: 'backlog' } as never,
    { id: 'l-live-init-root', boardId: 'b-live', parentId: null, order: 0, name: '', orientation: 'columns', flowId: 'f-live-init' },
    { id: 'l-live-init', boardId: 'b-live', parentId: 'l-live-init-root', order: 0, name: 'Planned', flowId: 'f-live-init', stage: 'notStarted' } as never,
  ],
  placements: [
    { id: 'p-old', boardId: 'b-old', itemId: 'i-old', laneId: 'l-old', rank: 0 },
    { id: 'p-live', boardId: 'b-live', itemId: 'i-live', laneId: 'l-live', rank: 0 },
  ],
})

async function signedIn(db: Database): Promise<{ cookie: string }> {
  await db.run('INSERT OR IGNORE INTO users (id, name, email) VALUES (?1, ?2, ?3)', ['u-ada', 'Ada', 'ada@example.com'])
  await db.run('INSERT OR IGNORE INTO instance_members (user_id, role) VALUES (?1, ?2)', ['u-ada', 'admin'])
  await db.run('INSERT OR IGNORE INTO workspace_members (workspace_id, user_id, role) VALUES (?1, ?2, ?3)', [
    'workspace',
    'u-ada',
    'admin',
  ])
  const session = await issueSession(db, 'u-ada')
  return { cookie: `fl_session=${session.token}` }
}

function instance(db: Database) {
  const app = createApp({ database: () => db, clientIp: () => '203.0.113.7' })
  return (path: string, init?: RequestInit) => app.request(path, init, {})
}

describe('archived boards are read-only on the server', () => {
  it('refuses design, item and note writes while archived, and allows unarchiving', async () => {
    const db = database()
    await writeWorkspace(db, base(), 'workspace')
    const { cookie } = await signedIn(db)
    const request = instance(db)
    const state = (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace & {
      structureRev: number
      vocabularyRev: number
    }
    const design = {
      rev: state.structureRev,
      design: {
        boards: state.boards,
        flows: state.flows,
        lanes: state.lanes,
        placements: state.placements,
      },
    }

    // Changing an archived board's properties or its design is refused whole.
    const renamed = {
      ...design,
      design: { ...design.design, boards: state.boards.map((b) => (b.id === 'b-old' ? { ...b, name: 'Edited' } : b)) },
    }
    const refusedRename = await request('/api/workspace/structure', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify(renamed),
    })
    expect(refusedRename.status).toBe(409)
    expect(await refusedRename.json()).toMatchObject({ code: 'board_archived', boardId: 'b-old' })
    const laneEdit = {
      ...design,
      design: { ...design.design, lanes: state.lanes.map((l) => (l.id === 'l-old' ? { ...l, name: 'Changed' } : l)) },
    }
    expect(
      (
        await request('/api/workspace/structure', {
          method: 'PUT',
          headers: { 'content-type': 'application/json', cookie },
          body: JSON.stringify(laneEdit),
        })
      ).status,
    ).toBe(409)

    // Card edits and notes on an archived board are refused.
    const oldItem = state.items.find((i) => i.id === 'i-old')!
    const edit = await request('/api/workspace/items/i-old', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({ item: { ...oldItem, title: 'Changed' }, baseRev: oldItem.rev ?? 0 }),
    })
    expect(edit.status).toBe(409)
    expect(await edit.json()).toMatchObject({ code: 'board_archived' })
    const note = await request('/api/workspace/items/i-old', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({
        item: { ...oldItem, log: [...(oldItem.log ?? []), { id: 'n1', at: 2, kind: 'noted', note: 'hello', by: 'u-ada' }] },
        baseRev: oldItem.rev ?? 0,
      }),
    })
    expect(note.status).toBe(409)

    // Unarchiving on its own succeeds; the same lane edit is then accepted.
    const unarchived = state.boards.map((b) => {
      if (b.id !== 'b-old') return b
      const { archived: _a, archivedAt: _at, ...rest } = b
      return rest
    })
    const unarchive = await request('/api/workspace/structure', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({ rev: state.structureRev, design: { ...design.design, boards: unarchived } }),
    })
    expect(unarchive.status).toBe(200)
    const afterUnarchive = (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace & {
      structureRev: number
    }
    const edited = await request('/api/workspace/structure', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({
        rev: afterUnarchive.structureRev,
        design: {
          boards: afterUnarchive.boards,
          flows: afterUnarchive.flows,
          lanes: afterUnarchive.lanes.map((l) => (l.id === 'l-old' ? { ...l, name: 'Backlog!' } : l)),
          placements: afterUnarchive.placements,
        },
      }),
    })
    expect(edited.status).toBe(200)
    const updated = await readWorkspace(db, 'workspace')
    expect(updated.lanes.find((l) => l.id === 'l-old')?.name).toBe('Backlog!')
  })
})
