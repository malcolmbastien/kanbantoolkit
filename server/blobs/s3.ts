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

import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { contentDisposition, type BlobStore } from './store'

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
  })
  const Bucket = config.bucket

  return {
    async put(key, body, contentType) {
      await client.send(new PutObjectCommand({ Bucket, Key: key, Body: body, ContentType: contentType, ContentLength: body.byteLength }))
    },
    async get(key) {
      try {
        const object = await client.send(new GetObjectCommand({ Bucket, Key: key }))
        return object.Body ? new Uint8Array(await object.Body.transformToByteArray()) : undefined
      } catch (error) {
        if ((error as { name?: string }).name === 'NoSuchKey') return undefined
        throw error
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
    async remove(key) {
      await client.send(new DeleteObjectCommand({ Bucket, Key: key }))
    },
  }
}
