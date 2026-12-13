# Proposal

## Why

Card files ship with one store: an S3-compatible bucket. A single-node self-hosted instance — the common deployment, database file and all — must run a second service (MinIO, a cloud bucket, …) just to attach files, and its backup story splits in two: the database backup never copies the bucket. The `BlobStore` interface was built for more than one implementation; the filesystem is the one this deployment shape actually needs.

## What Changes

- A **filesystem store** for the Node entry: when `FILE_STORE_DIR` names a directory (and no S3 configuration is present), card files are kept as plain files under it, at the same id-only keys. Writes are atomic (temporary sibling, then rename).
- Downloads are served by the app: the store hands out short-lived **signed addresses to the app's own route** (HMAC over attachment id + expiry, secret from `BLOB_SIGNING_SECRET` or generated per boot), and the route verifies, looks the record up for its real name and type, and streams the bytes. No session is needed on that route — the signature is the credential, expiring in minutes like a presign.
- `BlobStore` gains a `get` call, implemented by the S3 store (GetObject) and the in-memory test store as well.
- Precedence is explicit: a configured S3 bucket wins; the directory is the fallback; with neither, routes answer 503 exactly as before. The Worker is unchanged (no store, 503) — the filesystem store is Node-only, like the SDK path.

Out of scope: serving uploads through the app (uploads still land server-side and are written by the store), replication/HA for the directory, and any change to the S3 store.

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `attachments`: a deployment may keep card files in a local directory, served under signed addresses by the app itself.

## Impact

- `server/blobs/fs.ts` (new), `server/blobs/store.ts` (`get`, signing helpers), `server/blobs/s3.ts` (`get`).
- `server/attachments.ts` (the signed download route), `server/runtime.ts` (`blobSigningSecret`), `server/index.node.ts` (selection between stores).
- `worker/tsconfig.json` (the Node-only store joins the exclusion list), `.env.example`, `compose.yaml`, `docs/install.md`, `docs/backup.md`.
