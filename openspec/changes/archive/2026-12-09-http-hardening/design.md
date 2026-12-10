# Design

## Context

`createApp` is the one handler both entries export, so a middleware there reaches every route on both
runtimes. The Node entry adds `/app`, `/assets/*` and `/favicon.svg` after `createApp`, and a Hono
middleware registered earlier wraps them too. The Cloudflare static host still takes `public/_headers`
for its own responses.

## Goals / Non-Goals

**Goals:**

- The same baseline whichever runtime serves the instance.
- Cache rules that fit what each URL is: a revalidated shell, immutable hashed chunks, private API.
- A bounded process memory footprint for static assets.

**Non-Goals:**

- HSTS in the app; it depends on the certificate and the host.
- Per-response nonces for inline styles; the app's styles are its own and `unsafe-inline` is already
  the site's policy.
- Caching API answers at all.

## Decisions

- **Middleware, not entry-specific wiring.** One place to change, and a new route inherits it. It runs
  after the handler so it can set headers on whatever response the route produced, including an error.
- **`connect-src 'self' ws: wss:`.** The live channel is same-origin on both entries, but some
  browsers and proxies treat a WebSocket scheme as distinct; naming both keeps the channel working
  without opening fetches to arbitrary hosts beyond the socket schemes.
- **Cache rules outside the middleware for static files.** The Node routes know whether a file is a
  hashed chunk or the document; the middleware cannot. API paths are recognised there because that
  rule is the same everywhere.
- **A bounded LRU.** Sixteen megabytes of assets is more than the app's first load and far less than a
  process leak; a cold read is a page-cache hit.

## Risks / Trade-offs

- **`ws:`/`wss:` in `connect-src` is broader than `'self'`.** It allows a socket to another host if
  the app ever opened one; the app does not, and the alternative breaks some proxies' upgrades.
- **The CSP is duplicated with `public/_headers`.** They must say the same thing; a future change
  should update both, and the spec states the requirements rather than the literal string.
