## ADDED Requirements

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
