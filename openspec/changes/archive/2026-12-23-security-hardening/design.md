# Design

## Audit chain without runtime SQL crypto

SQLite/D1 cannot compute SHA-256 in pure SQL. The canonical event hash is therefore computed in
portable TypeScript (`server/sha256.ts`) when the audit statement is built. `prev_hash` is read by a
scalar subquery inside the same `INSERT` (`SELECT hash FROM audit_events ORDER BY id DESC LIMIT 1`),
so appends stay chained without a separate read-modify-write.

`audit_events.hash` is the event-content hash; `audit_events.prev_hash` is the previous row's hash.
`audit_chain` stores the last pruned row id/hash and a rolling chain digest. Verification walks rows
in id order, checks each content hash and link, and computes the rolling digest. Old rows with NULL
hash are reported as legacy. Retention deletes only an id-ordered prefix in bounded batches and
moves the checkpoint in the same transaction. `actor_id` is excluded from the canonical hash because
deleting an account legitimately nulls it through the foreign key.

## Rate windows

`rate_windows(key, started_at, count)` is keyed by the non-secret credential id (`tokenId` or
`scim:<token id>`). A single `INSERT ... ON CONFLICT DO UPDATE ... RETURNING` statement is atomic
on both SQLite and D1. A new window starts when `started_at <= now - 60000`. The existing response
headers and 429 shapes are unchanged. An hourly job removes rows older than one hour.

## Attachment delivery

`downloadContentType()` maps HTML/XHTML/SVG/XML/JavaScript/CSS to `application/octet-stream` while
leaving safe types (PDF, images, text) intact. Matching the stored name/type stays in the database.
App-served blob responses add `Content-Security-Policy: default-src 'none'; sandbox` and
`Cross-Origin-Resource-Policy: same-origin`; the global middleware no longer overwrites a route's
own CSP. S3/memory signed URLs receive the safe type and attachment disposition via their signed
parameters.

## Node webhook pinning

The shared `webhook-safety.ts` classifies IP literals and resolved addresses, with a separate
always-denied set (metadata, link-local, multicast, unspecified/0.0.0.0/8) that
`ALLOW_PRIVATE_WEBHOOKS` does not open. `outbound.node.ts` is imported only by the Node entry: it
resolves the hostname once, checks every answer, and implements a fetch-shaped `http`/`https`
request whose `lookup` returns only the checked address while Node keeps the original hostname for
Host/SNI/certificate verification. Responses are returned with null body and destroyed, matching
the dispatcher's no-body rule. The Worker keeps platform `fetch` and the documented limitation.

## Container

`compose.yaml` sets `read_only`, a `/tmp` tmpfs, `cap_drop: [ALL]` and
`no-new-privileges:true`; the smoke script and CI published-image run pass the same flags. `/data`
stays the only persistent writable path. The Alpine base remains because no Node 26 distroless image
is available.

## Supply chain

A separate `security.yml` runs CodeQL and dependency review with pinned Actions and least
privilege. The existing image job adds Trivy before publish; the publish job adds buildx SBOM and
max provenance, keyless cosign signing and a verification pass. No long-lived signing secret is
stored.
