## Purpose

Defines which backup files a restore accepts, how an upload is staged, and what happens when a
staged restore is applied.

## ADDED Requirements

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
