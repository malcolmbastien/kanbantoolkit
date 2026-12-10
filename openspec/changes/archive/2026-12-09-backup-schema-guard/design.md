# Design

## Context

`restoreDatabase` copies the file, checks `PRAGMA integrity_check` and reads row counts. The Node
runtime stages an upload by restoring it to a scratch file and then renaming it to
`pending-restore.db`. The Node entry applies a staged file on boot only with `RESTORE_CONFIRM=yes`.

## Goals / Non-Goals

**Goals:**

- Refuse an incompatible file while the live database is still untouched.
- Keep the previous database when a restore is applied.
- Prove the whole path in CI, not only the copy function.

**Non-Goals:**

- Reading a newer schema forward.
- Encrypting the file inside the app; the volume and off-site copy are the operator's.

## Decisions

- **Read `MAX(version)` from `schema_migrations`.** It is the same fact `schemaVersion` uses. A
  version above `REQUIRED_SCHEMA` is from the future; zero means the file was never migrated.
- **Accept older versions.** The boot after the restore runs migrations, which is the supported
  upgrade path; refusing them would make an old backup useless.
- **Stage, never apply live.** The upload lands as `pending-restore.db`; the operator's
  `RESTORE_CONFIRM=yes` is the act that replaces the live file, and the old one is copied to
  `pre-restore-<timestamp>.db` first.
- **One drill, two callers.** `scripts/docker-smoke.sh` is the local path and the CI image job runs
  the same assertions inline: take a copy, download it, stage it, replace the container, confirm.

## Risks / Trade-offs

- **A backup exactly at `REQUIRED_SCHEMA` is accepted.** That is the build's own schema; anything
  newer is refused.
- **The drill takes a few minutes and needs Docker.** It is opt-in locally and part of the image job
  in CI, not the fast checks.
