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
import { blobKey, type BlobStore } from '../blobs/store'
import { no, ok, type Op } from './shared'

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
  user: { id: string }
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

/** A card's files, oldest first. */
export async function listAttachments(caller: AttachmentCaller, itemId: string): Promise<Op<{ data: Attachment[] }>> {
  if (!(await itemHere(caller, itemId))) return noItem()
  const rows = await caller.db.all<Row>(
    'SELECT * FROM attachments WHERE workspace_id = ?1 AND item_id = ?2 ORDER BY created_at, id',
    [caller.workspaceId, itemId],
  )
  return ok({ data: rows.map(attachmentFrom) })
}

/** Every file in the caller's workspace, newest first, for the workspace Files view. */
export async function listWorkspaceAttachments(caller: AttachmentCaller): Promise<Op<{ data: Attachment[] }>> {
  const rows = await caller.db.all<Row>(
    'SELECT * FROM attachments WHERE workspace_id = ?1 ORDER BY created_at DESC, id',
    [caller.workspaceId],
  )
  return ok({ data: rows.map(attachmentFrom) })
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

  // The bytes first: a row that points at nothing would be a file the card shows and cannot serve.
  await blobs.put(blobKey(caller.workspaceId, itemId, id), bytes, attachment.contentType)
  const written = await caller.db.run(
    `INSERT OR IGNORE INTO attachments (id, workspace_id, item_id, file_name, content_type, size, sha256, created_at, created_by_id)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
    [id, caller.workspaceId, itemId, fileName, attachment.contentType, attachment.size, sha256, createdAt, caller.user.id],
  )
  if (!written.changes) {
    // Two uploads with one id raced, and the other one landed first: its row is the answer.
    const winner = await stored(caller, id)
    if (winner && winner.item_id === itemId) return repeated(winner, sha256)
    return no(409, 'conflict', 'that id is already used by another attachment', { field: 'id' })
  }
  return ok({ attachment, created: true })
}

/** A short-lived address for one file, which serves it under its own name. */
export async function attachmentUrl(caller: AttachmentCaller, blobs: BlobStore, id: string): Promise<Op<{ url: string }>> {
  const row = await stored(caller, id)
  if (!row) return noAttachment()
  const url = await blobs.signedUrl(blobKey(caller.workspaceId, row.item_id, row.id), {
    fileName: row.file_name,
    contentType: row.content_type,
    expiresIn: DOWNLOAD_SECONDS,
  })
  return ok({ url })
}

/** Take a file off its card: the object, then the row, so a failure leaves something to retry. */
export async function removeAttachment(caller: AttachmentCaller, blobs: BlobStore, id: string): Promise<Op<{ id: string }>> {
  const row = await stored(caller, id)
  if (!row) return noAttachment()
  await blobs.remove(blobKey(caller.workspaceId, row.item_id, row.id))
  await caller.db.run('DELETE FROM attachments WHERE id = ?1 AND workspace_id = ?2', [id, caller.workspaceId])
  return ok({ id })
}
