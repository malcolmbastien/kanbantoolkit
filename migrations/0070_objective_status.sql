-- Objectives have no lifecycle status of their own.
--
-- When an objective is committed and whether its period is current, past or upcoming is read
-- from the period it belongs to; completeness comes from the work below. The old status column
-- was editable metadata that drove nothing, so it is dropped rather than kept as a dead field.
ALTER TABLE objectives DROP COLUMN status;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (70, 'objective_status');
