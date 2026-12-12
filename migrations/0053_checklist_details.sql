-- Who a checklist point is for, when it is due, and when it was ticked.
--
-- A checklist point was a line and a tick. Teams hand a card's sub-tasks to different people with
-- their own days, and a ticked point should say when it was ticked, so each point may now carry a
-- person (a users id), a day (YYYY-MM-DD) and a time (epoch milliseconds). All three are optional,
-- so every existing point stays as it is.
ALTER TABLE item_checklist ADD COLUMN assignee_id TEXT;
ALTER TABLE item_checklist ADD COLUMN due_date TEXT;
ALTER TABLE item_checklist ADD COLUMN done_at INTEGER;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (53, 'checklist_details');
