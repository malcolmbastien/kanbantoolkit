-- Every Team and Program board owns one discovery flow (Ideas / Explore / Ready to commit).
--
-- Delivery flows lose their old Backlog stage: its cards move into the board's discovery Ideas
-- cell, Backlog initiatives become untyped discovery options with their old label in history,
-- and every remaining delivery flow carries Committed / In progress / Done. Templates describe
-- delivery cards flows only, so their Backlog roots leave with the same three delivery stages.
--
-- Shift the delivery stage name first, so the placement fallback for a portfolio board (which has
-- no discovery flow) can find its Committed cell before the Backlog lanes are removed.

-- 1. Add a standard discovery flow, its root and three fixed stages to each Team/Program board
--    that does not already own one.
INSERT OR IGNORE INTO board_flows (id, workspace_id, board_id, kind, name, position)
SELECT 'flow-' || b.id || '-discovery', b.workspace_id, b.id, 'discovery', 'Discovery', -1
FROM boards b
WHERE b.band IN ('team', 'program')
  AND NOT EXISTS (
    SELECT 1 FROM board_flows f
    WHERE f.workspace_id = b.workspace_id AND f.board_id = b.id AND f.kind = 'discovery'
  );

INSERT OR IGNORE INTO lanes (id, workspace_id, board_id, parent_id, position, name, flow_id, stage)
SELECT 'lane-' || f.id || '-root', f.workspace_id, f.board_id, NULL, 0, '', f.id, NULL
FROM board_flows f
WHERE f.kind = 'discovery'
  AND NOT EXISTS (SELECT 1 FROM lanes l WHERE l.workspace_id = f.workspace_id AND l.flow_id = f.id);

INSERT OR IGNORE INTO lanes (id, workspace_id, board_id, parent_id, position, name, flow_id, stage)
SELECT 'lane-' || f.id || '-ideas', f.workspace_id, f.board_id, 'lane-' || f.id || '-root', 0, 'Ideas', f.id, 'ideas'
FROM board_flows f
WHERE f.kind = 'discovery'
  AND EXISTS (SELECT 1 FROM lanes r WHERE r.id = 'lane-' || f.id || '-root')
  AND NOT EXISTS (
    SELECT 1 FROM lanes l
    WHERE l.workspace_id = f.workspace_id AND l.flow_id = f.id AND l.parent_id = 'lane-' || f.id || '-root'
  );

INSERT OR IGNORE INTO lanes (id, workspace_id, board_id, parent_id, position, name, flow_id, stage)
SELECT 'lane-' || f.id || '-explore', f.workspace_id, f.board_id, 'lane-' || f.id || '-root', 1, 'Explore', f.id, 'explore'
FROM board_flows f
WHERE f.kind = 'discovery'
  AND EXISTS (SELECT 1 FROM lanes r WHERE r.id = 'lane-' || f.id || '-root')
  AND NOT EXISTS (
    SELECT 1 FROM lanes l
    WHERE l.workspace_id = f.workspace_id AND l.flow_id = f.id AND l.parent_id = 'lane-' || f.id || '-root' AND l.stage = 'explore'
  );

INSERT OR IGNORE INTO lanes (id, workspace_id, board_id, parent_id, position, name, flow_id, stage)
SELECT 'lane-' || f.id || '-ready', f.workspace_id, f.board_id, 'lane-' || f.id || '-root', 2, 'Ready to commit', f.id, 'readyToCommit'
FROM board_flows f
WHERE f.kind = 'discovery'
  AND EXISTS (SELECT 1 FROM lanes r WHERE r.id = 'lane-' || f.id || '-root')
  AND NOT EXISTS (
    SELECT 1 FROM lanes l
    WHERE l.workspace_id = f.workspace_id AND l.flow_id = f.id AND l.parent_id = 'lane-' || f.id || '-root' AND l.stage = 'readyToCommit'
  );

