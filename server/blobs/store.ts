/**
 * Where a card's files are kept, as the application sees it.
 *
 * Put the bytes, get them, hand out a short-lived address, publish a staged object to its final
 * key, and remove. A route asks whether the runtime has a store (`runtime.blobs`) rather than which
 * one it is, so the S3 store (`server/blobs/s3.ts`) is imported only by the Node entry and the
 * Worker never carries its SDK.
 *
 * Two rules hold for every store. The key is made of ids alone — a file's name says something about
 * its content and its author, and it lives in the database, not in the bucket. And a file is only
 * ever read through a signed address that expires, so a bucket is never public.
 */

/** How long one network store operation may take before it is cancelled, in milliseconds. */
export const BLOB_TIMEOUT_MS = 10_000
/** How long a network store may take to establish its connection, in milliseconds. */
export const BLOB_CONNECT_TIMEOUT_MS = 5_000

/** An outer deadline for a multi-step operation; the store's own bound still applies. */
export interface BlobCall {
  signal?: AbortSignal
}

export interface BlobStore {
  put(key: string, body: Uint8Array, contentType: string, options?: BlobCall): Promise<void>
  /** The object's bytes, or nothing when the store holds none under this key. */
  get(key: string, options?: BlobCall): Promise<Uint8Array | undefined>
  /** An address that serves the object for `expiresIn` seconds, under the given name and type. */
  signedUrl(key: string, download: { fileName: string; contentType: string; expiresIn: number }): Promise<string>
  /** Move a staged object to its final key as one publish step where the store permits. */
  publish(from: string, to: string, options?: BlobCall): Promise<void>
  remove(key: string, options?: BlobCall): Promise<void>
}

/**
 * Signs (and verifies) a download address for a store that serves bytes itself, as the
 * filesystem store does: there is no bucket to presign against, so the app's own route
 * becomes the signer. HMAC-SHA256 over `<attachmentId>.<expiry>` — binding the signature to
 * one file and one moment — checked with `crypto.subtle`, which both runtimes have, so the
 * route that verifies it stays portable. A signature is only ever a download credential for
 * five minutes, the same trust shape as a bucket presign.
 */
async function downloadSignature(secret: string, attachmentId: string, expires: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${attachmentId}.${expires}`))
  return [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** The signed download path the filesystem store hands out for one attachment. */
export async function signedDownloadPath(secret: string, attachmentId: string, expiresInSeconds: number): Promise<string> {
  const expires = Math.floor(Date.now() / 1000) + expiresInSeconds
  const signature = await downloadSignature(secret, attachmentId, expires)
  return `/api/workspace/attachments/${encodeURIComponent(attachmentId)}/blob?exp=${expires}&sig=${signature}`
}

/** Whether a signed download path still carries a valid, unexpired signature for this file. */
export async function verifyDownloadSignature(secret: string, attachmentId: string, expires: number, signature: string): Promise<boolean> {
  if (!Number.isFinite(expires) || expires < Math.floor(Date.now() / 1000)) return false
  const expected = await downloadSignature(secret, attachmentId, expires)
  if (expected.length !== signature.length) return false
  let mismatch = 0
  for (let i = 0; i < expected.length; i++) mismatch |= expected.charCodeAt(i) ^ signature.charCodeAt(i)
  return mismatch === 0
}

/** The key of one file: the workspace, the card and the attachment, each by id. */
export function blobKey(workspaceId: string, itemId: string, attachmentId: string): string {
  // An id is the client's string, and a `/` inside one would add a level to the key.
  const part = (id: string) => encodeURIComponent(id)
  return `ws/${part(workspaceId)}/items/${part(itemId)}/${part(attachmentId)}`
}

/** A unique staging key for one upload attempt; an unclaimed attempt never touches a final key. */
export function stagingBlobKey(workspaceId: string): string {
  return `staging/${encodeURIComponent(workspaceId)}/${crypto.randomUUID()}`
}

/** RFC 5987's `ext-value` characters: what `encodeURIComponent` leaves alone, minus `'()*`. */
function rfc5987(value: string): string {
  return encodeURIComponent(value).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
}

const ACTIVE_TYPES =
  /^(text\/html|application\/xhtml\+xml|image\/svg\+xml|text\/xml|application\/xml|text\/javascript|application\/javascript|application\/ecmascript|text\/css)$/i

/**
 * The type a download is served as. The record keeps the type the browser reported for display, but
 * active content is never handed to a browser under an executable type: it is an opaque download.
 */
export function downloadContentType(contentType: string): string {
  const type = contentType.trim()
  const base = type.split(';')[0]?.trim().toLowerCase() ?? ''
  if (!base || ACTIVE_TYPES.test(base) || base.endsWith('+xml')) return 'application/octet-stream'
  return type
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
    async get(key) {
      return objects.get(key)?.body.slice()
    },
    async signedUrl(key, download) {
      const url = new URL(key, MEMORY_BLOB_URL)
      url.searchParams.set('expires-in', String(download.expiresIn))
      url.searchParams.set('response-content-type', download.contentType)
      url.searchParams.set('response-content-disposition', contentDisposition(download.fileName))
      return url.toString()
    },
    async publish(from, to) {
      const object = objects.get(from)
      if (!object) throw new Error('the staged object is missing')
      objects.set(to, { body: object.body.slice(), contentType: object.contentType })
      objects.delete(from)
    },
    async remove(key) {
      objects.delete(key)
    },
    keys: () => [...objects.keys()].sort(),
  }
}
