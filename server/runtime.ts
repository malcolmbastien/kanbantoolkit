/**
 * What the application asks of the machine it is running on.
 *
 * Two things genuinely differ between the hosted instance and a self-hosted one: where the database
 * is, and which header carries the client's address. Everything else — configuration, the provider
 * list, the salt — arrives as `env`, which is a set of bindings on Cloudflare and `process.env` on a
 * machine. Keeping this list short is what keeps `server/` portable.
 */

import type { Database } from './db'
import type { Mail } from './mail'
import type { BlobStore } from './blobs/store'

/** A copy this runtime can take, list, download and stage for restore. */
export interface BackupFile {
  name: string
  bytes: number
  createdAt: number
}

/**
 * File backups, when the runtime has a file to copy.
 *
 * A Worker has the provider's own backup facility and no filesystem, so it leaves this out. The
 * route asks whether it is there rather than which runtime it is on — the same rule the live
 * channel and mail follow.
 */
export interface RestoreStage {
  boards: number
  items: number
  name: string
}

/** The reading from checking a copy on disk against the same rules a restore applies. */
export interface BackupVerification {
  ok: boolean
  name?: string
  checkedAt: number
  durationMs: number
  bytes?: number
  integrity?: string
  schema?: number
  boards?: number
  items?: number
  error?: string
}

/** Whether automatic copies are configured, and how often. */
export interface BackupSchedule {
  enabled: boolean
  intervalHours: number
}

/** Where copies are also sent off this machine, when an object store is configured. */
export interface BackupOffsite {
  configured: boolean
  /** A human-readable destination safe to show in Admin (no credentials). */
  destination?: string
  bucket?: string
  prefix?: string
}

export interface OffsiteCopy {
  key: string
  destination: string
}

export interface BackupRuntime {
  create(now?: Date): BackupFile | Promise<BackupFile>
  list(): BackupFile[] | Promise<BackupFile[]>
  read(name: string): Uint8Array | undefined | Promise<Uint8Array | undefined>
  /** Verify an uploaded database and put it aside for the next boot. It does not replace live. */
  stageRestore(bytes: Uint8Array): RestoreStage | Promise<RestoreStage>
  /** Where file copies are written, when this runtime can report it. */
  directory?(): string | Promise<string>
  /** Choose the directory for future copies, returning the resolved path. */
  setDirectory?(path: string): string | Promise<string>
  /** Verify the newest local copy, or one named copy, without touching the live database. */
  verify?(name?: string): BackupVerification | Promise<BackupVerification>
  /** Send one local copy to the configured object store. */
  exportOffsite?(name: string): OffsiteCopy | Promise<OffsiteCopy>
  schedule?(): BackupSchedule
  offsite?(): BackupOffsite
}

export interface Runtime {
  /** The database for this request, or undefined when the deployment has none configured. */
  database(env: unknown): Database | undefined
  /** The address that made the request, as the runtime sees it. */
  clientIp(request: Request): string
  /**
   * The live channel, when this deployment has one. A Worker answers with a Durable Object, the
   * Node entry with its own WebSocket server, and a deployment with neither leaves this out — the
   * client then polls the same feed, and nothing else in the application changes.
   */
  live?: {
    /** Ring the bell: the workspace's feed has moved. Never says what moved. */
    publish(env: unknown, workspaceId: string, revision: number): Promise<void> | void
  }
  /**
   * Mail, when this deployment has a relay to send it through.
   *
   * The same shape as `live`: the Node entry speaks SMTP to whatever the operator configured, the
   * Worker has none, and a deployment without one simply does not offer a magic link (task 154.7).
   * A route asks whether it is there; it never asks which runtime it is on.
   */
  mail?: Mail
  /** A filesystem copy of the database, on a runtime that has one. */
  backups?: BackupRuntime
  /**
   * Where a card's files are kept, when this deployment has a bucket. The Node entry passes an S3
   * store when the operator configured one; without it the attachment routes answer 503 and nothing
   * else changes. A route asks whether it is there, never which runtime it is on.
   */
  blobs?: BlobStore
  /**
   * The secret a self-served store (the filesystem one) signs its download addresses with.
   * Present exactly when `blobs` serves bytes itself rather than presigning a bucket's; the
   * signed download route verifies against it and answers 503 without one, like no store.
   */
  blobSigningSecret?: string
  /**
   * The version this build is, when the runtime can say.
   *
   * An operator running three containers needs to tell them apart; `/api/health` is where they look,
   * and "which build is this" is a question a deployment answers better than a person remembers.
   */
  version?: string
}
