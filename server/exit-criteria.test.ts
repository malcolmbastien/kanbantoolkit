import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { createApp } from './app'
import type { Database } from './db'
import { fromSqlite } from './sqlite'
import type { CriterionCheck, ExitCriterion, Item, ItemLogEntry, Lane } from '../src/domain/types'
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

const board = { id: 'b-1', name: 'Atlas', band: 'team', description: '' }
const flow = { id: 'f-1', boardId: 'b-1', kind: 'cards', name: 'Cards', order: 0 }
const root: Lane = { id: 'l-root', boardId: 'b-1', parentId: null, order: 0, name: 'Doing', flowId: 'f-1', stage: 'inProgress' }
const cellOf = (extra: Record<string, unknown> = {}): Lane =>
  ({ id: 'l-cell', boardId: 'b-1', parentId: 'l-root', order: 0, name: 'Review', flowId: 'f-1', ...extra }) as Lane

const criterion = (n: number): ExitCriterion => ({ id: `k${n}`, text: `Criterion ${n}` })

async function server() {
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
  const headers = { 'content-type': 'application/json', cookie: signedIn }
  const me = (await db.get<{ id: string }>("SELECT id FROM users WHERE email = 'ada@example.com'"))!.id

  const workspace = async () => (await (await request('/api/workspace', { headers: { cookie: signedIn } })).json()) as Workspace & { structureRev: number }
  const cell = async () => (await workspace()).lanes.find((lane) => lane.id === 'l-cell')

  /** Writes the board design as the web client does: the revision it read, then the whole design. */
  async function design(lanes: Lane[]) {
    const { structureRev } = await workspace()
    const response = await request('/api/workspace/structure', {
      method: 'PUT',
      headers,
      body: JSON.stringify({ rev: structureRev, design: { boards: [board], flows: [flow], lanes, placements: [] } }),
    })
    expect(response.status).toBe(200)
  }

  /** Brings a whole workspace in, which the server only accepts while it has no board. */
  async function importLanes(lanes: Lane[]) {
    const response = await request('/api/workspace/import', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        boards: [board],
        flows: [flow],
        lanes,
        items: [],
        users: [],
        issueTypes: [{ id: 't-card', name: 'Card', color: '#3b82f6' }],
        edges: [],
        links: [],
        objectives: [],
        periods: [],
        keyResults: [],
        boardTemplates: [],
        placements: [],
        savedFilters: [],
        collapsedLanes: {},
        boardId: 'b-1',
      }),
    })
    expect(response.status).toBe(200)
  }

  const card = (id: string, extra: Partial<Item> = {}): Item => ({
    id,
    title: `Card ${id}`,
    typeId: 't-card',
    createdAt: 1_700_000_000_000,
    ...extra,
  })

  async function read(id: string): Promise<Item | undefined> {
    return (await workspace()).items.find((item) => item.id === id)
  }

  async function readLog(id: string): Promise<ItemLogEntry[]> {
    const response = await request(`/api/workspace/items/${id}/log`, { headers: { cookie: signedIn } })
    expect(response.status).toBe(200)
    return ((await response.json()) as { entries: ItemLogEntry[] }).entries
  }

  async function write(item: Item, baseRev = 0) {
    const response = await request(`/api/workspace/items/${item.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ baseRev, item }),
    })
    expect(response.status).toBe(200)
  }

  return { cell, design, importLanes, card, read, readLog, write, me }
}

describe('a cell’s kind and exit criteria', () => {
  it('keeps kind and exit criteria through a design write', async () => {
    const { design, cell } = await server()
    await design([root, cellOf({ kind: 'queue', exitCriteria: [criterion(1), criterion(2)] })])
    const stored = await cell()
    expect(stored?.kind).toBe('queue')
    expect(stored?.exitCriteria).toEqual([criterion(1), criterion(2)])

    // The same cell, written again without them, has neither: a design write is a whole design.
    await design([root, cellOf()])
    const bare = await cell()
    expect(bare?.kind).toBeUndefined()
    expect(bare?.exitCriteria).toBeUndefined()
  })

  it('keeps them through an import', async () => {
    const { importLanes, cell } = await server()
    await importLanes([root, cellOf({ kind: 'active', exitCriteria: [criterion(1)] })])
    const stored = await cell()
    expect(stored?.kind).toBe('active')
    expect(stored?.exitCriteria).toEqual([criterion(1)])
  })

  it('drops a kind it does not know and criteria past the limit', async () => {
    const { design, cell } = await server()
    const sixty = Array.from({ length: 60 }, (_, n) => criterion(n))
    await design([root, cellOf({ kind: 'pause', exitCriteria: sixty })])
    const stored = await cell()
    expect(stored?.kind).toBeUndefined()
    expect(stored?.exitCriteria).toHaveLength(50)
    expect(stored?.exitCriteria?.[0]).toEqual(criterion(0))
  })

  it('applies the same checks to an import', async () => {
    const { importLanes, cell } = await server()
    const sixty = Array.from({ length: 60 }, (_, n) => criterion(n))
    await importLanes([root, cellOf({ kind: 'pause', exitCriteria: sixty })])
    const stored = await cell()
    expect(stored?.kind).toBeUndefined()
    expect(stored?.exitCriteria).toHaveLength(50)
  })

  it('judges the criteria as they were sent, not as they would look cut to the limit', async () => {
    const { design, cell } = await server()
    // Ten entries that are not criteria come first. Cutting the list at 50 before looking would
    // keep only 40 real ones; looking first keeps all 50.
    const junk = [null, 'text', 4, {}, { id: 'x' }, { text: 'no id' }, { id: '', text: 'blank id' }, { id: ' ', text: 'blank id' }, { id: 'y', text: 7 }, []]
    const real = Array.from({ length: 55 }, (_, n) => criterion(n))
    const long = 'x'.repeat(2_500)
    await design([root, cellOf({ exitCriteria: [...junk, { id: 'k0', text: 'a repeat of the first id' }, { id: 'long', text: long }, ...real] as unknown as ExitCriterion[] })])
    const stored = await cell()
    expect(stored?.exitCriteria).toHaveLength(50)
    // The first with an id wins, so the repeat of `k0` is the one that was never kept.
    expect(stored?.exitCriteria?.[0]).toEqual({ id: 'k0', text: 'a repeat of the first id' })
    // A text is cut to 2,000 characters rather than refused.
    expect(stored?.exitCriteria?.[1]).toEqual({ id: 'long', text: 'x'.repeat(2_000) })
    expect(new Set(stored?.exitCriteria?.map((entry) => entry.id)).size).toBe(50)
  })
})

describe('criteria checks on a card', () => {
  const check = (n: number): CriterionCheck => ({ criterionId: `k${n}`, at: 1_700_000_000_000 + n, by: 'u1', note: `note ${n}` })

  it('keeps criteria checks when only the title changes, attributed to the caller', async () => {
    const { card, read, write, me } = await server()
    await write(card('i1', { criteriaChecks: [check(1), { criterionId: 'k2', at: 5 }] }))
    const before = await read('i1')
    expect(before?.criteriaChecks).toEqual([{ ...check(1), by: me }, { criterionId: 'k2', at: 5, by: me }])
    await write({ ...before!, title: 'Renamed' }, before!.rev ?? 0)
    const after = await read('i1')
    expect(after?.title).toBe('Renamed')
    expect(after?.criteriaChecks).toEqual([{ ...check(1), by: me }, { criterionId: 'k2', at: 5, by: me }])
  })

  it('keeps one check per criterion and no more than 500', async () => {
    const { card, read, write, me } = await server()
    // Junk first, then a repeat of the first id, then 600 real ones: the ceiling counts what is kept.
    const sent = [
      'nope',
      { criterionId: 'k0' },
      { at: 1 },
      { criterionId: 'k0', at: 1, by: 'first' },
      { criterionId: 'k0', at: 2, by: 'second' },
      ...Array.from({ length: 600 }, (_, n) => ({ criterionId: `k${n + 1}`, at: n })),
    ]
    await write(card('i1', { criteriaChecks: sent as unknown as CriterionCheck[] }))
    const stored = (await read('i1'))?.criteriaChecks
    expect(stored).toHaveLength(500)
    expect(stored?.[0]).toEqual({ criterionId: 'k0', at: 1, by: me })
    expect(new Set(stored?.map((entry) => entry.criterionId)).size).toBe(500)
  })

  it('keeps a criterion tick’s history entry through the card write, attributed to the caller', async () => {
    const { card, read, readLog, write, me } = await server()
    const entry = { id: 'l-tick', at: 1_700_000_000_000, kind: 'edited' as const, note: 'Ticked exit criterion “Ready for review”', by: 'u1' }
    await write(card('i1', { criteriaChecks: [{ criterionId: 'k1', at: entry.at, by: 'u1' }], log: [entry] }))
    const stored = await read('i1')
    expect(stored?.criteriaChecks).toEqual([{ criterionId: 'k1', at: entry.at, by: me }])
    expect(await readLog('i1')).toEqual([{ ...entry, by: me }])
  })

  it('stores nothing for a list with no real check', async () => {
    const { card, read, write } = await server()
    await write(card('i1', { criteriaChecks: [{ criterionId: '', at: 1 }] }))
    expect((await read('i1'))?.criteriaChecks).toBeUndefined()
  })
})
