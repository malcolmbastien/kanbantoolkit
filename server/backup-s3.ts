/**
 * Off-site copies of the SQLite snapshot in an S3-compatible bucket.
 *
 * Imported only by the Node entry, so the Worker bundle never carries the SDK. A scheduled copy is
 * written locally first and then uploaded under `BACKUP_S3_PREFIX` (default `backups/`); the local
 * file remains the source a restore uses, and the bucket is the second copy on another machine.
 *
 * Configuration reads the dedicated `BACKUP_S3_*` variables and falls back to the instance's
 * existing `S3_*` bucket so one S3-compatible store can keep both card files and backups without a
 * second set of credentials. The prefix keeps the two apart.
 */

import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import type { BackupOffsite, OffsiteCopy } from './runtime'

export interface BackupS3Config {
  endpoint: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  region: string
  useSsl: boolean
  prefix: string
}

const PREFIX = 'backups/'

function value(env: unknown, key: string): string | undefined {
  const raw = ((env ?? {}) as Record<string, unknown>)[key]
  return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined
}

function prefixed(env: unknown, name: string): string | undefined {
  return value(env, `BACKUP_S3_${name}`) ?? value(env, `S3_${name}`)
}

function prefixOf(raw: string | undefined): string {
  if (raw === undefined) return PREFIX
  const trimmed = raw.trim().replace(/^\/+/, '')
  if (!trimmed) return ''
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`
}

/**
 * The backup bucket, from `BACKUP_S3_*` with `S3_*` as fallback, or nothing when one of the four
 * required values is missing. `BACKUP_S3_PREFIX` defaults to `backups/`; an empty value puts objects
 * at the bucket root.
 */
export function backupS3ConfigFrom(env: unknown): BackupS3Config | undefined {
  const endpoint = prefixed(env, 'ENDPOINT_URL')
  const bucket = prefixed(env, 'BUCKET')
  const accessKeyId = prefixed(env, 'ACCESS_KEY')
  const secretAccessKey = prefixed(env, 'SECRET_KEY')
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return undefined
  const ssl = (prefixed(env, 'USE_SSL') ?? 'true').toLowerCase()
  return {
    endpoint,
    bucket,
    accessKeyId,
    secretAccessKey,
    region: prefixed(env, 'REGION') ?? 'eu-central-1',
    useSsl: ssl !== 'false' && ssl !== '0' && ssl !== 'no',
    prefix: prefixOf(value(env, 'BACKUP_S3_PREFIX')),
  }
}

function endpointUrl(config: BackupS3Config): string {
  return /^https?:\/\//i.test(config.endpoint)
    ? config.endpoint
    : `${config.useSsl ? 'https' : 'http'}://${config.endpoint}`
}

function destinationOf(config: BackupS3Config): string {
  let host = config.endpoint
  try {
    host = new URL(endpointUrl(config)).host
  } catch {
    // A bare endpoint that is not a URL is still readable as typed.
  }
  return `${host}/${config.bucket}/${config.prefix}`
}

/** An off-site uploader and its safe description for Admin. */
export function s3BackupUploader(config: BackupS3Config): {
  describe: BackupOffsite
  upload: (name: string, bytes: Uint8Array) => Promise<OffsiteCopy>
} {
  const client = new S3Client({
    endpoint: endpointUrl(config),
    region: config.region,
    forcePathStyle: true,
    tls: config.useSsl,
    credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
    requestHandler: { connectionTimeout: 5_000, requestTimeout: 30_000, throwOnRequestTimeout: true },
  })
  const destination = destinationOf(config)
  const describe: BackupOffsite = {
    configured: true,
    destination,
    bucket: config.bucket,
    prefix: config.prefix,
  }
  return {
    describe,
    async upload(name, bytes) {
      const key = `${config.prefix}${name}`
      await client.send(
        new PutObjectCommand({
          Bucket: config.bucket,
          Key: key,
          Body: bytes,
          ContentType: 'application/vnd.sqlite3',
          ContentLength: bytes.byteLength,
        }),
        { abortSignal: AbortSignal.timeout(30_000) },
      )
      return { key, destination }
    },
  }
}
