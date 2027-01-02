/**
 * The activity feed, newest first, with the cursor a client keeps.
 *
 * Part of the operations contract in `./shared.ts`; `../operations.ts` re-exports it.
 */

import { WEBHOOK_EVENT_TYPES, type WebhookEventType } from '../../src/domain/webhooks'
import { boundedLimit, no, ok, type Op, type OpCaller } from './shared'
import { actorFromCaller, visibleItemIds } from '../board-access'

/** Who is acting: resolved from a bearer token, never from a request body. */

export interface ActivityFilters {
  /** ISO timestamp or epoch milliseconds. Only events at or after it. */
  since?: string | number
  /** ISO timestamp or epoch milliseconds. Only events at or before it. */
  until?: string | number
  /** One event type, or a comma-separated list from the webhook contract. */
  type?: string
  itemId?: string
  limit?: unknown
  cursor?: string
}

function instant(value: string | number, field: string): Op<number> {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0) {
      return no(422, 'invalid', `\`${field}\` must be an ISO timestamp or epoch milliseconds`, { field })
    }
    return ok(Math.floor(value))
  }
  const trimmed = value.trim()
  if (!trimmed) return no(422, 'invalid', `\`${field}\` must be an ISO timestamp or epoch milliseconds`, { field })
  if (/^\d+$/.test(trimmed)) return ok(Number(trimmed))
  const parsed = Date.parse(trimmed)
  if (Number.isNaN(parsed)) return no(422, 'invalid', `\`${field}\` must be an ISO timestamp or epoch milliseconds`, { field })
  return ok(parsed)
}

export async function listActivity(caller: OpCaller, filters: ActivityFilters = {}) {
  const limit = boundedLimit(filters.limit)
  const params: unknown[] = [caller.workspaceId]
  const where: string[] = ['workspace_id = ?1']

  if (filters.since !== undefined && filters.since !== '') {
    const at = instant(filters.since, 'since')
    if (!at.ok) return at
    params.push(at.value)
    where.push(`occurred_at >= ?${params.length}`)
  }
  if (filters.until !== undefined && filters.until !== '') {
    const at = instant(filters.until, 'until')
    if (!at.ok) return at
    params.push(at.value)
    where.push(`occurred_at <= ?${params.length}`)
  }
  if (filters.itemId) {
    params.push(filters.itemId)
    where.push(`item_id = ?${params.length}`)
  }

  const asked = filters.type
    ?.split(',')
    .map((type) => type.trim())
    .filter(Boolean) ?? []
  if (asked.length) {
    const unknown = asked.filter((type) => !(WEBHOOK_EVENT_TYPES as readonly string[]).includes(type))
    if (unknown.length) {
      return no(422, 'invalid', '`type` takes the event types the webhook contract names', { field: 'type', unknown })
    }
    const start = params.length + 1
    for (const type of asked) params.push(type as WebhookEventType)
    where.push(`type IN (${asked.map((_, index) => `?${start + index}`).join(', ')})`)
  }

  // The cursor is the last `seq` of the previous page. It is a position in the outbox, not an id,
  // because the question "what came after this?" is the sequence.
  let after = 0
  if (filters.cursor) {
    const parsed = Number(filters.cursor)
    if (!Number.isInteger(parsed) || parsed < 0) return no(422, 'invalid', '`cursor` is the `nextCursor` of a previous answer', { field: 'cursor' })
    after = parsed
  }
  if (after) {
    params.push(after)
    where.push(`seq > ?${params.length}`)
  }
  params.push(limit + 1)

  const rows = await caller.db.all<{
    id: string
    type: string
    payload: string
    occurred_at: number
    actor_id: string | null
    item_id: string | null
    seq: number
  }>(
    `SELECT id, type, payload, occurred_at, actor_id, item_id, seq
       FROM outbound_events
      WHERE ${where.join(' AND ')}
      ORDER BY seq ASC
      LIMIT ?${params.length}`,
    params,
  )

  const visible = await visibleItemIds(actorFromCaller(caller))
  const filteredRows = rows.filter((row) => !row.item_id || visible.has(row.item_id))
  const page = filteredRows.slice(0, limit)
  const last = page[page.length - 1]
  return ok({
    data: page.map((row) => {
      const payload = JSON.parse(row.payload) as { data?: unknown }
      return {
        id: row.id,
        type: row.type,
        at: row.occurred_at,
        seq: row.seq,
        ...(row.item_id ? { itemId: row.item_id } : {}),
        ...(row.actor_id ? { actorId: row.actor_id } : {}),
        data: payload.data ?? {},
      }
    }),
    nextCursor: filteredRows.length > limit && last ? String(last.seq) : null,
  })
}

