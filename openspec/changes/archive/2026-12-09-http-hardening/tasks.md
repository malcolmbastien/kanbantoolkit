# Tasks

## 1. Headers

- [x] 1.1 Add the baseline security headers to the shared app middleware.
- [x] 1.2 Mark API, MCP and SCIM answers `private, no-store`.

## 2. Static serving

- [x] 2.1 Give the shell `no-cache`, hashed assets a year and `immutable`, and the icon a day.
- [x] 2.2 Bound the asset cache and evict least-recently-used entries.
- [x] 2.3 Assert the headers in `app.test.ts` and `smoke-node.mjs`.

## 3. Documents and checks

- [x] 3.1 Make the proxy headers an override in `docs/tls.md`.
- [x] 3.2 Archive the change and run typecheck, lint, tests, spec:validate, scan, portable, build, docs and smoke:node.
