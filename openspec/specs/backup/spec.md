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
