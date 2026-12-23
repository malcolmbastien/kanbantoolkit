-- A claimed delivery is leased, so a worker that dies mid-request leaves a row the next dispatch
-- can reclaim instead of a `delivering` row nobody owns any more.
ALTER TABLE webhook_deliveries ADD COLUMN claimed_at INTEGER;

UPDATE webhook_deliveries SET claimed_at = updated_at WHERE status = 'delivering';

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (64, 'webhook_delivery_lease');
