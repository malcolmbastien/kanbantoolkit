# Tasks

## 1. The store

- [x] 1.1 `get` on `BlobStore` (S3, memory, filesystem implementations); HMAC sign/verify helpers and the signed path builder in `blobs/store.ts`.
- [x] 1.2 `server/blobs/fs.ts`: atomic put, safe key-to-path mapping, signed download addresses.
- [x] 1.3 Unit tests: round-trip, traversal refusal, signature accept/reject/expiry.

## 2. The serving route and wiring

- [x] 2.1 Public signed download route (verify, record lookup, stream with disposition); `blobSigningSecret` on the runtime.
- [x] 2.2 Node entry selection (S3, then filesystem, then none) and secret generation; Worker tsconfig exclusion.
- [x] 2.3 Route-level test: upload through the API to a filesystem store, follow the signed address, tamper → 403.

## 3. Operator surface

- [x] 3.1 `.env.example` and `compose.yaml` passthrough; install docs subsection; backup doc already warns about the bucket — the directory rides the same volume.

## 4. Checks

- [x] 4.1 `npm test`
- [x] 4.2 `npm run typecheck`
- [x] 4.3 `npm run lint`
- [x] 4.4 `npm run spec:validate`
- [x] 4.5 `npm run scan`
- [x] 4.6 `npm run portable`
- [x] 4.7 `npm run docs:check`, `npm run build`, `npm run smoke:node`
