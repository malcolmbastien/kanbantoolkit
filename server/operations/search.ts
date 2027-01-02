/**
 * Global search and the note a token can append.
 *
 * Part of the operations contract in `./shared.ts`; `../operations.ts` re-exports it.
 */

import { searchHits } from '../../src/domain/search'
import { mentionedIds } from '../../src/domain/mentions'
import { itemBelongsElsewhere, readItem, readNotesMatching, readUsers } from '../workspace/read'
import { appendHistory } from '../workspace/write'
import { emitItemChange } from '../events'
import { ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, itemOnArchivedBoard } from '../workspace/archived'
import { auditWrite, boardActivityWrites, boundedLimit, compactItem, itemBoardIds, newId, no, ok, pageOf, type OpCaller } from './shared'
import type { ItemLogEntry } from '../../src/domain/types'
import { actorFromCaller, canItemActor, readCallerWorkspace } from '../board-access'

/** Who is acting: resolved from a bearer token, never from a request body. */

export async function search(caller: OpCaller, q: string, limit?: unknown) {
  if (!q.trim()) return ok({ data: [] })
  // Cards are read without their history; only the notes that could match are read, in SQL,
  // and attached to the card they belong to. Loading every note to search a word was the cost
  // this avoids (task 267).
  const state = await readCallerWorkspace(caller, { history: false })
  const notes = await readNotesMatching(caller.db, caller.workspaceId, q.trim())
  const placements = new Map(state.placements.map((p) => [p.itemId, p]))
  const items = state.items.map((item) => {
    const matching = notes.get(item.id)
    return matching ? { ...item, log: matching } : item
  })
  // The matching line travels with the item, additively: a client that only knows the old shape
  // still reads the same item, and a client that knows the field can say why it matched.
  const rows = searchHits(items.filter((item) => !item.archived), q).map((hit) => ({
    ...compactItem(hit.item, placements.get(hit.item.id)),
    match: hit.match,
  }))
  return ok(pageOf(rows, boundedLimit(limit)))
}

export interface NoteInput {
  text?: unknown
}

export async function addNote(caller: OpCaller, itemId: string, body: NoteInput) {
  const text = typeof body.text === 'string' ? body.text.trim() : ''
  if (!text) return no(422, 'invalid', '`text` is required: a note is something somebody wrote', { field: 'text' })
  if (text.length > 2000) return no(422, 'invalid', 'a note holds 2000 characters at most', { field: 'text' })

  const current = await readItem(caller.db, itemId, caller.workspaceId)
  if (!current) {
    if (await itemBelongsElsewhere(caller.db, itemId, caller.workspaceId)) return no(404, 'not_found', 'no such item')
    return no(404, 'not_found', 'no such item')
  }
  const access = await canItemActor(actorFromCaller(caller), itemId, 'item.comment')
  if (!access.visible) return no(404, 'not_found', 'no such item')
  if (!access.allowed) {
    return no(403, 'role_forbidden', `a ${caller.role} may not add a note`)
  }
  if (await itemOnArchivedBoard(caller.db, caller.workspaceId, itemId)) {
    return no(409, ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, { itemId })
  }

  // A mention is only looked for when the sentence carries one: a plain note does not need the
  // people directory read at all.
  const mentions = text.includes('@') ? mentionedIds(text, await readUsers(caller.db, caller.workspaceId)) : []
  const at = Date.now()
  const entry: ItemLogEntry = {
    id: newId('l'),
    at,
    kind: 'noted',
    note: text,
    by: caller.user.id,
    ...(caller.tokenName ? { via: caller.tokenName } : {}),
    ...(mentions.length ? { mentions } : {}),
  }

  // The note, its trail row and its board activity are one transaction. The same post-write
  // reading every other change uses then emits `item.noted`, subscribes its author to the card,
  // and reaches a receiver — without a second path that could drift.
  await appendHistory(caller.db, itemId, [entry], caller.workspaceId, [
    auditWrite(caller, 'item.note', itemId),
    ...boardActivityWrites(caller, 'card.updated', itemId, await itemBoardIds(caller, itemId)),
  ])
  await emitItemChange(caller.db, caller.workspaceId, current, { ...current, log: [...(current.log ?? []), entry] }, undefined, caller.user.id)
  return ok({ item: compactItem(current), entry })
}

