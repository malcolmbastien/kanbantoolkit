/**
 * Files on a card: list, add, hand out, remove.
 *
 * Both doors — the app's session routes (`server/attachments.ts`) and `/api/v1` — call these, so the
 * checks are made once: the card must be in the caller's workspace, a file is measured before
 * anything is stored, and the file's name goes into the table and never into the key. The bytes are
 * the store's business (`server/blobs/store.ts`); a download is a short-lived signed address.
 */

import type { Database } from '../db'
import type { Attachment } from '../../src/domain/types'
import { BLOB_TIMEOUT_MS, blobKey, downloadContentType, stagingBlobKey, type BlobStore } from '../blobs/store'
import { deadline } from '../deadline'
import { ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, itemOnArchivedBoard } from '../workspace/archived'
import { boundedLimit, decodeCursor, encodeCursor, no, ok, type Op } from './shared'
import { actorFromCaller, canItemActor, visibleItemIds } from '../board-access'

/** The largest file a card takes: 25 MB. */
export const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024
/** How long a download address works, in seconds. */
export const DOWNLOAD_SECONDS = 300
const MAX_FILE_NAME = 255
const MAX_ID = 100
const FALLBACK_TYPE = 'application/octet-stream'

/** What these acts need to know about who is asking; a session caller and a token caller both are. */
export interface AttachmentCaller {
  db: Database
  workspaceId: string
  user: { id: string; name?: string; email?: string; role?: string }
  role?: string
  workspaceRole?: string
}

/** What an upload brings: the file, and for a token the fields an importer keeps stable. */
export interface AttachmentInput {
  file: unknown
  id?: unknown
  createdAt?: unknown
  sha256?: unknown
}

interface Row {
  id: string
  item_id: string
  file_name: string
  content_type: string
  size: number
  sha256: string | null
  created_at: number
  created_by_id: string | null
}

const attachmentFrom = (row: Row): Attachment => ({
  id: row.id,
  itemId: row.item_id,
  fileName: row.file_name,
  contentType: row.content_type,
  size: Number(row.size),
  ...(row.sha256 ? { sha256: row.sha256 } : {}),
  createdAt: Number(row.created_at),
  ...(row.created_by_id ? { createdById: row.created_by_id } : {}),
})

const noItem = () => no(404, 'not_found', 'no such item')
const noAttachment = () => no(404, 'not_found', 'no such attachment')

/** Whether the card is this workspace's. A card elsewhere is the same 404 as no card at all. */
async function itemHere(caller: AttachmentCaller, itemId: string): Promise<boolean> {
  const row = await caller.db.get('SELECT 1 AS here FROM items WHERE id = ?1 AND workspace_id = ?2', [itemId, caller.workspaceId])
  return Boolean(row)
}

async function stored(caller: AttachmentCaller, id: string): Promise<Row | undefined> {
  return caller.db.get<Row>('SELECT * FROM attachments WHERE id = ?1 AND workspace_id = ?2', [id, caller.workspaceId])
}

/** A media type as a browser sends it, or the fallback for anything else. */
function mediaType(value: string): string {
  const type = value.trim()
  return type && type.length <= 255 && /^[\w.+-]+\/[\w.+-]+(\s*;.*)?$/.test(type) ? type : FALLBACK_TYPE
}

async function digest(bytes: Uint8Array): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>)
  return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * An upload whose id is already this card's. Without a checksum, or with the stored one, it is the
 * same file again and is answered from the table. With another checksum the file under that id has
 * changed, and reporting success would hide it: refused, and nothing is written.
 */
function repeated(row: Row, claimed: string | undefined): Op<{ attachment: Attachment; created: boolean }> {
  if (claimed !== undefined && claimed.trim().toLowerCase() !== (row.sha256 ?? '')) {
    return no(409, 'checksum_conflict', 'that id already holds a different file', { field: 'sha256' })
  }
  return ok({ attachment: attachmentFrom(row), created: false })
}

export interface AttachmentPage {
  data: Attachment[]
  nextCursor: string | null
  /** Files matching the current query, across every page. */
  total: number
  /** Their combined size in bytes. */
  totalSize: number
  /** Every file in the workspace, matching or not — what the Files header summarises. */
  workspaceTotal: number
  workspaceTotalSize: number
}

interface PageOptions {
  limit?: unknown
  cursor?: string
  q?: string
}

