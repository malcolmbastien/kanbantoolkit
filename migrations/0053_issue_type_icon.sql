-- An optional icon beside a card type's name.
--
-- A type is read by its colour and its name; the icon is a third, purely presentational part of
-- the label, stored as a key into the app's curated set. Nullable, so every existing type stays
-- as it is — no icon, nothing drawn.
ALTER TABLE issue_types ADD COLUMN icon TEXT;

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (53, 'issue_type_icon');
