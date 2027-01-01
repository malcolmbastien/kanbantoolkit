## Purpose

Defines which backup files a restore accepts, how an upload is staged, and what happens when a
staged restore is applied.

## Requirements

### Requirement: A restore refuses an incompatible schema at staging time

A restore SHALL read the uploaded file's schema version and SHALL refuse a version newer than this
build supports, and a file with no schema at all. An older schema SHALL be accepted. A refusal SHALL
leave the live database untouched and SHALL NOT write `pending-restore.db`.

#### Scenario: A backup from a newer build

- **WHEN** the upload's schema is newer than this build's
- **THEN** staging is refused with a sentence naming the two versions
- **AND** no pending restore is written

#### Scenario: An unmigrated file

- **WHEN** the upload has no `schema_migrations` rows
- **THEN** staging is refused

#### Scenario: An older backup

- **WHEN** the upload's schema is older but migrated
- **THEN** it is accepted and the next boot migrates it forward

### Requirement: A restore is staged, and the operator applies it

An accepted upload SHALL be written beside the live database as `pending-restore.db` and SHALL NOT
replace the live file in the request. It SHALL be applied only on a boot with `RESTORE_CONFIRM=yes`,
and the previous database SHALL be kept as `pre-restore-<timestamp>.db`.

#### Scenario: Staging without confirmation

- **WHEN** a restore is staged and the process restarts without `RESTORE_CONFIRM=yes`
- **THEN** it logs that a restore is staged
- **AND** the live database is unchanged

#### Scenario: Applying a staged restore

- **WHEN** the process restarts with `RESTORE_CONFIRM=yes`
- **THEN** the staged file becomes the live database
- **AND** the previous file is kept beside it

### Requirement: File backup directory is shown and choosable

On a filesystem-backed deployment, **Workspace settings → Backups** SHALL show the server directory
used for copies and offer an instance administrator a path field to choose another. Saving SHALL
resolve and create the directory, apply it to future copies and leave existing files in place.

#### Scenario: Reading the current directory

- **WHEN** an instance administrator opens the Backups panel on a filesystem-backed deployment
- **THEN** the panel names the server directory currently used for copies

#### Scenario: Choosing another directory

- **WHEN** the administrator enters another server path and saves it
- **THEN** the panel confirms the new directory and lists copies from it
- **AND** a newly taken copy is written there

#### Scenario: Provider-managed backups

- **WHEN** the deployment runs on Cloudflare without a filesystem backup runtime
- **THEN** Backups explains the provider's own backup facility
- **AND** no directory field or Save directory control is drawn

### Requirement: Chosen backup directory persists across restarts

The file backup runtime SHALL remember the chosen directory in the database so later boots use it
instead of `BACKUP_DIR`, and a restart SHALL list and create copies from that directory.

#### Scenario: Restarting after choosing a directory

- **WHEN** an administrator chooses a backup directory and the server restarts
- **THEN** Backups still reports the chosen directory
- **AND** unobtainable or invalid paths are refused without changing the saved directory

### Requirement: Scheduled snapshots run on the file-backup runtime

A self-hosted deployment with a file backup runtime SHALL schedule a copy every
`BACKUP_INTERVAL_HOURS` (default 24; `0` disables it), record each run in `job_runs`, and prune by
the existing retention window. A deployment without a file backup runtime SHALL NOT install the job.

#### Scenario: A scheduled copy succeeds

- **WHEN** the scheduled backup job runs
- **THEN** a new `kanbantoolkit-<stamp>.db` copy exists in the backup directory
- **AND** the job row says `ok`

#### Scenario: Scheduled copies are off

- **WHEN** `BACKUP_INTERVAL_HOURS=0`
- **THEN** the job is not installed and no scheduled copy is taken

### Requirement: Copies can also be sent to S3-compatible storage

When a backup S3 target is configured, each scheduled copy and each manual copy SHALL be uploaded
under the configured prefix while the local copy remains. The target SHALL read
`BACKUP_S3_ENDPOINT_URL`, `BACKUP_S3_BUCKET`, `BACKUP_S3_ACCESS_KEY`, `BACKUP_S3_SECRET_KEY`,
optional region/SSL and `BACKUP_S3_PREFIX` (default `backups/`), falling back to the instance's
`S3_*` values. Admin SHALL show the destination without credentials.

#### Scenario: A scheduled off-site upload

- **WHEN** an off-site target is configured and the scheduled job runs
- **THEN** the copy is uploaded at `<prefix><copy name>`
- **AND** the local copy is still listed for download and restore

#### Scenario: Upload fails during a manual copy

- **WHEN** an administrator takes a copy and the off-site upload fails
- **THEN** the local copy still exists and is listed
- **AND** the panel reports the off-site failure

### Requirement: One-click backup verification

Admin SHALL offer **Check backups** and `POST /api/admin/backups/verify` SHALL verify the newest
local copy, or a named one, checking integrity, schema compatibility and row counts without
touching the live database. The result SHALL be shown in the panel and recorded as a `backup.verify`
audit event. A runtime without file backups SHALL answer `409 provider_backup`.

#### Scenario: A healthy copy

- **WHEN** the administrator clicks **Check backups** and the newest copy is sound
- **THEN** the panel says the check passed with integrity, schema, board and item counts and duration

#### Scenario: A damaged copy

- **WHEN** the newest copy is not a readable database
- **THEN** the check reports failure in words without exposing the filesystem path
- **AND** the live database is unchanged

### Requirement: Admin reports backup schedule and status

On the file-backup runtime, the Backups panel SHALL show whether automatic copies are on and their
interval, the last scheduled run and its status, the off-site destination or that none is
configured, and the latest check result.

#### Scenario: First visit to Backups

- **WHEN** an administrator opens **Workspace settings → Backups** on a self-hosted instance
- **THEN** the panel states the automatic-copy schedule and off-site status before any action
