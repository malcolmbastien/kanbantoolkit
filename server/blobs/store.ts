/**
 * Where a card's files are kept, as the application sees it.
 *
 * Three calls: put the bytes, hand out a short-lived address for them, and remove them. A route asks
 * whether the runtime has a store (`runtime.blobs`) rather than which one it is, so the S3 store
 * (`server/blobs/s3.ts`) is imported only by the Node entry and the Worker never carries its SDK.
 *
 * Two rules hold for every store. The key is made of ids alone — a file's name says something about
 * its content and its author, and it lives in the database, not in the bucket. And a file is only
 * ever read through a signed address that expires, so a bucket is never public.
 */

export interface BlobStore {
  put(key: string, body: Uint8Array, contentType: string): Promise<void>
  /** An address that serves the object for `expiresIn` seconds, under the given name and type. */
  signedUrl(key: string, download: { fileName: string; contentType: string; expiresIn: number }): Promise<string>
  remove(key: string): Promise<void>
}

/** The key of one file: the workspace, the card and the attachment, each by id. */
export function blobKey(workspaceId: string, itemId: string, attachmentId: string): string {
  // An id is the client's string, and a `/` inside one would add a level to the key.
  const part = (id: string) => encodeURIComponent(id)
  return `ws/${part(workspaceId)}/items/${part(itemId)}/${part(attachmentId)}`
}

/** RFC 5987's `ext-value` characters: what `encodeURIComponent` leaves alone, minus `'()*`. */
function rfc5987(value: string): string {
  return encodeURIComponent(value).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
}

/**
 * `Content-Disposition` for a download under its own name.
 *
 * `filename*` carries the name exactly, in UTF-8 (RFC 5987/6266), so umlauts, spaces and `+` arrive
 * as they were. `filename` is the plain fallback for a client that reads nothing else: printable
 * ASCII, with the quote, the backslash and everything else replaced.
 */
export function contentDisposition(fileName: string): string {
  const fallback = fileName.replace(/[^\x20-\x7e]|["\\]/g, '_')
  return `attachment; filename="${fallback}"; filename*=UTF-8''${rfc5987(fileName)}`
}

/** Where `memoryBlobs` pretends its objects are, so a test can recognise one of its addresses. */
export const MEMORY_BLOB_URL = 'https://blobs.invalid/'

/** A store in memory, for tests: the same contract, and the keys it holds to look at. */
export function memoryBlobs(): BlobStore & { keys(): string[] } {
  const objects = new Map<string, { body: Uint8Array; contentType: string }>()
  return {
    async put(key, body, contentType) {
      objects.set(key, { body: body.slice(), contentType })
    },
    async signedUrl(key, download) {
      const url = new URL(key, MEMORY_BLOB_URL)
      url.searchParams.set('expires-in', String(download.expiresIn))
      url.searchParams.set('response-content-type', download.contentType)
      url.searchParams.set('response-content-disposition', contentDisposition(download.fileName))
      return url.toString()
    },
    async remove(key) {
      objects.delete(key)
    },
    keys: () => [...objects.keys()].sort(),
  }
}
