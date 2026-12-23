# Security and supply chain

Everything this project ships is either its own code or a package it names in `package.json`. This
page covers what is protected, what is not, and the checks that keep the claims honest. A
vulnerability report goes through the private channel in [`../SECURITY.md`](../SECURITY.md); every
instance also serves `GET /.well-known/security.txt`.

## What is protected

- **Authentication and sessions.** Passwords are PBKDF2-HMAC-SHA256 at 600,000 iterations with a
  per-password salt. Magic-link, invite and reset tokens are single-use and stored hashed. Session
  cookies are `HttpOnly`, `SameSite=Lax` and `Secure` (`__Host-` prefixed when the configured origin
  is https). Session and API-token secrets are stored only as SHA-256 hashes.
- **Authorization.** Roles and workspace membership are read from the database on every request.
  API tokens carry scopes that can only narrow the owner's role; a deactivation or removal applies
  on the next request.
- **Request limits.** Bodies are capped before parsing. Sign-in attempts and per-credential
  API/MCP/SCIM token windows are rate-limited; token windows live in the database
  (`rate_windows`) and survive a restart. A runaway API loop gets `429` with `RateLimit-*`
  headers.
- **Browser baseline.** The app sets its own strict `Content-Security-Policy`,
  `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` and
  `Permissions-Policy`.
- **Attachments.** Downloads are attachment-only. HTML, XHTML, SVG, XML, JavaScript and CSS are
  served as `application/octet-stream`; app-served downloads add
  `Content-Security-Policy: default-src 'none'; sandbox` and `Cross-Origin-Resource-Policy:
  same-origin`. Uploads are capped at 25 MB; storage keys use ids only.
- **Audit trail.** New audit rows carry a SHA-256 of their immutable event fields and the previous
  row's hash (`audit_events.hash` / `prev_hash`). Retention pruning advances a checkpoint in
  `audit_chain`, and the chain can be checked with `GET /api/admin/audit/verify` or at boot and
  hourly. `GET /api/admin/audit/export.ndjson` ends with the chain head so an operator can keep an
  external anchor.
- **Webhooks.** The destination is checked on save and dispatch, redirects are rechecked up to three
  hops, and response bodies are never read. On Node, the server resolves the hostname, checks
  every address and pins the socket to the checked address while keeping the hostname for Host/SNI
  and certificate verification. `ALLOW_PRIVATE_WEBHOOKS` allows private/loopback receivers but
  never metadata, link-local, multicast or `0.0.0.0/8`.
- **Container.** The image runs as non-root uid `10001`; the documented Compose and `docker run`
  defaults use a read-only root filesystem, a `/tmp` tmpfs, `cap_drop: ALL` and
  `no-new-privileges`. It ships no credentials and no self-update, and makes no telemetry or
  third-party runtime requests.
- **Backups and restore.** Backups use `VACUUM INTO` for a consistent snapshot; restore verifies
  SQLite integrity, schema version and counts before staging, and applying a restore is a separate
  boot step guarded by `RESTORE_CONFIRM=yes` with a pre-restore copy kept.

## What is not protected

- **No end-to-end encryption.** The operator and anyone who can read the data directory, database,
  file store or backups can read all workspace content. Database, attachments and backups are
  unencrypted at rest unless the host/storage encrypts them. `ERROR_SALT` hashes addresses; it does
  not hide the workspace.
- **No built-in second factor.** OIDC puts MFA at the identity provider. Sign-in has a per-address
  attempt window but no account lockout; a distributed attacker is bounded by PBKDF2 cost and their
  number of addresses. There is no CSRF token or explicit `Origin` check; the session cookie relies
  on `SameSite=Lax`, so keep one canonical https origin (`PUBLIC_URL`).
- **Leaked credentials.** A leaked password, session cookie or API/SCIM token works until changed,
  revoked or expired. Bearer tokens are not second-factor challenged. A revoked request already in
  flight may finish.
- **Audit chain is tamper-evident, not tamper-proof.** Someone with write access to the database can
  rewrite hashes, the checkpoint or the newest rows; keeping the exported chain head outside the
  server is what detects that. Rows written before migration 0065 have no hash and are reported as
  legacy.
- **Worker webhook limitation.** The Cloudflare Worker uses the platform `fetch`, which cannot pin
  DNS. The URL/IP-literal check and redirect re-check remain; the Node runtime closes the DNS
  rebinding gap.
- **Attachments and S3.** Active content is forced to download under an opaque type, but there is no
  virus scanning. An S3-compatible bucket serves its own presigned response and the app cannot add
  its CSP header there; the signed request forces attachment disposition and a safe type.
- **Browser cache.** The static/demo workspace lives in browser `localStorage`/browser databases.
  An unlocked browser profile, malicious extension or shared browser can read it.
- **Availability.** One Node process or Worker isolate serves an instance; there is no horizontal
  scaling, per-account CPU/memory quota or availability target. Host kernel patching is the
  operator's job. The Alpine base keeps a shell for debugging because no Node 26 distroless image
  exists; hardening comes from the non-root user and runtime flags.
- **Supply chain and releases.** Actions and Docker bases are pinned in the checked-in files, but
  GitHub's repository setting requiring SHA pinning is not enabled (deferred). Dependabot security
  updates, secret scanning/push protection and private vulnerability reporting are repository
  settings outside the files. There is no protected release environment yet. Signatures prove which
  workflow built an image, not that the workflow was authorised or bug-free.
- **No independent review.** Nothing on this page claims an external security review,
  penetration-test certificate, SOC 2 or ISO 27001. GitHub private advisories are the disclosure
  channel.

