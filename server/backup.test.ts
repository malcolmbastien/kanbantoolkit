/**
 * The drill, automated: take a backup of a workspace that exists, put it somewhere else, and prove
 * the workspace is the same one.
 *
 * R3 asks for a restore into a scratch environment compared with a known workspace. A test is the
 * cheapest honest version of that — it runs on every push rather than on the day it is needed — and
 * the runbook in `docs/backup.md` records the manual drill for the provider's own backups, which a
 * test cannot reach.
 */

import { copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it } from 'vitest'
import { applyPendingRestore, backupDatabase, latestBackup, prune, restoreDatabase } from './backup'
import { fromSqlite, openSqlite } from './sqlite'
import { readWorkspace } from './workspace/read'
import { writeWorkspace } from './workspace/write'
import type { Workspace } from './workspace/types'

const MIGRATIONS = new URL('../migrations/', import.meta.url)

const workspace: Workspace = {
  users: [{ id: 'u-ada', name: 'Ada' }],
  issueTypes: [{ id: 't-card', name: 'Card', color: '#3b82f6' }],
  boards: [{ id: 'b-atlas', name: 'Team Atlas', band: 'team', boardCategoryId: 'general', description: 'Kept in every copy.' }],
  flows: [{ id: 'f-cards', boardId: 'b-atlas', kind: 'cards', name: 'Cards', order: 0 }],
  lanes: [
    { id: 'l-backlog', boardId: 'b-atlas', parentId: null, order: 0, name: 'Backlog', flowId: 'f-cards', stage: 'backlog' },
  ],
  items: [
    {
      id: 'i-card',
      title: 'A card worth restoring',
      typeId: 't-card',
      createdAt: 1_700_000_000_000,
      rev: 3,
      log: [{ id: 'e-1', at: 1_700_000_000_000, kind: 'created', by: 'u-ada' }],
    },
  ],
  edges: [],
  links: [],
  objectives: [],
  periods: [],
  keyResults: [],
  boardTemplates: [],
  boardCategories: [{ id: 'general', name: 'General' }],
  boardLabels: [],
  savedFilters: [],
  collapsedLanes: {},
  boardId: 'b-atlas',
  placements: [{ id: 'p-1', boardId: 'b-atlas', itemId: 'i-card', laneId: 'l-backlog' }],
}

let scratch: string | undefined

function working(): string {
  scratch = mkdtempSync(join(tmpdir(), 'kanbantoolkit-backup-'))
  const path = join(scratch, 'kanbantoolkit.db')

  const raw = new DatabaseSync(path)
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    raw.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
  raw.close()

  const db = openSqlite(path)
  void writeWorkspace(db, workspace, 'workspace')
  return path
}

afterEach(() => {
  if (scratch) rmSync(scratch, { recursive: true, force: true })
  scratch = undefined
})

