import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import { createApp } from '../../server/app.ts'
import type { Database } from '../../server/db.ts'
import { fromSqlite } from '../../server/sqlite.ts'
import { parseWorkspace } from '../../server/workspace/validate.ts'
import { readDesign } from '../../server/workspace/structure.ts'
import type { Workspace } from '../../server/workspace/types.ts'
import { NONE_TYPE_ID } from '../../src/domain/board.ts'
import { FATAL, assertComplete, assertNothingCut, buildBericht, convert, describeError, summaryLines } from './convert.ts'
import { readExport } from './read.ts'
import type { KzCard, KzExport } from './types.ts'

const DIR = fileURLToPath(new URL('./', import.meta.url))
const FIXTURE = join(DIR, 'fixture')
const ROOT = fileURLToPath(new URL('../../', import.meta.url))

/** The fixture, converted; `change` may alter the loaded export first. */
function run(change?: (exp: KzExport) => void, boards = [20]) {
  const exp = readExport(FIXTURE)
  change?.(exp)
  return { exp, ...convert(exp, { boards }) }
}

function replace(exp: KzExport, id: number, changes: Partial<KzCard>) {
  exp.cards = exp.cards.map((c) => (c.id === id ? { ...c, ...changes } : c))
}

describe('convert', () => {
  it('builds a workspace the server reads without losing anything', () => {
    const { workspace } = run()
    const parsed = parseWorkspace(JSON.parse(JSON.stringify(workspace)))!
    expect(parsed).not.toBeNull()
    for (const name of ['items', 'lanes', 'flows', 'placements', 'edges', 'links', 'boards', 'users', 'issueTypes'] as const) {
      expect(parsed[name].length, name).toBe(workspace[name].length)
    }
    expect(workspace.items.length).toBeGreaterThan(10)
    expect(workspace.edges.length).toBeGreaterThan(0)
    expect(workspace.links.length).toBeGreaterThan(0)
    // Item by item, the parser gives back what was written.
    expect(parsed.items).toEqual(JSON.parse(JSON.stringify(workspace.items)))

    const design = readDesign(parsed)!
    expect(design.lanes).toHaveLength(workspace.lanes.length)
    expect(design.placements).toHaveLength(workspace.placements.length)
    // Every list the type asks for is there, empty where the export has nothing.
    expect(workspace).toMatchObject({ objectives: [], keyResults: [], periods: [], boardTemplates: [], savedFilters: [], collapsedLanes: {} })
    expect(workspace.boardId).toBe('kz-board-20')
  })

  it('carries the Toolkit\'s "no type" once, and every type an item uses', () => {
    const { workspace } = run()
    expect(workspace.issueTypes.filter((t) => t.id === NONE_TYPE_ID)).toHaveLength(1)
    const known = new Set(workspace.issueTypes.map((t) => t.id))
    expect(workspace.items.every((i) => known.has(i.typeId))).toBe(true)
    expect(workspace.items.some((i) => i.typeId === NONE_TYPE_ID)).toBe(true)
  })

  it('takes the items and placements of the links step, and the kinds the cards step added', () => {
    const { workspace } = run()
    expect(workspace.items.find((i) => i.id === 'kz-card-101')?.relatedIds).toEqual(['kz-card-102', 'kz-card-103'])
    expect(workspace.boards[0]!.initiativeTypes?.length).toBeGreaterThan(0)
  })

  it('has exactly one initiatives flow per board and a place for every card', () => {
    const { workspace } = run()
    expect(workspace.flows.filter((f) => f.kind === 'initiatives')).toHaveLength(1)
    expect(new Set(workspace.placements.map((p) => p.itemId))).toEqual(new Set(workspace.items.map((i) => i.id)))
  })

  it('refuses to write when the server would cut a list', () => {
    // 201 subtasks: the cards step says `checkliste_gekuerzt`, which is fatal here (the code guard).
    expect(() =>
      run((exp) => {
        const card = exp.cards.find((c) => c.id === 102)!
        const tasks = Array.from({ length: 201 }, (_, i) => ({ ...card.subtasks[0]!, id: 9000 + i, position: i }))
        replace(exp, 102, { subtasks: tasks })
      }),
    ).toThrowError(/checkliste_gekuerzt: 102 \(201\), limit 200 checklist entries/)
  })

  it('catches a cut no code announced, by comparing the lengths (the length guard)', () => {
    // 201 tags on one card: the earlier steps keep them all, the server parser keeps 200.
    expect(() =>
      run((exp) => {
        exp.tags = Array.from({ length: 201 }, (_, i) => ({ ...exp.tags[0]!, id: 7000 + i }))
        replace(exp, 112, { tagIds: exp.tags.map((t) => t.id) })
      }),
    ).toThrowError('Card 112: the server would keep 200 of 201 tagIds (limit 200)')
  })

  describe('treats a cut that an earlier step reports as fatal, naming the id and the limit', () => {
    const column = (exp: KzExport, id: number) => exp.structures.get(20)!.columns.find((c) => c.id === id)!
    const cases: [string, (exp: KzExport) => void, RegExp][] = [
      [
        'verlauf_gekuerzt',
        (exp) => {
          const base = exp.comments.get(106)![0]!
          exp.comments.set(106, Array.from({ length: 2_001 }, (_, i) => ({ ...base, id: 8000 + i, createdAt: `2026-02-01T10:00:00Z` })))
          replace(exp, 106, { commentCount: 2_001 })
        },
        /^verlauf_gekuerzt: 106 \(\d+\), limit 2000 history entries$/,
      ],
      [
        'haken_gekuerzt',
        (exp) => {
          const tick = exp.cards.find((c) => c.id === 108)!.checkedCriteria[0]!
          replace(exp, 108, { checkedCriteria: Array.from({ length: 501 }, (_, i) => ({ ...tick, itemId: 6000 + i })) })
        },
        /^haken_gekuerzt: 108 \(501\), limit 500 ticked criteria$/,
      ],
      [
        'kriterien_ueber_grenze',
        (exp) => {
          const items = Array.from({ length: 51 }, (_, i) => ({ id: 6500 + i, columnId: 1006, text: `c${i}`, position: i }))
          exp.structures.get(20)!.checklistItems.push(...items)
          column(exp, 1006).checklistItemIds = items.map((i) => i.id)
        },
        /^kriterien_ueber_grenze: 1006 \(51\), limit 50 exit criteria$/,
      ],
      [
        'zellen_ueber_grenze',
        (exp) => {
          const base = column(exp, 1001)
          exp.structures.get(20)!.columns.push(...Array.from({ length: 1_100 }, (_, i) => ({ ...base, id: 20_000 + i, checklistItemIds: [] })))
        },
        /^zellen_ueber_grenze: gesamt \(\d+\), limit 2000 cells$/,
      ],
      [
        'verwandt_ausgelassen',
        (exp) => {
          const base = exp.cards.find((c) => c.id === 112)!
          const others = Array.from({ length: 201 }, (_, i) => ({ ...base, id: 5_000 + i, linkedCards: [], position: i + 10 }))
          exp.cards = [
            ...exp.cards.map((c) => (c.id === 112 ? { ...c, linkedCards: others.map((o) => ({ cardId: o.id, type: 'relative' as const })) } : c)),
            ...others,
          ]
        },
        /^verwandt_ausgelassen: 112-\d+, limit 200 related cards/,
      ],
    ]
    it.each(cases)('%s', (_code, change, message) => {
      expect(() => run(change)).toThrowError(message)
    })

    it('lists every fatal code, with a limit or a reason', () => {
      expect(Object.keys(FATAL).sort()).toEqual(['checkliste_gekuerzt', 'haken_gekuerzt', 'karte_ohne_platz', 'kriterien_ueber_grenze', 'verlauf_gekuerzt', 'verwandt_ausgelassen', 'zellen_ueber_grenze'])
    })
  })

  it('keeps shortened texts as warnings and returns the over-long descriptions', () => {
    const { report, oversized, workspace } = run()
    expect(oversized.map((o) => o.cardId)).toEqual([107])
    expect(report.warnings.some((w) => w.code === 'beschreibung_gekuerzt' && w.ref === '107')).toBe(true)
    expect(workspace.items.find((i) => i.id === 'kz-card-107')!.description!.length).toBeLessThanOrEqual(20_000)

    const { report: clipped } = run((exp) => replace(exp, 112, { title: 'x'.repeat(400) }))
    expect(clipped.warnings.some((w) => w.code === 'text_gekuerzt' && w.ref === '112')).toBe(true)
  })

  it('refuses boards the export does not have', () => {
    expect(() => run(undefined, [999])).toThrowError('Board 999 is not in the export')
    expect(() => run(undefined, [20, 999])).toThrowError('Board 999 is not in the export')
    expect(() => run(undefined, [])).toThrowError('No board to convert')
  })

  it('is deterministic: the same export gives the same files', () => {
    const a = run()
    const b = run()
    expect(JSON.stringify(a.workspace)).toBe(JSON.stringify(b.workspace))
    expect(JSON.stringify(buildBericht(a))).toBe(JSON.stringify(buildBericht(b)))
  })

  it('gives the same report on any day: a finished live card is named by its column and time, not by its age', () => {
    const on = (iso: string) => {
      const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.parse(iso))
      try {
        return JSON.stringify(buildBericht(run()))
      } finally {
        clock.mockRestore()
      }
    }
    expect(on('2026-01-18T00:00:00Z')).toBe(on('2031-06-01T00:00:00Z'))
  })
})

