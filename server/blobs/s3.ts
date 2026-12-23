/**
 * A card's files in an S3-compatible bucket.
 *
 * Imported by `server/index.node.ts` and nothing else, so the Worker bundle never contains the SDK.
 * The bucket stays private: a download is a signed `GET` that expires, and the name the file arrived
 * with travels in that address's `response-content-disposition`, never in the key.
 *
 * Path-style addressing, because an S3-compatible provider's endpoint is one host for every bucket.
 * The SDK's newer request checksums are asked for only where S3 requires them, because not every
 * compatible provider accepts them.
 */

import { CopyObjectCommand, DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { deadline } from '../deadline'
import {
  BLOB_CONNECT_TIMEOUT_MS,
  BLOB_TIMEOUT_MS,
  contentDisposition,
  type BlobCall,
  type BlobStore,
} from './store'

export interface S3Config {
  endpoint: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  region: string
  useSsl: boolean
}

const DEFAULT_REGION = 'eu-central-1'

function value(env: unknown, key: string): string | undefined {
  const raw = ((env ?? {}) as Record<string, unknown>)[key]
  return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined
}

/**
 * The bucket, from `S3_ENDPOINT_URL`, `S3_BUCKET`, `S3_ACCESS_KEY` and `S3_SECRET_KEY`, or nothing
 * when one of the four is missing — an instance without a bucket offers no attachments rather than
 * failing at the first upload. `S3_REGION` defaults to `eu-central-1`; `S3_USE_SSL=false` (or `0`)
 * is for a local test store over plain http.
 */
export function s3ConfigFrom(env: unknown): S3Config | undefined {
  const endpoint = value(env, 'S3_ENDPOINT_URL')
  const bucket = value(env, 'S3_BUCKET')
  const accessKeyId = value(env, 'S3_ACCESS_KEY')
  const secretAccessKey = value(env, 'S3_SECRET_KEY')
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return undefined
  const ssl = (value(env, 'S3_USE_SSL') ?? 'true').toLowerCase()
  return {
    endpoint,
    bucket,
    accessKeyId,
    secretAccessKey,
    region: value(env, 'S3_REGION') ?? DEFAULT_REGION,
    useSsl: ssl !== 'false' && ssl !== '0' && ssl !== 'no',
  }
}

const TIMEOUT_MESSAGE = 'the file store did not answer in time'

/** One signal for an operation: its outer deadline if any, and the store's own bound. */
function signalFor(call?: BlobCall): { signal: AbortSignal; cancel(): void } {
  const own = deadline(BLOB_TIMEOUT_MS)
  const outer = call?.signal
  if (!outer) return own
  if (outer.aborted) {
    own.cancel()
    return { signal: AbortSignal.abort(), cancel: () => {} }
  }
  const controller = new AbortController()
  const abort = () => controller.abort()
  outer.addEventListener('abort', abort, { once: true })
  own.signal.addEventListener('abort', abort, { once: true })
  return {
    signal: controller.signal,
    cancel: () => {
      own.cancel()
      outer.removeEventListener('abort', abort)
    },
  }
}

function expired(signal: AbortSignal, error: unknown): boolean {
  if (signal.aborted) return true
  const name = (error as { name?: string } | undefined)?.name
  return name === 'TimeoutError' || name === 'AbortError'
}

/** A timeout becomes a plain sentence; a raw SDK error can carry request metadata into a log. */
function failure(signal: AbortSignal, error: unknown): unknown {
  return expired(signal, error) ? new Error(TIMEOUT_MESSAGE) : error
}

export function s3Blobs(config: S3Config): BlobStore {
  // An endpoint given as a bare host takes its scheme from `S3_USE_SSL`.
  const endpoint = /^https?:\/\//i.test(config.endpoint) ? config.endpoint : `${config.useSsl ? 'https' : 'http'}://${config.endpoint}`
  const client = new S3Client({
    endpoint,
    region: config.region,
    forcePathStyle: true,
    tls: config.useSsl,
    credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
    // A stalled connect or response loses to the command's own abort signal, and a socket is
    // destroyed rather than left hanging when either bound is reached.
    requestHandler: {
      connectionTimeout: BLOB_CONNECT_TIMEOUT_MS,
      requestTimeout: BLOB_TIMEOUT_MS,
      throwOnRequestTimeout: true,
    },
  })
  const Bucket = config.bucket

  return {
    async put(key, body, contentType, options) {
      const limit = signalFor(options)
      try {
        await client.send(
          new PutObjectCommand({ Bucket, Key: key, Body: body, ContentType: contentType, ContentLength: body.byteLength }),
          { abortSignal: limit.signal },
        )
      } catch (error) {
        throw failure(limit.signal, error)
      } finally {
        limit.cancel()
      }
    },
    async get(key, options) {
      const limit = signalFor(options)
      const signal = limit.signal
      try {
        const object = await client.send(new GetObjectCommand({ Bucket, Key: key }), { abortSignal: signal })
        if (!object.Body) return undefined
        const body = object.Body as typeof object.Body & { destroy?: () => void }
        if (signal.aborted) {
          body.destroy?.()
          throw new Error(TIMEOUT_MESSAGE)
        }
        return new Uint8Array(
          await new Promise<Uint8Array>((resolve, reject) => {
            const onAbort = () => {
              body.destroy?.()
              reject(new Error(TIMEOUT_MESSAGE))
            }
            signal.addEventListener('abort', onAbort, { once: true })
            body.transformToByteArray().then(
              (bytes: Uint8Array) => {
                signal.removeEventListener('abort', onAbort)
                resolve(bytes)
              },
              (error: unknown) => {
                signal.removeEventListener('abort', onAbort)
                reject(failure(signal, error))
              },
            )
          }),
        )
      } catch (error) {
        if ((error as { name?: string }).name === 'NoSuchKey') return undefined
        throw failure(signal, error)
      } finally {
        limit.cancel()
      }
    },
    async signedUrl(key, download) {
      const command = new GetObjectCommand({
        Bucket,
        Key: key,
        ResponseContentType: download.contentType,
        ResponseContentDisposition: contentDisposition(download.fileName),
      })
      return getSignedUrl(client, command, { expiresIn: download.expiresIn })
    },
    async publish(from, to, options) {
      const limit = signalFor(options)
      const signal = limit.signal
      const encoded = (key: string) => key.split('/').map(encodeURIComponent).join('/')
      try {
        await client.send(
          new CopyObjectCommand({
            Bucket,
            Key: to,
            CopySource: `${encodeURIComponent(Bucket)}/${encoded(from)}`,
          }),
          { abortSignal: signal },
        )
        await client.send(new DeleteObjectCommand({ Bucket, Key: from }), { abortSignal: signal })
      } catch (error) {
        throw failure(signal, error)
      } finally {
        limit.cancel()
      }
    },
    async remove(key, options) {
      const limit = signalFor(options)
      try {
        await client.send(new DeleteObjectCommand({ Bucket, Key: key }), { abortSignal: limit.signal })
      } catch (error) {
        throw failure(limit.signal, error)
      } finally {
        limit.cancel()
      }
    },
  }
}
