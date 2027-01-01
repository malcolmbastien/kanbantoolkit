/**
 * The worker that carries Admin's backups off the request thread.
 *
 * `VACUUM INTO`, `integrity_check`, schema reads and whole-file copies are synchronous here: on the
 * server thread each one would stop every other request for as long as the database is large. This
 * entry runs the same `backup.ts` functions in a worker thread, sends one answer back and exits.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { parentPort, workerData } from 'node:worker_threads'
import { backupDatabase, restoreDatabase, verifyBackup } from './backup.ts'
import type { BackupFile, BackupVerification, RestoreStage } from './runtime.ts'

export type BackupWork =
  | { op: 'create'; path: string; directory: string; keepDays: number; now: number }
  | { op: 'list'; directory: string }
  | { op: 'read'; directory: string; name: string }
  | { op: 'stage'; path: string; directory: string; bytes: Uint8Array }
  | { op: 'verify'; directory: string; name?: string }

export type BackupAnswer =
  | { ok: true; value: BackupFile | BackupFile[] | Uint8Array | RestoreStage | BackupVerification | undefined }
  | { ok: false; message: string; stack?: string }

const NAME = /^kanbantoolkit-[0-9T.-]+\.db$/
const named = (name: string) => NAME.test(name) && basename(name) === name

function listing(directory: string): BackupFile[] {
  if (!existsSync(directory)) return []
  return readdirSync(directory)
    .filter(named)
    .map((name) => {
      const stat = statSync(join(directory, name))
      return { name, bytes: stat.size, createdAt: stat.mtimeMs }
    })
    .sort((a, b) => b.createdAt - a.createdAt)
}

function run(work: BackupWork): BackupFile | BackupFile[] | Uint8Array | RestoreStage | BackupVerification | undefined {
  switch (work.op) {
    case 'create': {
      const copy = backupDatabase({
        from: work.path,
        directory: work.directory,
        keepDays: work.keepDays,
        now: new Date(work.now),
      })
      return { name: basename(copy.path), bytes: copy.bytes, createdAt: statSync(copy.path).mtimeMs }
    }
    case 'list':
      return listing(work.directory)
    case 'read': {
      if (!named(work.name)) return undefined
      const file = join(work.directory, work.name)
      return existsSync(file) ? new Uint8Array(readFileSync(file)) : undefined
    }
    case 'stage': {
      mkdirSync(work.directory, { recursive: true })
      const id = crypto.randomUUID()
      const uploaded = join(work.directory, `.upload-${id}.db`)
      const scratch = join(work.directory, `.verify-${id}.db`)
      const pending = join(dirname(work.path), 'pending-restore.db')
      writeFileSync(uploaded, work.bytes)
      try {
        // Verify the upload by putting it somewhere else and asking the same function the CLI uses.
        const counts = restoreDatabase({ from: uploaded, to: scratch, force: true })
        rmSync(pending, { force: true })
        renameSync(uploaded, pending)
        return { ...counts, name: basename(pending) }
      } finally {
        rmSync(uploaded, { force: true })
        for (const path of [scratch, `${scratch}-wal`, `${scratch}-shm`]) rmSync(path, { force: true })
      }
    }
    case 'verify': {
      const startedAt = Date.now()
      const candidate = work.name ?? listing(work.directory)[0]?.name
      if (!candidate || !named(candidate)) {
        return { ok: false, checkedAt: Date.now(), durationMs: Date.now() - startedAt, error: 'no backup copy to check' }
      }
      const file = join(work.directory, candidate)
      if (!existsSync(file)) {
        return { ok: false, name: candidate, checkedAt: Date.now(), durationMs: Date.now() - startedAt, error: 'that backup file was not found' }
      }
      try {
        const checked = verifyBackup(file)
        return {
          ok: true,
          name: candidate,
          checkedAt: Date.now(),
          durationMs: Date.now() - startedAt,
          bytes: statSync(file).size,
          ...checked,
        }
      } catch (error) {
        return {
          ok: false,
          name: candidate,
          checkedAt: Date.now(),
          durationMs: Date.now() - startedAt,
          bytes: statSync(file).size,
          error: error instanceof Error ? error.message : String(error),
        }
      }
    }
  }
}

let answer: BackupAnswer
try {
  answer = { ok: true, value: run(workerData as BackupWork) }
} catch (error) {
  answer = {
    ok: false,
    message: error instanceof Error ? error.message : String(error),
    ...(error instanceof Error && error.stack ? { stack: error.stack } : {}),
  }
}
parentPort?.postMessage(answer)
