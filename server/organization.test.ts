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
import { parseVocabulary } from './workspace/validate'
import { readVocabulary, writeVocabularyDocument } from './workspace/vocabulary'

const MIGRATIONS = new URL('../migrations/', import.meta.url)

function database(): Database {
  const db = new DatabaseSync(':memory:')
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
  return fromSqlite(db)
}

const base = (): Workspace => ({
  users: [],
  issueTypes: [
    { id: 't-none', name: 'None', color: '#94a3b8' },
    { id: 't-story', name: 'User Story', color: '#0ea5e9' },
    { id: 't-init', name: 'Initiative', color: '#7c3aed' },
  ],
  items: [],
  edges: [],
  links: [],
  objectives: [],
  periods: [],
  keyResults: [],
  boardTemplates: [],
  boardCategories: [{ id: 'cat-eng', name: 'Engineering' }],
  boardLabels: [{ id: 'lbl-customer', name: 'Customer-facing', color: '#0ea5e9' }],
  savedFilters: [],
  collapsedLanes: {},
  boardId: 'b-1',
  boards: [
    {
      id: 'b-1',
      name: 'Atlas',
      band: 'team',
      description: '',
      boardCategoryId: 'cat-eng',
      labelIds: ['lbl-customer'],
    },
  ],
  flows: [],
  lanes: [],
  placements: [],
})

async function signedIn(db: Database, role: 'admin' | 'editor' | 'viewer' = 'admin'): Promise<{ cookie: string }> {
  await db.run('INSERT OR IGNORE INTO users (id, name, email) VALUES (?1, ?2, ?3)', ['u-ada', 'Ada', 'ada@example.com'])
  await db.run('INSERT OR IGNORE INTO instance_members (user_id, role) VALUES (?1, ?2)', ['u-ada', 'admin'])
  await db.run('INSERT OR IGNORE INTO workspace_members (workspace_id, user_id, role) VALUES (?1, ?2, ?3)', [
    'workspace',
    'u-ada',
    role,
  ])
  await db.run('UPDATE workspace_members SET role = ?1 WHERE workspace_id = ?2 AND user_id = ?3', [role, 'workspace', 'u-ada'])
  const session = await issueSession(db, 'u-ada')
  return { cookie: `fl_session=${session.token}` }
}

function instance(db: Database) {
  const app = createApp({ database: () => db, clientIp: () => '203.0.113.7' })
  return (path: string, init?: RequestInit) => app.request(path, init, {})
}

