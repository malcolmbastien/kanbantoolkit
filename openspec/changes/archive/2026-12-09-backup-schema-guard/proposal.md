# Proposal

## Why

A restore was verified for integrity and row counts, and then staged. A file written by a newer build
— or an empty SQLite file with no schema at all — passed those checks, was applied on the next boot,
and left a server that could not read its own database. The failure was found after the restart, when
the old file was already replaced.

## What Changes

- A restore reads the backup's schema version during staging and refuses a schema newer than this
  build, or no schema at all. Older schemas are accepted, because the next boot migrates them forward.
- The refusal happens at upload, before `pending-restore.db` is written.
- The CI image job and `npm run ci:local -- --docker` prove a backup downloads, stages, survives a
  container replacement and applies on the next boot with the previous database kept beside it.
- Backup docs cover encryption, off-site copies, retention and restore rehearsal.

Out of scope: encrypting backups in the app, and automatic off-site upload.

## Capabilities

### New Capabilities

- `backup`: what a restore accepts, how it is staged, and what is kept when it is applied.

### Modified Capabilities

_None._

## Impact

- `server/backup.ts`, `server/file-backup.test.ts`
- `scripts/docker-smoke.sh`, `scripts/ci-local.sh`, `.github/workflows/ci.yml`
- `docs/backup.md`
