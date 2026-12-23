/**
 * A card's files, for the app: `/api/workspace/items/:id/attachments` and `/api/workspace/attachments/:id`.
 *
 * The doors are the workspace's own (`requireWorkspace`): reading a card is enough to list and fetch
 * its files, and adding or removing one is `item.write`. The acts are the operations `/api/v1` uses
 * too (`server/operations/attachments.ts`). A download is never the bytes: it is a redirect to a
 * signed address that works for five minutes. Without a store the routes say so with a 503.
 */

import { Hono } from 'hono'
import type { Context } from 'hono'
import { requireWorkspace } from './access'
import type { Runtime } from './runtime'
import { blobKey, contentDisposition, downloadContentType, verifyDownloadSignature } from './blobs/store'
import { addAttachment, attachmentUrl, listAttachments, listWorkspaceAttachments, removeAttachment, type ApiFailure } from './operations'

type Ctx = Context<{ Bindings: object }>

const notConfigured = (c: Ctx) => c.json({ error: 'attachments are not configured' }, 503)
const refused = (c: Ctx, failure: ApiFailure) => c.json({ error: failure.message }, failure.status)

export function attachmentRoutes(runtime: Runtime) {
  const routes = new Hono<{ Bindings: object }>()

  routes.get('/attachments', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'board.read')
    if (allowed instanceof Response) return allowed
    if (!runtime.blobs) return notConfigured(c)

    const result = await listWorkspaceAttachments(allowed, {
      limit: c.req.query('limit'),
      cursor: c.req.query('cursor'),
      q: c.req.query('q'),
    })
    return result.ok ? c.json(result.value) : refused(c, result.error)
  })

  routes.get('/items/:id/attachments', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'board.read')
    if (allowed instanceof Response) return allowed
    if (!runtime.blobs) return notConfigured(c)

    const result = await listAttachments(allowed, c.req.param('id'), {
      limit: c.req.query('limit'),
      cursor: c.req.query('cursor'),
    })
    return result.ok ? c.json(result.value) : refused(c, result.error)
  })

  routes.post('/items/:id/attachments', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'item.write')
    if (allowed instanceof Response) return allowed
    const blobs = runtime.blobs
    if (!blobs) return notConfigured(c)

    const body = await c.req.parseBody().catch(() => ({}) as Record<string, unknown>)
    const result = await addAttachment(allowed, blobs, c.req.param('id'), { file: body.file })
    if (!result.ok) return refused(c, result.error)
    return c.json(result.value.attachment, result.value.created ? 201 : 200)
  })

  routes.get('/attachments/:id', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'board.read')
    if (allowed instanceof Response) return allowed
    if (!runtime.blobs) return notConfigured(c)

    const result = await attachmentUrl(allowed, runtime.blobs, c.req.param('id'))
    return result.ok ? c.redirect(result.value.url, 302) : refused(c, result.error)
  })

  // The self-served store's download: the signed address `signedUrl` handed out, verified
  // here instead of by a bucket. No session — the signature is the credential, expiring in
  // minutes like a presign — and the record, not the caller, says the file's name and type.
  routes.get('/attachments/:id/blob', async (c) => {
    const blobs = runtime.blobs
    const secret = runtime.blobSigningSecret
    if (!blobs || !secret) return notConfigured(c)
    const attachmentId = c.req.param('id')
    const valid = await verifyDownloadSignature(secret, attachmentId, Number(c.req.query('exp')), c.req.query('sig') ?? '')
    if (!valid) return c.json({ error: 'invalid signature' }, 403)
    const db = runtime.database(c.env)
    if (!db) return notConfigured(c)
    const row = await db.get<{ workspace_id: string; item_id: string; file_name: string; content_type: string }>(
      'SELECT workspace_id, item_id, file_name, content_type FROM attachments WHERE id = ?1',
      [attachmentId],
    )
    if (!row) return c.json({ error: 'attachment not found' }, 404)
    const bytes = await blobs.get(blobKey(row.workspace_id, row.item_id, attachmentId))
    if (!bytes) return c.json({ error: 'attachment not found' }, 404)
    return c.body(Uint8Array.from(bytes), 200, {
      'content-type': downloadContentType(row.content_type),
      'content-disposition': contentDisposition(row.file_name),
      'cache-control': 'private, no-store',
      'content-security-policy': "default-src 'none'; sandbox",
      'cross-origin-resource-policy': 'same-origin',
    })
  })

  routes.delete('/attachments/:id', async (c) => {
    const allowed = await requireWorkspace(c, runtime, 'item.write')
    if (allowed instanceof Response) return allowed
    if (!runtime.blobs) return notConfigured(c)

    const result = await removeAttachment(allowed, runtime.blobs, c.req.param('id'))
    return result.ok ? c.body(null, 204) : refused(c, result.error)
  })

  return routes
}
