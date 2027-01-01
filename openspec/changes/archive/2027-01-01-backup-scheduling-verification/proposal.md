# Proposal

## Why

Self-hosted snapshots currently need an external cron job, have no built-in check that a copy is
readable, and rely on a separate tool to move copies off the machine. That leaves the most common
small-installation failure modes — no schedule installed, an unverified copy, and a backup on the
same disk — to documentation alone.

## What Changes

- Add a shared periodic job **scheduled backup** that takes a copy on the file-backup runtime at
  `BACKUP_INTERVAL_HOURS` (default 24, `0` switches it off) and records its run in `job_runs`.
- When an S3-compatible backup target is configured, send each scheduled copy (and each manual
  **Take a copy**) to the bucket under a prefix, while keeping the local copy.
- Add a one-click **Check backups** action and `POST /api/admin/backups/verify` that verifies the
  newest or a named copy (integrity, schema compatibility, row counts), records an audit row, and
  reports failures without touching the live database.
- Show schedule, last scheduled run, off-site destination and the latest check result in
  **Workspace settings → Backups**.
- Document schedule, off-site configuration, verification and a clear restore drill.

## Capabilities

### Modified Capabilities

- `backup`: scheduled copies, off-site export, verification and Admin status.

## Out of Scope

- Cloudflare D1 scheduling or copying; the Worker keeps the provider's own backup facility.
- Restoring directly from an off-site object; restore remains an uploaded local file staged for the
  next boot with `RESTORE_CONFIRM=yes`.
- Encryption or retention policy management beyond the existing local `BACKUP_KEEP_DAYS`.
