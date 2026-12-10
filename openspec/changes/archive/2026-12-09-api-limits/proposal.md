# Proposal

## Why

Several routes read a whole body into memory and only then compared its size: the error endpoint read
`text()` before its 8 KB check, backup restore read `arrayBuffer()` before its 64 MB check, and every
JSON route parsed first and sliced fields later. An unauthenticated caller could therefore allocate
without a ceiling before any rate limit or validation ran.

## What Changes

- A request passes through one body ceiling chosen from its route, applied before any handler parses.
- Ordinary writes get 2 MB; whole-workspace documents (import, structure, vocabulary) get 16 MB;
  backup restore gets 64 MB; the error report keeps 8 KB; unauthenticated auth and invite bodies get
  64 KB.
- An oversized body answers `413` with `{"error":"request body is too large"}` from the middleware,
  and a declared `Content-Length` is refused before the stream is read.
- Existing per-route checks stay as a second line, not the only one.

Out of scope: changing the size of what is accepted below the ceilings, and rate limiting.

## Capabilities

### New Capabilities

- `api-limits`: the request-body ceilings and the `413` answer.

### Modified Capabilities

_None._

## Impact

- `server/app.ts`, `server/app.test.ts`
- `docs/api.md`
