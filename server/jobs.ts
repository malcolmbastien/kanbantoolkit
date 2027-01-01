/**
 * The periodic work both runtimes must do, in one list.
 *
 * The entries still own *how* they schedule: a Node process has intervals, a Worker has a cron
 * trigger and `waitUntil`. What they no longer own is the list, its intervals, or each failure's
 * sentence. A job added here runs on both runtimes without a second wiring.
 */

import type { Database } from './db'
import type { Mail } from './mail'
import { pruneAudit, verifyAudit } from './audit'
import { pruneRateWindows } from './rate-limit'
import { pruneErrors } from './errors'
import { sendDigests } from './digest'
import { dispatchDue } from './webhooks'
import { allowPrivateWebhooks } from './webhook-safety'
import { changeRetentionDays, pruneChanges } from './workspace/changes'
import { logError } from './log'
import type { BackupRuntime } from './runtime'

export interface JobContext {
  db: Database
  env: unknown
  /** A relay, on the runtime that has one. The Worker passes none. */
  mail?: Mail
  /** A transport that resolves and pins webhook destinations, on a runtime that offers one. */
  webhookFetch?: typeof fetch
  /** File backups, on a runtime that has a filesystem copy; the scheduled copy runs only here. */
  backups?: BackupRuntime
}

export interface Job {
  name: string
  /** How often a long-running process should repeat it. The Worker's cron decides its own wall. */
  everyMs: number | ((ctx: JobContext) => number)
  /** A deployment switch or a missing capability; the entry does not schedule it when false. */
  enabled?: (ctx: JobContext) => boolean
  run: (ctx: JobContext) => Promise<unknown>
}

const setting = (env: unknown, key: string): string | undefined => {
  const value = (env as Record<string, unknown> | undefined)?.[key]
  return typeof value === 'string' ? value : undefined
}

/** How often Node installs a job, from its static interval or its context-aware one. */
export function jobInterval(job: Job, ctx: JobContext): number {
  const value = typeof job.everyMs === 'function' ? job.everyMs(ctx) : job.everyMs
  return Number.isFinite(value) && value > 0 ? value : 24 * 3_600_000
}

/** Hours between scheduled copies; 0 switches the schedule off. Defaults to daily. */
export function backupIntervalHours(env: unknown): number {
  const raw = setting(env, 'BACKUP_INTERVAL_HOURS')
  if (raw === undefined || raw.trim() === '') return 24
  const hours = Number(raw)
  if (!Number.isFinite(hours)) return 24
  return hours > 0 ? hours : 0
}

export const JOBS: Job[] = [
  {
    name: 'webhook dispatch',
    everyMs: 15_000,
    enabled: ({ env }) => setting(env, 'WEBHOOKS') !== '0',
    run: ({ db, env, webhookFetch }) =>
      dispatchDue(db, {
        allowPrivate: allowPrivateWebhooks(env),
        ...(webhookFetch ? { fetchImpl: webhookFetch } : {}),
      }),
  },
  {
    name: 'change feed prune',
    everyMs: 15_000,
    run: ({ db, env }) => pruneChanges(db, { days: changeRetentionDays(env) }),
  },
  {
    name: 'audit prune',
    everyMs: 3_600_000,
    run: ({ db }) => pruneAudit(db),
  },
  {
    name: 'audit verify',
    everyMs: 3_600_000,
    run: async ({ db }) => {
      const result = await verifyAudit(db)
      if (!result.ok) {
        logError('audit.chain_broken', {
          eventId: result.broken?.id,
          reason: result.broken?.reason,
          checked: result.checked,
        })
      }
    },
  },
  {
    name: 'rate window prune',
    everyMs: 3_600_000,
    run: ({ db }) => pruneRateWindows(db),
  },
  {
    name: 'error log prune',
    everyMs: 3_600_000,
    run: ({ db }) => pruneErrors(db),
  },
  {
    name: 'mail digest',
    everyMs: 30_000,
    enabled: ({ env, mail }) => Boolean(mail) && setting(env, 'MAIL_DIGEST') !== '0',
    run: ({ db, env, mail }) => sendDigests(db, { mail, env }),
  },
  {
    name: 'scheduled backup',
    everyMs: (ctx) => Math.max(backupIntervalHours(ctx.env) * 3_600_000, 60_000),
    enabled: ({ backups, env }) => Boolean(backups) && backupIntervalHours(env) > 0,
    run: async ({ backups }) => {
      if (!backups) return undefined
      const copy = await backups.create()
      const offsite = backups.exportOffsite && backups.offsite?.().configured ? await backups.exportOffsite(copy.name) : undefined
      return { name: copy.name, bytes: copy.bytes, ...(offsite ? { offsite } : {}) }
    },
  },
]

/** Whether an entry should install this job at all. */
export function jobEnabled(job: Job, ctx: JobContext): boolean {
  return !job.enabled || job.enabled(ctx)
}

/** Run one job, keeping its failure out of the next tick and naming it in the log. */
export async function runJob(job: Job, ctx: JobContext): Promise<void> {
  if (!jobEnabled(job, ctx)) return
  const startedAt = Date.now()
  // The reading the admin health page shows. A failed write here must not stop the job itself, so
  // it is best-effort: a job that works is more important than its diary.
  await ctx.db
    .run(
      `INSERT INTO job_runs (name, last_started_at, last_status) VALUES (?1, ?2, 'running')
       ON CONFLICT (name) DO UPDATE SET last_started_at = ?2, last_status = 'running'`,
      [job.name, startedAt],
    )
    .catch(() => undefined)
  try {
    await job.run(ctx)
    await ctx.db
      .run("UPDATE job_runs SET last_finished_at = ?2, last_status = 'ok', last_error = NULL WHERE name = ?1", [
        job.name,
        Date.now(),
      ])
      .catch(() => undefined)
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 300) : String(error).slice(0, 300)
    await ctx.db
      .run("UPDATE job_runs SET last_finished_at = ?2, last_status = 'failed', last_error = ?3 WHERE name = ?1", [
        job.name,
        Date.now(),
        message,
      ])
      .catch(() => undefined)
    logError('job.failed', { job: job.name, error }, { env: ctx.env })
  }
}
