/**
 * What a whole-workspace read costs, and what the targeted reads save.
 *
 * A measurement, not a gate: run it before and after a read change and put the numbers in the task
 * or pull request. It builds a temporary database from the real migrations, seeds cards and their
 * history, then times the reads that answer the API.
 *
 *   npm run bench:reads -- 5000
 */

import { readFileSync, readdirSync } from 'node:fs'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fromSqlite } from '../server/sqlite.ts'
import { readGraph, readNotesMatching, readUsers, readWorkspace } from '../server/workspace/read.ts'

const MIGRATIONS = new URL('../migrations/', import.meta.url)
const count = Number(process.argv[2] ?? 2000)

const dir = mkdtempSync(join(tmpdir(), 'kanbantoolkit-bench-'))
const sqlite = new DatabaseSync(join(dir, 'bench.db'))
for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
  sqlite.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
}
const db = fromSqlite(sqlite)

const now = Date.now()
sqlite.exec('BEGIN')
for (let i = 0; i < count; i++) {
  const id = `i_bench_${i}`
  sqlite
    .prepare('INSERT INTO items (id, title, type_id, description, created_at, workspace_id, rev) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(id, `Benchmark card ${i}`, 't_card', `A description for card ${i} with the word rollout`, now + i, 'workspace', 1)
  for (let line = 0; line < 5; line++) {
    sqlite
      .prepare("INSERT INTO item_log (item_id, id, at, kind, note, workspace_id) VALUES (?, ?, ?, 'noted', ?, 'workspace')")
      .run(id, `l_${i}_${line}`, now + i * 10 + line, line === 3 ? `a note about the rollout plan ${i}` : `note ${line}`)
  }
}
sqlite.exec('COMMIT')

async function timed(label: string, run: () => Promise<unknown>): Promise<void> {
  // One warm read, then three measured ones; the median is what the table prints.
  await run()
  const times: number[] = []
  for (let i = 0; i < 3; i++) {
    const start = performance.now()
    await run()
    times.push(performance.now() - start)
  }
  times.sort((a, b) => a - b)
  console.log(`${label.padEnd(34)} ${times[1].toFixed(1)} ms`)
}

console.log(`\n${count.toLocaleString()} cards, 5 notes each, in a temporary database\n`)
await timed('workspace (with history)', () => readWorkspace(db, 'workspace'))
await timed('workspace (without history)', () => readWorkspace(db, 'workspace', { history: false }))
await timed('graph', () => readGraph(db, 'workspace'))
await timed('people', () => readUsers(db, 'workspace'))
await timed('notes matching one word', () => readNotesMatching(db, 'workspace', 'rollout'))

sqlite.close()
rmSync(dir, { recursive: true, force: true })
