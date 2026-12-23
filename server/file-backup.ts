/**
 * The Node half of Admin's backups: a directory of copies, and a staged restore.
 *
 * Every operation runs in a worker thread (`backup-worker.ts`). `VACUUM INTO`, `integrity_check`,
 * schema reads and whole-file reads/writes are synchronous Node calls; run inline they stop the
 * process answering health and change-feed requests for as long as the database takes. The worker
 * is the same runtime seam the route already asked for — `BackupRuntime` — with promises instead of
 * work on the request's thread.
 */

import { basename, dirname, join } from 'node:path'
import { Worker } from 'node:worker_threads'
import type { BackupAnswer, BackupWork } from './backup-worker.ts'
import type { BackupFile, BackupRuntime, RestoreStage } from './runtime'

const NAME = /^kanbantoolkit-[0-9T.-]+\.db$/

/**
 * The worker as it exists in this form of the program: TypeScript under Vitest/tsx, the bundled
 * sibling beside `dist/server.js` in an installed runtime image.
 */
function workerUrl(): URL {
  return new URL(import.meta.url.endsWith('.ts') ? './backup-worker.ts' : './backup-worker.js', import.meta.url)
}

function run<T>(work: BackupWork): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const worker = new Worker(workerUrl(), { workerData: work })
    let settled = false
    const fail = (error: Error) => {
      if (settled) return
      settled = true
      reject(error)
    }
    worker.once('message', (answer: BackupAnswer) => {
      if (settled) return
      settled = true
      if (answer.ok) resolve(answer.value as T)
      else {
        const error = new Error(answer.message)
        if (answer.stack) error.stack = answer.stack
        reject(error)
      }
    })
    worker.once('error', fail)
    worker.once('exit', (code) => {
      if (code !== 0) fail(new Error(`the backup worker exited with code ${code}`))
      else if (!settled) fail(new Error('the backup worker exited without an answer'))
    })
  })
}

/** A filesystem-backed `BackupRuntime` for a database at `path`. */
export function fileBackups(path: string): BackupRuntime {
  const directory = process.env.BACKUP_DIR ?? join(dirname(path), 'backups')
  const keepDays = Number(process.env.BACKUP_KEEP_DAYS ?? 30) || 30
  const named = (name: string) => NAME.test(name) && basename(name) === name

  return {
    create(now = new Date()) {
      return run<BackupFile>({ op: 'create', path, directory, keepDays, now: now.getTime() })
    },
    list() {
      return run<BackupFile[]>({ op: 'list', directory })
    },
    read(name) {
      if (!named(name)) return Promise.resolve(undefined)
      return run<Uint8Array | undefined>({ op: 'read', directory, name })
    },
    stageRestore(bytes: Uint8Array) {
      return run<RestoreStage>({ op: 'stage', path, directory, bytes })
    },
  }
}
