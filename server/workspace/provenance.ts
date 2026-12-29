/**
 * Who did it, as the server records it.
 *
 * An ordinary item save is the browser's whole card, including the history it knows and the
 * creator it remembers. The browser is a copy, not the authority: on a normal write the caller is
 * the author of every new entry and criterion tick, and the card's creation metadata is written
 * once and kept. Historical authorship from a file belongs to the administrator's import — that
 * path parses a workspace and writes it directly, never through here.
 */

import type { CriterionCheck, Item, ItemLogEntry, ItemLogKind, User } from '../../src/domain/types'
import { mentionedIds } from '../../src/domain/mentions'

export type SanitizeResult =
  | { ok: true; item: Item }
  | { ok: false; status: 409 | 422; message: string }

function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const one = a as Record<string, unknown>
  const two = b as Record<string, unknown>
  const keys = Object.keys(one)
  if (keys.length !== Object.keys(two).length) return false
  return keys.every((key) => key in two && same(one[key], two[key]))
}

/** A stored history entry compared without its actor fields: an old client may not carry them. */
function sameHistoryContent(stored: ItemLogEntry, incoming: ItemLogEntry): boolean {
  const { by: _storedBy, via: _storedVia, ...left } = stored
  const { by: _incomingBy, via: _incomingVia, ...right } = incoming
  return same(left, right)
}

/** A stored tick compared without who made it: the original attribution stays. */
function sameCriterionContent(stored: CriterionCheck, incoming: CriterionCheck): boolean {
  const { by: _storedBy, ...left } = stored
  const { by: _incomingBy, ...right } = incoming
  return same(left, right)
}

function kindFitsOperation(kind: ItemLogKind, before: Item | undefined, after: Item): boolean {
  switch (kind) {
    case 'created':
      // A creation is the one act that may record a creation, and only for a card this write makes.
      return before === undefined
    case 'edited':
    case 'noted':
      return true
    case 'blocked':
      return before?.blocked !== true && after.blocked === true
    case 'unblocked':
      return before?.blocked === true && after.blocked !== true
    case 'archived':
      return before?.archived !== true && after.archived === true && !after.discarded
    case 'discarded':
    case 'cancelled':
      return before?.archived !== true && after.archived === true && after.discarded === true
    case 'unarchived':
      return before?.archived === true && after.archived !== true
    // Placement, links and WIP reasons have their own operations; this route changes content.
    default:
      return false
  }
}

export function attributeOrdinaryWrite(args: {
  incoming: Item
  current: Item | undefined
  actorId: string
  via?: string
  users: readonly User[]
}): SanitizeResult {
  const { incoming, current, actorId, via, users } = args
  const item: Item = { ...incoming }

  if (current) {
    // Creation is an immutable fact; an edit cannot move the card to another creator or clock.
    item.createdAt = current.createdAt
    if (current.createdById !== undefined) item.createdById = current.createdById
    else delete item.createdById
  } else {
    item.createdById = actorId
  }

  if (incoming.criteriaChecks !== undefined) {
    const stored = new Map((current?.criteriaChecks ?? []).map((check) => [check.criterionId, check]))
    const checks: CriterionCheck[] = []
    for (const check of incoming.criteriaChecks) {
      const existing = stored.get(check.criterionId)
      if (existing) {
        if (!sameCriterionContent(existing, check)) {
          return { ok: false, status: 409, message: 'a criterion tick is history and cannot be rewritten' }
        }
        checks.push(existing)
      } else {
        checks.push({ ...check, by: actorId })
      }
    }
    if (checks.length > 0) item.criteriaChecks = checks
    else delete item.criteriaChecks
  } else {
    delete item.criteriaChecks
  }

  const storedLog = new Map((current?.log ?? []).map((entry) => [entry.id, entry]))
  const seen = new Set<string>()
  const nextLog: ItemLogEntry[] = []
  let created = 0

  for (const raw of incoming.log ?? []) {
    if (seen.has(raw.id)) return { ok: false, status: 422, message: 'history entry ids must be unique' }
    seen.add(raw.id)

    const existing = storedLog.get(raw.id)
    if (existing) {
      if (!sameHistoryContent(existing, raw)) {
        return { ok: false, status: 409, message: 'history is append-only and cannot be rewritten' }
      }
      nextLog.push(existing)
      continue
    }

    if (!kindFitsOperation(raw.kind, current, item)) {
      return { ok: false, status: 422, message: 'that history event is not part of this change' }
    }
    if (raw.kind === 'created' && ++created > 1) {
      return { ok: false, status: 422, message: 'a card has one creation entry' }
    }

    const entry: ItemLogEntry = { ...raw, by: actorId }
    if (via) entry.via = via
    else delete entry.via

    if (raw.kind === 'noted') {
      const mentions = raw.note?.includes('@') ? mentionedIds(raw.note, [...users]) : []
      if (mentions.length > 0) entry.mentions = mentions
      else delete entry.mentions
    } else {
      delete entry.mentions
    }
    nextLog.push(entry)
  }

  if (nextLog.length > 0) item.log = nextLog
  else delete item.log

  return { ok: true, item }
}