-- 2. Move every placement in an old Backlog subtree into discovery Ideas on its board, or into
--    the first Committed cell of the same lease flow for a Portfolio board (which has none).
WITH RECURSIVE
  removed(id, board_id, flow_id) AS (
    SELECT l.id, l.board_id, l.flow_id
    FROM lanes l
    JOIN board_flows f ON f.id = l.flow_id
    JOIN lanes root ON root.id = l.parent_id
    WHERE f.kind <> 'discovery' AND root.parent_id IS NULL AND l.stage = 'backlog'
    UNION ALL
    SELECT c.id, c.board_id, c.flow_id
    FROM lanes c
    JOIN removed r ON c.parent_id = r.id
  ),
  discovery_cells(board_id, id) AS (
    SELECT f.board_id, l.id
    FROM board_flows f
    JOIN lanes root ON root.flow_id = f.id AND root.parent_id IS NULL
    JOIN lanes l ON l.parent_id = root.id AND l.stage = 'ideas'
    WHERE f.kind = 'discovery'
    UNION ALL
    SELECT dc.board_id, c.id
    FROM lanes c
    JOIN discovery_cells dc ON c.parent_id = dc.id
  ),
  delivery_cells(flow_id, id) AS (
    SELECT l.flow_id, l.id
    FROM lanes l
    JOIN board_flows f ON f.id = l.flow_id
    JOIN lanes root ON root.flow_id = f.id AND root.parent_id IS NULL
    WHERE f.kind <> 'discovery' AND l.parent_id = root.id AND l.stage IN ('notStarted', 'committed')
    UNION ALL
    SELECT dc.flow_id, c.id
    FROM lanes c
    JOIN delivery_cells dc ON c.parent_id = dc.id
  )
INSERT OR IGNORE INTO item_log (item_id, id, at, kind, note, from_stage, to_stage, to_lane_id, board_id, workspace_id)
SELECT
  i.id,
  'mig-move-' || lower(hex(randomblob(8))),
  COALESCE(i.updated_at, i.created_at, 0),
  'moved',
  'Backlog → Discovery: Ideas',
  'backlog',
  'ideas',
  (
    SELECT dc.id
    FROM discovery_cells dc
    JOIN lanes l ON l.id = dc.id
    WHERE dc.board_id = p.board_id
      AND NOT EXISTS (SELECT 1 FROM lanes c WHERE c.parent_id = dc.id)
    ORDER BY l.position, dc.id
    LIMIT 1
  ),
  p.board_id,
  i.workspace_id
FROM items i
JOIN placements p ON p.item_id = i.id
JOIN removed r ON r.id = p.lane_id
WHERE EXISTS (
  SELECT 1
  FROM discovery_cells dc
  WHERE dc.board_id = p.board_id
);

WITH RECURSIVE
  removed(id, board_id, flow_id) AS (
    SELECT l.id, l.board_id, l.flow_id
    FROM lanes l
    JOIN board_flows f ON f.id = l.flow_id
    JOIN lanes root ON root.id = l.parent_id
    WHERE f.kind <> 'discovery' AND root.parent_id IS NULL AND l.stage = 'backlog'
    UNION ALL
    SELECT c.id, c.board_id, c.flow_id
    FROM lanes c
    JOIN removed r ON c.parent_id = r.id
  ),
  discovery_cells(board_id, id) AS (
    SELECT f.board_id, l.id
    FROM board_flows f
    JOIN lanes root ON root.flow_id = f.id AND root.parent_id IS NULL
    JOIN lanes l ON l.parent_id = root.id AND l.stage = 'ideas'
    WHERE f.kind = 'discovery'
    UNION ALL
    SELECT dc.board_id, c.id
    FROM lanes c
    JOIN discovery_cells dc ON c.parent_id = dc.id
  ),
  delivery_cells(flow_id, id) AS (
    SELECT l.flow_id, l.id
    FROM lanes l
    JOIN board_flows f ON f.id = l.flow_id
    JOIN lanes root ON root.flow_id = f.id AND root.parent_id IS NULL
    WHERE f.kind <> 'discovery' AND l.parent_id = root.id AND l.stage IN ('notStarted', 'committed')
    UNION ALL
    SELECT dc.flow_id, c.id
    FROM lanes c
    JOIN delivery_cells dc ON c.parent_id = dc.id
  )
UPDATE placements
SET lane_id = COALESCE(
  (
    SELECT dc.id
    FROM discovery_cells dc
    JOIN lanes l ON l.id = dc.id
    WHERE dc.board_id = placements.board_id
      AND NOT EXISTS (SELECT 1 FROM lanes c WHERE c.parent_id = dc.id)
    ORDER BY l.position, dc.id
    LIMIT 1
  ),
  (
    SELECT dc.id
    FROM delivery_cells dc
    JOIN removed r ON r.flow_id = dc.flow_id AND r.id = placements.lane_id
    JOIN lanes l ON l.id = dc.id
    WHERE NOT EXISTS (SELECT 1 FROM lanes c WHERE c.parent_id = dc.id)
    ORDER BY l.position, dc.id
    LIMIT 1
  )
)
WHERE lane_id IN (SELECT id FROM removed);

