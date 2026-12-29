-- Discovery options have no dependencies in either direction.
--
-- A link touching an item placed in a discovery flow is removed so old workspaces cannot keep a
-- discovery option waiting on delivery work (or waiting on another option).
DELETE FROM links
WHERE EXISTS (
  SELECT 1
  FROM placements p
  JOIN lanes l ON l.id = p.lane_id
  JOIN board_flows f ON f.id = l.flow_id
  WHERE f.kind = 'discovery'
    AND p.item_id IN (links.from_id, links.to_id)
);

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (73, 'discovery_no_dependencies');
