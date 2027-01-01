## ADDED Requirements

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
