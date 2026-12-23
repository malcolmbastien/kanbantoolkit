/**
 * A card's files in a local directory: the store for a single-node self-hosted instance that
 * runs no object store.
 *
 * Imported by `server/index.node.ts` and nothing else — `node:fs` does not exist in the Worker,
 * whose deployments keep answering 503 as they always have. The directory is the operator's:
 * point `FILE_STORE_DIR` at the same volume as the database and one backup, one volume copy,
 * captures both. Bytes are written to a temporary sibling and renamed into place, so a crash
 * mid-upload leaves litter, never a half-file at a real key.
 *
 * Downloads are served by the app itself: `signedUrl` hands out the signed route in
 * `blobs/store.ts` (see `signedDownloadPath`), and the attachments route verifies it, looks
 * the record up for its real name and type, and streams the bytes from `get`.
 */

import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { signedDownloadPath, type BlobStore } from './store'

/**
 * The file a key maps to, or nothing when the key is not a safe relative path. Keys are built
 * from encoded id segments (`blobKey`), so each segment decodes to one path component; a
 * decoded segment that is empty, a dot, or carries a separator can never be a directory the
 * store wrote, and is refused rather than resolved.
 */
function pathFor(root: string, key: string): string | undefined {
  const segments: string[] = []
  for (const raw of key.split('/')) {
    let segment: string
    try {
      segment = decodeURIComponent(raw)
    } catch {
      return undefined
    }
    if (!segment || segment === '.' || segment === '..' || segment.includes('/') || segment.includes('\\') || segment.includes('\0')) {
      return undefined
    }
    segments.push(segment)
  }
  return segments.length ? join(root, ...segments) : undefined
}

export function fsBlobs(root: string, signingSecret: string): BlobStore {
  return {
    async put(key, body) {
      const path = pathFor(root, key)
      if (!path) throw new Error(`invalid blob key: ${key}`)
      await mkdir(dirname(path), { recursive: true })
      const temporary = `${path}.tmp-${process.pid}-${randomBytes(6).toString('hex')}`
      await writeFile(temporary, body)
      await rename(temporary, path)
    },
    async get(key) {
      const path = pathFor(root, key)
      if (!path) return undefined
      try {
        return new Uint8Array(await readFile(path))
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
        throw error
      }
    },
    async signedUrl(key, download) {
      // The attachment id is the key's last segment, as `blobKey` wrote it. The name and type
      // the download is served under come from the record at serve time, not from here.
      const last = key.split('/').at(-1) ?? ''
      let attachmentId: string
      try {
        attachmentId = decodeURIComponent(last)
      } catch {
        attachmentId = last
      }
      return signedDownloadPath(signingSecret, attachmentId, download.expiresIn)
    },
    async publish(from, to) {
      const source = pathFor(root, from)
      const target = pathFor(root, to)
      if (!source || !target) throw new Error(`invalid blob key: ${!source ? from : to}`)
      await mkdir(dirname(target), { recursive: true })
      await rename(source, target)
    },
    async remove(key) {
      const path = pathFor(root, key)
      if (!path) return
      try {
        await unlink(path)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      }
    },
  }
}
