/**
 * The Node half of Admin's backups: a directory of copies, and a staged restore.
 *
 * Every operation runs in a worker thread (`backup-worker.ts`). `VACUUM INTO`, `integrity_check`,
 * schema reads and whole-file reads/writes are synchronous Node calls; run inline they stop the
 * process answering health and change-feed requests for as long as the database takes. The worker
 * is the same runtime seam the route already asked for — `BackupRuntime` — with promises instead of
 * work on the request's thread.
 */

import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { Worker } from 'node:worker_threads'
import type { BackupAnswer, BackupWork } from './backup-worker.ts'
import type {
  BackupFile,
  BackupOffsite,
  BackupRuntime,
  BackupVerification,
  OffsiteCopy,
  RestoreStage,
} from './runtime'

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

/** Resolve a person-entered server path, expanding a leading `~` and refusing an empty or NUL path. */
function resolveDirectory(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) throw new Error('a backup directory is required')
  if (trimmed.includes('\0')) throw new Error('that backup directory is not valid')
  const expanded = trimmed === '~' ? homedir() : trimmed.startsWith('~/') ? join(homedir(), trimmed.slice(2)) : trimmed
  return resolve(expanded)
}

export interface FileBackupOptions {
  /** How often the scheduled copy runs; 0 switches it off. */
  schedule?: { intervalHours: number }
  /** An object-store export the scheduled copy and Admin can send a local copy to. */
  offsite?: {
    describe: BackupOffsite
    upload: (name: string, bytes: Uint8Array) => Promise<OffsiteCopy>
  }
}

/** A filesystem-backed `BackupRuntime` for a database at `path`. */
export function fileBackups(path: string, storedDirectory?: string | null, options: FileBackupOptions = {}): BackupRuntime {
  let directory = resolveDirectory(
    storedDirectory?.trim() || process.env.BACKUP_DIR || join(dirname(path), 'backups'),
  )
  const keepDays = Number(process.env.BACKUP_KEEP_DAYS ?? 30) || 30
  const named = (name: string) => NAME.test(name) && basename(name) === name
  const intervalHours = Number.isFinite(options.schedule?.intervalHours)
    ? Math.max(0, options.schedule!.intervalHours)
    : 24

  return {
    directory() {
      return directory
    },
    setDirectory(next: string) {
      const target = resolveDirectory(next)
      mkdirSync(target, { recursive: true })
      directory = target
      return directory
    },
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
    verify(name?: string) {
      return run<BackupVerification>({ op: 'verify', directory, ...(name ? { name } : {}) })
    },
    async exportOffsite(name: string) {
      if (!options.offsite) throw new Error('no object store is configured for backup exports')
      if (!named(name)) throw new Error('that backup file was not found')
      const bytes = await run<Uint8Array | undefined>({ op: 'read', directory, name })
      if (!bytes) throw new Error('that backup file was not found')
      return options.offsite.upload(name, bytes)
    },
    schedule() {
      return { enabled: intervalHours > 0, intervalHours }
    },
    offsite() {
      return options.offsite?.describe ?? { configured: false }
    },
  }
}
