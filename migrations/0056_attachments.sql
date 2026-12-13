-- Files on a card.
--
-- The row is what the workspace knows about a file: its name, its type, its size and checksum, when
-- it arrived and from whom. The bytes are in a bucket, under a key made of ids alone
-- (`ws/<workspace>/items/<item>/<attachment>`), so the file's name is here and nowhere else. A card
-- with no files has no rows, so every existing card stays as it is.
CREATE TABLE attachments (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  file_name TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size INTEGER NOT NULL,
  sha256 TEXT,
  created_at INTEGER NOT NULL,
  created_by_id TEXT
);

CREATE INDEX attachments_by_item ON attachments (workspace_id, item_id);

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (56, 'attachments');
