-- Board-level access: every board has a workspace-visible or private audience, and a per-board role
-- override / grant. The account roles stay viewer/editor/admin in storage; the interface labels
-- them Board Reader, Board Creator and Admin.
ALTER TABLE boards ADD COLUMN access_mode TEXT NOT NULL DEFAULT 'workspace'
  CHECK (access_mode IN ('workspace', 'private'));

CREATE TABLE IF NOT EXISTS board_members (
  workspace_id TEXT NOT NULL,
  board_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('none', 'reader', 'user', 'manager', 'admin')),
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (workspace_id, board_id, user_id)
);

CREATE INDEX IF NOT EXISTS board_members_by_user
  ON board_members (workspace_id, user_id, board_id);

-- Old instance administrators become account Admins of the installation's workspace, so removing
-- the instance-role axis cannot lock a deployment out.
INSERT OR IGNORE INTO workspace_members (workspace_id, user_id, role)
SELECT 'workspace', im.user_id, 'admin'
  FROM instance_members im
 WHERE im.role = 'admin'
   AND EXISTS (SELECT 1 FROM workspaces WHERE id = 'workspace')
   AND NOT EXISTS (
     SELECT 1 FROM workspace_members wm WHERE wm.workspace_id = 'workspace' AND wm.user_id = im.user_id
   );

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (77, 'board_access_and_account_roles');
