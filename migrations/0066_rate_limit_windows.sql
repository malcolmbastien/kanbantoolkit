-- Per-credential request windows that survive a restart.
--
-- The key is a non-secret credential id (an API token id or `scim:<token id>`), never the token
-- secret. One row per active credential; expired rows are swept by the periodic job.
CREATE TABLE IF NOT EXISTS rate_windows (
  key TEXT PRIMARY KEY,
  started_at INTEGER NOT NULL,
  count INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS rate_windows_started_at ON rate_windows (started_at);

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (66, 'rate_limit_windows');
