-- Notifications addressed to a person, not only to the work they watch.
--
-- A mention and an assignment are messages to a person, even when they never asked to follow the
-- card. The outbox event stays the one record of the change — the same row webhooks and the digest
-- read — and this table says which people it was addressed to and why. An inbox row is then either
-- a watched item's event after its watch began, or an event with a target row for this person.
--
-- The target is a consequence of the write, like a watch or an event: a card save must not fail
-- because the notification row could not be written. Deleting an event or a person removes their
-- targets with it, so a notification never outlives what it names.

CREATE TABLE IF NOT EXISTS inbox_targets (
  workspace_id TEXT NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
  event_id TEXT NOT NULL REFERENCES outbound_events (id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('mentioned', 'assigned', 'removed')),
  PRIMARY KEY (event_id, user_id)
);

CREATE INDEX IF NOT EXISTS inbox_targets_person ON inbox_targets (workspace_id, user_id);

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (61, 'inbox_targets');
