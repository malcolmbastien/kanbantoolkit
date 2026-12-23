# Tasks

- [x] 1.1 Add CodeQL and dependency review workflows and Dependabot cooldown.
- [x] 1.2 Scan the runtime image before publish and sign the digest with SBOM/provenance and keyless cosign.
- [x] 2.1 Expand SECURITY.md and the public security page; serve `/.well-known/security.txt` from every instance with operator overrides.
- [x] 2.2 Chain audit events, add retention checkpointing, verification route, NDJSON export, startup/periodic checks and tamper tests.
- [x] 2.3 Harden attachment responses and S3 signed types; update tests.
- [x] 2.4 Persist API/MCP/SCIM rate-limit windows and add cleanup job and tests.
- [x] 2.5 Resolve/check/pin Node webhook addresses, keep metadata denied with `ALLOW_PRIVATE_WEBHOOKS`, and test DNS cases.
- [x] 2.6 Harden Compose/docker run defaults and smoke assertions; update docs.
- [x] 3.1 Write the threat model, limits and verification docs and update existing guides.
- [x] 3.2 Run typecheck, lint, full tests, build, site/docs/spec checks, scan, portable and Node smoke.
