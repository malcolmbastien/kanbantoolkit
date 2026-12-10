# Proposal

## Why

A webhook URL is administrator-supplied and fetched by the server, so without a destination rule it
is a request to any address the server can reach — including the loopback admin port, a cloud
metadata service or another machine on the private network. A profile picture URL has the same shape
from the browser's side: an external address tells its host who viewed the profile.

## What Changes

- A webhook must be http or https, carry no credentials, and resolve to the public internet. Loopback,
  link-local, private and reserved addresses and private names are refused when the endpoint is saved
  and again when a delivery is dispatched.
- Redirects are followed by hand, at most three hops, and each destination is checked the same way.
  A response body is never read; the connection is cancelled after the headers.
- `ALLOW_PRIVATE_WEBHOOKS=1` is the operator's explicit opt-in for a receiver on this machine.
- A profile picture must be a path on this instance or an embedded png/jpeg/webp under 256 KB. An
  external address, a protocol-relative address and a non-image data URL are refused, and the image
  loads with `no-referrer`.
- CSV exports stay faithful: a field beginning `=`, `+`, `-` or `@` is not prefixed, and the
  trade-off is documented rather than silently changing the bytes.

Out of scope: pinning a resolved address at connect time (DNS rebinding), and inbound webhooks.

## Capabilities

### New Capabilities

- `integrations`: where a webhook may be delivered, and which profile pictures are accepted.

### Modified Capabilities

_None._

## Impact

- `server/webhook-safety.ts`, `server/webhooks.ts`, `server/webhook-routes.ts`, `server/jobs.ts`
- `server/me.ts`, `src/components/PersonAvatar.tsx`
- `server/webhook-safety.test.ts`, `server/webhooks.test.ts`, `server/me.test.ts`
- `docs/webhooks.md`, `docs/configure.md`, `docs/security.md`, `src/domain/csv.ts`
