-- What a cell asks of a card before it leaves, and what a card has ticked.
--
-- A cell may list exit criteria as JSON `[{ id, text }]`, and a card keeps its ticks as JSON
-- `[{ criterionId, at, by?, note? }]`, so they stay with the card when it moves on. Both are
-- optional, so every existing cell and card stays as it is. Nothing here blocks a move.
ALTER TABLE lanes ADD COLUMN exit_criteria TEXT;
ALTER TABLE items ADD COLUMN criteria_checks TEXT;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (60, 'exit_criteria');
