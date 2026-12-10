# Tasks

## 1. Schema guard

- [x] 1.1 Refuse a newer or unmigrated schema while staging, before the pending file is written.
- [x] 1.2 Cover older, current and newer files in `file-backup.test.ts`.

## 2. Drill

- [x] 2.1 Add `scripts/docker-smoke.sh` and `npm run ci:local -- --docker`.
- [x] 2.2 Make the CI image job take a backup, stage it, replace the container and confirm it applies.

## 3. Documents and checks

- [x] 3.1 Document encryption, retention, off-site copies and rehearsal in `docs/backup.md`.
- [x] 3.2 Archive the change and run typecheck, lint, tests, spec:validate, docs and smoke:node.