describe('a backup of a self-hosted workspace', () => {
  it('can be restored into a scratch environment, and is the same workspace', async () => {
    const live = working()
    const directory = join(scratch!, 'backups')

    const copy = backupDatabase({ from: live, directory })
    expect(existsSync(copy.path)).toBe(true)
    expect(copy.bytes).toBeGreaterThan(0)

    const restored = join(scratch!, 'restored.db')
    const counts = restoreDatabase({ from: copy.path, to: restored })
    expect(counts).toEqual({ boards: 1, items: 1 })

    // The comparison R3 asks for: not "a file arrived" but "this is the workspace".
    const back = await readWorkspace(fromSqlite(new DatabaseSync(restored)))
    expect(back).toEqual(workspace)
  }, 20_000)

  it('runs the file database in WAL with a busy timeout', async () => {
    const live = working()
    const db = openSqlite(live)
    expect(await db.get('PRAGMA journal_mode')).toMatchObject({ journal_mode: 'wal' })
    expect(await db.get('PRAGMA busy_timeout')).toMatchObject({ timeout: 5000 })
  })

  it('takes a backup while a write transaction is open', () => {
    const live = working()
    const writer = new DatabaseSync(live)
    writer.exec('BEGIN IMMEDIATE')
    writer.exec(
      "INSERT INTO boards (id, name, band, description, position, workspace_id) VALUES ('b-later', 'Later', 'team', '', 1, 'workspace')",
    )

    // The copy reads the committed workspace while the writer is still open; neither side waits
    // for the other to finish, which is the whole point of WAL here.
    const copy = backupDatabase({ from: live, directory: join(scratch!, 'backups') })
    expect(copy.bytes).toBeGreaterThan(0)

    writer.exec('ROLLBACK')
    writer.close()
    const back = new DatabaseSync(copy.path, { readOnly: true })
    const counts = back.prepare('SELECT (SELECT COUNT(*) FROM boards) AS boards').get() as { boards: number }
    back.close()
    expect(counts.boards).toBe(1)
  }, 20_000)

  it('is consistent, because it is a read transaction and not a file copy', () => {
    const live = working()
    const copy = backupDatabase({ from: live, directory: join(scratch!, 'backups') })

    const db = new DatabaseSync(copy.path, { readOnly: true })
    const integrity = db.prepare('PRAGMA integrity_check').get() as { integrity_check: string }
    db.close()
    expect(integrity.integrity_check).toBe('ok')
  }, 20_000)

  it('will not overwrite a database unless it is told to', () => {
    const live = working()
    const copy = backupDatabase({ from: live, directory: join(scratch!, 'backups') })

    expect(() => restoreDatabase({ from: copy.path, to: live })).toThrow(/refusing to overwrite/)
    // Told to, it does — a restore is run on a bad day, and the second mistake must not be this.
    expect(restoreDatabase({ from: copy.path, to: live, force: true })).toEqual({ boards: 1, items: 1 })
  }, 20_000)

  it('applies a staged restore without replaying the outgoing database’s WAL pages', () => {
    const live = working()
    const baseline = backupDatabase({ from: live, directory: join(scratch!, 'backups') })
    const pending = join(scratch!, 'pending-restore.db')
    copyFileSync(baseline.path, pending)

    // Leave committed post-backup pages only in a live WAL, then snapshot the file set as a killed
    // process would leave it on disk.
    const writer = new DatabaseSync(live)
    writer.exec('PRAGMA journal_mode = WAL')
    writer.exec('PRAGMA wal_autocheckpoint = 0')
    writer.exec('CREATE TABLE only_in_wal (id TEXT PRIMARY KEY)')
    writer.exec("INSERT INTO only_in_wal (id) VALUES ('after-backup')")
    writer.exec(
      "INSERT INTO boards (id, name, band, description, position, workspace_id) VALUES ('b-after', 'After', 'team', '', 1, 'workspace')",
    )
    const target = join(scratch!, 'target.db')
    copyFileSync(live, target)
    for (const suffix of ['-wal', '-shm']) {
      if (existsSync(`${live}${suffix}`)) copyFileSync(`${live}${suffix}`, `${target}${suffix}`)
    }
    writer.close()
    expect(existsSync(`${target}-wal`)).toBe(true)

    const staged = applyPendingRestore(target, { confirm: true, now: new Date('2026-10-30T02:00:00Z') })
    expect(staged).toEqual({
      applied: true,
      pending,
      previous: join(scratch!, 'pre-restore-2026-10-30T02-00-00-000.db'),
    })
    expect(existsSync(pending)).toBe(false)
    expect(existsSync(`${target}-wal`)).toBe(false)
    expect(existsSync(`${target}-shm`)).toBe(false)

    const restored = new DatabaseSync(target)
    expect(restored.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'only_in_wal'").get()).toBeUndefined()
    expect(restored.prepare("SELECT id FROM boards WHERE id = 'b-after'").get()).toBeUndefined()
    expect(restored.prepare('SELECT COUNT(*) AS n FROM boards').get()).toEqual({ n: 1 })
    restored.close()

    const previous = new DatabaseSync(staged.previous!)
    expect(previous.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'only_in_wal'").get()).toEqual({
      name: 'only_in_wal',
    })
    expect(previous.prepare("SELECT id FROM boards WHERE id = 'b-after'").get()).toEqual({ id: 'b-after' })
    previous.close()
  }, 20_000)

  it('keeps a window, and forgets what is older than it', () => {
    const directory = join(scratch ?? mkdtempSync(join(tmpdir(), 'kanbantoolkit-prune-')), 'backups')
    const live = working()
    const old = backupDatabase({ from: live, directory, now: new Date('2026-09-01T02:00:00Z') })
    const recent = backupDatabase({ from: live, directory, now: new Date('2026-10-23T02:00:00Z') })

    // Age is the file's own time, which is what a person would check.
    const ancient = new Date('2026-09-01T02:00:00Z').getTime() / 1000
    utimesSync(old.path, ancient, ancient)

    const removed = prune(directory, 30, new Date('2026-10-23T03:00:00Z'))
    expect(removed).toEqual([old.path])
    expect(latestBackup(directory)).toBe(recent.path)
  }, 20_000)

  it('says so when there is nothing to copy', () => {
    expect(() => backupDatabase({ from: '/nowhere/kanbantoolkit.db', directory: '/tmp' })).toThrow(/no database/)
  }, 20_000)
})
