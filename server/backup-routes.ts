/**
 * The instance administrator's copy of the database.
 *
 * The copy is a file, and a file is something a runtime has or does not: a self-hosted Node process
 * can take one with `VACUUM INTO`; a Worker uses the provider's own backup facility. The route asks
 * the runtime (`runtime.backups`) rather than the deployment's name, and a Worker answers with the
 * capability instead of pretending a button worked.
 *
 * A restore is staged, never applied under open connections. The upload is verified against a
 * scratch copy, written beside the live database as `pending-restore.db`, and applied on the next
 * boot when `RESTORE_CONFIRM=yes` is present — the operator's explicit act, not a click's.
 */

import { Hono } from 'hono'
import { requireInstanceAdmin } from './access'
import { record } from './audit'
import { schemaVersion } from './migrate'
import { REQUIRED_SCHEMA } from './workspace/schema'
import type { Runtime } from './runtime'
import { logError } from './log'

const NAME = /^kanbantoolkit-[0-9T.-]+\.db$/
const MAX_UPLOAD = 64 * 1024 * 1024

/**
 * A known file-system failure, said without the path that produced it.
 *
 * These are the failures an operator can act on — the database is missing, the directory cannot be
 * written, the upload is not a database — so they get a sentence that names the problem. Anything
 * else is unknown and is logged rather than echoed.
 */
function knownBackupFailure(error: unknown): string | undefined {
  const message = error instanceof Error ? error.message : String(error)
  if (/no database at|ENOENT.*database/i.test(message)) return 'the database file was not found'
  if (/no backup at|backup file was not found/i.test(message)) return 'that backup file was not found'
  if (/EACCES|EPERM|permission denied|not permitted/i.test(message)) return 'the backup directory cannot be written'
  if (/EEXIST|ENOTDIR|EINVAL/i.test(message)) return 'the backup directory could not be used'
  if (/backup directory.*(required|not valid)/i.test(message)) return 'that backup directory is not valid'
  if (/not a database|malformed database|not sound|file is encrypted/i.test(message)) {
    return 'that file is not a database this instance can read'
  }
  return undefined
}

