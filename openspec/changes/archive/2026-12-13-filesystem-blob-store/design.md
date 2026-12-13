# Design

## Context

Attachments shipped on a `BlobStore` interface of three calls — put, signedUrl, remove — with the S3 implementation imported only by the Node entry. Two of those calls assume a bucket: there is no filesystem equivalent of a presigned URL, and no way to read bytes back through the interface at all. A local store therefore needs the app to serve downloads itself, which means a `get` on the interface and a signed route to serve from.

## Goals / Non-Goals

**Goals:**

- A single-node instance attaches files with zero additional services, and one volume backup captures database and files together.
- The trust shape is unchanged: files are never public; every download is an expiring signed address, whether a bucket signed it or the app did.

**Non-Goals:**

- Multi-instance sharing of one directory, or any locking coordination — the SQLite deployment this serves is already single-node.
- Uploads in the download route's image: uploads still arrive at the app (25 MB cap) and are written through `put`.

## Decisions

- **`get(key)` joins the interface**, returning bytes or nothing. The S3 store implements it with `GetObject` (miss → `undefined`); the route that serves filesystem downloads takes the file's name and content type from its database record, never from the caller, and the key is re-derived from the record's ids — so a signature binds one attachment, and the path can carry nothing else.
- **Signing is HMAC-SHA256 via `crypto.subtle`** (`signDownload`/`verifyDownloadSignature` in `blobs/store.ts`), over `<attachmentId>.<expiry>`, constant-time compared, expiry checked in the verifier. `subtle` exists in both runtimes, so the verification route stays portable while only the store is Node-only.
- **The secret is deployment config, generated if unset.** `BLOB_SIGNING_SECRET` pins it across restarts; unset, the Node entry generates one per boot — live links (five minutes) die on restart, which is acceptable and documented, and no secret is ever persisted by the app itself.
- **Keys map to paths defensively**: each encoded segment is decoded and rejected if empty, `.`/`..`, or separator-bearing, so no key can escape the root. Writes go to a temporary sibling and rename, so readers never see a partial file.
- **Selection precedence is S3, then filesystem, then none** — an operator with a bucket configured keeps exactly today's behaviour; the directory is only consulted when no bucket is.
- **`server/blobs/fs.ts` joins the Worker project's exclusion list** beside `index.node.ts`: it is Node-only by construction (`node:fs`), and the Worker typecheck covers all of `server/` by default.

## Risks / Trade-offs

- Two download paths now exist (bucket presign vs app-served). They share the record, the expiry shape, and the route that hands them out; only the bytes' origin differs, which is the interface's whole point.
- A generated-per-boot secret means a restart invalidates in-flight download links. Five-minute links make that a shrug; operators who care set the env var.
