# Design

## Context

`createApp` owns every route and the error-report parser. Hono ships `bodyLimit`, which refuses a
declared `Content-Length` over the cap and counts a streamed body as it arrives, replacing the request
body with the buffered bytes so the handler still reads normally.

## Goals / Non-Goals

**Goals:**

- One ceiling per route, chosen before a handler runs.
- Refuse before materialising an oversized stream.
- Keep the largest legitimate write — a workspace import or a backup restore — working.

**Non-Goals:**

- Streaming the import or restore to disk in pieces; the ceilings bound them.
- A per-workspace or per-token quota.

## Decisions

- **One middleware, a per-request limit.** Hono's `bodyLimit` takes a fixed size, so the middleware
  chooses the size from the path and constructs the limiter for that request. Nesting limiters would
  read the body twice and the outer, smaller one would still refuse an allowed large document.
- **Ceilings are coarse on purpose.** A card with a 20 KB description is far below 2 MB; a 5,000-card
  workspace document can exceed it, so the three whole-workspace writes share 16 MB. Restore is a
  database file and keeps its existing 64 MB.
- **The doors get less.** `/api/auth/*` and `/api/invite/*` accept a password or a token, so 64 KB is
  ample and an unauthenticated flood allocates little before the rate limit answers.
- **`413` is the middleware's answer.** It uses the same JSON error shape as the rest of the API.

## Risks / Trade-offs

- **A legitimate import above 16 MB is refused.** The previous code also rejected it, only later and
  after buffering; the ceiling is now explicit and testable. An operator who needs more should export
  in parts rather than raise a number nobody measured.