export function backupRoutes(runtime: Runtime) {
  const routes = new Hono<{ Bindings: object }>()

  const callerOf = async (c: Parameters<typeof requireInstanceAdmin>[0]) => {
    const caller = await requireInstanceAdmin(c, runtime)
    if (caller instanceof Response) return caller
    if ((await schemaVersion(caller.db)) < REQUIRED_SCHEMA) {
      return c.json({ error: 'this instance has not finished migrating' }, 503)
    }
    return caller
  }

  const fileListing = async (
    caller: { db: import('./db').Database },
    runtimeBackups: NonNullable<Runtime['backups']>,
    directory?: string,
  ) => {
    const schedule = runtimeBackups.schedule?.()
    const offsite = runtimeBackups.offsite?.()
    const lastRun = await caller.db
      .get<{ last_started_at: number; last_finished_at: number | null; last_status: string; last_error: string | null }>(
        "SELECT last_started_at, last_finished_at, last_status, last_error FROM job_runs WHERE name = 'scheduled backup'",
      )
      .catch(() => undefined)
    return {
      mode: 'file' as const,
      ...(directory ? { directory } : {}),
      backups: await runtimeBackups.list(),
      ...(schedule ? { schedule } : {}),
      ...(offsite ? { offsite } : {}),
      ...(lastRun
        ? {
            lastRun: {
              startedAt: lastRun.last_started_at,
              ...(lastRun.last_finished_at ? { finishedAt: lastRun.last_finished_at } : {}),
              status: lastRun.last_status,
              ...(lastRun.last_error ? { error: lastRun.last_error } : {}),
            },
          }
        : {}),
    }
  }

  routes.get('/backups', async (c) => {
    const caller = await callerOf(c)
    if (caller instanceof Response) return caller
    if (!runtime.backups) return c.json({ mode: 'provider', backups: [] })
    const directory = runtime.backups.directory ? await runtime.backups.directory() : undefined
    return c.json(await fileListing(caller, runtime.backups, directory))
  })

  /** Choose where future copies are written. Existing files stay where they are. */
  routes.patch('/backups', async (c) => {
    const caller = await callerOf(c)
    if (caller instanceof Response) return caller
    if (!runtime.backups?.setDirectory) {
      return c.json(
        { error: 'this deployment uses the database provider’s own backups', code: 'provider_backup' },
        409,
      )
    }
    const body = (await c.req.json().catch(() => null)) as { directory?: unknown } | null
    if (typeof body?.directory !== 'string' || !body.directory.trim()) {
      return c.json({ error: 'a backup directory is required' }, 400)
    }
    const previous = (await runtime.backups.directory?.()) ?? ''
    try {
      const directory = await runtime.backups.setDirectory(body.directory)
      try {
        await caller.db.run(
          `INSERT INTO instance_settings (id, backup_dir, updated_at) VALUES ('instance', ?1, ?2)
           ON CONFLICT (id) DO UPDATE SET backup_dir = excluded.backup_dir, updated_at = excluded.updated_at`,
          [directory, new Date().toISOString()],
        )
      } catch (error) {
        if (previous) await runtime.backups.setDirectory(previous)
        throw error
      }
      await record(caller.db, {
        actorId: caller.user.id,
        action: 'backup.configure',
        targetType: 'backup',
        data: { directory },
      })
      return c.json(await fileListing(caller, runtime.backups, directory))
    } catch (error) {
      const known = knownBackupFailure(error)
      if (known) return c.json({ error: known }, 422)
      logError('backup.configure.failed', { error })
      return c.json({ error: 'the backup directory could not be used' }, 500)
    }
  })

  routes.post('/backups', async (c) => {
    const caller = await callerOf(c)
    if (caller instanceof Response) return caller
    if (!runtime.backups) {
      return c.json({ error: 'this deployment uses the database provider’s own backups', code: 'provider_backup' }, 409)
    }
    try {
      const copy = await runtime.backups.create()
      let offsite: { key: string; destination: string } | undefined
      let offsiteError: string | undefined
      if (runtime.backups.exportOffsite && runtime.backups.offsite?.().configured) {
        try {
          offsite = await runtime.backups.exportOffsite(copy.name)
        } catch (error) {
          offsiteError = 'the copy could not be sent to the off-site store'
          logError('backup.offsite.failed', { error, name: copy.name })
        }
      }
      await record(caller.db, {
        actorId: caller.user.id,
        action: 'backup.create',
        targetType: 'backup',
        targetId: copy.name,
        data: { bytes: copy.bytes, ...(offsite ? { offsite: offsite.key } : {}) },
      })
      return c.json({ ...copy, ...(offsite ? { offsite } : {}), ...(offsiteError ? { offsiteError } : {}) }, 201)
    } catch (error) {
      const known = knownBackupFailure(error)
      if (known) return c.json({ error: known }, 422)
      logError('backup.create.failed', { error })
      return c.json({ error: 'the copy could not be taken' }, 500)
    }
  })

  /**
   * One-click health check: verify the newest local copy (or a named one) without copying or
   * restoring anything. The result is also recorded in the audit trail.
   */
  routes.post('/backups/verify', async (c) => {
    const caller = await callerOf(c)
    if (caller instanceof Response) return caller
    if (!runtime.backups) {
      return c.json({ error: 'this deployment uses the database provider’s own backups', code: 'provider_backup' }, 409)
    }
    if (!runtime.backups.verify) return c.json({ error: 'this deployment cannot check backup copies' }, 409)
    const body = (await c.req.json().catch(() => null)) as { name?: unknown } | null
    const requested = typeof body?.name === 'string' && body.name.trim() ? body.name.trim() : undefined
    if (requested !== undefined && !NAME.test(requested)) return c.json({ error: 'no such backup' }, 404)
    try {
      const result = await runtime.backups.verify(requested)
      const safe = result.ok
        ? result
        : {
            ...result,
            ...(result.error
              ? {
                  error:
                    result.error === 'no backup copy to check'
                      ? result.error
                      : (knownBackupFailure({ message: result.error }) ?? 'the backup copy could not be verified'),
                }
              : {}),
          }
      await record(caller.db, {
        actorId: caller.user.id,
        action: 'backup.verify',
        targetType: 'backup',
        ...(safe.name ? { targetId: safe.name } : {}),
        data: {
          ok: safe.ok,
          durationMs: safe.durationMs,
          ...(safe.schema !== undefined ? { schema: safe.schema } : {}),
          ...(safe.boards !== undefined ? { boards: safe.boards } : {}),
          ...(safe.items !== undefined ? { items: safe.items } : {}),
        },
      })
      return c.json(safe)
    } catch (error) {
      const known = knownBackupFailure(error)
      if (known) return c.json({ error: known }, 422)
      logError('backup.verify.failed', { error })
      return c.json({ error: 'the backup copy could not be checked' }, 500)
    }
  })

  routes.get('/backups/:name', async (c) => {
    const caller = await callerOf(c)
    if (caller instanceof Response) return caller
    if (!runtime.backups) return c.json({ error: 'this deployment has no file backups' }, 409)
    const name = c.req.param('name')
    if (!NAME.test(name)) return c.json({ error: 'no such backup' }, 404)
    const file = await runtime.backups.read(name)
    if (!file) return c.json({ error: 'no such backup' }, 404)
    await record(caller.db, {
      actorId: caller.user.id,
      action: 'backup.download',
      targetType: 'backup',
      targetId: name,
    })
    return new Response(file as unknown as ArrayBuffer, {
      headers: {
        'content-type': 'application/octet-stream',
        'content-disposition': `attachment; filename="${name}"`,
        'content-length': String(file.byteLength),
      },
    })
  })

  routes.post('/backups/restore', async (c) => {
    const caller = await callerOf(c)
    if (caller instanceof Response) return caller
    if (!runtime.backups) {
      return c.json({ error: 'this deployment uses the database provider’s own restore', code: 'provider_backup' }, 409)
    }
    const body = await c.req.arrayBuffer().catch(() => undefined)
    if (!body || body.byteLength === 0) return c.json({ error: 'a database file is required' }, 400)
    if (body.byteLength > MAX_UPLOAD) return c.json({ error: 'that file is too large' }, 413)
    try {
      const staged = await runtime.backups.stageRestore(new Uint8Array(body))
      await record(caller.db, {
        actorId: caller.user.id,
        action: 'backup.restore.stage',
        targetType: 'backup',
        targetId: staged.name,
        data: { boards: staged.boards, items: staged.items },
      })
      return c.json({
        staged: true,
        ...staged,
        restart: 'set RESTORE_CONFIRM=yes and restart the server to apply it',
      })
    } catch (error) {
      const known = knownBackupFailure(error)
      if (known) return c.json({ error: known }, 422)
      logError('backup.restore.failed', { error })
      return c.json({ error: 'that file is not a database this instance can read' }, 422)
    }
  })

  return routes
}