/** A cursor names the last row seen: `(created_at, id)` in the page's own order. */
function cursorOf(cursor: string | undefined): { at: number; id: string } | undefined {
  const decoded = decodeCursor(cursor)
  if (!decoded) return undefined
  const mark = decoded.indexOf('|')
  if (mark < 1) return undefined
  const at = Number(decoded.slice(0, mark))
  const id = decoded.slice(mark + 1)
  return Number.isFinite(at) && id ? { at, id } : undefined
}

const cursorFor = (row: Row) => encodeCursor(`${Number(row.created_at)}|${row.id}`)

/** A card's files, oldest first, a bounded page at a time. */
export async function listAttachments(
  caller: AttachmentCaller,
  itemId: string,
  options: PageOptions = {},
): Promise<Op<AttachmentPage>> {
  if (!(await itemHere(caller, itemId))) return noItem()
  const readAccess = await canItemActor(actorFromCaller(caller as never), itemId, 'item.read')
  if (!readAccess.visible || !readAccess.allowed) return noItem()
  const limit = boundedLimit(options.limit)
  const cursor = cursorOf(options.cursor)
  const where = ['workspace_id = ?1', 'item_id = ?2']
  const params: unknown[] = [caller.workspaceId, itemId]
  if (cursor) {
    params.push(cursor.at, cursor.at, cursor.id)
    where.push(`(created_at > ?${params.length - 2} OR (created_at = ?${params.length - 1} AND id > ?${params.length}))`)
  }
  params.push(limit + 1)
  const rows = await caller.db.all<Row>(
    `SELECT * FROM attachments WHERE ${where.join(' AND ')} ORDER BY created_at, id LIMIT ?${params.length}`,
    params,
  )
  const page = rows.slice(0, limit)
  const last = page[page.length - 1]
  const totals = await caller.db.get<{ total: number; total_size: number }>(
    'SELECT COUNT(*) AS total, COALESCE(SUM(size), 0) AS total_size FROM attachments WHERE workspace_id = ?1 AND item_id = ?2',
    [caller.workspaceId, itemId],
  )
  const total = Number(totals?.total ?? 0)
  const totalSize = Number(totals?.total_size ?? 0)
  return ok({
    data: page.map(attachmentFrom),
    nextCursor: rows.length > limit && last ? cursorFor(last) : null,
    total,
    totalSize,
    workspaceTotal: total,
    workspaceTotalSize: totalSize,
  })
}

/**
 * Every file in the caller's workspace, newest first, a cursor page at a time.
 *
 * Search matches the file's name, its card's title or any board carrying the card; totals are
 * aggregate reads over the indexed workspace rows rather than a client holding every file.
 */
export async function listWorkspaceAttachments(
  caller: AttachmentCaller,
  options: PageOptions = {},
): Promise<Op<AttachmentPage>> {
  const limit = boundedLimit(options.limit)
  const cursor = cursorOf(options.cursor)
  const params: unknown[] = [caller.workspaceId]
  const visible = await visibleItemIds(actorFromCaller(caller as never))
  const visibleMarks = [...visible].map((id) => {
    params.push(id)
    return `?${params.length}`
  })
  const visibleClause = visibleMarks.length ? `a.item_id IN (${visibleMarks.join(', ')})` : '1 = 0'
  let match = visibleClause
  const query = options.q?.trim().toLowerCase()
  if (query) {
    params.push(query)
    const needle = `?${params.length}`
    match = `(${visibleClause} AND (instr(lower(a.file_name), ${needle}) > 0
      OR instr(lower(coalesce(i.title, '')), ${needle}) > 0
      OR EXISTS (
        SELECT 1 FROM placements p JOIN boards b ON b.id = p.board_id AND b.workspace_id = p.workspace_id
         WHERE p.workspace_id = a.workspace_id AND p.item_id = a.item_id
           AND instr(lower(b.name), ${needle}) > 0
      )))`
  }
  const joins = `FROM attachments a
    LEFT JOIN items i ON i.id = a.item_id AND i.workspace_id = a.workspace_id`
  const totalParams = [...params]
  const cursorClauses: string[] = []
  if (cursor) {
    params.push(cursor.at, cursor.at, cursor.id)
    cursorClauses.push(`(a.created_at < ?${params.length - 2} OR (a.created_at = ?${params.length - 1} AND a.id > ?${params.length}))`)
  }
  const pageParams = [...params, limit + 1]
  const rows = await caller.db.all<Row>(
    `SELECT a.* ${joins}
      WHERE a.workspace_id = ?1 AND ${match} ${cursorClauses.length ? `AND ${cursorClauses[0]}` : ''}
      ORDER BY a.created_at DESC, a.id ASC LIMIT ?${pageParams.length}`,
    pageParams,
  )
  const page = rows.slice(0, limit)
  const last = page[page.length - 1]

  const totals = await caller.db.get<{
    workspace_total: number
    workspace_total_size: number
    matched: number
    matched_size: number
  }>(
    `SELECT COUNT(*) AS workspace_total, COALESCE(SUM(a.size), 0) AS workspace_total_size,
            COALESCE(SUM(CASE WHEN ${match} THEN 1 ELSE 0 END), 0) AS matched,
            COALESCE(SUM(CASE WHEN ${match} THEN a.size ELSE 0 END), 0) AS matched_size
       ${joins} WHERE a.workspace_id = ?1`,
    totalParams,
  )
  return ok({
    data: page.map(attachmentFrom),
    nextCursor: rows.length > limit && last ? cursorFor(last) : null,
    total: Number(totals?.matched ?? 0),
    totalSize: Number(totals?.matched_size ?? 0),
    workspaceTotal: Number(totals?.workspace_total ?? 0),
    workspaceTotalSize: Number(totals?.workspace_total_size ?? 0),
  })
}

