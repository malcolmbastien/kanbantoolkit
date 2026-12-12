-- A card's own colour, and the cards it is related to.
--
-- Teams mark a card with a colour of their own and point to other cards that belong with it
-- without making one wait for the other. The colour is six lower-case hex digits without a `#`;
-- the related cards are a JSON list of item ids, stored like `tag_ids`. Both are optional, so every
-- existing card stays as it is.
ALTER TABLE items ADD COLUMN color TEXT;
ALTER TABLE items ADD COLUMN related_ids TEXT;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (54, 'item_color_related');
