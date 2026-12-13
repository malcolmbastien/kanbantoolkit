-- An optional icon beside a tag's name.
--
-- A tag is read by its colour and its name; the icon is a third, purely presentational part of
-- the label, stored as a key into the app's curated set — the same set a card type draws from.
-- Nullable, so every existing tag stays as it is — no icon, nothing drawn.
ALTER TABLE board_tags ADD COLUMN icon TEXT;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (54, 'tag_icon');
