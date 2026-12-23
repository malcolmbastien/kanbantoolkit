# Proposal

## Why

A review of OpenTodo's published threat model, signed-app and release practices, backup
documentation and MCP guidance found a set of security controls worth adopting in Kanban Toolkit.
The application already has password hashing, hashed sessions/tokens, role checks and pinned
dependencies, but several controls were missing or only documented as limitations: an audit trail
tamper check, a database-backed API rate limit, hardened attachment delivery, DNS-pinned Node
webhook delivery, per-instance disclosure metadata, and supply-chain scanning/signing.

## What Changes

- Add CodeQL and dependency review workflows and a seven-day Dependabot cooldown for routine
  version updates (security updates remain immediate).
- Scan the runtime image before publishing, generate SBOM/provenance with buildx, and sign the
  published digest with keyless cosign.
- Expand the disclosure policy and serve `GET /.well-known/security.txt` from every instance, with
  operator overrides.
- Make the audit trail tamper-evident with per-event hashes and a retention checkpoint; add
  verification and NDJSON export routes, boot/periodic verification, and tests for tampering.
- Harden attachment downloads: map active content to opaque downloads and add a sandboxed CSP and
  cross-origin resource policy on app-served files.
- Persist API/MCP/SCIM token rate-limit windows in SQLite/D1 so a restart does not reset them.
- Resolve, check every address and pin Node webhook sockets; keep metadata denied even when
  `ALLOW_PRIVATE_WEBHOOKS` is set, and document the Worker DNS limitation.
- Harden the document's Compose/run defaults with a read-only root, `/tmp` tmpfs, dropped
  capabilities and `no-new-privileges`.
- Document the threat model, limits and verification guide and keep the existing guides consistent.

Out of scope: end-to-end encryption, signed web-app manifests, protected release environments and
GitHub's Actions SHA-pinning enforcement (deferred), and changes to the product's board behaviour.

## Capabilities

### Modified Capabilities

- `http-hardening`: instance disclosure metadata and attachment response hardening.
- `attachments`: download response type and sandbox headers.
- `api-limits`: persistent token rate-limit windows.
- `integrations`: webhook DNS pinning on Node and stricter metadata denial.
- `admin-access`: tamper-evident audit chain, verification and anchored export.

## Impact

- `server/`, `migrations/`, `.github/workflows/`, `compose.yaml`, `scripts/docker-smoke.sh`
- `SECURITY.md`, `docs/security.md`, `docs/security/*`, `docs/docker.md`, `docs/configure.md`,
  `docs/rest-api.md`, `docs/identity.md`, `docs/webhooks.md`, `docs/README.md`
- Tests: `server/audit*.test.ts`, `server/rate-limit.test.ts`, `server/outbound.node.test.ts`,
  `server/attachments.test.ts`, `server/webhook-safety.test.ts`, `server/app.test.ts`,
  `server/config.test.ts`, `server/jobs.test.ts`
