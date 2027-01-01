/**
 * A copy of a self-hosted workspace, and putting it back.
 *
 * The copy is taken with `VACUUM INTO`, which is a read transaction rather than a file copy: a file
 * copied while the app is writing can catch a half-written page, and a backup that is only *usually*
 * good is not a backup. The restore verifies what it wrote — integrity first, then the counts — so
 * a drill can say "the workspace is there" rather than "the file moved".
 *
 * Both are the Node half. On Cloudflare the database has its own facility, and `docs/backup.md`
 * says what that is; the export from the app is the third road, available to the person who owns
 * the workspace (R5), and it is what a drill compares against.
 */

import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { REQUIRED_SCHEMA } from './workspace/schema.ts'

export interface Backup {
  path: string
  bytes: number
}

export interface Restored {
  boards: number
  items: number
}

export interface BackupCheck extends Restored {
  integrity: string
  schema: number
}

const PREFIX = 'kanbantoolkit-'

/** `2026-10-23T02:00:00.000Z` → `2026-10-23T02-00-00-000`. A filename, not a parsed date. */
function stamp(date: Date): string {
  return date.toISOString().replace(/[:.]/g, '-').replace('Z', '')
}

/**
 * Delete backups older than `keepDays`, measured by the file's own time.
 *
 * By mtime rather than by parsing the name: the name is for people, the timestamp is the record.
 */
export function prune(directory: string, keepDays: number, now = new Date()): string[] {
  if (!existsSync(directory)) return []
  const cutoff = now.getTime() - keepDays * 86_400_000
  const removed: string[] = []

  for (const file of readdirSync(directory)) {
    if (!file.startsWith(PREFIX) || !file.endsWith('.db')) continue
    const path = join(directory, file)
    if (statSync(path).mtimeMs < cutoff) {
      rmSync(path)
      removed.push(path)
    }
  }
  return removed
}

/** The sidecars a live WAL database keeps beside its main file. */
const SIDECARS = ['-wal', '-shm'] as const

function removeSidecars(path: string): void {
  for (const suffix of SIDECARS) rmSync(`${path}${suffix}`, { force: true })
}

/**
 * Make the existing database a standalone file before it is kept as the previous copy.
 *
 * A WAL database's newest committed pages live in `-wal` until a checkpoint. Copying only the main
 * file would preserve a database older than the one that was actually running, so fold the WAL into
 * the main file first; the copy then needs no sidecars of its own.
 */
function checkpointForKeep(path: string): void {
  const db = new DatabaseSync(path)
  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
  } finally {
    db.close()
  }
}

/**
 * Replace one database file with another, consistently accounting for WAL sidecars.
 *
 * `keep` copies the outgoing database there first, checkpointed so the preserved copy is
 * self-contained. The destination's old `-wal`/`-shm` files are then removed before the replacement
 * arrives: leaving them behind would let SQLite replay the old database's pages over the new file.
 * `move` renames the source (staging a restore) instead of copying it (restoring from a backup), so
 * callers never leave two live copies of a staged file behind.
 */
export function replaceDatabase(input: { from: string; to: string; keep?: string; move?: boolean }): void {
  if (!existsSync(input.from)) throw new Error(`no backup at ${input.from}`)
  mkdirSync(dirname(input.to), { recursive: true })
  if (input.keep && existsSync(input.to)) {
    checkpointForKeep(input.to)
    copyFileSync(input.to, input.keep)
    removeSidecars(input.keep)
  }
  removeSidecars(input.to)
  if (input.move) renameSync(input.from, input.to)
  else copyFileSync(input.from, input.to)
  removeSidecars(input.to)
}

/**
 * Apply a restore staged beside the database, when the operator asked for it.
 *
 * The staged upload was verified when it was written. Applying it is a boot-time job because a
 * restore replaces the open file; this helper only moves it into place through the same replacement
 * path the CLI uses, preserving the outgoing database first.
 */
export function applyPendingRestore(
  databasePath: string,
  options: { confirm?: boolean; now?: Date } = {},
): { applied: boolean; pending: string; previous?: string } {
  const pending = join(dirname(databasePath), 'pending-restore.db')
  if (databasePath === ':memory:' || !existsSync(pending)) return { applied: false, pending }
  if (!options.confirm) return { applied: false, pending }

  const now = options.now ?? new Date()
  const previous = join(dirname(databasePath), `pre-restore-${stamp(now)}.db`)
  replaceDatabase({
    from: pending,
    to: databasePath,
    keep: existsSync(databasePath) ? previous : undefined,
    move: true,
  })
  return { applied: true, pending, ...(existsSync(previous) ? { previous } : {}) }
}

export function backupDatabase(input: {
  from: string
  directory: string
  now?: Date
  keepDays?: number
}): Backup {
  if (!existsSync(input.from)) throw new Error(`no database at ${input.from}`)

  const now = input.now ?? new Date()
  mkdirSync(input.directory, { recursive: true })
  const path = join(input.directory, `${PREFIX}${stamp(now)}.db`)

  const db = new DatabaseSync(input.from, { readOnly: true })
  try {
    // One statement, one read transaction. `VACUUM INTO` also compacts, so the copy is the size of
    // the data rather than the size of everything that ever was.
    db.exec(`VACUUM INTO '${path.replace(/'/g, "''")}'`)
  } finally {
    db.close()
  }

  prune(input.directory, input.keepDays ?? 30, now)
  return { path, bytes: statSync(path).size }
}

