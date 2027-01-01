import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it } from 'vitest'
import { fileBackups } from './file-backup'

const MIGRATIONS = new URL('../migrations/', import.meta.url)
let scratch: string | undefined

function working(): string {
  scratch = mkdtempSync(join(tmpdir(), 'kanbantoolkit-file-backup-'))
  const path = join(scratch, 'kanbantoolkit.db')
  const raw = new DatabaseSync(path)
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    raw.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
  raw.exec(`
    INSERT INTO boards (id, name, band, description, position, workspace_id)
      VALUES ('b-1', 'Atlas', 'team', 'Kept.', 0, 'workspace');
    INSERT INTO items (id, title, type_id, created_at, rev, workspace_id)
      VALUES ('i-1', 'A card', 't-card', 1700000000000, 1, 'workspace');
  `)
  raw.close()
  return path
}

afterEach(() => {
  if (scratch) rmSync(scratch, { recursive: true, force: true })
  scratch = undefined
})

describe('the Node filesystem backup runtime', () => {
  it('takes a copy, lists it, downloads it, and refuses a name that climbs out', async () => {
    const live = working()
    const backups = fileBackups(live)
    const copy = await backups.create(new Date('2026-10-30T02:00:00Z'))
    expect(copy.name).toMatch(/^kanbantoolkit-2026-10-30T02-00-00-000\.db$/)
    expect(copy.bytes).toBeGreaterThan(0)
    expect((await backups.list()).map((entry) => entry.name)).toEqual([copy.name])
    expect((await backups.read(copy.name))?.byteLength).toBe(copy.bytes)
    expect(await backups.read('../kanbantoolkit.db')).toBeUndefined()
  })

  it('reports its directory and switches future copies to a chosen path', async () => {
    const live = working()
    const backups = fileBackups(live)
    expect(backups.directory?.()).toBe(join(scratch!, 'backups'))

    const chosen = join(scratch!, 'chosen-backups')
    expect(await backups.setDirectory?.(chosen)).toBe(chosen)
    expect(backups.directory?.()).toBe(chosen)
    expect(existsSync(chosen)).toBe(true)

    const copy = await backups.create(new Date('2026-10-30T02:00:00Z'))
    expect(existsSync(join(chosen, copy.name))).toBe(true)
    expect((await backups.list()).map((entry) => entry.name)).toEqual([copy.name])
    expect(await backups.read(copy.name)).toBeDefined()

    const restored = fileBackups(live, chosen)
    expect(restored.directory?.()).toBe(chosen)
  })

  it('verifies an upload and stages it, without touching the live database', async () => {
    const live = working()
    const backups = fileBackups(live)
    const copy = await backups.create(new Date('2026-10-30T02:00:00Z'))
    const bytes = (await backups.read(copy.name))!
    const before = readFileSync(live).byteLength

    expect(await backups.stageRestore(bytes)).toEqual({ boards: 1, items: 1, name: 'pending-restore.db' })
    expect(readFileSync(live).byteLength).toBe(before)
    expect(existsSync(join(scratch!, 'pending-restore.db'))).toBe(true)
  })

  it('refuses a file that is not a database', async () => {
    const live = working()
    const backups = fileBackups(live)
    const junk = join(scratch!, 'not-a-database.db')
    writeFileSync(junk, 'not sqlite')
    await expect(backups.stageRestore(new Uint8Array(readFileSync(junk)))).rejects.toThrow()
    expect(existsSync(join(scratch!, 'pending-restore.db'))).toBe(false)
  })

  it('refuses a backup from a newer schema, at upload rather than at the next boot', async () => {
    const live = working()
    const backups = fileBackups(live)
    const copy = await backups.create(new Date('2026-10-30T02:00:00Z'))
    const newer = join(scratch!, 'newer.db')
    writeFileSync(newer, readFileSync(join(scratch!, 'backups', copy.name)))
    const raw = new DatabaseSync(newer)
    raw.exec("INSERT INTO schema_migrations (version, name) VALUES (999, 'from-the-future')")
    raw.close()

    await expect(backups.stageRestore(new Uint8Array(readFileSync(newer)))).rejects.toThrow(/newer version/)
    expect(existsSync(join(scratch!, 'pending-restore.db'))).toBe(false)
  })

  it('verifies the newest or a named copy without touching the live database', async () => {
    const live = working()
    const backups = fileBackups(live)
    const empty = await backups.verify!()
    expect(empty).toMatchObject({ ok: false, error: 'no backup copy to check' })

    const copy = await backups.create(new Date('2026-10-30T02:00:00Z'))
    const checked = await backups.verify!()
    expect(checked).toMatchObject({
      ok: true,
      name: copy.name,
      integrity: 'ok',
      schema: expect.any(Number),
      boards: 1,
      items: 1,
      bytes: copy.bytes,
    })
    expect(checked.durationMs).toBeGreaterThanOrEqual(0)
    expect(await backups.verify!(copy.name)).toMatchObject({ ok: true, name: copy.name })

    const corrupt = join(scratch!, 'backups', copy.name)
    writeFileSync(corrupt, 'not a database')
    const failed = await backups.verify!()
    expect(failed.ok).toBe(false)
    expect(failed.name).toBe(copy.name)
    expect(failed.error).toMatch(/not a database|malformed|not sound/i)
  })

  it('reports its schedule and off-site target, and exports a copy through the uploader', async () => {
    const live = working()
    const uploads: Array<{ name: string; bytes: number }> = []
    const backups = fileBackups(live, undefined, {
      schedule: { intervalHours: 6 },
      offsite: {
        describe: { configured: true, destination: 'bucket.example/backups/', bucket: 'bucket', prefix: 'backups/' },
        upload: async (name, bytes) => {
          uploads.push({ name, bytes: bytes.byteLength })
          return { key: `backups/${name}`, destination: 'bucket.example/backups/' }
        },
      },
    })
    expect(backups.schedule?.()).toEqual({ enabled: true, intervalHours: 6 })
    expect(backups.offsite?.()).toMatchObject({ configured: true, destination: 'bucket.example/backups/' })
    expect(fileBackups(live).schedule?.()).toEqual({ enabled: true, intervalHours: 24 })

    const off = fileBackups(live, undefined, { schedule: { intervalHours: 0 } })
    expect(off.schedule?.()).toEqual({ enabled: false, intervalHours: 0 })
    expect(off.offsite?.()).toEqual({ configured: false })
    await expect(off.exportOffsite!('kanbantoolkit-2026-10-30T02-00-00-000.db')).rejects.toThrow(/no object store/)

    const copy = await backups.create(new Date('2026-10-30T02:00:00Z'))
    const sent = await backups.exportOffsite!(copy.name)
    expect(sent).toEqual({ key: `backups/${copy.name}`, destination: 'bucket.example/backups/' })
    expect(uploads).toEqual([{ name: copy.name, bytes: copy.bytes }])
  })

  it('refuses an empty database with no schema at all', async () => {
    const live = working()
    const backups = fileBackups(live)
    const copy = await backups.create(new Date('2026-10-30T02:00:00Z'))
    const empty = join(scratch!, 'unmigrated.db')
    writeFileSync(empty, readFileSync(join(scratch!, 'backups', copy.name)))
    const raw = new DatabaseSync(empty)
    raw.exec('DELETE FROM schema_migrations')
    raw.close()

    await expect(backups.stageRestore(new Uint8Array(readFileSync(empty)))).rejects.toThrow(/no schema/)
    expect(existsSync(join(scratch!, 'pending-restore.db'))).toBe(false)
  })
})