describe('the guards on the assembled workspace', () => {
  const copy = () => JSON.parse(JSON.stringify(run().workspace)) as Workspace

  it('passes the converted fixture', () => {
    const ws = copy()
    expect(() => assertComplete(ws)).not.toThrow()
    expect(() => assertNothingCut(ws)).not.toThrow()
  })

  it('refuses a card without a placement', () => {
    const ws = copy()
    ws.placements = ws.placements.filter((p) => p.itemId !== 'kz-card-112')
    expect(() => assertComplete(ws)).toThrowError('Card 112 has no place')
  })

  it('refuses a board with two initiatives flows, and one with none', () => {
    const two = copy()
    two.flows.push({ ...two.flows.find((f) => f.kind === 'initiatives')!, id: 'kz-flow-extra' })
    expect(() => assertComplete(two)).toThrowError('Board kz-board-20 has 2 initiatives flows, not one')
    const none = copy()
    none.flows = none.flows.filter((f) => f.kind !== 'initiatives')
    expect(() => assertComplete(none)).toThrowError('Board kz-board-20 has 0 initiatives flows, not one')
  })

  it('refuses a card the server would change, naming the card and the field but not the value', () => {
    const upper = copy()
    upper.items.find((i) => i.id === 'kz-card-102')!.color = 'E67E22'
    expect(() => assertNothingCut(upper)).toThrowError('Card 102: the server would change the field color')
    const long = copy()
    long.items.find((i) => i.id === 'kz-card-112')!.title = 'T'.repeat(301)
    expect(() => assertNothingCut(long)).toThrowError('Card 112: the server would change the field title')
    try {
      assertNothingCut(long)
    } catch (error) {
      expect((error as Error).message).not.toContain('TTTT')
    }
  })
})

