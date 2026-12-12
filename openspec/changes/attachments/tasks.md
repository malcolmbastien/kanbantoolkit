# Tasks

## 1. Storage

- [x] 1.1 Add the table `attachments` with its index (migration 56) and raise `REQUIRED_SCHEMA`.
- [x] 1.2 Add the `Attachment` type, the `BlobStore` interface, `blobKey` and `memoryBlobs`.
- [x] 1.3 Add `s3ConfigFrom` and `s3Blobs` (path-style), imported only by the Node entry, and `runtime.blobs`.

## 2. Behaviour

- [x] 2.1 Add the operations `listAttachments`, `addAttachment`, `attachmentUrl` and `removeAttachment`.
- [x] 2.2 Mount the session routes under `/api/workspace` and the two `/api/v1` routes; raise the body ceiling for uploads.
- [x] 2.3 Include the table in the workspace's write and deletion; remove the objects when a workspace is deleted.
- [x] 2.4 Give `POST /api/v1/workspace` the whole-workspace ceiling of the session import (the file an importer posts is one document).

## 3. Card panel

- [x] 3.1 Add `src/lib/attachments.ts` (`fetchAttachments`, `uploadAttachment`, `deleteAttachment`, `formatSize`) with tests.
- [x] 3.2 Add the "Files" section to the card panel under the checklist.

## 4. Documents and checks

- [x] 4.1 Add the six variables to `.env.example`, `compose.yaml` and `docs/install.md`; the v1 routes to `docs/rest-api.md`.
- [x] 4.2 Run typecheck, lint, tests, spec:validate, scan, portable, docs:check and build.
