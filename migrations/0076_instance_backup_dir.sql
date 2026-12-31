-- The instance administrator's chosen backup directory.
--
-- Null keeps the installation's default: BACKUP_DIR, or a backups folder beside DB_PATH.
ALTER TABLE instance_settings ADD COLUMN backup_dir TEXT;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (76, 'instance_backup_dir');
