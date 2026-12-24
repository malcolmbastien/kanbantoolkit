-- A coordination board links specific workflows instead of whole boards.
--
-- A link used to name a source board, and its band always read that board's initiatives flow.
-- Now a link names a source board and one of its flows (`{ boardId, flowId }`), so a program can
-- also link a team's cards flow. Existing board links become links to that board's initiatives
-- flow, in the order they were stored. The old column is dropped so there is one answer.
ALTER TABLE boards ADD COLUMN linked_workflows TEXT;

UPDATE boards
SET linked_workflows = (
  SELECT json_group_array(json_object('boardId', f.board_id, 'flowId', f.id))
  FROM (
    SELECT f.board_id, f.id
    FROM board_flows f
    WHERE f.workspace_id = boards.workspace_id
      AND f.kind = 'initiatives'
      AND EXISTS (
        SELECT 1
        FROM json_each(boards.linked_board_ids) legacy
        WHERE legacy.value = f.board_id
      )
    ORDER BY f.position, f.id
  ) f
)
WHERE linked_board_ids IS NOT NULL
  AND linked_board_ids <> ''
  AND linked_board_ids <> '[]';

ALTER TABLE boards DROP COLUMN linked_board_ids;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (68, 'workflow_links');