describe('the report', () => {
  /** Every text of the export that must never show up in what is written or printed. */
  function secrets(exp: KzExport): string[] {
    const texts = [
      ...exp.cards.flatMap((c) => [c.title, c.description, c.blockComment, c.discardComment, ...c.subtasks.map((s) => s.description)]),
      ...[...exp.comments.values()].flat().map((c) => c.text),
      ...exp.users.flatMap((u) => [u.realName, u.username]),
      ...exp.boards.map((b) => b.name),
      ...exp.tags.map((t) => t.label),
      ...exp.cardTypes.map((t) => t.name),
    ]
    return [...new Set(texts.filter((t): t is string => typeof t === 'string' && t.length >= 5))]
  }

  it('reports counts per board and no titles', () => {
    const result = run()
    const bericht = buildBericht(result)
    const text = JSON.stringify(bericht) + summaryLines(bericht).join('\n')
    for (const secret of secrets(result.exp)) expect(text, secret).not.toContain(secret)
    expect(secrets(result.exp).length).toBeGreaterThan(10)

    const { workspace } = result
    const board = bericht.boards['kz-board-20']!
    const states = (s: (i: (typeof workspace.items)[number]) => boolean) => workspace.items.filter(s).length
    expect(board.karten).toEqual({
      laufend: states((i) => !i.archived),
      archiviert: states((i) => !!i.archived && !i.discarded),
      verworfen: states((i) => !!i.discarded),
      gesamt: workspace.items.length,
    })
    expect(board.karten).toEqual({ laufend: 12, archiviert: 3, verworfen: 1, gesamt: 16 })
    expect(board.ablaeufe).toBe(workspace.flows.length)
    expect(board.zellen).toBe(workspace.lanes.filter((l) => !workspace.lanes.some((m) => m.parentId === l.id)).length)
    expect(board.checklistenpunkte).toBe(workspace.items.reduce((n, i) => n + (i.checklist?.length ?? 0), 0))
    expect(board.checklistenpunkte).toBe(3)
    expect(board.kriterien).toBe(workspace.lanes.reduce((n, l) => n + (l.exitCriteria?.length ?? 0), 0))
    expect(board.kriterien).toBeGreaterThan(0)
    expect(board.haken).toBe(workspace.items.reduce((n, i) => n + (i.criteriaChecks?.length ?? 0), 0))
    expect(board.haken).toBe(3)
    expect(board.kanten).toBe(workspace.edges.length)
    expect(board.abhaengigkeiten).toBe(workspace.links.length)
    expect(board.verwandtePaare).toBe(workspace.items.reduce((n, i) => n + (i.relatedIds?.length ?? 0), 0) / 2)
    expect(bericht.gesamt).toMatchObject({ karten: board.karten, zellen: board.zellen, kanten: board.kanten, personen: workspace.users.length })
    expect(bericht.warnungen).toEqual(result.report.warnings)
    expect(bericht.zaehler).toEqual(result.report.counts)
    expect(bericht.ueberlang).toEqual([107])
    // A counter stays a number; the cards it is about are warnings with the same code.
    expect(bericht.zaehler.fertig_laufend).toBe(1)
    expect(bericht.warnungen.filter((w) => w.code === 'fertig_laufend')).toEqual([{ code: 'fertig_laufend', ref: '108' }])
    expect(bericht.zaehler.bild_entfaellt).toBe(1)
    expect(bericht.warnungen.filter((w) => w.code === 'bild_entfaellt')).toEqual([{ code: 'bild_entfaellt', ref: '110' }])
    for (const [code, n] of Object.entries(bericht.zaehler)) expect(typeof n, code).toBe('number')
  })

  it('summarises the warnings per code', () => {
    const lines = summaryLines(buildBericht(run()))
    expect(lines[0]).toMatch(/^kz-board-20: 16 Karten/)
    expect(lines.some((l) => /^ {2}beschreibung_gekuerzt: 1$/.test(l))).toBe(true)
  })

  it('shortens an error that quotes the file, and keeps ids and limits', () => {
    expect(describeError(new Error('Cannot parse /x/boards.json: Unexpected token \'a\', "secret title" is not valid JSON'))).toBe('Cannot parse /x/boards.json')
    expect(describeError(new Error('Card 5: limit\n200'))).toBe('Card 5: limit 200')
  })
})

