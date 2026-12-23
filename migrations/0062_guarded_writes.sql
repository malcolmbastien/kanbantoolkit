-- A one-row barrier for guarded writes.
--
-- A revision claim is a conditional write: it changes a row only when the caller's base
-- revision still holds. The batch must then either continue with the rest of that unit of work
-- or roll back the claim before any dependent statement runs. SQLite has no assertion statement,
-- so a guarded batch follows its claim with `INSERT INTO write_guard (id) SELECT 1 WHERE
-- changes() = 0`. On success that selects no row and does nothing. On a refused claim the
-- existing row is inserted, the trigger aborts with `guard_failed`, and the surrounding
-- transaction rolls the whole unit back. The row is never added to or changed.
CREATE TABLE IF NOT EXISTS write_guard (
  id INTEGER PRIMARY KEY CHECK (id = 1)
);

INSERT OR IGNORE INTO write_guard (id) VALUES (1);

CREATE TRIGGER IF NOT EXISTS write_guard_abort
BEFORE INSERT ON write_guard
BEGIN
  SELECT RAISE(ABORT, 'guard_failed');
END;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (62, 'guarded_writes');
