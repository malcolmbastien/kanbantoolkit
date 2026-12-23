/**
 * The files on a card, as the card panel asks for them.
 *
 * Attachments live on the server (rows in the workspace database, bytes in a bucket) and never in
 * the store or this browser's storage: the list is read when a card is opened. Two situations have
 * no files at all and are not errors to log: the demo, which has no server, and a server without a
 * bucket, whose routes answer 503. Both come out of here as an `ApiError` with status 503, so the
 * caller has one case to word.
 */

import type { Attachment } from '@/domain/types'
import { ApiError, apiFetch } from './api'
import { useAuth } from './auth'

/** What the server accepts; the browser checks first so a big file is never sent. */
export const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024

const base = '/api/workspace'

const unavailable = () => new ApiError(503, 'attachments are not configured')

/** Whether there is a server to ask: the demo has nobody to answer. */
export const attachmentsHosted = () => Boolean(useAuth.getState().user)

/** `1536` → `1.5 KB`. Binary units, one decimal from a kilobyte up. */
export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes
  let unit = -1
  do {
    value /= 1024
    unit += 1
  } while (value >= 1024 && unit < units.length - 1)
  return `${value.toFixed(1)} ${units[unit]}`
}

/** The address a download link points at; the server answers it with a redirect to a signed URL. */
export const attachmentHref = (id: string) => `${base}/attachments/${encodeURIComponent(id)}`

export async function fetchAttachments(itemId: string): Promise<Attachment[]> {
  if (!attachmentsHosted()) throw unavailable()
  const body = await apiFetch<{ data?: unknown }>(`${base}/items/${encodeURIComponent(itemId)}/attachments`)
  // A static host answers an API path with HTML (or nothing): there is no storage behind it.
  if (!body || !Array.isArray(body.data)) throw unavailable()
  return body.data as Attachment[]
}

export interface WorkspaceAttachmentPage {
  data: Attachment[]
  nextCursor: string | null
  total: number
  totalSize: number
  workspaceTotal: number
  workspaceTotalSize: number
}

/** A page of the workspace's files, newest first, with search done by the server. */
export async function fetchWorkspaceAttachments(
  options: { limit?: number; cursor?: string | null; q?: string } = {},
): Promise<WorkspaceAttachmentPage> {
  if (!attachmentsHosted()) throw unavailable()
  const params = new URLSearchParams()
  if (options.limit !== undefined) params.set('limit', String(options.limit))
  if (options.cursor) params.set('cursor', options.cursor)
  if (options.q?.trim()) params.set('q', options.q.trim())
  const query = params.toString()
  const body = await apiFetch<Partial<WorkspaceAttachmentPage> & { data?: unknown }>(
    `${base}/attachments${query ? `?${query}` : ''}`,
  )
  if (!body || !Array.isArray(body.data)) throw unavailable()
  return {
    data: body.data as Attachment[],
    nextCursor: typeof body.nextCursor === 'string' ? body.nextCursor : null,
    total: typeof body.total === 'number' ? body.total : body.data.length,
    totalSize: typeof body.totalSize === 'number' ? body.totalSize : 0,
    workspaceTotal: typeof body.workspaceTotal === 'number' ? body.workspaceTotal : body.data.length,
    workspaceTotalSize: typeof body.workspaceTotalSize === 'number' ? body.workspaceTotalSize : 0,
  }
}

export async function uploadAttachment(itemId: string, file: File): Promise<Attachment> {
  if (!attachmentsHosted()) throw unavailable()
  if (file.size > MAX_ATTACHMENT_BYTES) throw new ApiError(413, 'a file may be at most 25 MB')
  const form = new FormData()
  form.append('file', file, file.name)
  return apiFetch<Attachment>(`${base}/items/${encodeURIComponent(itemId)}/attachments`, { method: 'POST', body: form })
}

export async function deleteAttachment(id: string): Promise<void> {
  if (!attachmentsHosted()) throw unavailable()
  await apiFetch<void>(`${base}/attachments/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

/** A refusal in a sentence a person can act on. */
export function attachmentProblem(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 413) return 'A file may be at most 25 MB.'
    if (error.status === 503) return 'Files are not set up on this server.'
    if (error.status === 403) return 'You are not allowed to change files on this card.'
    if (error.status === 404) return 'That card or file no longer exists.'
    return error.message
  }
  return 'Could not reach the server. Try again.'
}