/**
 * Put a backup where a server will read it.
 *
 * Refuses to overwrite without `force`: a restore is run on a day something has already gone wrong,
 * and the second mistake that day must not be this function's.
 */
export function restoreDatabase(input: { from: string; to: string; force?: boolean }): Restored {
  if (!existsSync(input.from)) throw new Error(`no backup at ${input.from}`)
  if (existsSync(input.to) && !input.force) {
    throw new Error(`refusing to overwrite ${input.to} — pass --force if that is what you mean`)
  }

  // Replace through the one helper that clears stale WAL sidecars; a backup restore keeps the
  // source backup file itself, so it copies rather than moving it.
  replaceDatabase({ from: input.from, to: input.to })

  // Verify the file that was written, not the one that was read.
  const db = new DatabaseSync(input.to, { readOnly: true })
  try {
    const integrity = db.prepare('PRAGMA integrity_check').get() as { integrity_check?: string } | undefined
    if (integrity?.integrity_check !== 'ok') throw new Error(`the restored database is not sound: ${integrity?.integrity_check}`)

    // The file must be a schema this build can host. A newer one has tables or columns this code
    // does not know; an unmigrated one is not a workspace at all. Refusing at restore time is the
    // difference between a clear sentence now and a server that fails to boot after the restart.
    const schema = db.prepare('SELECT MAX(version) AS version FROM schema_migrations').get() as
      | { version: number | null }
      | undefined
    const version = schema?.version ?? 0
    if (version > REQUIRED_SCHEMA) {
      throw new Error(
        `the backup was written by a newer version of Kanban Toolkit (schema ${version}, this build reads ${REQUIRED_SCHEMA})`,
      )
    }
    if (version < 1) throw new Error('the backup has no schema this instance can read')

    const counts = db
      // The whole instance, by design: a backup is of everything this database holds.
      .prepare('SELECT (SELECT COUNT(*) FROM boards) AS boards, (SELECT COUNT(*) FROM items) AS items')
      .get() as unknown as Restored
    return { boards: counts.boards, items: counts.items }
  } finally {
    db.close()
  }
}

/**
 * Check one backup file without copying it anywhere: integrity, schema compatibility and the
 * row counts a restore reports. A copy that fails any check is not a restore you can rely on.
 */
export function verifyBackup(path: string): BackupCheck {
  if (!existsSync(path)) throw new Error(`no backup at ${path}`)
  const db = new DatabaseSync(path, { readOnly: true })
  try {
    const integrityRow = db.prepare('PRAGMA integrity_check').get() as { integrity_check?: string } | undefined
    const integrity = integrityRow?.integrity_check ?? 'unknown'
    if (integrity !== 'ok') throw new Error(`the backup is not sound: ${integrity}`)
    const schemaRow = db.prepare('SELECT MAX(version) AS version FROM schema_migrations').get() as
      | { version: number | null }
      | undefined
    const schema = schemaRow?.version ?? 0
    if (schema > REQUIRED_SCHEMA) {
      throw new Error(
        `the backup was written by a newer version of Kanban Toolkit (schema ${schema}, this build reads ${REQUIRED_SCHEMA})`,
      )
    }
    if (schema < 1) throw new Error('the backup has no schema this instance can read')
    const counts = db
      // The whole instance, by design: a backup is of everything this database holds.
      .prepare('SELECT (SELECT COUNT(*) FROM boards) AS boards, (SELECT COUNT(*) FROM items) AS items')
      .get() as unknown as Restored
    return { integrity, schema, boards: counts.boards, items: counts.items }
  } finally {
    db.close()
  }
}

/** The newest backup in a directory, for a restore that needs no date typed in. */
export function latestBackup(directory: string): string | undefined {
  if (!existsSync(directory)) return undefined
  const files = readdirSync(directory)
    .filter((file) => file.startsWith(PREFIX) && file.endsWith('.db'))
    .map((file) => join(directory, file))
    .sort((left, right) => statSync(right).mtimeMs - statSync(left).mtimeMs)
  return files[0]
}

// ---- the command line --------------------------------------------------------
//   tsx server/backup.ts backup  <database> <directory> [--keep-days=30]
//   tsx server/backup.ts restore <backup>   <database>  [--force]

function main(argv: string[]): void {
  const [command, first, second, ...rest] = argv
  const force = [...rest, second].includes('--force')
  const keep = Number([...rest].find((arg) => arg.startsWith('--keep-days='))?.split('=')[1] ?? 30)

  if (command === 'backup' && first && second) {
    const copy = backupDatabase({ from: first, directory: second, keepDays: keep })
    console.log(`backed up ${first} → ${copy.path} (${(copy.bytes / 1024).toFixed(0)} KB, keeping ${keep} days)`)
    return
  }

  if (command === 'restore' && first && second) {
    const counts = restoreDatabase({ from: first, to: second, force })
    console.log(`restored ${first} → ${second} (${counts.boards} boards, ${counts.items} items)`)
    return
  }

  console.error('usage: tsx server/backup.ts backup <database> <directory> [--keep-days=30]')
  console.error('       tsx server/backup.ts restore <backup> <database> [--force]')
  process.exit(1)
}

// Only when run as a command: importing this from a test must not back anything up.
if (process.argv[1]?.endsWith(`backup.ts`) || process.argv[1]?.endsWith(`backup.js`)) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    // A person running this on a bad day wants the sentence, not a stack trace.
    console.error(`backup: ${error instanceof Error ? error.message : String(error)}`)
    process.exit(1)
  }
}
