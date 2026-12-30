-- General is the built-in board category every workspace has.
--
-- A board without a category (or whose category was removed) belongs to General. Existing
-- workspaces get the built-in category first; the old virtual Uncategorized placeholder is gone.
INSERT OR IGNORE INTO board_categories (workspace_id, id, name, position)
SELECT w.id, 'general', 'General', -1 FROM workspaces w;

UPDATE board_categories
   SET name = 'General', position = -1
 WHERE id = 'general';

UPDATE boards
   SET board_category_id = 'general'
 WHERE board_category_id IS NULL
    OR board_category_id = ''
    OR board_category_id = 'unfiled'
    OR NOT EXISTS (
      SELECT 1 FROM board_categories c
       WHERE c.workspace_id = boards.workspace_id AND c.id = boards.board_category_id
    );

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (75, 'general_board_category');
