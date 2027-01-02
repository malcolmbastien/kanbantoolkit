/**
 * The trail access leaves.
 *
 * One writer, one vocabulary, and a statement builder so the record can share the transaction of the
 * change it describes. An access change that cannot be explained afterwards is not worth committing,
 * so the audit row is not a follow-up call: it goes in the same batch, and a batch that fails takes
 * both with it.
 *
 * No workspace in it. An actor, an action, a target, and a small JSON blob the event itself needs —
 * never a token, a cookie, a password, or a raw address. The address is hashed with the instance's
 * salt, which is the same hash the sign-in limiter counts.
 */

import type { Database, Statement } from './db'
import { sha256Hex } from './sha256'

/** The closed vocabulary. A new kind of access change is a new member here, and a decision. */
export type AuditAction =
  | 'signin'
  | 'password.set'
  | 'signin.setup'
  | 'signin.refused'
  | 'signout'
  | 'invite.create'
  | 'invite.resend'
  | 'invite.revoke'
  | 'invite.accepted'
  | 'user.edit'
  | 'user.role'
  | 'user.instance'
  | 'user.delete'
  | 'user.erase'
  | 'session.revoke'
  | 'identity.unlink'
  // Machine credentials (task 148): minted, revoked, and approved through a device code. The value
  // is never in the data — an audit trail that could be replayed is not an audit trail.
  | 'token.create'
  | 'token.revoke'
  | 'token.approve'
  // A write through `/api/v1` (task 169): the operation, the item, and the token. The app's own card
  // writes are not audited — they are a person's typing — but a script's are, and they say which
  // credential acted for whom.
  | 'api.write'
  // Provisioning (task 168). The actor is the directory, so the entry names the **token** rather than
  // pretending a person did it — and never the token's value.
  | 'scim.user.create'
  | 'scim.user.update'
  | 'scim.user.delete'
  | 'scim.group.create'
  | 'scim.group.update'
  | 'scim.group.delete'
  | 'scim.token.create'
  | 'scim.token.revoke'
  | 'user.deactivate'
  | 'user.activate'
  | 'instance.access'
  | 'instance.domains'
  | 'group.create'
  | 'group.edit'
  | 'group.delete'
  | 'group.member'
  | 'group.role'
  | 'workspace.delete'
  // `account.delete` is deliberately absent: closing the account removes this table with the rest,
  // so a trail entry for it would be deleted by the act it describes.
  | 'workspace.import'
  | 'workspace.settings'
  | 'workspace.role'
  | 'workspace.member.remove'
  | 'workspace.invite'
  | 'board.access'
  // Outbound webhooks: the endpoint's life, and a test somebody asked for. A secret is never in
  // the data — an audit trail that could be replayed is not an audit trail.
  | 'webhook.create'
  | 'webhook.update'
  | 'webhook.delete'
  | 'webhook.test'
  // A copy of the instance, and a restore staged for the next boot. The restore's own application
  // is written when the database it replaced is open again.
  | 'backup.create'
  | 'backup.download'
  | 'backup.restore.stage'
  | 'backup.restore.apply'
  | 'backup.configure'
  | 'backup.verify'

export interface AccessEvent {
  /** Who did it. Absent for something the system did, or for a refusal before anyone is known. */
  actorId?: string
  action: AuditAction
  targetType?: string
  targetId?: string
  /** A little context — never the workspace's own words. */
  data?: Record<string, unknown>
  /** The address, hashed with the instance's salt. */
  ipHash?: string
  /** Fixed timestamp, for tests and deterministic replays; production uses the wall clock. */
  at?: string
}

/** A row is a few hundred bytes; anything larger is not an event's description. */
const MAX_DATA = 2_000

/** How long a row is kept. Ninety days: enough to answer "who did that" about last quarter. */
export const RETENTION_DAYS = 90

interface AuditFields {
  at: string
  action: string
  targetType: string | null
  targetId: string | null
  data: string | null
  ipHash: string | null
}

/**
 * The canonical form whose SHA-256 is stored on each event.
 *
 * `actor_id` is deliberately excluded: deleting an account nulls it by foreign key and that is not
 * tampering. `at`, the action, target, data and the address hash are immutable event fields.
 */
export function auditEventHash(fields: AuditFields): string {
  return sha256Hex(
    JSON.stringify([
      'kanbantoolkit-audit-v1',
      fields.at,
      fields.action,
      fields.targetType,
      fields.targetId,
      fields.data,
      fields.ipHash,
    ]),
  )
}

/**
 * The row as a statement, for a batch that carries the change it describes.
 *
 * The hash covers the event fields. `prev_hash` is the previous row's hash read inside the insert
 * itself, so two concurrent appends remain one chain without a separate read-modify-write.
 */
export function statement(event: AccessEvent): Statement {
  const at = event.at ?? new Date().toISOString()
  const targetType = event.targetType ?? null
  const targetId = event.targetId ?? null
  const data = event.data ? JSON.stringify(event.data).slice(0, MAX_DATA) : null
  const ipHash = event.ipHash ?? null
  const hash = auditEventHash({ at, action: event.action, targetType, targetId, data, ipHash })
  return {
    sql: `INSERT INTO audit_events (at, actor_id, action, target_type, target_id, data, ip_hash, hash, prev_hash)
          VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8,
                  (SELECT COALESCE(hash, '') FROM audit_events ORDER BY id DESC LIMIT 1))`,
    params: [at, event.actorId ?? null, event.action, targetType, targetId, data, ipHash, hash],
  }
}

