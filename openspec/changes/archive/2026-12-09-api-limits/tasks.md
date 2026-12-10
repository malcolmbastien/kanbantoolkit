# Tasks

## 1. The ceiling

- [x] 1.1 Add a per-route body limit in `server/app.ts` before any handler parses.
- [x] 1.2 Cover ordinary writes, workspace documents, the error report and the auth doors with 413 tests.

## 2. Records

- [x] 2.1 Note the ceilings and the 413 answer in `docs/api.md`.
- [x] 2.2 Archive the change so `openspec/specs/api-limits/spec.md` is current.
- [x] 2.3 Run typecheck, lint, tests, spec:validate and the Node smoke test.
