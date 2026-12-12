-- Whether a cell is a queue or an activity, what a card meets before it leaves, and what is ticked.
--
-- A cell may say that work waits in it (`queue`) or is being done in it (`activity`), and may list
-- exit criteria: JSON `[{ id, text }]`. A card keeps its ticks as JSON `[{ criterionId, at, by?,
-- note? }]`, so they stay with the card when it moves on. All three are optional, so every
-- existing cell and card stays as it is. Nothing here blocks a move.
ALTER TABLE lanes ADD COLUMN kind TEXT;
ALTER TABLE lanes ADD COLUMN exit_criteria TEXT;
ALTER TABLE items ADD COLUMN criteria_checks TEXT;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (55, 'lane_kind_exit_criteria');
