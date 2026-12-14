-- Whether a template lane is a queue or active work.
--
-- Board lanes gained the mark in 0057; a template lane carries it too, so a board made from the
-- template starts with the template's queues already marked. No mark reads as Active, so
-- existing templates need no backfill.
ALTER TABLE template_lanes ADD COLUMN kind TEXT;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (58, 'template_lane_kind');