/**
 * Keep a file on a card.
 *
 * `created` is false when the id was already this card's: a retry is answered with what is stored
 * and uploads nothing — unless it names a different checksum, which is a changed file (409). An `id`
 * and `createdAt` are an importer's, so a second run lands on the same rows; a `sha256` that does not
 * match the bytes refuses the file before anything is written.
 */
export async function addAttachment(
  caller: AttachmentCaller,
  blobs: BlobStore,
  itemId: string,
  input: AttachmentInput,
): Promise<Op<{ attachment: Attachment; created: boolean }>> {
  if (!(await itemHere(caller, itemId))) return noItem()
  const writeAccess = await canItemActor(actorFromCaller(caller as never), itemId, 'item.write')
  if (!writeAccess.visible) return noItem()
  if (!writeAccess.allowed) return no(403, 'role_forbidden', 'you cannot add files to cards on this board')
  if (await itemOnArchivedBoard(caller.db, caller.workspaceId, itemId)) {
    return no(409, ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, { itemId })
  }

  let id: string = crypto.randomUUID()
  if (input.id !== undefined) {
    if (typeof input.id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(input.id) || input.id.length > MAX_ID) {
      return no(422, 'invalid', `id must be 1 to ${MAX_ID} letters, digits, '.', '_' or '-'`, { field: 'id' })
    }
    id = input.id
    const existing = await caller.db.get<Row & { workspace_id: string }>('SELECT * FROM attachments WHERE id = ?1', [id])
    if (existing) {
      // The same file again: answered from the table. Anything else with that id is a different
      // file, and saying where it lives would be saying too much.
      if (existing.workspace_id === caller.workspaceId && existing.item_id === itemId) {
        return repeated(existing, typeof input.sha256 === 'string' ? input.sha256 : input.sha256 === undefined ? undefined : '')
      }
      return no(409, 'conflict', 'that id is already used by another attachment', { field: 'id' })
    }
  }

  let createdAt = Date.now()
  if (input.createdAt !== undefined) {
    const parsed = typeof input.createdAt === 'string' && /^\d{1,15}$/.test(input.createdAt.trim()) ? Number(input.createdAt) : NaN
    if (!Number.isSafeInteger(parsed)) {
      return no(422, 'invalid', 'createdAt must be epoch milliseconds', { field: 'createdAt' })
    }
    createdAt = parsed
  }

  const file = input.file
  if (!(file instanceof File)) return no(400, 'file_required', 'a multipart field `file` with the file is required')
  // Measured before it is read, and long before anything is stored.
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return no(413, 'too_large', 'a file may be at most 25 MB', { maxBytes: MAX_ATTACHMENT_BYTES })
  }
  const fileName = file.name
  if (!fileName.trim()) return no(422, 'invalid', 'the file needs a name', { field: 'file' })
  if (fileName.length > MAX_FILE_NAME) {
    return no(422, 'invalid', `a file name is at most ${MAX_FILE_NAME} characters`, { field: 'file' })
  }

  const bytes = new Uint8Array(await file.arrayBuffer())
  const sha256 = await digest(bytes)
  if (input.sha256 !== undefined) {
    const claimed = typeof input.sha256 === 'string' ? input.sha256.trim().toLowerCase() : ''
    if (claimed !== sha256) return no(422, 'checksum_mismatch', 'the file does not match the sha256 it was sent with', { field: 'sha256' })
  }

  const attachment: Attachment = {
    id,
    itemId,
    fileName,
    contentType: mediaType(file.type),
    size: bytes.byteLength,
    sha256,
    createdAt,
    createdById: caller.user.id,
  }

  // Stage under a unique key first. The final key is touched only after this attempt has won the
  // row, so a losing concurrent upload can never overwrite the winner's bytes. Any failed or
  // unclaimed attempt cleans its staging object in `finally`.
  const stagingKey = stagingBlobKey(caller.workspaceId)
  const finalKey = blobKey(caller.workspaceId, itemId, id)
  // One deadline covers the upload, publish and cleanup; a stalled store cannot make one request
  // wait for several timeouts in a row.
  const limit = deadline(BLOB_TIMEOUT_MS)
  let claimed = false
  let published = false
  try {
    await blobs.put(stagingKey, bytes, attachment.contentType, { signal: limit.signal })
    const written = await caller.db.run(
      `INSERT OR IGNORE INTO attachments (id, workspace_id, item_id, file_name, content_type, size, sha256, created_at, created_by_id)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
      [id, caller.workspaceId, itemId, fileName, attachment.contentType, attachment.size, sha256, createdAt, caller.user.id],
    )
    if (!written.changes) {
      // Two uploads with one id raced, and the other one landed first: its row is the answer.
      const winner = await stored(caller, id)
      if (winner && winner.item_id === itemId) {
        return repeated(winner, sha256)
      }
      return no(409, 'conflict', 'that id is already used by another attachment', { field: 'id' })
    }
    claimed = true
    await blobs.publish(stagingKey, finalKey, { signal: limit.signal })
    published = true
    return ok({ attachment, created: true })
  } catch (error) {
    if (claimed && !published) {
      // The row was ours but its bytes never reached the final key: remove both before failing so
      // no visible attachment points at nothing and a retry can start cleanly.
      await caller.db
        .run('DELETE FROM attachments WHERE id = ?1 AND workspace_id = ?2', [id, caller.workspaceId])
        .catch(() => {})
      await blobs.remove(finalKey, { signal: limit.signal }).catch(() => {})
    }
    throw error
  } finally {
    await blobs.remove(stagingKey, { signal: limit.signal }).catch(() => {})
    limit.cancel()
  }
}

/** A short-lived address for one file, which serves it under its own name. */
export async function attachmentUrl(caller: AttachmentCaller, blobs: BlobStore, id: string): Promise<Op<{ url: string }>> {
  const row = await stored(caller, id)
  if (!row) return noAttachment()
  const readAccess = await canItemActor(actorFromCaller(caller as never), row.item_id, 'item.read')
  if (!readAccess.visible || !readAccess.allowed) return noAttachment()
  const url = await blobs.signedUrl(blobKey(caller.workspaceId, row.item_id, row.id), {
    fileName: row.file_name,
    // Active types are served as opaque bytes; the stored type stays in the record for the UI.
    contentType: downloadContentType(row.content_type),
    expiresIn: DOWNLOAD_SECONDS,
  })
  return ok({ url })
}

/** Take a file off its card: the object, then the row, so a failure leaves something to retry. */
export async function removeAttachment(caller: AttachmentCaller, blobs: BlobStore, id: string): Promise<Op<{ id: string }>> {
  const row = await stored(caller, id)
  if (!row) return noAttachment()
  const writeAccess = await canItemActor(actorFromCaller(caller as never), row.item_id, 'item.write')
  if (!writeAccess.visible) return noAttachment()
  if (!writeAccess.allowed) return no(403, 'role_forbidden', 'you cannot remove files from cards on this board')
  if (await itemOnArchivedBoard(caller.db, caller.workspaceId, row.item_id)) {
    return no(409, ARCHIVED_BOARD_CODE, ARCHIVED_BOARD_MESSAGE, { itemId: row.item_id })
  }
  await blobs.remove(blobKey(caller.workspaceId, row.item_id, row.id))
  await caller.db.run('DELETE FROM attachments WHERE id = ?1 AND workspace_id = ?2', [id, caller.workspaceId])
  return ok({ id })
}
