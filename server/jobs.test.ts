import { describe, expect, it, vi } from 'vitest'
import type { Database } from './db'
import type { BackupRuntime } from './runtime'
import { backupIntervalHours, JOBS, jobEnabled, jobInterval, runJob, type Job, type JobContext } from './jobs'

const db = {} as Database
const ctx = (env: Record<string, string> = {}, extra: Partial<JobContext> = {}): JobContext => ({ db, env, ...extra })
const fakeBackups = (overrides: Partial<BackupRuntime> = {}): BackupRuntime => ({
  create: vi.fn(async () => ({ name: 'kanbantoolkit-2026-10-30T02-00-00-000.db', bytes: 12, createdAt: 1 })),
  list: () => [],
  read: () => undefined,
  stageRestore: () => ({ boards: 1, items: 1, name: 'pending-restore.db' }),
  exportOffsite: vi.fn(async (name: string) => ({ key: `backups/${name}`, destination: 'bucket/backups/' })),
  offsite: () => ({ configured: true, destination: 'bucket/backups/' }),
  ...overrides,
})

describe('the shared periodic jobs', () => {
  it('installs every job unless the deployment or the runtime switches it off', () => {
    const names = JOBS.map((job) => job.name)
    expect(names).toEqual([
      'webhook dispatch',
      'change feed prune',
      'audit prune',
      'audit verify',
      'rate window prune',
      'error log prune',
      'mail digest',
      'scheduled backup',
    ])

    const webhooks = JOBS.find((job) => job.name === 'webhook dispatch')!
    expect(jobEnabled(webhooks, ctx())).toBe(true)
    expect(jobEnabled(webhooks, ctx({ WEBHOOKS: '0' }))).toBe(false)

    const digest = JOBS.find((job) => job.name === 'mail digest')!
    expect(jobEnabled(digest, ctx())).toBe(false)
    expect(jobEnabled(digest, { ...ctx({ MAIL_DIGEST: '0' }), mail: {} as never })).toBe(false)

    const backup = JOBS.find((job) => job.name === 'scheduled backup')!
    expect(jobEnabled(backup, ctx())).toBe(false)
    expect(jobEnabled(backup, { ...ctx(), backups: fakeBackups() })).toBe(true)
    expect(jobEnabled(backup, { ...ctx({ BACKUP_INTERVAL_HOURS: '0' }), backups: fakeBackups() })).toBe(false)
    expect(backupIntervalHours({})).toBe(24)
    expect(backupIntervalHours({ BACKUP_INTERVAL_HOURS: '6' })).toBe(6)
    expect(backupIntervalHours({ BACKUP_INTERVAL_HOURS: 'nonsense' })).toBe(24)
    expect(jobInterval(backup, ctx())).toBe(24 * 3_600_000)
    expect(jobInterval(backup, ctx({ BACKUP_INTERVAL_HOURS: '6' }))).toBe(6 * 3_600_000)
  })

  it('takes a scheduled copy and sends it off-site when an uploader exists', async () => {
    const backups = fakeBackups()
    const job = JOBS.find((candidate) => candidate.name === 'scheduled backup')!
    const result = await job.run(ctx({}, { backups }))
    expect(backups.create).toHaveBeenCalled()
    expect(backups.exportOffsite).toHaveBeenCalledWith('kanbantoolkit-2026-10-30T02-00-00-000.db')
    expect(result).toEqual({
      name: 'kanbantoolkit-2026-10-30T02-00-00-000.db',
      bytes: 12,
      offsite: { key: 'backups/kanbantoolkit-2026-10-30T02-00-00-000.db', destination: 'bucket/backups/' },
    })

    const localOnly = await job.run(
      ctx({ BACKUP_INTERVAL_HOURS: '6' }, { backups: fakeBackups({ exportOffsite: undefined, offsite: () => ({ configured: false }) }) }),
    )
    expect(localOnly).toEqual({ name: 'kanbantoolkit-2026-10-30T02-00-00-000.db', bytes: 12 })

    const configuredButNoUploader = await job.run(
      ctx({}, { backups: fakeBackups({ exportOffsite: undefined }) }),
    )
    expect(configuredButNoUploader).toEqual({ name: 'kanbantoolkit-2026-10-30T02-00-00-000.db', bytes: 12 })
  })

  it('skips a disabled job and keeps a failure out of the tick', async () => {
    const skipped = vi.fn(async () => undefined)
    const disabled: Job = { name: 'disabled', everyMs: 1, enabled: () => false, run: skipped }
    await runJob(disabled, ctx())
    expect(skipped).not.toHaveBeenCalled()

    const run = vi.fn(async () => ({ changes: 1 }))
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const failed: Job = { name: 'failed job', everyMs: 1, run: async () => { throw new Error('boom') } }
    await expect(runJob(failed, { db: { run } as unknown as Database, env: {} })).resolves.toBeUndefined()
    const line = JSON.parse(String(logged.mock.calls[0]?.[0])) as Record<string, unknown>
    expect(line).toMatchObject({ event: 'job.failed', job: 'failed job' })
    // The run is recorded, so the health page can say a job is failing even when nobody read the log.
    expect(run).toHaveBeenCalled()
    logged.mockRestore()
  })
})
