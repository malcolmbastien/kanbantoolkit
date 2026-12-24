-- When each card last changed.
--
-- "Last updated" is a filter over the days since a card's most recent change, so the card keeps
-- the stamp rather than deriving it from whichever history page a browser happens to hold. It is
-- nullable for old rows until the backfill below fills every item from its newest known fact.
ALTER TABLE items ADD COLUMN updated_at INTEGER;

-- The newest record a card already has: its creation, newest history entry, resolution or filing.
-- Every existing item has a creation stamp, so no row is left without an update clock.
UPDATE items
SET updated_at = MAX(
  created_at,
  COALESCE((SELECT MAX(at) FROM item_log WHERE item_id = items.id), created_at),
  COALESCE(resolved_at, created_at),
  COALESCE(archived_at, created_at)
);

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (69, 'item_updated_at');