/** For a change that is a single statement and nothing else. */
export async function record(db: Database, event: AccessEvent): Promise<void> {
  const row = statement(event)
  await db.run(row.sql, row.params)
}

interface AuditRow {
  id: number
  at: string
  actor_id: string | null
  action: string
  target_type: string | null
  target_id: string | null
  data: string | null
  ip_hash: string | null
  hash: string | null
  prev_hash: string | null
}

interface ChainRow {
  pruned_id: number
  pruned_hash: string
  chain_hash: string
}

export interface AuditVerification {
  ok: boolean
  checked: number
  /** Rows written before the chain existed; readable, and explicitly not covered. */
  legacy: number
  checkpoint: { prunedId: number; prunedHash: string; chainHash: string }
  head?: { id: number; hash: string; chainHash: string }
  broken?: { id: number; reason: string }
}

async function chainOf(db: Database): Promise<{ prunedId: number; prunedHash: string; chainHash: string }> {
  const row = await db.get<ChainRow>('SELECT pruned_id, pruned_hash, chain_hash FROM audit_chain WHERE id = 1')
  return {
    prunedId: Number(row?.pruned_id ?? 0),
    prunedHash: row?.pruned_hash ?? '',
    chainHash: row?.chain_hash ?? '',
  }
}

/** Walk the chain in id order and report the first link that does not verify. */
export async function verifyAudit(db: Database): Promise<AuditVerification> {
  const checkpoint = await chainOf(db)
  const rows = await db.all<AuditRow>(
    `SELECT id, at, actor_id, action, target_type, target_id, data, ip_hash, hash, prev_hash
       FROM audit_events ORDER BY id ASC`,
  )
  let checked = 0
  let legacy = 0
  let chainHash = checkpoint.chainHash
  let expectedPrev = checkpoint.prunedHash
  let started = Boolean(checkpoint.chainHash)
  let head: AuditVerification['head']

  for (const row of rows) {
    if (row.id <= checkpoint.prunedId) continue
    if (row.hash === null) {
      if (started) {
        return {
          ok: false,
          checked,
          legacy,
          checkpoint,
          ...(head ? { head } : {}),
          broken: { id: row.id, reason: 'missing hash on a chained event' },
        }
      }
      legacy++
      continue
    }

    const expectedHash = auditEventHash({
      at: row.at,
      action: row.action,
      targetType: row.target_type,
      targetId: row.target_id,
      data: row.data,
      ipHash: row.ip_hash,
    })
    if (row.hash !== expectedHash) {
      return {
        ok: false,
        checked,
        legacy,
        checkpoint,
        ...(head ? { head } : {}),
        broken: { id: row.id, reason: 'event content does not match its hash' },
      }
    }
    if ((row.prev_hash ?? '') !== expectedPrev) {
      return {
        ok: false,
        checked,
        legacy,
        checkpoint,
        ...(head ? { head } : {}),
        broken: { id: row.id, reason: 'previous hash does not match the previous event' },
      }
    }

    chainHash = sha256Hex(`${chainHash}\n${row.hash}`)
    expectedPrev = row.hash
    started = true
    checked++
    head = { id: row.id, hash: row.hash, chainHash }
  }

  return {
    ok: true,
    checked,
    legacy,
    checkpoint,
    ...(head ? { head } : {}),
  }
}

/**
 * Forget what is older than the window.
 *
 * Only the oldest prefix is removed, in bounded batches, so the kept suffix stays contiguous with
 * the checkpoint. The delete and the checkpoint move commit together. The pruned rows are counted
 * in the log, not audited themselves: a row saying the log was trimmed would be trimmed next.
 */
export async function pruneAudit(db: Database, options: { now?: Date; days?: number } = {}): Promise<number> {
  const now = options.now ?? new Date()
  const cutoff = new Date(now.getTime() - (options.days ?? RETENTION_DAYS) * 86_400_000).toISOString()
  let removed = 0

  for (;;) {
    const rows = await db.all<{ id: number; at: string; hash: string | null }>(
      'SELECT id, at, hash FROM audit_events ORDER BY id ASC LIMIT 500',
    )
    if (!rows.length) break
    let count = 0
    let lastId: number | undefined
    let lastHash: string | undefined
    for (const row of rows) {
      if (row.at >= cutoff) break
      count++
      if (row.hash !== null) {
        lastId = row.id
        lastHash = row.hash
      }
    }
    if (count === 0) break

    const ids = rows.slice(0, count).map((row) => row.id)
    const placeholders = ids.map((_, index) => `?${index + 1}`).join(', ')
    const statements: Statement[] = [
      { sql: `DELETE FROM audit_events WHERE id IN (${placeholders})`, params: ids },
    ]
    if (lastId !== undefined && lastHash !== undefined) {
      const before = await chainOf(db)
      let chainHash = before.chainHash
      for (const row of rows.slice(0, count)) {
        if (row.hash !== null) chainHash = sha256Hex(`${chainHash}\n${row.hash}`)
      }
      statements.push({
        sql: 'UPDATE audit_chain SET pruned_id = ?1, pruned_hash = ?2, chain_hash = ?3 WHERE id = 1',
        params: [lastId, lastHash, chainHash],
      })
    }
    await db.batch(statements)
    removed += count
    if (count < rows.length) break
  }

  return removed
}