-- 3. Old Backlog Initiatives become untyped discovery options: keep their identity and history,
--    record the old reserved type, and clear the initiative kind.
INSERT OR IGNORE INTO item_log (item_id, id, at, kind, note, workspace_id)
SELECT
  i.id,
  'mig-type-' || lower(hex(randomblob(8))),
  COALESCE(i.updated_at, i.created_at, 0),
  'edited',
  'Converted from an initiative to a discovery option (was Initiative)',
  i.workspace_id
FROM items i
JOIN placements p ON p.item_id = i.id
JOIN lanes l ON l.id = p.lane_id
JOIN board_flows f ON f.id = l.flow_id AND f.kind = 'discovery'
WHERE EXISTS (
  SELECT 1 FROM issue_types t
  WHERE t.workspace_id = i.workspace_id AND t.id = i.type_id AND t.name = 'Initiative'
);

UPDATE items
SET type_id = COALESCE(
      (SELECT t.id FROM issue_types t WHERE t.workspace_id = items.workspace_id AND t.name = 'None' ORDER BY t.id LIMIT 1),
      't-none'
    ),
    initiative_type_id = NULL
WHERE EXISTS (
  SELECT 1 FROM issue_types t
  WHERE t.workspace_id = items.workspace_id AND t.id = items.type_id AND t.name = 'Initiative'
)
AND EXISTS (
  SELECT 1
  FROM placements p
  JOIN lanes l ON l.id = p.lane_id
  JOIN board_flows f ON f.id = l.flow_id AND f.kind = 'discovery'
  WHERE p.item_id = items.id
);

-- 4. Remove the Backlog roots and their subtrees from delivery flows; move remaining delivery
--    stage names to Committed.
WITH RECURSIVE
  removed(id) AS (
    SELECT l.id
    FROM lanes l
    JOIN board_flows f ON f.id = l.flow_id
    JOIN lanes root ON root.id = l.parent_id
    WHERE f.kind <> 'discovery' AND root.parent_id IS NULL AND l.stage = 'backlog'
    UNION ALL
    SELECT c.id FROM lanes c JOIN removed r ON c.parent_id = r.id
  )
DELETE FROM lanes WHERE id IN (SELECT id FROM removed);

UPDATE lanes SET stage = 'committed' WHERE stage = 'notStarted';
UPDATE lanes SET stage = NULL WHERE stage = 'backlog';

-- 5. Normalise recorded move stages: old Not Started reads as Committed, and old Backlog becomes
--    discovery (Ideas) so it is pre-commitment and never enters a delivery clock.
UPDATE item_log
SET from_stage = CASE from_stage WHEN 'notStarted' THEN 'committed' WHEN 'backlog' THEN 'ideas' ELSE from_stage END
WHERE from_stage IN ('notStarted', 'backlog');
UPDATE item_log
SET to_stage = CASE to_stage WHEN 'notStarted' THEN 'committed' WHEN 'backlog' THEN 'ideas' ELSE to_stage END
WHERE to_stage IN ('notStarted', 'backlog');

-- 6. Templates keep describing delivery cards flows only: drop Backlog roots and any stray
--    discovery flow, map Not Started to Committed, and renumber the remaining top-level columns.
DELETE FROM template_lanes
WHERE EXISTS (
  SELECT 1 FROM template_flows f
  WHERE f.template_id = template_lanes.template_id AND f.key = template_lanes.flow_key AND f.kind = 'discovery'
);
DELETE FROM template_flows WHERE kind = 'discovery';

WITH RECURSIVE
  removed(template_id, key) AS (
    SELECT template_id, key FROM template_lanes WHERE parent_key IS NULL AND stage = 'backlog'
    UNION ALL
    SELECT c.template_id, c.key
    FROM template_lanes c
    JOIN removed r ON c.template_id = r.template_id AND c.parent_key = r.key
  )
DELETE FROM template_lanes
WHERE EXISTS (
  SELECT 1 FROM removed r WHERE r.template_id = template_lanes.template_id AND r.key = template_lanes.key
);

UPDATE template_lanes SET stage = 'committed' WHERE stage = 'notStarted';
UPDATE template_lanes SET stage = NULL WHERE stage = 'backlog';

UPDATE template_lanes
SET position = (
  SELECT COUNT(*)
  FROM template_lanes earlier
  WHERE earlier.template_id = template_lanes.template_id
    AND earlier.flow_key = template_lanes.flow_key
    AND earlier.parent_key IS NULL
    AND (
      earlier.position < template_lanes.position
      OR (earlier.position = template_lanes.position AND earlier.key <= template_lanes.key)
    )
) - 1
WHERE parent_key IS NULL;

UPDATE board_flows SET position = -1 WHERE kind = 'discovery';

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (71, 'discovery_flow');
