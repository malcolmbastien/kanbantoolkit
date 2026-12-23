-- A tamper-evident audit chain.
--
-- Every new audit event carries the SHA-256 of its canonical fields and the hash of the event
-- before it. Retention pruning removes only the oldest rows and keeps a checkpoint of the last
-- removed hash and the rolling chain digest, so the kept suffix still verifies. Existing rows
-- predate the chain and stay readable with a NULL hash; they are reported as legacy, not silently
-- claimed as covered.
ALTER TABLE audit_events ADD COLUMN hash TEXT;
ALTER TABLE audit_events ADD COLUMN prev_hash TEXT;

CREATE TABLE IF NOT EXISTS audit_chain (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  pruned_id INTEGER NOT NULL DEFAULT 0,
  pruned_hash TEXT NOT NULL DEFAULT '',
  chain_hash TEXT NOT NULL DEFAULT ''
);

INSERT OR IGNORE INTO audit_chain (id, pruned_id, pruned_hash, chain_hash) VALUES (1, 0, '', '');

-- The existing append-only triggers name the editable columns; the chain columns are immutable
-- too. actor_id is deliberately not covered here: deleting a person legitimately nulls it.
CREATE TRIGGER IF NOT EXISTS audit_events_chain_immutable
BEFORE UPDATE OF id, hash, prev_hash ON audit_events
BEGIN SELECT RAISE(ABORT, 'audit_events chain is append-only'); END;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (65, 'audit_hash_chain');