describe('the import', () => {
  const MIGRATIONS = new URL('../../migrations/', import.meta.url)
  function database(): Database {
    const db = new DatabaseSync(':memory:')
    for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
      db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
    }
    return fromSqlite(db)
  }

  it('imports into an empty instance', async () => {
    // Card 102 gets what the fixture only has on 101: ticked criteria. It has a colour, checklist details and related cards already.
    const { workspace } = run((exp) => replace(exp, 102, { checkedCriteria: exp.cards.find((c) => c.id === 101)!.checkedCriteria }))
    const db = database()
    const app = createApp({ database: () => db, clientIp: () => '203.0.113.9' })
    const request = (path: string, init: RequestInit = {}) => app.request(path, init, { AUTH_DEV: '1' })
    const login = await request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com' }),
    })
    const cookie = `fl_session=${(login.headers.get('set-cookie') ?? '').match(/fl_session=([^;]+)/)?.[1] ?? ''}`

    const imported = await request('/api/workspace/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify(workspace),
    })
    expect(imported.status).toBe(200)
    expect(((await imported.json()) as { imported: unknown }).imported).toEqual({ boards: workspace.boards.length, items: workspace.items.length })

    const read = await request('/api/workspace', { headers: { cookie } })
    expect(read.status).toBe(200)
    const back = (await read.json()) as Workspace
    expect(back.boards).toHaveLength(workspace.boards.length)
    expect(back.items).toHaveLength(workspace.items.length)
    expect(back.lanes).toHaveLength(workspace.lanes.length)
    expect(back.flows).toHaveLength(workspace.flows.length)
    expect(back.placements).toHaveLength(workspace.placements.length)
    expect(back.edges).toHaveLength(workspace.edges.length)
    expect(back.links).toHaveLength(workspace.links.length)

    const card = (items: Workspace['items'], id: number) => items.find((i) => i.id === `kz-card-${id}`)!
    // Colour and checklist details (102), criteria ticks and their notes (101), related cards (101, 103).
    expect(card(back.items, 102).color).toBe('e67e22')
    expect(card(back.items, 102).checklist).toEqual(card(workspace.items, 102).checklist)
    expect(card(back.items, 102).checklist!.some((e) => e.assigneeId && e.dueDate && e.doneAt)).toBe(true)
    expect(card(back.items, 101).criteriaChecks).toEqual(card(workspace.items, 101).criteriaChecks)
    expect(card(back.items, 101).criteriaChecks!.length).toBeGreaterThan(0)
    expect(card(back.items, 101).relatedIds).toEqual(card(workspace.items, 101).relatedIds)
    expect(card(back.items, 101).relatedIds!.length).toBeGreaterThan(0)
    expect(card(back.items, 103).relatedIds).toContain('kz-card-101')

    // One card with colour, checklist details, ticks and related cards, whole. Left out: `log`, which the
    // workspace read does not return (history is read on its own), and `rev` when the export gave the card none (the server counts it).
    const sent = JSON.parse(JSON.stringify(card(workspace.items, 102))) as Record<string, unknown>
    const got = { ...card(back.items, 102) } as Record<string, unknown>
    expect(sent.color).toBe('e67e22')
    expect((sent.checklist as unknown[]).length).toBeGreaterThan(0)
    expect((sent.criteriaChecks as unknown[]).length).toBeGreaterThan(0)
    expect((sent.relatedIds as unknown[]).length).toBeGreaterThan(0)
    if (!('rev' in sent)) delete got.rev
    delete sent.log
    expect(got).toEqual(sent)

    // A cell with a kind and exit criteria (1006 has three, 1004 is an activity, 1005 a queue).
    const cell = back.lanes.find((l) => l.id === 'kz-col-1006-11')!
    expect(cell.exitCriteria).toEqual(workspace.lanes.find((l) => l.id === 'kz-col-1006-11')!.exitCriteria)
    expect(cell.exitCriteria).toHaveLength(3)
    expect(back.lanes.find((l) => l.id === 'kz-col-1005-12')!.kind).toBe('queue')
    expect(back.lanes.find((l) => l.id === 'kz-col-1004-11')!.kind).toBe('activity')
  })

  it('serves the imported history of a card with comments over the log route', async () => {
    const { workspace, exp } = run()
    const db = database()
    const app = createApp({ database: () => db, clientIp: () => '203.0.113.9' })
    const request = (path: string, init: RequestInit = {}) => app.request(path, init, { AUTH_DEV: '1' })
    const login = await request('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'ada@example.com' }),
    })
    const cookie = `fl_session=${(login.headers.get('set-cookie') ?? '').match(/fl_session=([^;]+)/)?.[1] ?? ''}`
    const imported = await request('/api/workspace/import', { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(workspace) })
    expect(imported.status).toBe(200)

    // Card 106 has a comment file with two comments.
    const sent = workspace.items.find((i) => i.id === 'kz-card-106')!.log!
    const read = await request('/api/workspace/items/kz-card-106/log?limit=100', { headers: { cookie } })
    expect(read.status).toBe(200)
    const page = (await read.json()) as { entries: { id: string; kind: string; note?: string; at: number }[]; total: number; nextCursor: string | null }
    expect(page.total).toBe(sent.length)
    expect(page.entries).toHaveLength(sent.length)
    expect(page.nextCursor).toBeNull()
    // The route answers newest first.
    expect([...page.entries].reverse().map((e) => [e.id, e.kind, e.at])).toEqual(sent.map((e) => [e.id, e.kind, e.at]))
    const comments = exp.comments.get(106)!.map((c) => c.text)
    expect(comments).toHaveLength(2)
    expect(page.entries.filter((e) => e.kind === 'noted').map((e) => e.note).reverse()).toEqual(comments)
  })
})

