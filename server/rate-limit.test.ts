import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import type { Database } from './db'
import { fromSqlite } from './sqlite'
import { RETAIN_WINDOW_MS, WINDOW_MS, pruneRateWindows, spend } from './rate-limit'

const MIGRATIONS = new URL('../migrations/', import.meta.url)

function apply(raw: DatabaseSync): void {
  raw.exec('PRAGMA foreign_keys = ON')
  for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith('.sql')).sort()) {
    raw.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'))
  }
}

function memory(): Database {
  const raw = new DatabaseSync(':memory:')
  apply(raw)
  return fromSqlite(raw)
}

describe('the persistent token rate limit', () => {
  it('keeps an exhausted window across a database reopen', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'kanban-rate-'))
    const path = join(dir, 'limits.db')
    try {
      const firstRaw = new DatabaseSync(path)
      apply(firstRaw)
      const first = fromSqlite(firstRaw)
      const now = 1_700_000_000_000
      expect(await spend(first, 'token-id-1', 2, { now })).toMatchObject({ allowed: true, remaining: 1 })
      expect(await spend(first, 'token-id-1', 2, { now })).toMatchObject({ allowed: true, remaining: 0 })
      expect(await spend(first, 'token-id-1', 2, { now })).toMatchObject({ allowed: false, remaining: 0 })
      firstRaw.close()

      const secondRaw = new DatabaseSync(path)
      const second = fromSqlite(secondRaw)
      const refused = await spend(second, 'token-id-1', 2, { now: now + 1_000 })
      expect(refused.allowed).toBe(false)
      expect(refused.reset).toBeGreaterThan(0)
      secondRaw.close()
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('counts concurrent spends atomically and resets on a new window', async () => {
    const db = memory()
    const now = 1_700_000_000_000
    const results = await Promise.all(
      Array.from({ length: 10 }, () => spend(db, 'token-id-2', 3, { now })),
    )
    expect(results.filter((result) => result.allowed)).toHaveLength(3)
    expect(results.map((result) => result.remaining).sort()).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 1, 2])
    // The key is the credential id, never a token secret.
    expect(await db.all<{ key: string }>('SELECT key FROM rate_windows')).toEqual([{ key: 'token-id-2' }])

    const reset = await spend(db, 'token-id-2', 3, { now: now + WINDOW_MS })
    expect(reset).toMatchObject({ allowed: true, remaining: 2 })
  })

  it('sweeps windows no current minute can reach', async () => {
    const db = memory()
    const now = 1_700_000_000_000
    await spend(db, 'old', 10, { now })
    await spend(db, 'fresh', 10, { now: now + RETAIN_WINDOW_MS })
    expect(await pruneRateWindows(db, now + RETAIN_WINDOW_MS + 1)).toBe(1)
    expect(await db.all<{ key: string }>('SELECT key FROM rate_windows')).toEqual([{ key: 'fresh' }])
  })
})
