-- Workspace board categories and context labels.
--
-- Categories are the org-structure groups a board can belong to (Unfiled is virtual and never
-- stored). Labels are the cross-team context a board can carry several of. Definitions are
-- workspace vocabulary; each board's chosen category and labels ride on its row.
CREATE TABLE IF NOT EXISTS board_categories (
  workspace_id TEXT NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  name TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (workspace_id, id)
);

CREATE TABLE IF NOT EXISTS board_labels (
  workspace_id TEXT NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (workspace_id, id)
);

ALTER TABLE boards ADD COLUMN board_category_id TEXT;
ALTER TABLE boards ADD COLUMN label_ids TEXT;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (74, 'board_organization');