describe('the command', () => {
  const tsx = join(ROOT, 'node_modules/.bin/tsx')
  const cli = (...args: string[]) => spawnSync(tsx, [join(DIR, 'cli.ts'), ...args], { encoding: 'utf8', cwd: ROOT })
  const temp = () => mkdtempSync(join(tmpdir(), 'kz-cli-'))

  it('writes the three outputs and prints numbers, not texts', () => {
    const out = temp()
    try {
      const done = cli('konvertieren', '--export', FIXTURE, '--boards', '20', '--out', join(out, 'neu'))
      expect(done.status, done.stderr).toBe(0)
      expect(done.stdout).toContain('kz-board-20: 16 Karten')
      expect(done.stdout).toContain(join(out, 'neu', 'workspace.json'))
      const files = readdirSync(join(out, 'neu')).sort()
      expect(files).toEqual(['bericht.json', 'ueberlang', 'workspace.json'])
      expect(readdirSync(join(out, 'neu', 'ueberlang'))).toEqual(['107.html'])
      const workspace = JSON.parse(readFileSync(join(out, 'neu', 'workspace.json'), 'utf8')) as Workspace
      expect(workspace.items).toHaveLength(16)
      expect(JSON.parse(readFileSync(join(out, 'neu', 'bericht.json'), 'utf8')).ueberlang).toEqual([107])
      // A second run gives the same bytes.
      const again = cli('konvertieren', '--export', FIXTURE, '--boards', '20', '--out', join(out, 'zwei'))
      expect(again.status).toBe(0)
      for (const name of ['workspace.json', 'bericht.json']) {
        expect(readFileSync(join(out, 'zwei', name), 'utf8')).toBe(readFileSync(join(out, 'neu', name), 'utf8'))
      }
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })

  it('replaces the last run as a whole and leaves other files alone', () => {
    const out = temp()
    try {
      const args = ['konvertieren', '--export', FIXTURE, '--boards', '20', '--out', out]
      expect(cli(...args).status).toBe(0)
      // A later run shortens fewer descriptions: what the first run left behind must not stay.
      writeFileSync(join(out, 'ueberlang', '999.html'), 'stale')
      writeFileSync(join(out, 'anhaenge-bericht.json'), '{}')
      writeFileSync(join(out, 'workspace.json'), 'old')
      expect(cli(...args).status).toBe(0)
      expect(readdirSync(join(out, 'ueberlang'))).toEqual(['107.html'])
      expect(readFileSync(join(out, 'anhaenge-bericht.json'), 'utf8')).toBe('{}')
      expect(JSON.parse(readFileSync(join(out, 'workspace.json'), 'utf8')).boards).toHaveLength(1)
      expect(readdirSync(out).sort()).toEqual(['anhaenge-bericht.json', 'bericht.json', 'ueberlang', 'workspace.json'])
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })

  it('leaves an existing output folder byte-identical and no temporary directory when a run fails', () => {
    const parent = temp()
    const out = join(parent, 'out')
    try {
      expect(cli('konvertieren', '--export', FIXTURE, '--boards', '20', '--out', out).status).toBe(0)
      const snapshot = () => ['workspace.json', 'bericht.json', 'ueberlang/107.html'].map((f) => readFileSync(join(out, f), 'utf8'))
      const before = snapshot()
      const failed = cli('konvertieren', '--export', FIXTURE, '--boards', '999', '--out', out)
      expect(failed.status).toBe(1)
      expect(snapshot()).toEqual(before)
      expect(readdirSync(parent)).toEqual(['out'])
      expect(readdirSync(out).sort()).toEqual(['bericht.json', 'ueberlang', 'workspace.json'])
    } finally {
      rmSync(parent, { recursive: true, force: true })
    }
  })

  it('exits with 1 and one line, and leaves no workspace file, when the conversion fails', () => {
    const out = temp()
    try {
      const failed = cli('konvertieren', '--export', FIXTURE, '--boards', '999', '--out', out)
      expect(failed.status).toBe(1)
      expect(failed.stderr.trim().split('\n')).toEqual(['Fehler: Board 999 is not in the export'])
      expect(existsSync(join(out, 'workspace.json'))).toBe(false)
      expect(readdirSync(out)).toEqual([])
      const missing = cli('konvertieren', '--export', join(out, 'gibt-es-nicht'), '--out', out)
      expect(missing.status).toBe(1)
      expect(missing.stderr.trim().split('\n')).toHaveLength(1)
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  })

  it('prints the usage and exits with 2 for an unknown command or a missing argument', () => {
    for (const args of [[], ['frobnicate'], ['konvertieren'], ['konvertieren', '--export', FIXTURE], ['konvertieren', '--export', FIXTURE, '--out', '/x', '--boards', 'a,b'], ['konvertieren', '--nope', '1']]) {
      const result = cli(...args)
      expect(result.status, args.join(' ')).toBe(2)
      expect(result.stderr).toContain('konvertieren --export <Ordner> [--boards 20,23,24,25,26] --out <Ordner>')
    }
  })
})

describe('the README', () => {
  it('explains every warning and counter code of the sources', () => {
    const readme = readFileSync(join(DIR, 'README.md'), 'utf8')
    const codes = new Set<string>()
    for (const file of ['structure.ts', 'cards.ts', 'links.ts', 'convert.ts']) {
      for (const match of readFileSync(join(DIR, file), 'utf8').matchAll(/\b(?:warn|count|flag)\(\s*(?:context\.)?report,\s*'([a-z_]+)'/g)) codes.add(match[1]!)
    }
    for (const code of Object.keys(FATAL)) codes.add(code)
    expect(codes.size).toBeGreaterThan(25)
    for (const code of ['fertig_laufend', 'bild_entfaellt', 'sterne_ersetzt', 'marker_geschuetzt', 'link_als_text', 'listennummer_entfaellt']) expect(codes, code).toContain(code)
    const missing = [...codes].filter((code) => !readme.includes(`\`${code}\``))
    expect(missing).toEqual([])
  })
})
