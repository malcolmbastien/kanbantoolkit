# Proposal

## Why

The Cloudflare build gets its browser headers from `public/_headers`. The Node entry sent only a
content type, so a self-hosted instance exposed directly — a Docker host on a trusted network, a
trial without a proxy — was served without CSP, `nosniff` or a referrer policy. Its asset cache was
also an unbounded map, and its responses carried no cache rules at all.

## What Changes

- The app sets the browser baseline on both runtimes: CSP (`frame-ancestors 'none'`, same-origin
  scripts and fetches, `ws:`/`wss:` for the live channel), `X-Content-Type-Options`,
  `Referrer-Policy`, `Permissions-Policy` and `X-Frame-Options`.
- API, MCP and SCIM answers carry `Cache-Control: private, no-store`.
- The Node entry gives the app document `no-cache`, hashed assets one year and `immutable`, and the
  icon a day. Its in-memory asset cache is bounded and least-recently-used.
- The proxy guide treats headers as an override: an operator may add HSTS at the TLS terminator, but
  does not have to supply the baseline.

Out of scope: HSTS (it belongs to the certificate holder), changing the site's `_headers`, and
compressing responses in the app.

## Capabilities

### New Capabilities

- `http-hardening`: the browser headers and cache rules both runtimes share.

### Modified Capabilities

_None._

## Impact

- `server/app.ts`, `server/index.node.ts`
- `server/app.test.ts`, `scripts/smoke-node.mjs`
- `docs/tls.md`