## How we verify it

- `server/auth.test.ts`, `server/auth/password.test.ts` and `server/sessions.test.ts` cover
  password/token hashing, sign-in flows, link single-use, session revocation and refusals.
- `server/access.test.ts`, `server/scope.test.ts`, `server/v1.test.ts`, `server/tokens.test.ts`,
  `server/mcp.test.ts` and `server/scim.test.ts` cover role/membership resolution, workspace scoping,
  token scopes, MCP and provisioning boundaries.
- `server/rate-limit.test.ts` proves persistence across reopen, atomic concurrent spends, reset and
  expiry sweeping; `server/v1.test.ts`, `server/mcp.test.ts` and `server/scim.test.ts` assert the
  route-level `429`/headers.
- `server/attachments.test.ts` covers upload limits, key/name separation, signed download expiry,
  tampered signatures, store parity, races and the sandbox/opaque-type headers.
- `server/audit.test.ts` and `server/audit-routes.test.ts` cover hashing, chaining, legacy rows,
  edited/deleted/reordered/missing-hash detection, pruning checkpoints, verification and export.
- `server/webhook-safety.test.ts`, `server/webhooks.test.ts` and `server/outbound.node.test.ts`
  cover destination rules, metadata exceptions, signatures, redirects, retries, leases, injected-DNS
  rebinding checks, address pinning and cancellation.
- `server/backup.test.ts`, `server/backup-routes.test.ts`, `server/file-backup.test.ts` and
  `scripts/docker-smoke.sh` cover backup snapshots, restore staging/application and the hardened
  container smoke flow.
- `npm run typecheck`, `npm run lint`, `npm test`, `npm run spec:validate`, `npm run scan`,
  `npm run portable`, `npm run build`, `npm run site:check`, `npm run docs:check` and
  `npm run smoke:node` are the local CI surface.

## What gates a change

`npm run ci:local` and CI run the same checks, and `.github/workflows/security.yml` adds static and
dependency analysis:

- **`npm audit --omit=dev --audit-level=high`** fails the build on a high or critical advisory in a
  production dependency — the packages that end up in the image.
- **`npm audit --audit-level=high`** prints development-only findings without failing the build.
- **CodeQL** analyses JavaScript/TypeScript on pull requests, `main` and weekly.
- **Dependency review** runs on pull requests and fails on new high/critical advisories.
- **Trivy** scans the built runtime image before publishing, failing on a critical fixable finding.
- **`npm run scan`** enforces the hard rule in `AGENTS.md`: no vendor analytics, tracking, cloud AI or
  third-party font host.

## Pins and updates

- **GitHub Actions are pinned by commit**, with the release named in a trailing comment. Enforcing
  this in GitHub repository settings is deferred; the checked-in workflows still use full SHAs.
- **The Docker base is pinned by digest** in both stages of `Dockerfile`, naming the
  multi-architecture index so `amd64` and `arm64` come from the same release.
- **Dependabot** proposes lockfile, Actions and base-image updates. Security updates are grouped and
  immediate; routine version updates have a seven-day cooldown.
- **Cadence.** Patch and security updates as they arrive. A major upgrade is a deliberate change with
  its own task, because a major is a decision and not a refresh.
- **Secret scanning and push protection** are enabled as repository settings (not enforced by a
  checked-in file); private vulnerability reporting is the disclosure channel.

## Image signing and verification

The publish job builds the multi-architecture image with buildx SBOM and provenance, scans it, and
signs the pushed digest with keyless cosign using GitHub OIDC. There is no long-lived signing key to
store or rotate. Verify a published image with:

```bash
cosign verify ghcr.io/malcolmbastien/kanbantoolkit:<tag> \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  --certificate-identity https://github.com/malcolmbastien/kanbantoolkit/.github/workflows/ci.yml@refs/heads/main
docker buildx imagetools inspect ghcr.io/malcolmbastien/kanbantoolkit:<tag> --format '{{ json .SBOM }}'
docker buildx imagetools inspect ghcr.io/malcolmbastien/kanbantoolkit:<tag> --format '{{ json .Provenance }}'
```

The signature proves which workflow built the image and from which digest; it does not prove that
the workflow was authorised or that the code is free of bugs. The `main` workflow currently signs
builds from `main`; protected release environments are deferred.

## When you bump a base image

```bash
docker buildx imagetools inspect node:26-alpine    # prints the current index digest
```

Put the new digest in both `FROM` lines, then run `docker build -t kanbantoolkit:local .` and the
image job's assertions. The base carries a shell for debugging and a Node 26 runtime; see the base
image survey in the `Dockerfile` before switching family.

## What must never enter the build context

`.dockerignore` excludes `.env` and every `.env.*` file except `.env.example`, plus `.dev.vars`,
`.wrangler`, local SQLite files and `backups/`. A secret copied into a build context can be read from
the image layer by anyone who pulls it, and excluding it here is cheaper than rotating it later.

## CSV exports

A CSV export is a copy of the workspace's own data, and fields are written exactly as they are —
including a title that starts with `=`, `+`, `-` or `@`. That is deliberate: a spreadsheet may read
such a value as a formula, but prefixing or stripping it would make the export disagree with the
board it claims to copy. Open an export from somebody you do not trust in a spreadsheet that does not
execute formulas, or import it as plain text first. The alternative — a lossy export — hides the
same problem while breaking the file's purpose.

The fidelity rule is documented in `src/domain/csv.ts` beside the serialiser, and the tests assert it.

## Reporting a vulnerability

See [`../SECURITY.md`](../SECURITY.md) for the private channel and the scope of what is in scope.
