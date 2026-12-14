-- Whether a lane is a queue or active work, and the kind each move landed in.
--
-- A lane may be marked Queue (work waits there) or Active (work is done there); no mark reads
-- as Active, so existing boards need no backfill. The mark is stamped onto each move beside the
-- stage it already stamps: lanes are re-marked over time, and a flow reading of an old interval
-- must not change because a lane changed its mark.
ALTER TABLE lanes ADD COLUMN kind TEXT;
ALTER TABLE item_log ADD COLUMN to_lane_kind TEXT;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (57, 'lane_kind');