describe('workspace board organization', () => {
  it('round-trips categories, labels and board assignments', async () => {
    const db = database()
    await writeWorkspace(db, base(), 'workspace')
    const read = await readWorkspace(db)
    expect(read.boardCategories).toEqual([{ id: 'general', name: 'General' }, { id: 'cat-eng', name: 'Engineering' }])
    expect(read.boardLabels).toEqual([{ id: 'lbl-customer', name: 'Customer-facing', color: '#0ea5e9' }])
    expect(read.boards[0]).toMatchObject({ boardCategoryId: 'cat-eng', labelIds: ['lbl-customer'] })
  })

  it('records the label pin and leaves a board without a live category in General', async () => {
    const db = database()
    const state = base()
    state.boardCategories = []
    state.boardLabels = []
    await writeWorkspace(db, state, 'workspace')
    const before = await readWorkspace(db)
    // A missing or unknown category is General, never a board with no category.
    expect(before.boards[0].boardCategoryId).toBe('general')
    expect(before.boards[0].labelIds).toBeUndefined()

    const current = await readWorkspace(db)
    const result = await writeVocabularyDocument({
      db,
      workspaceId: 'workspace',
      role: 'admin',
      body: {
        rev: 0,
        issueTypes: current.issueTypes,
        boardTemplates: current.boardTemplates,
        boardCategories: [...(current.boardCategories ?? []), { id: 'cat-eng', name: 'Engineering' }],
        boardLabels: [...(current.boardLabels ?? []), { id: 'lbl-customer', name: 'Customer-facing', color: '#0ea5e9' }],
        periods: current.periods,
        objectives: current.objectives,
        keyResults: current.keyResults,
      },
    })
    expect(result).toMatchObject({ ok: true, value: { changed: ['boardCategories', 'boardLabels'] } })
    const after = await readWorkspace(db)
    expect(after.boards[0]).toMatchObject({ boardCategoryId: 'general', labelIds: ['lbl-customer'] })
    expect((await readVocabulary(db, 'workspace')).boardCategories).toEqual([{ id: 'general', name: 'General' }, { id: 'cat-eng', name: 'Engineering' }])
  })

  it('writes vocabulary and design through their routes, with role, scope and revision checks', async () => {
    const db = database()
    const state = base()
    state.boardCategories = []
    state.boardLabels = []
    await writeWorkspace(db, state, 'workspace')
    const { cookie } = await signedIn(db)
    const request = instance(db)
    const workspace = (await (
      await request('/api/workspace', { headers: { cookie } })
    ).json()) as Workspace & { structureRev: number; vocabularyRev: number }
    expect(workspace.boards[0].boardCategoryId).toBe('general')

    const vocabularyBody = {
      rev: workspace.vocabularyRev,
      issueTypes: workspace.issueTypes,
      boardTemplates: workspace.boardTemplates,
      boardCategories: [{ id: 'general', name: 'General' }, { id: 'cat-eng', name: 'Engineering' }],
      boardLabels: [{ id: 'lbl-customer', name: 'Customer-facing', color: '#0ea5e9' }],
      periods: workspace.periods,
      objectives: workspace.objectives,
      keyResults: workspace.keyResults,
    }
    const vocabularyWrite = await request('/api/workspace/vocabulary', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify(vocabularyBody),
    })
    expect(vocabularyWrite.status).toBe(200)
    expect(await vocabularyWrite.json()).toMatchObject({
      rev: workspace.vocabularyRev + 1,
      changed: ['boardCategories', 'boardLabels'],
    })

    const designBody = {
      rev: workspace.structureRev,
      design: {
        boards: [{ ...workspace.boards[0], boardCategoryId: 'cat-eng', labelIds: ['lbl-customer', 'lbl-customer'] }],
        flows: [],
        lanes: [],
        placements: [],
      },
    }
    const designWrite = await request('/api/workspace/structure', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify(designBody),
    })
    expect(designWrite.status).toBe(200)
    const readBack = (await (await request('/api/workspace', { headers: { cookie } })).json()) as Workspace
    expect(readBack.boards[0]).toMatchObject({ boardCategoryId: 'cat-eng', labelIds: ['lbl-customer'] })

    // Both documents refuse a write based on the revision that has moved.
    const staleVocabulary = await request('/api/workspace/vocabulary', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({ ...vocabularyBody, boardCategories: [{ id: 'general', name: 'General' }, { id: 'cat-ops', name: 'Operations' }] }),
    })
    expect(staleVocabulary.status).toBe(409)
    const staleDesign = await request('/api/workspace/structure', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({ ...designBody, design: { ...designBody.design, boards: [{ ...designBody.design.boards[0], boardCategoryId: 'cat-other' }] } }),
    })
    expect(staleDesign.status).toBe(409)

    // An editor may create boards but may not change their organization or the vocabulary.
    const editor = await signedIn(db, 'editor')
    const afterWrite = (await (
      await request('/api/workspace', { headers: { cookie: editor.cookie } })
    ).json()) as Workspace & { structureRev: number; vocabularyRev: number }
    const refusedVocabulary = await request('/api/workspace/vocabulary', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', cookie: editor.cookie },
      body: JSON.stringify({
        ...vocabularyBody,
        rev: afterWrite.vocabularyRev,
        boardCategories: [...vocabularyBody.boardCategories, { id: 'cat-ops', name: 'Operations' }],
      }),
    })
    expect(refusedVocabulary.status).toBe(403)
    const refusedDesign = await request('/api/workspace/structure', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', cookie: editor.cookie },
      body: JSON.stringify({
        rev: afterWrite.structureRev,
        design: { boards: [{ ...afterWrite.boards[0], boardCategoryId: 'cat-other' }], flows: [], lanes: [], placements: [] },
      }),
    })
    expect(refusedDesign.status).toBe(403)

    // A token without boards:write cannot change organization even when its owner is an administrator.
    const scopeRefusal = await writeVocabularyDocument({
      db,
      workspaceId: 'workspace',
      role: 'admin',
      scopes: ['boards:read'],
      body: { ...vocabularyBody, rev: afterWrite.vocabularyRev, boardCategories: [{ id: 'general', name: 'General' }, { id: 'cat-ops', name: 'Operations' }] },
    })
    expect(scopeRefusal).toMatchObject({
      ok: false,
      failure: { status: 403, code: 'scope_required', details: { scope: 'boards:write', fields: ['boardCategories'] } },
    })
  })

  it('parses vocabulary categories and labels, requiring General and refusing the old placeholder', () => {
    const document = (categories: unknown[], labels: unknown[]) => ({
      issueTypes: [{ id: 't-none', name: 'None', color: '#94a3b8' }],
      boardTemplates: [],
      boardCategories: categories,
      boardLabels: labels,
      periods: [],
      objectives: [],
      keyResults: [],
    })
    expect(
      parseVocabulary(
        document(
          [{ id: 'cat-eng', name: 'Engineering' }, { id: 'general', name: 'General' }],
          [{ id: 'lbl', name: 'Internal', color: '#64748b' }],
        ),
      ),
    ).toMatchObject({
      boardCategories: [{ id: 'general', name: 'General' }, { id: 'cat-eng', name: 'Engineering' }],
      boardLabels: [{ id: 'lbl', name: 'Internal', color: '#64748b' }],
    })
    // General must exist, cannot be renamed, and no category may shadow its name.
    expect(parseVocabulary(document([{ id: 'cat-eng', name: 'Engineering' }], []))).toBeNull()
    expect(parseVocabulary(document([{ id: 'general', name: 'Default' }], []))).toBeNull()
    expect(parseVocabulary(document([{ id: 'general', name: 'General' }, { id: 'cat', name: 'General' }], []))).toBeNull()
    expect(parseVocabulary(document([{ id: 'general', name: 'General' }, { id: 'cat', name: 'general' }], []))).toBeNull()
    expect(parseVocabulary(document([{ id: 'general', name: 'General' }, { id: 'unfiled', name: 'Unfiled' }], []))).toBeNull()
    expect(parseVocabulary(document([{ id: 'general', name: 'General' }, { id: 'cat', name: 'unfiled' }], []))).toBeNull()
  })
})
