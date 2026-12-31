# Design

`BackupRuntime` gains optional `directory()` and `setDirectory(path)`; `fileBackups` resolves paths
(including `~`), creates the chosen directory and stores the path in closure. On boot the Node entry
reads `instance_settings.backup_dir` (migration 0076) and passes it to `fileBackups` after the
`BACKUP_DIR` default. `GET /api/admin/backups` includes `directory` in file mode;
`PATCH /api/admin/backups` validates the path for instance admins, persists it, audits
`backup.configure` and returns the refreshed listing.
