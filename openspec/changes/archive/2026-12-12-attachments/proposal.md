# Proposal

## Why

Cards in another board tool carry files: offers, scans, screenshots. An import has to bring them
along, and a team keeps adding them afterwards. The workspace database is the wrong place for bytes,
and a public link to a file is the wrong way to hand one out.

## What Changes

- A card may carry files. Each is a row in `attachments` (migration 56): name, type, size, SHA-256,
  when and by whom. The bytes are in an S3-compatible bucket under `ws/<workspace>/items/<item>/<attachment>`,
  ids only.
- The app lists, uploads, downloads and removes them under `/api/workspace`; a download is a `302`
  to a signed address valid for 300 seconds, naming the file per RFC 5987.
- `/api/v1` lists and uploads them, with an optional `id`, `createdAt` and `sha256`, so an import can
  be repeated without duplicates and checked against its source. A known `id` with a different
  `sha256` is a changed file and answers 409 `checksum_conflict`.
- A file is at most 25 MB (413), its name at most 255 characters; a missing type becomes
  `application/octet-stream`. An instance without a bucket answers 503.
- Deleting a workspace deletes its rows and asks the bucket to remove each object; a failure there is
  logged and does not stop the deletion.
- The Node entry reads `S3_ENDPOINT_URL`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_REGION`
  (default `eu-central-1`) and `S3_USE_SSL`. The Worker has no store and never bundles the SDK.

- The card panel gets a "Files" section under the checklist: list, download link, upload (button or drop)
  and delete with a confirmation; read-only for viewers and archived cards. The count is not in the
  store, so cards on the board show no mark for files.

Out of scope: previews and attachments in the
workspace file — the export and import of the toolkit carry none. A database backup holds the table;
the files stay in the bucket.

## Capabilities

### New Capabilities

- `attachments`: files on cards, kept in a private bucket and reached through signed addresses.

### Modified Capabilities

_None._

## Impact

- `migrations/0056_attachments.sql`, `server/workspace/{schema,write,account,routes}.ts`
- `server/blobs/{store,s3}.ts`, `server/operations/attachments.ts`, `server/attachments.ts`,
  `server/v1/routes.ts`, `server/app.ts`, `server/runtime.ts`, `server/index.node.ts`
- `src/domain/types.ts`, `src/lib/attachments.ts`, `src/components/item-panel/Attachments.tsx`, `src/components/ItemPanel.tsx`
- `package.json` (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`), `.env.example`, `compose.yaml`
- `docs/install.md`, `docs/rest-api.md`
