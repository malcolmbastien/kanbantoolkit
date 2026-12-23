/**
 * The database, as the application sees it.
 *
 * D1 is SQLite, so the schema and the statements are SQLite and none of this is vendor-shaped.
 * Two implementations exist — one over D1 in `worker/d1.ts`, one over a file in
 * `server/index.node.ts` — and neither leaks: a route asks for rows and gets them, whichever
 * machine is answering.
 *
 * The interface is deliberately the four calls the application actually makes. It is not an ORM:
 * types are declared where a statement is written, which is affordable at this size and would not
 * be at ten times it. See `docs/server-runtime.md`.
 */

export interface Statement {
  sql: string
  params?: unknown[]
}

export interface Database {
  all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>
  get<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | undefined>
  run(sql: string, params?: unknown[]): Promise<{ changes: number }>
  /** Several statements as one unit, so a migration or a write applies whole or not at all. */
  batch(statements: Statement[]): Promise<void>
}

/** The marker migration 0062's trigger raises when a guarded claim changed no row. */
const GUARD_FAILURE = 'guard_failed'

/**
 * A conditional batch: `claim` changes a row only when its guard still holds, and `statements`
 * run only when it did. Both runtimes execute this as one transaction, so no dependent write can
 * land after a refused claim. `false` means the claim matched nothing and the unit rolled back;
 * other failures still throw. The barrier lives in migration 0062 rather than in a driver branch.
 */
export async function commitGuarded(
  db: Database,
  claim: Statement,
  statements: Statement[],
): Promise<boolean> {
  const barrier: Statement = {
    sql: 'INSERT INTO write_guard (id) SELECT 1 WHERE changes() = 0',
  }
  try {
    await db.batch([claim, barrier, ...statements])
    return true
  } catch (error) {
    if (mentionsGuardFailure(error, 0)) return false
    throw error
  }
}

function mentionsGuardFailure(error: unknown, depth: number): boolean {
  if (depth > 4 || !error) return false
  const message = typeof error === 'string' ? error : (error as { message?: unknown }).message
  if (typeof message === 'string' && message.includes(GUARD_FAILURE)) return true
  const cause = typeof error === 'object' ? (error as { cause?: unknown }).cause : undefined
  return cause ? mentionsGuardFailure(cause, depth + 1) : false
}

/**
 * A final invariant check inside a guarded batch: if `failure` is true, the barrier aborts and the
 * whole unit rolls back. Used where several statements together must leave a property true.
 */
export function failedAssertion(failure: string, params: unknown[] = []): Statement {
  return { sql: `INSERT INTO write_guard (id) SELECT 1 WHERE (${failure})`, params }
}
