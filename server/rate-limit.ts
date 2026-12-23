/**
 * A limit per credential, stored in the database (tasks 169, 170 and 168 share it).
 *
 * One statement increments the window and returns the new count, so concurrent requests on SQLite
 * or D1 cannot lose a spend. A restart keeps the window instead of granting a fresh minute. The
 * key is the credential's id, never the token secret. Old rows are swept by the periodic job.
 */

import type { Database } from './db'

export const WINDOW_MS = 60_000
/** Rows untouched for this long are no longer needed by any current window. */
export const RETAIN_WINDOW_MS = 3_600_000

export interface SpendResult {
  allowed: boolean
  remaining: number
  reset: number
}

/**
 * Spend one request against `key`'s minute. The answer carries what a RateLimit header needs.
 * `now` is injectable for deterministic tests; production uses the wall clock.
 */
export async function spend(
  db: Database,
  key: string,
  limit: number,
  options: { now?: number } = {},
): Promise<SpendResult> {
  const now = options.now ?? Date.now()
  const row = await db.get<{ started_at: number; count: number }>(
    `INSERT INTO rate_windows (key, started_at, count) VALUES (?1, ?2, 1)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN rate_windows.started_at <= ?3 THEN 1 ELSE rate_windows.count + 1 END,
       started_at = CASE WHEN rate_windows.started_at <= ?3 THEN ?2 ELSE rate_windows.started_at END
     RETURNING started_at, count`,
    [key, now, now - WINDOW_MS],
  )
  // A driver that does not return the row still leaves the committed window; assume the worst.
  const startedAt = Number(row?.started_at ?? now)
  const count = Number(row?.count ?? limit + 1)
  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    reset: Math.max(0, Math.ceil((startedAt + WINDOW_MS - now) / 1000)),
  }
}

/** Remove windows no current minute can reach. */
export async function pruneRateWindows(db: Database, now = Date.now()): Promise<number> {
  const result = await db.run('DELETE FROM rate_windows WHERE started_at < ?1', [now - RETAIN_WINDOW_MS])
  return result.changes
}

/** The limit is configuration (`docs/configure.md`); the default is generous for a script or a sync. */
export function limitPerMinute(env: unknown): number {
  const raw = (env as Record<string, unknown> | undefined)?.API_RATE_LIMIT
  const value = typeof raw === 'string' ? Number(raw) : typeof raw === 'number' ? raw : NaN
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 120
}
